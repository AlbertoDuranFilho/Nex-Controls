import { mapaQuantidades, somarQuantidades } from "@/lib/contagem-carrinho";

jest.mock("@/lib/supabase", () => ({ supabase: {} }));
jest.mock("@/lib/sessao", () => ({ useSessao: () => ({}) }));

describe("mapaQuantidades", () => {
  it("soma por produto e ignora quantidade zero", () => {
    const m = mapaQuantidades([
      { produto_id: "a", quantidade: 2 },
      { produto_id: "a", quantidade: 1 },
      { produto_id: "b", quantidade: 0 },
    ]);
    expect(m.get("a")).toBe(3);
    expect(m.has("b")).toBe(false);
  });

  it("ignora quantidade negativa ou não numérica", () => {
    expect(mapaQuantidades([{ produto_id: "a", quantidade: -1 }, { produto_id: "b", quantidade: Number.NaN }]).size).toBe(0);
  });

  it("sem linhas devolve mapa vazio", () => {
    expect(mapaQuantidades(null).size).toBe(0);
    expect(somarQuantidades(null)).toBe(0);
  });
});
