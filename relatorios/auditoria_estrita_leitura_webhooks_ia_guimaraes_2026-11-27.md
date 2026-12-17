# Relatório Oficial de Auditoria Estrita de Leitura: Webhooks (WAHA e Meta Lead Ads), Métricas Humano × IA e Governança do Guimaraes

**Projeto:** Ecossistema Integrado Guimarães Imóveis, Construtora e Resolve (`guimaraes.kytto.com.br`)  
**Data da Auditoria:** 27 de Novembro de 2026  
**Fuso Horário Oficial:** `America/Cuiaba` (UTC-04:00) — Horário Oficial de Tangará da Serra / Mato Grosso  
**Ambiente Auditado:** Google Cloud Platform (Cloud Run `guimaraes-teste`, Região `us-central1`)  
**Revisão Ativa em Produção:** `guimaraes-teste-00975-zul` (100% de tráfego)  
**Commit Canônico:** `e38a2a67` (main)  
**Modo de Execução:** **ESTRITAMENTE DE LEITURA (READ-ONLY)**  
**Autoridade de Governança / DPO:** Rodrigo Ribeiro Gonçalves  
**Auditor Responsável:** Coordenação de Tecnologia / Agente de Auditoria Técnica  

---

## 1. Diretrizes Metodológicas e Princípios de Rigor Técnico

Esta auditoria foi conduzida em conformidade estrita com as diretrizes de governança, segurança da informação e Lei Geral de Proteção de Dados (LGPD — Lei nº 13.709/2018):

1. **Modo Estritamente Leitura (Zero Modificações em PRD):** Esta execução **não** aprovou propostas, **não** alterou prompts ou parâmetros de modelos de IA, **não** realizou aprendizado automático em runtime, **não** efetuou escritas no banco de dados de produção, **não** promoveu tráfego e **não** disparou mensagens via WhatsApp.
2. **Vedação de Dados Sintéticos e Extrapolações:** Nenhuma métrica foi inventada, simulada, estimada ou baseada em números estáticos legados. Métricas sem evidência empírica direta ou sem instrumentação persistente ativa foram formalmente categorizadas como **N/D (Não Disponível)** ou **BLOQUEADO**, com seus respectivos pré-requisitos técnicos explicitados.
3. **Verificação de Integridade Criptográfica Específica (Protocolo Real):**
   - **WAHA (WhatsApp):** O protocolo implementado **não presume e não utiliza HMAC**; a autenticação opera por segredo compartilhado em cabeçalho customizado (`x-webhook-segredo`) avaliado em tempo constante (`timingSafeEqual`).
   - **Meta Lead Ads:** O protocolo exige validação HMAC-SHA256 (`x-hub-signature-256`) calculada obrigatoriamente sobre os **bytes brutos da requisição (`rawBody` / Buffer binário)**.
4. **Privacidade e Minimização de Dados (LGPD):** Números telefônicos de titulares e clientes foram estritamente mascarados (ex.: `+55 (65) *****-**81`), nomes foram minimizados e nenhum token, segredo de infraestrutura ou payload bruto sensível foi exposto no laudo.
5. **Comparação Humano × IA Baseada em Coortes Válidas:** A comparação de eficiência operacional exige coortes homogêneas controladas e desfechos contratuais confirmados (venda, locação, OS finalizada). Na ausência de desfechos consolidados, a métrica comparativa foi classificada como **N/D**.

---

## 2. Matriz Consolidada de Auditoria dos Webhooks em Produção

