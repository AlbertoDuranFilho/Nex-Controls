import { randomUUID } from "node:crypto";
import { expect, test, type Page } from "@playwright/test";
import { admin, criarLojista, criarProduto, darDesconto, removerProdutos } from "./fixtures";

const SEGREDO = "e2e-revalidar";
const sufixo = randomUUID().slice(0, 8).toUpperCase();
const codigos: string[] = [];

// A lista e o detalhe são cacheados (ISR, 1h): invalida a tag como a Task 5 fará pelo admin.
async function novoProduto(dados: Parameters<typeof criarProduto>[0]) {
  codigos.push(dados.codigo);
  const p = await criarProduto(dados);
  const r = await fetch("http://localhost:3000/api/revalidar", {
    method: "POST",
    headers: { "x-revalidate-secret": SEGREDO },
  });
  expect(r.status).toBe(200);
  return p;
}

async function logar(page: Page, u: { email: string; senha: string }) {
  await page.goto("/pt/cliente/login");
  await page.getByLabel("Senha", { exact: true }).fill(u.senha);
  await page.getByLabel("Email", { exact: true }).fill(u.email);
  await page.getByRole("button", { name: "Entrar", exact: true }).click();
  await expect(page).toHaveURL("/pt/catalogo");
}

test.afterAll(async () => {
  await removerProdutos(codigos);
});

test("visitante vê o produto na lista e nenhum preço", async ({ page }) => {
  const nome = `Placa Visitante ${sufixo}`;
  await novoProduto({ codigo: `V${sufixo}`, nome, preco: 100 });
  await page.goto("/pt/catalogo");
  await expect(page.getByText(nome)).toBeVisible();
  const cartao = page.getByRole("article").filter({ hasText: nome });
  await expect(cartao.getByRole("link", { name: "Entre para ver preços" })).toHaveAttribute(
    "href",
    `/pt/cliente/login?next=${encodeURIComponent("/pt/catalogo")}`,
  );
  await expect(cartao.getByRole("button", { name: /carrinho/ })).toHaveCount(0);
  await expect(page.locator("main")).not.toContainText("R$");
});

test("lançamento mostra o selo no cartão; produto comum não", async ({ page }) => {
  const novo = `Placa Nova ${sufixo}`;
  const comum = `Placa Comum ${sufixo}`;
  await novoProduto({ codigo: `LN${sufixo}`, nome: novo, preco: 100, lancamento: true });
  await novoProduto({ codigo: `LC${sufixo}`, nome: comum, preco: 100 });
  await page.goto("/pt/catalogo");
  const cartaoNovo = page.getByRole("article").filter({ hasText: novo });
  await expect(cartaoNovo.getByText("Lançamento", { exact: true })).toBeVisible();
  const cartaoComum = page.getByRole("article").filter({ hasText: comum });
  await expect(cartaoComum).toBeVisible();
  await expect(cartaoComum.getByText("Lançamento", { exact: true })).toHaveCount(0);
});

test("?lancamentos=1 mostra só lançamentos", async ({ page }) => {
  const novo = `Placa Filtro Nova ${sufixo}`;
  const comum = `Placa Filtro Comum ${sufixo}`;
  await novoProduto({ codigo: `FN${sufixo}`, nome: novo, preco: 100, lancamento: true });
  await novoProduto({ codigo: `FC${sufixo}`, nome: comum, preco: 100 });
  await page.goto("/pt/catalogo?lancamentos=1");
  await expect(page.getByText(novo)).toBeVisible();
  await expect(page.getByText(comum)).toHaveCount(0);
  await expect(page.getByLabel("Só lançamentos")).toBeChecked();
});

test("?q= já vem filtrado, com o campo de busca preenchido", async ({ page }) => {
  const alvo = `Placa Alvo ${sufixo}`;
  const outro = `Placa Outra ${sufixo}`;
  await novoProduto({ codigo: `QA${sufixo}`, nome: alvo, preco: 100 });
  await novoProduto({ codigo: `QB${sufixo}`, nome: outro, preco: 100 });
  await page.goto(`/pt/catalogo?q=QA${sufixo}`);
  await expect(page.getByLabel("Buscar produto")).toHaveValue(`QA${sufixo}`);
  await expect(page.getByText(alvo)).toBeVisible();
  await expect(page.getByText(outro)).toHaveCount(0);
});

