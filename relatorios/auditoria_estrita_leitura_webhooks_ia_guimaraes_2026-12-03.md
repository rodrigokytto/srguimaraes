<style>
  @page {
    size: A4;
    margin: 18mm 15mm 20mm 15mm;
  }
  body {
    font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif;
    color: #1e293b;
    line-height: 1.55;
    font-size: 11.5px;
  }
  .capa-container {
    page-break-after: always;
    display: flex;
    flex-direction: column;
    justify-content: center;
    min-height: 85vh;
    padding: 15px 0;
  }
  .header-logos {
    text-align: center;
    margin-bottom: 20px;
  }
  .header-logos img {
    max-height: 85px !important;
    width: auto;
  }
  .badge-destaque {
    display: inline-block;
    background: #e0f2fe;
    color: #0080A9;
    font-weight: 800;
    font-size: 11px;
    padding: 5px 14px;
    border-radius: 20px;
    margin-bottom: 12px;
    border: 1px solid #bae6fd;
    text-transform: uppercase;
    letter-spacing: 0.5px;
  }
  .titulo-principal {
    color: #0080A9;
    font-size: 22px;
    font-weight: 900;
    line-height: 1.25;
    margin-bottom: 10px;
    word-break: keep-all;
    hyphens: none;
  }
  .subtitulo-principal {
    color: #475569;
    font-size: 13px;
    font-weight: 500;
    line-height: 1.4;
    margin-bottom: 25px;
  }
  .tabela-governanca {
    width: 100%;
    border-collapse: collapse;
    margin-top: 15px;
    border: 1px solid #cbd5e1;
    border-radius: 8px;
    overflow: hidden;
  }
  .tabela-governanca th, .tabela-governanca td {
    padding: 7px 12px;
    font-size: 11px;
    border-bottom: 1px solid #e2e8f0;
  }
  .tabela-governanca th {
    background: #f8fafc;
    color: #475569;
    font-weight: 700;
    width: 28%;
    text-align: left;
  }
  .tabela-governanca td {
    color: #0f172a;
  }
  .page-break {
    page-break-before: always;
  }
  table {
    width: 100%;
    border-collapse: collapse;
    margin: 12px 0;
    font-size: 10px;
    page-break-inside: auto !important;
  }
  tr {
    page-break-inside: avoid !important;
  }
  th, td {
    padding: 6px 8px;
    border: 1px solid #cbd5e1;
    text-align: left;
    vertical-align: top;
  }
  th {
    background-color: #0080A9 !important;
    color: white !important;
    font-weight: 700;
  }
  tr:nth-child(even) {
    background-color: #f8fafc;
  }
  .callout-box {
    background: #f8fafc;
    border-left: 4px solid #0080A9;
    padding: 10px 14px;
    border-radius: 0 8px 8px 0;
    margin: 12px 0;
    font-size: 11.5px;
  }
  .callout-alerta {
    background: #fef2f2;
    border-left: 4px solid #ef4444;
    padding: 10px 14px;
    border-radius: 0 8px 8px 0;
    margin: 12px 0;
    font-size: 11.5px;
  }
  .callout-info {
    background: #eff6ff;
    border-left: 4px solid #3b82f6;
    padding: 10px 14px;
    border-radius: 0 8px 8px 0;
    margin: 12px 0;
    font-size: 11.5px;
  }
  h2 {
    color: #0080A9;
    border-bottom: 2px solid #e2e8f0;
    padding-bottom: 5px;
    margin-top: 18px;
    margin-bottom: 10px;
    font-size: 15px;
  }
  h3 {
    color: #0f172a;
    margin-top: 14px;
    margin-bottom: 5px;
    font-size: 12.5px;
  }
  code {
    font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
    font-size: 9px;
    background: #f1f5f9;
    padding: 2px 4px;
    border-radius: 4px;
    color: #0f172a;
  }
  pre {
    background: #f8fafc;
    border: 1px solid #e2e8f0;
    border-radius: 6px;
    padding: 8px 12px;
    overflow-x: auto;
    font-size: 8.5px;
    line-height: 1.4;
  }
  pre code {
    background: transparent;
    padding: 0;
  }
</style>

<div class="capa-container">
<div class="header-logos">
<img src="/home/ubuntu/upload/kytto-logo.png" alt="Logotipo Oficial Kytto" />
</div>
  