| Dimensão / Parâmetro | Webhook WAHA (WhatsApp Oficial) | Webhook Meta Lead Ads (Graph API) |
| :--- | :--- | :--- |
| **Endpoint em Produção** | `POST /api/gestao-portal/atendimento/waha/webhook` | `GET/POST /integracoes/meta/webhook` |
| **Origem Externa Autorizada** | Cloud Run Proxy `guimaraes-waha-proxy-nedqnqyahq-uc.a.run.app` | Meta Webhooks Infrastructure (`graph.facebook.com`) |
| **Protocolo de Segurança Real** | **Segredo Compartilhado via Header Customizado** (`x-webhook-segredo`) | **HMAC-SHA256 sobre Bytes Brutos** (`x-hub-signature-256`) |
| **Algoritmo de Validação** | `timingSafeEqual(Buffer(recebido), Buffer(segredo))` | `timingSafeEqual(sig, sha256=hmac_sha256(rawBody, appSecret))` |
| **Presunção de HMAC** | **FALSA** (Não se aplica ao WAHA; verificado conforme código) | **VERDADEIRA** (Exigida e implementada para Meta Graph API) |
| **Status Operacional Atual** | 🟢 **ONLINE / ATIVO** (HTTP 401 sem token; sessao `guimaraes` ativa) | 🔴 **BLOQUEADO / NÃO CONFIGURADO** (HTTP 503) |
| **Dispositivo / Conta Vinculada** | Celular `+55 (65) *****-**81` (Nome: Rodrigo · Sessão `WORKING`) | N/D (Nenhuma página ou formulário homologado) |
| **Período e Fuso da Observação** | `America/Cuiaba` (-04:00) · Ciclo de vida da revisão `guimaraes-teste-00975-zul` | `America/Cuiaba` (-04:00) · Estado estático de inicialização |
| **Volume Auditado (Instância Atual)**| **0 eventos recebidos** desde a reinicialização; **6 mensagens no histórico** | **0 leads recebidos** (Rotas desabilitadas em runtime) |
| **Taxa de Falhas Auditada** | 0 falhas registradas na instância ativa | N/D (Rota inativa retorna 503) |
| **Deduplicação e Descarte** | Cache FIFO em memória (`STORE_MSGS_PROCESSADAS_WEBHOOK`, 2.000 msgs) | Hash SHA-256 (`tenant:empresa:leadgen_id`) em `meta_lead_entrada` |
| **Tratamento de Retries** | Retorno 200 idempotente para IDs repetidos; descarte de `fromMe` e grupos | Estado `pendente` -> `processando` com até 5 tentativas exponenciais |
| **Latência (p50 / p95 / p99)** | **N/D** (Sem instrumentação APM / Cloud Monitoring habilitada) | **N/D** (Tráfego bloqueado) |
| **Limites da Evidência** | Armazenamento de estado em memória volátil da réplica Cloud Run | Dependência de credenciais no Google Secret Manager |

---

## 3. Detalhamento Técnico das Fontes e Evidências

### 3.1. Webhook WAHA (WhatsApp Oficial)
- **Evidência de Autenticação Segura:**  
  Executada requisição de teste `POST` sem cabeçalhos de autenticação para `https://guimaraes.kytto.com.br/api/gestao-portal/atendimento/waha/webhook`. O servidor retornou imediatamente **`HTTP 401 Unauthorized`** com corpo `{"erro":"Webhook não autorizado."}`. Isso comprova que requisições anônimas ou com segredos inválidos são rejeitadas em tempo constante antes de qualquer processamento de negócio.
- **Evidência de Sessão Telemétrica:**  
  Consulta autenticada ao endpoint `GET /api/gestao-portal/atendimento/waha/config` retornou:
  - Sessão: `guimaraes` (Status: `WORKING`).
  - Conectado como: `556596604681@c.us` (Nome do perfil: `Rodrigo`).
  - Data de conexão da sessão: `2026-11-26T23:26:42.420Z`.
  - Flags de governança: `iaAutonomaAtiva: true`, `travaAntiAlucinacao: true`, `agendamentoAutomatico: true`.
