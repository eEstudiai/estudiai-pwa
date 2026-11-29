# EstudaIA - Roadmap e controle de portabilidade (Web -> Play Store)

Ultima atualizacao: 2026-11-28

Objetivo: tudo que for feito na versao web (PWA) deve ser levado tambem ao app
Android (Play Store). Este arquivo lista o roadmap, o que ja foi feito e o que
precisa ser revisado/portado para o app nativo.

## Como as mudancas chegam ao Android

- Mudancas de servidor (Edge Functions, migrations, RLS, limites): valem para
  web e Android imediatamente apos deploy/aplicacao no Supabase.
- Mudancas de tela (arquivos em app/ e components/): so chegam ao Android com
  uma NOVA VERSAO do app na Play Store (nao ha expo-updates no package.json).
  Agrupar as melhorias e gerar um novo build.
- Pagamento: na web o Plus e vendido via Mercado Pago. No app da Play Store,
  assinatura digital deve usar Google Play Billing (ja existem
  verify-google-play-subscription e google-play-rtdn). NAO oferecer Mercado
  Pago dentro do app Android.

## Roadmap oficial (proximas atualizacoes)

Fase 1 - Refinamentos
- [x] Avisos/erros visiveis na web (avisar() + AvisoGlobal) em biblioteca,
      mapa, resumo, simulado e resultado do simulado
- [x] (erros de PDF em biblioteca/[id] e Historico/[id] agora visiveis na web) [ ] Mensagens de carregamento/erro mais claras; feedback de falha de
      upload/conexao
- [x] Melhorar apresentacao do Historico (2026-11-28: cartao novo - pergunta como titulo com miniatura da foto, resposta com a 1a frase em destaque, data relativa, selos de pagina (azul) e confianca (ambar se < 70%), cartao inteiro tocavel, grupos Hoje/Ontem/Esta semana/mes; antes, desempenho feito - carrega 15 questoes por vez com "Carregar mais"/rolagem, URLs das imagens em lote numa unica chamada, contador vem do total no banco; sem SQL/deploy; testar no Android apos o proximo build)
- [x] Revisao de textos e pequenos ajustes visuais (2026-11-28: telas revisadas, Alert.alert -> avisar na web, textos Sobre/Resumo/Ajustes/Inicio, Historico sem pagina duplicada na lista e no detalhe, flashcards com "sem limite" na conta ilimitada, links de Termos/Privacidade no login)
- [x] Comunicacao/branding do e-mail de confirmacao (2026-11-28, painel Supabase: modelos "Confirm sign up" e "Reset password" com visual EstudaIA, botao e links de Termos/Privacidade; o corpo do Reset password estava com texto de convite). Pendente: remetente proprio (SMTP) e testar com um cadastro real

Fase 2 - Desempenho e erros
- [x] (1a versao no Historico: simulados) Painel de desempenho e progresso (acertos, erros, aproveitamento,
      evolucao, desempenho por assunto, atividades recentes)
- [x] (1a versao: pratica sem salvar resultado) Revisar meus erros (refazer questoes erradas; exercicios focados)
- [x] (1a versao: por apostila e paginas dos erros; sem "assunto" por IA) Painel de recomendacoes "Estudar agora" no Historico: reler a pagina, simulado dos meus erros (abre com foco ligado)

Fase 3 - Simulado
- [x] Simulado 2.0:
      [x] dificuldade (misto/facil/media/dificil) e foco nos meus erros
          (generate-quiz usa difficulty e focusErrors; PRECISA DE DEPLOY)
      [x] cronometro ao responder (pode esconder) e tempo total/media no resultado (so tela; tempo nao e salvo no banco)
      [x] escolher assuntos da apostila (2026-11-28): botao "Escolher assuntos" na tela do simulado; a IA lista os assuntos uma vez (funcao list-material-topics, guardados em material_topics, nao gasta limite) e o aluno marca ate 10; generate-quiz recebe topics. PRECISA DE: SQL 20261128000500_material_topics.sql e deploy de list-material-topics e generate-quiz. Testado na web (2026-11-28): com as paginas enviadas junto, 5 de 5 questoes ficaram dentro dos assuntos marcados (sem as paginas, 5 de 10 saiam do tema). Custo medido de um simulado de 10 questoes: ~US$ 0,012 (32,5 mil tokens de entrada, 2,4 mil de saida). Nao precisou de segunda chamada de checagem. Android: tela nova, precisa de build.
