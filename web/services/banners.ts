import { createPublicClient } from "@/lib/supabase/publico";
import type { Json } from "@/types/database";

export type BannerPublico = {
  id: string;
  selo: string | null;
  titulo: string;
  texto: string | null;
  link_rotulo: string | null;
  link_url: string | null;
  imagem_url: string;
  imagem_alt: string;
};

type TextosPublicos = Omit<BannerPublico, "id" | "imagem_url" | "link_url">;

const IDIOMAS = ["pt", "en", "es"];

function objeto(v: unknown): Record<string, unknown> {
  return v && typeof v === "object" && !Array.isArray(v) ? (v as Record<string, unknown>) : {};
}

function preenchido(v: unknown): string | null {
  return typeof v === "string" && v.trim() !== "" ? v : null;
}

// Campo a campo: idioma pedido → pt. String vazia conta como ausente (o pt guarda opcionais vazios como "").
export function textoBanner(textos: Json | undefined, locale: string): TextosPublicos {
  const todos = objeto(textos);
  const pt = objeto(todos.pt);
  const local = objeto(todos[locale]);
  const campo = (c: keyof TextosPublicos) => preenchido(local[c]) ?? preenchido(pt[c]);
  return {
    selo: campo("selo"),
    titulo: campo("titulo") ?? "",
    texto: campo("texto"),
    link_rotulo: campo("link_rotulo"),
    imagem_alt: campo("imagem_alt") ?? "",
  };
}

// O banner é o mesmo nos 3 idiomas: um link interno cadastrado como /pt/... leva quem está em
// /en para /en/...; caminho sem idioma ganha o prefixo; https:// fica como está.
export function localizarLink(link: string | null, locale: string): string | null {
  if (!link || !link.startsWith("/")) return link;
  const m = link.match(/^\/([a-z]{2})(?=[/?#]|$)/);
  if (m && IDIOMAS.includes(m[1])) return `/${locale}${link.slice(3)}`;
  return link === "/" ? `/${locale}` : `/${locale}${link}`;
}

type Linha = { id: string; textos: Json; imagem_url: string; link_url: string | null };

// A RLS só entrega ao anônimo os banners no ar (ativo e no período). Cache de 5 min com a tag
// "banners" (o admin invalida ao salvar). Falha vira lista vazia: a home nunca cai por banner.
export async function listarBannersVisiveis(locale: string): Promise<BannerPublico[]> {
  try {
    const { data, error } = await createPublicClient({ revalidate: 300, tags: ["banners"] })
      .from("banners")
      .select("id, textos, imagem_url, link_url")
      .order("ordem", { ascending: true })
      .order("inicio", { ascending: true })
      .limit(20);
    if (error) throw new Error(error.message);
    return (data as Linha[]).map((l) => ({
      id: l.id,
      ...textoBanner(l.textos, locale),
      link_url: l.link_url,
      imagem_url: l.imagem_url,
    }));
  } catch (e) {
    console.error("Falha ao carregar os banners da home:", e);
    return [];
  }
}
