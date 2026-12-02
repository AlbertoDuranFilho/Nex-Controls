import { useRouter } from "expo-router";
import { MapPin, Save, WifiOff } from "lucide-react-native";
import { useCallback, useEffect, useRef, useState } from "react";
import { ActivityIndicator, KeyboardAvoidingView, Platform, ScrollView, StyleSheet, Text, View } from "react-native";
import type { TextInputInstance } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { ExigeLogin } from "@/components/ExigeLogin";
import { Botao } from "@/components/ui/Botao";
import { Campo } from "@/components/ui/Campo";
import { Faixa } from "@/components/ui/Faixa";
import { cores, espacos, fontes, raios, sombras } from "@/constants/tema";
import { textos } from "@/constants/textos";
import { buscarMeuCadastro } from "@/lib/conta";
import {
  LIMITES,
  buscarCep,
  mascaraCep,
  normalizarCep,
  salvarEndereco,
  ufValida,
  validarEndereco,
} from "@/lib/endereco";
import type { Endereco, ErrosEndereco } from "@/lib/endereco";
import { useSessao } from "@/lib/sessao";

const t = textos.endereco;

const VAZIO: Endereco = {
  cep: "",
  logradouro: "",
  numero: "",
  complemento: "",
  bairro: "",
  cidade: "",
  uf: "",
};

// Cadastro/edição do endereço de entrega dentro do app (antes abria o site no navegador).
function FormEndereco() {
  const router = useRouter();
  const { usuarioId } = useSessao();
  const [v, setV] = useState<Endereco>(VAZIO);
  const [estado, setEstado] = useState<"carregando" | "erro" | "pronto">("carregando");
  const [erros, setErros] = useState<ErrosEndereco>({});
  const [mensagem, setMensagem] = useState<string | null>(null);
  const [buscando, setBuscando] = useState(false);
  const [naoEncontrado, setNaoEncontrado] = useState(false);
  const [salvando, setSalvando] = useState(false);
  const consulta = useRef(0);
  const vivo = useRef(true);
  const numeroRef = useRef<TextInputInstance>(null);
  const complementoRef = useRef<TextInputInstance>(null);
  const bairroRef = useRef<TextInputInstance>(null);
  const cidadeRef = useRef<TextInputInstance>(null);
  const ufRef = useRef<TextInputInstance>(null);

  useEffect(() => {
    vivo.current = true;
    return () => {
      vivo.current = false;
    };
  }, []);

  const carregar = useCallback(() => {
    if (!usuarioId) return;
    buscarMeuCadastro(usuarioId).then(
      (c) => {
        if (!vivo.current) return;
        setV({
          cep: mascaraCep(c?.cep),
          logradouro: c?.logradouro ?? "",
          numero: c?.numero ?? "",
          complemento: c?.complemento ?? "",
          bairro: c?.bairro ?? "",
          cidade: c?.cidade ?? "",
          uf: c?.uf ?? "",
        });
        setEstado("pronto");
      },
      () => {
        if (vivo.current) setEstado("erro");
      },
    );
  }, [usuarioId]);

  useEffect(carregar, [carregar]);

  const set = (campo: keyof Endereco) => (valor: string) => {
    setV((a) => ({ ...a, [campo]: valor }));
    if (erros[campo]) setErros((e) => ({ ...e, [campo]: undefined }));
  };

  async function aoMudarCep(bruto: string) {
    const mascarado = mascaraCep(bruto);
    set("cep")(mascarado);
    const cep = normalizarCep(mascarado);
    const minha = ++consulta.current;
    if (!cep) {
      setBuscando(false);
      setNaoEncontrado(false);
      return;
    }
    setBuscando(true);
    const achado = await buscarCep(cep);
    if (!vivo.current || minha !== consulta.current) return;
    setBuscando(false);
    if (!achado) {
      setNaoEncontrado(true);
      return;
    }
    setNaoEncontrado(false);
    setV((a) => ({
      ...a,
      logradouro: achado.logradouro || a.logradouro,
      bairro: achado.bairro || a.bairro,
      cidade: achado.cidade || a.cidade,
      uf: ufValida(achado.uf) ? achado.uf : a.uf,
    }));
    setErros({});
    numeroRef.current?.focus();
  }

  async function salvar() {
    if (salvando || !usuarioId) return;
    const encontrados = validarEndereco(v);
    setErros(encontrados);
    if (Object.keys(encontrados).length > 0) {
      setMensagem(t.erros.revise);
      return;
    }
    setMensagem(null);
    setSalvando(true);
    try {
      await salvarEndereco(usuarioId, v);
      if (!vivo.current) return;
      router.back();
    } catch (e) {
      if (vivo.current) setMensagem(e instanceof Error ? e.message : t.erros.salvar);
    } finally {
      if (vivo.current) setSalvando(false);
    }
  }

  if (estado === "carregando") {
    return (
      <View style={estilos.centro} accessibilityLabel={t.carregando} testID="endereco-carregando">
        <ActivityIndicator color={cores.preto} />
      </View>
    );
  }
  if (estado === "erro") {
    return (
      <View style={estilos.conteudo}>
        <Faixa
          icone={WifiOff}
          texto={t.erroCarregar}
          acao={{
            titulo: textos.sessao.tentarDeNovo,
            onPress: () => {
              setEstado("carregando");
              carregar();
            },
          }}
          testID="endereco-erro"
        />
      </View>
    );
  }

  return (
    <ScrollView
      contentContainerStyle={estilos.conteudo}
      keyboardShouldPersistTaps="handled"
      keyboardDismissMode="interactive"
    >
      <View style={estilos.topo}>
        <View style={estilos.iconeTopo}>
          <MapPin size={20} color={cores.branco} strokeWidth={2} />
        </View>
        <Text style={estilos.descricao}>{t.descricao}</Text>
      </View>

      <View style={estilos.cartao}>
        <View>
          <Campo
            rotulo={t.cep}
            value={v.cep}
            onChangeText={(x) => void aoMudarCep(x)}
            keyboardType="number-pad"
            autoComplete="postal-code"
            textContentType="postalCode"
            placeholder="00000-000"
            maxLength={9}
            erro={erros.cep}
            testID="campo-cep"
          />
          <Text style={estilos.dica} accessibilityLiveRegion="polite" testID="cep-aviso">
            {buscando ? t.buscando : naoEncontrado ? t.naoEncontrado : ""}
          </Text>
        </View>
        <Campo
          rotulo={t.logradouro}
          value={v.logradouro}
          onChangeText={set("logradouro")}
          autoComplete="address-line1"
          textContentType="streetAddressLine1"
          maxLength={LIMITES.logradouro}
          returnKeyType="next"
          onSubmitEditing={() => numeroRef.current?.focus()}
          erro={erros.logradouro}
          testID="campo-logradouro"
        />
        <View style={estilos.linha}>
          <Campo
            ref={numeroRef}
            rotulo={t.numero}
            value={v.numero}
            onChangeText={set("numero")}
            maxLength={LIMITES.numero}
            returnKeyType="next"
            onSubmitEditing={() => complementoRef.current?.focus()}
            erro={erros.numero}
            estiloContainer={estilos.colunaPequena}
            testID="campo-numero"
          />
          <Campo
            ref={complementoRef}
            rotulo={t.complemento}
            value={v.complemento}
            onChangeText={set("complemento")}
            placeholder={t.complementoDica}
            autoComplete="address-line2"
            textContentType="streetAddressLine2"
            maxLength={LIMITES.complemento}
            returnKeyType="next"
            onSubmitEditing={() => bairroRef.current?.focus()}
            erro={erros.complemento}
            estiloContainer={estilos.colunaGrande}
            testID="campo-complemento"
          />
        </View>
        <Campo
          ref={bairroRef}
          rotulo={t.bairro}
          value={v.bairro}
          onChangeText={set("bairro")}
          maxLength={LIMITES.bairro}
          returnKeyType="next"
          onSubmitEditing={() => cidadeRef.current?.focus()}
          erro={erros.bairro}
          testID="campo-bairro"
        />
        <View style={estilos.linha}>
          <Campo
            ref={cidadeRef}
            rotulo={t.cidade}
            value={v.cidade}
            onChangeText={set("cidade")}
            autoComplete="postal-address-locality"
            textContentType="addressCity"
            maxLength={LIMITES.cidade}
            returnKeyType="next"
            onSubmitEditing={() => ufRef.current?.focus()}
            erro={erros.cidade}
            estiloContainer={estilos.colunaGrande}
            testID="campo-cidade"
          />
          <Campo
            ref={ufRef}
            rotulo={t.uf}
            value={v.uf}
            onChangeText={(x) => set("uf")(x.replace(/[^a-zA-Z]/g, "").toUpperCase())}
            autoCapitalize="characters"
            autoCorrect={false}
            textContentType="addressState"
            placeholder="PE"
            maxLength={2}
            returnKeyType="done"
            onSubmitEditing={() => void salvar()}
            erro={erros.uf}
            estiloContainer={estilos.colunaPequena}
            testID="campo-uf"
          />
        </View>
      </View>

      {mensagem ? (
        <Text style={estilos.mensagem} accessibilityRole="alert" testID="endereco-mensagem">
          {mensagem}
        </Text>
      ) : null}

      <Botao
        titulo={t.salvar}
        icone={Save}
        onPress={() => void salvar()}
        carregando={salvando}
        larguraTotal
        testID="salvar-endereco"
      />
    </ScrollView>
  );
}

