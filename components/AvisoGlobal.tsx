import { useEffect, useRef, useState } from "react";
import { Animated, Platform, Pressable, StyleSheet, Text, View } from "react-native";

import {
  AvisoTela,
  ConfirmacaoTela,
  inscreverAviso,
  inscreverConfirmacao,
} from "../services/avisos";

const TEMPO_EXIBICAO_MS = 7000;

// Entrada suave: o fundo escurece e a caixa cresce de 94% a 100% (180 ms).
function Entrada({ children, estilo, caixa }: { children: React.ReactNode; estilo: any; caixa?: boolean }) {
  const v = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    Animated.timing(v, { toValue: 1, duration: 180, useNativeDriver: Platform.OS !== "web" }).start();
  }, [v]);
  const transform = caixa ? [{ scale: v.interpolate({ inputRange: [0, 1], outputRange: [0.94, 1] }) }] : undefined;
  return <Animated.View accessibilityRole={caixa ? "alert" : undefined} style={[estilo, { opacity: v }, transform ? { transform } : null]}>{children}</Animated.View>;
}

export default function AvisoGlobal() {
  const [aviso, setAviso] = useState<AvisoTela | null>(null);
  const [confirmacao, setConfirmacao] = useState<ConfirmacaoTela | null>(null);

  useEffect(() => inscreverAviso(setAviso), []);

  useEffect(
    () =>
      inscreverConfirmacao((nova) => {
        // Se ja havia uma pergunta aberta, ela conta como "nao".
        setConfirmacao((anterior) => {
          anterior?.resolver(false);
          return nova;
        });
      }),
    []
  );

  function responder(confirmou: boolean) {
    if (!confirmacao) {
      return;
    }

    confirmacao.resolver(confirmou);
    setConfirmacao(null);
  }

  useEffect(() => {
    if (!aviso) {
      return;
    }

    const temporizador = setTimeout(() => setAviso(null), TEMPO_EXIBICAO_MS);

    return () => clearTimeout(temporizador);
  }, [aviso]);

  if (Platform.OS !== "web") {
    return null;
  }

  const janelaConfirmacao = confirmacao ? (
    <Entrada estilo={s.fundoConfirmacao}>
      <Pressable
        accessibilityLabel="Cancelar"
        onPress={() => responder(false)}
        style={s.toqueFora}
      />
      <Entrada caixa estilo={s.caixaConfirmacao}>
        <Text style={s.tituloConfirmacao}>{confirmacao.titulo}</Text>
        {confirmacao.mensagem ? (
          <Text style={s.mensagemConfirmacao}>{confirmacao.mensagem}</Text>
        ) : null}
        <View style={s.botoesConfirmacao}>
          <Pressable
            accessibilityRole="button"
            onPress={() => responder(false)}
            style={[s.botaoConfirmacao, s.botaoCancelar]}
          >
            <Text style={s.textoCancelar}>{confirmacao.textoCancelar}</Text>
          </Pressable>
          <Pressable
            accessibilityRole="button"
            onPress={() => responder(true)}
            style={[
              s.botaoConfirmacao,
              confirmacao.destrutivo ? s.botaoDestrutivo : s.botaoPrimario,
            ]}
          >
            <Text style={s.textoConfirmar}>{confirmacao.textoConfirmar}</Text>
          </Pressable>
        </View>
      </Entrada>
    </Entrada>
  ) : null;

  if (!aviso) {
    return janelaConfirmacao;
  }

  return (
    <>
    {janelaConfirmacao}
    <View pointerEvents="box-none" style={s.camada}>
      <Pressable
        accessibilityRole="alert"
        onPress={() => setAviso(null)}
        style={s.caixa}
      >
        <Text style={s.titulo}>{aviso.titulo}</Text>
        {aviso.mensagem ? (
          <Text style={s.mensagem}>{aviso.mensagem}</Text>
        ) : null}
        <Text style={s.fechar}>Toque para fechar</Text>
      </Pressable>
    </View>
    </>
  );
}

const s = StyleSheet.create({
  fundoConfirmacao: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    zIndex: 10000,
    alignItems: "center",
    justifyContent: "center",
    padding: 20,
    backgroundColor: "rgba(16, 16, 16, 0.6)",
  },
  toqueFora: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
  },
  caixaConfirmacao: {
    width: "100%",
    maxWidth: 420,
    backgroundColor: "#FFFFFF",
    borderRadius: 18,
    padding: 20,
  },
  tituloConfirmacao: {
    color: "#111827",
    fontSize: 19,
    fontWeight: "800",
  },
  mensagemConfirmacao: {
    color: "#4B5563",
    fontSize: 15,
    lineHeight: 22,
    marginTop: 8,
  },
  botoesConfirmacao: {
    flexDirection: "row",
    justifyContent: "flex-end",
    marginTop: 20,
  },
  botaoConfirmacao: {
    borderRadius: 12,
    paddingVertical: 12,
    paddingHorizontal: 18,
    marginLeft: 10,
  },
  botaoCancelar: {
    backgroundColor: "#EEF2F7",
  },
  botaoPrimario: {
    backgroundColor: "#0754D6",
  },
  botaoDestrutivo: {
    backgroundColor: "#DC2626",
  },
  textoCancelar: {
    color: "#374151",
    fontSize: 15,
    fontWeight: "700",
  },
  textoConfirmar: {
    color: "#FFFFFF",
    fontSize: 15,
    fontWeight: "800",
  },
  camada: {
    position: "absolute",
    top: 72,
    left: 0,
    right: 0,
    zIndex: 9999,
    alignItems: "center",
  },
  caixa: {
    width: "92%",
    maxWidth: 640,
    backgroundColor: "#101010",
    borderRadius: 14,
    paddingVertical: 14,
    paddingHorizontal: 16,
    shadowColor: "#000",
    shadowOpacity: 0.25,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 4 },
  },
  titulo: {
    color: "#FFFFFF",
    fontSize: 16,
    fontWeight: "800",
  },
  mensagem: {
    color: "#DCE6FF",
    fontSize: 14,
    lineHeight: 20,
    marginTop: 4,
  },
  fechar: {
    color: "#8FA8E8",
    fontSize: 12,
    marginTop: 8,
  },
});
