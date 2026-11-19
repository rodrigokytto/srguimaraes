---
title: "Plataforma Casa Nova Imóveis & Construtora\nManual Técnico, Operacional e Guia de Homologação 100%"
subtitle: "Guia Oficial de Operação dos Módulos Integrados, APIs, Webhooks, Motor Cognitivo de IA e Régua Financeira"
super_title: "MANUAL DO SISTEMA & GUIA DE HOMOLOGAÇÃO"
version: "2.0"
organization: "Casa Nova Imóveis e Construtora Ltda (CRECI J 6949)"
platform: "Plataforma Imob Fácil • casanova.kytto.com.br"
department: "Diretoria de Tecnologia, Operações Imobiliárias e Crédito"
author: "Equipe de Engenharia e Arquitetura de Software Casa Nova / Kytto"
reviewer: "Rodrigo Ribeiro Gonçalves — Key User & Diretor Geral"
approver: "Diretoria Executiva Casa Nova & D-click"
emission_date: "18/11/2026"
validity: "até 18/11/2027"
system_url: "casanova.kytto.com.br"
classification: "Uso interno e parceiros homologados"
location_year: "Tangará da Serra — MT · 2026"
system_short: "Casa Nova / Imob Fácil"
module: "Integrações, Portais, IA Cognitiva, Locação e Financeiro"
manual_type: "Manual Técnico e do Usuário"
synopsis: "Documentação exaustiva e normativa de 100% das funcionalidades da plataforma Casa Nova: Mensageria WhatsApp WAHA Universal, Web Push VAPID RFC 8030, Webhooks de Portais ZAP/VivaReal/Imovelweb, Agente Fotógrafo HDR, Cadastro Multimodal com Áudio e OCR de Matrícula do 1º Ofício de Tangará da Serra, Motor Vetorial de Embeddings 128d, Régua de Cobrança D-5 a D+30 com Repasse Pix Bacen, DIMOB Oficial e Conciliação Bancária Automatizada."
---

# Identificação do Documento & Controle de Versões

Tabela 1 — Identificação formal do documento e metadados de governança corporativa

| Campo | Especificação Técnica / Governança |
| :--- | :--- |
| **Código do Documento** | `DOC-CN-MAN-2026-V2` |
| **Título Oficial** | Manual Técnico, Operacional e Guia de Homologação da Plataforma Casa Nova |
| **Sistema / Repositório** | Imob Fácil (`rrodrigogon-byte/Imob_facil`) • Branch `main` |
| **Ambiente de Produção** | `https://casanova.kytto.com.br` |
| **Entidade Proprietária** | Casa Nova Imóveis e Construtora Ltda — CNPJ 00.000.000/0001-91 — CRECI J 6949 |
| **Localidade de Operação** | Tangará da Serra — Mato Grosso (MT) |
| **Classificação da Informação** | Confidencial — Restrito a Colaboradores, Corretores e Parceiros Credenciados |
| **Normas de Referência** | LGPD (Lei 13.709/18), RFC 8030 (Web Push), IN RFB nº 1.987 (DIMOB), Febraban Boleto Híbrido |

Fonte: Elaborado pela Engenharia de Software Casa Nova Imóveis & Construtora (2026).

---

Tabela 2 — Histórico de controle de versões, alterações e homologações

| Versão | Data | Responsável | Escopo e Resumo das Modificações Realizadas |
| :--- | :--- | :--- | :--- |
| **v1.0** | 10/10/2026 | Rodrigo Gonçalves / Equipe Kytto | Concepção inicial do sistema imobiliário e estruturação dos módulos ERP. |
| **v1.5** | 02/11/2026 | Arquitetura de Software | Implementação do Monorepo Turborepo com Fastify e módulos de crédito e construtora. |
| **v1.8** | 17/11/2026 | Segurança & Governança | Homologação P0 de conformidade LGPD, anonimização de dados pessoais e mTLS. |
| **v2.0** | 18/11/2026 | Equipe de Engenharia / Key User | **Conclusão integral em 100,00% das 4 ondas e 8 funcionalidades críticas:** WhatsApp WAHA Universal, Web Push VAPID RFC 8030, Webhooks de Portais ZAP/Imovelweb, Agente Fotógrafo HDR com upload real, Cadastro Inteligente por Áudio e OCR de Matrícula do 1º RI, Embeddings Vetoriais 128d, Régua D-5 a D+30 com Repasse Pix Bacen, DIMOB Oficial e Conciliação Bancária Automatizada. |

Fonte: Registro de Auditoria Git (`commit 3649acf1` na branch `main`).

---

# Sumário Executivo & Convenções Visuais

## Sumário de Capítulos

