-- Banners da página inicial: textos por idioma (jsonb), imagem, link e período de exibição.

-- Valida o jsonb de textos: só pt/en/es; pt exige titulo e imagem_alt; limites por campo.
create function public.banner_textos_validos(t jsonb) returns boolean
language plpgsql immutable set search_path = '' as $$
declare
  v_chave text;
  v_idioma jsonb;
  v_campo text;
  v_limite int;
begin
  if t is null or jsonb_typeof(t) <> 'object' then
    return false;
  end if;
  if exists (select 1 from jsonb_object_keys(t) k where k not in ('pt', 'en', 'es')) then
    return false;
  end if;
  if jsonb_typeof(t->'pt') is distinct from 'object'
     or coalesce(btrim(t->'pt'->>'titulo'), '') = ''
     or coalesce(btrim(t->'pt'->>'imagem_alt'), '') = '' then
    return false;
  end if;

  for v_chave in select k from jsonb_object_keys(t) k loop
    v_idioma := t->v_chave;
    if jsonb_typeof(v_idioma) <> 'object' then
      return false;
    end if;
    for v_campo, v_limite in
      select * from (values ('selo', 20), ('titulo', 80), ('texto', 160), ('link_rotulo', 30), ('imagem_alt', 200)) c(campo, limite)
    loop
      if jsonb_typeof(v_idioma->v_campo) not in ('string', 'null') and v_idioma ? v_campo then
        return false;
      end if;
      if length(coalesce(v_idioma->>v_campo, '')) > v_limite then
        return false;
      end if;
    end loop;
  end loop;
  return true;
end;
$$;

create table public.banners (
  id uuid primary key default gen_random_uuid(),
  textos jsonb not null check (public.banner_textos_validos(textos)),
  imagem_url text not null check (imagem_url ~ '^https://'),
  link_url text check (link_url is null or link_url ~ '^(/([^/\\]|$)|https://)'),
  ordem int not null default 0,
  ativo boolean not null default true,
  inicio timestamptz not null default now(),
  fim timestamptz,
  criado_em timestamptz not null default now(),
  atualizado_em timestamptz not null default now(),
  constraint banners_link_rotulo check (link_url is null or coalesce(btrim(textos->'pt'->>'link_rotulo'), '') <> ''),
  constraint banners_periodo check (fim is null or fim > inicio)
);

create index banners_vigencia_idx on public.banners (ordem, inicio) where ativo;

create function public.banners_set_atualizado_em() returns trigger
language plpgsql set search_path = '' as $$
begin
  new.atualizado_em = now();
  return new;
end;
$$;

create trigger banners_set_atualizado_em
  before update on public.banners
  for each row execute function public.banners_set_atualizado_em();

alter table public.banners enable row level security;

revoke all on public.banners from anon, authenticated;
grant select on public.banners to anon, authenticated;
grant insert, update, delete on public.banners to authenticated;

create policy banners_select_publico on public.banners
  for select to anon, authenticated
  using ((ativo and inicio <= now() and (fim is null or fim > now())) or public.is_admin());

create policy banners_admin on public.banners
  for all to authenticated
  using (public.is_admin())
  with check (public.is_admin());
