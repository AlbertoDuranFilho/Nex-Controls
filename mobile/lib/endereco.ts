import { textos } from "@/constants/textos";
import { supabase } from "./supabase";

// Endereço de entrega editado no próprio app. Mesmas regras de web/services/minha-conta.ts
// (salvarEndereco): CEP com 8 dígitos, logradouro/número/bairro/cidade obrigatórios, UF válida.
// A RLS (lojistas_update_proprio) e o grant de colunas garantem que só o próprio lojista grava.

export type Endereco = {
  cep: string;
  logradouro: string;
  numero: string;
  complemento: string;
  bairro: string;
  cidade: string;
  uf: string;
};

export type CampoEndereco = keyof Endereco;
export type ErrosEndereco = Partial<Record<CampoEndereco, string>>;

export const UFS = [
  "AC",
  "AL",
  "AP",
  "AM",
  "BA",
  "CE",
  "DF",
  "ES",
  "GO",
  "MA",
  "MT",
  "MS",
  "MG",
  "PA",
  "PB",
  "PR",
  "PE",
  "PI",
  "RJ",
  "RN",
  "RS",
  "RO",
  "RR",
  "SC",
  "SP",
  "SE",
  "TO",
] as const;

/** Tamanhos máximos (os mesmos do site). */
export const LIMITES: Record<CampoEndereco, number> = {
  cep: 9,
  logradouro: 150,
  numero: 20,
  complemento: 80,
  bairro: 80,
  cidade: 80,
  uf: 2,
};

const digitos = (v: string) => v.replace(/\D/g, "");

export function normalizarCep(v: string): string | null {
  const d = digitos(v);
  return d.length === 8 ? d : null;
}

/** 00000-000 enquanto digita. */
export function mascaraCep(v: string | null | undefined): string {
  const d = digitos(v ?? "").slice(0, 8);
  return d.length > 5 ? `${d.slice(0, 5)}-${d.slice(5)}` : d;
}

export function ufValida(v: string): boolean {
  return (UFS as readonly string[]).includes(v);
}

export function validarEndereco(v: Endereco): ErrosEndereco {
  const t = textos.endereco.erros;
  const erros: ErrosEndereco = {};
  if (!normalizarCep(v.cep)) erros.cep = t.cep;
  for (const campo of ["logradouro", "numero", "bairro", "cidade"] as const) {
    if (!v[campo].trim()) erros[campo] = t.obrigatorio;
  }
  // CEP e UF já têm a própria regra; aqui só o tamanho dos textos livres.
  for (const campo of ["logradouro", "numero", "complemento", "bairro", "cidade"] as const) {
    if (!erros[campo] && v[campo].trim().length > LIMITES[campo]) erros[campo] = t.longo;
  }
  if (!ufValida(v.uf.trim().toUpperCase())) erros.uf = t.uf;
  return erros;
}

export type EnderecoCep = {
  logradouro: string;
  bairro: string;
  cidade: string;
  uf: string;
};

/** ViaCEP. Nunca lança: falha, timeout e CEP inexistente viram null (não bloqueiam o salvar). */
export async function buscarCep(
  cep: string,
  fetchFn: typeof fetch = fetch,
  timeoutMs = 4000,
): Promise<EnderecoCep | null> {
  const normalizado = normalizarCep(cep);
  if (!normalizado) return null;
  const controller = new AbortController();
  let timer: ReturnType<typeof setTimeout> | undefined;
  const consulta = (async (): Promise<EnderecoCep | null> => {
    try {
      const r = await fetchFn(`https://viacep.com.br/ws/${normalizado}/json/`, {
        signal: controller.signal,
      });
      if (!r.ok) return null;
      const j = (await r.json()) as {
        erro?: boolean | string;
        logradouro?: string;
        bairro?: string;
        localidade?: string;
        uf?: string;
      };
      if (!j || j.erro) return null;
      return {
        logradouro: j.logradouro ?? "",
        bairro: j.bairro ?? "",
        cidade: j.localidade ?? "",
        uf: j.uf ?? "",
      };
    } catch {
      return null;
    }
  })();
  const limite = new Promise<null>((resolve) => {
    timer = setTimeout(() => {
      controller.abort();
      resolve(null);
    }, timeoutMs);
  });
  try {
    return await Promise.race([consulta, limite]);
  } finally {
    clearTimeout(timer);
  }
}

/** Grava o endereço do lojista logado. Lança Error com mensagem amigável se não salvar. */
export async function salvarEndereco(usuarioId: string, v: Endereco): Promise<void> {
  const cep = normalizarCep(v.cep);
  if (!cep) throw new Error(textos.endereco.erros.cep);
  const { data, error } = await supabase
    .from("lojistas")
    .update({
      cep,
      logradouro: v.logradouro.trim(),
      numero: v.numero.trim(),
      complemento: v.complemento.trim() || null,
      bairro: v.bairro.trim(),
      cidade: v.cidade.trim(),
      uf: v.uf.trim().toUpperCase(),
    })
    .eq("id", usuarioId)
    .select("id");
  if (error || !data || data.length === 0) throw new Error(textos.endereco.erros.salvar);
}
