import React, { useEffect, useRef } from "react";
import { Animated, AccessibilityInfo, Platform } from "react-native";

// "Pulsar para confirmar": o elemento cresce 8% e volta (260 ms) quando monta
// ou quando `gatilho` muda. Respeita "reduzir movimento".
export default function Pulso({ children, gatilho }: { children: React.ReactNode; gatilho?: unknown }) {
  const v = useRef(new Animated.Value(1)).current;
  useEffect(() => {
    let ativo = true;
    const rodar = () => {
      if (!ativo) return;
      Animated.sequence([
        Animated.timing(v, { toValue: 1.08, duration: 120, useNativeDriver: Platform.OS !== "web" }),
        Animated.spring(v, { toValue: 1, friction: 4, useNativeDriver: Platform.OS !== "web" }),
      ]).start();
    };
    AccessibilityInfo.isReduceMotionEnabled().then((r) => !r && rodar()).catch(rodar);
    return () => {
      ativo = false;
    };
  }, [gatilho, v]);
  return <Animated.View style={{ transform: [{ scale: v }] }}>{children}</Animated.View>;
}
