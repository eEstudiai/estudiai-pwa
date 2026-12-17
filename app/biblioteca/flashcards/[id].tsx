import AvisoIA from "../../../components/AvisoIA";
import React, { useCallback, useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Pressable,
  ActivityIndicator,
} from "react-native";
import { router, useFocusEffect, useLocalSearchParams } from "expo-router";

import { supabase } from "../../../services/supabase";
import { avisar } from "../../../services/avisos";
import { voltar } from "../../../services/navegacao";
import { nomeAmigavelApostila } from "../../../services/pdf";
import { resumoCartoes, ResumoCartoes } from "../../../services/flashcards";

const QUANTIDADES = [10, 20, 30];

type UsoFlashcards = {
  plan: string;
  used: number;
  limit: number;
  remaining: number;
  maxCards: number;
};

export default function FlashcardsApostilaScreen() {
  // "assunto" e "paginas" chegam do Plano de estudo: os cartoes sao so desse assunto.
  const { id, assunto, paginas } = useLocalSearchParams<{
    id: string;
    assunto?: string;
    paginas?: string;
  }>();

  const [titulo, setTitulo] = useState("");
  const [pronta, setPronta] = useState(true);
  const [resumo, setResumo] = useState<ResumoCartoes | null>(null);
  const [quantidade, setQuantidade] = useState(10);
  const [focoErros, setFocoErros] = useState(false);
  const [gerando, setGerando] = useState(false);
  const [erro, setErro] = useState<string | null>(null);
  const [uso, setUso] = useState<UsoFlashcards | null>(null);
  const [usoPronto, setUsoPronto] = useState(false);

  const carregarUso = useCallback(async () => {
    try {
      const { data } = await supabase.rpc("get_my_flashcard_usage");

      if (data?.ok) {
        setUso({
          plan: String(data.plan),
          used: Number(data.used ?? 0),
          limit: Number(data.limit ?? 0),
          remaining: Number(data.remaining ?? 0),
          maxCards: Number(data.max_cards ?? 10),
        });
      }
    } catch (e) {
      console.log("ERRO AO CARREGAR USO DE FLASHCARDS:", e);
    } finally {
      // Mesmo se falhar, libera: o servidor valida o limite de qualquer forma.
      setUsoPronto(true);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      let ativo = true;

      (async () => {
        const { data } = await supabase
          .from("materials")
          .select("title, status")
          .eq("id", id)
          .maybeSingle();

        if (ativo && data) {
          setTitulo(data.title ?? "");
          setPronta(data.status === "ready");
        }

        const dados = await resumoCartoes(String(id));

        if (ativo) {
          setResumo(dados);
        }

        if (ativo) {
          await carregarUso();
        }
      })();

      return () => {
        ativo = false;
      };
    }, [id, carregarUso])
  );

  const semPacotes = uso !== null && uso.remaining <= 0;
  const aguardandoUso = !usoPronto;

  const estudar = () => router.push(`/biblioteca/flashcards/estudar/${id}` as any);

  const criar = async () => {
    if (gerando || semPacotes || aguardandoUso) {
      return;
    }

    setGerando(true);
    setErro(null);

    try {
      const { data, error } = await supabase.functions.invoke(
        "generate-flashcards",
        {
          body: {
            materialId: id,
            cardCount: quantidade,
            focusErrors: focoErros,
            topic: assunto || undefined,
            pages: paginas || undefined,
          },
        }
      );

      if (error) {
        let mensagem = "Não foi possível criar os cartões agora. Tente novamente.";

        try {
          const contexto: any = (error as any).context;
          const resposta = contexto?.clone ? contexto.clone() : contexto;
          const json = resposta ? await resposta.json() : null;

          if (json?.error) {
            mensagem = json.error;
          }
        } catch {
          // mantém a mensagem padrão
        }

        setErro(mensagem);
        return;
      }

      if (!data?.ok) {
        setErro(data?.error || "Não foi possível criar os cartões agora.");
        return;
      }

      if (focoErros && data.focusApplied !== true) {
        avisar(
          "Cartões gerais criados",
          "Você ainda não tem erros nesta apostila, então os cartões cobrem o conteúdo em geral."
        );
      }

      carregarUso();
      resumoCartoes(String(id)).then(setResumo).catch(() => {});
      router.push(`/biblioteca/flashcards/estudar/${id}` as any);
    } catch (e) {
      console.log("ERRO AO CRIAR FLASHCARDS:", e);
      setErro(
        "Sem conexão com o servidor. Verifique sua internet e tente de novo."
      );
    } finally {
      setGerando(false);
    }
  };

  return (
    <ScrollView style={s.tela} contentContainerStyle={s.container}>
      <Pressable
        accessibilityRole="button"
        onPress={() => voltar(`/biblioteca/${id}`)}
      >
        <Text style={s.voltar}>← Voltar</Text>
      </Pressable>

      <Text style={s.titulo}>Flashcards</Text>

      {titulo ? (
        <Text style={s.apostila} numberOfLines={2}>
          {nomeAmigavelApostila(titulo)}
        </Text>
      ) : null}

      <View style={s.card}>
        <Text style={s.cardTitulo}>Revisão de hoje</Text>

        {resumo === null ? (
          <ActivityIndicator style={{ marginTop: 12 }} />
        ) : resumo.total === 0 ? (
          <Text style={s.texto}>
            Você ainda não tem cartões desta apostila. Crie o primeiro pacote
            abaixo.
          </Text>
        ) : (
          <>
            <View style={s.numeros}>
              <View style={s.numeroBox}>
                <Text style={s.numero}>{resumo.paraRevisar}</Text>
                <Text style={s.numeroRotulo}>para revisar</Text>
              </View>
              <View style={s.numeroBox}>
                <Text style={s.numero}>{resumo.novos}</Text>
                <Text style={s.numeroRotulo}>novos</Text>
              </View>
              <View style={s.numeroBox}>
                <Text style={s.numero}>{resumo.total}</Text>
                <Text style={s.numeroRotulo}>no total</Text>
              </View>
            </View>

            <Pressable
              accessibilityRole="button"
              disabled={resumo.paraRevisar === 0}
              style={[s.botao, resumo.paraRevisar === 0 && s.botaoOff]}
              onPress={estudar}
            >
              <Text style={s.botaoTexto}>
                {resumo.paraRevisar > 0
                  ? `Estudar agora (${resumo.paraRevisar})`
                  : "Nada para revisar hoje 🎉"}
              </Text>
            </Pressable>

            <Pressable
              accessibilityRole="button"
              style={s.botaoSecundario}
              onPress={() =>
                router.push(`/biblioteca/flashcards/gerenciar/${id}` as any)
              }
            >
              <Text style={s.botaoSecundarioTexto}>Gerenciar cartões</Text>
            </Pressable>
          </>
        )}
      </View>

      <View style={s.card}>
        <Text style={s.cardTitulo}>Criar novos cartões</Text>
        <Text style={s.texto}>
          {assunto
            ? `A IA cria cartões somente sobre o assunto "${assunto}"${
                paginas ? ` (páginas ${paginas})` : ""
              }, indicando a página de cada resposta.`
            : "A IA cria cartões de memorização somente com o conteúdo desta apostila, indicando a página de cada resposta."}
        </Text>

        <View style={s.quantidades}>
          {QUANTIDADES.map((q) => {
            const bloqueado = uso !== null && q > uso.maxCards;
            const emEspera = !usoPronto && q > 10;

            return (
              <Pressable
                key={q}
                accessibilityRole="button"
                style={[
                  s.chip,
                  quantidade === q && s.chipAtivo,
                  (bloqueado || emEspera) && s.chipBloqueado,
                ]}
                onPress={() => {
                  if (emEspera) {
                    return;
                  }

                  if (bloqueado) {
                    avisar(
                      "Disponível no Plus",
                      `Pacotes de ${q} cartões são exclusivos do plano Plus.`
                    );
                    return;
                  }

                  setQuantidade(q);
                }}
              >
                <Text
                  style={[s.chipTexto, quantidade === q && s.chipTextoAtivo]}
                >
                  {bloqueado ? "" : ""}
                  {q} cartões
                </Text>
              </Pressable>
            );
          })}
        </View>

        <Pressable
          accessibilityRole="button"
          style={[s.foco, focoErros && s.focoAtivo]}
          onPress={() => setFocoErros((v) => !v)}
        >
          <Text style={s.focoTitulo}>
            {focoErros ? "☑" : "☐"} Focar nos meus erros
          </Text>
          <Text style={s.focoDescricao}>
            Cria cartões sobre os assuntos que você errou nos simulados desta
            apostila.
          </Text>
        </Pressable>

        <Pressable
          accessibilityRole="button"
          disabled={gerando || !pronta || semPacotes || aguardandoUso}
          style={[
            s.botao,
            (gerando || !pronta || semPacotes || aguardandoUso) && s.botaoOff,
          ]}
          onPress={criar}
        >
          <Text style={s.botaoTexto}>
            {gerando
              ? "Criando cartões..."
              : aguardandoUso
              ? "Carregando seu plano..."
              : "Criar cartões"}
          </Text>
        </Pressable>

        {gerando ? (
          <Text style={s.aviso}>Isso pode levar até 1 minuto.</Text>
        ) : uso ? (
          <Text style={s.aviso}>
            {uso.remaining >= 999
              ? `Pacotes usados: ${uso.used}. Sua conta não tem limite.`
              : `Pacotes usados: ${uso.used} de ${uso.limit}${
                  uso.plan === "free" ? " (acesso gratuito)" : " neste período"
                }.`}{" "}
            Estudar e revisar não gastam nada.
          </Text>
        ) : (
          <Text style={s.aviso}>Estudar e revisar não gastam nada.</Text>
        )}

        {semPacotes && uso?.plan === "free" ? (
          <Pressable
            accessibilityRole="button"
            style={s.botaoSecundario}
            onPress={() => router.push("/plus" as any)}
          >
            <Text style={s.botaoSecundarioTexto}>Conhecer o Plus</Text>
          </Pressable>
        ) : null}

        {!pronta ? (
          <Text style={s.avisoErro}>
            Prepare a apostila primeiro, na tela da apostila.
          </Text>
        ) : null}

        {erro ? (
          <View style={s.erroBox}>
            <Text style={s.erroTitulo}>Não foi possível criar</Text>
            <Text style={s.erroTexto}>{erro}</Text>
          </View>
        ) : null}
      </View>
      <AvisoIA />
    </ScrollView>
  );
}