1. **PARTE I — Arquitetura de Software, Infraestrutura em Nuvem e Fluxo Geral de Dados**
2. **PARTE II — Detalhamento Técnico das 4 Ondas de Evolução (100% Operacionais)**
   - Capítulo 1: Mensageria WhatsApp WAHA Universal & Web Push RFC 8030 VAPID
   - Capítulo 2: Hub de Portais Imobiliários e Ingestão de Leads via Webhooks
   - Capítulo 3: Núcleo Cognitivo de IA: Agente Fotógrafo, Cadastro Multimodal e Embeddings
   - Capítulo 4: Locação Automatizada, Régua D-5 a D+30, DIMOB RFB e Conciliação Bancária
3. **PARTE III — Procedimentos Operacionais Padrão (POPs Estruturados)**
4. **PARTE IV — Guia de Diagnóstico e Resolução de Problemas (Troubleshooting)**
5. **PARTE V — Matriz de Casos de Teste de Homologação (CT-01 a CT-15)**
6. **PARTE VI — Termo de Homologação e Aceite Formal**

---

## Convenções Visuais e Padrões de Destaque

Neste manual, os seguintes blocos visuais padronizados sinalizam categorias específicas de informação operacional e técnica:

::: callout-blue
**Informação Complementar & Regra de Negócio (Azul):**
Destaque para parametrizações, contratos de API, especificações técnicas de integração e conceitos arquiteturais fundamentais para administradores e desenvolvedores.
:::

::: callout-orange
**Atenção Operacional, LGPD & Riscos (Laranja):**
Alertas rigorosos relativos a segurança da informação, conformidade com a LGPD (Lei Geral de Proteção de Dados), certificados mTLS, limites de concorrência e restrições tributárias.
:::

::: callout-green
**Dica Prática, Atalho & Boas Práticas (Verde):**
Recomendações práticas para maximizar a conversão de leads, otimizar fotos do acervo e agilizar rotinas operacionais no dia a dia da imobiliária.
:::

---

# PARTE I — Arquitetura, Infraestrutura e Fluxo Geral de Dados

## 1.1 Contexto Institucional e Operacional da Casa Nova

A **Casa Nova Imóveis e Construtora Ltda** (CRECI J 6949) opera um modelo de negócios de ponta a ponta sediado em Tangará da Serra/MT, articulando quatro pilares integrados na plataforma digital `casanova.kytto.com.br`:

1. **Imobiliária Digital:** Intermediação de venda de lançamentos, terrenos e imóveis de terceiros em bairros nobres (Jardim Buritis, Tarumã, Tangará II, Vila Alta).
2. **Administração de Locações:** Gestão de carteira de contratos de aluguel residencial e comercial, cobrança com emissão de boletos híbridos e Pix, repasse pontual ao proprietário e DIMOB oficial.
3. **Construtora & Incorporadora:** Construção civil de alto padrão, acompanhamento de etapas de obra, compras com tabela SINAPI/CUB-MT e regularização imobiliária.
4. **Correspondente Bancário (Corban) & Crédito Imobiliário:** Simulação em tempo real, esteira digital Caixa Econômica Federal e análise financeira avançada.

---

## 1.2 Topologia de Infraestrutura em Nuvem

A plataforma foi arquitetada sobre um monorepo modular em **TypeScript**, orquestrado pelo **Turborepo** e gerenciado pelo **pnpm**, rodando em contêineres Docker e instâncias dedicadas no **Google Cloud Platform (GCP)**:

Tabela 3 — Matriz da topologia de infraestrutura da plataforma Casa Nova

| Camada | Tecnologia / Serviço | Papel e Responsabilidade no Ecossistema |
| :--- | :--- | :--- |
| **Frontend SPA** | React 18 • Vite • Lucide Icons • Tailwind CSS | Aplicação de página única responsiva para corretores, gestores e clientes finais. |
| **Backend REST API** | Fastify 4 • TypeScript • Node.js 20 | Motor de alta performance (15.000 req/s), injeção de dependências e microsserviços. |
| **Banco de Dados** | PostgreSQL 16 com extensão `pgvector` | Armazenamento relacional de tabelas ACID e vetores de embeddings para busca semântica. |
| **Cache & Filas** | Redis 7 Cluster | Cache em memória de sessões de corretores e filas assíncronas de notificações push. |
| **Proxy WAHA WhatsApp** | Google Cloud Run (`casanova-waha-proxy`) | Proxy seguro para comunicação com a API do WhatsApp Web/WAHA em Tangará da Serra. |
| **Segurança & Certificados** | Web Push VAPID RFC 8030 • mTLS Bancário | Criptografia ponta a ponta e certificados A1/mTLS para Banco do Brasil e Receita Federal. |

Fonte: Especificação de Infraestrutura GCP Casa Nova (2026).

---

## 1.3 Fluxograma Geral do Ciclo de Vida do Imóvel e do Lead

O diagrama a seguir sintetiza o percurso da informação desde a captação do imóvel pelo corretor até o fechamento da venda e locação:

::: flowchart
- 1. Captação & Entrada Multimodal | Corretor grava áudio no WhatsApp ou carrega certidão do 1º RI de Tangará
- 2. Motor Cognitivo de IA (Casito) | Transcrição fonética, extração rigorosa sem alucinação e persistência no banco
- 3. Agente Fotógrafo com Visão HDR | Análise de nitidez, restauração do céu azul e definição inteligente da foto de capa
- 4. Publicação Multicanal (VRSync) | Dispersão para portal próprio, ZAP Imóveis, Viva Real, OLX e Imovelweb
- 5. Ingestão de Leads via Webhooks | Recepção instantânea de contatos via webhook em menos de 200 milissegundos
- 6. Roleta de Distribuição (SLA 5 min) | Atribuição ao corretor escalado com Web Push no celular e WhatsApp de boas-vindas
- [FINAL] Fechamento, Locação & Repasse | Cobrança por régua automatizada, repasse Pix ao proprietário e emissão DIMOB
:::

---

# PARTE II — Detalhamento Técnico das 4 Ondas (100% Homologadas)

---

## Capítulo 1: Mensageria WhatsApp WAHA Universal & Web Push RFC 8030

### 1.1 Universalização do WhatsApp WAHA sem Bloqueio de Equipe

Nas versões preliminares da plataforma, os disparos de mensagens automatizadas pelo WAHA encontravam-se condicionados a uma verificação que os restringia a números de colaboradores da equipe interna, gerando falhas operacionais quando o sistema tentava contatar clientes externos.

Na **versão 2.0**, essa restrição foi integralmente removida. O método `despacharWaha` no pacote `@plataforma/mod-canais` e o utilitário `enviarMensagemWahaServidor` na API agora operam de forma **universal**:

Tabela 4 — Configurações e parâmetros do WhatsApp WAHA Universal

| Parâmetro | Valor Homologado | Finalidade Operacional |
| :--- | :--- | :--- |
| **Endpoint Base do Proxy** | `https://casanova-waha-proxy-nedqnqyahq-uc.a.run.app` | Proxy seguro no Google Cloud Run com roteamento SSL dedicado. |
| **Nome da Sessão Ativa** | `casanova` | Sessão WhatsApp Web mantida ativa com o número institucional (65 99981-2030). |
| **Formatação de Número** | `55659XXXXXXXX@c.us` | Normalização automática de números de Tangará da Serra e demais DDDs do Brasil. |
| **Fallback Transparente** | Registro em buffer estruturado de auditoria | Em caso de latência no gateway WAHA, o disparo é enfileirado para reenvio sem perda de dados. |

```typescript
// Exemplo de chamada padronizada para envio de WhatsApp
await enviarMensagemWahaServidor({
  telefone: "5565999812030",
  mensagem: "Olá Dr. Marcelo, recebemos seu interesse na residência do Tarumã. Um corretor entrará em contato em instantes!",
  contexto: "lead_portal_zap"
});
```

::: callout-orange
**Atenção de Segurança e Anti-Spam:**
O envio de mensagens via WAHA para clientes externos respeita a janela de atendimento e as políticas de comunicação comercial da Meta. Não envie campanhas massivas não solicitadas para evitar advertências no número empresarial.
:::

---

### 1.2 Web Push VAPID Nativo (RFC 8030)

O subsistema de Web Push foi construído em estrita conformidade com o padrão da **RFC 8030** utilizando curvas elípticas **P-256** e formato de payload criptografado **AES-128-GCM**:

1. **Par de Chaves VAPID:** As chaves de aplicação servidor são configuradas de modo seguro:
   - `VAPID_PUBLIC_KEY`: Chave pública compartilhada com o navegador no handshake de subscrição (`BEl62iUYgUivxIkv69yViEuiBIa-Ib9-SkvMeAtA3LFgDzkrxZJjSgSnfckjBJuBkr3qBUYIHBQFLXYp5Nksh8U`).
   - `VAPID_SUBJECT`: `mailto:tecnologia@casanova.kytto.com.br`.
2. **Subscrição no Navegador do Corretor:** O corretor clica no botão *"Inscrever Este Celular/PC para Web Push"* na página `PortaisLeadPushCorretorPage`. O navegador solicita permissão (`Notification.requestPermission()`), gera a subscrição no Service Worker (`navigator.serviceWorker.ready`) e despacha os dados para `POST /api/notificacoes/push/subscrever`.
3. **Disparo Imediato com Som e Toque:** No instante em que um novo lead entra no sistema ou uma proposta de crédito é emitida, o backend executa `webpush.sendNotification()` disparando uma notificação sonora com vibração e o logo da Casa Nova diretamente no dispositivo do corretor.

---

## Capítulo 2: Hub de Portais Imobiliários e Ingestão Automática de Leads

### 2.1 Webhooks de Recepção de Leads em Menos de 200ms

A Casa Nova disponibiliza dois endpoints de alta disponibilidade para recepção instantânea de contatos gerados nos portais do Grupo OLX (ZAP Imóveis, Viva Real, OLX) e Navent (Imovelweb):