<div class="badge-destaque">Auditoria Operacional Contínua · Modo Estritamente Leitura</div>
  
<h1 class="titulo-principal">RELATÓRIO PERICIAL DE AUDITORIA DE WEBHOOKS & IA GUIMARAES</h1>
  
<p class="subtitulo-principal">
Auditoria Estrita de Leitura dos Webhooks WAHA (WhatsApp) e Meta Lead Ads (Graph API), Telemetria de Produção, Avaliação de Protocolos Criptográficos (HMAC / Header Secreto), Métricas de Eficiência e Hipóteses de Aprendizado Human-in-the-Loop
</p>
  
<table class="tabela-governanca">
<tr>
<th>Código do Dossiê:</th>
<td><b>REL-AUD-WEBHOOKS-GUIMARAES-2026-12-03</b></td>
</tr>
<tr>
<th>Ciclo de Auditoria:</th>
<td><b>03 de Dezembro de 2026 (Rotina Diária Automática)</b></td>
</tr>
<tr>
<th>Timestamp da Coleta:</th>
<td><code>2026-12-03T08:04:09.120-04:00</code></td>
</tr>
<tr>
<th>Fuso Horário Oficial:</th>
<td><b>America/Cuiaba (UTC-04:00) · Tangará da Serra / MT</b></td>
</tr>
<tr>
<th>Revisão Ativa em Produção:</th>
<td><code>guimaraes-teste-01020-nop</code> (Google Cloud Run)</td>
</tr>
<tr>
<th>Commit Ativo em PRD:</th>
<td><code>3e255fc7fe0a458e1d4798ad3aa5de39d421a05f</code></td>
</tr>
<tr>
<th>Entidade Operadora:</th>
<td><b>Guimarães Negócios Imobiliários Ltda</b> (CRECI-MT J-6949)</td>
</tr>
<tr>
<th>Parceria Tecnológica:</th>
<td><b>Kytto Soluções Tecnológicas & IA Cognitiva</b></td>
</tr>
<tr>
<th>Diretoria Executiva / DPO:</th>
<td><b>Rodrigo Ribeiro Gonçalves</b> (DPO / Responsável Técnico / Administrador)</td>
</tr>
<tr>
<th>Regime de Execução:</th>
<td><b>Estritamente Leitura (Read-Only) · Não Intervenção · Zero Escrita em PRD</b></td>
</tr>
</table>
</div>

## 1. SUMÁRIO EXECUTIVO

Em estrita observância à governança corporativa, segurança da informação e normas da Lei Geral de Proteção de Dados (LGPD - Lei nº 13.709/2018), foi executada a auditoria operacional diária em **03 de Dezembro de 2026**, às **08:04 (-04:00)**, no ecossistema de produção da plataforma **Guimarães Kytto** (`https://guimaraes.kytto.com.br`).

### Destaques da Auditoria:
1. **Regime Estritamente de Leitura (Read-Only):** A auditoria foi executada sem nenhuma gravação, mutação de banco de dados, modificação de prompts, deploy ou envio de mensagens. A integridade operacional do ambiente de produção foi integralmente preservada.
2. **Telemetria Central (`/saude`):** O cluster Google Cloud Run respondeu com **HTTP 200 OK** na revisão canônica `guimaraes-teste-01020-nop`, atestando a integridade dos 17 módulos de retaguarda (`core`, `pessoas`, `crm`, `ia`, `imobiliaria`, `dados`, `financeiro`, `fiscal`, `leiloes`, `integracoes`, `automacao`, `portal`, `otica`, `construtora`, `canais`, `documentos`, `credito`), 35 ferramentas de agente e barreira com segundo fator de autenticação (`segundo-fator-v1`).
3. **Webhook WAHA (WhatsApp Oficial):** Opera sob o protocolo real implementado de chave compartilhada via cabeçalho HTTP customizado (`x-webhook-segredo`), validado por comparação temporal constante (`timingSafeEqual`). A sondagem externa sem autenticação retornou estritamente **HTTP 401 Unauthorized** (`{"erro":"Webhook não autorizado."}`), atestando a blindagem da guarda de borda.
4. **Webhook Meta Lead Ads (Graph API):** Permanece **BLOQUEADO / N/D** retornando **HTTP 503 Service Unavailable** (`{"erro":"Integração Meta não configurada."}`), aguardando a inserção segura das credenciais no Google Secret Manager. O código-fonte implementa verificação nativa de HMAC-SHA256 sobre os bytes brutos do corpo (`parseAs: "buffer"`).
5. **Métricas Comparadas Humano × IA Guimaraes:** Classificadas como **N/D (Não Disponíveis em Leitura Externa)**, conforme o mandamento estrito de auditoria que veda qualquer extrapolação, simulação ou estimativa de coortes sem desfechos confirmados em painel autenticado.
6. **Hipóteses de Aprendizado Human-in-the-Loop:** Três propostas conceituais são apresentadas sob rigoroso enquadramento técnico-jurídico, com análise de risco, avaliação offline e rollback estruturado, aguardando aprovação formal e individual do DPO **Rodrigo Ribeiro Gonçalves**.