const s = StyleSheet.create({
  tela: { flex: 1, backgroundColor: "#F5F7FB" },
  container: { padding: 20, paddingTop: 56, paddingBottom: 120 },
  voltar: { fontSize: 15, fontWeight: "800", color: "#0754D6", marginBottom: 14 },
  titulo: { fontSize: 24, fontWeight: "900", color: "#101010" },
  apostila: { marginTop: 4, marginBottom: 6, fontSize: 14, color: "#64748B" },
  card: {
    backgroundColor: "#FFFFFF",
    borderRadius: 18,
    padding: 18,
    borderWidth: 1,
    borderColor: "#E8ECF2",
    marginTop: 14,
  },
  cardTitulo: { fontSize: 16, fontWeight: "900", color: "#101010" },
  texto: { marginTop: 8, fontSize: 13, lineHeight: 19, color: "#6B7280" },
  numeros: { flexDirection: "row", gap: 10, marginTop: 12, marginBottom: 14 },
  numeroBox: {
    flex: 1,
    backgroundColor: "#F3F6FC",
    borderRadius: 12,
    paddingVertical: 12,
    alignItems: "center",
  },
  numero: { fontSize: 22, fontWeight: "900", color: "#0754D6" },
  numeroRotulo: { marginTop: 2, fontSize: 11, color: "#64748B" },
  quantidades: { flexDirection: "row", gap: 8, marginTop: 14, marginBottom: 12 },
  chip: {
    flex: 1,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: "#D6DEEB",
    paddingVertical: 12,
    alignItems: "center",
    backgroundColor: "#FFFFFF",
  },
  chipAtivo: { backgroundColor: "#0754D6", borderColor: "#0754D6" },
  chipTexto: { fontSize: 14, fontWeight: "800", color: "#101010" },
  chipTextoAtivo: { color: "#FFFFFF" },
  chipBloqueado: { opacity: 0.5 },
  botaoSecundario: { marginTop: 12, borderRadius: 14, paddingVertical: 13, alignItems: "center", borderWidth: 1, borderColor: "#0754D6" },
  botaoSecundarioTexto: { fontSize: 14, fontWeight: "800", color: "#0754D6" },
  foco: {
    backgroundColor: "#FFFFFF",
    borderRadius: 14,
    borderWidth: 1,
    borderColor: "#D6DEEB",
    padding: 14,
    marginBottom: 14,
  },
  focoAtivo: { borderColor: "#0754D6", backgroundColor: "#EFF6FF" },
  focoTitulo: { fontSize: 15, fontWeight: "800", color: "#101010" },
  focoDescricao: { marginTop: 4, fontSize: 13, lineHeight: 19, color: "#64748B" },
  botao: { backgroundColor: "#0754D6", borderRadius: 14, paddingVertical: 14, alignItems: "center" },
  botaoOff: { opacity: 0.45 },
  botaoTexto: { fontSize: 14, fontWeight: "800", color: "#FFFFFF" },
  aviso: { marginTop: 10, fontSize: 12, color: "#94A3B8", textAlign: "center" },
  avisoErro: { marginTop: 8, fontSize: 13, color: "#B45309", textAlign: "center" },
  erroBox: { marginTop: 12, backgroundColor: "#FEF3C7", borderRadius: 12, padding: 14 },
  erroTitulo: { fontSize: 14, fontWeight: "800", color: "#92400E" },
  erroTexto: { marginTop: 4, fontSize: 13, lineHeight: 19, color: "#92400E" },
});
