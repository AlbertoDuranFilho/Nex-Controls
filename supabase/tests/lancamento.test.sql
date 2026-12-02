begin;
\ir _helpers.psql
select plan(10);

select has_column('public', 'produtos', 'lancamento', 'produtos.lancamento existe');
select col_default_is('public', 'produtos', 'lancamento', 'false', 'lancamento default false');
select has_column('public', 'produtos', 'lancamento_em', 'produtos.lancamento_em existe');

select tests.autenticar_como(tests.id('a'));

select public.admin_importar_produtos('[{"codigo":"LANC1","nome":"Lanc"}]');
select ok((select not lancamento and lancamento_em is null from produtos where codigo = 'LANC1'),
  'novo sem lancamento: false e sem data');

select public.admin_importar_produtos('[{"codigo":"LANC2","nome":"Lanc2","lancamento":true}]');
select ok((select lancamento and lancamento_em is not null from produtos where codigo = 'LANC2'),
  'novo com lancamento true: marca e grava data');

select set_config('tests.em', (select lancamento_em::text from produtos where codigo = 'LANC2'), true);

select public.admin_importar_produtos('[{"codigo":"LANC2","nome":"Lanc2"}]');
select ok((select lancamento and lancamento_em = current_setting('tests.em')::timestamptz
  from produtos where codigo = 'LANC2'), 'reimportar sem a chave mantém true e a data');

select public.admin_importar_produtos('[{"codigo":"LANC2","nome":"Lanc2","lancamento":null}]');
select ok((select lancamento and lancamento_em = current_setting('tests.em')::timestamptz
  from produtos where codigo = 'LANC2'), 'reimportar com null mantém true e a data');

select public.admin_importar_produtos('[{"codigo":"LANC2","nome":"Lanc2","lancamento":false}]');
select ok((select not lancamento and lancamento_em is null from produtos where codigo = 'LANC2'),
  'reimportar com false desmarca e limpa a data');

select public.admin_importar_produtos('[{"codigo":"LANC2","nome":"Lanc2","lancamento":true}]');
select ok((select lancamento and lancamento_em >= current_setting('tests.em')::timestamptz
  from produtos where codigo = 'LANC2'), 'marcar de novo grava nova data >= anterior');

select tests.autenticar_como(tests.id('l1'));
do $$ begin
  begin
    update produtos set lancamento = true where codigo = 'LANC1';
  exception when insufficient_privilege then null;
  end;
end $$;
select tests.como_superuser();
select ok((select not lancamento from produtos where codigo = 'LANC1'),
  'lojista não consegue marcar lançamento');

select * from finish();
rollback;