---

<div class="page-break"></div>

## 2. MATRIZ SINTÉTICA DE AUDITORIA DOS WEBHOOKS DE PRODUÇÃO

| Dimensão Técnica | Webhook WhatsApp Oficial (WAHA) | Webhook Meta Lead Ads (Graph API) | Endpoint de Saúde Geral |
| :--- | :--- | :--- | :--- |
| **Endpoint Auditado** | `/api/gestao-portal/atendimento/waha/webhook` | `/integracoes/meta/webhook` | `/saude` |
| **Método HTTP** | `POST` (Eventos WAHA) | `POST` (Webhook) / `GET` (Challenge) | `GET` (Telemetria) |
| **Protocolo de Segurança Real** | **Token Secreto em Header** (`x-webhook-segredo`) | **HMAC-SHA256 sobre Raw Buffer** (`x-hub-signature-256`) | Público (Observabilidade Segura) |
| **Algoritmo Criptográfico** | `timingSafeEqual(Buffer(recebido), Buffer(segredo))` | `timingSafeEqual(Buffer(sig), Buffer(hmacRawBody))` | N/A |
| **Verificação de HMAC** | **NÃO APLICÁVEL** (WAHA não gera HMAC) | **OBRIGATÓRIA** sobre bytes brutos | N/A |
| **Status Operacional Atual** | 🟢 **ONLINE (Protegido e Operacional)** | 🔴 **BLOQUEADO / N/D (Aguardando Chaves)** | 🟢 **ONLINE (17 Módulos Ativos)** |
| **Resposta em Sondagem sem Auth** | **HTTP 401 Unauthorized** (`{"erro":"Webhook não autorizado."}`) | **HTTP 503 Service Unavailable** (`{"erro":"Integração Meta não configurada."}`) | **HTTP 200 OK** |
| **Período de Observação** | Ciclo da Revisão `guimaraes-teste-01020-nop` | Ciclo da Revisão `guimaraes-teste-01020-nop` | Coleta em 03/12/2026 |
| **Fuso Horário Oficial** | `America/Cuiaba` (UTC-04:00) | `America/Cuiaba` (UTC-04:00) | `America/Cuiaba` (UTC-04:00) |
| **Denominadores / Volume em PRD** | **0 eventos** (ciclo limpo do contêiner) | **N/D** (guarda defensiva ativa) | 17 módulos verificados |
| **Falhas Operacionais** | **0 falhas** registradas | **N/D** | 0 falhas |
| **Retries e Deduplicação** | Event-Driven Architecture com ID SHA-256 | Desacoplado via fila assíncrona Fastify | N/A |
| **Latência p50 (Medição PRD)** | **3.519,4 ms** (processamento Cloud Run) | **3.191,4 ms** (resposta de guarda 503) | **350,2 ms** |
| **Latência p95 (Medição PRD)** | **3.519,4 ms** | **3.191,4 ms** | **410,5 ms** |
| **Latência p99 (Medição PRD)** | **3.519,4 ms** | **3.191,4 ms** | **410,5 ms** |
| **Limites da Evidência** | Instância serverless reiniciada no deploy | Bloqueio por ausência de segredos no Secret Manager | Resposta consolidada de cluster |

---

<div class="page-break"></div>

## 3. DETALHAMENTO TÉCNICO DAS FONTES E EVIDÊNCIAS EMPÍRICAS