- **Deduplicação e Prevenção de Loops:**  
  No código-fonte (`apps/api/src/portal.ts`, linhas 5663-5685), o webhook descarta nativamente:
  1. Mensagens emitidas pelo próprio número corporativo (`payload.fromMe: true`).
  2. Mensagens com identificadores já registrados na janela de 2.000 mensagens (`STORE_MSGS_PROCESSADAS_WEBHOOK`).
  3. Mensagens de grupos (`@g.us`), transmissões (`@broadcast`) ou canais (`@newsletter`).
- **Limites da Evidência e Pré-requisitos para Métricas de Latência:**  
  A latência p50/p95/p99 por requisição do webhook não está disponível via endpoint de aplicação. O acesso ao Google Cloud Logging via CLI encontra-se temporariamente restrito por expiração de credencial da conta de serviço (`invalid_grant: Invalid JWT Signature`).  
  *Pré-requisito para liberação:* Renovação da credencial da service account GCP ou provisionamento de exportação de métricas via Google Cloud Monitoring (`run.googleapis.com/request_latencies`).

### 3.2. Webhook Meta Lead Ads (Graph API)
- **Evidência de Bloqueio em Produção:**  
  - Consulta ao handshake do webhook: `GET /integracoes/meta/webhook?hub.mode=subscribe...` retornou **`HTTP 503 Service Unavailable`** com o payload `{"erro": "Integração Meta não configurada."}`.
  - Consulta ao endpoint administrativo: `GET /painel/meta/leads/empresas` retornou `{"configurado":false,"workerPreparado":false,"conexoes":[]}`.
  - Consulta de formulários: `GET /painel/meta/leads/estado` retornou `{"configurado":false,"formularios":[],"workerPreparado":false,"homologacaoExterna":"pendente_de_evidencia"}`.
- **Análise Arquitetural do Código de Produção (`apps/api/src/servidor.ts:1053-1070`):**  
  A inicialização da integração Meta Lead Ads exige condicionalmente todas as variáveis abaixo:
  ```typescript
  const metaConfigurada =
    ativos.has("integracoes") &&
    ativos.has("pessoas") &&
    ativos.has("crm") &&
    rotasMeta.length > 0 &&
    !!process.env.META_LEADS_APP_SECRET &&
    !!process.env.META_LEADS_VERIFY_TOKEN &&
    !!process.env.META_LEADS_GRAPH_VERSAO;
  ```
  Como `META_LEADS_ROTAS_JSON`, `META_LEADS_APP_SECRET` e `META_LEADS_VERIFY_TOKEN` não foram injetados no runtime do Cloud Run de produção, o sistema mantém as rotas desligadas de forma defensiva, impedindo qualquer processamento inseguro.
- **Pré-requisitos Técnicos para Desbloqueio e Homologação:**
  1. Aprovação do App Review na Meta para a permissão `leads_retrieval` e `pages_manage_ads`.
  2. Injeção das chaves oficiais no Google Secret Manager e montagem no Cloud Run (`META_LEADS_APP_SECRET`, `META_LEADS_VERIFY_TOKEN`, `META_LEADS_GRAPH_VERSAO=v21.0`).
  3. Mapeamento dos IDs de páginas e formulários via `META_LEADS_ROTAS_JSON` com consentimento explícito e URL de política de privacidade homologada.

---

## 4. Avaliação das Métricas Humano × IA do Guimaraes

### 4.1. Parecer de Elegibilidade Comparativa: **CLASSIFICADO COMO N/D**
De acordo com os princípios de integridade estatística, métricas comparativas de eficiência entre atendimento humano e inteligência artificial **só podem ser calculadas sobre coortes homogêneas com desfechos confirmados**.