- [x] (servidor: generate-quiz passa as ultimas 80 perguntas da apostila e pede questoes novas; PRECISA DE DEPLOY) Simulados sem repeticao excessiva (evitar perguntas ja usadas; ampliar
      cobertura dos assuntos da apostila)

Fase 4 - Mapa Mental
- [x] Indice/navegacao rapida pelos topicos principais (manter modelo
      expansivel aprovado)
- [x] (1a versao: pontos do topico, abrir PDF na pagina, atalhos para resumo e simulado; falta gerar questoes/explicacao so do topico com IA) "Estudar este topico" (resumo, explicacao ou questoes do assunto)

Fase 5 - Fonte e confianca
- [x] Camera no celular (web/iOS): usa a camera nativa do aparelho (foco, zoom, flash, alta resolucao); desktop segue com camera do navegador. Android app ja usa camera nativa
- [x] Resultado da questao: explicacao recolhida ("Ver explicacao completa"), etapas durante a analise, imagem sem faixa cinza, nome da apostila legivel
- [x] Foto ilegivel: aviso com dica, botao "Tirar outra foto" e uso devolvido (answer-question usa refund_feature_usage)
- [x] Foto da questao ja fica visivel acima do resultado (miniatura separada nao necessaria)
- [x] Fonte da resposta (apostila, pagina e botao "Abrir PDF na pagina N" em questao e historico; trecho exato fica para depois)
- [x] Questao digitada: campo de texto na tela de Questao ("Ou digite uma pergunta");
      app envia typedQuestion para answer-question (pula a leitura da foto, mesmo
      limite de questoes, aparece no Historico como "SUA PERGUNTA").
      PRECISA DE DEPLOY da answer-question. Pendente: escolher qual apostila usar
      (hoje usa todas) e testar duvidas abertas (nao so questoes de alternativas).

Fase 5b - Perguntar a apostila
- [x] "Perguntar a apostila" (4o item de Ferramentas de IA em biblioteca/[id]):
      tela biblioteca/perguntar/[id] envia typedQuestion + materialId para
      answer-question, que responde so com aquela apostila (PRECISA DE DEPLOY).
      Conta no limite de questoes. Resolve "escolher qual apostila usar".

