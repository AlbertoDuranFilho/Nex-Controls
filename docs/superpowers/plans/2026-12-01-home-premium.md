# Página inicial premium — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Nova página inicial preto e branco (topo com vídeo, banners do admin, lançamentos, catálogo, sobre a Nex, app, contato), com marcação "Lançamento" nos produtos e cadastro de banners no admin.

**Architecture:** Duas mudanças de banco (colunas de lançamento em `produtos`; tabela `banners` com textos traduzidos em jsonb e RLS que só expõe banners no ar). A home continua Server Component com ISR; os únicos client components novos são o revelador de entrada (IntersectionObserver + CSS), o carrossel e o cabeçalho transparente. Admin de banners segue o padrão do admin de cupons.

**Tech Stack:** Next.js 15 App Router, Tailwind v4 (tokens `marca-*`), next-intl (pt/en/es), Supabase (migrations + pgTAP), Vitest, Playwright, Expo (app, só o selo).

**Spec:** `docs/superpowers/specs/2026-12-01-home-premium-design.md`

## Global Constraints

- Nenhum azul na home nem no aviso de cookies (`blue-`, `cyan-`, `sky-` proibidos nos arquivos tocados).
- Selo "Lançamento": pílula **preta**, texto branco, canto **direito** da foto; código continua pílula branca com borda no canto esquerdo; nunca se sobrepõem nem cobrem o nome.
- Animação só com CSS + um `IntersectionObserver`; sem Framer Motion ou outra lib de animação. `prefers-reduced-motion`: sem animação de entrada, sem troca automática de banner, vídeo sem autoplay.
- Banner: mesmo banner para todos os idiomas; textos em `textos` jsonb `{pt,en,es}`; `pt.titulo` e `pt.imagem_alt` obrigatórios; campo en/es vazio usa o pt.
- Banner visível = `ativo and inicio <= now() and (fim is null or fim > now())`, ordem crescente de `ordem`, depois `inicio`.
- Limites: selo 20, titulo 80, texto 160, link_rotulo 30 caracteres. `link_url`: começa com `/` (interno) ou `https://`.
- Lançamentos na home: até 4, ativos, `lancamento_em desc` depois `codigo`.
- Botões das lojas só aparecem se `NEXT_PUBLIC_LINK_GOOGLE_PLAY` / `NEXT_PUBLIC_LINK_APP_STORE` estiverem definidas; nenhuma → texto "Em breve nas lojas".
- Transições client usam `useAcao`/`useTransicao` de `web/lib/react/destravar-transicao.ts` (ESLint bloqueia `useActionState`/`useTransition`).
- Textos de interface em `web/messages/{pt,en,es}.json`; admin é só em português (como hoje).
- Lockfile, se mexer em dependência: `npx -y npm@10 install --package-lock-only --ignore-scripts` (não deve ser preciso).
- Depois de cada migration: `npm run db:types` (regera `web/types/database.ts`).

## Review Focus

1. Banner com `fim` no passado continuar aparecendo por cache: a consulta de banners usa `revalidate: 300` e tag própria `banners`; salvar no admin chama `revalidateTag("banners")`. (Task 4/5)
2. Idioma sem tradução: banner em `/en` com `textos.en` vazio ou parcial mostra cada campo faltante em português, campo a campo. (Task 5, teste de `textoBanner`)
3. `link_url` malicioso ou inseguro (`javascript:`, `http://`, `//outro.site`) recusado no admin **e** no banco. (Task 2 pgTAP, Task 4 Vitest)
4. Nenhum banner no ar / nenhum lançamento: a faixa e a seção (e o item "Lançamentos" do menu) não aparecem; nada de carrossel vazio. (Task 5 e2e)
5. Planilha sem a coluna `lancamento` ou com célula vazia não desmarca lançamentos existentes; valor inválido vira erro de linha. (Task 1 pgTAP, Task 3 Vitest)

---

### Task 1: Banco — lançamento nos produtos

**Files:**
- Create: `supabase/migrations/20261201000001_lancamento.sql`
- Create: `supabase/tests/lancamento.test.sql`
- Modify: `web/types/database.ts` (gerado)