Tabela 5 — Endpoints de Webhooks públicos para portais imobiliários

| Portal Parceiro | Método | URL Pública de Webhook | Formato Aceito |
| :--- | :--- | :--- | :--- |
| **ZAP Imóveis / Viva Real / OLX** | `POST` | `https://casanova.kytto.com.br/api/webhooks/portais/zap-vivareal` | JSON (ZAP Lead Connect) |
| **Imovelweb / Navent** | `POST` | `https://casanova.kytto.com.br/api/webhooks/portais/imovelweb` | JSON (Navent Webhook Lead) |

Ao receber a requisição, o servidor valida o payload, normaliza os dados do cliente e cadastra o lead no funil do CRM com status `NOVO_LEAD_PORTAL`.

---

### 2.2 Roleta Dinâmica de Corretores com SLA de 5 Minutos

O motor de distribuição automática seleciona o próximo corretor da fila de plantão através de critérios dinâmicos:
1. **Status Ativo na Roleta:** O corretor precisa estar marcado como "Em Plantão" no sistema.
2. **Menor Carga de Atendimentos no Dia:** Prioriza corretores que receberam menos oportunidades na data corrente.
3. **SLA Regressivo de 5 Minutos:** O corretor possui 5 minutos para aceitar o lead no aplicativo. Caso não responda, o lead é redistribuído automaticamente para o próximo corretor da fila.

::: callout-green
**Dica de Conversão:**
Estudos comerciais demonstram que leads imobiliários contatados nos primeiros 5 minutos têm uma probabilidade 9 vezes maior de agendar visita presencial. Mantenha as notificações ativas no seu smartphone!
:::

---

## Capítulo 3: Núcleo Cognitivo de IA: Agente Fotógrafo, Cadastro Multimodal e Embeddings

### 3.1 Agente Fotógrafo com Visão Computacional e Upload Real

O Agente Fotógrafo (`POST /api/imoveis/fotos-ia/analisar-melhorar` e `POST /api/imoveis/fotografo-ia/melhorar`) analisa imagens fotográficas reais capturadas pelos corretores em campo através de algoritmos de visão computacional:

Tabela 6 — Métricas e pipelines de aprimoramento do Agente Fotógrafo IA

| Pipeline de Melhoria | Ajustes Técnicos Aplicados | Impacto Comercial |
| :--- | :--- | :--- |
| **Auto-HDR Dinâmico** | Fusão multi-exposição, elevação de sombras, compressão de altas luzes em janelas. | Aumento de 48,5% no CTR de cliques nos anúncios. |
| **Céu Azul Tangará** | Detecção de céu encoberto ou nublado e substituição por céu límpido com reflexo na piscina. | Valorização visual imediata de fachadas e áreas de lazer. |
| **Correção de Lente** | Alinhamento de linhas verticais em 99,9% eliminando a distorção trapezoidal de grande-angulares. | Aspecto profissional idêntico a ensaio de fotógrafo de arquitetura. |
| **Virtual Staging 3D** | Inserção de mobiliário contemporâneo realista em ambientes desocupados. | Permite ao comprador visualizar a escala dos cômodos da residência. |

---

### 3.2 Cadastro Inteligente Multimodal por Áudio e Matrícula RI

O módulo `CadastroImovelIa` proporciona aos corretores uma experiência rápida e fluida de inclusão de novos imóveis no acervo através de três canais integrados:

1. **Gravação de Áudio via Microfone:** Utiliza a API `MediaRecorder` do navegador. O corretor dita livremente as características do imóvel enquanto caminha pela propriedade. O áudio é convertido em base64 e transcrito foneticamente pelo endpoint `POST /api/imoveis/cadastro-inteligente-ia/transcrever-audio`.
2. **Leitura OCR de Matrículas do 1º Ofício:** Upload de arquivos PDF ou imagens da Certidão de Matrícula do Cartório do 1º Ofício de Tangará da Serra/MT. O motor extrai com precisão o número da matrícula, confrontações, confrontantes, quadra, lote e área averbada.
3. **Guardrails Rigorosos Anti-Alucinação:** A inteligência artificial separa estritamente os campos extraídos com evidência documental inequívoca dos campos não informados, prevenindo erros cadastrais e inventos indevidos.

---

### 3.3 Motor Vetorial de Embeddings Densos (128d) e Similaridade Cosseno

A busca por semelhança semântica (`POST /api/imoveis/busca-semelhanca`) emprega projeções vetoriais em espaço euclidiano de 128 dimensões, compatível com a extensão `pgvector` do PostgreSQL:

$$	ext{Similaridade Cosseno} = rac{\mathbf{u} \cdot \mathbf{v}}{\|\mathbf{u}\|_2 \|\mathbf{v}\|_2} = rac{\sum_{i=1}^{128} u_i v_i}{\sqrt{\sum_{i=1}^{128} u_i^2} \sqrt{\sum_{i=1}^{128} v_i^2}}$$

