# IA embarcada no WhatsApp (atendimento e vendas) para SaaS de gestão — grupo imobiliária / óticas / construtora (Brasil, out/2026)

> Notas de pesquisa (escritas em pt-BR; nomes de produtos/termos técnicos em inglês). Data de corte: 21/10/2026. Vários números de preço vêm de BSPs/blogs que dizem citar a rate card da Meta; a rate card oficial (CSV/PDF) não pôde ser aberta diretamente — ver Gaps.

## 1. WhatsApp Business Platform (Cloud API) em 2026: preço no Brasil, limites, templates, Flows, catálogo, pagamentos, Business AI, fim do On-Premises

### Takeaway
O modelo é cobrança por mensagem entregue (desde 01/07/2025), e 01/10/2026 encerrou o "almoço grátis": mensagens de serviço (texto livre dentro da janela de 24h) e utility dentro da janela passaram a ser cobradas, com 1.000 mensagens de serviço grátis por número/mês. No Brasil, a referência é ~US$ 0,0625 (marketing) e ~US$ 0,0068 (utility/authentication/service) por mensagem (≈ R$ 0,32 e R$ 0,035), e o faturamento em BRL é obrigatório até 30/06/2027.

### Cited Findings
**Modelo de preço (oficial Meta)**
- Cobrança por mensagem entregue (não enviada), desde 01/07/2025; mensagens do usuário para a empresa são grátis; preço depende da categoria e do código de país do destinatário — [Meta – Pricing](https://developers.facebook.com/documentation/business-messaging/whatsapp/pricing)
- Categorias: Marketing, Utility, Authentication (templates) e Service + "Meta Business Agent" (não template, só resposta). Meta Business Agent adicionado em 01/07/2026 — [Meta – Pricing](https://developers.facebook.com/documentation/business-messaging/whatsapp/pricing)
- Service era grátis desde 01/11/2024; **a partir de 01/10/2026 cada número tem 1.000 mensagens de serviço grátis/mês** (sem rollover); acima disso, cobradas (webhook muda de `free_customer_service` para `regular`) — [Meta – Pricing](https://developers.facebook.com/documentation/business-messaging/whatsapp/pricing)
- Utility dentro da janela de atendimento (CSW) era grátis desde 01/07/2025 e **passou a ser cobrada em 01/10/2026** — [Meta – Pricing](https://developers.facebook.com/documentation/business-messaging/whatsapp/pricing)
- Free Entry Point (FEP): aberto por resposta a anúncio Click-to-WhatsApp (Android/iOS), dura até **7 dias**; marketing, utility, authentication e service grátis no período (Meta Business Agent continua cobrado) — [Meta – Pricing](https://developers.facebook.com/documentation/business-messaging/whatsapp/pricing)
- Volume tiers (descontos) só para utility e authentication, agregados por business portfolio, reset mensal; service não tem tiers — [Meta – Pricing](https://developers.facebook.com/documentation/business-messaging/whatsapp/pricing); [Whapi.Cloud](https://whapi.cloud/blog/pt/how-to-calculate-whatsapp-api-bill-after-october-1-2026-with-examples)
- **Faturamento em BRL**: localização Brasil começou em 01/07/2026; desde 16/07/2026 é possível criar contas de mensageria em BRL; contas não-BRL devem migrar até 30/06/2027; a partir de 01/07/2027 a Meta para de entregar mensagens de contas não-BRL de clientes elegíveis — [Meta – Pricing](https://developers.facebook.com/documentation/business-messaging/whatsapp/pricing)
- Necessário cadastrar meio de pagamento no Billing Hub até 30/09/2026; senão a Meta suspende entrega de mensagens de serviço a partir de 01/10 — [SleekFlow](https://sleekflow.io/en-sg/blog/meta-business-agent-pricing-changes-2026); [Whautomate](https://whautomate.com/whatsapp-business-api-pricing-brazil)

**Tarifas Brasil (+55)**
- Página oficial da Meta indica (rodapé) utility/authentication no Brasil a **0,68 ¢ por mensagem** (US$ 0,0068) — [Meta – Pricing](https://developers.facebook.com/documentation/business-messaging/whatsapp/pricing)
- Marketing Brasil **US$ 0,0625**; utility **US$ 0,0068** (tabela de jul/2026, atribuída às rate cards da Meta) — [Blueticks](https://blueticks.co/blog/whatsapp-business-pricing-marketing-messages-2026)
- Em BRL (vigência 01/10/2026, "aproximação" a partir da rate card USD): marketing **R$ 0,3217**; utility **R$ 0,0350**; authentication **R$ 0,0350**; service **R$ 0,0350** após 1.000 grátis/número/mês — [Whautomate](https://whautomate.com/whatsapp-business-api-pricing-brazil)
- Exemplo de conta (1 número BR): 2.000 marketing + 3.000 utility + 5.000 auth + 2.500 service ≈ US$ 114,60 Meta + markup BSP (~15%) — [Whapi.Cloud](https://whapi.cloud/blog/pt/how-to-calculate-whatsapp-api-bill-after-october-1-2026-with-examples) (o artigo usa US$ 0,025 como marketing "ilustrativo", divergente dos US$ 0,0625 acima)
- Fonte conflitante/antiga: Hyperleap cita marketing ~R$ 0,39, utility ~R$ 0,08, auth ~R$ 0,0945 e service grátis, mas com cálculo interno inconsistente — [Hyperleap](https://hyperleap.ai/whatsapp-pricing-calculator-brazil) (tratar como desatualizado)

**Limites de envio**
- Desde 07/10/2025 os limites são por **business portfolio** (todos os números compartilham); portfolio novo começa em 250; tiers 250 / 2.000 / 10.000 / 100.000 / UNLIMITED (destinatários únicos em 24h fora da janela); escalonamento automático exige usar ≥ 50% do limite nos últimos 7 dias com boa qualidade, aplicado em 6h; estado "Flagged" eliminado; parâmetros por telefone no webhook removidos em fev/2026 — [Meta – Messaging limits changes](https://developers.facebook.com/documentation/business-messaging/whatsapp/upcoming-messaging-limits-changes/)
- Throughput de 1.000 msg/s requer portfolio UNLIMITED e ≥ 100K usuários únicos fora da janela em 24h — [Meta – Messaging limits changes](https://developers.facebook.com/documentation/business-messaging/whatsapp/upcoming-messaging-limits-changes/)

**Templates / categorização**
- Uso indevido da categoria Utility para conteúdo promocional: após aviso, a Meta reclassifica todos os templates utility aprovados como Marketing; restrição de 7 dias para criar novos utility, podendo chegar a 30 dias — [Webex Connect changelog](https://help.webexconnect.io/changelog/product-update-whatsapp-implementation-for-message-templates)

**WhatsApp Flows**
- Flows = formulários/telas interativas (inputs, dropdown, date picker, upload de mídia) definidos em Flow JSON, com endpoint opcional (criptografado) no servidor da empresa para dados dinâmicos e roteamento; caso canônico "agendar atendimento"; Android 6+ / iOS 12+; **não funciona no WhatsApp Web/companions**; Metrics API de Flows depreciada em abr/2026 — [Meta – Flows guides](https://developers.facebook.com/documentation/business-messaging/whatsapp/flows/guides)

**Pagamentos no Brasil (Payments API – Brazil)**
- Suporta Pix dinâmico (código copia-e-cola/redirect para app do banco), Payment Links, Boleto, pagamento com cartão "one-click offsite", Order Details template e templates de CTA de cobrança; mensagem `order_details` com `reference_id` único; empresa deve receber webhooks de status e conciliar com seu PSP; após pagamento, enviar `order_status` — [Meta – Payments BR](https://developers.facebook.com/documentation/business-messaging/whatsapp/payments/payments-br/overview)

**Meta Business Agent (Business AI da Meta)**
- Lançado globalmente em 03/06/2026 após ~2 anos de testes (Brasil entre os mercados de teste); vende/recomenda produtos, informa preços, qualifica leads, usa catálogo WhatsApp ou Commerce Manager, agenda via Google Calendar, sinaliza conversas para humano; só pt/en/es; liberação gradual/waitlist; ao ativar, mensagens de saudação/ausência desativadas; Meta coleta mensagens das conversas com agente para treinar a tecnologia — [Digisac](https://www.digisac.com.br/blog/meta-business-agent)
- Preço: US$ 2,00 por 1M tokens (~US$ 0,04–0,05 por resposta), cobrado desde 01/08/2026 e somado à tarifa de service — [SleekFlow](https://sleekflow.io/en-sg/blog/meta-business-agent-pricing-changes-2026); [Meta – Pricing](https://developers.facebook.com/documentation/business-messaging/whatsapp/pricing); [edna](https://edna.io/resources/whatsapps-new-pricing-structure-what-will-be-charged-starting-october-1-2026/)
- Fechado para 7 verticais reguladas (finanças, governo, **saúde**, álcool, jogos, medicamentos OTC, matrimônio) — [SleekFlow](https://sleekflow.io/en-sg/blog/meta-business-agent-pricing-changes-2026)

**On-Premises API**
- Desde 01/07/2024 números só podem ser registrados na Cloud API; última versão On-Prem (v2.63) expirou em **23/10/2025** — mensagens de números On-Prem deixaram de ser entregues — [Meta – On-Premises sunset](https://developers.facebook.com/docs/whatsapp/on-premises/sunset)

### Inferences
- Para o grupo, todo o canal deve ser Cloud API (direto ou via BSP). O custo dominante tende a ser marketing (~R$ 0,32/msg); atendimento com IA custa ~R$ 0,035 por resposta enviada (após 1.000 grátis/número) + custo do LLM — ou seja, IA "tagarela" (várias mensagens por turno) multiplica custo: consolidar respostas em uma mensagem.
- Usar anúncios Click-to-WhatsApp para lançamentos imobiliários/promoções de óticas zera o custo de mensagens por 7 dias (FEP).
- Óticas lidam com receita/prescrição: o Meta Business Agent pode estar bloqueado para "saúde"; um agente próprio via API evita essa limitação (mas ver regras de dados sensíveis LGPD).
- Flows são o caminho para agendar visita a imóvel, exame de vista e vistoria de obra com UX nativa; Payments BR com Pix dinâmico cobre sinal/entrada, parcelas e cobranças (conciliação via PSP do SaaS).

### Gaps
- Não consegui abrir a rate card oficial (CSV/PDF) da Meta com os valores BRL de 01/10/2026; os valores em R$ são de BSP (Whautomate) e devem ser confirmados. Câmbio USD/BRL exato de outubro/2026 não verificado (valores implicam ~R$ 5,1–5,2/US$).
- Não verifiquei limites numéricos de catálogos (nº de produtos) nem status 2026 de "carrinho" no catálogo.
- Disponibilidade do Meta Business Agent via Cloud API (vs. só app) não está clara nas fontes.

## 2. Política da Meta para chatbots de IA (termos efetivos em 15/01/2026) e situação no Brasil (CADE)

### Takeaway
A cláusula "AI Providers" proíbe empresas cujo produto **principal** é IA (assistentes de propósito geral tipo ChatGPT/Perplexity) de usar a WhatsApp Business Solution; bots de IA de uma empresa para atender seus próprios clientes (atendimento, vendas, agendamento) continuam permitidos porque a IA é "incidental ou acessória". No Brasil houve disputa no CADE (medida preventiva mantida pelo Tribunal em 04/03/2026, multa diária suspensa pela Justiça Federal em 30/04/2026, conciliação ordenada) — isso afeta provedores de IA genérica, não o caso de uso do grupo.

### Cited Findings
- Texto: "Providers and developers of artificial intelligence or machine learning technologies… are strictly prohibited from accessing or using the WhatsApp Business Solution, whether directly or indirectly, for the purposes of providing, delivering, offering, selling, or otherwise making available such technologies when such technologies are the primary (rather than incidental or ancillary) functionality being made available for use, as determined by Meta in its sole discretion." Vigência 15/01/2026 — [TechCrunch](https://techcrunch.com/2025/10/18/whatssapp-changes-its-terms-to-bar-general-purpose-chatbots-from-its-platform/); [MediaNama](https://www.medianama.com/2025/10/223-whatsapp-bans-external-ai-providers-business-api/)
- Meta: a mudança não afeta empresas que usam IA para atender seus clientes (ex.: bot de atendimento de empresa de viagens); "The purpose of the WhatsApp Business API is to help businesses provide customer support and send relevant updates" — [TechCrunch](https://techcrunch.com/2025/10/18/whatssapp-changes-its-terms-to-bar-general-purpose-chatbots-from-its-platform/)
- Meta a Tecnoblog: a atualização não afeta empresas que usam IA para funções secundárias, como suporte automatizado — [Tecnoblog](https://tecnoblog.net/noticias/ias-brasileiras-entram-com-processo-contra-restricoes-no-whatsapp/)
- Luzia e Zapia levaram o caso ao CADE (set/2025); medida preventiva em jan/2026; Tribunal do CADE manteve por unanimidade em 04/03/2026, suspendendo os novos termos no Brasil até decisão final — [IstoÉ Dinheiro](https://istoedinheiro.com.br/cade-mantem-medida-preventiva-que-obriga-meta-a-permitir-chatbots-de-ia-no-whatsapp-2)
- Houve decisão da 20ª Vara Federal do DF derrubando a medida preventiva em algum momento (fev/2026), e a Meta orientou desenvolvedores a não oferecer bots de IA a usuários brasileiros — [Tecnoblog](https://tecnoblog.net/noticias/whatsapp-vai-cobrar-por-mensagens-de-robos-de-ia-na-italia/) (cronologia conflita parcialmente com a decisão do Tribunal do CADE de março)
- Em 30/04/2026 a Justiça Federal em SP suspendeu multa diária de R$ 250 mil do CADE contra a Meta e ordenou conciliação; processo sob sigilo — [Tecnoblog](https://tecnoblog.net/noticias/justica-impede-cade-de-multar-meta-por-limitar-ias-no-whatsapp/)
- Meta criou preço específico para "AI Providers" onde é legalmente obrigada a permitir: Itália desde 16/02/2026; **Brasil (+55)** e ~30 países europeus desde 11/03/2026; cobrança por mensagem não-template entregue pelo provedor de IA — [ChatArchitect (espelho doc Meta)](https://support.chatarchitect.com/books/meta-whatsapp/page/new-pricing-policy-for-ai-providers-leveraging-the-whatsapp-business-platform-developer-documentation/export/pdf); valor ~R$ 0,35/msg (Itália) — [Tecnoblog](https://tecnoblog.net/noticias/whatsapp-vai-cobrar-por-mensagens-de-robos-de-ia-na-italia/); Digisac cita US$ 0,0625/msg no Brasil desde mar/2026 para chatbots de terceiros e diz que quem só usa Meta Business Agent não paga — [Digisac](https://www.digisac.com.br/blog/meta-business-agent) (parece misturar a tarifa de AI Provider com bots em geral; não confirmado)

### Inferences
- Um agente de vendas/atendimento da imobiliária, ótica ou construtora, restrito ao negócio e alimentado por dados do SaaS, é caso de uso permitido. Riscos a evitar: transformar o bot em assistente genérico ("pergunte qualquer coisa"), ou o SaaS se posicionar como "provedor de IA" que vende chatbot genérico via WhatsApp. Recomendação: system prompt e guardrails que recusem temas fora do escopo, e o SaaS como ferramenta de gestão em que IA é acessória.
- A tarifa "AI Provider" (Brasil, desde 11/03/2026) em tese recai sobre provedores cuja IA é a funcionalidade principal; o SaaS de gestão não deveria se enquadrar, mas a decisão é "a critério da Meta" — vale confirmar com o BSP.

### Gaps
- Texto oficial da cláusula não foi lido diretamente em whatsapp.com (fetch retornou versão antiga); citação vem de TechCrunch/MediaNama.
- Status exato do caso CADE em out/2026 (decisão final/conciliação) não encontrado.
- Valor oficial da tarifa AI Provider para o Brasil não verificado na rate sheet da Meta.

## 3. Bibliotecas não oficiais (Baileys, whatsapp-web.js, Evolution API), BSP vs Cloud API direta e Coexistence

### Takeaway
Baileys, whatsapp-web.js e o modo Baileys do Evolution API emulam o WhatsApp Web e violam os Termos — risco de banimento do número sem aviso e sem recurso, incompatível com um SaaS comercial multi-tenant. Caminho de produção: Cloud API (direto via Embedded Signup como Tech Provider, ou via BSP), com Coexistence para quem já usa o app WhatsApp Business no mesmo número.

### Cited Findings
- Baileys: "Violates WhatsApp Terms of Service", risco de suspensão/ban sem aviso e banimento permanente do número; repositório original removido, mantido pela comunidade (WhiskeySockets), versão 7.0.0-rc.9 — [Zylos Research](https://zylos.ai/research/2026-01-26-whatsapp-api-automation)
- whatsapp-web.js: "Still unofficial and violates TOS", sem garantia contra ban; usa Puppeteer — [Zylos Research](https://zylos.ai/research/2026-01-26-whatsapp-api-automation)
- Licenças verificadas nos LICENSE: Baileys = MIT ([LICENSE](https://raw.githubusercontent.com/WhiskeySockets/Baileys/master/LICENSE)); whatsapp-web.js = Apache-2.0 ([LICENSE](https://raw.githubusercontent.com/pedroslopez/whatsapp-web.js/main/LICENSE)). Licença permissiva não remove a violação dos ToS do WhatsApp.
- **Evolution API**: "Apache License 2.0, with the following additional conditions": não remover logo/copyright do front-end, e **obrigação de exibir notificação de que Evolution API é utilizado** (visível a administradores/documentação), sob pena de exigir licença comercial — portanto NÃO é Apache-2.0 puro — [Evolution API LICENSE](https://raw.githubusercontent.com/EvolutionAPI/evolution-api/main/LICENSE)
- Whapi.Cloud (API não oficial por assinatura) admite risco de restrição da conta em marketing em massa e recomenda Cloud API para isso — [Whapi.Cloud](https://whapi.cloud/blog/pt/how-to-calculate-whatsapp-api-bill-after-october-1-2026-with-examples)
- Coexistence (app WhatsApp Business + Cloud API no mesmo número): sincroniza histórico; mensagens enviadas pelo app são grátis, as da API seguem tarifa; app precisa ser aberto ao menos a cada 13 dias; não desinstalar; elegibilidade depende de tempo de conta e qualidade; companions desvinculados após onboarding (Windows e WearOS não suportados); sem selo OBA (usar Meta Verified); sem Calling API — [360dialog docs](https://docs.360dialog.com/docs/hub/embedded-signup/whatsapp-coexistence)
- SDK oficial da Meta para Node (WhatsApp-Nodejs-SDK) está **arquivado** e tem licença própria restrita a uso com APIs do Facebook — [README](https://raw.githubusercontent.com/WhatsApp/WhatsApp-Nodejs-SDK/main/README.md), [LICENSE](https://raw.githubusercontent.com/WhatsApp/WhatsApp-Nodejs-SDK/main/LICENSE)

### Inferences
- Repositório interno: o Rodrigo já usa Evolution API na Central de IA do NossaGente; para o SaaS do cliente, recomenda-se usar Evolution API (se for o caso) apenas no conector oficial Cloud API dele, e cumprir a cláusula de notificação — ou escrever cliente próprio da Cloud API (é só HTTP Graph API + webhooks).
- BSP vs direto: direto (Tech Provider + Embedded Signup) evita markup (~15% no exemplo citado) e dá controle; BSP ajuda em onboarding, suporte e cobrança em BRL. Para um SaaS multi-tenant, o modelo Tech Provider/Embedded Signup é o mais alinhado.

### Gaps
- Não encontrei dados quantitativos confiáveis de taxa de banimento de bibliotecas não oficiais em 2026.
- Requisitos atuais do programa Tech Provider/Solution Partner não verificados.

## 4. Arquitetura de agentes (tools/MCP, RAG, handoff, memória, guardrails, avaliação, custo) e frameworks permissivos; áudio e imagem

### Takeaway
Frameworks com licença permissiva verificada: Google ADK (Python e JS, Apache-2.0), LangGraph (Python/JS, MIT), Vercel AI SDK (Apache-2.0), OpenAI Agents SDK (Python/JS, MIT), Pydantic AI (MIT), MCP TypeScript SDK (transição MIT→Apache-2.0). Evitar Mastra `ee/`, n8n (Sustainable Use License) e Typebot (FSL). Para áudio, Whisper/faster-whisper/whisper.cpp são MIT.

### Cited Findings
- Google ADK Python e ADK JS: Apache-2.0 — [adk-python LICENSE](https://raw.githubusercontent.com/google/adk-python/main/LICENSE); [adk-js LICENSE](https://raw.githubusercontent.com/google/adk-js/main/LICENSE)
- LangGraph (Python) MIT; LangGraph.js MIT — [langgraph LICENSE](https://raw.githubusercontent.com/langchain-ai/langgraph/main/LICENSE); [langgraphjs LICENSE](https://raw.githubusercontent.com/langchain-ai/langgraphjs/main/LICENSE)
- Vercel AI SDK: Apache-2.0 — [vercel/ai LICENSE](https://raw.githubusercontent.com/vercel/ai/main/LICENSE)
- OpenAI Agents SDK (Python e JS): MIT — [python](https://raw.githubusercontent.com/openai/openai-agents-python/main/LICENSE); [js](https://raw.githubusercontent.com/openai/openai-agents-js/main/LICENSE)
- Pydantic AI: MIT — [LICENSE](https://raw.githubusercontent.com/pydantic/pydantic-ai/main/LICENSE)
- MCP TypeScript SDK: em transição de MIT para Apache-2.0 (novas contribuições Apache-2.0; docs CC-BY-4.0) — [LICENSE](https://raw.githubusercontent.com/modelcontextprotocol/typescript-sdk/main/LICENSE)
- Mastra: código fora de `ee/` permissivo, mas diretórios `ee/` (ex.: `@mastra/core/auth/ee`, `agent-builder/ee`) sob licença enterprise — [LICENSE.md](https://raw.githubusercontent.com/mastra-ai/mastra/main/LICENSE.md)
- n8n: Sustainable Use License (não é open source permissivo) + arquivos `.ee.` enterprise — [LICENSE.md](https://raw.githubusercontent.com/n8n-io/n8n/master/LICENSE.md)
- Typebot: FSL-1.1-Apache-2.0 (Functional Source License) — [LICENSE](https://raw.githubusercontent.com/baptisteArno/typebot.io/main/LICENSE)
- Transcrição: openai/whisper MIT; SYSTRAN/faster-whisper MIT; whisper.cpp MIT — [whisper](https://raw.githubusercontent.com/openai/whisper/main/LICENSE); [faster-whisper](https://raw.githubusercontent.com/SYSTRAN/faster-whisper/master/LICENSE); [whisper.cpp](https://raw.githubusercontent.com/ggerganov/whisper.cpp/master/LICENSE)
- Flows permitem upload de mídia e endpoint criptografado — útil para coletar foto de receita/documento de forma estruturada — [Meta – Flows guides](https://developers.facebook.com/documentation/business-messaging/whatsapp/flows/guides)
- Benchmark de custo: 1.000 respostas de IA no Brasil ≈ US$ 40–50 com Meta Business Agent vs ~US$ 27 (setup leve de terceiros) a ~US$ 97 (pesado) — [SleekFlow](https://sleekflow.io/en-sg/blog/meta-business-agent-pricing-changes-2026)

### Inferences (arquitetura recomendada — síntese do pesquisador, não citação)
- **Camadas**: Webhook Cloud API → fila (Cloud Tasks/PubSub, idempotência por `message.id`) → orquestrador de agente (ADK ou Vercel AI SDK no stack Node/TS do Rodrigo) → tools tipadas sobre APIs do SaaS (expostas via MCP server interno por tenant) → resposta consolidada → envio (respeitando janela 24h; fora dela, só template).
- **Agentes por domínio**: roteador + especialistas (Vendas imóveis / Locação; Ótica: vendas, OS de óculos, renovação de receita; Construtora: orçamento, status de obra; Cobrança 2ª via/Pix; Cross-sell entre empresas do grupo com consentimento).
- **RAG** sobre catálogos/listagens (imóveis com filtros estruturados + busca vetorial em descrições; armações/lentes; serviços de obra) — preferir busca híbrida (SQL para preço/bairro/quartos + embedding para "estilo") e sempre devolver itens do banco, nunca preço "gerado".
- **Segurança de dados**: tools com escopo de tenant e de contato (o agente só consulta dados do cliente identificado pelo `wa_id` verificado; ações sensíveis — boleto, contrato, dados de terceiros — exigem confirmação/OTP via template de authentication); log de auditoria por tool call; mascaramento de PII no prompt; receita oftalmológica = dado de saúde (dado pessoal sensível na LGPD) → base legal, minimização, retenção.
- **Handoff humano**: gatilhos (pedido explícito, baixa confiança, negociação de preço/contrato, reclamação); inbox com fila e "pausa do bot" por conversa; resumo automático para o corretor/vendedor.
- **Memória**: curto prazo = histórico da conversa (janela) + resumo; longo prazo = perfil 360 no CRM do SaaS (não em memória opaca do LLM).
- **Áudio**: baixar mídia via Graph API, transcrever (Whisper/faster-whisper self-hosted ou modelo multimodal tipo Gemini que aceita áudio), guardar transcrição com o áudio; **imagem**: modelo multimodal para ler receita/foto de planta/foto de obra, com confirmação humana para dados de prescrição.
- **Avaliação e custo**: conjuntos de teste por intenção (golden conversations), métricas de resolução/handoff/conversão; roteamento de modelo (barato para triagem, forte para negociação), cache de contexto, limite de tokens por conversa; agrupar respostas numa só mensagem (cada mensagem enviada custa ~R$ 0,035).

### Gaps
- Não verifiquei preços atuais 2026 de STT (ex.: Gemini/Chirp, OpenAI) por minuto.
- Não verifiquei licenças de Google ADK Java/Go, nem de bibliotecas RAG específicas.

## 5. Componentes open source permissivos (inbox omnicanal / clientes Cloud API)

### Takeaway
Chatwoot é MIT no núcleo (exceto `enterprise/`), Botpress é MIT; para clientes Cloud API em Node, `whatsapp-api-js` (MIT) e o fork `great-detail/WhatsApp-Nodejs-SDK` (MIT). O SDK oficial da Meta está arquivado. Evitar Typebot (FSL), n8n (SUL) e diretórios ee/enterprise.

### Cited Findings
- Chatwoot: "MIT Expat" para tudo fora de `enterprise/`; `enterprise/` exige concordância com Subscription Terms para uso em produção — [Chatwoot LICENSE](https://raw.githubusercontent.com/chatwoot/chatwoot/develop/LICENSE); [enterprise/LICENSE](https://raw.githubusercontent.com/chatwoot/chatwoot/develop/enterprise/LICENSE)
- Botpress (repo): MIT — [LICENSE](https://raw.githubusercontent.com/botpress/botpress/master/LICENSE)
- whatsapp-api-js (Secreto31126): MIT — [LICENSE](https://raw.githubusercontent.com/Secreto31126/whatsapp-api-js/main/LICENSE)
- great-detail/WhatsApp-Nodejs-SDK: MIT — [LICENSE](https://raw.githubusercontent.com/great-detail/WhatsApp-Nodejs-SDK/main/LICENSE)
- Meta WhatsApp-Nodejs-SDK: "THIS PROJECT IS ARCHIVED" — [README](https://raw.githubusercontent.com/WhatsApp/WhatsApp-Nodejs-SDK/main/README.md)
- Evolution API: Apache-2.0 + condições adicionais (notificação de uso / logo) — [LICENSE](https://raw.githubusercontent.com/EvolutionAPI/evolution-api/main/LICENSE)

### Inferences
- Para embutir no SaaS: escrever um módulo próprio de inbox (já que a UI precisa ser do SaaS) usando um cliente MIT da Cloud API; Chatwoot (core MIT) serve como referência ou como inbox separado, com cuidado para não usar recursos `enterprise/`.

### Gaps
- Não verifiquei atividade/manutenção recente dos clientes MIT citados (commits 2026), pois a API do GitHub não estava acessível na sessão.

## 6. Casos brasileiros com IA no WhatsApp (imobiliário e varejo)

### Takeaway
Há poucos cases com números independentes; os dados disponíveis são declarações de fornecedores. Destaques: Lastro/Lais (IA de atendimento para imobiliárias, Série A de R$ 85 mi liderada pela Prosus) e o Chat Commerce Report 2026 da OmniChat (IA autônoma converte 9%, igual ao humano).

### Cited Findings
- Lastro (proptech) com a assistente **Lais** no WhatsApp para primeiro atendimento de imobiliárias: alegações de até +60% na conversão em visitas e tempo médio de resposta de ~6 h para 15 s; Série A de R$ 85 mi liderada por Prosus Ventures (set/2025) — [Startups.com.br](https://startups.com.br/negocios/proptechs/proptech-lastro-levanta-serie-a-de-r-85m-liderada-pela-prosus/)
- Chat Commerce Report 2026 (OmniChat, base de >1 bi de mensagens, 51 mi conversas, 22 mi consumidores em 2025): ~25% das mensagens chegam fora do horário comercial; conversas conduzidas por agentes de IA autônomos converteram 9%, igual ao atendimento humano; 76% das conversas com IA ligadas a intenção de compra; 1 em 3 respostas a campanhas virou venda — [ABC da Comunicação](https://www.abcdacomunicacao.com.br/sem-horario-comercial-vendas-migram-para-o-whatsapp-e-ia-impulsiona-resultados-aponta-chat-commerce-report-2026/)
- Varejo: ASICS (60% das vendas omnichannel via WhatsApp, conversão 4x o e-commerce), Farm (R$ 1 mi em 20 min na Black Friday), Cassol (materiais de construção: 70% das demandas resolvidas automaticamente com IA) — [ABC da Comunicação](https://www.abcdacomunicacao.com.br/sem-horario-comercial-vendas-migram-para-o-whatsapp-e-ia-impulsiona-resultados-aponta-chat-commerce-report-2026/)
- Estatística de mercado (sem fonte primária clara): 95% dos compradores de imóveis iniciam contato via WhatsApp — [Hora de Codar](https://horadecodar.com.br/ia-e-whatsapp-transformam-a-relacao-com-o-cliente-no-mercado-imobiliario-e-no-varejo-brasileiro/) (baixa confiabilidade)

### Inferences
- Cassol (varejo de construção) é o case mais próximo do braço construtora; Lastro/Lais do braço imobiliária. Para óticas não encontrei case brasileiro com números.
- Os dados indicam que IA no WhatsApp iguala conversão humana e cobre o horário fora do expediente — argumento central de ROI é cobertura 24h + tempo de resposta.

### Gaps
- Nenhum case brasileiro de ótica com IA no WhatsApp e resultados quantitativos encontrado.
- Os números de Lastro, OmniChat e clientes são autodeclarados por fornecedores, sem auditoria independente.
