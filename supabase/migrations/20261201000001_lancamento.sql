-- Lançamentos: marca em produtos, data da marcação (mantida por trigger) e importação.
alter table public.produtos
  add column lancamento boolean not null default false,
  add column lancamento_em timestamptz;

create or replace function public.produtos_lancamento_em() returns trigger
language plpgsql as $$
begin
  new.lancamento_em := case
    when new.lancamento and (tg_op = 'INSERT' or not old.lancamento) then now()
    when not new.lancamento then null
    else old.lancamento_em
  end;
  return new;
end;
$$;

create trigger produtos_lancamento_em
  before insert or update of lancamento on public.produtos
  for each row execute function public.produtos_lancamento_em();

create index produtos_lancamento_idx on public.produtos (lancamento_em desc)
  where lancamento and ativo;
create or replace function public.admin_importar_produtos(p jsonb) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  v_item jsonb;
  v_id uuid;
  v_novo boolean;
  r public.produtos%rowtype;
  v_criados int := 0;
  v_atualizados int := 0;
  v_manter_esp boolean;
  v_manter_img boolean;
  v_manter_manual boolean;
begin
  if not public.is_admin() then
    raise exception 'nao_autorizado';
  end if;
  if p is null or jsonb_typeof(p) <> 'array' then
    raise exception 'entrada_invalida';
  end if;

  for v_item in select value from jsonb_array_elements(p) loop
    -- Normaliza o item uma vez só (strings vazias viram null).
    r := null;
    r.codigo := trim(v_item->>'codigo');
    r.slug := nullif(v_item->>'slug', '');
    r.nome := v_item->>'nome';
    r.ativo := (v_item->>'ativo')::boolean;   -- null: true no insert, mantém no update
    r.lancamento := (v_item->>'lancamento')::boolean;   -- null: false no insert, mantém no update
    r.destaque := nullif(v_item->>'destaque', '');
    r.compatibilidade := nullif(v_item->>'compatibilidade', '');
    r.descricao := nullif(v_item->>'descricao', '');
    r.aplicacoes := nullif(v_item->>'aplicacoes', '');
    r.ncm := nullif(trim(v_item->>'ncm'), '');
    r.cest := nullif(trim(v_item->>'cest'), '');
    r.ean := nullif(trim(v_item->>'ean'), '');
    r.origem := nullif(v_item->>'origem', '')::smallint;
    r.unidade := coalesce(nullif(trim(v_item->>'unidade'), ''), 'UN');
    r.peso_kg := nullif(v_item->>'peso_kg', '')::numeric;
    r.altura_cm := nullif(v_item->>'altura_cm', '')::numeric;
    r.largura_cm := nullif(v_item->>'largura_cm', '')::numeric;
    r.comprimento_cm := nullif(v_item->>'comprimento_cm', '')::numeric;
    r.manual_url := nullif(v_item->>'manual_url', '');
    v_manter_esp := coalesce((v_item->>'manter_especificacoes')::boolean, false);
    v_manter_img := coalesce((v_item->>'manter_imagens')::boolean, false);
    v_manter_manual := coalesce((v_item->>'manter_manual')::boolean, false);

    -- Alvo: o id informado (permite trocar o código) ou o produto com esse código.
    v_id := nullif(v_item->>'id', '')::uuid;
    if v_id is not null then
      perform 1 from public.produtos where id = v_id for update;
      if not found then
        raise exception 'produto_nao_encontrado';
      end if;
    else
      select id into v_id from public.produtos where codigo = r.codigo for update;
    end if;

    v_novo := v_id is null;
    if v_novo then
      -- slug nulo: o trigger gera
      insert into public.produtos (codigo, slug, nome, ativo, lancamento, destaque, compatibilidade, descricao,
        aplicacoes, ncm, cest, ean, origem, unidade, peso_kg, altura_cm, largura_cm, comprimento_cm, manual_url)
      values (r.codigo, r.slug, r.nome, coalesce(r.ativo, true), coalesce(r.lancamento, false), r.destaque, r.compatibilidade, r.descricao,
        r.aplicacoes, r.ncm, r.cest, r.ean, r.origem, r.unidade, r.peso_kg, r.altura_cm, r.largura_cm,
        r.comprimento_cm, r.manual_url)
      returning id into v_id;
      v_criados := v_criados + 1;
    else
      update public.produtos set
        codigo = r.codigo,
        slug = coalesce(r.slug, slug),   -- slug vazio mantém o atual
        nome = r.nome,
        ativo = coalesce(r.ativo, ativo),
        lancamento = coalesce(r.lancamento, lancamento),
        destaque = r.destaque,
        compatibilidade = r.compatibilidade,
        descricao = r.descricao,
        aplicacoes = r.aplicacoes,
        ncm = r.ncm,
        cest = r.cest,
        ean = r.ean,
        origem = r.origem,
        unidade = r.unidade,
        peso_kg = r.peso_kg,
        altura_cm = r.altura_cm,
        largura_cm = r.largura_cm,
        comprimento_cm = r.comprimento_cm,
        manual_url = case when v_manter_manual then manual_url else r.manual_url end
      where id = v_id;
      v_atualizados := v_atualizados + 1;
    end if;

    if v_novo or not v_manter_esp then
      delete from public.produto_especificacoes where produto_id = v_id;
      insert into public.produto_especificacoes (produto_id, nome, valor, ordem)
      select v_id, e.value->>'nome', e.value->>'valor', (e.ordinality - 1)::int
      from jsonb_array_elements(coalesce(v_item->'especificacoes', '[]'::jsonb)) with ordinality as e(value, ordinality);
    end if;

    if v_novo or not v_manter_img then
      delete from public.produto_imagens where produto_id = v_id;
      insert into public.produto_imagens (produto_id, url, alt, ordem)
      select v_id, i.value->>'url', nullif(i.value->>'alt', ''), (i.ordinality - 1)::int
      from jsonb_array_elements(coalesce(v_item->'imagens', '[]'::jsonb)) with ordinality as i(value, ordinality);
    end if;

    if v_item->>'preco' is null then
      delete from public.produto_precos where produto_id = v_id;
    else
      insert into public.produto_precos (produto_id, preco)
      values (v_id, (v_item->>'preco')::numeric)
      on conflict (produto_id) do update set preco = excluded.preco;
    end if;
  end loop;

  return jsonb_build_object('criados', v_criados, 'atualizados', v_atualizados);
end;
$$;

-- create or replace mantém os grants; reforça o padrão do projeto.
revoke execute on function public.admin_importar_produtos(jsonb) from public, anon;
grant execute on function public.admin_importar_produtos(jsonb) to authenticated;