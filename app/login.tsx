import Icone from "../components/Icone";
import Marca from "../components/Marca";
import { useEffect, useRef, useState } from "react";
import {
  Image,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  Alert,
  Switch,
} from "react-native";

import * as SecureStore from "expo-secure-store";
import * as WebBrowser from "expo-web-browser";
import { SafeAreaView } from "react-native-safe-area-context";

import { supabase } from "../services/supabase";
import { router } from "expo-router";
import { Botao } from "../components/Botao";
import CaptchaTurnstile, { captchaAtivo } from "../components/CaptchaTurnstile";

const CHAVE_EMAIL = "estudiai_login_email";
const CHAVE_SENHA = "estudiai_login_senha";
const CHAVE_LEMBRAR = "estudiai_login_lembrar";
const REDIRECT_URL = "estudiai://auth/callback";

// No navegador (react-native-web) Alert.alert nao exibe nada; usa window.alert.
function avisar(titulo: string, mensagem?: string) {
  if (Platform.OS === "web" && typeof window !== "undefined") {
    window.alert(mensagem ? `${titulo}\n\n${mensagem}` : titulo);
    return;
  }

  Alert.alert(titulo, mensagem);
}

const CHAVE_ULTIMO_METODO = "estudiai_ultimo_metodo";

type MetodoLogin = "email" | "google";

async function lerUltimoMetodo(): Promise<MetodoLogin | null> {
  try {
    const valor =
      Platform.OS === "web"
        ? typeof window !== "undefined"
          ? window.localStorage.getItem(CHAVE_ULTIMO_METODO)
          : null
        : await SecureStore.getItemAsync(CHAVE_ULTIMO_METODO);

    return valor === "email" || valor === "google" ? valor : null;
  } catch {
    return null;
  }
}

async function gravarUltimoMetodo(metodo: MetodoLogin) {
  try {
    if (Platform.OS === "web") {
      if (typeof window !== "undefined") {
        window.localStorage.setItem(CHAVE_ULTIMO_METODO, metodo);
      }
      return;
    }

    await SecureStore.setItemAsync(CHAVE_ULTIMO_METODO, metodo);
  } catch {
    // preferencia visual apenas; falha nao deve afetar o login
  }
}

