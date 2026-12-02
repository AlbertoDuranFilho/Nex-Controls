import { randomUUID } from "node:crypto";
import { expect, test, type Page } from "@playwright/test";
import { admin, criarAdmin, limparUsuarios } from "./fixtures";

const sufixo = randomUUID().slice(0, 6).toUpperCase();
const titulo = `Banner ${sufixo}`;
const tituloEn = `Banner EN ${sufixo}`;
const IMAGEM = "https://exemplo.com/nex.png";

async function entrar(page: Page, cred: { email: string; senha: string }) {
  await page.goto("/pt/cliente/login");
  await page.getByLabel("Email", { exact: true }).fill(cred.email);
  await page.getByLabel("Senha", { exact: true }).fill(cred.senha);
  await page.getByRole("button", { name: "Entrar", exact: true }).click();
  await expect(page).toHaveURL("/pt/admin");
}

async function apagarBanners() {
  await admin().from("banners").delete().like("textos->pt->>titulo", `%${sufixo}`);
}

test.afterEach(async () => {
  await apagarBanners();
  await limparUsuarios();
});

// A home ganha o carrossel na tarefa seguinte; aqui a visibilidade vale pela situação da lista
// ("No ar" = a mesma regra da RLS) e o conteúdo, pela pré-visualização com o BannerSlide.
test("admin cria banner pt/en, vê No ar, a prévia em inglês, desativa e exclui", async ({ page }) => {
  await entrar(page, await criarAdmin());
  await page.goto("/pt/admin/banners");
  await page.getByRole("link", { name: "Novo banner" }).click();

  await page.getByLabel("Título em português *").fill(titulo);
  await page.getByLabel("Descrição da imagem em português *").fill("Placa de controle");
  await page.getByRole("button", { name: "EN", exact: true }).click();
  await page.getByLabel("Título em inglês").fill(tituloEn);
  await page.getByLabel("Endereço da imagem (https://)").fill(IMAGEM);

  // Prévia no idioma da aba: en mostra o título em inglês; es cai para o português.
  const previa = page.getByTestId("previa-banner");
  await expect(previa.getByRole("heading")).toHaveText(tituloEn);
  await page.getByRole("button", { name: "ES", exact: true }).click();
  await expect(previa.getByRole("heading")).toHaveText(titulo);
  await page.getByRole("button", { name: "PT", exact: true }).click();
  await expect(previa.getByRole("heading")).toHaveText(titulo);

  await page.getByRole("button", { name: "Salvar banner" }).click();
  await expect(page).toHaveURL(/\/pt\/admin\/banners\/[0-9a-f-]{36}$/);
  await page.getByRole("button", { name: "EN", exact: true }).click();
  await expect(page.getByTestId("previa-banner").getByRole("heading")).toHaveText(tituloEn);

  await page.goto("/pt/admin/banners");
  const linha = page.getByRole("row", { name: new RegExp(titulo) });
  await expect(linha).toContainText("No ar");
  await expect(linha).toContainText("sem fim");

  await linha.getByRole("button", { name: "Desativar" }).click();
  await expect(page.getByRole("row", { name: new RegExp(titulo) })).toContainText("Desativado");

  page.once("dialog", (d) => d.accept());
  await page.getByRole("row", { name: new RegExp(titulo) }).getByRole("button", { name: "Excluir" }).click();
  await expect(page.getByRole("row", { name: new RegExp(titulo) })).toHaveCount(0);
});

test("banner com início amanhã aparece como Agendado", async ({ page }) => {
  await entrar(page, await criarAdmin());
  await page.goto("/pt/admin/banners/novo");
  await page.getByLabel("Título em português *").fill(titulo);
  await page.getByLabel("Descrição da imagem em português *").fill("Placa de controle");
  await page.getByLabel("Endereço da imagem (https://)").fill(IMAGEM);
  const amanha = new Date(Date.now() + 24 * 3600 * 1000 - 3 * 3600 * 1000).toISOString().slice(0, 10);
  await page.getByLabel("Início").fill(`${amanha}T10:00`);
  await page.getByRole("button", { name: "Salvar banner" }).click();
  await expect(page).toHaveURL(/\/pt\/admin\/banners\/[0-9a-f-]{36}$/);

  await page.goto("/pt/admin/banners");
  await expect(page.getByRole("row", { name: new RegExp(titulo) })).toContainText("Agendado");
});

test("link inválido mostra erro e não salva", async ({ page }) => {
  await entrar(page, await criarAdmin());
  await page.goto("/pt/admin/banners/novo");
  await page.getByLabel("Título em português *").fill(titulo);
  await page.getByLabel("Descrição da imagem em português *").fill("Placa de controle");
  await page.getByLabel("Endereço da imagem (https://)").fill(IMAGEM);
  await page.getByLabel("Link do botão (opcional)").fill("//evil.com");
  await page.getByRole("button", { name: "Salvar banner" }).click();
  await expect(page.getByRole("alert").filter({ hasText: "Link inválido" })).toBeVisible();
  await expect(page).toHaveURL("/pt/admin/banners/novo");
});