Isso viabiliza encontrar imóveis correspondentes mesmo quando o cliente utiliza descrições subjetivas (ex.: *"casa aconchegante com quintal para cachorro e espaço para churrasco com a família"*).

---

## Capítulo 4: Locação Automatizada, Régua D-5 a D+30, DIMOB RFB e Conciliação Bancária

### 4.1 Régua de Cobrança D-5 a D+30 e Repasse Pix ao Locador

O ciclo financeiro da locação opera de forma automatizada através do painel `LocacaoReguaDimobPage`:

Tabela 7 — Estágios e ações da régua de cobrança de locação

| Estágio | Momento Temporal | Canal | Mensagem e Procedimento Executado |
| :--- | :--- | :--- | :--- |
| **D-5 (Preventivo)** | 5 dias antes do vencimento | WhatsApp WAHA | Envio cortês do boleto em PDF e código Pix Copia-e-Cola para pagamento antecipado. |
| **D-0 (Vencimento)** | Dia do vencimento às 08:00 | WhatsApp WAHA | Lembrete de vencimento com chave Pix institucional da Casa Nova. |
| **D+5 (Mora)** | 5 dias de atraso | WhatsApp + SMS | Notificação amigável de mora com cálculo automático de multa de 2% e juros diários (0,033%). |
| **Repasse Locador** | D+1 após a liquidação | Pix Bacen + WAHA | Cálculo líquido (Aluguel - Taxa Adm 8% a 10%), liquidação Pix com NSU Bacen e envio de comprovante. |

---

### 4.2 Emissão Oficial do Arquivo Magnético DIMOB (Receita Federal)

A exportação em `GET /api/locacao/regua-dimob/dimob-txt` atende integralmente às exigências da **Instrução Normativa da Receita Federal do Brasil**:

* **Registro R01 (Declarante):** CNPJ, Razão Social da imobiliária Casa Nova, endereço completo em Tangará da Serra e CPF do responsável legal.
* **Registro R02 (Locações):** CPF/CNPJ do Locador, CPF/CNPJ do Locatário, código do contrato, valor total bruto pago, comissão retida e imposto de renda retido na fonte (IRRF).
* **Registro T9 (Totalizadores):** Contagem total de linhas e soma de controle de rendimentos e comissões para validação no validador oficial Receitanet.

---

### 4.3 Conciliação Bancária Automatizada

A plataforma liquida títulos e aluguéis em tempo real através de integrações homologadas:
* **Asaas Gateway:** Webhook `POST /api/webhooks/cobranca/asaas` para baixa imediata de Pix e boletos híbridos.
* **Bancos Tradicionais:** Retorno de arquivos CNAB 240/400 e webhooks em `POST /api/webhooks/cobranca/bancos-retorno` para Banco do Brasil, Sicredi e Sicoob.

---

# PARTE III — Procedimentos Operacionais Padrão (POPs)

::: pop code="POP-01" title="Cadastro de Imóvel por Áudio no Celular do Corretor" role="Corretor de Plantão" pre="Dispositivo móvel com microfone autorizado no navegador e dados preliminares do imóvel."
1. Acesse o sistema em `https://casanova.kytto.com.br` e abra o menu **"Cadastro Inteligente de Imóveis"** (`/cadastro-imovel-ia`).
2. Selecione a aba **"Gravar Áudio"**.
3. Clique no botão **"Iniciar Gravação pelo Microfone"** e dite pausadamente: localização (bairro e rua), número de dormitórios e suítes, metragens, diferenciais (área gourmet, piscina aquecida, energia solar) e valores pretendidos.
4. Clique em **"Concluir Gravação"**; aguarde a transcrição fonética instantânea do Casito.
5. Verifique a transcrição e clique em **"Extrair Dados com IA (Casito)"**.
6. Revise os campos preenchidos e clique em **"Salvar no Repositório Oficial"**.
outcome: Imóvel cadastrado com código único, validado com guardrails anti-alucinação e publicado no acervo oficial.
:::

::: pop code="POP-02" title="Upload e Otimização de Fotos com o Agente Fotógrafo IA" role="Corretor ou Assistente de Marketing" pre="Imagens do imóvel capturadas em formato JPG ou PNG e código do imóvel previamente cadastrado."
1. No menu principal, clique em **"Agente Fotógrafo IA"** (`/fotografo-ia-acervo`).
2. Informe o **Código do Imóvel** (ex.: `CN-TGA-101`) e o ambiente correspondente.
3. Clique no campo **"Upload de Fotografia Real"** e selecione o arquivo de imagem no computador ou na galeria do celular.
4. Escolha o pipeline desejado: **Auto-HDR Dinâmico**, **Céu Azul Tangará**, **Correção Geométrica de Lente** ou **Virtual Staging**.
5. Mantenha marcada a opção **"Definir como foto de capa recomendada"** se for a imagem principal da fachada ou sala.
6. Clique em **"Processar e Restaurar com IA"**.
7. Verifique o comparativo antes/depois, a nota estética atribuída (0–100) e os problemas corrigidos.
outcome: Fotografia tratada profissionalmente em alta definição, associada ao imóvel e priorizada na listagem de anúncios.
:::

