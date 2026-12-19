import { describe, expect, it } from "vitest";
import { mapaQuantidades } from "./quantidades";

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
    const m = mapaQuantidades([
      { produto_id: "a", quantidade: -1 },
      { produto_id: "b", quantidade: Number.NaN },
    ]);
    expect(m.size).toBe(0);
  });

  it("sem linhas devolve mapa vazio", () => {
    expect(mapaQuantidades(null).size).toBe(0);
    expect(mapaQuantidades(undefined).size).toBe(0);
  });
});