Fase 6 - Novos recursos
- [x] Flashcards com repeticao espacada (Fase 1): 5o item de Ferramentas de IA
      em biblioteca/[id] -> telas biblioteca/flashcards/[id] (criar 10/20
      cartoes, foco nos meus erros, resumo para revisar) e
      biblioteca/flashcards/estudar/[id] (virar, Errei/Dificil/Bom/Facil com
      proxima data, resumo final). Cartao mostra so a referencia em texto
      (apostila + pagina), sem botao de PDF. Agendamento no app
      (services/flashcards.ts): errei=amanha, dificil=2d, bom=4d e dobra,
      facil=7d e x2,8.
      LIMITES (aprovados 2026-11-28): Gratuito 1 pacote de 10 cartoes; Plus 20
      pacotes por periodo, ate 30 cartoes (10/20/30). Contador proprio, separado
      do simulado: tabela flashcard_usage + plan_limits.flashcard_pack_limit /
      flashcard_max_cards; funcoes consume/complete/refund_flashcard_usage e
      get_my_flashcard_usage (SQL 20261128000300_flashcard_limits.sql). Custo
      estimado ~US$0,01-0,03 por pacote (gpt-5.6-luna) - conferir no painel da OpenAI.
      Uso de flashcards ja aparece na tela do Plus (plus.web.tsx e plus.tsx).
      PRECISA DE: SQL 20261128000200_flashcards.sql (rodado) e
      20261128000300_flashcard_limits.sql, deploy de generate-flashcards
      e generate-quiz (filtro por apostila).
      Android: servidor/SQL ja servem; telas precisam de novo build.
      Fase 2 (feita): card "Revisar hoje" no Inicio (aparece so com cartoes
      vencidos, soma todas as apostilas) -> biblioteca/flashcards/estudar/todas.
      Fase 3 (feita): tela biblioteca/flashcards/gerenciar/[id] (editar/excluir
      cartao e pacote, confirmacao na propria tela) e botao "Criar flashcard
      desta questao" no Historico (pacote "Meus cartoes", sem custo de IA, limite
      de seguranca de 2000 cartoes por conta). Excluir pacote NAO devolve o
      limite de pacotes. PRECISA DE SQL 20261128000400_flashcard_manual.sql
      (funcoes create_manual_flashcard e update_flashcard_text).
      Corrigido: Home piscava "Carregando/IA indisponivel" ao voltar da revisao
      geral (usava replace; agora volta com voltar("/")).
- [x] generate-quiz: busca restrita a apostila escolhida (vector store e
      compartilhado entre apostilas; usa o atributo material_id como na
      answer-question). Resumo e mapa mental ganharam o mesmo filtro (2026-11-28; PRECISA DE DEPLOY de generate-summary e generate-mindmap).
- [ ] Plano de estudos personalizado (data da prova, tempo, dificuldades)

Para avaliar (pedidos do dono, 2026-11-28)
- [x] (1a versao: so perguntas DIGITADAS, texto igual ignorando maiusculas/acentos/pontuacao; resposta confirmada; PRECISA DE DEPLOY da answer-question; decidido manter assim: sem perguntas por foto e sem semelhanca por embeddings) Pergunta repetida sem gastar credito: antes de chamar a IA, verificar se o
      usuario ja fez a mesma pergunta (mesma apostila/escopo). Se sim, mostrar a
      resposta salva (com pagina e fonte) e NAO consumir o limite; oferecer
      "Responder de novo" (ai sim consome). A verificar:
      * igualdade exata do texto normalizado (minusculas, sem acento/pontuacao)
        e/ou semelhanca por embeddings (mais caro, pega perguntas parecidas);
      * perguntas por foto: so da para comparar depois de ler a imagem (a leitura
        e a parte barata); comparar o texto transcrito;
      * invalidar/ignorar respostas salvas quando a apostila for trocada ou
        reprocessada; guardar escopo (apostila x todas);
      * onde fica: answer-question (antes de consume_feature_usage) consultando
        questions/answers do usuario; tela mostra aviso "Voce ja perguntou isso".
- [x] (feito: ate 10 por envio, sequencial, progresso "Enviando 2 de 5", para ao atingir o limite do plano; falta testar) Biblioteca: selecionar VARIOS PDFs de uma vez. A verificar:
      * seletor com multiplos arquivos (expo-document-picker multiple:true e
        <input multiple> na web) e envio um a um com progresso por arquivo;
      * respeitar o limite de apostilas do plano (Free 1 / Plus 10, conta
        criacoes): avisar quantos cabem e enviar so ate o limite;
      * chamar process-material para cada arquivo (sequencial, para nao estourar
        tempo/custo) e mostrar status "Enviando 2 de 5";
      * conferir tamanho maximo por arquivo do bucket study-materials.

Futuro
- [ ] Resumo em audio, novos formatos de material, gamificacao/conquistas
- [ ] Cache/reutilizacao de conteudo gerado para reduzir custo da API OpenAI

## Ja feito na web (revisar no Android)

Servidor (ja vale para Android):
- Limite de apostilas conta CRIACOES (tabela material_creations); excluir nao
  devolve o limite. Free: total; Plus: por periodo de assinatura.