for (const largura of [320, 360, 1280]) {
  test(`selo de lançamento não cruza o código nem sai do cartão (${largura} px)`, async ({ page }) => {
    const nome = `Placa Selo ${largura} ${sufixo}`;
    await novoProduto({ codigo: `SL${largura}${sufixo}`, nome, preco: 100, lancamento: true });
    await page.setViewportSize({ width: largura, height: 900 });
    await page.goto(`/pt/catalogo?q=${encodeURIComponent(nome)}`);
    const cartao = page.getByRole("article").filter({ hasText: nome });
    const selo = cartao.getByText("Lançamento", { exact: true });
    await expect(selo).toBeVisible();
    const m = await cartao.evaluate((art) => {
      const spans = [...art.querySelectorAll("span")];
      const r = (el: Element) => el.getBoundingClientRect();
      const codigo = spans.find((s) => s.textContent?.startsWith("SL"))!;
      const selo = spans.find((s) => s.textContent === "Lançamento")!;
      const nome = art.querySelector("h3")!;
      const a = r(codigo), b = r(selo), c = r(art), n = r(nome);
      const cruza = (x: DOMRect, y: DOMRect) => !(x.right <= y.left || y.right <= x.left || x.bottom <= y.top || y.bottom <= x.top);
      return {
        cruzaCodigo: cruza(a, b),
        cruzaNome: cruza(b, n),
        dentro: b.left >= c.left && b.right <= c.right,
        pagina: document.documentElement.scrollWidth,
      };
    });
    expect(m.cruzaCodigo).toBe(false);
    expect(m.cruzaNome).toBe(false);
    expect(m.dentro).toBe(true);
    expect(m.pagina).toBeLessThanOrEqual(largura);
  });
}

test("no celular (360 px, es) o botão de entrar do visitante cabe no cartão", async ({ page }) => {
  const nome = `Placa Estreita ${sufixo}`;
  await novoProduto({ codigo: `E${sufixo}`, nome, preco: 100 });
  await page.setViewportSize({ width: 360, height: 800 });
  await page.goto("/es/catalogo");
  const cartao = page.getByRole("article").filter({ hasText: nome });
  const botao = cartao.getByRole("link", { name: "Inicia sesión para ver precios" });
  await expect(botao).toBeVisible();
  const medidas = await botao.evaluate((el) => {
    const b = el.getBoundingClientRect();
    const c = el.closest("article")!.getBoundingClientRect();
    return {
      scroll: el.scrollWidth,
      client: el.clientWidth,
      dentro: b.left >= c.left - 0.5 && b.right <= c.right + 0.5,
      pagina: document.documentElement.scrollWidth,
    };
  });
  expect(medidas.scroll).toBeLessThanOrEqual(medidas.client);
  expect(medidas.dentro).toBe(true);
  expect(medidas.pagina).toBeLessThanOrEqual(360);
});

test("lojista adiciona pelo cartão e o contador do carrinho muda", async ({ page }) => {
  const u = await criarLojista();
  const nome = `Placa Cartao ${sufixo}`;
  await novoProduto({ codigo: `C${sufixo}`, nome, preco: 80 });
  await logar(page, u);
  await page.getByLabel("Buscar produto").fill(`C${sufixo}`);

  const cartao = page.getByRole("article").filter({ hasText: nome });
  await expect(cartao.getByText(/R\$\s80,00/)).toBeVisible();
  await expect(page.getByTestId("icone-carrinho")).toHaveAttribute("aria-label", "Carrinho: 0");

  await cartao.getByRole("button", { name: `Aumentar quantidade de ${nome}` }).click();
  await expect(cartao.getByLabel(`Quantidade de ${nome}`, { exact: true })).toHaveValue("2");
  await cartao.getByRole("button", { name: `Adicionar ${nome} ao carrinho` }).click();
  await expect(cartao.getByRole("button", { name: `Adicionar ${nome} ao carrinho` })).toContainText(
    "Adicionado",
  );
  // Confirmação para leitor de tela na região viva do cartão.
  await expect(cartao.locator("[aria-live=polite]")).toContainText(`${nome} adicionado ao carrinho`);
  await expect(page.getByTestId("icone-carrinho")).toHaveAttribute("aria-label", "Carrinho: 2");
});

