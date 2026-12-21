import FestaAnimada from "../../../../components/FestaAnimada";
import Icone from "../../../../components/Icone";
import React, { useCallback, useRef, useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Pressable,
  ActivityIndicator,
} from "react-native";
import { router, useFocusEffect, useLocalSearchParams } from "expo-router";

import { supabase } from "../../../../services/supabase";
import { avisar } from "../../../../services/avisos";
import { voltar } from "../../../../services/navegacao";
import { nomeAmigavelApostila } from "../../../../services/pdf";
import CartaVirando from "../../../../components/CartaVirando";
import {
  Cartao,
  Nota,
  calcularAgendamento,
  carregarCartoesParaRevisar,
  salvarRevisao,
  textoIntervalo,
  titulosDasApostilas,
} from "../../../../services/flashcards";

type CartaoSessao = Cartao & { repetido?: boolean };

const NOTAS: { nota: Nota; rotulo: string; cor: string }[] = [
  { nota: "errei", rotulo: "Errei", cor: "#DC2626" },
  { nota: "dificil", rotulo: "Difícil", cor: "#D97706" },
  { nota: "bom", rotulo: "Bom", cor: "#16A34A" },
  { nota: "facil", rotulo: "Fácil", cor: "#0754D6" },
];

export default function EstudarFlashcardsScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();

  // id "todas" = revisao de hoje com os cartoes de todas as apostilas.
  const todas = id === "todas";

  const [titulo, setTitulo] = useState("");
  const [titulos, setTitulos] = useState<Record<string, string>>({});
  const [carregando, setCarregando] = useState(true);
  const [fila, setFila] = useState<CartaoSessao[]>([]);
  const [total, setTotal] = useState(0);
  const [virado, setVirado] = useState(false);
  const [feitos, setFeitos] = useState(0);
  const [contagem, setContagem] = useState<Record<Nota, number>>({
    errei: 0,
    dificil: 0,
    bom: 0,
    facil: 0,
  });
  const avisouErroSalvar = useRef(false);

  useFocusEffect(
    useCallback(() => {
      let ativo = true;

      (async () => {
        setCarregando(true);

        const [material, cartoes] = await Promise.all([
          todas
            ? Promise.resolve(null)
            : supabase
                .from("materials")
                .select("title")
                .eq("id", id)
                .maybeSingle()
                .then((r) => r.data),
          carregarCartoesParaRevisar(todas ? null : String(id), 30),
        ]);

        const mapa = await titulosDasApostilas(
          cartoes.map((c) => c.material_id)
        );

        if (!ativo) {
          return;
        }

        setTitulo(material?.title ?? "");
        setTitulos(mapa);
        setFila(cartoes);
        setTotal(cartoes.length);
        setFeitos(0);
        setVirado(false);
        setContagem({ errei: 0, dificil: 0, bom: 0, facil: 0 });
        setCarregando(false);
      })();

      return () => {
        ativo = false;
      };
    }, [id, todas])
  );

  const atual = fila[0] ?? null;

  const avaliar = async (nota: Nota) => {
    if (!atual) {
      return;
    }

    const cartao = atual;

    setContagem((c) => ({ ...c, [nota]: c[nota] + 1 }));
    setFeitos((n) => n + 1);
    setVirado(false);

    setFila((lista) => {
      const resto = lista.slice(1);

      // Errou: o cartão volta no fim desta sessão (sem alterar o agendamento).
      if (nota === "errei" && !cartao.repetido) {
        return [...resto, { ...cartao, repetido: true }];
      }

      return resto;
    });

    if (!cartao.repetido) {
      const agendamento = calcularAgendamento(cartao, nota);
      const salvo = await salvarRevisao(cartao.id, agendamento);

      if (!salvo && !avisouErroSalvar.current) {
        avisouErroSalvar.current = true;
        avisar(
          "Não foi possível salvar",
          "Sua resposta não foi salva. Verifique a conexão para o cartão voltar na data certa."
        );
      }
    }
  };

  const irParaFlashcards = () =>
    todas
      ? voltar("/")
      : router.replace(`/biblioteca/flashcards/${id}` as any);

  const tituloDoCartao =
    todas && atual ? titulos[atual.material_id] ?? "" : titulo;

  const nomeApostila = tituloDoCartao
    ? nomeAmigavelApostila(tituloDoCartao)
    : "Apostila";

  if (carregando) {
    return (
      <View style={[s.tela, s.centro]}>
        <ActivityIndicator size="large" color="#0754D6" />
        <Text style={s.carregandoTexto}>Carregando cartões...</Text>
      </View>
    );
  }

  if (total === 0) {
    return (
      <ScrollView style={s.tela} contentContainerStyle={s.container}>
        <Pressable hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }} accessibilityLabel="Voltar" accessibilityRole="button" onPress={irParaFlashcards}>
          <Text style={s.voltar}>← Voltar</Text>
        </Pressable>

        <View style={s.card}>
          <FestaAnimada tamanho={42} />
          <Text style={s.fimTitulo}>Nada para revisar agora</Text>
          <Text style={s.fimTexto}>
            Seus cartões voltam na data certa. Você também pode criar novos
            cartões desta apostila.
          </Text>

          <Pressable
            accessibilityRole="button"
            style={s.botao}
            onPress={irParaFlashcards}
          >
            <Text style={s.botaoTexto}>
              {todas ? "Voltar ao início" : "Ir para os flashcards"}
            </Text>
          </Pressable>
        </View>
      </ScrollView>
    );
  }

  if (!atual) {
    const acertos = contagem.dificil + contagem.bom + contagem.facil;

    return (
      <ScrollView style={s.tela} contentContainerStyle={s.container}>
        <View style={s.card}>
          <FestaAnimada tamanho={44} />
          <Text style={s.fimTitulo}>Revisão concluída!</Text>
          <Text style={s.fimTexto}>
            Você revisou {total} {total === 1 ? "cartão" : "cartões"}.
          </Text>

          <View style={s.resumoLinha}>
            {NOTAS.map((n) => (
              <View key={n.nota} style={s.resumoBox}>
                <Text style={[s.resumoNumero, { color: n.cor }]}>
                  {contagem[n.nota]}
                </Text>
                <Text style={s.resumoRotulo}>{n.rotulo}</Text>
              </View>
            ))}
          </View>

          <Text style={s.fimTexto}>
            {acertos} de {total} lembrados. Os que você errou voltam amanhã; os
            demais, nas datas calculadas pelo app.
          </Text>

          <Pressable
            accessibilityRole="button"
            style={s.botao}
            onPress={irParaFlashcards}
          >
            <Text style={s.botaoTexto}>Concluir</Text>
          </Pressable>

          <Pressable
            accessibilityRole="button"
            style={s.botaoSecundario}
            onPress={() => (todas ? voltar("/") : voltar(`/biblioteca/${id}`))}
          >
            <Text style={s.botaoSecundarioTexto}>
              {todas ? "Voltar ao início" : "Voltar à apostila"}
            </Text>
          </Pressable>
        </View>
      </ScrollView>
    );
  }

  const progresso = total > 0 ? Math.min(1, feitos / (feitos + fila.length)) : 0;

  return (
    <ScrollView style={s.tela} contentContainerStyle={s.container}>
      <Pressable accessibilityRole="button" onPress={irParaFlashcards}>
        <Text style={s.voltar}>← Sair da revisão</Text>
      </Pressable>

      <View style={s.progressoLinha}>
        <Text style={s.progressoTexto}>
          {fila.length} {fila.length === 1 ? "cartão restante" : "cartões restantes"}
        </Text>
      </View>

      <View style={s.barra}>
        <View style={[s.barraPreenchida, { width: `${progresso * 100}%` }]} />
      </View>

      <CartaVirando
        key={`${atual.id}-${atual.repetido ? "r" : "n"}`}
        virado={virado}
        onVirar={() => setVirado(true)}
        frente={
          <>
            <Text style={s.lado}>PERGUNTA</Text>
            <Text style={s.frente}>{atual.front}</Text>
            <Text style={s.toque}>Toque para virar o cartão</Text>
          </>
        }
        verso={
          <>
            <Text style={s.lado}>RESPOSTA</Text>
            <Text style={s.frente}>{atual.front}</Text>
            <View style={s.divisor} />
            <Text style={s.verso}>{atual.back}</Text>
            <Text style={s.referencia}>
              {nomeApostila}
              {atual.source_page ? ` · página\u00A0${atual.source_page}` : ""}
            </Text>
          </>
        }
      />

      {!virado ? (
        <Pressable
          accessibilityRole="button"
          style={s.botao}
          onPress={() => setVirado(true)}
        >
          <Text style={s.botaoTexto}>Ver resposta</Text>
        </Pressable>
      ) : (
        <>
          <Text style={s.pergunta}>Como foi lembrar?</Text>
          <View style={s.notas}>
            {NOTAS.map((n) => (
              <Pressable
                key={n.nota}
                accessibilityRole="button"
                style={[s.notaBotao, { backgroundColor: n.cor }]}
                onPress={() => avaliar(n.nota)}
              >
                <Text style={s.notaTexto}>{n.rotulo}</Text>
                <Text style={s.notaIntervalo}>
                  {atual.repetido
                    ? "agora"
                    : textoIntervalo(
                        calcularAgendamento(atual, n.nota).interval_days
                      )}
                </Text>
              </Pressable>
            ))}
          </View>
        </>
      )}
    </ScrollView>
  );
}

