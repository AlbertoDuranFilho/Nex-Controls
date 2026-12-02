import { appendFileSync } from "node:fs";
import { randomUUID } from "node:crypto";
import { expect, test } from "@playwright/test";
import { criarProduto, removerProdutos } from "./fixtures";
import { gravarRelatorio, medirPagina, ORCAMENTO, tabelaMarkdown, type Metricas } from "./desempenho";

const sufixo = randomUUID().slice(0, 8).toUpperCase();
const codigo = `DS${sufixo}`;
let slug = "";
const resultados: Metricas[] = [];

test.beforeAll(async () => {
  const p = await criarProduto({ codigo, nome: `Placa Desempenho ${sufixo}`, preco: 100 });
  slug = p.slug;
  const r = await fetch("http://localhost:3000/api/revalidar", {
    method: "POST",
    headers: { "x-revalidate-secret": "e2e-revalidar" },
  });
  expect(r.status).toBe(200);
});

test.afterAll(async () => {
  await removerProdutos([codigo]);
  if (resultados.length === 0) return;
  gravarRelatorio(resultados);
  const resumo = process.env.GITHUB_STEP_SUMMARY;
  if (resumo) {
    appendFileSync(resumo, `\n### Desempenho do site (build de produção no CI)\n\n${tabelaMarkdown(resultados)}\n`);
  }
});

// Cada página é aberta numa página nova do navegador (sem cache entre elas).
for (const [nome, caminho] of [
  ["home", () => "/pt"],
  ["catálogo", () => "/pt/catalogo"],
  ["produto", () => `/pt/catalogo/${slug}`],
] as const) {
  test(`desempenho: ${nome}`, async ({ page }) => {
    const m = await medirPagina(page, caminho());
    resultados.push(m);
    console.log(`[desempenho] ${m.pagina} TTFB ${m.ttfb} ms, FCP ${m.fcp} ms, LCP ${m.lcp} ms, CLS ${m.cls}`);
    expect(m.lcp, "LCP acima do orçamento").toBeGreaterThan(0);
    expect(m.lcp, "LCP acima do orçamento").toBeLessThanOrEqual(ORCAMENTO.lcp);
    expect(m.cls, "CLS acima do orçamento").toBeLessThanOrEqual(ORCAMENTO.cls);
  });
}
