import { linhasEndereco, type MeuCadastro } from "@/lib/conta";

jest.mock("@/lib/supabase", () => ({ supabase: {} }));

const base = {
  cep: "50000000",
  logradouro: "Rua A",
  numero: "10",
  complemento: null,
  bairro: "Centro",
  cidade: "Recife",
  uf: "PE",
} as unknown as MeuCadastro;

describe("linhasEndereco", () => {
  it("campo obrigatório só com espaços conta como vazio (mesma regra do bloqueio do banco)", () => {
    expect(linhasEndereco({ ...base, bairro: "   " } as MeuCadastro)).toBeNull();
  });

  it("complemento só com espaços não deixa vírgula sobrando", () => {
    expect(linhasEndereco({ ...base, complemento: "  " } as MeuCadastro)?.[0]).toBe("Rua A, 10");
  });
});
