import { Stack } from "expo-router";
import * as SplashScreen from "expo-splash-screen";
import { StatusBar } from "expo-status-bar";
import { useCallback, useEffect, useState } from "react";
import { Alert } from "react-native";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { cores } from "@/constants/tema";
import { textos } from "@/constants/textos";
import { Settings } from "lucide-react-native";
import { AvisoCentral } from "@/components/ExigeLogin";
import { TelaAbertura } from "@/components/TelaAbertura";
import { ContagemCarrinhoProvider } from "@/lib/contagem-carrinho";
import { marcar } from "@/lib/desempenho";
import { SessaoProvider, useSessao } from "@/lib/sessao";
import { CONFIGURACAO_AUSENTE } from "@/lib/supabase";

void SplashScreen.preventAutoHideAsync().catch(() => {});

function Navegacao() {
  const { carregando, avisoAdmin, limparAvisoAdmin } = useSessao();

  // A abertura (logo + barrinha) cobre o app até ler a sessão salva pela primeira vez
  // (evita piscar "Entre para continuar"). Novas tentativas depois disso não a mostram de novo.
  const [abertura, setAbertura] = useState<"mostrando" | "saindo" | "fim">("mostrando");
  if (!carregando && abertura === "mostrando") setAbertura("saindo");
  // O splash nativo sai assim que a abertura (idêntica a ele) já está na tela.
  const esconderSplash = useCallback(() => void SplashScreen.hideAsync().catch(() => {}), []);
  const terminarAbertura = useCallback(() => setAbertura("fim"), []);
  // Métrica: tempo até o app sair da abertura (só na primeira vez).
  useEffect(() => {
    if (abertura === "saindo") marcar("abertura-pronta");
  }, [abertura]);

  // Sessão de admin restaurada foi desconectada: explica o porquê.
  useEffect(() => {
    if (!avisoAdmin) return;
    Alert.alert(textos.login.adminTitulo, textos.login.adminMensagem, [{ text: "OK" }]);
    limparAvisoAdmin();
  }, [avisoAdmin, limparAvisoAdmin]);

  return (
    <>
      <Stack
        screenOptions={{
          headerShown: false,
          contentStyle: { backgroundColor: cores.fundo },
        }}
      >
        <Stack.Screen name="(abas)" />
        <Stack.Screen name="login" options={{ animation: "slide_from_bottom", contentStyle: { backgroundColor: cores.preto } }} />
        <Stack.Screen name="produto/[slug]" options={{ animation: "slide_from_right" }} />
        <Stack.Screen
          name="pedido/[numero]"
          options={{
            animation: "slide_from_right",
            headerShown: true,
            title: textos.pedidos.titulo,
            headerStyle: { backgroundColor: cores.fundo },
            headerShadowVisible: false,
            headerTintColor: cores.preto,
            headerTitleStyle: { fontWeight: "700", color: cores.preto },
          }}
        />
        <Stack.Screen
          name="endereco"
          options={{
            animation: "slide_from_right",
            headerShown: true,
            title: textos.endereco.titulo,
            headerStyle: { backgroundColor: cores.fundo },
            headerShadowVisible: false,
            headerTintColor: cores.preto,
            headerTitleStyle: { fontWeight: "700", color: cores.preto },
          }}
        />
        <Stack.Screen name="+not-found" />
      </Stack>
      {abertura !== "fim" ? (
        <TelaAbertura visivel={abertura === "mostrando"} aoDesenhar={esconderSplash} aoTerminar={terminarAbertura} />
      ) : null}
    </>
  );
}

/** Build sem as variáveis do Supabase: explica em vez de fechar sozinho. */
function ConfiguracaoAusente() {
  useEffect(() => {
    void SplashScreen.hideAsync().catch(() => {});
  }, []);
  return (
    <>
      <StatusBar style="dark" />
      <AvisoCentral
        icone={Settings}
        titulo={textos.configuracao.titulo}
        descricao={textos.configuracao.descricao}
        testID="configuracao-ausente"
      />
    </>
  );
}

export default function RootLayout() {
  if (CONFIGURACAO_AUSENTE) return <ConfiguracaoAusente />;
  return (
    <SafeAreaProvider>
      <SessaoProvider>
        <ContagemCarrinhoProvider>
          <StatusBar style="dark" />
          <Navegacao />
        </ContagemCarrinhoProvider>
      </SessaoProvider>
    </SafeAreaProvider>
  );
}
