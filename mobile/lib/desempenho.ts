// Medição de tempos do app. Só fica em memória (últimas 50); em desenvolvimento também vai
// para o console. Nada é enviado para fora do aparelho.

export type Medicao = { nome: string; ms: number };

const LIMITE = 50;
const inicio = Date.now();
let medicoes: Medicao[] = [];

function registrar(nome: string, ms: number) {
  const medicao = { nome, ms: Math.round(ms) };
  medicoes.push(medicao);
  if (medicoes.length > LIMITE) medicoes = medicoes.slice(-LIMITE);
  if (typeof __DEV__ !== "undefined" && __DEV__) console.log(`[desempenho] ${nome} ${medicao.ms} ms`);
}

/** Mede quanto tempo `fn` leva; erros são relançados e registrados como "nome (erro)". */
export async function medir<T>(nome: string, fn: () => Promise<T>): Promise<T> {
  const t0 = Date.now();
  try {
    const resultado = await fn();
    registrar(nome, Date.now() - t0);
    return resultado;
  } catch (e) {
    registrar(`${nome} (erro)`, Date.now() - t0);
    throw e;
  }
}

/** Marca um momento: registra o tempo desde o início do JS do app. */
export function marcar(nome: string): void {
  registrar(nome, Date.now() - inicio);
}

export function relatorioDesempenho(): Medicao[] {
  return [...medicoes];
}

export function limparDesempenho(): void {
  medicoes = [];
}