export default function TelaEndereco() {
  const insets = useSafeAreaInsets();
  return (
    <KeyboardAvoidingView
      style={[estilos.tela, { paddingBottom: insets.bottom }]}
      behavior={Platform.OS === "ios" ? "padding" : undefined}
      keyboardVerticalOffset={Platform.OS === "ios" ? 100 : 0}
    >
      <ExigeLogin>
        <FormEndereco />
      </ExigeLogin>
    </KeyboardAvoidingView>
  );
}

const estilos = StyleSheet.create({
  tela: { flex: 1, backgroundColor: cores.fundo },
  centro: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    padding: espacos.xl,
  },
  conteudo: {
    padding: espacos.lg,
    gap: espacos.lg,
    paddingBottom: espacos.xxl,
  },
  topo: { flexDirection: "row", alignItems: "center", gap: espacos.md },
  iconeTopo: {
    width: 40,
    height: 40,
    borderRadius: raios.pill,
    backgroundColor: cores.preto,
    alignItems: "center",
    justifyContent: "center",
  },
  descricao: {
    flex: 1,
    fontSize: fontes.tamanho.corpo,
    color: cores.cinza700,
    lineHeight: 21,
  },
  cartao: {
    backgroundColor: cores.branco,
    borderRadius: raios.cartao,
    padding: espacos.lg,
    gap: espacos.md,
    ...sombras.cartao,
  },
  dica: {
    minHeight: 18,
    marginTop: espacos.xs,
    fontSize: fontes.tamanho.pequeno,
    color: cores.cinza600,
  },
  linha: { flexDirection: "row", gap: espacos.md },
  colunaPequena: { flex: 1 },
  colunaGrande: { flex: 2 },
  mensagem: {
    fontSize: fontes.tamanho.pequeno,
    color: cores.erro,
    textAlign: "center",
  },
});