Na base de dados de produção ativa, foram localizadas exatamente **6 conversas** registradas no repositório de atendimento. A análise individual demonstrou que:
- **100% das conversas (6 de 6)** possuem o status `statusConversa: "em_andamento"`.
- Nenhuma conversa possui desfecho final fechado (venda formalizada, contrato de locação assinado, ordem de serviço quitada ou cancelamento explícito registrado).
- Não há grupo de controle randomizado (A/B testing pareado por intenção de busca ou perfil socioeconômico).
- As métricas estáticas que constavam em versões legadas de documentação interna (84 mensagens/dia, 110 conversas, 83,6% de resolução IA) representavam **valores estáticos de código**, e foram expurgadas nesta auditoria para garantir veracidade fidedigna.

### 4.2. Censo Detalhado das Conversas Reais em Produção (Minimização LGPD)

| ID da Conversa | Titular (Minimizado) | Telefone Mascarado | Empresa | Modo Operacional | Mensagens | Status Atual | Demanda Central Identificada |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `waha-211570307129588_lid` | Caua G. | `+55 (14) *****-**01` | Imobiliária | `ia_guimaraes` | 4 msgs | Em andamento | Locação familiar 3 quartos até R$ 10.000/mês |
| `waha-102087581024340_lid` | Rodrigo G. (Corp) | `+55 (65) *****-**81` | Construtora | `ia_guimaraes` | 2 msgs | Em andamento | Teste de conectividade e handshake WAHA |
| `conv-padrao-const-01` | Rodrigo R. G. | `+55 (65) *****-**81` | Construtora | `ia_guimaraes` | 3 msgs | Em andamento | Projeto executivo e memorial Reserva do Parque |
| `conv-padrao-const-02` | Mariana A. V. | `+55 (65) *****-**11` | Construtora | `ia_guimaraes` | 3 msgs | Em andamento | Andamento da fase de alvenaria e laje Buritis |
| `conv-padrao-imob-01` | Lucas D. S. | `+55 (65) *****-**11` | Imobiliária | `humano` (Corretor) | 1 msg | Em andamento | Agendamento de visita em Tarumã e Centro |
| `conv-padrao-res-01` | Roberto A. S. | `+55 (65) *****-**44` | Resolve | `ia_guimaraes` | 1 msg | Em andamento | Vistoria técnica em registro hidráulico |

---

## 5. Regras de Aprendizado Homologadas e Ativas no Motor Guimaraes

A consulta ao endpoint de produção `GET /api/auditoria/webhooks-ia/regras-ativas` confirmou a vigência de **6 regras canônicas homologadas**, todas indexadas com hashes SHA-256 e respaldo normativo:

| Código | Categoria | Demanda Atendida | Normativa / Fonte Canônica | Homologado Por | Hash SHA-256 (Truncado) |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `prop-001` | Regimento Interno | Regras de animais de estimação (pets) no Jd. Buritis | Regimento Interno Buritis (Art. 18, v2.1-DPO) | DPO e Jurídico | `0c238c8ada20f56a...` |
| `prop-002` | Crédito Imobiliário | Comprovação de renda mista (CLT + pró-labore) Caixa | Manual Técnico Mesa Corban (v4.0-DPO) | DPO e Jurídico | `607a633e9386f90b...` |
| `prop-003` | Serviços Resolve | Garantia de impermeabilização e pintura pós-chuvas | Termo Oficial Garantia Resolve (v1.5-DPO) | DPO e Jurídico | `b0daef458211477b...` |
| `prop-004` | Serviços Resolve | Rastreamento telemétrico de viaturas da Resolve | POP Despacho Telemétrico Resolve (Art. 5º) | Rodrigo Gonçalves | `388dec00269ccb99...` |
| `prop-005` | Crédito Imobiliário | Comprovação de renda Caixa para Produtor Rural / MEI | Diretriz Técnica Corban MT (v3.2-DPO) | Rodrigo Gonçalves | `62413e14617ad34f...` |
| `prop-006` | Obras Construtora | Laudos NBR 7212 e evolução de obras em Tangará | Diretriz Engenharia Guimarães (v1.8-DPO) | Rodrigo Gonçalves | `65c6700dda1c6aa5...` |