test("cartão mostra quantos já estão no carrinho e continua deixando adicionar", async ({ page }) => {
  const u = await criarLojista();
  const nome = `Placa No Carrinho ${sufixo}`;
  await novoProduto({ codigo: `K${sufixo}`, nome, preco: 70 });
  await logar(page, u);
  await page.getByLabel("Buscar produto").fill(`K${sufixo}`);

  const cartao = page.getByRole("article").filter({ hasText: nome });
  await expect(cartao.getByText(/R\$\s70,00/)).toBeVisible();
  await expect(cartao.getByTestId("no-carrinho")).toHaveCount(0);

  await cartao.getByLabel(`Quantidade de ${nome}`, { exact: true }).fill("3");
  await cartao.getByRole("button", { name: `Adicionar ${nome} ao carrinho` }).click();
  await expect(cartao.getByTestId("no-carrinho")).toHaveText("3 no carrinho");
  await expect(cartao.getByTestId("selo-carrinho")).toHaveAccessibleName("3 no carrinho");

  // Depois de recarregar continua marcado; o botão segue "Adicionar" (rótulo maior espremia a quantidade).
  await page.reload();
  await page.getByLabel("Buscar produto").fill(`K${sufixo}`);
  await expect(cartao.getByTestId("no-carrinho")).toHaveText("3 no carrinho");
  await expect(cartao.getByRole("button", { name: `Adicionar ${nome} ao carrinho` })).toHaveText("Adicionar");
});

test("cartão no carrinho mantém a quantidade visível e o nome longo dentro do cartão", async ({ page }) => {
  const u = await criarLojista();
  // Nome real com códigos colados por barra: sem espaço para quebrar, vazava para fora do cartão.
  const nome = `Módulo Multimodelos BRB39/CRB36/CRG36/CRB39/CRM45/CRM47/CRM50 ${sufixo}`;
  await novoProduto({ codigo: `QL${sufixo}`, nome, preco: 49.9 });
  await logar(page, u);
  await page.getByLabel("Buscar produto").fill(`QL${sufixo}`);

  const cartao = page.getByRole("article").filter({ hasText: nome });
  await cartao.getByRole("button", { name: `Adicionar ${nome} ao carrinho` }).click();
  await expect(cartao.getByTestId("no-carrinho")).toHaveText("1 no carrinho");

  const titulo = await cartao
    .getByRole("heading")
    .evaluate((el) => ({ scroll: el.scrollWidth, client: el.clientWidth }));
  expect(titulo.scroll).toBeLessThanOrEqual(titulo.client);

  const campo = cartao.getByLabel(`Quantidade de ${nome}`, { exact: true });
  await expect(campo).toHaveValue("1");
  const largura = await campo.evaluate((el) => el.getBoundingClientRect().width);
  expect(largura).toBeGreaterThanOrEqual(24);
});

test("botão do cartão não passa da borda enquanto adiciona", async ({ page }) => {
  const u = await criarLojista();
  const nome = `Placa Adicionando ${sufixo}`;
  await novoProduto({ codigo: `ZD${sufixo}`, nome, preco: 98 });
  await logar(page, u);
  await page.getByLabel("Buscar produto").fill(`ZD${sufixo}`);

  const cartao = page.getByRole("article").filter({ hasText: nome });
  const botao = cartao.getByRole("button", { name: `Adicionar ${nome} ao carrinho` });
  await expect(cartao.getByText(/R\$\s98,00/)).toBeVisible();

  // Segura a ação do servidor para medir o botão no estado "carregando".
  let soltar = () => {};
  const segurando = new Promise<void>((r) => (soltar = r));
  await page.route("**/*", async (rota) => {
    if (rota.request().method() === "POST" && rota.request().headers()["next-action"]) await segurando;
    await rota.continue();
  });
  await botao.click();
  await expect(botao).toHaveAttribute("aria-busy", "true");

  const medidas = await cartao.evaluate((el) => {
    const b = el.querySelector("button[aria-busy=true]")!.getBoundingClientRect();
    const c = el.getBoundingClientRect();
    return { botao: b.right, cartao: c.right };
  });
  expect(medidas.botao).toBeLessThanOrEqual(medidas.cartao);

  soltar();
  await expect(cartao.getByTestId("no-carrinho")).toHaveText("1 no carrinho");
});

test("produto sem preço aparece como sob consulta no cartão, sem botão de adicionar", async ({ page }) => {
  const u = await criarLojista();
  const nome = `Placa Consulta ${sufixo}`;
  const { id } = await novoProduto({ codigo: `S${sufixo}`, nome, preco: 10 });
  const { error } = await admin().from("produto_precos").delete().eq("produto_id", id);
  expect(error).toBeNull();
  await logar(page, u);

  const cartao = page.getByRole("article").filter({ hasText: nome });
  await expect(cartao.getByText("Sob consulta")).toBeVisible();
  await expect(cartao.getByRole("button", { name: /ao carrinho/ })).toHaveCount(0);
});

