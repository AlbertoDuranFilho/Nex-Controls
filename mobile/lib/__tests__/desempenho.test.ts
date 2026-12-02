import { limparDesempenho, marcar, medir, relatorioDesempenho } from "../desempenho";

beforeEach(() => limparDesempenho());

describe("desempenho", () => {
  it("medir devolve o resultado e registra a medição", async () => {
    await expect(medir("x", async () => 1)).resolves.toBe(1);
    const r = relatorioDesempenho();
    expect(r).toHaveLength(1);
    expect(r[0].nome).toBe("x");
    expect(r[0].ms).toBeGreaterThanOrEqual(0);
  });

  it("relança o erro e registra como 'x (erro)'", async () => {
    const falha = new Error("boom");
    await expect(
      medir("x", async () => {
        throw falha;
      }),
    ).rejects.toBe(falha);
    expect(relatorioDesempenho().map((m) => m.nome)).toEqual(["x (erro)"]);
  });

  it("marcar registra o tempo desde o início", () => {
    marcar("abertura-pronta");
    const r = relatorioDesempenho();
    expect(r[0].nome).toBe("abertura-pronta");
    expect(r[0].ms).toBeGreaterThanOrEqual(0);
  });

  it("guarda no máximo 50 itens (os mais recentes)", async () => {
    for (let i = 0; i < 60; i++) await medir(`m${i}`, async () => i);
    const r = relatorioDesempenho();
    expect(r).toHaveLength(50);
    expect(r[0].nome).toBe("m10");
    expect(r[49].nome).toBe("m59");
  });
});
