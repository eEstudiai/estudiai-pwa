import { useEffect, useRef } from "react";
import { AccessibilityInfo, Animated, Platform, Text } from "react-native";

type Props = {
  tamanho?: number;
};

// Confete que "estoura" ao aparecer e balanca de leve depois (respeita "reduzir movimento").
export default function FestaAnimada({ tamanho = 42 }: Props) {
  const entrada = useRef(new Animated.Value(0)).current;
  const balanco = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    let ativo = true;
    let loop: Animated.CompositeAnimation | null = null;
    const nativo = Platform.OS !== "web";

    AccessibilityInfo.isReduceMotionEnabled()
      .catch(() => false)
      .then((reduzir) => {
        if (!ativo) {
          return;
        }

        if (reduzir) {
          entrada.setValue(1);
          return;
        }

        Animated.spring(entrada, {
          toValue: 1,
          friction: 4,
          tension: 120,
          useNativeDriver: nativo,
        }).start();

        const passo = (toValue: number) =>
          Animated.timing(balanco, {
            toValue,
            duration: 220,
            useNativeDriver: nativo,
          });

        loop = Animated.loop(
          Animated.sequence([
            Animated.delay(900),
            passo(1),
            passo(-1),
            passo(0.6),
            passo(0),
            Animated.delay(1800),
          ])
        );
        loop.start();
      });

    return () => {
      ativo = false;
      loop?.stop();
    };
  }, [entrada, balanco]);

  const escala = entrada.interpolate({
    inputRange: [0, 1],
    outputRange: [0.2, 1],
  });

  const giro = balanco.interpolate({
    inputRange: [-1, 1],
    outputRange: ["-12deg", "12deg"],
  });

  return (
    <Animated.View
      accessibilityElementsHidden
      importantForAccessibility="no"
      style={{ opacity: entrada, transform: [{ scale: escala }, { rotate: giro }] }}
    >
      <Text style={{ fontSize: tamanho, lineHeight: tamanho * 1.25 }}>🎉</Text>
    </Animated.View>
  );
}
