import FestaAnimada from "../../components/FestaAnimada";
import Icone from "../../components/Icone";
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Pressable,
  ActivityIndicator,
} from "react-native";

import { useCallback, useMemo, useState } from "react";
import { router, useFocusEffect, useLocalSearchParams } from "expo-router";
import { SafeAreaView } from "react-native-safe-area-context";

import { avisar, confirmar } from "../../services/avisos";
import { voltar } from "../../services/navegacao";
import {
  DIAS_SEMANA,
  arquivarPlano,
  carregarPlano,
  deTexto,
  excluirPlano,
  formatarDataBR,
  marcarItem,
  paraTexto,
  type ItemPlano,
  type PlanoEstudo,
} from "../../services/studyPlan";

export default function DetalhePlano() {
  const { id } = useLocalSearchParams<{ id: string }>();

  const [carregando, setCarregando] = useState(true);
  const [plano, setPlano] = useState<PlanoEstudo | null>(null);
  const [itens, setItens] = useState<ItemPlano[]>([]);

  const carregar = useCallback(async () => {
    if (!id) return;
    try {
      const r = await carregarPlano(String(id));
      setPlano(r.plano);
      setItens(r.itens);
    } catch (e: any) {
      avisar("Plano de estudo", e?.message || "Não foi possível carregar.");
    } finally {
      setCarregando(false);
    }
  }, [id]);

  useFocusEffect(
    useCallback(() => {
      void carregar();
    }, [carregar])
  );

  const hoje = paraTexto(new Date());

  const dias = useMemo(() => {
    const mapa = new Map<string, ItemPlano[]>();
    for (const item of itens) {
      const lista = mapa.get(item.day_date) ?? [];
      lista.push(item);
      mapa.set(item.day_date, lista);
    }
    return [...mapa.entries()];
  }, [itens]);

  const feitos = itens.filter((i) => i.done).length;
  const percentual = itens.length ? Math.round((feitos / itens.length) * 100) : 0;

  const alternar = async (item: ItemPlano) => {
    const novo = !item.done;
    setItens((atual) =>
      atual.map((i) => (i.id === item.id ? { ...i, done: novo } : i))
    );
    try {
      await marcarItem(item.id, novo);
    } catch (e: any) {
      setItens((atual) =>
        atual.map((i) => (i.id === item.id ? { ...i, done: item.done } : i))
      );
      avisar("Plano de estudo", e?.message || "Não foi possível atualizar.");
    }
  };

  // Abre a ferramenta ja filtrada no assunto da tarefa.
  const abrir = (rota: string, item: ItemPlano) => {
    if (!item.material_id) {
      avisar("Apostila removida", "Esta apostila não está mais na sua biblioteca.");
      return;
    }
    router.push({
      pathname: `/biblioteca/${rota}/${item.material_id}`,
      params: { assunto: item.topic, paginas: item.pages },
    } as any);
  };

  const arquivar = async () => {
    if (!plano) return;
    const ok = await confirmar(
      "Arquivar plano?",
      "Ele sai dos planos ativos e você pode criar outro.",
      { textoConfirmar: "Arquivar" }
    );
    if (!ok) return;
    try {
      await arquivarPlano(plano.id);
      voltar("/plano");
    } catch (e: any) {
      avisar("Plano de estudo", e?.message);
    }
  };

  const excluir = async () => {
    if (!plano) return;
    const ok = await confirmar(
      "Excluir plano?",
      "Todo o progresso deste plano será apagado. Esta ação não pode ser desfeita.",
      { textoConfirmar: "Excluir", destrutivo: true }
    );
    if (!ok) return;
    try {
      await excluirPlano(plano.id);
      voltar("/plano");
    } catch (e: any) {
      avisar("Plano de estudo", e?.message);
    }
  };

  const rotuloDia = (data: string) => {
    const d = deTexto(data);
    const base = `${DIAS_SEMANA[d.getDay()]} ${formatarDataBR(data).slice(0, 5)}`;
    return data === hoje ? `Hoje · ${base}` : base;
  };

  return (
    <SafeAreaView style={s.tela}>
      <ScrollView contentContainerStyle={s.conteudo}>
        <Pressable onPress={() => voltar("/plano")} accessibilityRole="button">
          <Text style={s.voltar}>‹ Planos</Text>
        </Pressable>

        {carregando ? (
          <ActivityIndicator style={{ marginTop: 24 }} />
        ) : !plano ? (
          <Text style={s.vazio}>Plano não encontrado.</Text>
        ) : (
          <>
            <Text style={s.titulo}>{plano.title}</Text>
            <Text style={s.info}>
              Prova em {formatarDataBR(plano.exam_date)} ·{" "}
              {String(plano.hours_per_day).replace(".", ",")} h por dia
              {plano.status === "archived" ? " · arquivado" : ""}
            </Text>

            <View style={s.progresso}>
              <View style={s.barra}>
                <View style={[s.barraCheia, { width: `${percentual}%` }]} />
              </View>
              <Text style={s.progressoTexto}>
                {feitos} de {itens.length} tarefas · {percentual}%
              </Text>
            </View>
            {itens.length > 0 && feitos === itens.length ? (
              <View style={s.metaConcluida}>
                <FestaAnimada tamanho={40} />
                <Text style={s.metaTitulo}>Plano concluído!</Text>
                <Text style={s.metaTexto}>
                  Você fechou {itens.length} {itens.length === 1 ? "tarefa" : "tarefas"} de estudo. Bom trabalho!
                </Text>
              </View>
            ) : null}

            {dias.map(([data, lista]) => (
              <View key={data} style={s.dia}>
                <Text style={[s.diaTitulo, data === hoje && s.diaHoje]}>
                  {rotuloDia(data)}
                  {lista[0]?.kind === "review" ? "  ·  REVISÃO" : ""}
                </Text>

                {lista.map((item) => (
                  <View key={item.id} style={[s.item, item.done && s.itemFeito]}>
                    <Pressable
                      style={s.itemTopo}
                      onPress={() => alternar(item)}
                      accessibilityRole="checkbox"
                      accessibilityState={{ checked: item.done }}
                    >
                      <Icone nome={item.done ? "quadradoCheck" : "quadrado"} tamanho={22} />
                      <View style={{ flex: 1 }}>
                        <Text style={[s.itemTopico, item.done && s.riscado]}>
                          {item.topic}
                        </Text>
                        <Text style={s.itemMeta}>
                          {item.material_title}
                          {item.pages ? ` · págs. ${item.pages}` : ""} · {item.minutes} min
                        </Text>
                      </View>
                    </Pressable>

                    <View style={s.atalhos}>
                      <Pressable style={s.atalho} onPress={() => abrir("resumo", item)}>
                        <Text style={s.atalhoTexto}>Resumo</Text>
                      </Pressable>
                      <Pressable style={s.atalho} onPress={() => abrir("flashcards", item)}>
                        <Text style={s.atalhoTexto}>Flashcards</Text>
                      </Pressable>
                      <Pressable style={s.atalho} onPress={() => abrir("simulado", item)}>
                        <Text style={s.atalhoTexto}>Simulado</Text>
                      </Pressable>
                    </View>
                  </View>
                ))}
              </View>
            ))}

            <View style={s.rodape}>
              {plano.status === "active" ? (
                <Pressable style={s.botaoSecundario} onPress={arquivar}>
                  <Text style={s.botaoSecundarioTexto}>Arquivar plano</Text>
                </Pressable>
              ) : null}
              <Pressable style={s.botaoExcluir} onPress={excluir}>
                <Text style={s.botaoExcluirTexto}>Excluir plano</Text>
              </Pressable>
            </View>
          </>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const s = StyleSheet.create({
  tela: { flex: 1, backgroundColor: "#F2F6FF" },
  conteudo: { padding: 20, paddingBottom: 60 },
  voltar: { color: "#0754D6", fontSize: 16, fontWeight: "700", marginBottom: 12 },
  titulo: { color: "#101010", fontSize: 28, lineHeight: 34, fontWeight: "800" },
  info: { color: "#64748B", fontSize: 13, marginTop: 4 },
  vazio: { color: "#64748B", fontSize: 14, marginTop: 20 },

  metaConcluida: { marginTop: 14, alignItems: "center", backgroundColor: "#FFF1E8", borderWidth: 1, borderColor: "#FFC9A8", borderRadius: 18, padding: 18 },
  metaTitulo: { marginTop: 8, fontSize: 20, fontWeight: "900", color: "#101010" },
  metaTexto: { marginTop: 4, fontSize: 14, color: "#101010", textAlign: "center" },
  progresso: { marginTop: 16, marginBottom: 6 },
  barra: { height: 10, borderRadius: 999, backgroundColor: "#DCE6F5", overflow: "hidden" },
  barraCheia: { height: 10, backgroundColor: "#0754D6" },
  progressoTexto: { color: "#334155", fontSize: 13, fontWeight: "700", marginTop: 6 },

  dia: { marginTop: 18 },
  diaTitulo: { color: "#64748B", fontSize: 13, fontWeight: "800", marginBottom: 8 },
  diaHoje: { color: "#0754D6" },

  item: {
    backgroundColor: "#FFFFFF",
    borderRadius: 14,
    borderWidth: 1,
    borderColor: "#E2E8F0",
    padding: 12,
    marginBottom: 8,
  },
  itemFeito: { backgroundColor: "#F0FDF4", borderColor: "#BBF7D0" },
  itemTopo: { flexDirection: "row", alignItems: "flex-start", gap: 10 },
  caixa: { fontSize: 22, color: "#0754D6", lineHeight: 26 },
  itemTopico: { color: "#16213E", fontSize: 15, fontWeight: "700", lineHeight: 20 },
  riscado: { textDecorationLine: "line-through", color: "#64748B" },
  itemMeta: { color: "#64748B", fontSize: 12, marginTop: 2 },

  atalhos: { flexDirection: "row", gap: 8, marginTop: 10, marginLeft: 32 },
  atalho: {
    minHeight: 44,
    justifyContent: "center",
    paddingHorizontal: 14,
    paddingVertical: 6,
    borderRadius: 999,
    backgroundColor: "#EAF1FB",
  },
  atalhoTexto: { color: "#0754D6", fontSize: 12, fontWeight: "800" },

  rodape: { marginTop: 28, gap: 10 },
  botaoSecundario: {
    borderRadius: 14,
    paddingVertical: 13,
    alignItems: "center",
    backgroundColor: "#FFFFFF",
    borderWidth: 1,
    borderColor: "#CBD5E1",
  },
  botaoSecundarioTexto: { color: "#334155", fontWeight: "800" },
  botaoExcluir: {
    borderRadius: 14,
    paddingVertical: 13,
    alignItems: "center",
    backgroundColor: "#FEF2F2",
    borderWidth: 1,
    borderColor: "#FECACA",
  },
  botaoExcluirTexto: { color: "#B91C1C", fontWeight: "800" },
});
