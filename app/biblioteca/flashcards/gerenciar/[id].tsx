import React, { useCallback, useState } from "react";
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

import { supabase } from "../../../../services/supabase";
import { avisar } from "../../../../services/avisos";
import { voltar } from "../../../../services/navegacao";
import { nomeAmigavelApostila } from "../../../../services/pdf";
import {
  CartaoGerenciado,
  PacoteGerenciado,
  carregarParaGerenciar,
  editarCartao,
  excluirCartao,
  excluirPacote,
} from "../../../../services/flashcards";
import { Cabecalho } from "../../../../components/Cabecalho";

function dataCurta(iso: string) {
  try {
    return new Date(iso).toLocaleDateString("pt-BR");
  } catch {
    return "";
  }
}

export default function GerenciarFlashcardsScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();

  const [titulo, setTitulo] = useState("");
  const [carregando, setCarregando] = useState(true);
  const [pacotes, setPacotes] = useState<PacoteGerenciado[]>([]);
  const [cartoes, setCartoes] = useState<CartaoGerenciado[]>([]);
  const [confirmando, setConfirmando] = useState<string | null>(null);
  const [editando, setEditando] = useState<string | null>(null);
  const [frente, setFrente] = useState("");
  const [verso, setVerso] = useState("");
  const [ocupado, setOcupado] = useState(false);

  const carregar = useCallback(async () => {
    const [{ data: material }, dados] = await Promise.all([
      supabase.from("materials").select("title").eq("id", id).maybeSingle(),
      carregarParaGerenciar(String(id)),
    ]);

    setTitulo(material?.title ?? "");
    setPacotes(dados.pacotes);
    setCartoes(dados.cartoes);
    setCarregando(false);
  }, [id]);

  useFocusEffect(
    useCallback(() => {
      carregar();
    }, [carregar])
  );

  const apagarCartao = async (cartao: CartaoGerenciado) => {
    setOcupado(true);
    const ok = await excluirCartao(cartao);
    setOcupado(false);
    setConfirmando(null);

    if (!ok) {
      avisar("Não foi possível excluir", "Tente novamente.");
      return;
    }

    await carregar();
  };

  const apagarPacote = async (pacote: PacoteGerenciado) => {
    setOcupado(true);
    const ok = await excluirPacote(pacote.id);
    setOcupado(false);
    setConfirmando(null);

    if (!ok) {
      avisar("Não foi possível excluir", "Tente novamente.");
      return;
    }

    await carregar();
  };

  const comecarEdicao = (cartao: CartaoGerenciado) => {
    setEditando(cartao.id);
    setFrente(cartao.front);
    setVerso(cartao.back);
    setConfirmando(null);
  };

  const salvarEdicao = async () => {
    if (!editando || ocupado) {
      return;
    }

    setOcupado(true);
    const resultado = await editarCartao(editando, frente, verso);
    setOcupado(false);

    if (!resultado.ok) {
      avisar("Não foi possível salvar", resultado.mensagem);
      return;
    }

    setEditando(null);
    await carregar();
  };

  return (
    <ScrollView style={s.tela} contentContainerStyle={s.container}>
      <Pressable hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }} accessibilityLabel="Voltar"
        accessibilityRole="button"
        onPress={() => voltar(`/biblioteca/flashcards/${id}`)}
      >
        <Text style={s.voltar}>← Voltar</Text>
      </Pressable>

      <Cabecalho nivel="tela">Gerenciar cartões</Cabecalho>

      {titulo ? (
        <Text style={s.apostila} numberOfLines={2}>
          {nomeAmigavelApostila(titulo)}
        </Text>
      ) : null}

      {carregando ? (
        <ActivityIndicator style={{ marginTop: 30 }} color="#0754D6" />
      ) : pacotes.length === 0 ? (
        <View style={s.card}>
          <Text style={s.vazio}>
            Você ainda não tem cartões desta apostila.
          </Text>
        </View>
      ) : (
        pacotes.map((pacote) => {
          const doPacote = cartoes.filter((c) => c.deck_id === pacote.id);

          return (
            <View key={pacote.id} style={s.card}>
              <View style={s.pacoteTopo}>
                <View style={{ flex: 1 }}>
                  <Text style={s.pacoteTitulo}>{pacote.title}</Text>
                  <Text style={s.pacoteInfo}>
                    {doPacote.length}{" "}
                    {doPacote.length === 1 ? "cartão" : "cartões"} · criado em{" "}
                    {dataCurta(pacote.created_at)}
                    {pacote.focus_errors ? " · foco nos erros" : ""}
                  </Text>
                </View>
              </View>

              {confirmando === `p:${pacote.id}` ? (
                <View style={s.confirmaBox}>
                  <Text style={s.confirmaTexto}>
                    Excluir este pacote e todos os {doPacote.length} cartões? O
                    limite de pacotes do seu plano não é devolvido.
                  </Text>
                  <View style={s.linha}>
                    <Pressable
                      accessibilityRole="button"
                      disabled={ocupado}
                      style={[s.botaoPerigo, ocupado && s.off]}
                      onPress={() => apagarPacote(pacote)}
                    >
                      <Text style={s.botaoPerigoTexto}>Confirmar exclusão</Text>
                    </Pressable>
                    <Pressable
                      accessibilityRole="button"
                      style={s.botaoNeutro}
                      onPress={() => setConfirmando(null)}
                    >
                      <Text style={s.botaoNeutroTexto}>Cancelar</Text>
                    </Pressable>
                  </View>
                </View>
              ) : (
                <Pressable
                  accessibilityRole="button"
                  onPress={() => setConfirmando(`p:${pacote.id}`)}
                >
                  <Text style={s.linkPerigo}>Excluir pacote</Text>
                </Pressable>
              )}

              {doPacote.map((cartao) => (
                <View key={cartao.id} style={s.cartao}>
                  {editando === cartao.id ? (
                    <>
                      <Text style={s.rotulo}>FRENTE</Text>
                      <TextInput
                        value={frente}
                        onChangeText={(v) => setFrente(v.slice(0, 400))}
                        multiline
                        style={s.campo}
                      />
                      <Text style={s.rotulo}>VERSO</Text>
                      <TextInput
                        value={verso}
                        onChangeText={(v) => setVerso(v.slice(0, 700))}
                        multiline
                        style={[s.campo, { minHeight: 90 }]}
                      />
                      <View style={s.linha}>
                        <Pressable
                          accessibilityRole="button"
                          disabled={ocupado}
                          style={[s.botaoPrimario, ocupado && s.off]}
                          onPress={salvarEdicao}
                        >
                          <Text style={s.botaoPrimarioTexto}>
                            {ocupado ? "Salvando..." : "Salvar"}
                          </Text>
                        </Pressable>
                        <Pressable
                          accessibilityRole="button"
                          style={s.botaoNeutro}
                          onPress={() => setEditando(null)}
                        >
                          <Text style={s.botaoNeutroTexto}>Cancelar</Text>
                        </Pressable>
                      </View>
                    </>
                  ) : (
                    <>
                      <Text style={s.frente}>{cartao.front}</Text>
                      <Text style={s.verso}>{cartao.back}</Text>
                      {cartao.source_page ? (
                        <Text style={s.pagina}>
                          página {cartao.source_page}
                        </Text>
                      ) : null}

                      {confirmando === `c:${cartao.id}` ? (
                        <View style={s.confirmaBox}>
                          <Text style={s.confirmaTexto}>Excluir este cartão?</Text>
                          <View style={s.linha}>
                            <Pressable
                              accessibilityRole="button"
                              disabled={ocupado}
                              style={[s.botaoPerigo, ocupado && s.off]}
                              onPress={() => apagarCartao(cartao)}
                            >
                              <Text style={s.botaoPerigoTexto}>Confirmar</Text>
                            </Pressable>
                            <Pressable
                              accessibilityRole="button"
                              style={s.botaoNeutro}
                              onPress={() => setConfirmando(null)}
                            >
                              <Text style={s.botaoNeutroTexto}>Cancelar</Text>
                            </Pressable>
                          </View>
                        </View>
                      ) : (
                        <View style={s.linha}>
                          <Pressable
                            accessibilityRole="button"
                            onPress={() => comecarEdicao(cartao)}
                          >
                            <Text style={s.link}>Editar</Text>
                          </Pressable>
                          <Pressable
                            accessibilityRole="button"
                            onPress={() => setConfirmando(`c:${cartao.id}`)}
                          >
                            <Text style={s.linkPerigo}>Excluir</Text>
                          </Pressable>
                        </View>
                      )}
                    </>
                  )}
                </View>
              ))}
            </View>
          );
        })
      )}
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
    padding: 16,
    borderWidth: 1,
    borderColor: "#E8ECF2",
    marginTop: 14,
  },
  vazio: { fontSize: 14, color: "#64748B", textAlign: "center" },
  pacoteTopo: { flexDirection: "row", alignItems: "center" },
  pacoteTitulo: { fontSize: 16, fontWeight: "900", color: "#101010" },
  pacoteInfo: { marginTop: 2, fontSize: 12, color: "#64748B", marginBottom: 8 },
  cartao: {
    marginTop: 12,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: "#E5E7EB",
  },
  frente: { fontSize: 15, fontWeight: "800", color: "#101010" },
  verso: { marginTop: 4, fontSize: 14, lineHeight: 20, color: "#334155" },
  pagina: { marginTop: 6, fontSize: 12, fontWeight: "700", color: "#64748B" },
  rotulo: { marginTop: 8, fontSize: 11, fontWeight: "800", color: "#6B7280", letterSpacing: 0.5 },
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
  linha: { flexDirection: "row", gap: 16, marginTop: 10, alignItems: "center" },
  link: { fontSize: 14, fontWeight: "800", color: "#0754D6" },
  linkPerigo: { fontSize: 14, fontWeight: "800", color: "#B91C1C" },
  confirmaBox: { marginTop: 10, backgroundColor: "#FEF2F2", borderRadius: 12, padding: 12 },
  confirmaTexto: { fontSize: 13, lineHeight: 19, color: "#991B1B" },
  botaoPerigo: { backgroundColor: "#B91C1C", borderRadius: 10, paddingVertical: 9, paddingHorizontal: 14 },
  botaoPerigoTexto: { fontSize: 13, fontWeight: "800", color: "#FFFFFF" },
  botaoNeutro: { borderRadius: 10, paddingVertical: 9, paddingHorizontal: 14, borderWidth: 1, borderColor: "#CBD5E1" },
  botaoNeutroTexto: { fontSize: 13, fontWeight: "800", color: "#334155" },
  botaoPrimario: { backgroundColor: "#0754D6", borderRadius: 10, paddingVertical: 9, paddingHorizontal: 18 },
  botaoPrimarioTexto: { fontSize: 13, fontWeight: "800", color: "#FFFFFF" },
  off: { opacity: 0.5 },
});
