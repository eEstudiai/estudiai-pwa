import Icone from "../components/Icone";
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Pressable,
  TextInput,
  ActivityIndicator,
} from "react-native";

import { useCallback, useState } from "react";
import { router, useFocusEffect } from "expo-router";
import { SafeAreaView } from "react-native-safe-area-context";

import { supabase } from "../services/supabase";
import { avisar } from "../services/avisos";
import { Cabecalho } from "../components/Cabecalho";
import { cores } from "../lib/tema";
import {
  DIAS_SEMANA,
  criarPlano,
  formatarDataBR,
  lerDataBR,
  listarAssuntosDaApostila,
  listarPlanos,
  montarPlano,
  paraTexto,
  type ApostilaParaPlano,
  type PlanoEstudo,
} from "../services/studyPlan";

type MaterialPronto = { id: string; title: string };

const OPCOES_HORAS = [0.5, 1, 1.5, 2, 3, 4];

/* Digita so numeros: 07122026 vira 07/12/2026. */
function mascararData(texto: string) {
  const n = texto.replace(/\D/g, "").slice(0, 8);
  if (n.length <= 2) return n;
  if (n.length <= 4) return `${n.slice(0, 2)}/${n.slice(2)}`;
  return `${n.slice(0, 2)}/${n.slice(2, 4)}/${n.slice(4)}`;
}