**Interfaces:**
- Produces: colunas `produtos.lancamento boolean not null default false`, `produtos.lancamento_em timestamptz`; `admin_importar_produtos(p jsonb)` aceita `lancamento` (true/false/null) por item.

- [ ] **Step 1: pgTAP falhando** em `supabase/tests/lancamento.test.sql` (padrão de `catalogo_v2.test.sql`: `begin; select plan(N); ... rollback;`, autenticar como admin do jeito que os outros testes fazem):
  - `has_column('public','produtos','lancamento')`, `col_default_is(... 'false')`, `has_column(... 'lancamento_em')`.
  - Importar item novo sem `lancamento` → `lancamento = false`, `lancamento_em is null`.
  - Importar com `"lancamento": true` → `lancamento = true` e `lancamento_em` não nulo.
  - Reimportar o mesmo código sem a chave `lancamento` (ou `null`) → continua `true` e `lancamento_em` igual ao anterior.
  - Reimportar com `false` → `lancamento = false`, `lancamento_em is null`; depois `true` de novo → novo `lancamento_em` ≥ anterior.
  - Lojista (não admin) não consegue `update produtos set lancamento = true` (RLS/grant), `throws_ok` ou 0 linhas.
- [ ] **Step 2:** `npx supabase test db` → FAIL (coluna inexistente).
- [ ] **Step 3: Migration.** `alter table public.produtos add column lancamento boolean not null default false, add column lancamento_em timestamptz;` + trigger `before insert or update of lancamento` que faz `lancamento_em := case when new.lancamento and (tg_op = 'INSERT' or not old.lancamento) then now() when not new.lancamento then null else old.lancamento_em end`. `create or replace function public.admin_importar_produtos` copiando a versão de `20261126000004_correcoes_revisao.sql` e adicionando `r.lancamento := (v_item->>'lancamento')::boolean;` — insert usa `coalesce(r.lancamento, false)`, update usa `lancamento = coalesce(r.lancamento, lancamento)` (mesmo padrão do `ativo`). Índice parcial `create index on public.produtos (lancamento_em desc) where lancamento and ativo;`.
- [ ] **Step 4:** `npx supabase db reset && npx supabase test db` → PASS (todos os arquivos). `npm run db:types`.
- [ ] **Step 5: Commit** `:card_file_box: feat: Marcação de lançamento nos produtos (banco)`.

### Task 2: Banco — tabela de banners

**Files:**
- Create: `supabase/migrations/20261201000002_banners.sql`
- Create: `supabase/tests/banners.test.sql`
- Modify: `web/types/database.ts` (gerado)

**Interfaces:**
- Produces: tabela `public.banners (id uuid pk, textos jsonb, imagem_url text, link_url text null, ordem int default 0, ativo bool default true, inicio timestamptz default now(), fim timestamptz null, criado_em, atualizado_em)`.

- [ ] **Step 1: pgTAP falhando** `supabase/tests/banners.test.sql`:
  - anon `select` vê banner ativo no período; **não** vê: `ativo=false`, `inicio` no futuro, `fim` no passado.
  - admin vê todos; lojista autenticado vê só os no ar; anon/lojista não inserem/alteram/excluem (`throws_ok` 42501 ou 0 linhas).
  - checks rejeitam (`throws_ok` 23514): `textos` sem `pt.titulo`; `pt.titulo` com 81 caracteres; `en.selo` com 21; `imagem_url` `http://x`; `link_url` `javascript:alert(1)`, `http://a.com`, `//a.com`; `fim <= inicio`; `link_url` preenchido sem `textos.pt.link_rotulo`.
  - aceita `link_url` `/pt/catalogo/nx-4703` e `https://exemplo.com`.
