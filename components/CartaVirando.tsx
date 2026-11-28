import React, { useEffect, useRef } from "react";
import { Animated, Easing, Platform, Pressable, ScrollView, StyleSheet, View } from "react-native";

type Props = {
  frente: React.ReactNode;
  verso: React.ReactNode;
  virado: boolean;
  onVirar: () => void;
};

const DURACAO = 520;

/*
  Carta de baralho (proporcao 5:7, retrato) que vira de verdade em 3D.
  O tamanho e sempre o mesmo, entao os botoes abaixo nao pulam. Se o texto for
  maior que a carta, ele rola dentro dela. Cada cartao novo usa uma "key"
  diferente no componente pai, entao a carta sempre nasce de frente.
*/
export default function CartaVirando({ frente, verso, virado, onVirar }: Props) {
  const giro = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.timing(giro, {
      toValue: virado ? 1 : 0,
      duration: virado ? DURACAO : 0,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: Platform.OS !== "web",
    }).start();
  }, [virado, giro]);

  const rotacaoFrente = giro.interpolate({ inputRange: [0, 1], outputRange: ["0deg", "180deg"] });
  const rotacaoVerso = giro.interpolate({ inputRange: [0, 1], outputRange: ["180deg", "360deg"] });
  const escala = giro.interpolate({ inputRange: [0, 0.5, 1], outputRange: [1, 1.05, 1] });

  const face = (conteudo: React.ReactNode, rotacao: Animated.AnimatedInterpolation<string>) => (
    <Animated.View style={[s.face, { transform: [{ perspective: 1200 }, { rotateY: rotacao }] }]}>
      <View style={s.moldura}>
        <ScrollView
          contentContainerStyle={s.conteudo}
          showsVerticalScrollIndicator={false}
          nestedScrollEnabled
        >
          {conteudo}
        </ScrollView>
      </View>
    </Animated.View>
  );

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={virado ? "Resposta do cartão" : "Virar o cartão"}
      onPress={onVirar}
      disabled={virado}
      style={s.area}
    >
      <Animated.View style={[s.carta, { transform: [{ scale: escala }] }]}>
        {face(frente, rotacaoFrente)}
        {face(verso, rotacaoVerso)}
      </Animated.View>
    </Pressable>
  );
}

const s = StyleSheet.create({
  area: { marginTop: 18, alignItems: "center" },
  carta: { width: "100%", maxWidth: 320, aspectRatio: 5 / 7 },
  face: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: "#FFFFFF",
    borderRadius: 20,
    borderWidth: 1,
    borderColor: "#D5DCE8",
    padding: 10,
    backfaceVisibility: "hidden",
    shadowColor: "#0B1F4B",
    shadowOpacity: 0.14,
    shadowRadius: 14,
    shadowOffset: { width: 0, height: 6 },
    elevation: 5,
  },
  moldura: {
    flex: 1,
    borderRadius: 13,
    borderWidth: 1,
    borderColor: "#E8ECF2",
    overflow: "hidden",
  },
  conteudo: { flexGrow: 1, justifyContent: "center", padding: 16 },
});
