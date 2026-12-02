import { randomUUID } from "node:crypto";
import { expect, test, type Page } from "@playwright/test";
import { admin, criarAdmin, criarProduto, limparUsuarios, removerProdutos, sql } from "./fixtures";

const SEGREDO = "e2e-revalidar";
const sufixo = randomUUID().slice(0, 6).toUpperCase();
const IMAGEM = "https://exemplo.com/nex.png";
const codigos: string[] = [];

// A home é ISR (5 min) e lê banners (tag "banners") e produtos (tag "catalogo"): depois de
// mexer no banco pelo service role, invalida as duas tags.
async function revalidar() {
  const r = await fetch("http://localhost:3000/api/revalidar", {
    method: "POST",
    headers: { "x-revalidate-secret": SEGREDO },
  });
  expect(r.status).toBe(200);
}

type Banner = { titulo: string; en?: string; ordem?: number; inicio?: string; link_url?: string | null };

async function criarBanner(b: Banner) {
  const { data, error } = await admin()
    .from("banners")
    .insert({
      textos: {
        pt: { selo: "Novidade", titulo: b.titulo, texto: "Texto do destaque", link_rotulo: "Conhecer", imagem_alt: "Placa" },
        en: b.en ? { titulo: b.en } : {},
        es: {},
      },
      imagem_url: IMAGEM,
      link_url: b.link_url === undefined ? "/pt/catalogo" : b.link_url,
      ordem: b.ordem ?? -1000,
      ...(b.inicio ? { inicio: b.inicio } : {}),
    })
    .select("id")
    .single();
  if (error) throw error;
  return data.id as string;
}

async function apagarBanners() {
  await admin().from("banners").delete().like("textos->pt->>titulo", `%${sufixo}`);
}

// Esconde (e depois devolve) o que já está no banco, para testar os estados vazios.
async function semBannersNoAr<T>(fn: () => Promise<T>) {
  const ids = (await sql<{ id: string }>(
    "select id from public.banners where ativo and inicio <= now() and (fim is null or fim > now())",
  )).map((r) => r.id);
  await sql("update public.banners set ativo = false where id = any($1)", [ids]);
  try {
    await revalidar();
    return await fn();
  } finally {
    await sql("update public.banners set ativo = true where id = any($1)", [ids]);
  }
}

async function semLancamentos<T>(fn: () => Promise<T>) {
  const ids = (await sql<{ id: string }>("select id from public.produtos where lancamento")).map((r) => r.id);
  await sql("update public.produtos set lancamento = false where id = any($1)", [ids]);
  try {
    await revalidar();
    return await fn();
  } finally {
    await sql("update public.produtos set lancamento = true where id = any($1)", [ids]);
  }
}

async function novoProduto(dados: Parameters<typeof criarProduto>[0]) {
  codigos.push(dados.codigo);
  return criarProduto(dados);
}

async function entrarComoAdmin(page: Page) {
  const cred = await criarAdmin();
  await page.goto("/pt/cliente/login");
  await page.getByLabel("Email", { exact: true }).fill(cred.email);
  await page.getByLabel("Senha", { exact: true }).fill(cred.senha);
  await page.getByRole("button", { name: "Entrar", exact: true }).click();
  await expect(page).toHaveURL("/pt/admin");
}

// Rótulo da faixa nos 3 idiomas: Destaques / Highlights / Destacados.
const destaques = (page: Page) => page.getByRole("region", { name: /destaques|highlights|destacados/i });

test.afterEach(async () => {
  await apagarBanners();
  await revalidar();
});

test.afterAll(async () => {
  await removerProdutos(codigos);
  await limparUsuarios();
  await revalidar();
});

test("topo com vídeo, título e os dois botões, sem nenhum azul", async ({ page }) => {
  await page.goto("/pt");
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  await expect(page.getByRole("link", { name: "Ver catálogo", exact: true })).toHaveAttribute("href", "/pt/catalogo");
  await expect(page.getByRole("link", { name: "Quero ser cliente" })).toHaveAttribute("href", "/pt#contato");
  // Pôster como imagem responsiva (srcset do next/image), carregada com prioridade.
  const poster = page.locator('section[aria-labelledby="titulo-topo"] img[src*="bg-video-poster"]');
  await expect(poster).toHaveAttribute("srcset", /w=640/);
  await expect(poster).not.toHaveAttribute("loading", "lazy");
  await expect(page.locator('link[rel="preload"][as="image"][imagesrcset*="bg-video-poster"]')).toHaveCount(1);
  await expect(page.locator('[class*="blue-"],[class*="cyan-"],[class*="sky-"]')).toHaveCount(0);
});