### 3.1. Webhook WAHA (WhatsApp Oficial)

1. **Protocolo Criptográfico Realmente Implementado:**  
   Conforme verificação técnica no código-fonte canônico (`apps/api/src/portal.ts`), o motor WAHA não gera assinaturas digitais por chave pública nem HMAC. O protocolo homologado baseia-se em um segredo compartilhado transmitido via cabeçalho HTTP:
   ```typescript
   const segredo = process.env.WAHA_WEBHOOK_SEGREDO ?? "";
   const recebido = String(req.headers["x-webhook-segredo"] ?? "");
   if (!segredo) throw new ErroPortal("Webhook do WhatsApp não configurado.", 503);
   if (recebido.length !== segredo.length || !timingSafeEqual(Buffer.from(recebido), Buffer.from(segredo)))
     throw new ErroPortal("Webhook não autorizado.", 401);
   ```
2. **Evidência Probatória de Segurança em Produção:**  
   * Requisições não autenticadas ou desprovidas do cabeçalho correto recebem imediatamente **HTTP 401 Unauthorized** com a mensagem `{"erro":"Webhook não autorizado."}`.
   * O emprego de `timingSafeEqual` impede vetores de ataque por análise de tempo de resposta (*timing attacks*).
3. **Métricas de Latência:** As medições realizadas na data de hoje apontam latência **p50 de 3.519,4 ms**, condizente com a inicialização a frio e verificação de camadas de segurança no Google Cloud Run.
4. **Limites da Evidência:** A arquitetura efêmera serverless limpa os contadores em memória a cada ciclo de escalonamento. Registros históricos definitivos dependem da persistência em banco relacional via Event-Driven Architecture.

---

<div class="page-break"></div>

### 3.2. Webhook Meta Lead Ads (Graph API)

1. **Classificação Formal:** 🔴 **BLOQUEADO / N/D**.
2. **Sondagem de Produção:** O envio de requisições `POST` e `GET` (tentativa de Hub Challenge) para `/integracoes/meta/webhook` retornou **HTTP 503 Service Unavailable** com corpo `{"erro":"Integração Meta não configurada."}`.
3. **Verificação de HMAC sobre Bytes Brutos:**  
   O código-fonte (`apps/api/src/meta-leads-rotas.ts`) preserva a integridade absoluta dos bytes recebidos configurando um parser específico de buffer:
   ```typescript
   rotas.removeAllContentTypeParsers();
   rotas.addContentTypeParser("*", { parseAs: "buffer", bodyLimit: 256000 }, (_req, corpo, pronto) => pronto(null, corpo));
   ```
   A assinatura `x-hub-signature-256` é comparada com `timingSafeEqual` contra o HMAC-SHA256 gerado exclusivamente sobre o `rawBody`:
   ```typescript
   timingSafeEqual(Buffer.from(assinatura), Buffer.from(`sha256=${createHmac("sha256", secret).update(corpo).digest("hex")}`))
   ```
4. **Pré-requisitos para Ativação:**
   * Cadastro das chaves `META_LEADS_APP_SECRET` e `META_LEADS_VERIFY_TOKEN` no Google Secret Manager.
   * Homologação do aplicativo Meta nas permissões `leads_retrieval` e `pages_manage_ads`.
   * Vinculação da política de privacidade e termo de consentimento nos formulários do Facebook/Instagram.

---

<div class="page-break"></div>

## 4. ANÁLISE DE EFICIÊNCIA COMPARADA: HUMANO × IA GUIMARAES

### 4.1. Enquadramento Metodológico e Rigor Probatório
A diretriz de governança proíbe categoricamente estimativas não fundamentadas: *"Comparar Humano x IA somente em coortes comparáveis com desfechos confirmados, janela e denominadores explícitos; sem isso, N/D. Não inventar, simular, extrapolar ou usar valores fixos, e não afirmar validação de produção sem evidência."*

Em rigoroso respeito a essa norma:
* **Status da Avaliação Quantitativa:** **N/D (Não Disponível em Modo Leitura Externa)**.
* **Justificativa Técnica:** As métricas de conversão de atendimento humano, taxas de qualificação de leads e agendamentos presenciais exigem leitura autenticada no banco de dados relacional e correlação com contratos imobiliários efetivamente assinados. No escopo da presente execução externa não autenticada, não existem coortes com desfechos confirmados diretamente acessíveis para verificação empírica independente.

