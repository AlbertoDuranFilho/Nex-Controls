"use client";

import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import { mapaQuantidades } from "@/lib/carrinho/quantidades";
import { createClient } from "@/lib/supabase/client";

const Contexto = createContext<Map<string, number> | null>(null);

// Mesma regra do IconeCarrinho: só o lojista logado tem carrinho. Lê uma vez por lista
// e relê quando o carrinho muda (evento disparado ao adicionar e na página do carrinho).
export default function QuantidadesCarrinho({ children }: { children: ReactNode }) {
  const [mapa, setMapa] = useState<Map<string, number>>(() => new Map());

  useEffect(() => {
    const supabase = createClient();
    let ativo = true;

    async function carregar() {
      const { data } = await supabase.auth.getSession();
      if (data.session?.user?.app_metadata?.papel !== "lojista") {
        if (ativo) setMapa(new Map());
        return;
      }
      const { data: linhas, error } = await supabase.from("carrinho_itens").select("produto_id, quantidade");
      if (!ativo || error) return;
      setMapa(mapaQuantidades(linhas));
    }

    carregar();
    const { data } = supabase.auth.onAuthStateChange(() => {
      carregar();
    });
    window.addEventListener("carrinho:atualizado", carregar);
    return () => {
      ativo = false;
      data.subscription.unsubscribe();
      window.removeEventListener("carrinho:atualizado", carregar);
    };
  }, []);

  return <Contexto.Provider value={mapa}>{children}</Contexto.Provider>;
}

/** Quantas unidades do produto estão no carrinho do lojista (0 fora do provider ou sem carrinho). */
export function useQuantidadeNoCarrinho(produtoId: string): number {
  return useContext(Contexto)?.get(produtoId) ?? 0;
}
