"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";

// Entrada suave (sobe 16px e clareia) quando o bloco fica ≥ 15% visível; uma vez só.
// A classe .revelar só entra depois de montar: no HTML do servidor (e sem JS) o bloco já aparece.
// Reduzir movimento: o CSS deixa sempre visível, sem transição (globals.css).
export default function Revelar({ children, className = "" }: { children: ReactNode; className?: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const [estado, setEstado] = useState<"ssr" | "oculto" | "revelado">("ssr");

  useEffect(() => {
    const el = ref.current;
    if (!el || typeof IntersectionObserver === "undefined") return;
    // Já visível ao montar (ex.: voltou à página rolada): não esconde para depois mostrar.
    const r = el.getBoundingClientRect();
    if (r.top < window.innerHeight * 0.85 && r.bottom > 0) return;
    setEstado("oculto");
    const obs = new IntersectionObserver(
      ([e]) => {
        if (e.isIntersecting) {
          setEstado("revelado");
          obs.disconnect();
        }
      },
      { threshold: 0.15 },
    );
    obs.observe(el);
    return () => obs.disconnect();
  }, []);

  const classe = estado === "ssr" ? "" : estado === "oculto" ? "revelar" : "revelar revelado";
  return (
    <div ref={ref} className={`${classe} ${className}`.trim()}>
      {children}
    </div>
  );
}