- Endurecimento de seguranca: sem escrita direta em materials; bucket
  study-materials com limite de tamanho e tipos permitidos; grants revisados.
- Limites: Free 1 apostila/5 questoes/1 resumo/1 simulado/1 mapa;
  Plus 10/50/10/10/5.

Telas (precisam de novo build do Android):
- avisar(): no Android usa Alert nativo (ok). Em 2026-11-28 os avisos de
  erro/permissao de app/questao.tsx e o aviso de biblioteca/[id].tsx passaram a
  usar avisar() (antes eram silenciosos ou window.alert na web). As confirmacoes
  com botoes (excluir, sair, preparar) ja tinham ramo web com window.confirm.
  Ainda usam Alert.alert direto, so relevantes no celular: app/index.tsx (botao
  voltar), app/plus.tsx e componentes de notificacao. Wrappers com window.alert
  proprios em login.tsx e MercadoPagoPlusCard.tsx continuam (funcionam).
- Biblioteca: envio de PDF agora aceita File do navegador e chama
  process-material apos criar a apostila (commit 26b51ad). CONFERIR no Android
  que o envio por URI continua funcionando e que o processamento ocorre.
- Aviso de limite de apostilas na biblioteca (banner).
- Pagina de callback de e-mail (PKCE): mensagem "Quase la!" - fluxo web.

Somente web (nao portar):
- Formulario de cartao Mercado Pago (Card Payment Brick) e plus.web.tsx.
- Ajustes de iOS/PWA em public/index.html.

## Pendencias externas

- Pagamento com cartao na web: aguardando relatos (erro CC_VAL_433 visto com
  cartao do proprio vendedor). Logs: Supabase > Edge Functions >
  mercadopago-plus > Logs.
- Primeira renovacao real do Plus: ~2026-12-27.
- Backup privado: migrations em estudiai-backend-backup (branch
  mercadopago-sandbox).

- Flashcards: carta no formato de baralho (retrato 5:7, tamanho fixo, texto longo rola dentro) com efeito de virar em 3D, via `components/CartaVirando.tsx`. Sem SQL/deploy. Testado no iPhone (web); no Android usa driver nativo, testar apos o proximo build.
- Contas sem limite (admin_unlimited_access): get_my_usage_status e get_my_material_usage agora devolvem remaining=999 para elas (SQL rodado; originais renomeados para *_base, que nao devem ser apagadas). plus.web.tsx mostra "sem limite" quando remaining >= 999. plus.tsx (Android) nao mostra "restantes"; ao incluir, tratar 999 do mesmo jeito.
- Hub de flashcards recarrega o resumo ("Revisao de hoje") ao terminar de criar o pacote.

## Textos legais (2026-11-28)
- Login/cadastro com aviso e links para Termos de Uso e Política de Privacidade; as duas páginas abrem sem login.
- Termos: nova seção 12 (Plano Plus, cobrança recorrente, cancelamento, desistência de 7 dias do CDC, Google Play).
- Privacidade: flashcards, dados de assinatura, push, login Google; prestadores Mercado Pago, Google e Expo.
- Pendente: revisão por advogado antes de publicar na Google Play.
- [x] Recuperar senha (2026-11-28, web): link "Esqueci minha senha" no login (resetPasswordForEmail) + tela /redefinir-senha (troca o code PKCE por sessao e chama updateUser). Mudou para CODIGO numerico (8 digitos) no e-mail, digitado na tela /redefinir-senha: no iPhone o link abria no Safari, sem a sessao do PWA instalado (PKCE). Testado no iPhone: e-mail com codigo chegou e o codigo foi aceito. O link continua como alternativa no mesmo navegador. Android: precisa de build e de adicionar estudiai://** em Authentication > URL Configuration > Redirect URLs no Supabase (hoje so ha https://eestudiai.github.io/estudiai-pwa/**). Testar de ponta a ponta apos o push.
