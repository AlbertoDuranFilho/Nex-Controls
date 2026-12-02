import { beforeEach, describe, expect, it, vi } from "vitest";

const createPublicClient = vi.fn();
vi.mock("@/lib/supabase/publico", () => ({
  createPublicClient: (...a: unknown[]) => createPublicClient(...a),
}));

import { listarBannersVisiveis, localizarLink, textoBanner } from "./banners";

describe("textoBanner", () => {
  const textos = { pt: { titulo: "A", texto: "x", imagem_alt: "Placa" }, en: { titulo: "B" } };

  it("usa o idioma pedido e cai para o pt campo a campo", () => {
    expect(textoBanner(textos, "en")).toMatchObject({ titulo: "B", texto: "x", imagem_alt: "Placa" });
  });

  it("idioma sem tradução usa o pt", () => {
    expect(textoBanner(textos, "es")).toMatchObject({ titulo: "A", texto: "x" });
  });

  it("string vazia conta como ausente", () => {
    expect(textoBanner({ pt: { titulo: "A", imagem_alt: "P" }, en: { titulo: "" } }, "en").titulo).toBe("A");
  });

  it("campo opcional vazio no pt vira null", () => {
    const r = textoBanner({ pt: { titulo: "A", imagem_alt: "P", selo: "", texto: "", link_rotulo: "" } }, "pt");
    expect(r).toEqual({ selo: null, titulo: "A", texto: null, link_rotulo: null, imagem_alt: "P" });
  });

  it("textos malformados não derrubam", () => {
    expect(textoBanner(null, "pt")).toEqual({ selo: null, titulo: "", texto: null, link_rotulo: null, imagem_alt: "" });
    expect(textoBanner({ pt: "x", en: [1] }, "en").titulo).toBe("");
  });
});

describe("localizarLink", () => {
  it("troca o prefixo de idioma pelo atual", () => {
    expect(localizarLink("/pt/catalogo/nx-4703", "en")).toBe("/en/catalogo/nx-4703");
    expect(localizarLink("/es", "pt")).toBe("/pt");
    expect(localizarLink("/en?x=1", "es")).toBe("/es?x=1");
    expect(localizarLink("/pt#contato", "en")).toBe("/en#contato");
  });

  it("caminho interno sem idioma ganha o prefixo", () => {
    expect(localizarLink("/catalogo", "en")).toBe("/en/catalogo");
    expect(localizarLink("/", "es")).toBe("/es");
    // "/ptx" não é prefixo de idioma
    expect(localizarLink("/ptx/a", "en")).toBe("/en/ptx/a");
  });

  it("externo e nulo ficam como estão", () => {
    expect(localizarLink("https://loja.exemplo.com/pt", "en")).toBe("https://loja.exemplo.com/pt");
    expect(localizarLink(null, "en")).toBeNull();
  });
});

describe("listarBannersVisiveis", () => {
  let consulta: { data: unknown; error: unknown };
  const orders: unknown[][] = [];

  beforeEach(() => {
    orders.length = 0;
    consulta = { data: [], error: null };
    const b: Record<string, unknown> = {};
    b.select = () => b;
    b.order = (...a: unknown[]) => (orders.push(a), b);
    b.limit = () => b;
    b.then = (r: (v: unknown) => unknown) => Promise.resolve(consulta).then(r);
    createPublicClient.mockReset().mockReturnValue({ from: () => b });
  });

  it("usa cache de 5 min com a tag banners, ordena e traduz", async () => {
    consulta.data = [
      {
        id: "1",
        imagem_url: "https://res.cloudinary.com/x/a.png",
        link_url: "/pt/catalogo",
        textos: { pt: { titulo: "Olá", imagem_alt: "Placa", link_rotulo: "Ver" }, en: { titulo: "Hi" } },
      },
    ];
    const r = await listarBannersVisiveis("en");
    expect(createPublicClient).toHaveBeenCalledWith({ revalidate: 300, tags: ["banners"] });
    expect(orders.map((o) => o[0])).toEqual(["ordem", "inicio"]);
    expect(r).toEqual([
      {
        id: "1",
        selo: null,
        titulo: "Hi",
        texto: null,
        link_rotulo: "Ver",
        link_url: "/pt/catalogo",
        imagem_url: "https://res.cloudinary.com/x/a.png",
        imagem_alt: "Placa",
      },
    ]);
  });

  it("erro vira lista vazia (a home não cai)", async () => {
    const erro = vi.spyOn(console, "error").mockImplementation(() => {});
    consulta = { data: null, error: { message: "fora" } };
    expect(await listarBannersVisiveis("pt")).toEqual([]);
    expect(erro).toHaveBeenCalled();
    erro.mockRestore();
  });
});