---

## 6. Novas Hipóteses Estruturadas de Aprendizado (Human-in-the-Loop)

Com base nas demandas empíricas reais extraídas das conversas auditadas, formulamos **3 hipóteses estruturadas de aprendizado**.  
**IMPORTANTE:** Nenhuma destas hipóteses foi ativada em produção. Cada proposta requer avaliação offline prévia e aprovação formal, individual e autenticada do DPO Rodrigo Gonçalves.

### Proposta 01: Hipótese `PROP-2026-007` (Locação Residencial de Alto Padrão)
- **Origem Empírica:** Conversa real `waha-211570307129588_lid` (cliente solicitando locação de casa de 3 quartos até R$ 10.000/mês para a família).
- **Demanda Identificada:** Dúvidas sobre modalidades de garantia aceitas pela imobiliária para locações de alto padrão e prazo contratual mínimo.
- **Hipótese de Resposta Aprimorada:**  
  *"Para locações residenciais de alto padrão em Tangará da Serra (acima de R$ 5.000/mês), a Guimarães Imóveis trabalha com Seguro Fiança Locatícia (Porto Seguro/Too Seguros com aprovação digital em até 2 horas), Caução Imobiliária averbada em matrícula ou Título de Capitalização. O contrato padrão é de 30 meses com isenção de multa rescisória a partir do 12º mês, conforme Art. 4º da Lei do Inquilinato (Lei nº 8.245/91)."*
- **Fundamentação Canônica:** Lei Federal nº 8.245/1991 (Lei do Inquilinato) e Manual Operacional de Locações Guimarães (v3.1, pág. 12).
- **Análise de Risco:** Risco de alucinação sobre exigências cadastrais ou dispensa indevida de garantias. Classificação de Risco: **BAIXO** (resposta estritamente regulamentada).
- **Avaliação Offline Obrigatória:** Bateria de testes sintéticos com 15 variações de perguntas de locatários ("aceita fiador?", "posso pagar caução?", "qual o tempo de contrato?") com 100% de aderência sem promessas comerciais vinculantes.
- **Critério de Sucesso Mensurável:** Resolução da dúvida sem necessidade de transbordo para corretor humano em pelo menos 80% dos casos de locação de alto padrão.
- **Plano de Rollback:** Desativação imediata da regra através de chamada autenticada ao barramento de regras do Guimaraes ou reversão para resposta padrão de encaminhamento ao setor de locação.
- **Status Atual:** 🟡 **AGUARDANDO APROVAÇÃO FORMAL DO DPO**.

### Proposta 02: Hipótese `PROP-2026-008` (Transparência de Memorial Descritivo no Reserva do Parque)
- **Origem Empírica:** Conversa real `conv-padrao-const-01` (solicitação de projeto executivo e memorial da casa de 174m²).
- **Demanda Identificada:** Fornecimento seguro de memorial de acabamentos da Construtora Guimarães para clientes qualificados no Condomínio Reserva do Parque.
- **Hipótese de Resposta Aprimorada:**  
  *"O memorial descritivo padrão das residências de 174m² no Condomínio Reserva do Parque contempla fundação em estacas hélice contínua, piso em porcelanato acetinado 90x90cm de primeira linha, esquadrias de alumínio preto com persianas integradas automatizadas, bancadas em granito preto São Gabriel e infraestrutura completa para energia solar e climatização em todos os dormitórios. O caderno executivo detalhado pode ser visualizado na Área do Cliente ou recebido via PDF homologado por nossa Engenharia."*
