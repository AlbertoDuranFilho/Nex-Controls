"use server";

import { revalidatePath, revalidateTag } from "next/cache";
import { exigirAdmin } from "@/lib/auth/exigir-admin";
import { createAdminClient } from "@/lib/supabase/admin";
import { UUID, texto } from "@/lib/admin/formulario";
import { validarBanner, type DadosBanner } from "@/lib/admin/banner";

import type { ResultadoAdmin } from "@/lib/admin/resultado";

export type BannerAdmin = {
  id: string;
  textos: DadosBanner["textos"];
  imagem_url: string;
  link_url: string | null;
  ordem: number;
  ativo: boolean;
  inicio: string;
  fim: string | null;
};

const erro = (mensagem: string) => ({ ok: false as const, erro: mensagem });
const ok = <T>(dados: T) => ({ ok: true as const, dados });

const MSG_GENERICA = "Não foi possível concluir a operação. Tente novamente.";
const MSG_NAO_ENCONTRADO = "Banner não encontrado.";

const COLUNAS = "id, textos, imagem_url, link_url, ordem, ativo, inicio, fim";

// Home (leitura pública com a tag "banners") e admin passam a ver o estado novo.
function revalidar() {
  revalidateTag("banners");
  revalidatePath("/[locale]", "page");
  revalidatePath("/[locale]/admin", "layout");
}

export async function listarBannersAdmin(): Promise<BannerAdmin[]> {
  await exigirAdmin();
  const { data, error } = await createAdminClient()
    .from("banners")
    .select(COLUNAS)
    .order("ordem", { ascending: true })
    .order("inicio", { ascending: false })
    .limit(500);
  if (error) throw new Error("Falha ao listar banners.");
  return data as unknown as BannerAdmin[];
}

export async function obterBannerAdmin(id: string): Promise<BannerAdmin | null> {
  await exigirAdmin();
  if (!UUID.test(id)) return null;
  const { data, error } = await createAdminClient().from("banners").select(COLUNAS).eq("id", id).maybeSingle();
  if (error) throw new Error("Falha ao obter banner.");
  return (data as unknown as BannerAdmin | null) ?? null;
}

// useActionState: `id` vazio cria; preenchido atualiza.
export async function salvarBanner(
  _anterior: ResultadoAdmin<{ id: string }> | null,
  form: FormData,
): Promise<ResultadoAdmin<{ id: string }>> {
  await exigirAdmin();

  const id = texto(form, "id");
  if (id && !UUID.test(id)) return erro(MSG_NAO_ENCONTRADO);

  const v = validarBanner(form);
  if (!v.ok) return erro(v.erro);

  const db = createAdminClient();
  if (id) {
    const { data, error } = await db.from("banners").update(v.dados).eq("id", id).select("id");
    if (error) return erro(MSG_GENERICA);
    if (!data || data.length === 0) return erro(MSG_NAO_ENCONTRADO);
    revalidar();
    return ok({ id });
  }

  const { data, error } = await db.from("banners").insert(v.dados).select("id").single();
  if (error || !data) return erro(MSG_GENERICA);
  revalidar();
  return ok({ id: data.id });
}

export async function definirBannerAtivo(id: string, ativo: boolean): Promise<ResultadoAdmin> {
  await exigirAdmin();
  if (!UUID.test(id)) return erro(MSG_NAO_ENCONTRADO);
  const { data, error } = await createAdminClient().from("banners").update({ ativo }).eq("id", id).select("id");
  if (error) return erro(MSG_GENERICA);
  if (!data || data.length === 0) return erro(MSG_NAO_ENCONTRADO);
  revalidar();
  return ok(undefined);
}

export async function excluirBanner(id: string): Promise<ResultadoAdmin> {
  await exigirAdmin();
  if (!UUID.test(id)) return erro(MSG_NAO_ENCONTRADO);
  const { data, error } = await createAdminClient().from("banners").delete().eq("id", id).select("id");
  if (error) return erro(MSG_GENERICA);
  if (!data || data.length === 0) return erro(MSG_NAO_ENCONTRADO);
  revalidar();
  return ok(undefined);
}
