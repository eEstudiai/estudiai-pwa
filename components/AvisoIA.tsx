import React from "react";
import { StyleSheet, Text, View } from "react-native";
import { useRouter } from "expo-router";

// Aviso padrão de conteúdo gerado por IA. Vai no fim das telas com resposta,
// resumo, simulado, flashcards e mapa mental.
export default function AvisoIA({ estilo }: { estilo?: object }) {
  const router = useRouter();

  return (
    <View style={[s.caixa, estilo]}>
      <Text style={s.texto}>
        O EstudaIA usa IA e{" "}
        <Text
          accessibilityRole="link"
          style={s.link}
          onPress={() => router.push("/termos-de-uso")}
        >
          pode cometer erros
        </Text>
        . Confira informações importantes na sua apostila.
      </Text>
    </View>
  );
}

const s = StyleSheet.create({
  caixa: { marginTop: 18, marginBottom: 8, paddingHorizontal: 12 },
  texto: { fontSize: 12, lineHeight: 17, color: "#64748B", textAlign: "center" },
  link: { color: "#0754D6", textDecorationLine: "underline" },
});
