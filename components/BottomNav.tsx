import { useEffect, useRef } from "react";
import {
  Animated,
  Image,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  View,
} from "react-native";

import { router, usePathname } from "expo-router";
import { SafeAreaView } from "react-native-safe-area-context";

import { cores, raio, sombra } from "../lib/tema";

type ItemNav = {
  label: string;
  icon: number;
  rota: string;
};

const itens: ItemNav[] = [
  { label: "Início", icon: require("../assets/nav/nav-inicio.png"), rota: "/" },
  { label: "Biblioteca", icon: require("../assets/nav/nav-biblioteca.png"), rota: "/biblioteca" },
  { label: "Plano", icon: require("../assets/nav/nav-plano.png"), rota: "/plano" },
  { label: "Questão", icon: require("../assets/nav/nav-questao.png"), rota: "/questao" },
  { label: "Histórico", icon: require("../assets/nav/nav-historico.png"), rota: "/historico" },
  { label: "Ajustes", icon: require("../assets/nav/nav-ajustes.png"), rota: "/configuracoes" },
];

function ItemBarra({
  item,
  ativo,
  onPress,
}: {
  item: ItemNav;
  ativo: boolean;
  onPress: () => void;
}) {
  const salto = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    if (!ativo) {
      return;
    }

    salto.setValue(0.78);
    Animated.spring(salto, {
      toValue: 1,
      friction: 4,
      tension: 180,
      useNativeDriver: Platform.OS !== "web",
    }).start();
  }, [ativo, salto]);

  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={item.label}
      accessibilityState={{ selected: ativo }}
      style={[s.item, ativo ? s.itemAtivo : s.itemInativo]}
    >
      <Animated.View style={{ transform: [{ scale: salto }] }}>
        <Image
          source={item.icon}
          style={[
            s.icone,
            { tintColor: ativo ? "#FFFFFF" : cores.inativo },
          ]}
          resizeMode="contain"
        />
      </Animated.View>

      {ativo ? (
        <Text numberOfLines={1} style={s.label}>
          {item.label}
        </Text>
      ) : null}
    </Pressable>
  );
}

export default function BottomNav() {
  const pathname = usePathname();

  const estaAtivo = (rota: string) => {
    if (rota === "/") {
      return pathname === "/";
    }

    return pathname.startsWith(rota);
  };

  const navegar = (rota: string) => {
    if (pathname === rota) {
      return;
    }

    router.push(rota as any);
  };

  return (
    <SafeAreaView style={s.externo} edges={["bottom"]}>
      <View style={s.pilula}>
        {itens.map((item) => (
          <ItemBarra
            key={item.rota}
            item={item}
            ativo={estaAtivo(item.rota)}
            onPress={() => navegar(item.rota)}
          />
        ))}
      </View>
    </SafeAreaView>
  );
}

const s = StyleSheet.create({
  externo: {
    backgroundColor: cores.fundo,
    paddingHorizontal: 12,
    paddingTop: 8,
    paddingBottom: 6,
  },

  pilula: {
    flexDirection: "row",
    alignItems: "center",
    alignSelf: "center",
    width: "100%",
    maxWidth: 520,
    backgroundColor: cores.superficie,
    borderRadius: raio.pilula,
    borderWidth: 1,
    borderColor: cores.borda,
    padding: 6,
    gap: 2,
    ...sombra,
  },

  item: {
    height: 46,
    borderRadius: raio.pilula,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 4,
  },

  itemInativo: {
    flex: 1,
    minWidth: 44,
    minHeight: 44,
  },

  itemAtivo: {
    flex: 3,
    backgroundColor: cores.botao,
    paddingHorizontal: 6,
  },

  icone: {
    width: 22,
    height: 22,
  },

  label: {
    fontSize: 11,
    fontWeight: "800",
    color: "#FFFFFF",
    flexShrink: 1,
  },
});
