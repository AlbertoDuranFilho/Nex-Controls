import { mkdirSync, writeFileSync } from "node:fs";
import type { Page } from "@playwright/test";

// Coleta de métricas de carregamento (as mesmas que a Vercel mede em visitantes reais).

export type Metricas = {
  pagina: string;
  /** ms até o servidor começar a responder */
  ttfb: number;
  /** ms até aparecer o primeiro conteúdo */
  fcp: number;
  /** ms até o maior elemento da tela aparecer */
  lcp: number;
  /** deslocamento visual acumulado (sem unidade) */
  cls: number;
};

type Coletado = { ttfb: number; fcp: number; lcp: number; cls: number };

// Orçamentos generosos (build de produção local): pegam regressão grave sem ficar instáveis.
export const ORCAMENTO = { lcp: 4000, cls: 0.1 } as const;

function arredondar(n: number, casas: number): number {
  const f = 10 ** casas;
  return Math.round(n * f) / f;
}

/** Abre a página, espera carregar e devolve TTFB, FCP, LCP e CLS. */
export async function medirPagina(page: Page, caminho: string): Promise<Metricas> {
  // Observadores registrados antes de qualquer script da página.
  await page.addInitScript(() => {
    const w = window as unknown as { __lcp: number; __cls: number };
    w.__lcp = 0;
    w.__cls = 0;
    new PerformanceObserver((lista) => {
      for (const e of lista.getEntries()) w.__lcp = e.startTime;
    }).observe({ type: "largest-contentful-paint", buffered: true });
    new PerformanceObserver((lista) => {
      for (const e of lista.getEntries() as unknown as { value: number; hadRecentInput: boolean }[]) {
        if (!e.hadRecentInput) w.__cls += e.value;
      }
    }).observe({ type: "layout-shift", buffered: true });
  });
  await page.goto(caminho, { waitUntil: "load" });
  // Dá tempo de o LCP e as mudanças de layout finais serem registrados.
  await page.waitForTimeout(1500);

  const c = await page.evaluate<Coletado>(() => {
    const w = window as unknown as { __lcp: number; __cls: number };
    const nav = performance.getEntriesByType("navigation")[0] as PerformanceNavigationTiming;
    const fcp = performance.getEntriesByName("first-contentful-paint")[0];
    return { ttfb: nav.responseStart, fcp: fcp?.startTime ?? 0, lcp: w.__lcp, cls: w.__cls };
  });
  return {
    pagina: caminho,
    ttfb: Math.round(c.ttfb),
    fcp: Math.round(c.fcp),
    lcp: Math.round(c.lcp),
    cls: arredondar(c.cls, 4),
  };
}

export function tabelaMarkdown(linhas: readonly Metricas[]): string {
  const cab = "| Página | TTFB (ms) | FCP (ms) | LCP (ms) | CLS |\n|---|---:|---:|---:|---:|";
  const corpo = linhas.map((m) => `| \`${m.pagina}\` | ${m.ttfb} | ${m.fcp} | ${m.lcp} | ${m.cls} |`);
  return [cab, ...corpo].join("\n");
}

export function gravarRelatorio(linhas: readonly Metricas[], arquivo = "test-results/desempenho.json"): void {
  mkdirSync("test-results", { recursive: true });
  writeFileSync(arquivo, JSON.stringify({ geradoEm: new Date().toISOString(), paginas: linhas }, null, 2));
}
