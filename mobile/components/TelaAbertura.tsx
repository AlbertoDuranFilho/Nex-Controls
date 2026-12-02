import { Image } from "expo-image";
import { useEffect, useState } from "react";
import { AccessibilityInfo, Animated, Easing, StyleSheet } from "react-native";
import { cores, raios } from "@/constants/tema";
import { textos } from "@/constants/textos";

const logo = require("@/assets/images/logo.png");

// Mesma largura do splash nativo (app.json: imageWidth 220) para a troca não "pular".
const LARGURA_LOGO = 220;
const ALTURA_LOGO = Math.round((LARGURA_LOGO * 402) / 769);
const LARGURA_TRILHO = 56;
const LARGURA_BARRA = 20;

type Props = {
  /** true enquanto o app ainda lê a sessão; ao virar false a tela some com fade. */
  visivel: boolean;
  /** chamado quando a tela já está desenhada (hora de esconder o splash nativo) */
  aoDesenhar: () => void;
  /** chamado ao terminar o fade (a tela pode ser desmontada) */
  aoTerminar: () => void;
};

/** Abertura: logo Nex centralizada e uma barrinha indo e voltando enquanto carrega. */
export function TelaAbertura({ visivel, aoDesenhar, aoTerminar }: Props) {
  const [opacidade] = useState(() => new Animated.Value(1));
  const [entrada] = useState(() => new Animated.Value(0));
  const [vai] = useState(() => new Animated.Value(0));
  const [reduzir, setReduzir] = useState(false);

  useEffect(() => {
    let ativo = true;
    void AccessibilityInfo.isReduceMotionEnabled().then((r) => {
      if (ativo) setReduzir(r);
    });
    return () => {
      ativo = false;
    };
  }, []);

  // A barrinha aparece suave e fica indo e voltando (parada se "reduzir movimento" estiver ligado).
  useEffect(() => {
    Animated.timing(entrada, {
      toValue: 1,
      duration: 400,
      delay: 150,
      useNativeDriver: true,
    }).start();
    if (reduzir) return;
    const laco = Animated.loop(
      Animated.sequence([
        Animated.timing(vai, {
          toValue: 1,
          duration: 700,
          easing: Easing.inOut(Easing.cubic),
          useNativeDriver: true,
        }),
        Animated.timing(vai, {
          toValue: 0,
          duration: 700,
          easing: Easing.inOut(Easing.cubic),
          useNativeDriver: true,
        }),
      ]),
    );
    laco.start();
    return () => laco.stop();
  }, [entrada, vai, reduzir]);

  useEffect(() => {
    if (visivel) return;
    const fim = Animated.timing(opacidade, {
      toValue: 0,
      duration: reduzir ? 0 : 280,
      useNativeDriver: true,
    });
    fim.start(({ finished }) => {
      if (finished) aoTerminar();
    });
    return () => fim.stop();
  }, [visivel, opacidade, reduzir, aoTerminar]);

  const deslocamento = vai.interpolate({
    inputRange: [0, 1],
    outputRange: [0, LARGURA_TRILHO - LARGURA_BARRA],
  });

  return (
    <Animated.View
      style={[StyleSheet.absoluteFill, estilos.tela, { opacity: opacidade }]}
      pointerEvents={visivel ? "auto" : "none"}
      onLayout={aoDesenhar}
      accessible
      accessibilityRole="progressbar"
      accessibilityLabel={textos.abertura.carregando}
      testID="tela-abertura"
    >
      <Image source={logo} style={estilos.logo} contentFit="contain" accessibilityIgnoresInvertColors />
      <Animated.View style={[estilos.trilho, { opacity: entrada }]}>
        <Animated.View style={[estilos.barra, { transform: [{ translateX: deslocamento }] }]} />
      </Animated.View>
    </Animated.View>
  );
}

const estilos = StyleSheet.create({
  tela: {
    backgroundColor: cores.branco,
    alignItems: "center",
    justifyContent: "center",
    zIndex: 10,
  },
  logo: { width: LARGURA_LOGO, height: ALTURA_LOGO },
  trilho: {
    position: "absolute",
    top: "50%",
    marginTop: ALTURA_LOGO / 2 + 36,
    width: LARGURA_TRILHO,
    height: 3,
    borderRadius: raios.pill,
    backgroundColor: cores.cinza200,
    overflow: "hidden",
  },
  barra: {
    width: LARGURA_BARRA,
    height: 3,
    borderRadius: raios.pill,
    backgroundColor: cores.preto,
  },
});