test("dois banners no ar: mostra o 1º e o Próximo leva ao 2º", async ({ page }) => {
  await criarBanner({ titulo: `Primeiro ${sufixo}`, ordem: -1000 });
  await criarBanner({ titulo: `Segundo ${sufixo}`, ordem: -999 });
  await revalidar();
  await page.goto("/pt");
  const faixa = destaques(page);
  await expect(faixa.getByRole("heading", { name: `Primeiro ${sufixo}` })).toBeVisible();
  await expect(faixa.getByRole("heading", { name: `Segundo ${sufixo}` })).toHaveCount(0);
  await faixa.getByRole("button", { name: "Próximo" }).click();
  await expect(faixa.getByRole("heading", { name: `Segundo ${sufixo}` })).toBeVisible();
  await expect(faixa.getByRole("heading", { name: `Primeiro ${sufixo}` })).toHaveCount(0);
  await faixa.getByRole("button", { name: "Ir para o destaque 1" }).click();
  await expect(faixa.getByRole("heading", { name: `Primeiro ${sufixo}` })).toBeVisible();
});

test("sem banners no ar a faixa não existe", async ({ page }) => {
  await semBannersNoAr(async () => {
    await page.goto("/pt");
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    await expect(destaques(page)).toHaveCount(0);
  });
});

test("banner agendado para amanhã não aparece", async ({ page }) => {
  const amanha = new Date(Date.now() + 24 * 3600 * 1000).toISOString();
  await criarBanner({ titulo: `Agendado ${sufixo}`, inicio: amanha });
  await revalidar();
  await page.goto("/pt");
  await expect(page.getByText(`Agendado ${sufixo}`)).toHaveCount(0);
});

test("banner criado no admin aparece em /pt e em inglês em /en; desativado some", async ({ page }) => {
  const titulo = `Admin ${sufixo}`;
  const tituloEn = `Admin EN ${sufixo}`;
  await entrarComoAdmin(page);
  await page.goto("/pt/admin/banners/novo");
  await page.getByLabel("Título em português *").fill(titulo);
  await page.getByLabel("Descrição da imagem em português *").fill("Placa de controle");
  await page.getByLabel("Ordem (menor primeiro)").fill("-1000");
  await page.getByRole("button", { name: "EN", exact: true }).click();
  await page.getByLabel("Título em inglês").fill(tituloEn);
  await page.getByLabel("Endereço da imagem (https://)").fill(IMAGEM);
  await page.getByRole("button", { name: "Salvar banner" }).click();
  await expect(page).toHaveURL(/\/pt\/admin\/banners\/[0-9a-f-]{36}$/);

  await page.goto("/pt");
  await expect(destaques(page).getByRole("heading", { name: titulo })).toBeVisible();
  await page.goto("/en");
  await expect(destaques(page).getByRole("heading", { name: tituloEn })).toBeVisible();

  await page.goto("/pt/admin/banners");
  await page.getByRole("row", { name: new RegExp(titulo) }).getByRole("button", { name: "Desativar" }).click();
  await expect(page.getByRole("row", { name: new RegExp(titulo) })).toContainText("Desativado");

  await page.goto("/pt");
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  await expect(page.getByText(titulo)).toHaveCount(0);
});

test("link interno do banner segue o idioma de quem visita", async ({ page }) => {
  await criarBanner({ titulo: `Link ${sufixo}`, link_url: "/pt/catalogo" });
  await revalidar();
  await page.goto("/es");
  await expect(destaques(page).getByRole("link", { name: "Conhecer" })).toHaveAttribute("href", "/es/catalogo");
});

test("lançamentos: até 4 cartões com o selo e Ver todos filtra o catálogo", async ({ page }) => {
  for (let i = 1; i <= 5; i++) {
    await novoProduto({ codigo: `HL${i}${sufixo}`, nome: `Placa Home Nova ${i} ${sufixo}`, preco: 100, lancamento: true });
  }
  await revalidar();
  await page.goto("/pt");
  const secao = page.locator("section#lancamentos");
  await expect(secao).toBeVisible();
  const cartoes = secao.getByRole("article");
  await expect(cartoes).toHaveCount(4);
  for (const c of await cartoes.all()) {
    await expect(c.getByText("Lançamento", { exact: true })).toBeVisible();
  }
  await expect(secao.getByRole("link", { name: /Ver todos/ })).toHaveAttribute("href", "/pt/catalogo?lancamentos=1");
  await expect(page.getByRole("navigation").first().getByRole("link", { name: "Lançamentos" })).toHaveAttribute(
    "href",
    "#lancamentos",
  );
});

test("sem lançamentos a seção e o link do menu somem", async ({ page }) => {
  await semLancamentos(async () => {
    await page.goto("/pt");
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    await expect(page.locator("section#lancamentos")).toHaveCount(0);
    await expect(page.getByRole("navigation").first().getByRole("link", { name: "Lançamentos" })).toHaveCount(0);
  });
});

test("busca da home leva ao catálogo filtrado", async ({ page }) => {
  await page.goto("/pt");
  const busca = page.locator("section#catalogo").getByRole("searchbox", { name: "Buscar produto" });
  await busca.fill("4703");
  await busca.press("Enter");
  await expect(page).toHaveURL("/pt/catalogo?q=4703");
});

