# Feedback de uso: cards, carrinho e endereço — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Nome inteiro nos cards, destaque de produto já no carrinho e endereço com "Alterar" no carrinho — no site e no app.

**Architecture:** Mudanças só de front (site Next.js em `web/`, app Expo em `mobile/`); nenhuma migration. As quantidades do carrinho vêm de `carrinho_itens` (RLS já restringe ao lojista) e o endereço vem do cadastro do lojista (`lojistas`), que o site lê por `obterMeuCadastro()` e o app por `buscarMeuCadastro(usuarioId)`.

**Tech Stack:** Next.js 15 + next-intl + Tailwind (site, vitest + Playwright); Expo Router + React Native (app, jest + Testing Library).

**Spec:** `docs/superpowers/specs/2026-12-19-feedback-cards-carrinho-endereco-design.md`

## Global Constraints

- Branch `feedback-cards` (PR próprio; o #12 já foi mergeado só com os e-mails). Commits em português com gitmoji, terminando com `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`.
- Visual preto e branco da Nex (tokens `marca-*` no site, `cores.*` no app). Nada de azul.
- Textos do site nos três idiomas (`web/messages/{pt,en,es}.json`); app só em português (`mobile/constants/textos.ts`).
- Textos pt exatos: "{quantidade} no carrinho", "Adicionar mais", "Entregar em", "Alterar", "Cadastrar endereço" (já existe), "Você ainda não cadastrou um endereço de entrega.", "Depois de salvar, você volta para o carrinho.".
- Visitante, admin e conta inativa: cards sem nenhum destaque de carrinho.
- `?voltar=` só aceita o valor `carrinho`; qualquer outro valor é ignorado (sem redirecionamento para URL livre).
- Verificação ao fim de cada tarefa: site `cd web && npx vitest run && npx tsc --noEmit`; app `cd mobile && npx jest && npx tsc --noEmit`.

## Review Focus

- Produto removido do carrinho (ou carrinho esvaziado ao gerar pedido): o destaque some do card ao voltar ao catálogo — site relê no evento `carrinho:atualizado`, app relê ao focar a aba.
- Endereço sem complemento: linha 1 sem vírgula sobrando ("Rua A, 10").
- Endereço incompleto (falta só o bairro, por exemplo): quadro no estado "sem endereço", nunca linhas com buracos.
- `?voltar=https://outro.site` ou `?voltar=pedidos`: página de endereço se comporta como sem parâmetro.
- Lojista com o mesmo produto em quantidade 0 não existe (RPC remove), mas o mapa deve tratar ausência como 0.

---

### Task 1: Nome inteiro nos cards (site e app)

**Files:**
- Modify: `web/components/ProductCard.tsx` (h3 do nome)
- Modify: `mobile/components/ProductCard.tsx` (Text `nome-produto`)
- Test: `mobile/components/__tests__/ProductCard.test.tsx`

- [ ] **Step 1: Teste (app):** em `ProductCard.test.tsx`, `it("mostra o nome inteiro, sem limite de linhas")`: renderiza um produto com nome longo e espera `getByTestId("nome-produto").props.numberOfLines` `toBeUndefined()`.
- [ ] **Step 2:** `cd mobile && npx jest components/__tests__/ProductCard.test.tsx` → FAIL (hoje é 2).
- [ ] **Step 3:** Remover `numberOfLines={2}` do nome no app; no site, trocar a classe do `h3` de `line-clamp-2 min-h-[2lh] text-sm …` para a mesma sem `line-clamp-2 min-h-[2lh]`.
- [ ] **Step 4:** Jest passa; `cd web && npx tsc --noEmit` limpo.
- [ ] **Step 5: Commit** `:lipstick: feat: Nome inteiro do produto nos cards`.

### Task 2: Site — destaque de produto no carrinho

**Files:**
- Create: `web/lib/carrinho/quantidades.ts`, `web/lib/carrinho/quantidades.test.ts`
- Create: `web/components/catalogo/QuantidadesCarrinho.tsx`
- Modify: `web/components/catalogo/PrecosCatalogo.tsx` (envolver children com o provider)
- Modify: `web/components/ProductCard.tsx`, `web/components/catalogo/AdicionarAoCarrinho.tsx`
- Modify: `web/messages/{pt,en,es}.json` (`catalog.noCarrinho`, `catalog.adicionarMais`)
- Test: `web/e2e/catalogo.spec.ts`

**Interfaces:**
- Produces: `mapaQuantidades(linhas: { produto_id: string; quantidade: number }[] | null | undefined): Map<string, number>` (soma por produto, ignora quantidade ≤ 0 ou não numérica); `useQuantidadeNoCarrinho(produtoId: string): number` (0 fora do provider ou sem sessão de lojista); prop nova `rotuloAdicionar?: string` em `AdicionarAoCarrinho`.

- [ ] **Step 1: Teste** `quantidades.test.ts`: `mapaQuantidades([{produto_id:"a",quantidade:2},{produto_id:"a",quantidade:1},{produto_id:"b",quantidade:0}])` → `get("a") === 3`, `has("b") === false`; `mapaQuantidades(null).size === 0`.
- [ ] **Step 2:** `npx vitest run lib/carrinho/quantidades.test.ts` → FAIL.
- [ ] **Step 3:** Implementar `mapaQuantidades`. Provider `QuantidadesCarrinho` (client): mesma regra do `IconeCarrinho` — só lê com `papel === "lojista"`; `select("produto_id, quantidade")` em `carrinho_itens`; relê em `carrinho:atualizado` e em `onAuthStateChange`. `PrecosCatalogo` passa a renderizar `<QuantidadesCarrinho>{children}</QuantidadesCarrinho>` dentro do seu provider.
- [ ] **Step 4:** `ProductCard`: com `n = useQuantidadeNoCarrinho(produto.id) > 0` e estado de preço `preco`: `article` ganha `border-2 border-marca-preto shadow-md` (no lugar de `border border-marca-cinza-200`); selo `absolute top-3 right-3` preto redondo com `ShoppingCart` e contador branco (aria-label = texto de `noCarrinho`); acima do `AdicionarAoCarrinho`, linha com `Check` + `t("noCarrinho", { quantidade: n })` (`data-testid="no-carrinho"`); `AdicionarAoCarrinho` recebe `rotuloAdicionar={t("adicionarMais")}` (no compacto, o rótulo curto do botão usa esse texto quando presente). Se `SeloLancamento` ocupa o canto direito, o selo do carrinho desce para baixo dele (conferir a posição atual e não sobrepor).
- [ ] **Step 5: e2e** em `catalogo.spec.ts`, `test("card mostra quantidade no carrinho depois de adicionar")`: lojista logado adiciona 3 de um produto no card → o card exibe "3 no carrinho" e o botão "Adicionar mais"; recarregar a página mantém "3 no carrinho".
- [ ] **Step 6:** vitest + tsc limpos; e2e `npx playwright test e2e/catalogo.spec.ts` (Supabase local) passa.
- [ ] **Step 7: Commit** `:sparkles: feat: Card mostra quando o produto já está no carrinho`.

### Task 3: App — destaque de produto no carrinho

**Files:**
- Modify: `mobile/lib/contagem-carrinho.tsx`
- Modify: `mobile/components/ProductCard.tsx`, `mobile/app/(abas)/index.tsx`, `mobile/constants/textos.ts`
- Test: `mobile/lib/__tests__/` (contagem), `mobile/components/__tests__/ProductCard.test.tsx`, `TelaCatalogo.test.tsx`

**Interfaces:**
- Produces: `ValorContagemCarrinho.quantidadeDe(produtoId: string): number`; `mapaQuantidades` com a mesma assinatura do site, exportada de `contagem-carrinho.tsx`; prop `quantidadeNoCarrinho?: number` em `ProductCard`; `textos.catalogo.noCarrinho(n: number): string` ("3 no carrinho").

- [ ] **Step 1: Testes:** `mapaQuantidades` (mesmos casos da Task 2); `ProductCard` com `quantidadeNoCarrinho={3}` mostra "3 no carrinho" (`testID="no-carrinho"`) e o cartão tem `borderColor` `cores.texto`/preto e `borderWidth` 2; com 0 ou ausente não mostra nada; `TelaCatalogo`: ao ganhar foco chama `atualizarContagem`.
- [ ] **Step 2:** `npx jest` dos três arquivos → FAIL.
- [ ] **Step 3:** Provider: `atualizarContagem` passa a selecionar `produto_id, quantidade`, guarda o mapa e deriva `contagem` da soma; `definirContagem` continua só ajustando o número; sem permissão, mapa vazio. Card: borda preta 2 px, selo `Selo` escuro com "🛒 N" ao lado do código, linha "✓ N no carrinho" acima do `BlocoCompra`. Catálogo: passa `quantidadeNoCarrinho={quantidadeDe(item.id)}` e chama `atualizarContagem` em `useFocusEffect`; incluir a quantidade em `extraData` da `FlatList` para re-renderizar.
- [ ] **Step 4:** `npx jest && npx tsc --noEmit` limpos.
- [ ] **Step 5: Commit** `:sparkles: feat: App destaca produto já no carrinho`.

### Task 4: Site — endereço no carrinho com "Alterar"

**Files:**
- Create: `web/lib/conta/endereco-entrega.ts`, `web/lib/conta/endereco-entrega.test.ts`
- Modify: `web/src/app/[locale]/cliente/(area)/carrinho/page.tsx`, `web/components/carrinho/Carrinho.tsx`
- Modify: `web/src/app/[locale]/cliente/(area)/endereco/page.tsx`, `web/components/conta/FormEndereco.tsx`
- Modify: `web/messages/{pt,en,es}.json` (`carrinho.entregarEm`, `carrinho.alterarEndereco`, `carrinho.semEnderecoTexto`, `conta.endereco.voltaCarrinho`)
- Test: `web/e2e/carrinho.spec.ts` (ou o spec de carrinho existente)

**Interfaces:**
- Produces: `linhasEnderecoEntrega(c: { cep; logradouro; numero; complemento; bairro; cidade; uf } (string | null)): string[] | null` — `null` se faltar cep, logradouro, número, bairro, cidade ou UF (mesma regra do bloqueio `sem_endereco`); senão `["Logradouro, Nº, Complemento", "Bairro — Cidade/UF", "CEP 00000-000"]` (sem complemento: `"Logradouro, Nº"`). `voltarValido(valor: unknown): "carrinho" | null`. Prop nova `endereco: string[] | null` em `Carrinho`. Prop nova `voltar: "carrinho" | null` em `FormEndereco`.

- [ ] **Step 1: Testes** `endereco-entrega.test.ts`: completo com complemento → 3 linhas exatas (`"Rua A, 10, Sala 5"`, `"Centro — Recife/PE"`, `"CEP 50000-000"`); sem complemento → `"Rua A, 10"`; bairro vazio (`"  "`) → `null`; `voltarValido("carrinho") === "carrinho"`, `voltarValido("https://x.com") === null`, `voltarValido(["carrinho"]) === null`.
- [ ] **Step 2:** vitest → FAIL.
- [ ] **Step 3:** Implementar os helpers. `carrinho/page.tsx` busca `obterMeuCadastro()` junto com a simulação e passa `endereco={linhasEnderecoEntrega(cadastro)}`. Em `Carrinho.tsx`, antes do botão "Gerar pedido": quadro "Entregar em" (ícone `MapPin`, linhas do endereço, link "Alterar" para `/${locale}/cliente/endereco?voltar=carrinho`); com `endereco === null`, quadro tracejado com `semEnderecoTexto` e link `cadastrarEndereco` (mesmo destino). Remover `sem_endereco` da lista de bloqueios exibida (o botão continua desativado pelo bloqueio).
- [ ] **Step 4:** Página de endereço lê `searchParams.voltar` com `voltarValido` e passa a `FormEndereco`; com `voltar`, mostra `voltaCarrinho` acima do formulário e, quando o estado da ação vira `ok`, faz `router.push(\`/${locale}/cliente/carrinho\`)`.
- [ ] **Step 5: e2e:** `test("carrinho mostra o endereço e Alterar volta ao carrinho")`: lojista com endereço e item no carrinho vê "Entregar em" e o logradouro; clica "Alterar", troca o número, salva → URL termina em `/cliente/carrinho` e o quadro mostra o número novo. `test("sem endereço mostra Cadastrar endereço e não gera pedido")`.
- [ ] **Step 6:** vitest + tsc + e2e do carrinho e `e2e/conta.spec.ts` passam.
- [ ] **Step 7: Commit** `:sparkles: feat: Carrinho mostra o endereço de entrega e permite alterar`.

### Task 5: App — endereço no carrinho com "Alterar"

**Files:**
- Modify: `mobile/app/(abas)/carrinho.tsx`, `mobile/constants/textos.ts`
- Test: `mobile/components/__tests__/TelaCarrinho.test.tsx`

**Interfaces:**
- Consumes: `buscarMeuCadastro(usuarioId)` e `linhasEndereco(c)` de `mobile/lib/conta.ts` (já existem).
- Produces: textos `t.entregarEm` "Entregar em", `t.alterarEndereco` "Alterar", `t.semEnderecoTexto`.

- [ ] **Step 1: Testes** em `TelaCarrinho.test.tsx`: com cadastro completo, mostra "Entregar em" e as linhas (`testID="entregar-em"`), e tocar "Alterar" chama `router.push("/endereco")`; com endereço incompleto, mostra `semEnderecoTexto` e "Cadastrar endereço" (o `testID="cadastrar-endereco"` existente passa a ficar no quadro); ao focar a aba de novo, o cadastro é relido.
- [ ] **Step 2:** jest → FAIL.
- [ ] **Step 3:** Carregar o cadastro junto com `recalcular` (no foco e ao voltar ao app); quadro acima do botão de gerar pedido, no estilo dos outros blocos do resumo; remover o item `sem_endereco` da lista de bloqueios exibida.
- [ ] **Step 4:** `npx jest && npx tsc --noEmit` limpos.
- [ ] **Step 5: Commit** `:sparkles: feat: App mostra o endereço de entrega no carrinho`.