- [ ] **Step 2:** `npx supabase test db` → FAIL.
- [ ] **Step 3: Migration.** Tabela + checks: função `public.banner_textos_validos(t jsonb) returns boolean immutable` (pt é objeto com `titulo` e `imagem_alt` não vazios; para cada idioma presente em pt/en/es, `length` de selo ≤ 20, titulo ≤ 80, texto ≤ 160, link_rotulo ≤ 30; só chaves pt/en/es); `check (imagem_url ~ '^https://')`; `check (link_url is null or link_url ~ '^(/[^/]|https://)')`; `check (link_url is null or coalesce(textos->'pt'->>'link_rotulo','') <> '')`; `check (fim is null or fim > inicio)`. RLS: `banners_select_publico` for select to anon, authenticated using `(ativo and inicio <= now() and (fim is null or fim > now())) or public.is_admin()`; `banners_admin` for insert/update/delete to authenticated using/with check `public.is_admin()`. Grants: `revoke all ... from anon, authenticated; grant select to anon, authenticated; grant insert, update, delete to authenticated;`. Trigger `atualizado_em`.
- [ ] **Step 4:** `npx supabase db reset && npx supabase test db` → PASS. `npm run db:types`.
- [ ] **Step 5: Commit** `:card_file_box: feat: Tabela de banners com textos traduzidos e RLS de período`.

### Task 3: Lançamento no admin, planilha, catálogo e app

**Files:**
- Modify: `web/lib/admin/produto.ts` (`ItemProduto.lancamento: boolean | null`, `validarProduto` lê checkbox `lancamento`)
- Modify: `web/services/produtos-admin.ts` (`ProdutoAdmin`/`ProdutoResumo` com `lancamento`), `web/components/admin/FormProduto.tsx` (caixa "Lançamento" junto de "Ativo"), `web/src/app/[locale]/admin/produtos/page.tsx` (selo preto "Lançamento" ao lado do nome)
- Modify: `web/lib/importacao/ler-planilha.ts` (coluna opcional `lancamento`), `web/public/modelos/modelo-produtos.xlsx` (coluna nova + linha de exemplo), ajuda da importação em `web/components/admin/ImportarPlanilha.tsx`
- Modify: `web/services/catalogo.ts` (`ProdutoPublico.lancamento: boolean`; `COLUNAS` inclui `lancamento, lancamento_em`; nova `listarLancamentos(limite = 4)`)
- Modify: `web/components/ProductCard.tsx` (selo), `web/components/catalogo/BuscaCatalogo.tsx` (lê `?q=` e `?lancamentos=1` da URL)
- Create: `web/components/catalogo/SeloLancamento.tsx`
- Modify: `mobile/lib/catalogo.ts` (`lancamento` em `COLUNAS`/tipo), `mobile/components/ProductCard.tsx` (selo preto)
- Test: `web/lib/importacao/ler-planilha.test.ts`, `web/lib/admin/produto.test.ts` (ou o teste existente de produto), `web/services/catalogo.test.ts` se existir padrão, `mobile/components/__tests__/ProductCard.test.tsx`, `web/e2e/catalogo.spec.ts`, `web/e2e/admin-produtos.spec.ts`

**Interfaces:**
- Consumes: colunas da Task 1.
- Produces: `listarLancamentos(limite?: number): Promise<ProdutoPublico[]>` (ativos com `lancamento`, `lancamento_em desc`, `codigo`); `<SeloLancamento />` (server-safe, texto de `catalog.lancamento`); `ProdutoPublico.lancamento`.

- [ ] **Step 1: Testes falhando.**
  - Planilha: `lancamento` "SIM" → `true`; "NÃO" → `false`; célula vazia → `null`; planilha sem a coluna → `null`; "talvez" → erro `Lançamento inválido: use SIM ou NÃO.` na linha.
  - `validarProduto`: form com `lancamento=on` → `item.lancamento === true`; sem o campo → `false` (o formulário sempre manda o estado).
  - App `ProductCard`: produto com `lancamento: true` mostra texto "Lançamento"; com `false` não mostra.
  - e2e catálogo: produto semeado como lançamento mostra o selo "Lançamento" no cartão; `/pt/catalogo?lancamentos=1` mostra só lançamentos; `/pt/catalogo?q=4703` já vem filtrado com o campo de busca preenchido.
  - e2e admin: marcar "Lançamento" num produto, salvar → selo aparece na lista do admin e no catálogo público.
