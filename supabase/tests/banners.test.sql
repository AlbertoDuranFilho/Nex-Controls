begin;
\ir _helpers.psql
select plan(29);

select has_table('public', 'banners', 'tabela banners existe');

-- cenário (superusuário)
insert into banners (textos, imagem_url, ativo, inicio, fim, ordem) values
  ('{"pt":{"titulo":"No ar","imagem_alt":"alt"}}', 'https://x.com/a.jpg', true, now() - interval '1 day', null, 1),
  ('{"pt":{"titulo":"Inativo","imagem_alt":"alt"}}', 'https://x.com/b.jpg', false, now() - interval '1 day', null, 2),
  ('{"pt":{"titulo":"Futuro","imagem_alt":"alt"}}', 'https://x.com/c.jpg', true, now() + interval '1 day', null, 3),
  ('{"pt":{"titulo":"Expirado","imagem_alt":"alt"}}', 'https://x.com/d.jpg', true, now() - interval '2 days', now() - interval '1 day', 4);

-- visitante
select tests.anonimo();
select is((select count(*)::int from banners), 1, 'anon vê só o banner no ar');
select is((select textos->'pt'->>'titulo' from banners), 'No ar', 'anon vê o banner correto');
select throws_ok($$insert into banners (textos, imagem_url) values ('{"pt":{"titulo":"x","imagem_alt":"y"}}', 'https://x.com/e.jpg')$$,
  '42501', null, 'anon não insere');
select throws_ok($$update banners set ordem = 9$$, '42501', null, 'anon não altera');
select throws_ok($$delete from banners$$, '42501', null, 'anon não exclui');

-- lojista
select tests.autenticar_como(tests.id('l1'));
select is((select count(*)::int from banners), 1, 'lojista vê só os no ar');
select throws_ok($$insert into banners (textos, imagem_url) values ('{"pt":{"titulo":"x","imagem_alt":"y"}}', 'https://x.com/e.jpg')$$,
  '42501', null, 'lojista não insere');
-- lojista tem o privilégio, mas a RLS filtra: 0 linhas afetadas
with u as (update banners set ordem = 9 returning 1) select is((select count(*)::int from u), 0, 'lojista não altera (0 linhas)');
with d as (delete from banners returning 1) select is((select count(*)::int from d), 0, 'lojista não exclui (0 linhas)');

-- admin
select tests.autenticar_como(tests.id('a'));
select is((select count(*)::int from banners), 4, 'admin vê todos');

select lives_ok($$insert into banners (textos, imagem_url, link_url) values
  ('{"pt":{"titulo":"x","imagem_alt":"y","link_rotulo":"Ver"}}', 'https://x.com/f.jpg', '/pt/catalogo/nx-4703')$$,
  'aceita link interno');
select lives_ok($$insert into banners (textos, imagem_url, link_url) values
  ('{"pt":{"titulo":"x","imagem_alt":"y","link_rotulo":"Ver"},"en":{},"es":{"titulo":"t"}}', 'https://x.com/g.jpg', 'https://exemplo.com')$$,
  'aceita link https e en/es parciais');

select throws_ok($$insert into banners (textos, imagem_url) values ('{"pt":{"imagem_alt":"y"}}', 'https://x.com/h.jpg')$$,
  '23514', null, 'rejeita textos sem pt.titulo');
select throws_ok($$insert into banners (textos, imagem_url) values (jsonb_build_object('pt', jsonb_build_object('titulo', repeat('a', 81), 'imagem_alt', 'y')), 'https://x.com/h.jpg')$$,
  '23514', null, 'rejeita pt.titulo com 81 caracteres');
select throws_ok($$insert into banners (textos, imagem_url) values ('{"pt":{"titulo":"x","imagem_alt":"y"},"en":{"selo":"123456789012345678901"}}', 'https://x.com/h.jpg')$$,
  '23514', null, 'rejeita en.selo com 21 caracteres');
select throws_ok($$insert into banners (textos, imagem_url) values ('{"pt":{"titulo":"x","imagem_alt":"y"},"fr":{}}', 'https://x.com/h.jpg')$$,
  '23514', null, 'rejeita chave de idioma desconhecida');
select throws_ok($$insert into banners (textos, imagem_url) values ('{"pt":{"titulo":"x","imagem_alt":"y"}}', 'http://x')$$,
  '23514', null, 'rejeita imagem_url http');
select throws_ok($$insert into banners (textos, imagem_url, link_url) values ('{"pt":{"titulo":"x","imagem_alt":"y","link_rotulo":"Ver"}}', 'https://x.com/h.jpg', 'javascript:alert(1)')$$,
  '23514', null, 'rejeita link javascript:');
select throws_ok($$insert into banners (textos, imagem_url, link_url) values ('{"pt":{"titulo":"x","imagem_alt":"y","link_rotulo":"Ver"}}', 'https://x.com/h.jpg', 'http://a.com')$$,
  '23514', null, 'rejeita link http');
select throws_ok($$insert into banners (textos, imagem_url, link_url) values ('{"pt":{"titulo":"x","imagem_alt":"y","link_rotulo":"Ver"}}', 'https://x.com/h.jpg', '//a.com')$$,
  '23514', null, 'rejeita link //host');
select throws_ok($$insert into banners (textos, imagem_url, inicio, fim) values ('{"pt":{"titulo":"x","imagem_alt":"y"}}', 'https://x.com/h.jpg', now(), now() - interval '1 hour')$$,
  '23514', null, 'rejeita fim <= inicio');
select throws_ok($$insert into banners (textos, imagem_url, link_url) values ('{"pt":{"titulo":"x","imagem_alt":"y"}}', 'https://x.com/h.jpg', '/pt/catalogo')$$,
  '23514', null, 'rejeita link sem link_rotulo');

select lives_ok($$insert into banners (textos, imagem_url, link_url) values
  ('{"pt":{"titulo":"x","imagem_alt":"y","link_rotulo":"Ver"}}', 'https://x.com/i.jpg', '/')$$,
  'aceita link "/" sozinho');
select throws_ok($$insert into banners (textos, imagem_url, link_url) values ('{"pt":{"titulo":"x","imagem_alt":"y","link_rotulo":"Ver"}}', 'https://x.com/h.jpg', '/\evil.com')$$,
  '23514', null, 'rejeita link /\host');
select throws_ok($$insert into banners (textos, imagem_url, link_url) values ('{"pt":{"titulo":"x","imagem_alt":"y","link_rotulo":"   "}}', 'https://x.com/h.jpg', '/pt/catalogo')$$,
  '23514', null, 'rejeita link_rotulo só com espaços');
select throws_ok($$insert into banners (textos, imagem_url) values (jsonb_build_object('pt', jsonb_build_object('titulo', 'x', 'imagem_alt', repeat('a', 201))), 'https://x.com/h.jpg')$$,
  '23514', null, 'rejeita imagem_alt com 201 caracteres');

select lives_ok($$update banners set ordem = 7 where ordem = 1$$, 'admin altera');
select ok((select atualizado_em >= criado_em from banners where ordem = 7), 'atualizado_em mantido');

select * from finish();
rollback;