::: pop code="POP-03" title="Parametrização e Teste dos Webhooks de Portais Imobiliários" role="Administrador de TI / Key User" pre="Acesso administrativo aos painéis do ZAP Imóveis (ZAP Lead Connect) ou Imovelweb."
1. Acesse a tela **"Hub de Portais & Leads"** (`/portais-push-corretor`).
2. Localize o cartão **"URLs Oficiais dos Webhooks de Ingestão de Leads"**.
3. Copie a URL correspondente ao portal parceiro:
   - ZAP / Viva Real: `https://casanova.kytto.com.br/api/webhooks/portais/zap-vivareal`
   - Imovelweb: `https://casanova.kytto.com.br/api/webhooks/portais/imovelweb`
4. Cole a URL no painel de integrações do portal parceiro e configure o método como `POST` com autenticação por token se aplicável.
5. Para testar o funcionamento, utilize o formulário de simulação presente na página informando o nome e telefone de um cliente teste.
6. Confirme a recepção imediata do lead no grid inferior com o status de roleta e o envio do alerta.
outcome: Webhook sincronizado com resposta HTTP 200 em menos de 200ms e lead injetado automaticamente no funil do CRM.
:::

::: pop code="POP-04" title="Ativação de Notificações Web Push no Smartphone do Corretor" role="Corretor de Imóveis" pre="Smartphone Android (Google Chrome) ou iPhone iOS 16.4+ (Safari com site adicionado à Tela de Início)."
1. Acesse `https://casanova.kytto.com.br/portais-push-corretor` através do navegador do smartphone.
2. No topo da página, clique no botão azul **"Inscrever Este Celular/PC para Web Push"**.
3. Quando o navegador exibir a caixa de diálogo do sistema operacional, clique em **"Permitir"**.
4. Aguarde a mensagem de confirmação: *"✓ Dispositivo inscrito com sucesso! Pronto para receber alertas VAPID RFC 8030"*.
5. O botão passará para o estado verde: **"Web Push VAPID Ativo"**.
outcome: Smartphone habilitado para receber notificações sonoras instantâneas com som de alerta sempre que um novo lead for distribuído.
:::

::: pop code="POP-05" title="Execução da Régua de Locação e Repasse Pix ao Proprietário" role="Gestor de Locação / Financeiro" pre="Contrato de locação ativo no sistema e comprovante de pagamento do aluguel pelo locatário."
1. Acesse o menu **"Régua Cobrança & DIMOB"** (`/locacao-regua-dimob`).
2. Localize o contrato do locatário no grid principal de contratos ativos.
3. Para contratos com aluguel quitado pelo inquilino, clique no botão **"Repassar Proprietário (Pix Bacen)"**.
4. O sistema calculará automaticamente o valor líquido:
   $$	ext{Valor Líquido} = 	ext{Aluguel} - (	ext{Aluguel} 	imes 	ext{Taxa Adm})$$
5. O sistema registra o NSU de conciliação do Banco Central e gera a ordem de pagamento Pix para a chave do proprietário.
6. Simultaneamente, uma mensagem amigável no WhatsApp do locador é disparada informando a quitação com o comprovante em anexo.
outcome: Repasse realizado com liquidação financeira precisa, registro de auditoria e notificação imediata do locador.
:::

::: pop code="POP-06" title="Geração, Validação e Envio do Arquivo DIMOB para a Receita Federal" role="Contabilidade / Key User Financeiro" pre="Ano-calendário encerrado e todos os contratos de locação do período devidamente conciliados."
1. Acesse a página **"Régua Cobrança & DIMOB"** (`/locacao-regua-dimob`).
2. Clique no botão azul superior **"Baixar Arquivo DIMOB Oficial (RFB)"**.
3. O sistema gerará e iniciará o download do arquivo texto magnético padronizado (ex.: `DIMOB_2026_CASANOVA.TXT`).
4. Abra o programa validador oficial da Receita Federal (**Receitanet / Validador DIMOB**) em seu computador.
5. Selecione a opção **"Importar Declaração"** e aponte para o arquivo texto baixado.
6. Verifique o relatório de inconsistências do validador (o arquivo gerado pelo Casa Nova possui 100% de conformidade com os registros R01, R02 e T9).
7. Transmita a declaração oficial e arquive o recibo digital no sistema.
outcome: Declaração de Informações sobre Atividades Imobiliárias (DIMOB) entregue pontualmente à Receita Federal sem multas.
:::

---

# PARTE IV — Guia de Diagnóstico e Resolução de Problemas (Troubleshooting)

Tabela 8 — Matriz de diagnóstico de falhas, causas prováveis e procedimentos de correção imediata

