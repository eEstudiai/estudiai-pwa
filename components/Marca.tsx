import React from "react";
import { StyleSheet, Text, View } from "react-native";

// Nome do app: "Estuda" em preto e "IA" em selo laranja (texto escuro, contraste 6,5:1).
export default function Marca({ tamanho = 28 }: { tamanho?: number }) {
  return (
    <View style={s.linha} accessibilityRole="header" accessibilityLabel="EstudaIA">
      <Text style={[s.estuda, { fontSize: tamanho }]}>Estuda</Text>
      <View
        style={[
          s.selo,
          {
            borderRadius: tamanho * 0.3,
            paddingHorizontal: tamanho * 0.2,
            marginLeft: tamanho * 0.08,
          },
        ]}
      >
        <Text style={[s.ia, { fontSize: tamanho * 0.92 }]}>IA</Text>
      </View>
    </View>
  );
}

const s = StyleSheet.create({
  linha: { flexDirection: "row", alignItems: "center" },
  estuda: { fontWeight: "800", color: "#101010", letterSpacing: -0.5 },
  selo: { backgroundColor: "#FF650C" },
  ia: { fontWeight: "900", color: "#101010", letterSpacing: -0.3 },
});