- [ ] **Step 2:** `npm test` / `npx playwright test catalogo admin-produtos` / `cd mobile && npx jest ProductCard` → FAIL.
- [ ] **Step 3: Implementar.** `lerAtivo` serve de modelo para `lerLancamento` (vazio → `null`, não `true`). Selo: `rounded-full bg-marca-preto px-2.5 py-1 text-[10px] font-bold tracking-[0.14em] text-marca-branco uppercase`, `absolute top-3 right-3`; garantir que no cartão estreito (`@container` < 14rem) código e selo não se cruzem (selo pode encolher para "Novo" via texto `catalog.lancamentoCurto`, ou quebrar para baixo do código — escolha do implementador, testar em 320px). `BuscaCatalogo`: `useSearchParams()` para valor inicial de busca e filtro; a página do catálogo envolve `<BuscaCatalogo>` em `<Suspense>` para não perder o ISR. Mensagens: `catalog.lancamento` = "Lançamento" / "New release" / "Lanzamiento"; `catalog.filtroLancamentos` = "Só lançamentos" / "New releases only" / "Solo lanzamientos". Admin (pt): "Lançamento" e ajuda "Aparece em destaque na página inicial".
- [ ] **Step 4:** testes do Step 2 → PASS; `npm run lint && npx tsc --noEmit`; `cd mobile && npx tsc --noEmit && npx jest`.
- [ ] **Step 5: Commit** `:sparkles: feat: Marcação de lançamento no admin, planilha, catálogo e app`.

### Task 4: Admin de banners

**Files:**
- Create: `web/lib/admin/banner.ts` + `web/lib/admin/banner.test.ts`
- Create: `web/services/banners-admin.ts` + `web/services/banners-admin.test.ts` (mesmo estilo de `cupons-admin.test.ts`)
- Create: `web/src/app/[locale]/admin/banners/page.tsx`, `.../banners/novo/page.tsx`, `.../banners/[id]/page.tsx`
- Create: `web/components/admin/FormBanner.tsx`, `web/components/banners/BannerSlide.tsx` (apresentação pura de um slide, usada na pré-visualização e na home)
- Modify: `web/components/admin/MenuAdmin.tsx` (item "Banners", ícone `GalleryHorizontal`, depois de "Cupons")
- Test: `web/e2e/admin-banners.spec.ts`

**Interfaces:**
- Consumes: tabela da Task 2; `UploadCloudinary` (`tipo="image"`, `aoEnviar(url)`); `paraDataRecife`/lógica de data de `web/lib/admin/cupom.ts` (extrair `lerData` para `web/lib/admin/datas.ts` e reusar nos dois, sem mudar comportamento do cupom).
- Produces:
  - `type TextosBanner = { selo: string; titulo: string; texto: string; link_rotulo: string; imagem_alt: string }`
  - `type DadosBanner = { textos: { pt: TextosBanner; en: Partial<TextosBanner>; es: Partial<TextosBanner> }; imagem_url: string; link_url: string | null; ordem: number; ativo: boolean; inicio: string; fim: string | null }`
  - `validarBanner(form: FormData): { ok: true; dados: DadosBanner } | { ok: false; erro: string }` — campos do form `pt_titulo`, `en_titulo`, …, `imagem_url`, `link_url`, `ordem`, `ativo`, `inicio` (datetime-local, Recife; vazio = agora), `fim` (opcional).
  - `situacaoBanner(b: { ativo: boolean; inicio: string; fim: string | null }, agora: Date): "no_ar" | "agendado" | "encerrado" | "desativado"`
  - `services/banners-admin.ts`: `listarBannersAdmin()`, `obterBannerAdmin(id)`, `salvarBanner(_prev, form)` (Server Action, `exigirAdmin()`, `revalidateTag("banners")`, `revalidatePath("/[locale]", "page")`), `excluirBanner(id)`, `definirBannerAtivo(id, ativo)`.
  - `<BannerSlide banner={{ selo, titulo, texto, link_rotulo, link_url, imagem_url, imagem_alt }} prioridade?: boolean />`