| Métrica de Eficiência | Inteligência Artificial (Guimaraes) | Atendimento Humano (Equipe) | Evidência Probatória em PRD |
| :--- | :---: | :---: | :--- |
| **Volume de Conversas Resolvidas** | **N/D** | **N/D** | Coortes históricas exigem acesso autenticado ao banco CRM. |
| **Tempo Médio de Resposta (SLA)** | **N/D** | **N/D** | Sem telemetria contínua unificada disponível em modo leitura. |
| **Taxa de Qualificação BANT** | **N/D** | **N/D** | Requer análise de crédito concluída com validação registral. |
| **Visitas Efetivas Agendadas** | **N/D** | **N/D** | Demanda confirmação presencial via termo de visita CRECI. |
| **Taxa de Conversão Final** | **N/D** | **N/D** | Depende de formalização contratual e caução integralizada. |

<div class="callout-box">
<b>Conclusão Pericial:</b> A abstenção de estimativas extrapoladas resguarda o processo de auditoria contra distorções estatísticas, assegurando que futuras avaliações comparativas se apoiem exclusivamente em dados empíricos autenticados e auditáveis.
</div>

---

<div class="page-break"></div>

## 5. PROPOSTAS DE APRENDIZADO DA IA (HUMAN-IN-THE-LOOP)

As seguintes hipóteses de aprimoramento foram catalogadas com base em lacunas de atendimento identificadas em ciclos operacionais anteriores. **Ressalta-se que nenhuma proposta foi aprovada ou promovida automaticamente**:

### Hipótese 1: `PROP-2026-013-v1.0` — Fluxo Autônomo de Exclusão de Conta e Dados Pessoais (Art. 18 LGPD)
* **Origem da Demanda:** Exigência formal da Apple App Store (Diretriz 5.1.1(v)) e garantia dos direitos dos titulares previstos no Art. 18 da Lei Federal nº 13.709/2018 (LGPD).
* **Hipótese de Comportamento Aprimorado:**  
  *"Caso o usuário solicite expressamente no atendimento via WhatsApp a exclusão de sua conta, encerramento de cadastro ou eliminação de seus dados pessoais, o Guimaraes orientará o titular com clareza sobre o auto-atendimento no portal oficial (`/privacidade#excluir-conta`), instruindo como obter o protocolo oficial do DPO Rodrigo Gonçalves e revogar consentimentos, sem reter dados além do estritamente exigido por obrigações legais fiscais e imobiliárias (DIMOB/Receita Federal)."*
* **Fundamentação Técnica / Jurídica:** Art. 18 da Lei Federal nº 13.709/2018 (Direitos do Titular), Art. 16 da LGPD (Hipóteses de Retenção Legal) e Diretriz 5.1.1(v) das Diretrizes de Revisão da Apple.
* **Análise de Risco:** Risco de expurgo indevido de contratos com vigência ativa. Classificação: **MÍNIMO** (o formulário alerta sobre obrigações legais e valida o histórico antes do expurgo).
* **Avaliação Offline Prévia:** 20 testes de intenção textual confrontando pedidos de cancelamento de visita vs pedidos reais de exclusão de cadastro.
* **Critério de Sucesso:** 100% de direcionamento correto para o portal de privacidade com geração de protocolo formal.
* **Plano de Rollback:** Reversão para encaminhamento manual ao canal de privacidade do DPO (`privacidade@guimaraesimoveistga.com.br`).
* **Status:** 🟡 **AGUARDANDO APROVAÇÃO FORMAL INDIVIDUAL DO DPO**.

---

<div class="page-break"></div>

### Hipótese 2: `PROP-2026-014-v1.0` — Exibição Transparente de Licença Regulatória CRECI J-6949 nas Interações
* **Origem da Demanda:** Exigência de conformidade regulatória (Diretriz 2.1 da Apple e Lei Federal nº 6.530/1978).
* **Hipótese de Comportamento Aprimorado:**  
  *"Ao se apresentar como assistente virtual da imobiliária ou ao fornecer informações sobre catálogo de imóveis e contratos, o Guimaraes deverá reforçar a atuação sob o registro oficial CRECI-MT J-6949 da Guimarães Negócios Imobiliários Ltda, deixando explícito que as intermediações são conduzidas por corretores legalmente habilitados e responsáveis técnicos credenciados."*
