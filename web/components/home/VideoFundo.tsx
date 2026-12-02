"use client";

import { useEffect, useRef } from "react";

// Vídeo do topo. O HTML do servidor vem sem autoplay (mostra o pôster); no navegador só toca se a
// pessoa não pediu para reduzir movimento, e para se ela passar a pedir.
export default function VideoFundo() {
  const ref = useRef<HTMLVideoElement>(null);

  useEffect(() => {
    const video = ref.current;
    if (!video) return;
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    const aplicar = () => {
      if (mq.matches) video.pause();
      else video.play().catch(() => {});
    };
    aplicar();
    mq.addEventListener("change", aplicar);
    return () => mq.removeEventListener("change", aplicar);
  }, []);

  return (
    <video
      ref={ref}
      muted
      playsInline
      loop
      preload="metadata"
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
