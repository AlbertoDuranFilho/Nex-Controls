"use client";

import { useEffect, useRef, useState } from "react";
import { useTranslations } from "next-intl";
import { ChevronLeft, ChevronRight } from "lucide-react";
import BannerSlide, { type DadosSlide } from "@/components/banners/BannerSlide";

export type SlideCarrossel = DadosSlide & { id: string };

const INTERVALO_MS = 6000;
const LIMIAR_ARRASTO_PX = 40;

const botaoSeta =
  "grid size-10 place-items-center rounded-full border border-marca-cinza-200 bg-marca-branco text-marca-preto transition-colors duration-200 " +
  "hover:border-marca-preto focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-marca-preto focus-visible:ring-offset-2 motion-reduce:transition-none";

// Um banner por vez, com troca por opacidade (500 ms). Troca sozinho a cada 6 s só com mais de um
// banner e sem "reduzir movimento"; pausa com o mouse em cima ou com o foco dentro. Setas, pontinhos
// e arrastar (toque). Altura fixa (a do BannerSlide): nada empurra o layout.
export default function CarrosselBanners({ banners }: { banners: SlideCarrossel[] }) {
  const t = useTranslations("home.banners");
  const [atual, setAtual] = useState(0);
  const [mouseDentro, setMouseDentro] = useState(false);
  const [focoDentro, setFocoDentro] = useState(false);
  // Começa parado (HTML do servidor); só liga depois de saber que não há "reduzir movimento".
  const [reduzir, setReduzir] = useState(true);
  const inicioArrasto = useRef<number | null>(null);
  const total = banners.length;
  const varios = total > 1;
  const rodando = varios && !reduzir && !mouseDentro && !focoDentro;

  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    const ler = () => setReduzir(mq.matches);
    ler();
    mq.addEventListener("change", ler);
    return () => mq.removeEventListener("change", ler);
  }, []);

  useEffect(() => {
    if (!rodando) return;
    const id = setInterval(() => setAtual((a) => (a + 1) % total), INTERVALO_MS);
    return () => clearInterval(id);
  }, [rodando, total, atual]);

  const ir = (i: number) => setAtual(((i % total) + total) % total);

  return (
    <section
      aria-roledescription={t("carrossel")}
      aria-label={t("rotulo")}
      className="mx-auto w-full max-w-7xl px-4 pt-10 sm:px-6 md:pt-14"
      onMouseEnter={() => setMouseDentro(true)}
      onMouseLeave={() => setMouseDentro(false)}
      onFocus={() => setFocoDentro(true)}
      onBlur={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget)) setFocoDentro(false);
      }}
    >
      <div
        aria-live={rodando ? "off" : "polite"}
        className="relative h-[26rem] touch-pan-y md:h-[260px]"
        onPointerDown={(e) => {
          if (varios && e.pointerType !== "mouse") inicioArrasto.current = e.clientX;
        }}
        onPointerUp={(e) => {
          const inicio = inicioArrasto.current;
          inicioArrasto.current = null;
          if (inicio === null) return;
          const dx = e.clientX - inicio;
          if (dx <= -LIMIAR_ARRASTO_PX) ir(atual + 1);
          else if (dx >= LIMIAR_ARRASTO_PX) ir(atual - 1);
        }}
        onPointerCancel={() => (inicioArrasto.current = null)}
      >
        {banners.map((b, i) => {
          const ativo = i === atual;
          return (
            <div
              key={b.id}
              role="group"
              aria-roledescription={t("slide")}
              aria-label={t("posicao", { n: i + 1, total })}
              aria-hidden={!ativo}
              inert={!ativo}
              className={`absolute inset-0 transition-opacity duration-500 ease-out motion-reduce:transition-none ${
                ativo ? "opacity-100" : "pointer-events-none opacity-0"
              }`}
            >
              {/* Sem prioridade: a faixa fica abaixo do topo (88svh); no celular disputaria o LCP. */}
              <BannerSlide banner={b} />
            </div>
          );
        })}
      </div>

      {varios ? (
        <div className="mt-4 flex items-center justify-center gap-4">
          <button type="button" onClick={() => ir(atual - 1)} aria-label={t("anterior")} className={botaoSeta}>
            <ChevronLeft aria-hidden className="size-4" />
          </button>
          <div className="flex items-center gap-1">
            {banners.map((b, i) => (
              <button
                key={b.id}
                type="button"
                onClick={() => ir(i)}
                aria-label={t("irPara", { n: i + 1 })}
                aria-current={i === atual ? "true" : undefined}
                className="group grid h-6 place-items-center px-1 focus-visible:outline-none"
              >
                <span
                  className={`block h-1 rounded-full transition-all duration-300 group-focus-visible:ring-2 group-focus-visible:ring-marca-preto group-focus-visible:ring-offset-2 motion-reduce:transition-none ${
                    i === atual ? "w-5 bg-marca-preto" : "w-1.5 bg-marca-cinza-300 group-hover:bg-marca-cinza-500"
                  }`}
                />
              </button>
            ))}
          </div>
          <button type="button" onClick={() => ir(atual + 1)} aria-label={t("proximo")} className={botaoSeta}>
            <ChevronRight aria-hidden className="size-4" />
          </button>
        </div>
      ) : null}
    </section>
  );
}
