import { useEffect, useRef, useState } from "react";

import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";

import { router, useLocalSearchParams } from "expo-router";

import { avisar } from "../services/avisos";
import { supabase } from "../services/supabase";

/*
  Tela aberta pelo link do e-mail "Redefinir sua senha".
  Como o cliente Supabase usa PKCE, o link traz um "code" que é trocado por
  uma sessão temporária; em seguida o usuário escolhe a nova senha.
*/
export default function RedefinirSenha() {
  const params = useLocalSearchParams<{
    code?: string | string[];
    email?: string | string[];
    error_description?: string | string[];
  }>();

  const emailParam = Array.isArray(params.email)
    ? params.email[0]
    : params.email;
  const codigoDoLink = Array.isArray(params.code)
    ? params.code[0]
    : params.code;

  // Fluxo principal: codigo numerico enviado por e-mail, digitado no app.
  // Fluxo secundario: link do e-mail (so funciona no mesmo navegador).
  const modoCodigo = !codigoDoLink && !params.error_description;

  const [pronto, setPronto] = useState(modoCodigo);
  const [email, setEmail] = useState(emailParam ?? "");
  const [codigo, setCodigo] = useState("");
  const [erro, setErro] = useState<string | null>(null);
  const [senha, setSenha] = useState("");
  const [confirmacao, setConfirmacao] = useState("");
  const [salvando, setSalvando] = useState(false);
  const iniciou = useRef(false);
  // O codigo so vale uma vez: depois de aceito, nao e enviado de novo.
  const codigoAceito = useRef(false);

  useEffect(() => {
    if (iniciou.current || modoCodigo) {
      return;
    }

    iniciou.current = true;
    void validarLink();
  }, []);

  async function validarLink() {
    try {
      const code = Array.isArray(params.code)
        ? params.code[0]
        : params.code;
      const erroRecebido = Array.isArray(params.error_description)
        ? params.error_description[0]
        : params.error_description;

      if (erroRecebido) {
        throw new Error(
          "Este link de redefinição expirou ou já foi usado. Peça um novo link na tela de login."
        );
      }

      if (code) {
        const { error } =
          await supabase.auth.exchangeCodeForSession(code);

        if (error) {
          throw error;
        }
      }

      const {
        data: { session },
      } = await supabase.auth.getSession();

      if (!session) {
        throw new Error(
          "Este link de redefinição é inválido ou expirou. Peça um novo link na tela de login."
        );
      }

      setPronto(true);
    } catch (e: any) {
      console.log("ERRO AO VALIDAR LINK DE REDEFINIÇÃO:", e);

      setErro(
        /code verifier/i.test(e?.message ?? "")
          ? "Abra o link no mesmo navegador (e aparelho) em que você pediu a redefinição, ou peça um novo link na tela de login."
          : e?.message ||
              "Não foi possível validar o link. Peça um novo link na tela de login."
      );
    }
  }

  async function salvar() {
    if (modoCodigo) {
      if (!email.trim()) {
        avisar("Informe seu e-mail", "Digite o e-mail da sua conta.");
        return;
      }

      if (!/^\d{6,10}$/.test(codigo.trim())) {
        avisar(
          "Código inválido",
          "Digite o código numérico que chegou no seu e-mail."
        );
        return;
      }
    }

    if (senha.length < 6) {
      avisar(
        "Senha inválida",
        "A senha precisa ter pelo menos 6 caracteres."
      );
      return;
    }

    if (senha !== confirmacao) {
      avisar(
        "Senhas diferentes",
        "A confirmação precisa ser igual à nova senha."
      );
      return;
    }

    try {
      setSalvando(true);

      if (modoCodigo && !codigoAceito.current) {
        const { error: erroCodigo } = await supabase.auth.verifyOtp({
          email: email.trim(),
          token: codigo.trim(),
          type: "recovery",
        });

        if (erroCodigo) {
          avisar(
            "Código inválido ou expirado",
            "Confira o código do e-mail mais recente ou volte ao login e peça um novo."
          );
          return;
        }

        codigoAceito.current = true;
      }

      const { error } = await supabase.auth.updateUser({
        password: senha,
      });

      if (error) {
        avisar(
          "Não foi possível alterar a senha",
          /different from the old password/i.test(error.message)
            ? "A nova senha precisa ser diferente da senha atual."
            : /at least|weak|short/i.test(error.message)
              ? "Escolha uma senha mais forte, com pelo menos 6 caracteres."
              : error.message
        );
        return;
      }

      avisar(
        "Senha alterada",
        "Sua nova senha já está valendo."
      );

      router.replace("/");
    } catch (e) {
      console.log("ERRO AO ALTERAR SENHA:", e);

      avisar(
        "Não foi possível alterar a senha",
        "Verifique sua conexão e tente novamente."
      );
    } finally {
      setSalvando(false);
    }
  }

  if (erro) {
    return (
      <View style={styles.centro}>
        <Text style={styles.logo}>EstudaIA</Text>
        <Text style={styles.titulo}>Não foi possível continuar</Text>
        <Text style={styles.mensagem}>{erro}</Text>

        <Pressable
          style={styles.botao}
          onPress={() => router.replace("/login")}
        >
          <Text style={styles.botaoTexto}>Voltar para o login</Text>
        </Pressable>
      </View>
    );
  }

  if (!pronto) {
    return (
      <View style={styles.centro}>
        <Text style={styles.logo}>EstudaIA</Text>
        <ActivityIndicator size="large" />
        <Text style={styles.mensagem}>Validando seu link...</Text>
      </View>
    );
  }

  return (
    <KeyboardAvoidingView
      style={styles.tela}
      behavior={Platform.OS === "ios" ? "padding" : undefined}
    >
      <ScrollView
        contentContainerStyle={styles.conteudo}
        keyboardShouldPersistTaps="handled"
      >
        <Text style={styles.logo}>EstudaIA</Text>

        <View style={styles.card}>
          <Text style={styles.titulo}>Nova senha</Text>
          <Text style={styles.mensagem}>
            {modoCodigo
              ? "Digite o código que enviamos por e-mail e escolha uma nova senha com pelo menos 6 caracteres."
              : "Escolha uma nova senha com pelo menos 6 caracteres."}
          </Text>

          {modoCodigo ? (
            <>
              <TextInput
                style={styles.input}
                placeholder="E-mail da conta"
                autoCapitalize="none"
                keyboardType="email-address"
                value={email}
                onChangeText={setEmail}
                editable={!salvando}
              />

              <TextInput
                style={styles.input}
                placeholder="Código do e-mail"
                autoCapitalize="none"
                keyboardType="number-pad"
                maxLength={10}
                value={codigo}
                onChangeText={setCodigo}
                editable={!salvando}
              />
            </>
          ) : null}

          <TextInput
            style={styles.input}
            placeholder="Nova senha"
            secureTextEntry
            autoCapitalize="none"
            value={senha}
            onChangeText={setSenha}
            editable={!salvando}
          />

          <TextInput
            style={styles.input}
            placeholder="Repita a nova senha"
            secureTextEntry
            autoCapitalize="none"
            value={confirmacao}
            onChangeText={setConfirmacao}
            editable={!salvando}
            onSubmitEditing={salvar}
          />

          <Pressable
            style={[styles.botao, salvando && styles.botaoDesabilitado]}
            onPress={salvar}
            disabled={salvando}
          >
            <Text style={styles.botaoTexto}>
              {salvando ? "Salvando..." : "Salvar nova senha"}
            </Text>
          </Pressable>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  tela: {
    flex: 1,
    backgroundColor: "#F3F7FC",
  },

  conteudo: {
    flexGrow: 1,
    padding: 24,
    justifyContent: "center",
  },

  centro: {
    flex: 1,
    backgroundColor: "#F3F7FC",
    padding: 24,
    alignItems: "center",
    justifyContent: "center",
  },

  logo: {
    fontSize: 34,
    fontWeight: "800",
    color: "#0B3FA8",
    textAlign: "center",
    marginBottom: 24,
  },

  card: {
    backgroundColor: "#FFFFFF",
    borderRadius: 20,
    padding: 22,
    borderWidth: 1,
    borderColor: "#E5E7EB",
    width: "100%",
    maxWidth: 420,
    alignSelf: "center",
  },

  titulo: {
    fontSize: 24,
    fontWeight: "800",
    color: "#111827",
    textAlign: "center",
  },

  mensagem: {
    marginTop: 10,
    marginBottom: 16,
    fontSize: 15,
    lineHeight: 22,
    color: "#6B7280",
    textAlign: "center",
  },

  input: {
    borderWidth: 1,
    borderColor: "#D5DCE8",
    backgroundColor: "#F8FAFC",
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 13,
    fontSize: 16,
    color: "#111827",
    marginBottom: 12,
  },

  botao: {
    marginTop: 8,
    backgroundColor: "#1769D2",
    borderRadius: 12,
    paddingVertical: 15,
    paddingHorizontal: 20,
    alignItems: "center",
    alignSelf: "stretch",
  },

  botaoDesabilitado: {
    opacity: 0.6,
  },

  botaoTexto: {
    color: "#FFFFFF",
    fontSize: 16,
    fontWeight: "800",
  },
});
