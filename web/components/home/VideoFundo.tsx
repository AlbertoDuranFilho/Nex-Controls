"use client";

import { useEffect, useRef } from "react";

const LARGURA_DESKTOP = "(min-width: 768px)";

type ConexaoNavegador = { connection?: { saveData?: boolean } };

// Vídeo do topo. O HTML do servidor vem sem autoplay e com preload="none" (só o pôster): o vídeo
// nunca disputa banda com o LCP. No navegador:
// - "reduzir movimento" ou economia de dados → fica só o pôster;
// - computador (≥ 768 px) → toca logo;
// - celular → só depois do `load` e de um momento ocioso.
export default function VideoFundo() {
  const ref = useRef<HTMLVideoElement>(null);

  useEffect(() => {
    const video = ref.current;
    if (!video) return;
    if ((navigator as Navigator & ConexaoNavegador).connection?.saveData) return;

    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    let liberado = false;
    const tocar = () => {
      liberado = true;
      if (!mq.matches) video.play().catch(() => {});
    };
    const aoMudar = () => {
      if (mq.matches) video.pause();
      else if (liberado) video.play().catch(() => {});
    };
    mq.addEventListener("change", aoMudar);

    if (window.matchMedia(LARGURA_DESKTOP).matches) {
      tocar();
      return () => mq.removeEventListener("change", aoMudar);
    }

    let idOcioso: number | undefined;
    let idTempo: ReturnType<typeof setTimeout> | undefined;
    const quandoOcioso = () => {
      if ("requestIdleCallback" in window) idOcioso = window.requestIdleCallback(tocar, { timeout: 3000 });
      else idTempo = setTimeout(tocar, 1500);
    };
    if (document.readyState === "complete") quandoOcioso();
    else window.addEventListener("load", quandoOcioso, { once: true });

    return () => {
      mq.removeEventListener("change", aoMudar);
      window.removeEventListener("load", quandoOcioso);
      if (idOcioso !== undefined) window.cancelIdleCallback(idOcioso);
      if (idTempo !== undefined) clearTimeout(idTempo);
    };
  }, []);

  return (
    <video
      ref={ref}
      muted
      playsInline
      loop
      preload="none"
      poster="/videos/bg-video-poster.jpg"
      aria-hidden="true"
      tabIndex={-1}
      // O arquivo tem faixas pretas embutidas (≈8% em cima e embaixo): a ampliação as tira do quadro.
      className="absolute inset-0 size-full scale-[1.2] object-cover"
    >
      <source src="/videos/bg-video.webm" type="video/webm" />
    </video>
  );
}
