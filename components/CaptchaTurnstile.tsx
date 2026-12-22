import { useEffect, useRef, useState } from "react";
import { Platform, Pressable, Text, View } from "react-native";

// CAPTCHA (Cloudflare Turnstile) do login e do cadastro.
// So aparece quando EXPO_PUBLIC_TURNSTILE_SITE_KEY estiver definida; sem a chave,
// o componente nao faz nada e o app funciona como antes.
export const TURNSTILE_SITE_KEY = process.env.EXPO_PUBLIC_TURNSTILE_SITE_KEY ?? "";
export const captchaAtivo = TURNSTILE_SITE_KEY.length > 0;

type Props = {
  /** Mude este numero para pedir um novo token (cada token vale para uma unica tentativa). */
  resetKey: number;
  onToken: (token: string | null) => void;
};

let promessaScript: Promise<void> | null = null;

function carregarScript(): Promise<void> {
  if (typeof window === "undefined") return Promise.reject(new Error("sem janela"));
  if ((window as any).turnstile) return Promise.resolve();
  if (!promessaScript) {
    promessaScript = new Promise<void>((resolve, reject) => {
      const s = document.createElement("script");
      s.src = "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit";
      s.async = true;
      s.defer = true;
      s.onload = () => resolve();
      s.onerror = () => {
        promessaScript = null;
        s.remove();
        reject(new Error("falha ao carregar o CAPTCHA"));
      };
      document.head.appendChild(s);
    });
  }
  return promessaScript;
}

export default function CaptchaTurnstile({ resetKey, onToken }: Props) {
  const ref = useRef<any>(null);
  const [falhou, setFalhou] = useState(false);
  const [tentativa, setTentativa] = useState(0);

  useEffect(() => {
    if (!captchaAtivo || Platform.OS !== "web") return;

    let cancelado = false;
    let widgetId: string | undefined;
    setFalhou(false);

    function falha() {
      if (cancelado) return;
      onToken(null);
      setFalhou(true);
    }

    carregarScript()
      .then(() => {
        if (cancelado || !ref.current) return;
        widgetId = (window as any).turnstile.render(ref.current, {
          sitekey: TURNSTILE_SITE_KEY,
          appearance: "interaction-only",
          language: "pt-br",
          callback: (token: string) => onToken(token),
          "expired-callback": () => onToken(null),
          "error-callback": falha,
        });
      })
      .catch(falha);

    return () => {
      cancelado = true;
      onToken(null);
      try {
        if (widgetId !== undefined) (window as any).turnstile?.remove(widgetId);
      } catch {
        // sem acao
      }
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [resetKey, tentativa]);

  if (!captchaAtivo || Platform.OS !== "web") return null;

  return (
    <View style={{ alignItems: "center" }}>
      <View ref={ref} />
      {falhou ? (
        <View accessibilityRole="alert" style={{ alignItems: "center", marginBottom: 10 }}>
          <Text style={{ color: "#B91C1C", fontSize: 13, textAlign: "center", lineHeight: 18 }}>
            Não foi possível carregar a verificação de segurança.
          </Text>
          <Pressable
            accessibilityRole="button"
            onPress={() => setTentativa((n) => n + 1)}
            style={{ minHeight: 44, justifyContent: "center", paddingHorizontal: 12 }}
          >
            <Text style={{ color: "#0754D6", fontWeight: "800", fontSize: 14 }}>Tentar de novo</Text>
          </Pressable>
        </View>
      ) : null}
    </View>
  );
}
