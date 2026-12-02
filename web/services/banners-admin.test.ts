import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));
const revalidatePath = vi.fn();
const revalidateTag = vi.fn();
vi.mock("next/cache", () => ({
  revalidatePath: (...a: unknown[]) => revalidatePath(...a),
  revalidateTag: (...a: unknown[]) => revalidateTag(...a),
}));

const exigirAdmin = vi.fn();
const createAdminClient = vi.fn();
vi.mock("@/lib/auth/exigir-admin", () => ({ exigirAdmin: () => exigirAdmin() }));
vi.mock("@/lib/supabase/admin", () => ({ createAdminClient: () => createAdminClient() }));

import { definirBannerAtivo, excluirBanner, listarBannersAdmin, obterBannerAdmin, salvarBanner } from "./banners-admin";

const ID = "33333333-3333-4333-8333-333333333333";

function form(campos: Record<string, string> = {}) {
  const f = new FormData();
  f.set("pt_titulo", "Nova linha NX");
  f.set("pt_imagem_alt", "Placa NX");
  f.set("imagem_url", "https://res.cloudinary.com/x/a.png");
  for (const [k, v] of Object.entries(campos)) f.set(k, v);
  return f;
}

function bancoFalso(resposta: { data?: unknown; error?: unknown } = {}) {
  const insert = vi.fn();
  const update = vi.fn();
  const del = vi.fn();
  const eqs: [string, unknown][] = [];
  const b: Record<string, unknown> = {};
  const final = async () => ({ data: [{ id: ID }], error: null, ...resposta });
  b.insert = (...a: unknown[]) => (insert(...a), b);
  b.update = (...a: unknown[]) => (update(...a), b);
  b.delete = () => (del(), b);
  b.select = () => b;
  b.order = () => b;
  b.limit = () => b;
  b.eq = (c: string, v: unknown) => (eqs.push([c, v]), b);
  b.single = async () => ({ data: { id: ID }, error: null, ...resposta });
  b.maybeSingle = async () => ({ data: null, error: null });
  b.then = (r: (v: unknown) => unknown) => final().then(r);
  createAdminClient.mockReturnValue({ from: () => b });
  return { insert, update, del, eqs };
}

function revalidou() {
  expect(revalidateTag).toHaveBeenCalledWith("banners");
  expect(revalidatePath).toHaveBeenCalledWith("/[locale]", "page");
}

beforeEach(() => {
  exigirAdmin.mockReset().mockResolvedValue({ id: "a" });
  createAdminClient.mockReset();
  revalidatePath.mockReset();
  revalidateTag.mockReset();
});

describe("sem admin", () => {
  it("lança e não toca no banco", async () => {
    exigirAdmin.mockRejectedValue(new Error("Acesso negado."));
    await expect(salvarBanner(null, form())).rejects.toThrow("Acesso negado.");
    await expect(listarBannersAdmin()).rejects.toThrow("Acesso negado.");
    await expect(obterBannerAdmin(ID)).rejects.toThrow("Acesso negado.");
    await expect(definirBannerAtivo(ID, false)).rejects.toThrow("Acesso negado.");
    await expect(excluirBanner(ID)).rejects.toThrow("Acesso negado.");
    expect(createAdminClient).not.toHaveBeenCalled();
  });
});

describe("salvarBanner", () => {
  it("cria e revalida a tag e a home", async () => {
    const { insert } = bancoFalso();
    const r = await salvarBanner(null, form({ ativo: "on", en_titulo: "New line" }));
    expect(r).toEqual({ ok: true, dados: { id: ID } });
    expect(insert).toHaveBeenCalledWith(
      expect.objectContaining({
        ativo: true,
        textos: expect.objectContaining({ en: { titulo: "New line" }, es: {} }),
      }),
    );
    revalidou();
  });

  it("atualiza pelo id", async () => {
    const { update, eqs } = bancoFalso();
    const r = await salvarBanner(null, form({ id: ID }));
    expect(r.ok).toBe(true);
    expect(update).toHaveBeenCalledTimes(1);
    expect(eqs).toEqual([["id", ID]]);
    revalidou();
  });

  it("erro de validação não toca no banco nem revalida", async () => {
    const r = await salvarBanner(null, form({ pt_titulo: "" }));
    expect(r).toEqual({ ok: false, erro: "Informe o título em português." });
    expect(createAdminClient).not.toHaveBeenCalled();
    expect(revalidateTag).not.toHaveBeenCalled();
  });

  it("id que não é UUID e erro do banco viram mensagem amigável", async () => {
    expect(await salvarBanner(null, form({ id: "abc" }))).toEqual({ ok: false, erro: "Banner não encontrado." });
    bancoFalso({ error: { code: "XX", message: "boom" } });
    expect(await salvarBanner(null, form())).toEqual({
      ok: false,
      erro: "Não foi possível concluir a operação. Tente novamente.",
    });
    expect(revalidateTag).not.toHaveBeenCalled();
  });
});

describe("definirBannerAtivo e excluirBanner", () => {
  it("altera só ativo, pelo id, e revalida", async () => {
    const { update, eqs } = bancoFalso();
    expect((await definirBannerAtivo(ID, false)).ok).toBe(true);
    expect(update).toHaveBeenCalledWith({ ativo: false });
    expect(eqs).toEqual([["id", ID]]);
    revalidou();
  });

  it("exclui pelo id e revalida", async () => {
    const { del, eqs } = bancoFalso();
    expect((await excluirBanner(ID)).ok).toBe(true);
    expect(del).toHaveBeenCalledTimes(1);
    expect(eqs).toEqual([["id", ID]]);
    revalidou();
  });

  it("ids que não são UUID são rejeitados sem tocar no banco", async () => {
    expect(await definirBannerAtivo("abc", true)).toEqual({ ok: false, erro: "Banner não encontrado." });
    expect(await excluirBanner("abc")).toEqual({ ok: false, erro: "Banner não encontrado." });
    expect(await obterBannerAdmin("abc")).toBeNull();
    expect(createAdminClient).not.toHaveBeenCalled();
  });

  it("banner inexistente devolve não encontrado", async () => {
    bancoFalso({ data: [] });
    expect(await excluirBanner(ID)).toEqual({ ok: false, erro: "Banner não encontrado." });
    expect(revalidateTag).not.toHaveBeenCalled();
  });
});
