import React, { useState } from "react";
import { View, Text, StyleSheet, Pressable, TextInput } from "react-native";

import { avisar } from "../services/avisos";
import { criarCartaoManual } from "../services/flashcards";

type Props = {
  materialId: string;
  frenteInicial: string;
  versoInicial: string;
  pagina: number | null;
};

/*
  Cria um flashcard a partir de uma questao do Historico. Sem custo de IA e sem
  gastar o plano. O aluno pode ajustar a frente e o verso antes de salvar.
*/
export default function CriarFlashcardManual({
  materialId,
  frenteInicial,
  versoInicial,
  pagina,
}: Props) {
  const [aberto, setAberto] = useState(false);
  const [frente, setFrente] = useState(frenteInicial.slice(0, 400));
  const [verso, setVerso] = useState(versoInicial.slice(0, 700));
  const [salvando, setSalvando] = useState(false);
  const [criado, setCriado] = useState(false);

  const salvar = async () => {
    if (salvando) {
      return;
    }

    setSalvando(true);
    const resultado = await criarCartaoManual({
      materialId,
      frente,
      verso,
      pagina,
    });
    setSalvando(false);

    if (!resultado.ok) {
      avisar("Não foi possível criar o cartão", resultado.mensagem);
      return;
    }

    setCriado(true);
    setAberto(false);
  };

  if (criado) {
    return (
      <View style={s.criado}>
        <Text style={s.criadoTitulo}>✅ Flashcard criado</Text>
        <Text style={s.criadoTexto}>
          Ele já entra na sua revisão de hoje, no pacote "Meus cartões" desta
          apostila.
        </Text>
      </View>
    );
  }

  if (!aberto) {
    return (
      <Pressable
        accessibilityRole="button"
        style={s.botaoAbrir}
        onPress={() => setAberto(true)}
      >
        <Text style={s.botaoAbrirTexto}>🃏 Criar flashcard desta questão</Text>
      </Pressable>
    );
  }

  return (
    <View style={s.card}>
      <Text style={s.titulo}>🃏 Novo flashcard</Text>

      <Text style={s.rotulo}>FRENTE (pergunta)</Text>
      <TextInput
        value={frente}
        onChangeText={(v) => setFrente(v.slice(0, 400))}
        multiline
        placeholder="Escreva a pergunta do cartão"
        placeholderTextColor="#9CA3AF"
        style={s.campo}
      />

      <Text style={s.rotulo}>VERSO (resposta)</Text>
      <TextInput
        value={verso}
        onChangeText={(v) => setVerso(v.slice(0, 700))}
        multiline
        placeholder="Escreva a resposta do cartão"
        placeholderTextColor="#9CA3AF"
        style={[s.campo, { minHeight: 90 }]}
      />

      <Text style={s.dica}>
        Sem custo: não usa seus pacotes de IA.
        {pagina ? ` Página de referência: ${pagina}.` : ""}
      </Text>

      <View style={s.linha}>
        <Pressable
          accessibilityRole="button"
          disabled={salvando || frente.trim().length < 3 || verso.trim().length < 1}
          style={[
            s.botaoSalvar,
            (salvando || frente.trim().length < 3 || verso.trim().length < 1) &&
              s.off,
          ]}
          onPress={salvar}
        >
          <Text style={s.botaoSalvarTexto}>
            {salvando ? "Salvando..." : "Salvar flashcard"}
          </Text>
        </Pressable>

        <Pressable
          accessibilityRole="button"
          style={s.botaoCancelar}
          onPress={() => setAberto(false)}
        >
          <Text style={s.botaoCancelarTexto}>Cancelar</Text>
        </Pressable>
      </View>
    </View>
  );
}

const s = StyleSheet.create({
  botaoAbrir: {
    marginTop: 14,
    borderRadius: 14,
    paddingVertical: 13,
    alignItems: "center",
    borderWidth: 1,
    borderColor: "#1D4ED8",
    backgroundColor: "#FFFFFF",
  },
  botaoAbrirTexto: { fontSize: 14, fontWeight: "800", color: "#1D4ED8" },
  card: {
    marginTop: 14,
    backgroundColor: "#FFFFFF",
    borderRadius: 18,
    padding: 16,
    borderWidth: 1,
    borderColor: "#E8ECF2",
  },
  titulo: { fontSize: 16, fontWeight: "900", color: "#0B1F4B" },
  rotulo: { marginTop: 12, fontSize: 11, fontWeight: "800", color: "#6B7280", letterSpacing: 0.5 },
  campo: {
    marginTop: 4,
    minHeight: 60,
    borderWidth: 1,
    borderColor: "#D1D5DB",
    borderRadius: 12,
    padding: 10,
    fontSize: 14,
    color: "#111827",
    textAlignVertical: "top",
    backgroundColor: "#F9FAFB",
  },
  dica: { marginTop: 10, fontSize: 12, lineHeight: 17, color: "#94A3B8" },
  linha: { flexDirection: "row", gap: 12, marginTop: 12, alignItems: "center" },
  botaoSalvar: { backgroundColor: "#1D4ED8", borderRadius: 12, paddingVertical: 11, paddingHorizontal: 18 },
  botaoSalvarTexto: { fontSize: 14, fontWeight: "800", color: "#FFFFFF" },
  botaoCancelar: { borderRadius: 12, paddingVertical: 11, paddingHorizontal: 16, borderWidth: 1, borderColor: "#CBD5E1" },
  botaoCancelarTexto: { fontSize: 14, fontWeight: "800", color: "#334155" },
  off: { opacity: 0.5 },
  criado: { marginTop: 14, backgroundColor: "#DCFCE7", borderRadius: 14, padding: 14 },
  criadoTitulo: { fontSize: 14, fontWeight: "800", color: "#166534" },
  criadoTexto: { marginTop: 4, fontSize: 13, lineHeight: 19, color: "#166534" },
});
