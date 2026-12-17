import { Image, ImageStyle, StyleProp } from "react-native";

const ICONES = {
  alerta: require("../assets/icons/ic-alerta.png"),
  alvo: require("../assets/icons/ic-alvo.png"),
  atualizar: require("../assets/icons/ic-atualizar.png"),
  balanca: require("../assets/icons/ic-balanca.png"),
  cartas: require("../assets/icons/ic-cartas.png"),
  info: require("../assets/icons/ic-info.png"),
  sair: require("../assets/icons/ic-sair.png"),
  olho: require("../assets/icons/ic-olho.png"),
  olhoFechado: require("../assets/icons/ic-olho-fechado.png"),
  simulado: require("../assets/icons/ic-simulado.png"),
  balao: require("../assets/icons/ic-balao.png"),
  brilho: require("../assets/icons/ic-brilho.png"),
  cadeado: require("../assets/icons/ic-cadeado.png"),
  caixa: require("../assets/icons/ic-caixa.png"),
  calculadora: require("../assets/icons/ic-calculadora.png"),
  camera: require("../assets/icons/ic-camera.png"),
  celular: require("../assets/icons/ic-celular.png"),
  check: require("../assets/icons/ic-check.png"),
  documento: require("../assets/icons/ic-documento.png"),
  editar: require("../assets/icons/ic-editar.png"),
  escudo: require("../assets/icons/ic-escudo.png"),
  estrela: require("../assets/icons/ic-estrela.png"),
  fechar: require("../assets/icons/ic-fechar.png"),
  frasco: require("../assets/icons/ic-frasco.png"),
  grafico: require("../assets/icons/ic-grafico.png"),
  imagem: require("../assets/icons/ic-imagem.png"),
  inicio: require("../assets/icons/ic-inicio.png"),
  lampada: require("../assets/icons/ic-lampada.png"),
  livro: require("../assets/icons/ic-livro.png"),
  lixeira: require("../assets/icons/ic-lixeira.png"),
  mais: require("../assets/icons/ic-mais.png"),
  mapa: require("../assets/icons/ic-mapa.png"),
  pin: require("../assets/icons/ic-pin.png"),
  quadrado: require("../assets/icons/ic-quadrado.png"),
  quadradoCheck: require("../assets/icons/ic-quadrado-check.png"),
  raio: require("../assets/icons/ic-raio.png"),
  recortar: require("../assets/icons/ic-recortar.png"),
  relogio: require("../assets/icons/ic-relogio.png"),
  seta: require("../assets/icons/ic-seta.png"),
  sinal: require("../assets/icons/ic-sinal.png"),
  sino: require("../assets/icons/ic-sino.png"),
  trofeu: require("../assets/icons/ic-trofeu.png"),
  usuario: require("../assets/icons/ic-usuario.png"),
} as const;

export type NomeIcone = keyof typeof ICONES;

type Props = {
  nome: NomeIcone;
  tamanho?: number;
  cor?: string;
  style?: StyleProp<ImageStyle>;
};

// Icone linear tingivel (substitui os emojis do app).
export default function Icone({
  nome,
  tamanho = 22,
  cor = "#0754D6",
  style,
}: Props) {
  return (
    <Image
      source={ICONES[nome]}
      resizeMode="contain"
      accessibilityElementsHidden
      importantForAccessibility="no"
      style={[{ width: tamanho, height: tamanho, tintColor: cor }, style]}
    />
  );
}
