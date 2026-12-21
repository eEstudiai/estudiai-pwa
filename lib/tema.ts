// Paleta do EstudaIA (v2): azul #0754D6, preto #101010 e laranja #FF650C.
// Botao azul com texto branco: contraste 6,5:1. O laranja NAO leva texto branco
// (2,9:1): use texto #101010 em cima dele (6,5:1) e nunca como texto sobre fundo claro.
export const cores = {
  principal: "#6690E3",
  botao: "#0754D6",
  texto: "#101010",
  fundo: "#F2F6FF",
  destaque: "#FF650C",
  superficie: "#FFFFFF",
  borda: "#E5EDF7",
  textoSuave: "#64748B",
  inativo: "#64748B",
  sucesso: "#15803D",
  erro: "#B91C1C",
  erroPressed: "#991B1B",
  aviso: "#B45309",
  avisoFundo: "#FFFBEB",
  botaoPressed: "#0643AB",
  fundoSuave: "#EEF3FF",
  destaquePressed: "#E55A0A",
};

export const raio = { cartao: 18, botao: 14, pilula: 999 };

export const sombra = {
  shadowColor: "#101010",
  shadowOpacity: 0.14,
  shadowRadius: 14,
  shadowOffset: { width: 0, height: 6 },
  elevation: 8,
} as const;