export default function Login() {
  const [email, setEmail] = useState("");
  const [senha, setSenha] = useState("");
  const [mostrarSenha, setMostrarSenha] = useState(false);
  const [lembrarAcesso, setLembrarAcesso] = useState(false);
  const [carregando, setCarregando] = useState(false);
  const captchaTokenRef = useRef<string | null>(null);
  const [captchaReset, setCaptchaReset] = useState(0);
  const [carregandoCredenciais, setCarregandoCredenciais] =
    useState(true);
  const [ultimoMetodo, setUltimoMetodo] = useState<MetodoLogin | null>(
    null
  );

  useEffect(() => {
    void lerUltimoMetodo().then(setUltimoMetodo);
  }, []);

  useEffect(() => {
    if (Platform.OS === "web") {
      setCarregandoCredenciais(false);
      return;
    }

    void carregarCredenciaisSalvas();
  }, []);

  async function carregarCredenciaisSalvas() {
    if (Platform.OS === "web") {
      return;
    }

    try {
      const lembrarSalvo = await SecureStore.getItemAsync(
        CHAVE_LEMBRAR
      );

      if (lembrarSalvo !== "true") {
        return;
      }

      const emailSalvo = await SecureStore.getItemAsync(
        CHAVE_EMAIL
      );

      const senhaSalva = await SecureStore.getItemAsync(
        CHAVE_SENHA
      );

      if (emailSalvo) {
        setEmail(emailSalvo);
      }

      if (senhaSalva) {
        setSenha(senhaSalva);
      }

      setLembrarAcesso(true);
    } catch (error) {
      console.log(
        "ERRO AO CARREGAR CREDENCIAIS SALVAS:",
        error
      );
    } finally {
      setCarregandoCredenciais(false);
    }
  }

  async function salvarCredenciais() {
    if (Platform.OS === "web") {
      return;
    }

    await SecureStore.setItemAsync(
      CHAVE_EMAIL,
      email.trim()
    );

    await SecureStore.setItemAsync(
      CHAVE_SENHA,
      senha
    );

    await SecureStore.setItemAsync(
      CHAVE_LEMBRAR,
      "true"
    );
  }

  async function apagarCredenciais() {
    if (Platform.OS === "web") {
      return;
    }

    await SecureStore.deleteItemAsync(
      CHAVE_EMAIL
    );

    await SecureStore.deleteItemAsync(
      CHAVE_SENHA
    );

    await SecureStore.deleteItemAsync(
      CHAVE_LEMBRAR
    );
  }

  // Verificacao anti-robo: so exige token quando o CAPTCHA estiver configurado.
  function captchaPronto() {
    if (captchaAtivo && !captchaTokenRef.current) {
      avisar(
        "Verificação de segurança",
        "Aguarde a verificação de segurança terminar e toque novamente."
      );

      return false;
    }

    return true;
  }

  // Cada token vale para uma unica tentativa: pede outro depois de usar.
  function renovarCaptcha() {
    if (captchaAtivo) {
      captchaTokenRef.current = null;
      setCaptchaReset((n) => n + 1);
    }
  }

  // Pega o token e ja o descarta: duplo toque nao reutiliza o mesmo token.
  function usarCaptchaToken() {
    const token = captchaTokenRef.current;
    captchaTokenRef.current = null;
    return token ?? undefined;
  }

  // Mensagens do Supabase sobre o CAPTCHA chegam em ingles.
  function textoErro(mensagem: string) {
    return /captcha/i.test(mensagem)
      ? "A verificação de segurança falhou. Tente novamente."
      : mensagem;
  }

  async function entrar() {
    if (!email || !senha) {
      avisar(
        "Atenção",
        "Informe seu e-mail e sua senha."
      );

      return;
    }

    if (!captchaPronto()) return;

    try {
      setCarregando(true);

      const { error } =
        await supabase.auth.signInWithPassword({
          email: email.trim(),
          password: senha,
          options: { captchaToken: usarCaptchaToken() },
        });

      if (error) {
        avisar(
          "Erro ao entrar",
          textoErro(error.message)
        );

        return;
      }

      try {
        if (lembrarAcesso) {
          await salvarCredenciais();
        } else {
          await apagarCredenciais();
        }
      } catch (error) {
        console.log(
          "ERRO AO SALVAR CREDENCIAIS:",
          error
        );
      }

      void gravarUltimoMetodo("email");

      router.replace("/");
    } catch (error) {
      console.log(
        "ERRO INESPERADO NO LOGIN:",
        error
      );

      avisar(
        "Erro ao entrar",
        "Não foi possível entrar. Verifique sua conexão e tente novamente."
      );
    } finally {
      setCarregando(false);
      renovarCaptcha();
    }
  }

  async function criarConta() {
    if (!email || !senha) {
      avisar(
        "Preencha seus dados",
        "Informe um e-mail e crie uma senha com pelo menos 6 caracteres para criar sua conta."
      );

      return;
    }

    if (senha.length < 6) {
      avisar(
        "Senha inválida",
        "A senha precisa ter pelo menos 6 caracteres."
      );

      return;
    }

    if (!captchaPronto()) return;

    try {
      setCarregando(true);

      const { error } =
        await supabase.auth.signUp({
          email: email.trim(),
          password: senha,
          options: {
            captchaToken: usarCaptchaToken(),
            emailRedirectTo:
              Platform.OS === "web" && typeof window !== "undefined"
                ? `${window.location.origin}/estudiai-pwa/auth/callback`
                : "estudiai://auth/callback",
          },
        });

      if (error) {
        avisar(
          "Erro ao criar conta",
          textoErro(error.message)
        );

        return;
      }

      avisar(
        "Conta criada!",
        "Enviamos um e-mail de confirmação. Abra o e-mail e toque no link para confirmar sua conta."
      );
    } catch (error) {
      console.log(
        "ERRO INESPERADO AO CRIAR CONTA:",
        error
      );

      avisar(
        "Erro ao criar conta",
        "Não foi possível criar a conta. Verifique sua conexão e tente novamente."
      );
    } finally {
      setCarregando(false);
      renovarCaptcha();
    }
  }

  async function recuperarSenha() {
    if (!email.trim()) {
      avisar(
        "Informe seu e-mail",
        "Digite o e-mail da sua conta no campo acima e toque em Esqueci minha senha."
      );

      return;
    }

    if (!captchaPronto()) return;

    try {
      setCarregando(true);

      const { error } = await supabase.auth.resetPasswordForEmail(
        email.trim(),
        {
          captchaToken: usarCaptchaToken(),
          redirectTo:
            Platform.OS === "web" && typeof window !== "undefined"
              ? `${window.location.origin}/estudiai-pwa/redefinir-senha`
              : "estudiai://redefinir-senha",
        }
      );

      if (error) {
        avisar("Não foi possível enviar o e-mail", textoErro(error.message));
        return;
      }

      avisar(
        "Verifique seu e-mail",
        "Se existir uma conta com esse e-mail, enviamos um código para redefinir a senha. Digite o código na próxima tela."
      );

      router.push({
        pathname: "/redefinir-senha",
        params: { email: email.trim() },
      });
    } catch (error) {
      console.log("ERRO AO PEDIR REDEFINIÇÃO DE SENHA:", error);

      avisar(
        "Não foi possível enviar o e-mail",
        "Verifique sua conexão e tente novamente."
      );
    } finally {
      setCarregando(false);
      renovarCaptcha();
    }
  }

  async function entrarComGoogle() {
    try {
      setCarregando(true);

      const { data, error } =
        await supabase.auth.signInWithOAuth({
          provider: "google",
          options: {
            redirectTo: REDIRECT_URL,
            skipBrowserRedirect: true,
          },
        });

      if (error) {
        throw error;
      }

      if (!data.url) {
        throw new Error(
          "Não foi possível iniciar a autenticação com Google."
        );
      }

      const resultado =
        await WebBrowser.openAuthSessionAsync(
          data.url,
          REDIRECT_URL
        );

      if (
        resultado.type === "cancel" ||
        resultado.type === "dismiss"
      ) {
        avisar(
          "Login cancelado",
          "Você pode tentar novamente ou entrar com e-mail e senha."
        );

        return;
      }

      if (resultado.type !== "success") {
        throw new Error(
          "A autenticação não foi concluída."
        );
      }

      void gravarUltimoMetodo("google");

      const callbackUrl =
        new URL(resultado.url);
      const params =
        callbackUrl.searchParams;
      const erroOAuth =
        params.get("error_description") ||
        params.get("error");

      if (erroOAuth) {
        if (params.get("error") === "access_denied") {
          avisar(
            "Login cancelado",
            "A autenticação com Google foi cancelada."
          );
          return;
        }

        throw new Error(erroOAuth);
      }

      const code = params.get("code");

      if (!code) {
        const {
          data: { session },
        } = await supabase.auth.getSession();

        if (!session) {
          throw new Error(
            "O Google retornou sem concluir sua sessão. Tente novamente."
          );
        }

        router.replace("/");
        return;
      }

      const {
        data: sessionData,
        error: exchangeError,
      } = await supabase.auth.exchangeCodeForSession(code);

      if (exchangeError) {
        const {
          data: { session },
        } = await supabase.auth.getSession();

        if (session) {
          router.replace("/");
          return;
        }

        throw exchangeError;
      }

      if (!sessionData.session) {
        const {
          data: { session },
        } = await supabase.auth.getSession();

        if (!session) {
          throw new Error(
            "O Google retornou sem concluir sua sessão. Tente novamente."
          );
        }
      }

      router.replace("/");
    } catch (error) {
      console.log(
        "ERRO NO LOGIN COM GOOGLE:",
        error
      );

      const mensagem =
        error instanceof Error
          ? error.message
          : "";
      const falhaConexao =
        /network|fetch|connection|timeout/i.test(
          mensagem
        );

      avisar(
        "Não foi possível entrar com Google",
        falhaConexao
          ? "Verifique sua conexão com a internet e tente novamente."
          : mensagem ||
              "Ocorreu um erro durante a autenticação. Tente novamente."
      );
    } finally {
      setCarregando(false);
    }
  }

  async function alterarLembrarAcesso(
    novoValor: boolean
  ) {
    setLembrarAcesso(novoValor);

    if (!novoValor) {
      try {
        await apagarCredenciais();
      } catch (error) {
        console.log(
          "ERRO AO APAGAR CREDENCIAIS:",
          error
        );
      }
    }
  }

  return (
    <SafeAreaView
      style={styles.keyboardContainer}
      edges={["top", "bottom"]}
    >
      <KeyboardAvoidingView
        style={styles.keyboardContainer}
        behavior={Platform.OS === "ios" ? "padding" : undefined}
      >
        <ScrollView
          contentContainerStyle={styles.scrollContent}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          <View style={styles.container}>
            <View style={styles.hero}>
              <Image
                source={require("../assets/login-hero.png")}
                style={styles.heroImagem}
                resizeMode="cover"
                accessibilityLabel="Livro aberto com cartões de estudo"
              />
            </View>

            <View style={styles.cabecalho}>
              <Image
                source={require("../assets/icon.png")}
                style={styles.iconeMarca}
                resizeMode="contain"
              />
              <Marca tamanho={34} />
              <Text style={styles.subtituloMarca}>
                Estude melhor com seus próprios materiais.
              </Text>
            </View>

            <View style={styles.cartao}>
              <Text style={styles.titulo}>Bem-vindo</Text>
              <Text style={styles.subtitulo}>
                Entre para continuar seus estudos.
              </Text>

              <TextInput
                style={styles.input}
                placeholder="E-mail"
                keyboardType="email-address"
                autoCapitalize="none"
                autoCorrect={false}
                value={email}
                onChangeText={setEmail}
                editable={
                  !carregando &&
                  !carregandoCredenciais
                }
              />

              <View style={styles.passwordContainer}>
                <TextInput
                  style={[styles.input, styles.passwordInput]}
                  placeholder="Senha"
                  secureTextEntry={!mostrarSenha}
                  value={senha}
                  onChangeText={setSenha}
                  editable={
                    !carregando &&
                    !carregandoCredenciais
                  }
                />

                <TouchableOpacity
                  style={styles.passwordVisibilityButton}
                  onPress={() => setMostrarSenha(!mostrarSenha)}
                  accessibilityRole="button"
                  accessibilityLabel={
                    mostrarSenha
                      ? "Ocultar senha"
                      : "Mostrar senha"
                  }
                >
                  <Icone nome={mostrarSenha ? "olho" : "olhoFechado"} tamanho={22} cor="#64748B" />
                </TouchableOpacity>
              </View>

              <TouchableOpacity
                onPress={recuperarSenha}
                disabled={carregando || carregandoCredenciais}
                accessibilityRole="button"
                style={styles.esqueciSenha}
              >
                <Text style={styles.linkLegal}>Esqueci minha senha</Text>
              </TouchableOpacity>

              {Platform.OS === "web" ? (
                <Text style={styles.lembrarDescricao}>
                  Por segurança, o navegador não salva sua senha.
                </Text>
              ) : (
                <View style={styles.lembrarContainer}>
                  <View style={styles.lembrarTextoContainer}>
                    <Text style={styles.lembrarTitulo}>
                      Lembrar meu acesso
                    </Text>

                    <Text style={styles.lembrarDescricao}>
                      Preencher e-mail e senha automaticamente neste aparelho.
                    </Text>
                  </View>

                  <Switch
                    value={lembrarAcesso}
                    onValueChange={alterarLembrarAcesso}
                    disabled={
                      carregando ||
                      carregandoCredenciais
                    }
                    trackColor={{ false: "#D1D9E6", true: "#93C5FD" }}
                    thumbColor={lembrarAcesso ? "#0754D6" : "#FFFFFF"}
                  />
                </View>
              )}

              <CaptchaTurnstile
                resetKey={captchaReset}
                onToken={(token) => {
                  captchaTokenRef.current = token;
                }}
              />

              <Botao
                titulo={
                  carregandoCredenciais
                    ? "Carregando..."
                    : carregando
                      ? "Aguarde..."
                      : "Entrar"
                }
                onPress={entrar}
                disabled={carregando || carregandoCredenciais}
              >
                {ultimoMetodo === "email" ? (
                  <View style={styles.selo}>
                    <Text style={styles.seloTexto}>Último usado</Text>
                  </View>
                ) : null}
              </Botao>

              <View style={styles.divisorContainer}>
                <View style={styles.divisor} />
                <Text style={styles.divisorTexto}>ou</Text>
                <View style={styles.divisor} />
              </View>

              <TouchableOpacity
                style={[
                  styles.botaoGoogle,
                  (carregando || carregandoCredenciais) &&
                    styles.botaoDesabilitado,
                ]}
                onPress={entrarComGoogle}
                disabled={
                  carregando ||
                  carregandoCredenciais
                }
                accessibilityRole="button"
              >
                <Image
                  source={require("../assets/google-g.png")}
                  style={styles.googleIcon}
                  resizeMode="contain"
                />
                <Text style={styles.textoBotaoGoogle}>
                  {carregando
                    ? "Conectando..."
                    : "Continuar com Google"}
                </Text>

                {ultimoMetodo === "google" ? (
                  <View style={styles.selo}>
                    <Text style={styles.seloTexto}>Último usado</Text>
                  </View>
                ) : null}
              </TouchableOpacity>

              <Botao
                variante="secundario"
                titulo="Criar minha conta"
                onPress={criarConta}
                disabled={carregando || carregandoCredenciais}
              />

              <Text style={styles.textoLegal}>
                Ao entrar ou criar sua conta, você concorda com os{" "}
                <Text
                  style={styles.linkLegal}
                  onPress={() => router.push("/termos-de-uso")}
                  accessibilityRole="link"
                >
                  Termos de Uso
                </Text>{" "}
                e com a{" "}
                <Text
                  style={styles.linkLegal}
                  onPress={() => router.push("/politica-privacidade")}
                  accessibilityRole="link"
                >
                  Política de Privacidade
                </Text>
                .
              </Text>
            </View>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  keyboardContainer: {
    flex: 1,
    backgroundColor: "#F2F6FF",
  },

  scrollContent: {
    flexGrow: 1,
    justifyContent: "center",
  },

  container: {
    width: "100%",
    maxWidth: 480,
    alignSelf: "center",
    paddingHorizontal: 24,
    paddingVertical: 28,
  },

  cabecalho: {
    alignItems: "center",
    marginBottom: 20,
  },

  iconeMarca: {
    width: 52,
    height: 52,
    borderRadius: 18,
    marginBottom: 10,
  },

  logo: {
    fontSize: 32,
    fontWeight: "800",
    color: "#0754D6",
    textAlign: "center",
    letterSpacing: -0.6,
  },

  subtituloMarca: {
    marginTop: 5,
    fontSize: 14,
    lineHeight: 20,
    color: "#64748B",
    textAlign: "center",
  },

  cartao: {
    width: "100%",
    padding: 22,
    backgroundColor: "#FFFFFF",
    borderRadius: 24,
    borderWidth: 1,
    borderColor: "#E5EDF7",
    shadowColor: "#101010",
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.08,
    shadowRadius: 20,
    elevation: 3,
  },

  titulo: {
    fontSize: 25,
    fontWeight: "800",
    color: "#111827",
    marginBottom: 5,
  },

  subtitulo: {
    fontSize: 14,
    color: "#64748B",
    marginBottom: 20,
    lineHeight: 20,
  },

  input: {
    height: 54,
    backgroundColor: "#F8FAFD",
    borderWidth: 1,
    borderColor: "#DCE5F0",
    borderRadius: 14,
    paddingHorizontal: 16,
    fontSize: 15,
    color: "#101010",
    marginBottom: 12,
  },

  passwordContainer: {
    position: "relative",
  },

  passwordInput: {
    paddingRight: 54,
  },

  passwordVisibilityButton: {
    position: "absolute",
    right: 10,
    top: 9,
    width: 32,
    height: 32,
    alignItems: "center",
    justifyContent: "center",
  },

  eyeIcon: {
    width: 20,
    height: 14,
    borderWidth: 1.5,
    borderColor: "#64748B",
    borderRadius: 10,
    alignItems: "center",
    justifyContent: "center",
  },

  eyePupil: {
    width: 5,
    height: 5,
    borderRadius: 3,
    backgroundColor: "#64748B",
  },

  eyeSlash: {
    position: "absolute",
    width: 23,
    height: 1.5,
    backgroundColor: "#64748B",
    transform: [{ rotate: "-35deg" }],
  },

  lembrarContainer: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginTop: 1,
    marginBottom: 8,
    paddingVertical: 6,
  },

  lembrarTextoContainer: {
    flex: 1,
    paddingRight: 16,
  },

  lembrarTitulo: {
    fontSize: 14,
    fontWeight: "700",
    color: "#243B53",
  },

  lembrarDescricao: {
    marginTop: 3,
    fontSize: 11,
    lineHeight: 15,
    color: "#718096",
  },

  botao: {
    minHeight: 54,
    backgroundColor: "#0754D6",
    borderRadius: 15,
    paddingHorizontal: 16,
    alignItems: "center",
    justifyContent: "center",
    marginTop: 7,
    shadowColor: "#0754D6",
    shadowOffset: { width: 0, height: 5 },
    shadowOpacity: 0.2,
    shadowRadius: 9,
    elevation: 2,
  },

  botaoDesabilitado: {
    opacity: 0.7,
  },

  textoBotao: {
    color: "#FFFFFF",
    fontSize: 16,
    fontWeight: "800",
  },

  divisorContainer: {
    flexDirection: "row",
    alignItems: "center",
    gap: 14,
    marginTop: 17,
    marginBottom: 4,
  },

  divisor: {
    flex: 1,
    height: 1,
    backgroundColor: "#E2E8F0",
  },

  divisorTexto: {
    color: "#8291A5",
    fontSize: 13,
  },

  botaoGoogle: {
    minHeight: 52,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#FFFFFF",
    borderWidth: 1,
    borderColor: "#DCE5F0",
    borderRadius: 14,
    paddingHorizontal: 15,
    marginTop: 8,
  },

  googleIcon: {
    width: 20,
    height: 20,
    marginRight: 10,
  },

  textoBotaoGoogle: {
    color: "#243B53",
    fontSize: 14,
    fontWeight: "700",
  },

  hero: {
    width: "100%",
    aspectRatio: 1080 / 560,
    borderRadius: 24,
    overflow: "hidden",
    marginBottom: 18,
    backgroundColor: "#101010",
  },

  heroImagem: {
    width: "100%",
    height: "100%",
  },

  selo: {
    position: "absolute",
    top: -10,
    right: 14,
    backgroundColor: "#E8F1FF",
    borderColor: "#6690E3",
    borderWidth: 1,
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 2,
  },

  seloTexto: {
    fontSize: 11,
    fontWeight: "800",
    color: "#101010",
  },

  botaoSecundario: {
    minHeight: 48,
    alignItems: "center",
    justifyContent: "center",
    marginTop: 7,
  },

  esqueciSenha: {
    alignSelf: "flex-end",
    paddingVertical: 6,
    marginBottom: 4,
  },

  textoLegal: {
    marginTop: 16,
    fontSize: 12,
    lineHeight: 18,
    color: "#64748B",
    textAlign: "center",
  },

  linkLegal: {
    color: "#0754D6",
    fontWeight: "700",
    textDecorationLine: "underline",
  },

  textoBotaoSecundario: {
    color: "#0754D6",
    fontSize: 14,
    fontWeight: "800",
  },
});