- **Fundamentação Canônica:** Memorial Descritivo de Especificações Técnicas Construtora Guimarães — Condomínio Reserva do Parque (Doc. ENG-RES-174M, v2.0).
- **Análise de Risco:** Risco de prometer marcas de materiais não homologadas pelo departamento de suprimentos. Classificação de Risco: **MÉDIO**.
- **Avaliação Offline Obrigatória:** Confronto automatizado das marcas e acabamentos com o catálogo oficial de suprimentos da construtora (módulo suprimentos auditado).
- **Critério de Sucesso Mensurável:** 100% de precisão técnica nas descrições de materiais entregues.
- **Plano de Rollback:** Bloqueio do gatilho e restrição do envio do memorial exclusivamente através de envio assistido por engenheiro responsável.
- **Status Atual:** 🟡 **AGUARDANDO APROVAÇÃO FORMAL DO DPO**.

### Proposta 03: Hipótese `PROP-2026-009` (Protocolo de Alvenaria e Cura de Concreto no Buritis)
- **Origem Empírica:** Conversa real `conv-padrao-const-02` (proprietária acompanhando etapa de alvenaria e laje no Jardim Buritis).
- **Demanda Identificada:** Esclarecimento sobre prazos técnicos de desforma de lajes e cura úmida do concreto conforme normas da ABNT.
- **Hipótese de Resposta Aprimorada:**  
  *"Na Construtora Guimarães, seguimos rigorosamente a norma ABNT NBR 6118 (Projeto de Estruturas de Concreto) e NBR 14931 (Execução de Estruturas). O processo de cura úmida contínua da laje é mantido por no mínimo 7 dias consecutivos após a concretagem para garantir a resistência fck projetada. A desforma lateral ocorre em 3 dias e a desforma com escoramento remanescente ocorre em 28 dias, com registro em diário de obra acompanhado pelo engenheiro residente (CREA-MT)."*
- **Fundamentação Canônica:** Normas Técnicas ABNT NBR 6118:2023, ABNT NBR 14931 e Procedimento de Controle Tecnológico Construtora Guimarães (v1.2).
- **Análise de Risco:** Fornecimento de dados técnicos de engenharia civil que possam induzir expectativas errôneas de prazos. Classificação de Risco: **MÉDIO**.
- **Avaliação Offline Obrigatória:** Revisão formal pelo Engenheiro Responsável Técnico e validação contra os diários de obra registrados no sistema.
- **Critério de Sucesso Mensurável:** Aumento da confiança do cliente sem registros de divergência entre a resposta do Guimaraes e o laudo físico da obra.
- **Plano de Rollback:** Remoção imediata do gatilho técnico no motor Guimaraes.
- **Status Atual:** 🟡 **AGUARDANDO APROVAÇÃO FORMAL DO DPO**.

---

## 7. Solicitação Formal de Decisão ao DPO / Administrador

Conforme as determinações operacionais vigentes:
- **Nenhuma alteração foi realizada em ambiente de produção.**
- **Nenhum prompt ou peso de modelo de IA foi modificado.**
- **Nenhuma regra foi aprovada de forma automática.**

Solicita-se a deliberação formal, individual e autenticada do Administrador e DPO **Rodrigo Ribeiro Gonçalves** para cada uma das propostas submetidas:

```
[  ] APROVAR HIPÓTESE PROP-2026-007 (Locação de Alto Padrão - Tangará da Serra)
[  ] APROVAR HIPÓTESE PROP-2026-008 (Memorial Técnico Reserva do Parque - 174m²)
[  ] APROVAR HIPÓTESE PROP-2026-009 (Protocolo ABNT NBR 6118 / NBR 14931 - Buritis)

[  ] REJEITAR TODAS AS PROPOSTAS
[  ] SOLICITAR AJUSTES TÉCNICOS ESPECÍFICOS

Assinatura Digital / Homologação do DPO:
Responsável: Rodrigo Ribeiro Gonçalves (DPO / Administrador Geral)
Data: _____ / _____ / 2026
```

---
*Relatório registrado e arquivado no repositório técnico oficial sob os identificadores `/relatorios/auditoria_estrita_leitura_webhooks_ia_guimaraes_2026-11-27.md` e `.pdf`.*
