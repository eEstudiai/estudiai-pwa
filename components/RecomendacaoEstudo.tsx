import { useCallback, useEffect, useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { router, useFocusEffect } from "expo-router";

import {
  agruparErrosPorApostila,
  aoMudarErros,
  carregarErrosAtuais,
  type ApostilaComErros,
} from "../services/erros";
import { abrirApostilaNaPagina } from "../services/pdf";

/*
  "Estudar agora": mostra a apostila (e as paginas) em que o aluno mais
  errou, com atalhos para estudar. Some quando nao ha erros.
*/
export default function RecomendacaoEstudo() {
  const [grupos, setGrupos] = useState<ApostilaComErros[]>([]);
  const [abrindo, setAbrindo] = useState(false);

  const carregar = useCallback(() => {
    carregarErrosAtuais()
      .then((lista) => setGrupos(agruparErrosPorApostila(lista)))
      .catch((error) => console.log("ERRO NA RECOMENDACAO:", error));
  }, []);

  useFocusEffect(
    useCallback(() => {
      carregar();
    }, [carregar])
  );

  useEffect(() => aoMudarErros(carregar), [carregar]);

  if (grupos.length === 0) {
    return null;
  }

  const principal = grupos[0];
  const paginasTop = principal.paginas.slice(0, 3);
  const outras = grupos.slice(1, 3);

  return (
    <View style={s.card}>
      <Text style={s.titulo}>🎯 Estudar agora</Text>

      <Text style={s.legenda}>Onde você mais errou nos simulados</Text>

      <Text style={s.apostila} numberOfLines={2}>
        {principal.titulo}
      </Text>

      <Text style={s.detalhe}>
        {principal.total} {principal.total === 1 ? "questão errada" : "questões erradas"}
        {paginasTop.length > 0
          ? ` • páginas ${paginasTop.map((p) => p.pagina).join(", ")}`
          : ""}
      </Text>

      {paginasTop.length > 0 ? (
        <Pressable
          accessibilityRole="button"
          disabled={abrindo}
          style={s.botaoPrimario}
          onPress={async () => {
            setAbrindo(true);
            await abrirApostilaNaPagina(principal.materialId, paginasTop[0].pagina);
            setAbrindo(false);
          }}
        >
          <Text style={s.botaoPrimarioTexto}>
            {abrindo
              ? "Abrindo PDF..."
              : `📖 Reler a página ${paginasTop[0].pagina}`}
          </Text>
        </Pressable>
      ) : null}

      <Pressable
        accessibilityRole="button"
        style={s.botaoSecundario}
        onPress={() =>
          router.push(
            `/biblioteca/simulado/${principal.materialId}?foco=1` as any
          )
        }
      >
        <Text style={s.botaoSecundarioTexto}>🎯 Simulado dos meus erros</Text>
      </Pressable>

      {outras.length > 0 ? (
        <View style={s.outras}>
          <Text style={s.outrasTitulo}>Também vale revisar</Text>

          {outras.map((grupo) => (
            <Text key={grupo.materialId} style={s.outrasTexto} numberOfLines={1}>
              • {grupo.titulo} ({grupo.total})
            </Text>
          ))}
        </View>
      ) : null}
    </View>
  );
}

const s = StyleSheet.create({
  card: {
    marginTop: 14,
    backgroundColor: "#FFFFFF",
    borderRadius: 20,
    borderWidth: 1,
    borderColor: "#FCD9B6",
    padding: 16,
  },
  titulo: { fontSize: 17, fontWeight: "800", color: "#172B4D" },
  legenda: { marginTop: 2, fontSize: 12, color: "#64748B" },
  apostila: { marginTop: 12, fontSize: 16, fontWeight: "800", color: "#0B1F4B" },
  detalhe: { marginTop: 4, fontSize: 13, color: "#B45309", fontWeight: "700" },
  botaoPrimario: {
    marginTop: 14,
    backgroundColor: "#1D4ED8",
    borderRadius: 12,
    paddingVertical: 12,
    alignItems: "center",
  },
  botaoPrimarioTexto: { fontSize: 14, fontWeight: "800", color: "#FFFFFF" },
  botaoSecundario: {
    marginTop: 8,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: "#1D4ED8",
    paddingVertical: 12,
    alignItems: "center",
  },
  botaoSecundarioTexto: { fontSize: 14, fontWeight: "800", color: "#1D4ED8" },
  outras: { marginTop: 14 },
  outrasTitulo: { fontSize: 12, fontWeight: "800", color: "#64748B" },
  outrasTexto: { marginTop: 4, fontSize: 13, color: "#334155" },
});
