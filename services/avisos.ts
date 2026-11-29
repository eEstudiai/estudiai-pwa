import { Alert, Platform } from "react-native";

export type AvisoTela = {
  id: number;
  titulo: string;
  mensagem?: string;
};

type Ouvinte = (aviso: AvisoTela) => void;

let ouvinte: Ouvinte | null = null;
let sequencia = 0;

export function inscreverAviso(fn: Ouvinte) {
  ouvinte = fn;

  return () => {
    if (ouvinte === fn) {
      ouvinte = null;
    }
  };
}

/*
  No celular usa o alerta nativo.
  No navegador (react-native-web) Alert.alert nao exibe nada,
  entao mostra um aviso na propria pagina (AvisoGlobal).
*/
export function avisar(titulo: string, mensagem?: string) {
  if (Platform.OS === "web") {
    if (ouvinte) {
      sequencia += 1;
      ouvinte({ id: sequencia, titulo, mensagem });
      return;
    }

    if (typeof window !== "undefined") {
      window.alert(mensagem ? `${titulo}\n\n${mensagem}` : titulo);
    }

    return;
  }

  Alert.alert(titulo, mensagem);
}

export type ConfirmacaoTela = {
  titulo: string;
  mensagem?: string;
  textoConfirmar: string;
  textoCancelar: string;
  destrutivo: boolean;
  resolver: (confirmou: boolean) => void;
};

type OuvinteConfirmacao = (confirmacao: ConfirmacaoTela) => void;

let ouvinteConfirmacao: OuvinteConfirmacao | null = null;

export function inscreverConfirmacao(fn: OuvinteConfirmacao) {
  ouvinteConfirmacao = fn;

  return () => {
    if (ouvinteConfirmacao === fn) {
      ouvinteConfirmacao = null;
    }
  };
}

/*
  Pergunta de confirmacao que devolve true/false.
  No navegador mostra uma janela do proprio app (window.confirm pode ser
  bloqueado ou nao aparecer em alguns navegadores); no celular usa o alerta
  nativo.
*/
export function confirmar(
  titulo: string,
  mensagem?: string,
  opcoes?: {
    textoConfirmar?: string;
    textoCancelar?: string;
    destrutivo?: boolean;
  }
): Promise<boolean> {
  const textoConfirmar = opcoes?.textoConfirmar ?? "Confirmar";
  const textoCancelar = opcoes?.textoCancelar ?? "Cancelar";
  const destrutivo = opcoes?.destrutivo ?? false;

  return new Promise<boolean>((resolve) => {
    if (Platform.OS === "web") {
      if (ouvinteConfirmacao) {
        ouvinteConfirmacao({
          titulo,
          mensagem,
          textoConfirmar,
          textoCancelar,
          destrutivo,
          resolver: resolve,
        });
        return;
      }

      resolve(
        typeof window !== "undefined"
          ? window.confirm(mensagem ? `${titulo}\n\n${mensagem}` : titulo)
          : false
      );
      return;
    }

    Alert.alert(
      titulo,
      mensagem,
      [
        {
          text: textoCancelar,
          style: "cancel",
          onPress: () => resolve(false),
        },
        {
          text: textoConfirmar,
          style: destrutivo ? "destructive" : "default",
          onPress: () => resolve(true),
        },
      ],
      { cancelable: true, onDismiss: () => resolve(false) }
    );
  });
}