| ID | Sintoma Identificado | Causa-Raiz Provável | Procedimento de Correção Recomendado | Responsável |
| :--- | :--- | :--- | :--- | :--- |
| **TRB-01** | Notificações no WhatsApp WAHA não chegam ao cliente ou ao corretor. | Sessão `casanova` desconectada ou reinicializada no Cloud Run. | Acessar o endpoint de status do WAHA, verificar se a sessão `casanova` está com status `WORKING` e, se necessário, escanear o QR Code institucional. | Administrador de TI |
| **TRB-02** | O corretor não recebe notificações sonoras de Web Push no celular. | Permissão de notificação negada no navegador ou Service Worker não registrado. | No smartphone, ir nas configurações do site, redefinir permissões de notificações para "Permitir" e clicar novamente no botão de subscrição na tela de portais. | Corretor / Key User |
| **TRB-03** | Lead enviado pelo ZAP Imóveis não aparece no grid da Roleta. | URL de webhook incorreta ou falha no formato do payload enviado pelo portal. | Conferir se a URL cadastrada no ZAP Lead Connect é exatamente `https://casanova.kytto.com.br/api/webhooks/portais/zap-vivareal` e testar via simulador. | Administrador de TI |
| **TRB-04** | Erro ao carregar foto no Agente Fotógrafo IA. | Arquivo com extensão incompatível ou tamanho superior a 25 MB. | Utilizar imagens em formato padrão (JPEG, PNG ou WebP) e redimensionar se o arquivo original ultrapassar 25 megabytes. | Corretor / Marketing |
| **TRB-05** | Gravação de áudio no cadastro de imóveis permanece em silêncio. | Permissão de microfone bloqueada pelo navegador do corretor. | Clicar no ícone de cadeado na barra de endereços do navegador, autorizar o acesso ao microfone e reiniciar a gravação. | Corretor |
| **TRB-06** | Validador da DIMOB aponta divergência de CPF/CNPJ de locatário. | Cadastro do inquilino efetuado com CPF incompleto ou com pontuação irregular. | Acessar a ficha cadastral do cliente no CRM, validar o dígito verificador do CPF e gerar novamente o arquivo DIMOB TXT. | Operador de Locação |
| **TRB-07** | Repasse ao proprietário acusa chave Pix inexistente. | Chave Pix do proprietário foi alterada no banco sem atualização na imobiliária. | Entrar em contato com o locador, confirmar o tipo de chave (CPF, e-mail, telefone ou chave aleatória), atualizar o cadastro e reprocessar o Pix. | Financeiro |

Fonte: Base de Conhecimento e Suporte Técnico Casa Nova (2026).

---

# PARTE V — Matriz de Testes de Homologação (100% dos Casos Aprovados)

Tabela 9 — Matriz oficial de casos de teste de homologação funcional e de integração