- [ ] **Step 1: Testes falhando** (`banner.test.ts`):
  - sem `pt_titulo` → erro "Informe o título em português."; sem `pt_imagem_alt` → "Descreva a imagem em português (acessibilidade).".
  - `pt_titulo` com 81 → "O título pode ter no máximo 80 caracteres."; idem selo 20, texto 160, rótulo 30, para qualquer idioma.
  - `link_url` `javascript:alert(1)`, `http://a.com`, `//a.com` → "Link inválido: use um caminho do site (/pt/...) ou https://."; `/pt/catalogo/nx-4703` e `https://exemplo.com` ok.
  - `link_url` sem `pt_link_rotulo` → "Informe o texto do botão.".
  - `fim` ≤ `inicio` → "O fim deve ser depois do início."; `inicio` vazio → agora.
  - en/es vazios são omitidos do jsonb (`{}`), não gravados como strings vazias.
  - `situacaoBanner` cobre os 4 estados.
  - e2e `admin-banners.spec.ts`: admin cria banner com título pt e en e imagem (URL https colada no campo, sem upload real), vê "No ar" na lista e o banner na home `/pt` e o título em inglês em `/en`; desativa → some da home; banner com `inicio` amanhã aparece "Agendado" e não na home.
- [ ] **Step 2:** `npm test -- banner` e `npx playwright test admin-banners` → FAIL.
- [ ] **Step 3: Implementar.** Formulário em cartões como `FormCupom`/`FormProduto` (`CamposAdmin`, `AvisoAdmin`), abas PT/EN/ES (botões com `aria-pressed`, inputs de todas as abas sempre no DOM, só escondidos), campo da imagem com `UploadCloudinary` + campo de URL, pré-visualização ao vivo com `<BannerSlide>` no idioma da aba (en/es preenchendo com pt). Lista com `TabelaAdmin`: miniatura, título pt, período ("01/12 10:00 → sem fim"), selo de situação, ações Editar/Ativar-Desativar/Excluir (excluir com confirmação).
- [ ] **Step 4:** testes → PASS; `npm run lint && npx tsc --noEmit`; testes antigos do cupom continuam verdes após extrair `lerData`.
- [ ] **Step 5: Commit** `:sparkles: feat: Cadastro de banners no admin com textos em 3 idiomas`.

### Task 5: Nova página inicial

**Files:**
- Create: `web/services/banners.ts` + `web/services/banners.test.ts`
- Create: `web/components/home/Revelar.tsx` (client), `TopoVideo.tsx`, `CarrosselBanners.tsx` (client), `SecaoLancamentos.tsx`, `SecaoCatalogo.tsx`, `SecaoSobre.tsx`, `SecaoApp.tsx`, `CelularAbertura.tsx`, `BotoesLojas.tsx`
- Modify: `web/src/app/[locale]/page.tsx` (nova composição; `revalidate = 300`)
- Modify: `web/components/Navbar.tsx` (modo transparente na home), `web/components/ContactForm.tsx` (visual novo), `web/components/CookieConsent.tsx` (sem azul), `web/src/app/globals.css` (classes `.revelar`/`.revelado` e media query de movimento)
- Delete (se não usados em outro lugar — conferir com grep): `web/components/InfoBanner.tsx`, `web/components/PromosSection.tsx`, `web/components/Topbar.tsx`, `web/components/CatalogoSection.tsx`
- Modify: `web/messages/{pt,en,es}.json` (namespace `home` reescrito; remover `infoBanner`, `home.appBanner` e chaves órfãs; `topbar` só se o componente for removido)
- Create: `web/public/videos/bg-video-poster.jpg` (primeiro quadro do vídeo, ≤ 120 kB)
- Test: `web/e2e/home.spec.ts`

**Interfaces:**
- Consumes: `listarLancamentos` e `<SeloLancamento>` (Task 3), `<BannerSlide>` (Task 4), `ProductCard`, `ContactForm`.
- Produces:
  - `services/banners.ts`: `type BannerPublico = { id: string; selo: string | null; titulo: string; texto: string | null; link_rotulo: string | null; link_url: string | null; imagem_url: string; imagem_alt: string }`; `textoBanner(textos: Json, locale: string): Omit<BannerPublico, "id" | "imagem_url" | "link_url">` (campo a campo: locale → pt; strings vazias contam como ausentes); `listarBannersVisiveis(locale: string): Promise<BannerPublico[]>` (cliente público com `next: { revalidate: 300, tags: ["banners"] }`, ordem `ordem`, `inicio`; erro → `[]` com `console.error`, a home nunca cai por causa de banner).

