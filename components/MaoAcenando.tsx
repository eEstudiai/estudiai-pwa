import { useEffect, useRef } from "react";
import { AccessibilityInfo, Animated, Platform, Text } from "react-native";

type Props = {
  tamanho?: number;
};

// Mao que acena de tempos em tempos (respeita "reduzir movimento").
export default function MaoAcenando({ tamanho = 28 }: Props) {
  const giro = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    let animacao: Animated.CompositeAnimation | null = null;
    let ativo = true;
    const nativo = Platform.OS !== "web";

    const passo = (toValue: number) =>
      Animated.timing(giro, {
        toValue,
        duration: 140,
        useNativeDriver: nativo,
      });

    AccessibilityInfo.isReduceMotionEnabled()
      .catch(() => false)
      .then((reduzir) => {
        if (!ativo || reduzir) {
          return;
        }

        animacao = Animated.loop(
          Animated.sequence([
            Animated.delay(600),
            passo(1),
            passo(-0.6),
            passo(1),
            passo(-0.4),
            passo(0.6),
            passo(0),
            Animated.delay(2600),
          ])
        );
        animacao.start();
      });

    return () => {
      ativo = false;
      animacao?.stop();
    };
  }, [giro]);

  const rotacao = giro.interpolate({
    inputRange: [-1, 1],
    outputRange: ["-22deg", "22deg"],
  });

  const metade = tamanho / 2;

  return (
    <Animated.View
      accessibilityElementsHidden
      importantForAccessibility="no"
      style={{
        transform: [
          { translateY: metade },
          { rotate: rotacao },
          { translateY: -metade },
        ],
      }}
    >
      <Text style={{ fontSize: tamanho, lineHeight: tamanho * 1.25 }}>👋</Text>
    </Animated.View>
  );
}
