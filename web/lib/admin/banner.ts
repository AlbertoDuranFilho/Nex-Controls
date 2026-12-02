// Validação pura do formulário de banner do painel admin (sem I/O). Espelha as regras do banco
// (banner_textos_validos e checks de public.banners).
import { lerData } from "@/lib/admin/datas";
import { texto } from "@/lib/admin/formulario";

export type TextosBanner = { selo: string; titulo: string; texto: string; link_rotulo: string; imagem_alt: string };

export type DadosBanner = {
  textos: { pt: TextosBanner; en: Partial<TextosBanner>; es: Partial<TextosBanner> };
  imagem_url: string;
  link_url: string | null;
  ordem: number;
  ativo: boolean;
  inicio: string;
  fim: string | null;
};

export type ResultadoBanner = { ok: true; dados: DadosBanner } | { ok: false; erro: string };

export type SituacaoBanner = "no_ar" | "agendado" | "encerrado" | "desativado";

export const IDIOMAS_BANNER = ["pt", "en", "es"] as const;
export const CAMPOS_BANNER = ["selo", "titulo", "texto", "link_rotulo", "imagem_alt"] as const;

const LIMITES: Record<(typeof CAMPOS_BANNER)[number], { max: number; erro: string }> = {
  selo: { max: 20, erro: "O selo pode ter no máximo 20 caracteres." },
  titulo: { max: 80, erro: "O título pode ter no máximo 80 caracteres." },
  texto: { max: 160, erro: "O texto pode ter no máximo 160 caracteres." },
  link_rotulo: { max: 30, erro: "O texto do botão pode ter no máximo 30 caracteres." },
  imagem_alt: { max: 200, erro: "A descrição da imagem pode ter no máximo 200 caracteres." },
};

const ERRO_LINK = "Link inválido: use um caminho do site (/pt/...) ou https://.";
// Caminho do site ("/x", mas não "//x" nem "/\x") ou https://. Sem caracteres de controle (tab e
// quebra de linha em "/\t/x" o navegador remove, virando "//x", um redirecionamento externo).
const LINK = /^(\/([^/\\]|$)|https:\/\/)/;
const CONTROLE = /[\u0000-\u001f\u007f]/;

const tamanho = (s: string) => [...s].length; // caracteres, como o length() do Postgres

export function validarBanner(form: FormData): ResultadoBanner {
  const lidos = {} as Record<(typeof IDIOMAS_BANNER)[number], Partial<TextosBanner>>;
  for (const idioma of IDIOMAS_BANNER) {
    const t: Partial<TextosBanner> = {};
    for (const campo of CAMPOS_BANNER) {
      const v = texto(form, `${idioma}_${campo}`);
      if (tamanho(v) > LIMITES[campo].max) return { ok: false, erro: LIMITES[campo].erro };
      if (v) t[campo] = v;
    }
    lidos[idioma] = t;
  }

  const pt = lidos.pt;
  if (!pt.titulo) return { ok: false, erro: "Informe o título em português." };
  if (!pt.imagem_alt) return { ok: false, erro: "Descreva a imagem em português (acessibilidade)." };

  const imagem = texto(form, "imagem_url");
  if (!/^https:\/\/\S+$/.test(imagem)) {
    return { ok: false, erro: "Informe a imagem do banner (endereço https://)." };
  }

  const link = texto(form, "link_url");
  if (link && (!LINK.test(link) || CONTROLE.test(link))) return { ok: false, erro: ERRO_LINK };
  if (link && !pt.link_rotulo) return { ok: false, erro: "Informe o texto do botão." };

  const inicioBruto = lerData(texto(form, "inicio"), false);
  const fimBruto = lerData(texto(form, "fim"), true);
  if (inicioBruto === undefined || fimBruto === undefined) return { ok: false, erro: "Data inválida." };
  const inicio = inicioBruto ?? new Date().toISOString();
  if (fimBruto && new Date(fimBruto) <= new Date(inicio)) {
    return { ok: false, erro: "O fim deve ser depois do início." };
  }

  const ordemBruta = texto(form, "ordem");
  if (ordemBruta && !/^\d{1,6}$/.test(ordemBruta)) return { ok: false, erro: "A ordem deve ser um número inteiro." };

  return {
    ok: true,
    dados: {
      textos: {
        pt: { selo: pt.selo ?? "", titulo: pt.titulo, texto: pt.texto ?? "", link_rotulo: pt.link_rotulo ?? "", imagem_alt: pt.imagem_alt },
        en: lidos.en,
        es: lidos.es,
      },
      imagem_url: imagem,
      link_url: link || null,
      ordem: ordemBruta ? Number(ordemBruta) : 0,
      ativo: form.get("ativo") === "on",
      inicio,
      fim: fimBruto,
    },
  };
}

export function situacaoBanner(
  b: { ativo: boolean; inicio: string; fim: string | null },
  agora: Date,
): SituacaoBanner {
  if (!b.ativo) return "desativado";
  if (new Date(b.inicio) > agora) return "agendado";
  if (b.fim && new Date(b.fim) <= agora) return "encerrado";
  return "no_ar";
}
