import { mascaraCep } from "@/lib/mascaras";

type CamposEndereco = {
  cep: string | null;
  logradouro: string | null;
  numero: string | null;
  complemento: string | null;
  bairro: string | null;
  cidade: string | null;
  uf: string | null;
};

const preenchido = (v: string | null) => (v ?? "").trim();

/**
 * Endereço de entrega em 3 linhas, ou null se estiver incompleto — mesma regra do
 * bloqueio `sem_endereco` de simular_pedido (cep, logradouro, número, bairro, cidade e UF).
 */
export function linhasEnderecoEntrega(c: CamposEndereco): string[] | null {
  const [cep, logradouro, numero, bairro, cidade, uf] = [c.cep, c.logradouro, c.numero, c.bairro, c.cidade, c.uf].map(
    preenchido,
  );
  if (!cep || !logradouro || !numero || !bairro || !cidade || !uf) return null;
  const complemento = preenchido(c.complemento);
  return [
    `${logradouro}, ${numero}${complemento ? `, ${complemento}` : ""}`,
    `${bairro} — ${cidade}/${uf}`,
    `CEP ${mascaraCep(cep)}`,
  ];
}

/** `?voltar=` da página de endereço: só o carrinho é aceito (nada de URL livre). */
export function voltarValido(valor: unknown): "carrinho" | null {
  return valor === "carrinho" ? "carrinho" : null;
}