- [ ] **Step 1: Testes falhando.**
  - `textoBanner`: `{pt:{titulo:"A",texto:"x"}, en:{titulo:"B"}}` em `en` → `titulo "B"`, `texto "x"`; em `es` → `titulo "A"`; `en.titulo ""` → `"A"`.
  - e2e `home.spec.ts` (semeia via fixtures): sem azul (`page.locator('[class*="blue-"],[class*="cyan-"],[class*="sky-"]')` tem 0 elementos); topo tem h1 e botões "Ver catálogo" e "Quero ser cliente"; com 2 banners no ar a faixa mostra o 1º e o botão "Próximo" leva ao 2º; com 0 banners a faixa não existe (`getByRole('region', { name: /destaques/i })` count 0); com lançamentos a seção "Lançamentos" mostra até 4 cartões com o selo e "Ver todos" → `/pt/catalogo?lancamentos=1`; sem lançamentos a seção e o link do menu não aparecem; busca da home com "4703" leva a `/pt/catalogo?q=4703`; seção do app sem as env de loja mostra "Em breve nas lojas"; seletor de idioma visível no cabeçalho sobre o vídeo e trocar para EN mantém a home; `page.emulateMedia({ reducedMotion: 'reduce' })` → vídeo sem `autoplay` e carrossel não avança sozinho em 7 s.
- [ ] **Step 2:** `npm test -- banners` e `npx playwright test home` → FAIL.
- [ ] **Step 3: Implementar**, seguindo o spec seção a seção:
  - `Revelar`: wrapper client que adiciona `revelado` quando ≥ 15% visível (uma vez, depois desconecta). CSS: `.revelar{opacity:0;transform:translateY(16px);transition:opacity .7s ease,transform .7s ease}` `.revelado{opacity:1;transform:none}`; em `prefers-reduced-motion: reduce` → sempre visível, sem transição. Sem JS (SSR) o conteúdo precisa estar visível: aplicar `.revelar` só depois de montar (`useEffect`) ou usar classe `js` no `<html>`.
  - `TopoVideo`: `<video muted playsInline loop preload="metadata" poster="/videos/bg-video-poster.jpg">` com `autoPlay` só quando não há reduzir movimento (decidido no client; SSR sem autoplay + `play()` no efeito). Véu `bg-linear-to-b from-marca-preto/55 via-marca-preto/72 to-marca-preto/92`. Altura `min-h-[88svh]`.
  - `Navbar`: na rota da home (`/[locale]` exato) e com `scrollY < 80`, fundo transparente e texto/ícones claros; senão, o visual atual. Âncoras `#lancamentos` (só se houver), `#app`, `#sobre`, `#contato`. Seletor de idioma visível no desktop sobre o vídeo.
  - `CarrosselBanners`: `role="region" aria-roledescription="carrossel" aria-label={t("home.banners.rotulo")}` ("Destaques"); slides com `aria-hidden` quando inativos; troca a cada 6 s só se > 1 slide e sem reduzir movimento; pausa com hover/foco; setas "Anterior"/"Próximo" e pontinhos (`aria-label` "Ir para o destaque N"); arrastar no celular (pointer events, limiar 40 px); transição de opacidade 500 ms; altura fixa para não empurrar o layout.
  - Seções: textos provisórios do spec em `home.*` nos 3 idiomas (pt do spec; en/es traduções fiéis). `SecaoSobre` com ícones lucide `ShieldCheck`, `Zap`, `Globe`, `MessageCircle`. `SecaoApp` com `CelularAbertura` (moldura CSS inclinada -6°, `next/image` de `/images/logo.png`, barrinha animada que respeita reduzir movimento) e `BotoesLojas` (selos oficiais em SVG inline, `rel="noopener"`).
  - `page.tsx`: `Promise.all([listarBannersVisiveis(locale), listarLancamentos(4), listarProdutosPublicos()])` cada um com `.catch` → vazio (como hoje).
