import React, { useEffect, useRef, useState } from "react";
import {
  Animated,
  Easing,
  LayoutChangeEvent,
  Platform,
  Pressable,
  StyleSheet,
  View,
} from "react-native";

type Props = {
  frente: React.ReactNode;
  verso: React.ReactNode;
  virado: boolean;
  onVirar: () => void;
};

const ALTURA_MINIMA = 260;
const DURACAO = 520;

/*
  Carta que vira de verdade (rotacao em 3D). Frente e verso ficam sobrepostos;
  a altura da carta acompanha o maior dos dois lados. Para cada cartao novo, o
  componente pai usa uma "key" diferente, entao a carta sempre nasce de frente.
*/
export default function CartaVirando({ frente, verso, virado, onVirar }: Props) {
  const giro = useRef(new Animated.Value(0)).current;
  const [alturaFrente, setAlturaFrente] = useState(0);
  const [alturaVerso, setAlturaVerso] = useState(0);

  useEffect(() => {
    Animated.timing(giro, {
      toValue: virado ? 1 : 0,
      duration: virado ? DURACAO : 0,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: Platform.OS !== "web",
    }).start();
  }, [virado, giro]);

  const rotacaoFrente = giro.interpolate({
    inputRange: [0, 1],
    outputRange: ["0deg", "180deg"],
  });

  const rotacaoVerso = giro.interpolate({
    inputRange: [0, 1],
    outputRange: ["180deg", "360deg"],
  });

  // Leve "salto" no meio do giro, como uma carta levantando da mesa.
  const escala = giro.interpolate({
    inputRange: [0, 0.5, 1],
    outputRange: [1, 1.04, 1],
  });

  const altura = Math.max(ALTURA_MINIMA, alturaFrente, alturaVerso);

  const medirFrente = (e: LayoutChangeEvent) =>
    setAlturaFrente(Math.ceil(e.nativeEvent.layout.height));

  const medirVerso = (e: LayoutChangeEvent) =>
    setAlturaVerso(Math.ceil(e.nativeEvent.layout.height));

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={virado ? "Resposta do cartão" : "Virar o cartão"}
      onPress={onVirar}
      disabled={virado}
      style={s.area}
    >
      <Animated.View style={[s.container, { height: altura, transform: [{ scale: escala }] }]}>
        <Animated.View
          onLayout={medirFrente}
          style={[
            s.face,
            { transform: [{ perspective: 1200 }, { rotateY: rotacaoFrente }] },
          ]}
        >
          <View style={s.conteudo}>{frente}</View>
        </Animated.View>

        <Animated.View
          onLayout={medirVerso}
          style={[
            s.face,
            { transform: [{ perspective: 1200 }, { rotateY: rotacaoVerso }] },
          ]}
        >
          <View style={s.conteudo}>{verso}</View>
        </Animated.View>
      </Animated.View>
    </Pressable>
  );
}

const s = StyleSheet.create({
  area: { marginTop: 18 },
  container: { width: "100%" },
  face: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    minHeight: ALTURA_MINIMA,
    backgroundColor: "#FFFFFF",
    borderRadius: 20,
    borderWidth: 1,
    borderColor: "#E8ECF2",
    padding: 22,
    justifyContent: "center",
    backfaceVisibility: "hidden",
    shadowColor: "#0B1F4B",
    shadowOpacity: 0.08,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 4 },
    elevation: 3,
  },
  conteudo: { width: "100%" },
});