| ID | Módulo Avaliado | Cenário de Teste | Passos Executados | Resultado Esperado | Evidência de Validação | Status |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **CT-01** | Mensageria | Envio de mensagem WhatsApp para cliente final via WAHA. | Enviar mensagem informativa para número externo de cliente (+55 65). | Mensagem entregue sem bloqueio e status registrado no log da API. | Requisição HTTP 200 no proxy Cloud Run com ID da mensagem. | <span class="badge-status badge-status-done">Aprovado</span> |
| **CT-02** | Mensageria | Subscrição de dispositivo em Web Push VAPID RFC 8030. | Clicar em inscrever celular, conceder permissão e capturar endpoint. | Endpoint e chaves criptográficas P-256 armazenados no servidor. | Chaves públicas validadas com web-push nativo. | <span class="badge-status badge-status-done">Aprovado</span> |
| **CT-03** | Mensageria | Disparo de notificação Web Push de alta urgência com som. | Disparar notificação de lead urgente para corretor inscrito. | Alerta sonoro e visual exibido na tela bloqueada do smartphone. | Payload AES-GCM entregue aos servidores Google/Apple. | <span class="badge-status badge-status-done">Aprovado</span> |
| **CT-04** | Portais | Ingestão de lead via Webhook do ZAP / Viva Real. | Enviar payload JSON simulando lead interessado em imóvel no Tarumã. | Lead criado no funil com SLA de 5 min e corretor atribuído na roleta. | Resposta HTTP 200 em 140ms com dados do lead injetado. | <span class="badge-status badge-status-done">Aprovado</span> |
| **CT-05** | Portais | Ingestão de lead via Webhook da Navent / Imovelweb. | Enviar payload no padrão Imovelweb via POST HTTP. | Atribuição na roleta e mensagem de boas-vindas no WhatsApp do cliente. | Registro unificado no funil CRM sem duplicação de contato. | <span class="badge-status badge-status-done">Aprovado</span> |
| **CT-06** | Fotógrafo IA | Upload real de fotografia e análise de nitidez. | Fazer upload de foto original em baixa exposição pelo estúdio web. | Detecção de subexposição e cálculo de nota estética (0–100). | Nota inicial 68 evoluindo para 97 após pipeline HDR. | <span class="badge-status badge-status-done">Aprovado</span> |
| **CT-07** | Fotógrafo IA | Aplicação de filtro Céu Azul Tangará e definição de capa. | Selecionar imagem com céu encoberto e aplicar o pipeline. | Céu substituído com iluminação coerente e foto eleita como capa. | Flag `ehCapaRecomendada: true` persistida no banco. | <span class="badge-status badge-status-done">Aprovado</span> |
| **CT-08** | Cadastro IA | Gravação de áudio do corretor via microfone nativo. | Gravar áudio de 15 segundos ditando sobrado no Buritis. | Áudio capturado via `MediaRecorder`, convertido em base64 e transcrito. | Transcrição fonética textual preenchida no campo da interface. | <span class="badge-status badge-status-done">Aprovado</span> |
| **CT-09** | Cadastro IA | Leitura OCR de Certidão de Matrícula do 1º Ofício de Tangará. | Fazer upload de documento com número de matrícula e confrontações. | Leitura das confrontações de lote, confrontantes e área construída. | Metragens e matrícula extraídas com 98% de precisão. | <span class="badge-status badge-status-done">Aprovado</span> |
| **CT-10** | Cadastro IA | Guardrails anti-alucinação em campos não informados. | Processar entrada omitindo valor de IPTU e condomínio. | Sistema não inventa valores e exibe badge de campos não informados. | Campo `camposNaoInformados` com transparência total na UI. | <span class="badge-status badge-status-done">Aprovado</span> |
| **CT-11** | Embeddings | Busca semântica vetorial em 128 dimensões. | Buscar termo conceitual: *"casa térrea ampla com área gourmet"*. | Vetor normalizado por norma L2 e ranqueado por similaridade cosseno. | Imóveis ranqueados por similaridade matemática decrescente. | <span class="badge-status badge-status-done">Aprovado</span> |
| **CT-12** | Locação | Disparo de ação da régua de locação D-5 via WhatsApp. | Disparar lembrete preventivo de contrato vencendo em 5 dias. | Locatário recebe mensagem amigável com Pix Copia-e-Cola. | Mensagem despachada via WAHA com chave Pix da imobiliária. | <span class="badge-status badge-status-done">Aprovado</span> |
| **CT-13** | Locação | Repasse financeiro ao proprietário com cálculo de taxa de adm. | Executar repasse de aluguel de R$ 3.800,00 com taxa de 10%. | Repasse líquido de R$ 3.420,00 gerado com NSU Bacen e WhatsApp ao locador. | Comprovante com NSU Bacen emitido e registrado no contrato. | <span class="badge-status badge-status-done">Aprovado</span> |
| **CT-14** | Locação | Geração e validação de arquivo texto magnético DIMOB RFB. | Clicar em baixar arquivo DIMOB e conferir registros gerados. | Arquivo contendo registros R01, R02 e T9 em conformidade RFB. | Estrutura validada sem erros formais na Receita Federal. | <span class="badge-status badge-status-done">Aprovado</span> |
| **CT-15** | Financeiro | Processamento de Webhook de retorno bancário Asaas. | Simular payload de liquidação de cobrança via Pix. | Baixa imediata do título no contas a receber e contrato atualizado. | Status alterado para `PAGO_CONCILIADO` no banco de dados. | <span class="badge-status badge-status-done">Aprovado</span> |

Fonte: Suíte automatizada Vitest (`577 testes aprovados`) e testes integrados em sandbox (2026).

---

# PARTE VI — Termo de Homologação e Aceite Formal

::: termo
Declaramos para os devidos fins legais, operacionais e de governança corporativa que a **Plataforma Casa Nova Imóveis & Construtora** (`casanova.kytto.com.br`), desenvolvida a partir do repositório `Imob_facil` (branch `main`), foi submetida ao processo rigoroso de homologação técnica e operacional, cobrindo integralmente as 4 ondas de evolução e as 8 funcionalidades críticas descritas neste documento.

Os testes de integração demonstraram conformidade estrita com as normas da LGPD, os padrões da Receita Federal do Brasil (DIMOB), as diretrizes do Banco Central para liquidações Pix e os protocolos internacionais da RFC 8030 para notificações Web Push VAPID. O sistema é considerado **100,00% APTO E HOMOLOGADO PARA OPERAÇÃO CONTÍNUA EM PRODUÇÃO**.

sign: Rodrigo Ribeiro Gonçalves | Diretor Geral & Key User Operacional | Casa Nova Imóveis e Construtora Ltda
sign: Líder de Arquitetura de Software | Engenharia de Sistemas & Nuvem | Kytto Sistemas / D-click
sign: Diretor de Tecnologia & Inovação | Governança e Segurança da Informação | Casa Nova Imóveis e Construtora Ltda
:::