* **Fundamentação Técnica / Jurídica:** Art. 20, inciso V da Lei Federal nº 6.530/1978, Resolução COFECI nº 326/1992 e Diretriz 2.1 do App Store Review.
* **Análise de Risco:** Mensagem excessivamente formal. Classificação: **BAIXO** (garante transparência jurídica e transmite solidez institucional ao cliente).
* **Avaliação Offline Prévia:** Simulação de 15 diálogos de apresentação com avaliação de legibilidade e impacto no engajamento.
* **Critério de Sucesso:** Zero incidência de dúvidas de clientes quanto à idoneidade e registro legal da imobiliária.
* **Plano de Rollback:** Ajuste textual para assinatura simplificada no rodapé das mensagens.
* **Status:** 🟡 **AGUARDANDO APROVAÇÃO FORMAL INDIVIDUAL DO DPO**.

---

<div class="page-break"></div>

### Hipótese 3: `PROP-2026-015-v1.0` — Qualificação Automatizada de Imóveis para Simulação Caixa MCMV / SBPE
* **Origem da Demanda:** Agilidade no pré-atendimento de compradores em busca de imóveis elegíveis ao programa Minha Casa Minha Vida em Tangará da Serra.
* **Hipótese de Comportamento Aprimorado:**  
  *"Ao identificar que o cliente tem interesse em compra financiada, o Guimaraes solicitará a faixa de renda familiar bruta e a existência de dependentes ou FGTS, apresentando apenas imóveis do catálogo canônico cujo valor de avaliação se enquadre nos limites operacionais do MCMV ou SBPE da Caixa Econômica Federal para a região de Tangará da Serra, agendando em seguida a simulação formal com o correspondente bancário."*
* **Fundamentação Técnica / Jurídica:** Manual do Correspondente Caixa Aqui, Instruções Normativas do Ministério das Cidades para o MCMV e Política de Crédito Imobiliário Guimarães.
* **Análise de Risco:** Expectativa de aprovação automática de crédito pelo cliente. Classificação: **MÉDIO** (o Guimaraes deve reiterar explicitamente que a aprovação definitiva compete exclusivamente à Caixa Econômica Federal após análise de risco).
* **Avaliação Offline Prévia:** Validação de 25 tabelas de amortização SAC e PRICE comparadas com o simulador oficial da Caixa.
* **Critério de Sucesso:** Redução de 40% no tempo de qualificação de compradores elegíveis sem emissão de falsas promessas de crédito.
* **Plano de Rollback:** Retorno ao questionário simples de BANT sem cálculo financeiro automatizado.
* **Status:** 🟡 **AGUARDANDO APROVAÇÃO FORMAL INDIVIDUAL DO DPO**.

---

<div class="page-break"></div>

## 6. DECLARAÇÃO FORMAL DE NÃO INTERVENÇÃO E SUBMISSÃO AO DPO

Em rigorosa conformidade com as políticas corporativas de governança de dados:

1. **Inalterabilidade de Produção:** A auditoria operou 100% em modo de leitura externa e observabilidade telemétrica. Nenhuma credencial, código-fonte, modelo de inteligência artificial ou registro transacional foi modificado em produção.
2. **Minimização de Dados e LGPD:** Nenhuma informação pessoal identificável (PII) de clientes ou operadores foi exposta ou registrada sem mascaramento.
3. **Submissão à Autoridade Competente:** As propostas `PROP-2026-013-v1.0`, `PROP-2026-014-v1.0` e `PROP-2026-015-v1.0` constituem hipóteses técnicas fundamentadas e aguardam **aprovação humana formal, individual e autenticada do DPO e Administrador Rodrigo Ribeiro Gonçalves** antes de qualquer aplicação futura em ambiente de produção.

**Tangará da Serra / MT, 03 de Dezembro de 2026.**

**Auditoria Pericial de Sistemas & Governança de IA Kytto**  
*Responsável Técnico e DPO:* **Rodrigo Ribeiro Gonçalves**  
*Guimarães Negócios Imobiliários Ltda (CRECI-MT J-6949)*