test("app sem os links das lojas mostra Em breve nas lojas", async ({ page }) => {
  await page.goto("/pt");
  const app = page.locator("section#app");
  await expect(app.getByText("Em breve nas lojas")).toBeVisible();
  await expect(app.getByRole("link", { name: /Google Play|App Store/ })).toHaveCount(0);
});

test("sobre a Nex com as 4 colunas", async ({ page }) => {
  await page.goto("/pt");
  const sobre = page.locator("section#sobre");
  for (const t of ["Placas protegidas", "Bivolt automático", "10+ países", "Suporte técnico"]) {
    await expect(sobre.getByRole("heading", { name: t })).toBeVisible();
  }
});

test("seletor de idioma no cabeçalho sobre o vídeo troca para EN mantendo a home", async ({ page }) => {
  await page.goto("/pt");
  const nav = page.getByRole("navigation").first();
  await nav.getByRole("button", { name: "Português" }).click();
  await nav.getByRole("button", { name: "English" }).click();
  await expect(page).toHaveURL("/en");
  await expect(page.getByRole("link", { name: "See catalog" })).toBeVisible();
});

test("conteúdo aparece sem JavaScript", async ({ browser }) => {
  const ctx = await browser.newContext({ javaScriptEnabled: false });
  const page = await ctx.newPage();
  await page.goto("/pt");
  await expect(page.locator("section#sobre").getByRole("heading", { name: "Placas protegidas" })).toBeVisible();
  await expect(page.locator("section#contato")).toBeVisible();
  await ctx.close();
});

test("reduzir movimento: vídeo sem autoplay e carrossel parado", async ({ page }) => {
  await criarBanner({ titulo: `Parado A ${sufixo}`, ordem: -1000 });
  await criarBanner({ titulo: `Parado B ${sufixo}`, ordem: -999 });
  await revalidar();
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/pt");
  const video = page.locator("video");
  await expect(video).not.toHaveAttribute("autoplay", /.*/);
  expect(await video.evaluate((v: HTMLVideoElement) => v.paused)).toBe(true);
  const faixa = destaques(page);
  await expect(faixa.getByRole("heading", { name: `Parado A ${sufixo}` })).toBeVisible();
  await page.waitForTimeout(7000);
  await expect(faixa.getByRole("heading", { name: `Parado A ${sufixo}` })).toBeVisible();
  expect(await video.evaluate((v: HTMLVideoElement) => v.paused)).toBe(true);
});

test("sem reduzir movimento o carrossel avança sozinho", async ({ page }) => {
  await criarBanner({ titulo: `Auto A ${sufixo}`, ordem: -1000 });
  await criarBanner({ titulo: `Auto B ${sufixo}`, ordem: -999 });
  await revalidar();
  await page.goto("/pt");
  await page.mouse.move(0, 0);
  await expect(destaques(page).getByRole("heading", { name: `Auto B ${sufixo}` })).toBeVisible({ timeout: 9000 });
});

test("reCAPTCHA só carrega quando a pessoa usa o formulário de contato", async ({ page }) => {
  await page.goto("/pt");
  await page.waitForLoadState("load");
  await page.waitForTimeout(1500);
  const scripts = page.locator('script[src*="recaptcha"]');
  await expect(scripts).toHaveCount(0);
  await expect(page.locator('iframe[src*="recaptcha"]')).toHaveCount(0);
  // Com a chave configurada (no build), focar um campo injeta o widget; sem ela, nada muda.
  await page.locator("section#contato").getByLabel("Nome completo").focus();
  if (process.env.NEXT_PUBLIC_RECAPTCHA_SITE_KEY) {
    await expect(page.locator('iframe[src*="recaptcha"]')).toHaveCount(1, { timeout: 15000 });
    await expect(page.locator("section#contato").getByRole("button", { name: "Enviar" })).toBeDisabled();
  } else {
    await expect(page.locator("section#contato").getByRole("button", { name: "Enviar" })).toBeEnabled();
  }
});

test("economia de dados: vídeo fica só no pôster, sem tocar", async ({ page }) => {
  await page.addInitScript(() => {
    Object.defineProperty(navigator, "connection", { value: { saveData: true }, configurable: true });
  });
  await page.goto("/pt");
  const video = page.locator("video");
  await expect(video).toHaveAttribute("preload", "none");
  await page.waitForTimeout(2500);
  expect(await video.evaluate((v: HTMLVideoElement) => v.paused)).toBe(true);
});

test.describe("celular", () => {
  test.use({ viewport: { width: 390, height: 844 } });

  test("vídeo começa sem preload e só toca depois do carregamento", async ({ page }) => {
    await page.goto("/pt");
    const video = page.locator("video");
    await expect(video).toHaveAttribute("preload", "none");
    await expect.poll(() => video.evaluate((v: HTMLVideoElement) => !v.paused), { timeout: 10000 }).toBe(true);
  });
});
