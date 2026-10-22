# Atendimento WhatsApp (Cloud API oficial da Meta)

Módulo `packages/mod-canais` (schema `canais`) e tela `/plataforma/atendimento`. Só a **WhatsApp Cloud API
oficial** — Baileys e Evolution API foram recusados. O envio usa HTTP direto (`fetch`) na Graph API
(`ClienteCloudApi`, versão `v23.0` em `meta.ts`), sem SDK de terceiros.

## O que existe

| Parte | Onde | Comportamento |
| --- | --- | --- |
| Webhook | `GET/POST /canais/whatsapp/webhook` (`apps/api/src/servidor.ts`) | GET devolve `hub.challenge` se `hub.verify_token` conferir. POST valida `X-Hub-Signature-256` (HMAC-SHA256 do **corpo bruto** com o app secret, comparação em tempo constante) antes de ler o JSON. Sem sessão; só assinatura. |
| Roteamento | `canais.roteamento` | `phone_number_id` → tenant/canal. Leitura do webhook com política RLS própria; gravação só pelo tenant. Número de outra instalação é recusado. |
| Idempotência | `servico.ts` | Mensagem por `wamid` (repetida não duplica conversa, mensagem nem evento). Status por (`wamid`, status). Envio por chave. |
| Status | `regras.ts` → `aplicarStatus` | `enviado < entregue < lido`; fora de ordem não regride; `failed` não desfaz entrega confirmada; status que chega antes do `wamid` fica guardado e é aplicado depois. |
| Conversas | `servico.ts` | Uma conversa aberta por contato + número; protocolo `ATD-AAAA-NNNNNN`; estados `bot`, `na_fila`, `em_atendimento`, `aguardando_cliente`, `encerrada`; responsável; transferência entre atendentes e empresas; SLA de primeira resposta; histórico. Mensagem nova depois de encerrada abre outro protocolo. |
| Cliente 360 | `catalogo.ts` | O contato é ligado a `pessoaId` pela ferramenta `pessoas_identificar_cliente` (telefone E.164), só com resultado único. |
| Janela de 24 h | `regras.ts`, `servico.ts` | Dentro: texto livre. Fora: só template **aprovado**, com o número certo de variáveis. Conferido ao enfileirar e de novo ao enviar. |
| Mensagem ativa | `atendimento.ts` → `verificarAtivo` | Template de **marketing**: exige pessoa identificada, sem descadastro, consentimento (`marketing_proprio` se a pessoa tem vínculo com a empresa; senão `compartilhamento_grupo`) e o limite de contato do grupo (4 em 30 dias, 48 h entre contatos) — tanto o histórico do atendimento quanto a ferramenta `crm_pode_contatar`. |
| Fila de saída | `servico.ts`, `atendimento.ts` | `pendente → enviando → enviado → entregue → lido` ou `falhou`. Erro temporário (5xx, 429, códigos de limite da Meta) tenta de novo em 30 s, 2 min, 10 min, 30 min e 2 h; depois, `falhou`. Reprocesso manual (`canais.supervisionar`) grava quem e quando. Sem token no ambiente, nada sai: o envio falha com "Canal não configurado". |
| Bot | `bot.ts` | Rota `atendimento_whatsapp` do Cérebro (moderada). O modelo pode pedir ferramentas **só de leitura** (`imobiliaria_buscar_imoveis`, `otica_status_os`, `oportunidades_listar_novas`, `oportunidades_resumir`, `canais_status_protocolo`) com as permissões do "agente atendente" (`imobiliaria.ler`, `otica.ler`, `oportunidades.ler`, `canais.ler`). Resposta bloqueada, com `exigeAprovacao`, pedido de ação ("HUMANO") ou ferramenta fora da lista → fila humana (com sugestão para a pessoa revisar quando houver). Sem IA: tudo na fila humana. |
| Pedido de humano | `regras.ts` → `pedidoHumano` | "quero falar com um atendente" etc. transfere sem chamar a IA e informa o protocolo. |
| Áudio e imagem | `atendimento.ts` | Áudio é transcrito (`ServicosIA.transcrever`) quando `IA_TRANSCRICAO_URL` existe e o canal tem token; senão vai para a fila. Imagem/documento: só a referência da mídia (id), nunca para a IA. |
| Ferramentas de agente | `index.ts` | `canais_enviar_resposta` (texto dentro da janela, `canais.atender`, efeito colateral) e `canais_status_protocolo` (sem mensagens nem telefone). |
| Eventos | `index.ts` | `canais.mensagem.recebida`, `canais.atendimento.encerrado`, `canais.contato.optout` — só ids. |

## LGPD

- Mensagens são dado pessoal. A lista de conversas mostra só os 4 últimos dígitos; o conteúdo só aparece ao abrir
  a conversa, e **cada abertura grava quem leu e quando** (`conversas.leituras`, para a supervisão).
- **Retenção** configurável (padrão 180 dias, mínimo 30): conversas encerradas há mais tempo perdem o conteúdo das
  mensagens, telefone e nome (botão "Aplicar retenção agora"; `canais.configuracao.expurgar`). Ficam só metadados.
- Nada de conteúdo em log: eventos levam ids; o webhook registra só o código de status; as rotas do webhook usam
  `logLevel: "warn"` para a URL da verificação (com o token) não ir para o log de requisições. `mascararTelefone` e
  `mascararTexto` existem para qualquer log futuro.
- **Receita oftalmológica**: texto que parece receita (OD/OE, esférico, cilíndrico, eixo, graus, "receita" + óculos/
  lente) e imagem/documento recebidos num número de ótica são marcados `sensivel: "saude"`: ficam só na conversa,
  não vão para a IA, para eventos nem para ferramentas de outros módulos; a conversa vai para atendimento humano. O
  schema recusa registro do tipo `receita*`. A detecção é heurística — veja os limites.
