import { buscarCep, mascaraCep, normalizarCep, salvarEndereco, validarEndereco } from "@/lib/endereco";
import type { Endereco } from "@/lib/endereco";
import type { criarSupabaseFalso } from "@/test-utils/supabaseFalso";

jest.mock("@/lib/supabase", () => {
  const { criarSupabaseFalso: criar } = jest.requireActual("@/test-utils/supabaseFalso");
  const falso = criar();
  return { supabase: falso.cliente, __falso: falso };
});

const falso = jest.requireMock("@/lib/supabase").__falso as ReturnType<typeof criarSupabaseFalso>;

const valido: Endereco = {
  cep: "50.030-230",
  logradouro: " Rua da Aurora ",
  numero: "100",
  complemento: "",
  bairro: "Boa Vista",
  cidade: "Recife",
  uf: "pe",
};

function resposta(corpo: unknown, ok = true) {
  return jest.fn(async () => ({ ok, json: async () => corpo })) as unknown as typeof fetch;
}

beforeEach(() => falso.limpar());

describe("máscara e CEP", () => {
  it("formata enquanto digita e corta em 8 dígitos", () => {
    expect(mascaraCep("5003")).toBe("5003");
    expect(mascaraCep("500302")).toBe("50030-2");
    expect(mascaraCep("50030230999")).toBe("50030-230");
    expect(mascaraCep(null)).toBe("");
  });

  it("só aceita CEP com 8 dígitos", () => {
    expect(normalizarCep("50030-230")).toBe("50030230");
    expect(normalizarCep("5003023")).toBeNull();
  });
});

describe("validarEndereco", () => {
  it("aceita endereço completo (UF em minúsculas também)", () => {
    expect(validarEndereco(valido)).toEqual({});
  });

  it("aponta cada campo obrigatório, CEP e UF inválidos", () => {
    const erros = validarEndereco({ ...valido, cep: "123", logradouro: " ", numero: "", bairro: "", cidade: "", uf: "XX" });
    expect(Object.keys(erros).sort()).toEqual(["bairro", "cep", "cidade", "logradouro", "numero", "uf"]);
  });

  it("complemento é opcional, mas tem limite de tamanho", () => {
    expect(validarEndereco({ ...valido, complemento: "x".repeat(81) }).complemento).toBe("Texto muito longo.");
  });
});

describe("buscarCep", () => {
  it("devolve rua, bairro, cidade e UF do ViaCEP", async () => {
    const f = resposta({ logradouro: "Rua da Aurora", bairro: "Boa Vista", localidade: "Recife", uf: "PE" });
    expect(await buscarCep("50030-230", f)).toEqual({
      logradouro: "Rua da Aurora",
      bairro: "Boa Vista",
      cidade: "Recife",
      uf: "PE",
    });
    expect(f).toHaveBeenCalledWith("https://viacep.com.br/ws/50030230/json/", expect.anything());
  });

  it("CEP inexistente, erro HTTP e falha de rede viram null", async () => {
    expect(await buscarCep("00000000", resposta({ erro: "true" }))).toBeNull();
    expect(await buscarCep("00000000", resposta({}, false))).toBeNull();
    const falha = jest.fn(async () => {
      throw new Error("rede");
    }) as unknown as typeof fetch;
    expect(await buscarCep("00000000", falha)).toBeNull();
  });

  it("não consulta CEP incompleto", async () => {
    const f = resposta({});
    expect(await buscarCep("5003", f)).toBeNull();
    expect(f).not.toHaveBeenCalled();
  });

  it("desiste depois do tempo limite", async () => {
    const nunca = jest.fn(() => new Promise(() => {})) as unknown as typeof fetch;
    expect(await buscarCep("50030230", nunca, 10)).toBeNull();
  });
});

describe("salvarEndereco", () => {
  it("grava os campos limpos só no cadastro do próprio usuário", async () => {
    falso.respostas.lojistas = { data: [{ id: "u1" }], error: null };
    await salvarEndereco("u1", valido);
    const update = falso.chamadas.find((c) => c.tabela === "lojistas" && c.metodo === "update");
    expect(update?.args[0]).toEqual({
      cep: "50030230",
      logradouro: "Rua da Aurora",
      numero: "100",
      complemento: null,
      bairro: "Boa Vista",
      cidade: "Recife",
      uf: "PE",
    });
    expect(falso.filtros("lojistas")).toEqual([["id", "u1"]]);
  });

  it("falha (erro ou nenhuma linha alterada) vira mensagem amigável", async () => {
    falso.respostas.lojistas = { data: [], error: null };
    await expect(salvarEndereco("u1", valido)).rejects.toThrow("Não foi possível salvar o endereço");
    falso.respostas.lojistas = { data: null, error: { message: "rls" } };
    await expect(salvarEndereco("u1", valido)).rejects.toThrow("Não foi possível salvar o endereço");
  });
});