export default function PlanoEstudo() {
  const [carregando, setCarregando] = useState(true);
  const [recarregando, setRecarregando] = useState(true);
  const [erroCarga, setErroCarga] = useState(false);
  const [planos, setPlanos] = useState<PlanoEstudo[]>([]);
  const [materiais, setMateriais] = useState<MaterialPronto[]>([]);
  const [criando, setCriando] = useState(false);
  const [gerando, setGerando] = useState(false);
  const [andamento, setAndamento] = useState<string | null>(null);

  const [titulo, setTitulo] = useState("");
  const [dataProva, setDataProva] = useState("");
  const [horas, setHoras] = useState(2);
  const [dias, setDias] = useState<number[]>([1, 2, 3, 4, 5]);
  const [escolhidos, setEscolhidos] = useState<string[]>([]);

  const carregar = useCallback(async () => {
    setRecarregando(true);
    setErroCarga(false);
    try {
      const [lista, { data }] = await Promise.all([
        listarPlanos(),
        supabase
          .from("materials")
          .select("id, title")
          .eq("status", "ready")
          .order("created_at", { ascending: false }),
      ]);
      setPlanos(lista);
      setMateriais((data ?? []) as MaterialPronto[]);
    } catch (e: any) {
      setErroCarga(true);
      avisar("Plano de estudo", "Não foi possível carregar seus planos. Verifique sua conexão e tente novamente.");
    } finally {
      setCarregando(false);
      setRecarregando(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      void carregar();
    }, [carregar])
  );

  const alternarDia = (d: number) =>
    setDias((atual) =>
      atual.includes(d) ? atual.filter((x) => x !== d) : [...atual, d]
    );

  const alternarMaterial = (id: string) =>
    setEscolhidos((atual) =>
      atual.includes(id) ? atual.filter((x) => x !== id) : [...atual, id]
    );

  const gerar = async () => {
    const prova = lerDataBR(dataProva);
    const hoje = paraTexto(new Date());

    if (escolhidos.length === 0) {
      avisar("Plano de estudo", "Escolha pelo menos uma apostila.");
      return;
    }
    if (!prova) {
      avisar("Plano de estudo", "Digite a data da prova no formato DD/MM/AAAA.");
      return;
    }
    if (prova <= hoje) {
      avisar("Plano de estudo", "A data da prova precisa ser depois de hoje.");
      return;
    }
    if (dias.length === 0) {
      avisar("Plano de estudo", "Escolha pelo menos um dia da semana.");
      return;
    }

    setGerando(true);
    try {
      const apostilas: ApostilaParaPlano[] = [];
      for (let i = 0; i < escolhidos.length; i++) {
        const id = escolhidos[i];
        const material = materiais.find((m) => m.id === id);
        if (!material) continue;
        setAndamento(
          escolhidos.length > 1
            ? `Analisando apostila ${i + 1} de ${escolhidos.length}...`
            : "Analisando a apostila..."
        );
        const topics = await listarAssuntosDaApostila(id);
        apostilas.push({ id, title: material.title, topics });
      }

      const entrada = {
        apostilas,
        inicio: hoje,
        prova,
        horasPorDia: horas,
        diasSemana: [...dias].sort(),
      };

      const resultado = montarPlano(entrada);

      const nome =
        titulo.trim() ||
        (apostilas.length === 1
          ? `Plano: ${apostilas[0].title}`.slice(0, 80)
          : `Plano para a prova de ${formatarDataBR(prova)}`);

      const planoId = await criarPlano({
        titulo: nome,
        entrada,
        itens: resultado.itens,
      });

      if (resultado.apertado || resultado.minutosRevisao < 10) {
        const detalhes: string[] = [];
        if (resultado.apertado) {
          detalhes.push(`cada assunto ficou com só ${resultado.minutosPorAssunto} min de estudo`);
        }
        if (resultado.minutosRevisao < 10) {
          detalhes.push(`a revisão ficou com só ${resultado.minutosRevisao} min por assunto`);
        }
        avisar(
          "Prazo curto",
          `Plano criado, mas ${detalhes.join(" e ")}. Considere mais horas por dia, mais dias da semana ou uma data de prova mais distante.`
        );
      }

      setCriando(false);
      setTitulo("");
      setDataProva("");
      setEscolhidos([]);
      router.push(`/plano/${planoId}` as any);
    } catch (e: any) {
      avisar("Plano de estudo", e?.message || "Não foi possível gerar o plano.");
    } finally {
      setGerando(false);
      setAndamento(null);
    }
  };

  const hojeISO = new Date().toISOString().slice(0, 10);
  const ehVencido = (p: PlanoEstudo) => p.exam_date < hojeISO;
  const ativos = planos.filter((p) => p.status === "active" && !ehVencido(p));
  const vencidos = planos.filter((p) => p.status === "active" && ehVencido(p));
  const arquivados = planos.filter((p) => p.status === "archived");

  return (
    <SafeAreaView style={s.tela}>
      <ScrollView contentContainerStyle={s.conteudo}>
        <Text style={s.kicker}>ESTUDAIA · PLANO</Text>
        <Cabecalho nivel="tela">Plano de estudo</Cabecalho>
        <Text style={s.subtitulo}>
          Escolha suas apostilas e a data da prova. O EstudaIA distribui os assuntos pelos dias e reserva a reta final para revisão.
        </Text>

        {carregando ? (
          <ActivityIndicator style={{ marginTop: 24 }} />
        ) : (
          <>
            {!criando ? (
              <Pressable
                style={s.botaoPrincipal}
                onPress={() => setCriando(true)}
                accessibilityRole="button"
              >
                <Text style={s.botaoPrincipalTexto}>＋ Criar novo plano</Text>
              </Pressable>
            ) : (
              <View style={s.cartao}>
                <Text style={s.rotulo}>Nome do plano (opcional)</Text>
                <TextInput
                  style={s.campo}
                  value={titulo}
                  onChangeText={setTitulo}
                  placeholder="Ex.: Prova de Seguros"
                  maxLength={80}
                />

                <Text style={s.rotulo}>Data da prova</Text>
                <TextInput
                  style={s.campo}
                  value={dataProva}
                  onChangeText={(t) => setDataProva(mascararData(t))}
                  placeholder="DD/MM/AAAA"
                  keyboardType="numbers-and-punctuation"
                  maxLength={10}
                />

                <Text style={s.rotulo}>Horas de estudo por dia</Text>
                <View style={s.linha}>
                  {OPCOES_HORAS.map((h) => (
                    <Pressable
                      key={h}
                      style={[s.chip, horas === h && s.chipAtivo]}
                      onPress={() => setHoras(h)}
                    >
                      <Text style={[s.chipTexto, horas === h && s.chipTextoAtivo]}>
                        {String(h).replace(".", ",")} h
                      </Text>
                    </Pressable>
                  ))}
                </View>

                <Text style={s.rotulo}>Dias da semana</Text>
                <View style={s.linha}>
                  {DIAS_SEMANA.map((nome, d) => (
                    <Pressable
                      key={nome}
                      style={[s.chip, dias.includes(d) && s.chipAtivo]}
                      onPress={() => alternarDia(d)}
                    >
                      <Text
                        style={[s.chipTexto, dias.includes(d) && s.chipTextoAtivo]}
                      >
                        {nome}
                      </Text>
                    </Pressable>
                  ))}
                </View>

                <Text style={s.rotulo}>Apostilas do plano</Text>
                {materiais.length === 0 ? (
                  <Text style={s.vazio}>
                    Nenhuma apostila pronta ainda. Envie um PDF na Biblioteca primeiro.
                  </Text>
                ) : (
                  materiais.map((m) => {
                    const marcado = escolhidos.includes(m.id);
                    return (
                      <Pressable
                        key={m.id}
                        style={[s.apostila, marcado && s.apostilaAtiva]}
                        onPress={() => alternarMaterial(m.id)}
                      >
                        <Icone nome={marcado ? "quadradoCheck" : "quadrado"} tamanho={22} />
                        <Text style={s.apostilaTexto}>
                          {m.title}
                        </Text>
                      </Pressable>
                    );
                  })
                )}

                <Pressable
                  style={[s.botaoPrincipal, gerando && { opacity: 0.6 }]}
                  onPress={gerar}
                  disabled={gerando}
                  accessibilityRole="button"
                >
                  <Text style={s.botaoPrincipalTexto}>
                    {gerando ? andamento ?? "Montando seu plano..." : "Gerar plano"}
                  </Text>
                </Pressable>
                {gerando ? (
                  <Text style={s.dica}>
                    Na primeira vez, listar os assuntos de cada apostila pode levar alguns segundos.
                  </Text>
                ) : (
                  <Pressable onPress={() => setCriando(false)}>
                    <Text style={s.cancelar}>Cancelar</Text>
                  </Pressable>
                )}
              </View>
            )}

            {ativos.length > 0 ? <Text style={s.grupo}>PLANOS ATIVOS</Text> : null}
            {ativos.map((p) => (
              <CartaoPlano key={p.id} plano={p} />
            ))}

            {vencidos.length > 0 ? <Text style={s.grupo}>PROVA JÁ PASSOU</Text> : null}
            {vencidos.map((p) => (
              <CartaoPlano key={p.id} plano={p} vencido />
            ))}

            {arquivados.length > 0 ? <Text style={s.grupo}>ARQUIVADOS</Text> : null}
            {arquivados.map((p) => (
              <CartaoPlano key={p.id} plano={p} />
            ))}

            {erroCarga && !recarregando ? (
              <View accessibilityRole="alert">
                <Text style={s.vazio}>Não foi possível carregar seus planos agora.</Text>
                <Pressable onPress={() => void carregar()} accessibilityRole="button" style={s.tentar}>
                  <Text style={s.tentarTexto}>Tentar novamente</Text>
                </Pressable>
              </View>
            ) : null}

            {planos.length === 0 && !criando && !recarregando && !erroCarga ? (
              <Text style={s.vazio}>Você ainda não criou nenhum plano.</Text>
            ) : null}
          </>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

function CartaoPlano({ plano, vencido }: { plano: PlanoEstudo; vencido?: boolean }) {
  return (
    <Pressable
      style={s.cartaoPlano}
      onPress={() => router.push(`/plano/${plano.id}` as any)}
      accessibilityRole="button"
    >
      <Text style={s.cartaoPlanoTitulo}>
        {plano.title}
      </Text>
      <Text style={s.cartaoPlanoInfo}>
        Prova em {formatarDataBR(plano.exam_date)} · {String(plano.hours_per_day).replace(".", ",")} h/dia
      </Text>
      {vencido ? (
        <Text style={s.cartaoPlanoVencido}>A data da prova já passou. Crie um novo plano para continuar estudando.</Text>
      ) : null}
      <Text style={s.cartaoPlanoLink}>Abrir plano →</Text>
    </Pressable>
  );
}

const s = StyleSheet.create({
  tela: { flex: 1, backgroundColor: "#F2F6FF" },
  conteudo: { padding: 20, paddingBottom: 60 },
  kicker: { color: "#6B8FCB", fontSize: 12, fontWeight: "800", letterSpacing: 2 },
  titulo: { color: "#16213E", fontSize: 30, fontWeight: "800", marginTop: 4 },
  subtitulo: { color: "#64748B", fontSize: 14, lineHeight: 20, marginTop: 6, marginBottom: 18 },

  botaoPrincipal: {
    backgroundColor: "#0754D6",
    borderRadius: 16,
    paddingVertical: 15,
    alignItems: "center",
    marginTop: 12,
  },
  botaoPrincipalTexto: { color: "#FFFFFF", fontSize: 16, fontWeight: "800" },
  cancelar: { color: "#64748B", textAlign: "center", marginTop: 12, fontSize: 14 },
  dica: { color: "#64748B", fontSize: 12, textAlign: "center", marginTop: 10 },

  cartao: {
    backgroundColor: "#FFFFFF",
    borderRadius: 18,
    padding: 16,
    borderWidth: 1,
    borderColor: "#E2E8F0",
  },
  rotulo: { color: "#334155", fontSize: 13, fontWeight: "800", marginTop: 14, marginBottom: 6 },
  campo: {
    borderWidth: 1,
    borderColor: "#CBD5E1",
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 16,
    color: "#16213E",
    backgroundColor: "#F8FAFC",
  },
  linha: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  chip: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 999,
    backgroundColor: "#F1F5F9",
    borderWidth: 1,
    borderColor: "#E2E8F0",
  },
  chipAtivo: { backgroundColor: "#0754D6", borderColor: "#0754D6" },
  chipTexto: { color: "#334155", fontWeight: "700", fontSize: 14 },
  chipTextoAtivo: { color: "#FFFFFF" },

  apostila: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    padding: 12,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: "#E2E8F0",
    backgroundColor: "#F8FAFC",
    marginBottom: 8,
  },
  apostilaAtiva: { borderColor: "#0754D6", backgroundColor: "#EAF1FB" },
  caixa: { fontSize: 20, color: "#0754D6" },
  apostilaTexto: { flex: 1, color: "#16213E", fontSize: 14, fontWeight: "600" },

  grupo: { color: "#64748B", fontSize: 13, fontWeight: "800", marginTop: 22, marginBottom: 8 },
  vazio: { color: "#64748B", fontSize: 14, marginTop: 10 },

  cartaoPlano: {
    backgroundColor: "#FFFFFF",
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    borderColor: "#E2E8F0",
    marginBottom: 10,
  },
  cartaoPlanoTitulo: { color: "#16213E", fontSize: 17, fontWeight: "800" },
  cartaoPlanoInfo: { color: "#64748B", fontSize: 13, marginTop: 4 },
  cartaoPlanoVencido: { color: cores.aviso, fontSize: 13, fontWeight: "700", marginTop: 6, lineHeight: 18 },
  tentar: { minHeight: 44, justifyContent: "center", alignSelf: "flex-start", marginTop: 6 },
  tentarTexto: { color: cores.botao, fontWeight: "800", fontSize: 15 },
  cartaoPlanoLink: { color: "#0754D6", fontWeight: "800", marginTop: 10 },
});