const s = StyleSheet.create({
  tela: { flex: 1, backgroundColor: "#F5F7FB" },
  centro: { alignItems: "center", justifyContent: "center", gap: 10 },
  container: { padding: 20, paddingTop: 56, paddingBottom: 120 },
  carregandoTexto: { fontSize: 13, color: "#64748B" },
  voltar: { fontSize: 15, fontWeight: "800", color: "#0754D6", marginBottom: 14 },
  progressoLinha: { flexDirection: "row", justifyContent: "space-between" },
  progressoTexto: { fontSize: 13, fontWeight: "700", color: "#64748B" },
  barra: {
    height: 8,
    backgroundColor: "#E2E8F0",
    borderRadius: 999,
    marginTop: 8,
    overflow: "hidden",
  },
  barraPreenchida: { height: 8, backgroundColor: "#0754D6", borderRadius: 999 },
  cartao: {
    backgroundColor: "#FFFFFF",
    borderRadius: 20,
    padding: 22,
    borderWidth: 1,
    borderColor: "#E8ECF2",
    marginTop: 18,
    minHeight: 260,
    justifyContent: "center",
  },
  lado: { fontSize: 11, fontWeight: "800", letterSpacing: 0.6, color: "#94A3B8", marginBottom: 10 },
  frente: { fontSize: 19, lineHeight: 26, fontWeight: "800", color: "#101010" },
  toque: { marginTop: 22, fontSize: 13, color: "#94A3B8", textAlign: "center" },
  divisor: { height: 1, backgroundColor: "#E5E7EB", marginVertical: 16 },
  verso: { fontSize: 16, lineHeight: 24, color: "#111827" },
  referencia: { marginTop: 16, fontSize: 13, fontWeight: "700", color: "#475569" },
  pergunta: { marginTop: 20, marginBottom: 10, fontSize: 14, fontWeight: "800", color: "#101010", textAlign: "center" },
  notas: { flexDirection: "row", gap: 8 },
  notaBotao: { flex: 1, borderRadius: 14, paddingVertical: 12, alignItems: "center" },
  notaTexto: { fontSize: 14, fontWeight: "900", color: "#FFFFFF" },
  notaIntervalo: { marginTop: 2, fontSize: 11, color: "#FFFFFF", opacity: 0.9 },
  card: {
    backgroundColor: "#FFFFFF",
    borderRadius: 18,
    padding: 20,
    borderWidth: 1,
    borderColor: "#E8ECF2",
    marginTop: 14,
    alignItems: "center",
  },
  fimEmoji: { fontSize: 42 },
  fimTitulo: { marginTop: 8, fontSize: 20, fontWeight: "900", color: "#101010", textAlign: "center" },
  fimTexto: { marginTop: 8, marginBottom: 6, fontSize: 14, lineHeight: 21, color: "#64748B", textAlign: "center" },
  resumoLinha: { flexDirection: "row", gap: 8, marginTop: 12, marginBottom: 8, alignSelf: "stretch" },
  resumoBox: { flex: 1, backgroundColor: "#F3F6FC", borderRadius: 12, paddingVertical: 10, alignItems: "center" },
  resumoNumero: { fontSize: 20, fontWeight: "900" },
  resumoRotulo: { marginTop: 2, fontSize: 11, color: "#64748B" },
  botao: { alignSelf: "stretch", marginTop: 16, backgroundColor: "#0754D6", borderRadius: 14, paddingVertical: 14, alignItems: "center" },
  botaoTexto: { fontSize: 14, fontWeight: "800", color: "#FFFFFF" },
  botaoSecundario: { alignSelf: "stretch", marginTop: 10, borderRadius: 14, paddingVertical: 13, alignItems: "center", borderWidth: 1, borderColor: "#0754D6" },
  botaoSecundarioTexto: { fontSize: 14, fontWeight: "800", color: "#0754D6" },
});
