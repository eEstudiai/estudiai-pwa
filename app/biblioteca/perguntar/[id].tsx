import AvisoIA from "../../../components/AvisoIA";
import React, { useCallback, useRef, useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Pressable,
  ActivityIndicator,
  TextInput,
} from "react-native";
import { useFocusEffect, useLocalSearchParams } from "expo-router";

import { supabase } from "../../../services/supabase";
import { avisar } from "../../../services/avisos";
import { voltar } from "../../../services/navegacao";
import { abrirApostilaNaPagina } from "../../../services/pdf";
import { Cabecalho } from "../../../components/Cabecalho";

type Troca = {
  chave: string;
  pergunta: string;
  resposta: string | null;
  pagina: number | null;
  confirmado: boolean;
  reaproveitada: boolean;
  erro: string | null;
};

function limparTexto(texto: string) {
  return texto
    .replace(/\*\*([^*]+)\*\*/g, "$1")
    .replace(/__([^_]+)__/g, "$1")
    .replace(/^\s*[-*]\s+/gm, "• ")
    .replace(/(?:^|\n)\s*P[áa]gina de refer[êe]ncia\s*:\s*\d+[^\n]*/gi, "")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

export default function PerguntarApostilaScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();

  const [titulo, setTitulo] = useState("");
  const [pronta, setPronta] = useState(true);
  const [texto, setTexto] = useState("");
  const [enviando, setEnviando] = useState(false);
  const [trocas, setTrocas] = useState<Troca[]>([]);
  const [abrindoPdf, setAbrindoPdf] = useState<string | null>(null);
  const contador = useRef(0);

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
      })();

      return () => {
        ativo = false;
      };
    }, [id])
  );

  const perguntar = async (
    perguntaTexto: string,
    chaveExistente?: string,
    forcarNova?: boolean
  ) => {
    const pergunta = perguntaTexto.trim();

    if (pergunta.length < 8 || enviando) {
      return;
    }

    const chave = chaveExistente ?? `p${++contador.current}`;

    setEnviando(true);

    if (!chaveExistente) {
      setTrocas((atual) => [
        {
          chave,
          pergunta,
          resposta: null,
          pagina: null,
          confirmado: false,
          reaproveitada: false,
          erro: null,
        },
        ...atual,
      ]);
      setTexto("");
    } else {
      setTrocas((atual) =>
        atual.map((t) =>
          t.chave === chave
            ? {
                ...t,
                erro: null,
                resposta: forcarNova ? null : t.resposta,
                reaproveitada: forcarNova ? false : t.reaproveitada,
              }
            : t
        )
      );
    }

    const atualizar = (parcial: Partial<Troca>) =>
      setTrocas((atual) =>
        atual.map((t) => (t.chave === chave ? { ...t, ...parcial } : t))
      );

    try {
      const { data, error } = await supabase.functions.invoke(
        "answer-question",
        {
          body: {
            questionText: pergunta,
            typedQuestion: pergunta,
            materialId: id,
            forceNew: forcarNova === true ? true : undefined,
            developmentMode: false,
          },
        }
      );

      if (error) {
        let mensagem = "Não foi possível responder agora. Tente novamente.";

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

        atualizar({ erro: mensagem });
        return;
      }

      if (!data?.ok) {
        atualizar({
          erro: data?.error || "Não foi possível responder agora.",
        });
        return;
      }

      atualizar({
        resposta: limparTexto(
          String(data.answer || "Não foi possível obter uma resposta.")
        ),
        pagina: data.sourcePage ?? null,
        confirmado: data.confirmedByMaterial === true,
        reaproveitada: data.reused === true,
        erro: null,
      });
    } catch (e) {
      console.log("ERRO AO PERGUNTAR SOBRE A APOSTILA:", e);
      atualizar({
        erro: "Sem conexão com o servidor. Verifique sua internet e tente de novo.",
      });
    } finally {
      setEnviando(false);
    }
  };

  const abrirPdf = async (chave: string, pagina: number | null) => {
    setAbrindoPdf(chave);
    await abrirApostilaNaPagina(String(id), pagina);
    setAbrindoPdf(null);
  };

  return (
    <ScrollView
      style={s.tela}
      contentContainerStyle={s.container}
      keyboardShouldPersistTaps="handled"
    >
      <Pressable hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }} accessibilityLabel="Voltar"
        accessibilityRole="button"
        onPress={() => voltar(`/biblioteca/${id}`)}
      >
        <Text style={s.voltar}>← Voltar</Text>
      </Pressable>

      <Cabecalho nivel="tela">Perguntar sobre a apostila</Cabecalho>

      {titulo ? (
        <Text style={s.apostila} numberOfLines={2}>
          {titulo}
        </Text>
      ) : null}

      <View style={s.card}>
        <Text style={s.dica}>
          Tire uma dúvida ou escreva uma questão. A resposta vem somente desta
          apostila, com a página de referência.
        </Text>

        <TextInput
          value={texto}
          onChangeText={(v) => setTexto(v.slice(0, 2000))}
          placeholder="Ex.: Qual a diferença entre subscritor e titular?"
          placeholderTextColor="#9CA3AF"
          multiline
          editable={pronta}
          style={s.campo}
        />

        <Text style={s.contador}>{texto.length}/2000</Text>

        <Pressable
          accessibilityRole="button"
          disabled={texto.trim().length < 8 || enviando || !pronta}
          style={[
            s.botao,
            (texto.trim().length < 8 || enviando || !pronta) && s.botaoOff,
          ]}
          onPress={() => perguntar(texto)}
        >
          <Text style={s.botaoTexto}>
            {enviando ? "Buscando na apostila..." : "Perguntar"}
          </Text>
        </Pressable>

        <Text style={s.aviso}>Cada pergunta conta como 1 questão do seu plano.</Text>

        {!pronta ? (
          <Text style={s.avisoErro}>
            Prepare a apostila primeiro, na tela da apostila.
          </Text>
        ) : null}
      </View>

      {trocas.map((t) => (
        <View key={t.chave} style={s.card}>
          <Text style={s.rotulo}>SUA PERGUNTA</Text>
          <Text style={s.pergunta}>{t.pergunta}</Text>

          {t.erro ? (
            <View style={s.erroBox}>
              <Text style={s.erroTitulo}>Não foi possível responder</Text>
              <Text style={s.erroTexto}>{t.erro}</Text>

              <Pressable
                accessibilityRole="button"
                style={s.botaoPequeno}
                disabled={enviando}
                onPress={() => perguntar(t.pergunta, t.chave)}
              >
                <Text style={s.botaoTexto}>Tentar novamente</Text>
              </Pressable>
            </View>
          ) : t.resposta === null ? (
            <View style={s.carregando}>
              <ActivityIndicator />
              <Text style={s.carregandoTexto}>Buscando na apostila...</Text>
            </View>
          ) : (
            <>
              {!t.confirmado ? (
                <View style={s.naoConfirmado}>
                  <Text style={s.naoConfirmadoTexto}>
                    Não encontrei isso com segurança na apostila. Não
                    considere a resposta como confirmada.
                  </Text>
                </View>
              ) : null}

              {t.reaproveitada ? (
                <View style={s.reaproveitada}>
                  <Text style={s.reaproveitadaTitulo}>
                    Você já fez esta pergunta
                  </Text>
                  <Text style={s.reaproveitadaTexto}>
                    Mostrei a resposta salva. Não gastou nenhuma questão do
                    seu plano.
                  </Text>
                  <Pressable
                    accessibilityRole="button"
                    style={s.botaoPequeno}
                    disabled={enviando}
                    onPress={() => perguntar(t.pergunta, t.chave, true)}
                  >
                    <Text style={s.botaoTexto}>
                      Responder de novo (gasta 1 questão)
                    </Text>
                  </Pressable>
                </View>
              ) : null}

              <Text style={[s.rotulo, { marginTop: 14 }]}>RESPOSTA</Text>
              <Text style={s.resposta}>{t.resposta}</Text>

              {t.pagina ? (
                <>
                  <Text style={s.pagina}>Página {t.pagina}</Text>

                  <Pressable
                    accessibilityRole="button"
                    style={s.botaoPequeno}
                    disabled={abrindoPdf === t.chave}
                    onPress={() => abrirPdf(t.chave, t.pagina)}
                  >
                    <Text style={s.botaoTexto}>
                      {abrindoPdf === t.chave
                        ? "Abrindo PDF..."
                        : `Abrir PDF na página ${t.pagina}`}
                    </Text>
                  </Pressable>
                </>
              ) : null}
            </>
          )}
        </View>
      ))}
      <AvisoIA />
    </ScrollView>
  );
}

