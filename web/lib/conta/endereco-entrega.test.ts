import { describe, expect, it } from "vitest";
import { linhasEnderecoEntrega, voltarValido } from "./endereco-entrega";

const completo = {
  cep: "50000000",
  logradouro: "Rua A",
  numero: "10",
  complemento: "Sala 5",
  bairro: "Centro",
  cidade: "Recife",
  uf: "PE",
};

describe("linhasEnderecoEntrega", () => {
  it("endereço completo vira 3 linhas", () => {
    expect(linhasEnderecoEntrega(completo)).toEqual(["Rua A, 10, Sala 5", "Centro — Recife/PE", "CEP 50000-000"]);
  });

  it("sem complemento não sobra vírgula", () => {
    expect(linhasEnderecoEntrega({ ...completo, complemento: null })?.[0]).toBe("Rua A, 10");
    expect(linhasEnderecoEntrega({ ...completo, complemento: "  " })?.[0]).toBe("Rua A, 10");
  });

  it("falta um campo obrigatório: null (mesma regra do bloqueio sem_endereco)", () => {
    expect(linhasEnderecoEntrega({ ...completo, bairro: "  " })).toBeNull();
    expect(linhasEnderecoEntrega({ ...completo, cep: null })).toBeNull();
  });
});

describe("voltarValido", () => {
  it("só aceita 'carrinho'", () => {
    expect(voltarValido("carrinho")).toBe("carrinho");
    expect(voltarValido("https://x.com")).toBeNull();
    expect(voltarValido("pedidos")).toBeNull();
    expect(voltarValido(["carrinho"])).toBeNull();
    expect(voltarValido(undefined)).toBeNull();
  });
});