test("detalhe mostra especificação e link do manual; sem preço para visitante", async ({ page }) => {
  const manual = "https://res.cloudinary.com/demo/raw/upload/manual.pdf";
  const { slug } = await novoProduto({
    codigo: `D${sufixo}`,
    nome: `Placa Detalhe ${sufixo}`,
    preco: 100,
    manual_url: manual,
    especificacoes: [{ nome: "Tensão", valor: "24 V" }],
  });
  await page.goto(`/pt/catalogo/${slug}`);
  await page.getByRole("button", { name: "Especificações Técnicas" }).click();
  await expect(page.getByText("Tensão")).toBeVisible();
  await expect(page.getByText("24 V")).toBeVisible();
  await expect(page.getByRole("link", { name: /Baixar Manual/ })).toHaveAttribute("href", manual);
  await expect(page.getByRole("link", { name: /Entrar para ver o preço/ })).toHaveAttribute(
    "href",
    `/pt/cliente/login?next=${encodeURIComponent(`/pt/catalogo/${slug}`)}`,
  );
  await expect(page.locator("main")).not.toContainText("R$");
});

test("produto inexistente dá 404", async ({ page }) => {
  const r = await page.goto("/pt/catalogo/nao-existe-" + sufixo.toLowerCase());
  expect(r?.status()).toBe(404);
});

test("lojista com 10% vê preço riscado, adiciona 2 e o carrinho mostra 2", async ({ page }) => {
  const u = await criarLojista();
  const { id, slug } = await novoProduto({
    codigo: `L${sufixo}`,
    nome: `Placa Lojista ${sufixo}`,
    preco: 100,
  });
  await darDesconto(u.id, id, 10);
  await logar(page, u);
  await page.goto(`/pt/catalogo/${slug}`);

  await expect(page.getByTestId("preco-final")).toContainText(/R\$\s90,00/);
  await expect(page.getByTestId("preco-tabela")).toContainText(/R\$\s100,00/);

  await page.getByLabel("Quantidade").fill("2");
  await page.getByRole("button", { name: "Adicionar ao carrinho" }).click();
  await expect(page.getByText("Adicionado ao carrinho")).toBeVisible();
  await expect(page.getByRole("link", { name: "Ver carrinho" })).toBeVisible();
  await expect(page.getByTestId("icone-carrinho")).toContainText("2");
});

test("lojista desativado vê aviso de conta inativa", async ({ page }) => {
  const u = await criarLojista({ ativo: false });
  const { slug } = await novoProduto({
    codigo: `I${sufixo}`,
    nome: `Placa Inativa ${sufixo}`,
    preco: 100,
  });
  await logar(page, u);
  await expect(page.getByRole("status").filter({ hasText: "Seu cadastro está inativo." })).toBeVisible();
  await expect(page.getByRole("link", { name: "Fale com a Nex para liberar os preços." })).toHaveAttribute(
    "href",
    "/pt#contato",
  );
  await page.goto(`/pt/catalogo/${slug}`);
  await expect(page.getByText(/conta.*inativa/i)).toBeVisible();
  await expect(page.getByRole("button", { name: "Adicionar ao carrinho" })).toHaveCount(0);
});

test("quantidade 0 desabilita o botão e não chama a action", async ({ page }) => {
  const u = await criarLojista();
  const { slug } = await novoProduto({
    codigo: `Q${sufixo}`,
    nome: `Placa Quantidade ${sufixo}`,
    preco: 50,
  });
  await logar(page, u);
  await page.goto(`/pt/catalogo/${slug}`);

  const acoes: string[] = [];
  page.on("request", (req) => {
    if (req.method() === "POST" && req.headers()["next-action"]) acoes.push(req.url());
  });

  const botao = page.getByRole("button", { name: "Adicionar ao carrinho" });
  await expect(botao).toBeEnabled();
  await page.getByLabel("Quantidade").fill("0");
  await expect(botao).toBeDisabled();
  await botao.click({ force: true });
  await page.getByLabel("Quantidade").fill("10000");
  await expect(botao).toBeDisabled();
  await page.waitForTimeout(500);
  expect(acoes).toHaveLength(0);
});
