import { ReactNode } from "react";
import { StyleProp, StyleSheet, Text, TextStyle } from "react-native";

import { cores } from "../lib/tema";

// Titulo de cabecalho com tamanho FIXO (nunca encolhe) e ate 2 linhas.
// nivel "tela": 28/34 | nivel "material": 24/30. Sem adjustsFontSizeToFit.
type Props = {
  children: ReactNode;
  nivel?: "tela" | "material";
  style?: StyleProp<TextStyle>;
  numberOfLines?: number;
};

export function Cabecalho({ children, nivel = "tela", style, numberOfLines = 2 }: Props) {
  return (
    <Text
      accessibilityRole="header"
      numberOfLines={numberOfLines}
      style={[styles.base, nivel === "material" ? styles.material : styles.tela, style]}
    >
      {children}
    </Text>
  );
}

const styles = StyleSheet.create({
  base: {
    color: cores.texto,
    fontWeight: "800",
    letterSpacing: -0.4,
    flexShrink: 1,
  },
  tela: { fontSize: 28, lineHeight: 34 },
  material: { fontSize: 24, lineHeight: 30 },
});
