import { fireEvent, render, screen, waitFor } from "@testing-library/react-native";
import TelaEndereco from "@/app/endereco";
import type { criarSupabaseFalso } from "@/test-utils/supabaseFalso";

const mockRouter = { back: jest.fn(), push: jest.fn() };

jest.mock("expo-router", () => ({ useRouter: () => mockRouter }));
jest.mock("react-native-safe-area-context", () => ({
  useSafeAreaInsets: () => ({ top: 0, bottom: 0, left: 0, right: 0 }),
}));
jest.mock("@/lib/sessao", () => ({
  useSessao: () => ({
    carregando: false,
    papel: "lojista",
    lojistaAtivo: true,
    usuarioId: "u1",
    email: "loja@teste.com",
    sair: jest.fn(),
    recarregarPerfil: jest.fn(),
  }),
}));
jest.mock("@/lib/supabase", () => {
  const { criarSupabaseFalso: criar } = jest.requireActual("@/test-utils/supabaseFalso");
  const falso = criar();
  return { SITE_URL: "https://site.test", supabase: falso.cliente, __falso: falso };
});

const falso = jest.requireMock("@/lib/supabase").__falso as ReturnType<typeof criarSupabaseFalso>;

const semEndereco = {
  nome: "Loja Exemplo LTDA",
  email: "loja@teste.com",
  cep: null,
  logradouro: null,
  numero: null,
  complemento: null,
  bairro: null,
  cidade: null,
  uf: null,
};

const viaCep = jest.fn();

beforeEach(() => {
  falso.limpar();
  mockRouter.back.mockClear();
  viaCep.mockReset();
  globalThis.fetch = viaCep as unknown as typeof fetch;
  falso.respostas.lojistas = { data: semEndereco, error: null };
});

describe("Endereço no app", () => {
  it("carrega o endereço atual do próprio cadastro", async () => {
    falso.respostas.lojistas = {
      data: { ...semEndereco, cep: "50030230", logradouro: "Rua da Aurora", numero: "100", bairro: "Boa Vista", cidade: "Recife", uf: "PE" },
      error: null,
    };
    await render(<TelaEndereco />);
    expect((await screen.findByTestId("campo-cep")).props.value).toBe("50030-230");
    expect(screen.getByTestId("campo-logradouro").props.value).toBe("Rua da Aurora");
    expect(falso.filtros("lojistas")).toContainEqual(["id", "u1"]);
  });

  it("CEP completo preenche rua, bairro, cidade e UF", async () => {
    viaCep.mockResolvedValue({
      ok: true,
      json: async () => ({ logradouro: "Rua da Aurora", bairro: "Boa Vista", localidade: "Recife", uf: "PE" }),
    });
    await render(<TelaEndereco />);
    await fireEvent.changeText(await screen.findByTestId("campo-cep"), "50030230");
    await waitFor(() => expect(screen.getByTestId("campo-logradouro").props.value).toBe("Rua da Aurora"));
    expect(screen.getByTestId("campo-cep").props.value).toBe("50030-230");
    expect(screen.getByTestId("campo-bairro").props.value).toBe("Boa Vista");
    expect(screen.getByTestId("campo-cidade").props.value).toBe("Recife");
    expect(screen.getByTestId("campo-uf").props.value).toBe("PE");
  });

  it("CEP não encontrado avisa e deixa preencher à mão", async () => {
    viaCep.mockResolvedValue({ ok: true, json: async () => ({ erro: true }) });
    await render(<TelaEndereco />);
    await fireEvent.changeText(await screen.findByTestId("campo-cep"), "00000000");
    expect(await screen.findByText("CEP não encontrado. Preencha o endereço manualmente.")).toBeTruthy();
  });

  it("não salva com campos faltando e mostra os erros", async () => {
    await render(<TelaEndereco />);
    await fireEvent.press(await screen.findByTestId("salvar-endereco"));
    expect(screen.getByTestId("endereco-mensagem")).toBeTruthy();
    expect(screen.getByText("Informe um CEP com 8 dígitos.")).toBeTruthy();
    expect(falso.chamadas.some((c) => c.metodo === "update")).toBe(false);
    expect(mockRouter.back).not.toHaveBeenCalled();
  });

  it("salva e volta para a tela anterior", async () => {
    viaCep.mockResolvedValue({ ok: true, json: async () => ({ erro: true }) });
    await render(<TelaEndereco />);
    await fireEvent.changeText(await screen.findByTestId("campo-cep"), "50030230");
    await fireEvent.changeText(screen.getByTestId("campo-logradouro"), "Rua da Aurora");
    await fireEvent.changeText(screen.getByTestId("campo-numero"), "100");
    await fireEvent.changeText(screen.getByTestId("campo-bairro"), "Boa Vista");
    await fireEvent.changeText(screen.getByTestId("campo-cidade"), "Recife");
    await fireEvent.changeText(screen.getByTestId("campo-uf"), "pe");
    expect(screen.getByTestId("campo-uf").props.value).toBe("PE");
    falso.respostas.lojistas = { data: [{ id: "u1" }], error: null };
    await fireEvent.press(screen.getByTestId("salvar-endereco"));
    await waitFor(() => expect(mockRouter.back).toHaveBeenCalled());
    const update = falso.chamadas.find((c) => c.metodo === "update");
    expect(update?.args[0]).toMatchObject({ cep: "50030230", uf: "PE", numero: "100" });
  });

  it("erro ao salvar mostra a mensagem e fica na tela", async () => {
    await render(<TelaEndereco />);
    for (const [id, valor] of [
      ["campo-cep", "50030230"],
      ["campo-logradouro", "Rua da Aurora"],
      ["campo-numero", "100"],
      ["campo-bairro", "Boa Vista"],
      ["campo-cidade", "Recife"],
      ["campo-uf", "PE"],
    ]) {
      await fireEvent.changeText(await screen.findByTestId(id), valor);
    }
    falso.respostas.lojistas = { data: null, error: { message: "falhou" } };
    await fireEvent.press(screen.getByTestId("salvar-endereco"));
    expect(await screen.findByText(/Não foi possível salvar o endereço/)).toBeTruthy();
    expect(mockRouter.back).not.toHaveBeenCalled();
  });
});
