import { router, Stack } from "expo-router";
import { StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { Botao } from "../components/Botao";
import { Cabecalho } from "../components/Cabecalho";
import { cores } from "../lib/tema";

// Tela exibida quando o endereço não existe (link antigo ou digitado errado).
export default function PaginaNaoEncontrada() {
  return (
    <SafeAreaView style={s.tela}>
      <Stack.Screen options={{ title: "Página não encontrada" }} />
      <View style={s.conteudo}>
        <Cabecalho nivel="tela">Página não encontrada</Cabecalho>
        <Text style={s.texto}>
          Não encontramos esta página. O link pode estar desatualizado ou ter sido digitado errado.
        </Text>
        <Botao titulo="Ir para o início" onPress={() => router.replace("/")} style={s.botao} />
      </View>
    </SafeAreaView>
  );
}

const s = StyleSheet.create({
  tela: { flex: 1, backgroundColor: cores.fundo },
  conteudo: { flex: 1, padding: 20, justifyContent: "center" },
  texto: { color: cores.textoSuave, fontSize: 15, lineHeight: 22, marginTop: 10 },
  botao: { marginTop: 20 },
});
