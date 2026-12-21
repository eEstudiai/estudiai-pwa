import { ReactNode } from "react";
import {
  ActivityIndicator,
  Pressable,
  StyleProp,
  StyleSheet,
  Text,
  View,
  ViewStyle,
} from "react-native";

import { cores, raio } from "../lib/tema";

export type VarianteBotao = "primario" | "secundario" | "perigo" | "texto";

type Props = {
  titulo: string;
  onPress: () => void;
  variante?: VarianteBotao;
  disabled?: boolean;
  loading?: boolean;
  icone?: ReactNode;
  children?: ReactNode;
  accessibilityLabel?: string;
  style?: StyleProp<ViewStyle>;
  testID?: string;
};

export function Botao({
  titulo,
  onPress,
  variante = "primario",
  disabled = false,
  loading = false,
  icone,
  children,
  accessibilityLabel,
  style,
  testID,
}: Props) {
  const inativo = disabled || loading;
  const corTexto =
    variante === "primario" || variante === "perigo" ? "#FFFFFF" : cores.botao;

  return (
    <Pressable
      testID={testID}
      onPress={inativo ? undefined : onPress}
      disabled={inativo}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel ?? titulo}
      accessibilityState={{ disabled: inativo, busy: loading }}
      style={({ pressed }) => [
        styles.base,
        fundo(variante, pressed && !inativo),
        variante === "secundario" && styles.bordaSecundaria,
        pressed && !inativo && variante === "primario" && styles.pressionado,
        inativo && styles.desabilitado,
        style,
      ]}
    >
      {loading ? (
        <ActivityIndicator color={corTexto} />
      ) : (
        <View style={styles.conteudo}>
          {icone}
          <Text style={[styles.rotulo, { color: corTexto }]}>{titulo}</Text>
        </View>
      )}
      {children}
    </Pressable>
  );
}

function fundo(v: VarianteBotao, pressed: boolean): ViewStyle {
  switch (v) {
    case "primario":
      return { backgroundColor: pressed ? cores.botaoPressed : cores.botao };
    case "perigo":
      return { backgroundColor: pressed ? cores.erroPressed : cores.erro };
    case "secundario":
      return { backgroundColor: pressed ? cores.fundoSuave : cores.superficie };
    default:
      return { backgroundColor: pressed ? cores.fundoSuave : "transparent" };
  }
}

const styles = StyleSheet.create({
  base: {
    minHeight: 48,
    borderRadius: raio.botao,
    paddingHorizontal: 20,
    paddingVertical: 10,
    alignItems: "center",
    justifyContent: "center",
  },
  conteudo: { flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 8 },
  rotulo: { fontSize: 16, lineHeight: 22, fontWeight: "700", textAlign: "center", flexShrink: 1 },
  bordaSecundaria: { borderWidth: 1.5, borderColor: cores.botao },
  pressionado: { transform: [{ scale: 0.98 }] },
  desabilitado: { opacity: 0.45 },
});