const s = StyleSheet.create({
  tela: { flex: 1, backgroundColor: "#F5F7FB" },
  container: { padding: 20, paddingTop: 56, paddingBottom: 120 },
  voltar: { fontSize: 15, fontWeight: "800", color: "#0754D6", marginBottom: 14 },
  titulo: { fontSize: 24, fontWeight: "900", color: "#101010" },
  apostila: { marginTop: 4, marginBottom: 14, fontSize: 14, color: "#64748B" },
  card: {
    backgroundColor: "#FFFFFF",
    borderRadius: 18,
    padding: 18,
    borderWidth: 1,
    borderColor: "#E8ECF2",
    marginTop: 14,
  },
  dica: { fontSize: 13, lineHeight: 19, color: "#6B7280", marginBottom: 10 },
  campo: {
    minHeight: 110,
    borderWidth: 1,
    borderColor: "#D1D5DB",
    borderRadius: 12,
    padding: 12,
    fontSize: 15,
    color: "#111827",
    textAlignVertical: "top",
    backgroundColor: "#F9FAFB",
  },
  contador: { alignSelf: "flex-end", fontSize: 11, color: "#9CA3AF", marginTop: 4, marginBottom: 10 },
  botao: { backgroundColor: "#0754D6", borderRadius: 14, paddingVertical: 14, alignItems: "center" },
  botaoOff: { opacity: 0.45 },
  botaoPequeno: { marginTop: 12, backgroundColor: "#0754D6", borderRadius: 12, paddingVertical: 11, alignItems: "center" },
  botaoTexto: { fontSize: 14, fontWeight: "800", color: "#FFFFFF" },
  aviso: { marginTop: 10, fontSize: 12, color: "#94A3B8", textAlign: "center" },
  avisoErro: { marginTop: 8, fontSize: 13, color: "#B45309", textAlign: "center" },
  rotulo: { fontSize: 11, fontWeight: "800", color: "#6B7280", letterSpacing: 0.5 },
  pergunta: { marginTop: 6, fontSize: 15, lineHeight: 22, color: "#111827" },
  resposta: { marginTop: 6, fontSize: 16, lineHeight: 24, fontWeight: "600", color: "#111827" },
  pagina: { marginTop: 14, fontSize: 14, fontWeight: "800", color: "#101010" },
  carregando: { marginTop: 16, alignItems: "center", gap: 8 },
  carregandoTexto: { fontSize: 13, color: "#64748B" },
  naoConfirmado: { marginTop: 12, backgroundColor: "#FEF3C7", borderRadius: 12, padding: 12 },
  naoConfirmadoTexto: { fontSize: 13, lineHeight: 19, color: "#92400E" },
  reaproveitada: { marginTop: 12, backgroundColor: "#DCFCE7", borderRadius: 12, padding: 12 },
  reaproveitadaTitulo: { fontSize: 14, fontWeight: "800", color: "#166534" },
  reaproveitadaTexto: { marginTop: 4, fontSize: 13, lineHeight: 19, color: "#166534" },
  erroBox: { marginTop: 12, backgroundColor: "#FEF3C7", borderRadius: 12, padding: 14 },
  erroTitulo: { fontSize: 14, fontWeight: "800", color: "#92400E" },
  erroTexto: { marginTop: 4, fontSize: 13, lineHeight: 19, color: "#92400E" },
});