- [ ] **Step 4:** testes → PASS; `npm run lint && npx tsc --noEmit && npm test`; `npx playwright test` completo (nada antigo quebrou — `legal.spec.ts` usa links do rodapé). Lighthouse local da home (`npx lighthouse http://localhost:3000/pt --only-categories=performance --preset=desktop`) com nota ≥ 90 e CLS < 0,1; anotar o número no PR.
- [ ] **Step 5: Commit** `:lipstick: feat: Nova página inicial premium (vídeo, banners, lançamentos, sobre, app)`.

### Task 6: Métricas de desempenho (site e app)

Pedido do usuário (2026-12-01): acompanhar tempo de carregamento e de resposta do site e do app para saber onde melhorar.

**Files:**
- Modify: `web/package.json`, `package-lock.json` (dependência `@vercel/speed-insights`; lockfile com `npx -y npm@10 install --package-lock-only --ignore-scripts`)
- Modify: `web/src/app/[locale]/layout.tsx` (componente `<SpeedInsights />`)
- Create: `web/e2e/desempenho.spec.ts`, `web/e2e/desempenho.ts` (coleta de métricas)
- Modify: `.github/workflows/*.yml` do teste (publicar o relatório como artefato e no resumo do job)
- Create: `mobile/lib/desempenho.ts` + `mobile/lib/__tests__/desempenho.test.ts`
- Modify: `mobile/app/_layout.tsx` (marca "abertura pronta"), `mobile/lib/catalogo.ts`, `mobile/lib/precos.ts`, `mobile/lib/carrinho.ts` (medir chamadas ao Supabase)
- Create: `docs/desempenho.md` (como ler as métricas e a linha de base medida)

**Interfaces:**
- Produces: `medir<T>(nome: string, fn: () => Promise<T>): Promise<T>` e `marcar(nome: string): void` em `mobile/lib/desempenho.ts`; `relatorioDesempenho(): { nome: string; ms: number }[]` (últimas 50 medições).

- [ ] **Step 1: Testes falhando.**
  - `desempenho.test.ts`: `medir("x", async () => 1)` devolve 1 e registra `{ nome: "x", ms ≥ 0 }`; erro dentro de `fn` é relançado e ainda registra a medição com nome `"x (erro)"`; guarda no máximo 50 itens.
  - `desempenho.spec.ts` (Playwright, Chromium): para `/pt`, `/pt/catalogo` e uma página de produto, coleta TTFB (`performance.getEntriesByType('navigation')[0].responseStart`), FCP, LCP (PerformanceObserver `largest-contentful-paint`, `buffered: true`) e CLS (`layout-shift` sem `hadRecentInput`); grava `web/test-results/desempenho.json` e falha só acima de orçamentos generosos (LCP ≤ 4000 ms, CLS ≤ 0,1 em build de produção local), para pegar regressão grave sem ficar instável.
- [ ] **Step 2:** rodar → FAIL (módulos inexistentes).
- [ ] **Step 3: Implementar.**
  - Site, usuários reais: `<SpeedInsights />` de `@vercel/speed-insights/next` no layout (mede LCP, INP, CLS, TTFB de quem visita; painel "Speed Insights" na Vercel — o usuário precisa ativar no projeto, anotar em `docs/desempenho.md`).
  - CI: o job de testes roda `desempenho.spec.ts` e escreve uma tabela (página × TTFB/FCP/LCP/CLS) em `$GITHUB_STEP_SUMMARY`, para comparar PR a PR.
  - App: `medir` em volta das consultas de catálogo, preços e carrinho; `marcar("abertura-pronta")` quando a sessão é lida (tempo desde o início do JS). Em desenvolvimento (`__DEV__`) cada medição vai para o console como `[desempenho] catalogo 182 ms`; em produção só fica em memória (sem enviar dados para fora).
  - `docs/desempenho.md`: o que cada métrica significa em português simples, onde ver (Vercel, resumo do CI, console do Expo), e a **linha de base** medida agora (números do CI e do app no iPhone pelo Expo).
- [ ] **Step 4:** testes → PASS; `npm run lint && npx tsc --noEmit`; `cd mobile && npx tsc --noEmit && npx jest`.
- [ ] **Step 5: Commit** `:zap: feat: Métricas de desempenho no site (Speed Insights e CI) e no app`.
