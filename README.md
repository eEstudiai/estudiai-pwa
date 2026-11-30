# EstudaIA

Assistente de estudos com IA para concurseiros e estudantes: o aluno envia suas próprias apostilas (PDF) e o app gera **resumos, flashcards, mapas mentais e simulados**, responde dúvidas citando a página de referência e ainda resolve questões fotografadas.

- 🌐 **Web (PWA):** https://eestudiai.github.io/estudiai-pwa
- 📱 **Android:** [Google Play](https://play.google.com/store/apps/details?id=com.estudiai.app)
- 📄 [Termos de Uso](https://estudiai.com.br/termos-de-uso.html) · [Política de Privacidade](https://estudiai.com.br/politica-de-privacidade.html)

## Principais recursos

- Biblioteca de apostilas com processamento de PDF por tópicos
- Resumos, flashcards, mapas mentais e simulados gerados a partir do material do aluno
- Perguntas e respostas com fonte (página de referência) e regra de segurança: se a apostila não sustentar a resposta, o app diz que não foi possível confirmar
- Foto de questão com leitura por IA
- Histórico e revisão de erros
- Plano **Plus** com pagamento recorrente (Mercado Pago na web e Google Play no Android)
- Recuperação de senha por código de 6 dígitos e e-mails transacionais personalizados

## Tecnologias

| Camada | Stack |
| --- | --- |
| App | React Native 0.88 + Expo 58 + Expo Router (TypeScript), a mesma base para Android e PWA (react-native-web) |
| Back-end | Supabase: Auth (PKCE), Postgres com RLS, Storage e Edge Functions (Deno) |
| IA | API da OpenAI chamada somente pelo back-end (a chave nunca vai para o app) |
| Pagamentos | Mercado Pago (web) e Google Play Billing (Android), com webhooks e verificação no servidor |
| Deploy | GitHub Actions + GitHub Pages (web); EAS Build + Google Play (Android) |

## Arquitetura em resumo

```
App (Expo / PWA) ──► Supabase Auth + Postgres (RLS)
        │
        └──► Edge Functions ──► OpenAI (resumo, quiz, flashcards, respostas)
                    └────────► Mercado Pago / Google Play (assinaturas e webhooks)
```

As funções ficam em `supabase/functions` (por exemplo `generate-summary`, `generate-quiz`, `answer-question`, `mercadopago-plus-webhook`) e o esquema do banco em `supabase/migrations`.

## Como rodar

1. Instale o Node.js LTS.
2. `npm install`
3. Copie `.env.example` para `.env` e preencha `EXPO_PUBLIC_SUPABASE_URL` e `EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY` com os dados do seu projeto Supabase.
4. `npx expo start` (ou `npm run build:web` para gerar a versão web).

> A `OPENAI_API_KEY` e demais segredos ficam apenas nos *secrets* das Edge Functions do Supabase, nunca no código do app.

## Decisões de projeto

- **Segurança e LGPD:** autenticação com PKCE, políticas RLS, exclusão de conta pelo próprio app e documentos legais publicados.
- **Custo de IA:** limites de uso por plano e por período de cobrança, controlados no servidor.
- **Experiência:** confirmações próprias do app (modal no web e alerta nativo no celular) e mensagens de erro em português.

## Roteiro

Acompanhe o que está pronto e o que vem a seguir em [`docs/ROADMAP.md`](docs/ROADMAP.md).

## Autor

**Diego Josias**, profissional de TI (suporte e análise de dados) que construiu o produto de ponta a ponta: ideia, desenvolvimento, pagamentos, publicação e documentos legais.
[LinkedIn](https://www.linkedin.com/in/diego-josias)