- **Descadastro**: "parar", "sair", "stop", "cancelar", "descadastrar", "não quero mais" registram o opt-out no
  atendimento (chave derivada do telefone, sem o número), publicam `canais.contato.optout` e a API revoga
  `marketing_proprio` e `compartilhamento_grupo` em `core.consentimentos` pelo próprio procedimento do core. O cliente
  recebe uma confirmação (dentro da janela, é resposta, não mensagem ativa).

## Permissões e perfis

| Permissão | Para quê |
| --- | --- |
| `canais.ler` | Caixa de entrada, abrir conversa (auditada), envios |
| `canais.atender` | Assumir, responder, transferir, encerrar, nota interna |
| `canais.supervisionar` | Agir em conversa de outro responsável, ver leituras, reprocessar envio falho, processar fila |
| `canais.configurar` | Números, templates, retenção e SLA |

Perfil novo **"atendente"** (`canais.ler` + `canais.atender`). Operação também atende; o administrador tem as quatro.

## Como configurar no Meta Business

1. **Conta e app.** No [Meta for Developers](https://developers.facebook.com/), crie um app do tipo *Business* ligado
   ao Business Manager do grupo e adicione o produto **WhatsApp**. Cada empresa (imobiliária, cada ótica,
   construtora) pode ter seu número na mesma WABA (conta do WhatsApp Business) ou em WABAs separadas.
2. **Número.** Em *WhatsApp → API Setup*, adicione e verifique cada número (SMS/ligação). Anote o
   **phone_number_id** (não é o telefone) de cada um. O número não pode estar ativo no app WhatsApp comum.
3. **Token.** Crie um *System User* no Business Manager com acesso aos ativos do WhatsApp e gere um **token
   permanente** com `whatsapp_business_messaging` e `whatsapp_business_management`. Guarde no **Secret Manager** e
   monte no Cloud Run como variável `WHATSAPP_TOKEN_<EMPRESA>` (ex.: `WHATSAPP_TOKEN_OTICA_CENTRO`). Um token pode
   servir vários números; nesse caso use a mesma referência.
4. **App secret.** Em *App settings → Basic*, copie o **App Secret** para o Secret Manager como
   `WHATSAPP_APP_SECRET`. Sem ele o webhook responde 503 e nada é aceito.
5. **Webhook.** Em *WhatsApp → Configuration*, informe a URL `https://<domínio>/canais/whatsapp/webhook` e um token
   de verificação aleatório, também guardado como `WHATSAPP_VERIFY_TOKEN`. Assine o campo **messages**.
6. **Na plataforma** (`/plataforma/atendimento` → *Números e templates*, permissão `canais.configurar`): cadastre cada
   número com empresa, `phone_number_id` e o **nome** da variável do token (nunca o token). O número aparece
   "Configurado" quando a variável e o app secret existem no servidor.
7. **Templates.** Crie e aprove os templates no *WhatsApp Manager* (categoria, idioma, corpo com `{{1}}`…). Depois
   cadastre na plataforma com o mesmo nome, idioma, categoria e corpo e marque a situação como aprovado. A
   plataforma não consulta a Meta para isso (limite abaixo).
8. **Persistência.** Em produção use `GRUPO_REPOSITORIO=postgres` (migration `packages/mod-canais/migrations`,
   copiada pela imagem). Sem banco a tela mostra **dados de exemplo identificados** (`CANAIS_EXEMPLO=0` desliga) e
   nada sobrevive ao reinício.
9. **IA (opcional).** Com provedor configurado (`configPorAmbiente`) e o bot ligado no número, o bot responde
   primeiro. Moderação (`IA_GUARDA_URL`) e transcrição (`IA_TRANSCRICAO_URL`) seguem `docs/IA-LOCAL.md`.

Variáveis: `WHATSAPP_APP_SECRET`, `WHATSAPP_VERIFY_TOKEN`, `WHATSAPP_TOKEN_<EMPRESA>` (uma por token),
`CANAIS_EXEMPLO`. Nenhuma vai para o banco ou para o navegador.

## Limites, tarifas e pendências (a confirmar)

- **Tarifas**: a Meta cobra por mensagem de template entregue, com preço por categoria (marketing, utilidade,
  autenticação) e país; respostas de serviço dentro da janela de 24 h têm regras próprias. Os valores e as regras
  mudam com frequência — **confirmar na página de preços da Meta antes de ativar campanhas**. Nada aqui calcula custo.
- **Limites de envio da Meta** (tier de mensagens iniciadas pela empresa por 24 h, qualidade do número, limite de
  vazão por número): a plataforma não lê esses limites; um 429/131048 vira nova tentativa com espera.
- O cadastro de template é manual (espelho do aprovado). Sincronizar com a API de templates fica para depois.
- A janela é calculada pela última mensagem recebida; mensagens de anúncio clicado (janela de 72 h) não são tratadas.
- O processamento do webhook é síncrono (registra, decide e tenta enviar antes de responder 200). Para muito volume,
  mover para fila (Cloud Tasks/NATS) mantendo a idempotência por `wamid`.
- A detecção de receita/dado de saúde é heurística; a supervisão deve tratar casos não marcados.
- Retentativas automáticas rodam a cada webhook recebido e na rodada horária `/agentes/rodar` (só o tenant do site
  padrão). Um envio "enviando" abandonado por queda do processo volta à fila após 5 min — pode haver reenvio raro.
- A revogação no `core.consentimentos` precisa do banco do core; no modo em memória o opt-out vale só no atendimento.
- Download de mídia além do áudio para transcrição, envio de mídia, botões interativos e listas: não implementados.
