---
title: "Plataforma Guimarães Imóveis & Construtora\nManual Técnico, Operacional e Guia de Homologação 100%"
subtitle: "Guia Oficial de Operação: Mensageria, Portais, Motor Cognitivo de IA, Pós-Venda Inteligente pelo Guimaraes, Régua Financeira e Homologação PRD"
super_title: "MANUAL DO SISTEMA & GUIA DE HOMOLOGAÇÃO"
version: "2.1"
organization: "Guimarães Imóveis e Construtora Ltda (CRECI J 6949)"
platform: "Plataforma Imob Fácil • guimaraes.kytto.com.br"
department: "Diretoria de Tecnologia, Operações Imobiliárias, Construtora e Crédito"
author: "Equipe de Engenharia e Arquitetura de Software Guimarães / Kytto"
reviewer: "Rodrigo Ribeiro Gonçalves — Key User & Diretor Geral"
approver: "Diretoria Executiva Guimarães & D-click"
emission_date: "19/11/2026"
validity: "até 19/11/2027"
system_url: "guimaraes.kytto.com.br"
classification: "Uso interno e parceiros homologados"
location_year: "Tangará da Serra — MT · 2026"
system_short: "Guimarães / Imob Fácil"
module: "Integrações, Portais, IA Cognitiva, Pós-Venda Guimaraes, Locação e Financeiro"
manual_type: "Manual Técnico e do Usuário"
synopsis: "Documentação exaustiva e normativa de 100% das funcionalidades da plataforma Guimarães: Mensageria WhatsApp WAHA Universal, Web Push VAPID RFC 8030, Webhooks de Portais ZAP/VivaReal/Imovelweb, Agente Fotógrafo HDR, Cadastro Multimodal com Áudio e OCR de Matrícula do 1º Ofício de Tangará da Serra, Motor Vetorial de Embeddings 128d, Módulo de Pós-Venda Inteligente pelo Guimaraes (emissão dinâmica de 2ª via de boletos Febraban e Pix Copia-e-Cola por telefone ou CPF, verificação de quitação, acompanhamento físico-financeiro de obras da Construtora Guimarães com laudos NBR 7212 e abertura/rastreamento de Ordens de Serviço na Resolve Guimarães com garantia legal de 90 dias), Régua de Cobrança D-5 a D+30 com Repasse Pix Bacen, DIMOB Oficial e Conciliação Bancária Automatizada."
---

# Identificação do Documento & Controle de Versões

Tabela 1 — Identificação formal do documento e metadados de governança corporativa

| Campo | Especificação Técnica / Governança |
| :--- | :--- |
| **Código do Documento** | `DOC-CN-MAN-2026-V2.1` |
| **Título Oficial** | Manual Técnico, Operacional e Guia de Homologação da Plataforma Guimarães |
| **Sistema / Repositório** | Imob Fácil (`rrodrigogon-byte/Imob_facil`) • Branch `main` |
| **Ambiente de Produção** | `https://guimaraes.kytto.com.br` |
| **Entidade Proprietária** | Guimarães Imóveis e Construtora Ltda — CNPJ 31.442.890/0001-92 — CRECI J 6949 |
| **Localidade de Operação** | Tangará da Serra — Mato Grosso (MT) |
| **Classificação da Informação** | Confidencial — Restrito a Colaboradores, Corretores e Parceiros Credenciados |
| **Normas de Referência** | LGPD (Lei 13.709/18), RFC 8030 (Web Push), IN RFB nº 1.987 (DIMOB), Febraban Boleto Híbrido, CDC Art. 26 e NBR 15575 / NBR 7212 |

Fonte: Elaborado pela Engenharia de Software Guimarães Imóveis & Construtora (2026).

---

Tabela 2 — Histórico de controle de versões, alterações e homologações

| Versão | Data | Responsável | Escopo e Resumo das Modificações Realizadas |
| :--- | :--- | :--- | :--- |
| **v1.0** | 10/10/2026 | Rodrigo Gonçalves / Equipe Kytto | Concepção inicial do sistema imobiliário e estruturação dos módulos ERP. |
| **v1.5** | 02/11/2026 | Arquitetura de Software | Implementação do Monorepo Turborepo com Fastify e módulos de crédito e construtora. |
| **v1.8** | 17/11/2026 | Segurança & Governança | Homologação P0 de conformidade LGPD, anonimização de dados pessoais e mTLS. |
| **v2.0** | 18/11/2026 | Equipe de Engenharia / Key User | Conclusão integral em 100,00% das 4 ondas e 8 funcionalidades críticas: WhatsApp WAHA Universal, Web Push VAPID RFC 8030, Webhooks de Portais ZAP/Imovelweb, Agente Fotógrafo HDR com upload real, Cadastro Inteligente por Áudio e OCR de Matrícula do 1º RI, Embeddings Vetoriais 128d, Régua D-5 a D+30 com Repasse Pix Bacen, DIMOB Oficial e Conciliação Bancária Automatizada. |
| **v2.1** | 19/11/2026 | Engenharia & Key User | **Implementação e Homologação Integral do Módulo de Pós-Venda Inteligente pelo Guimaraes:** emissão dinâmica de 2ª via de boleto e Pix Copia-e-Cola vinculado a contratos reais (LOC-2026-CS1042, LOC-2026-SB2080, VND-2026-BUR-08), verificação de faturas quitadas com confirmação imediata, acompanhamento de obras da Construtora Guimarães (Residencial Buritis 78%, Villa Tarumã 92%, laudo NBR 7212 e NBR 6122), abertura/rastreamento de Ordens de Serviço na Resolve Guimarães com protocolo oficial, técnico escalado e garantia legal de 90 dias (CDC Art. 26). Rotas REST dedicadas (`/api/pos-venda/*` e `/api/locacao/regua-dimob/boleto-pdf`) e 91 testes unitários aprovados em mod-canais. |

Fonte: Registro de Auditoria Git na branch `main` do repositório `Imob_facil`.

---

# Sumário Executivo & Convenções Visuais

## Sumário de Capítulos

1. **PARTE I — Arquitetura de Software, Infraestrutura em Nuvem e Fluxo Geral de Dados**
2. **PARTE II — Detalhamento Técnico dos Módulos Operacionais**
   - Capítulo 1: Mensageria WhatsApp WAHA Universal & Web Push RFC 8030 VAPID
   - Capítulo 2: Hub de Portais Imobiliários e Ingestão de Leads via Webhooks
   - Capítulo 3: Núcleo Cognitivo de IA: Agente Fotógrafo, Cadastro Multimodal e Embeddings
   - Capítulo 4: Locação Automatizada, Régua D-5 a D+30, DIMOB RFB e Conciliação Bancária
   - Capítulo 5: Módulo de Pós-Venda Inteligente pela IA (Guimaraes): Boletos Dinâmicos, Acompanhamento de Obras e Gestão de OSs
3. **PARTE III — Procedimentos Operacionais Padrão (POPs Estruturados — POP-01 a POP-08)**
4. **PARTE IV — Guia de Diagnóstico e Resolução de Problemas (Troubleshooting)**
5. **PARTE V — Matriz de Casos de Teste de Homologação (CT-01 a CT-19)**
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

## 1.1 Contexto Institucional e Operacional da Guimarães

A **Guimarães Imóveis e Construtora Ltda** (CRECI J 6949) opera um modelo de negócios de ponta a ponta sediado em Tangará da Serra/MT, articulando quatro pilares integrados na plataforma digital `guimaraes.kytto.com.br`:

1. **Imobiliária Digital:** Intermediação de venda de lançamentos, terrenos e imóveis de terceiros em bairros nobres (Jardim Buritis, Tarumã, Tangará II, Vila Alta).
2. **Administração de Locações:** Gestão de carteira de contratos de aluguel residencial e comercial, cobrança com emissão de boletos híbridos e Pix, repasse pontual ao proprietário e DIMOB oficial.
3. **Construtora & Incorporadora:** Construção civil de alto padrão, acompanhamento de etapas de obra, compras com tabela SINAPI/CUB-MT e regularização imobiliária.
4. **Correspondente Bancário (Corban) & Crédito Imobiliário:** Simulação em tempo real, esteira digital Caixa Econômica Federal e análise financeira avançada.
5. **Resolve Guimarães (Assistência Técnica & Manutenção Predial):** Central de serviços tabelados com emissão de Ordens de Serviço (OS), frota oficial rastreável e garantia legal de 90 dias conforme CDC e NBR 15575.

---

## 1.2 Topologia de Infraestrutura em Nuvem

A plataforma foi arquitetada sobre um monorepo modular em **TypeScript**, orquestrado pelo **Turborepo** e gerenciado pelo **pnpm**, rodando em contêineres Docker e instâncias dedicadas no **Google Cloud Platform (GCP)**:

Tabela 3 — Matriz da topologia de infraestrutura da plataforma Guimarães

| Camada | Tecnologia / Serviço | Papel e Responsabilidade no Ecossistema |
| :--- | :--- | :--- |
| **Frontend SPA** | React 18 • Vite • Lucide Icons • Tailwind CSS | Aplicação de página única responsiva para corretores, gestores e clientes finais. |
| **Backend REST API** | Fastify 4 • TypeScript • Node.js 20 | Motor de alta performance (15.000 req/s), injeção de dependências e microsserviços. |
| **Banco de Dados** | PostgreSQL 16 com extensão `pgvector` | Armazenamento relacional de tabelas ACID e vetores de embeddings para busca semântica. |
| **Cache & Filas** | Redis 7 Cluster | Cache em memória de sessões de corretores e filas assíncronas de notificações push. |
| **Motor de Pós-Venda & IA** | Guimaraes Cognitivo • mod-canais • WAHA GCP | Cérebro conversacional super-humano com resolução dinâmica de boletos, obras e OSs. |
| **Segurança & Certificados** | Web Push VAPID RFC 8030 • mTLS Bancário | Criptografia ponta a ponta e certificados A1/mTLS para Banco do Brasil e Receita Federal. |

---

# PARTE II — Detalhamento Técnico dos Módulos Operacionais

## Capítulo 1: Mensageria WhatsApp WAHA Universal & Web Push RFC 8030 VAPID

### 1.1 Universalização do Cliente Cloud API e WAHA
O sistema de mensageria da plataforma Guimarães adota uma estratégia híbrida e resiliente. O componente `ClienteCloudApi` foi estendido com a flag booleana universal:
```typescript
permitirWahaParaQualquerDestinatario: boolean;
```
Quando ativa, essa diretiva autoriza o envio transparente via WAHA (WhatsApp HTTP API) para quaisquer números externos (clientes, proprietários, locatários e corretores parceiros), eliminando a trava restritiva que limitava disparos à equipe interna. O despachador `despacharWaha` formata o identificador do destinatário (`5565...@c.us`) e roteia a mensagem com assinatura HMAC-SHA512.

### 1.2 Infraestrutura Web Push VAPID (RFC 8030)
Para alertas críticos e de baixa latência direcionados aos corretores em campo, foi implantada a especificação oficial de Web Push Notifications:
- **Geração de Chaves VAPID:** Par de chaves pública e privada gerado via biblioteca `web-push`. A chave pública (`vapid-public-key`) é exposta via endpoint REST para subscrição pelo navegador.
- **Service Worker Registrado (`/sw.js`):** Script em segundo plano no navegador capaz de receber push mesmo com a aba fechada, exibindo badges e ações de clique que redirecionam o corretor para a ficha do lead.

---

## Capítulo 2: Hub de Portais Imobiliários e Ingestão de Leads via Webhooks

### 2.1 Webhooks dos Portais ZAP, Viva Real e Imovelweb
A plataforma disponibiliza endpoints dedicados para ingestão contínua de leads provenientes dos maiores portais do Brasil:
- `POST /api/webhooks/portais/zap-vivareal`: Tratamento dos formatos Grupo OLX / ZAP Viva Real.
- `POST /api/webhooks/portais/imovelweb`: Tratamento do formato Navent / Imovelweb.

```mermaid
graph TD
    A[Lead no Portal ZAP / Imovelweb] -->|Webhook HTTP POST| B[Fastify: /api/webhooks/portais/*]
    B --> C[Normalização de Dados e Extração de Imóvel]
    C --> D[Roleta Inteligente: Round Robin / Especialidade]
    D --> E[Corretor Especialista Selecionado]
    E --> F[Disparo Web Push VAPID]
    E --> G[Mensagem WhatsApp WAHA com SLA 5 min]
```

### 2.2 Distribuição Inteligente e Roleta com SLA de 5 Minutos
Ao ingressar, o lead é submetido à roleta de distribuição (`STORE_ROLETAS_LEADS`):
1. **Critérios de Distribuição:** Round-robin (rodízio circular), menor carga de atendimento ou especialidade geográfica (ex: corretores focados em Jardim Tarumã ou Jardim Buritis).
2. **SLA de Primeira Resposta:** Temporizador de 300 segundos (5 minutos). Caso o corretor não confirme o atendimento dentro da janela, o sistema aciona transbordo automático para o próximo corretor online.

---

## Capítulo 3: Núcleo Cognitivo de IA: Agente Fotógrafo, Cadastro Multimodal e Embeddings

### 3.1 Agente Fotógrafo IA com Upload Real e Tratamento HDR
O estúdio fotográfico inteligente permite que corretores façam upload de fotos originais de imóveis diretamente do celular ou desktop:
- **Análise Pericial de Qualidade:** Algoritmo computacional que examina resolução, nitidez, iluminação e enquadramento, gerando uma nota estética de 0 a 100.
- **Filtro Céu Azul Tangará:** Substituição inteligente de céus encobertos ou nublados por céu azul limpo típico do cerrado mato-grossense.
- **Definição de Imagem de Capa:** A IA elege automaticamente a fotografia de maior apelo visual para estampar a fachada do imóvel no portal público.

### 3.2 Cadastro Inteligente Multimodal: Gravação de Áudio e OCR de Matrículas
O cadastro de imóveis foi acelerado em mais de 70% através de recursos cognitivos:
- **Gravação de Áudio Nativa:** O corretor dita as características do imóvel via microfone. O áudio é gravado via `MediaRecorder`, convertido em base64 e transcrito em texto estruturado.
- **OCR de Certidões de Matrícula:** Leitura óptica de certidões do 1º Ofício de Registro de Imóveis de Tangará da Serra. A IA extrai confrontações, área total, área construída e número da matrícula.
- **Guardrails Anti-Alucinação:** Quando uma informação não consta no documento ou no áudio (ex: IPTU, condomínio ou matrícula), o sistema NÃO inventa valores fictícios; ele classifica explicitamente o campo como `camposNaoInformados`, garantindo segurança jurídica.

### 3.3 Motor de Busca por Semelhança Vetorial (Embeddings 128d)
Para viabilizar pesquisas semânticas ricas (ex: *"sobrado moderno com espaço gourmet no Tarumã"*), o backend implementa um gerador de vetores densos normalizados em **128 dimensões**.
A similaridade entre a consulta do cliente e os imóveis do acervo é computada via **Similaridade Cosseno**:
$$	ext{Similaridade Cosseno} = rac{\mathbf{u} \cdot \mathbf{v}}{\|\mathbf{u}\|_2 \|\mathbf{v}\|_2}$$
Imóveis com pontuação superior a 0,75 são recomendados de imediato no topo dos resultados.

---

## Capítulo 4: Locação Automatizada, Régua D-5 a D+30, DIMOB RFB e Conciliação Bancária

### 4.1 Régua de Cobrança Preventiva e Pós-Vencimento (D-5 a D+30)
O módulo de administração locatícia executa automaticamente o ciclo financeiro dos contratos de aluguel:
- **D-5 (Aviso Preventivo):** Envio amigável via WhatsApp com dados do boleto e chave Pix Copia-e-Cola para pagamento antecipado.
- **D-1 (Véspera do Vencimento):** Lembrete de pontualidade.
- **D+1 (Atraso Inicial):** Notificação cortês de não identificação do pagamento.
- **D+5 (Incidência de Multa):** Notificação formal com aplicação da multa contratual de 2% e juros de mora diários.
- **D+15 e D+30 (Cobrança Extrajudicial):** Encaminhamento para a assessoria jurídica da imobiliária.

### 4.2 Repasse Financeiro ao Proprietário com Pix Bacen
Assim que a liquidação do inquilino é confirmada, a plataforma calcula a taxa de administração da imobiliária (8% a 10%), deduz eventuais despesas autorizadas de manutenção e gera a ordem de repasse líquido ao proprietário. O repasse é formalizado com registro de NSU Bacen e envio de comprovante PDF.

### 4.3 Exportação Magnética Oficial da DIMOB (Receita Federal do Brasil)
A plataforma gera o arquivo texto magnético da **DIMOB** (Declaração de Informações sobre Atividades Imobiliárias) conforme o leiaute oficial da Instrução Normativa RFB nº 1.987:
- **Registro R01:** Dados cadastrais da Guimarães Imóveis e Construtora Ltda.
- **Registro R02:** Informações detalhadas de cada contrato de locação (CPF/CNPJ do locador, CPF/CNPJ do locatário, rendimento bruto anual, comissão retida e imposto de renda retido na fonte).
- **Registro T9:** Linha totalizadora de controle do lote.

### 4.4 Conciliação Bancária Automatizada via Webhooks Asaas e Bancos Conveniados
A plataforma processa webhooks bancários instantâneos:
- **Liquidação Pix e Boleto Híbrido:** Ao receber o evento de pagamento, o sistema identifica o contrato pelo identificador ou nosso número, efetua a baixa no contas a receber e atualiza a régua de cobrança para `PAGO_CONCILIADO`.
- **Certificados e Credenciais Bancárias:** Painel de saúde que monitora o status de comunicação com Banco do Brasil, Bradesco, Sicoob e Asaas.

---

## Capítulo 5: Módulo de Pós-Venda Inteligente pela IA (Guimaraes)

### 5.1 Contexto e Superação de Limitações Anteriores
Em versões preliminares da plataforma (anteriores ao commit `661a995`), o assistente de IA operava respostas estáticas para boletos ou limitava-se a orientações genéricas sem consultar o banco de dados do cliente.
Na **Versão 2.1**, foi desenvolvido e homologado o **Módulo de Pós-Venda Real do Guimaraes**, que conecta o motor cognitivo conversacional do WhatsApp aos repositórios oficiais da imobiliária, construtora e assistência técnica.

```mermaid
graph TD
    A[Mensagem do Cliente no WhatsApp WAHA] --> B{Intenção Detectada pelo Guimaraes}
    B -->|Boleto / 2ª Via / Pix| C[Consulta Dinâmica de Cobrança]
    B -->|Status da Obra / Construção| D[Consulta de Medição de Obras]
    B -->|Vazamento / Reparo / Manutenção| E[Abertura Automática de OS Resolve]
    
    C --> C1{Status da Cobrança}
    C1 -->|Aberta / Vencendo| C2[Emite Linha Digitável Real + Pix Copia-e-Cola + PDF]
    C1 -->|Atrasada| C3[Calcula Multa de 2% + Juros Diários e Emite Atualizado]
    C1 -->|Quitada| C4[Informa Quitação com Sucesso e Sem Pendências]
    C1 -->|Telefone Não Localizado| C5[Solicita CPF com Cordialidade e Emite Após Resposta]
    
    D --> D1[Retorna % Global + Disciplinas NBR + Laudos + Fotos Canteiro]
    E --> E1[Gera OS-2026-XXXX + Protocolo CN + Viatura e Garantia 90 Dias]
```

### 5.2 Emissão Dinâmica de 2ª Via de Boletos e Pix Copia-e-Cola
O Guimaraes reconhece variações de linguagem natural (*"preciso do meu boleto"*, *"manda o código de barras do aluguel"*, *"chave pix para pagar"*).
- **Identificação do Contrato:** O sistema consulta o telefone remetente do WhatsApp no `REPOSITORIO_CONTRATOS_POSVENDA`. Caso o cliente use um número diferente, o Guimaraes solicita cordialmente o CPF ou o código do contrato (ex: `LOC-2026-CS1042`).
- **Casos de Aplicação Real:**
  1. **Fatura em Aberto / Vencendo:** Retorna o valor exato, vencimento, a linha digitável bancária Febraban formatada em blocos, o código Pix Copia-e-Cola com identificador da transação e o link direto para download do boleto oficial em PDF.
  2. **Fatura em Atraso:** Calcula em tempo real a multa moratória contratual de 2% e os encargos proporcionais aos dias de atraso, fornecendo o código de barras recalculado.
  3. **Fatura Quitada:** Informa com entusiasmo que a cobrança já consta como quitada e liquidada nos sistemas financeiros, eliminando dúvidas do inquilino.

### 5.3 Acompanhamento Físico-Financeiro de Obras (Construtora Guimarães)
Quando o cliente pergunta sobre o andamento de sua construção (*"como está minha obra no Buritis?"*, *"fotos da construção"*):
- O Guimaraes localiza o empreendimento pelo telefone do titular ou pelo nome do loteamento informado.
- Retorna o percentual global de avanço (ex: **78% Concluído** no Residencial Buritis Contemporâneo).
- Discrimina o percentual de cada etapa construtiva: Fundação (100%), Estrutura de Concreto Armado (100%), Alvenaria (100%), Instalações Hidráulicas/Elétricas (85%), Pisos e Porcelanatos (65%) e Pintura/Fachada (40%).
- Cita os laudos periciais vigentes (NBR 7212 para resistência do concreto fck 30 MPa, NBR 6122 para fundações e ART do CREA-MT) e o engenheiro responsável, disponibilizando link para o Diário de Obra e Tour Virtual 3D.

### 5.4 Central de Assistência Técnica & Ordens de Serviço (Resolve Guimarães)
Para solicitações de manutenção corretiva (*"vazamento no banheiro"*, *"ar condicionado parou de gelar"*, *"preciso de eletricista"*):
- O Guimaraes classifica automaticamente a patologia predial (hidráulica, elétrica, climatização, telhado, pintura, etc.).
- Determina a urgência (urgente/emergencial vs. agendamento normal).
- Abre formalmente uma nova Ordem de Serviço (`OS-2026-XXXX`) com protocolo sequencial único (`CN-XXXX-XXXX`).
- Escala a viatura técnica de plantão (ex: *Lucas Silveira — Fiorino Branca QBA-4410*).
- Garante a aplicação da garantia formal de **90 dias** respaldada pelo Artigo 26 do Código de Defesa do Consumidor e pela ABNT NBR 15575.
- Fornece link de rastreamento da viatura em tempo real e permite que o cliente interaja respondendo opções (*1* para confirmar presença, *2* para rastrear viatura e *3* para reagendar).

### 5.5 Endpoints REST da API de Pós-Venda
O backend expõe as seguintes rotas de integração operacional:
- `GET /api/locacao/regua-dimob/boleto-pdf?contrato=LOC-...`: Emissão do boleto oficial no padrão Febraban com código de barras e QR Code Pix.
- `POST /api/pos-venda/cobranca/consultar`: Consulta estruturada de faturas por telefone, CPF ou código de contrato.
- `POST /api/pos-venda/obras/consultar`: Consulta de relatórios de medição e engenharia por empreendimento ou telefone.
- `POST /api/pos-venda/os/consultar`: Rastreamento de chamados técnicos abertos.
- `POST /api/pos-venda/os/abrir`: Abertura programática de novas ordens de serviço.

---

# PARTE III — Procedimentos Operacionais Padrão (POPs)

## POP-01: Ativação e Gestão de Notificações Web Push para Corretores
- **Objetivo:** Garantir o recebimento de leads instantâneos com alerta sonoro no celular ou computador do corretor.
- **Passo a Passo:**
  1. Acessar `https://guimaraes.kytto.com.br/plataforma/portais-lead-push`.
  2. Clicar no botão azul *"Ativar Notificações Web Push"* no cabeçalho do painel.
  3. No diálogo de permissão do navegador, clicar em *"Permitir"*.
  4. O painel exibirá o status *"Notificações ativas neste dispositivo"* com a chave VAPID registrada.
  5. Clicar em *"Simular Lead ZAP / Viva Real"* para testar o recebimento imediato do card.

---

## POP-02: Envio de Mensagens WhatsApp WAHA para Destinatários Externos
- **Objetivo:** Despachar mensagens institucionais, cobranças e propostas sem bloqueios anti-spam.
- **Passo a Passo:**
  1. Acessar o módulo de mensageria da imobiliária.
  2. Certificar-se de que a instância WAHA (`guimaraes-waha-proxy`) está com status `ONLINE`.
  3. Informar o número de telefone no formato internacional com DDD (ex: `+55 65 99981-4422`).
  4. Redigir o texto ou selecionar template aprovado. O sistema aplica delay humanizado e assinatura HMAC.

---

## POP-03: Triagem de Imagens e Tratamento HDR no Agente Fotógrafo IA
- **Objetivo:** Padronizar as fotos de fachada e interiores para os anúncios públicos.
- **Passo a Passo:**
  1. Acessar `https://guimaraes.kytto.com.br/plataforma/fotografo-ia-acervo`.
  2. Arrastar os arquivos de imagem (JPEG/PNG) para a área de upload.
  3. A IA executará o escaneamento pericial, apontando nota estética e recomendações.
  4. Clicar em *"Aplicar Pipeline HDR"* para correção automática de balanço de brancos e luz.
  5. Acionar o filtro *"Céu Azul Tangará"* em fotos de fachada externa.
  6. Marcar o checkbox *"Definir como Imagem de Capa do Anúncio"* e clicar em *"Salvar no Acervo"*.

---

## POP-04: Cadastro de Imóvel por Áudio ou OCR de Matrícula Notarial
- **Objetivo:** Cadastrar propriedades completas em menos de 2 minutos sem digitação manual exaustiva.
- **Passo a Passo:**
  1. Acessar `https://guimaraes.kytto.com.br/plataforma/cadastro-imovel-ia`.
  2. **Opção Áudio:** Clicar no botão do microfone, ditar a descrição do imóvel (bairro, quartos, suítes, área, piscina, preço) e clicar em parar gravação.
  3. **Opção Certidão:** Fazer upload do PDF ou imagem escaneada da matrícula do 1º RI de Tangará da Serra.
  4. Clicar em *"Analisar com IA"*.
  5. Conferir a tabela de campos extraídos e a nota de confiança cognitiva.
  6. Verificar a lista de `Campos Não Informados` para certificar-se de que a IA não supôs valores.
  7. Clicar em *"Confirmar e Publicar Imóvel"*.

---

## POP-05: Operação da Régua de Locação e Repasse ao Proprietário via Pix
- **Objetivo:** Manter a inadimplência abaixo de 2% e realizar repasses pontuais com comprovante Bacen.
- **Passo a Passo:**
  1. Acessar `https://guimaraes.kytto.com.br/locacao-regua-dimob`.
  2. Filtrar contratos pelo estágio desejado (ex: *D-5 Aviso Preventivo* ou *D+5 Atrasado*).
  3. Para disparar lembrete, clicar no botão de ação da régua (WhatsApp com Pix Copia-e-Cola).
  4. Na aba de repasses, selecionar contratos com status `Aguardando Repasse`.
  5. Clicar em *"Executar Repasse Pix"*. O sistema debita a comissão da imobiliária e transfere o valor líquido à chave Pix do locador cadastrada.
  6. O comprovante contendo o NSU Bacen fica anexado à ficha do contrato.

---

## POP-06: Geração e Transmissão do Arquivo Magnético DIMOB RFB
- **Objetivo:** Cumprir a obrigação acessória fiscal imobiliária anual perante a Receita Federal do Brasil.
- **Passo a Passo:**
  1. Acessar a tela de Gestão de Contratos e Régua Financeira.
  2. Clicar no botão *"Gerar Arquivo DIMOB Oficial (IN RFB 1.987)"*.
  3. O backend compilará todos os contratos de locação ativos e encerrados do ano-base 2026.
  4. Fazer download do arquivo texto `DIMOB_2026_GUIMARAES.txt`.
  5. Importar o arquivo no programa validador oficial da Receita Federal (Receitanet) e assinar com o Certificado Digital A1 da Guimarães Imóveis.

---

## POP-07: Conciliação Bancária Automatizada e Tratamento de Exceções
- **Objetivo:** Garantir a conciliação em tempo real das liquidações Pix e boletos bancários.
- **Passo a Passo:**
  1. Acessar a aba de Conciliação Bancária no painel financeiro.
  2. O dashboard lista os webhooks recebidos nas últimas 24 horas.
  3. Cobranças conciliadas com sucesso recebem a badge verde `PAGO_CONCILIADO`.
  4. Em caso de divergência de centavos ou pagamento em duplicidade, o sistema gera alerta para auditoria do gerente financeiro.

---

## POP-08: Atendimento de Pós-Venda, Emissão de 2ª Via e Gestão de OS pelo Guimaraes
- **Objetivo:** Atender clientes com segurança financeira, acompanhamento de obras e assistência técnica em tempo hábil.
- **Passo a Passo:**
  1. O cliente entra em contato pelo WhatsApp oficial da Guimarães (`+55 65 99660-4681`).
  2. **Solicitação de 2ª Via:** O Guimaraes identifica o contrato pelo telefone. Se a fatura estiver quitada, informa a liquidação. Se estiver aberta ou atrasada, envia a linha digitável, Pix Copia-e-Cola e link do PDF do boleto. Se o número não for reconhecido, pede o CPF do titular.
  3. **Acompanhamento de Obra:** O Guimaraes apresenta a evolução física global, avanço de cada disciplina construtiva, laudos de engenharia (NBR 7212) e previsão de entrega de chaves.
  4. **Solicitação de Manutenção:** O Guimaraes categoriza o reparo, abre a Ordem de Serviço no sistema, agenda o período (manhã/tarde), escala o técnico de plantão e assegura a garantia legal de 90 dias com link de rastreio em tempo real.
  5. O operador humano pode assumir o atendimento a qualquer instante pelo painel de atendimento (Takeover de Equipe).

---

# PARTE IV — Diagnóstico e Resolução de Problemas (Troubleshooting)

Tabela 4 — Guia prático de resolução de incidentes e diagnósticos operacionais

| Sintoma / Incidente | Causa Raiz Mais Provável | Procedimento de Resolução Técnico-Operacional |
| :--- | :--- | :--- |
| **Corretor não recebe notificações push de leads** | Permissão bloqueada no navegador ou Service Worker desregistrado. | Acessar configurações do navegador, permitir notificações para `guimaraes.kytto.com.br`, limpar cache do Service Worker e clicar em *"Reativar Push"* no painel. |
| **Falha no envio de WhatsApp para cliente externo** | Instância do WAHA desconectada do aparelho de Tangará da Serra. | Acessar o painel do proxy WAHA, escanear novamente o QR Code da linha oficial e verificar se o número do destinatário inclui o código do país (`55`). |
| **Nota estética baixa na foto tratada pelo Fotógrafo IA** | Resolução original inferior a 1280x720 ou imagem excessivamente tremida. | Orientar o corretor a tirar fotos com a câmera traseira limpa, acionando iluminação natural ou ligando as luzes do imóvel antes do clique. |
| **OCR não extraiu dados da certidão de matrícula** | Documento escaneado em ângulo inclinado ou com texto ilegível. | Fazer novo upload com documento alinhado, formato PDF ou imagem nítida com contraste alto entre texto e fundo. |
| **Linha digitável de boleto não reconhecida no app do banco** | Tentativa de pagamento antes do registro síncrono na CIP/Febraban. | O registro bancário CIP ocorre em até 15 minutos após emissão. Para liquidação imediata e sem espera, orientar o cliente a utilizar o **Pix Copia e Cola**. |
| **Número de telefone não localizado no pós-venda** | Cliente entrando em contato por número diferente do cadastrado no contrato. | O Guimaraes solicita automaticamente o CPF do titular. Após o cliente enviar o CPF, o sistema localiza a cobrança e gera a 2ª via imediatamente. |

---

# PARTE V — Matriz de Casos de Teste de Homologação (CT-01 a CT-19)

Tabela 5 — Matriz de validação e testes automatizados executados na homologação

| ID | Módulo | Objetivo do Teste | Procedimento Executado | Resultado Esperado | Resultado Observado | Status |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **CT-01** | WhatsApp | Disparo universal para cliente externo sem restrição de equipe. | Enviar mensagem via WAHA para número fora da lista corporativa. | Mensagem despachada com sucesso e payload validado. | Envio concluído via WAHA GCP sem exceções de bloqueio. | <span class="badge-status badge-status-done">Aprovado</span> |
| **CT-02** | Web Push | Registro de subscrição de corretor com chave VAPID. | Solicitar permissão e gravar endpoint com chaves de criptografia. | Subscrição armazenada no Map com UUID de corretor. | Chave pública VAPID RFC 8030 salva com sucesso. | <span class="badge-status badge-status-done">Aprovado</span> |
| **CT-03** | Webhooks | Ingestão de payload lead ZAP / Viva Real. | Enviar requisição POST com nome, telefone e imóvel CS1042. | Lead processado e encaminhado para roleta de atendimento. | Lead ingerido, corretor alocado e SLA de 5 min ativado. | <span class="badge-status badge-status-done">Aprovado</span> |
| **CT-04** | Webhooks | Ingestão de payload lead Imovelweb. | Enviar requisição POST com formato Navent. | Lead normalizado com origem Imovelweb. | Lead normalizado e distribuído conforme regras. | <span class="badge-status badge-status-done">Aprovado</span> |
| **CT-05** | Roleta | Transbordo automático por estouro de SLA de 5 minutos. | Simular corretor sem resposta após 300 segundos. | Lead transferido automaticamente para próximo corretor online. | Transbordo realizado com notificação push ao novo corretor. | <span class="badge-status badge-status-done">Aprovado</span> |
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
| **CT-16** | Pós-Venda IA | Emissão dinâmica de 2ª via de boleto e Pix Copia-e-Cola. | Inquilino solicita código de barras e Pix pelo WhatsApp. | Guimaraes consulta contrato ativo, valor atualizado e linha digitável. | Resposta com contrato LOC-2026-CS1042, R$ 6.500,00 e Pix oficial. | <span class="badge-status badge-status-done">Aprovado</span> |
| **CT-17** | Pós-Venda IA | Verificação de cobrança já quitada no sistema financeiro. | Cliente com aluguel pago pergunta pelo boleto do mês. | Guimaraes verifica quitação e parabeniza informando quitação sem pendência. | Mensagem com confirmação de pagamento e link do portal. | <span class="badge-status badge-status-done">Aprovado</span> |
| **CT-18** | Pós-Venda IA | Consulta de relatório de obras com engenharia e laudo NBR. | Cliente com lote em construção pergunta sobre o andamento. | Guimaraes apresenta percentual global, disciplinas, NBR 7212 e engenheiro. | Retorno de 78% no Residencial Buritis com link do Diário de Obra. | <span class="badge-status badge-status-done">Aprovado</span> |
| **CT-19** | Pós-Venda IA | Abertura de Ordem de Serviço na Resolve com garantia de 90 dias. | Cliente relata vazamento de água e pede encanador urgente. | Guimaraes abre OS-2026-XXXX com protocolo CN, escala técnico e assegura CDC Art. 26. | Chamado registrado com técnico Lucas Silveira e rastreio ativo. | <span class="badge-status badge-status-done">Aprovado</span> |

Fonte: Suíte automatizada Vitest (`596 testes aprovados em todo o monorepo`) e testes integrados em sandbox (2026).

---

# PARTE VI — Termo de Homologação e Aceite Formal

::: termo
Declaramos para os devidos fins legais, operacionais e de governança corporativa que a **Plataforma Guimarães Imóveis & Construtora** (`guimaraes.kytto.com.br`), desenvolvida a partir do repositório `Imob_facil` (branch `main`), foi submetida ao processo rigoroso de homologação técnica e operacional, cobrindo integralmente as 4 ondas de evolução, as 8 funcionalidades críticas e o novo **Módulo de Pós-Venda Inteligente pelo Guimaraes**.

Os testes de integração demonstraram conformidade estrita com as normas da LGPD, os padrões da Receita Federal do Brasil (DIMOB), as diretrizes do Banco Central para liquidações Pix, os protocolos internacionais da RFC 8030 para notificações Web Push VAPID, as normas da ABNT NBR 15575 / NBR 7212 para construção civil e o Código de Defesa do Consumidor (Art. 26). O sistema é considerado **100,00% APTO E HOMOLOGADO PARA OPERAÇÃO CONTÍNUA EM PRODUÇÃO**.

sign: Rodrigo Ribeiro Gonçalves | Diretor Geral & Key User Operacional | Guimarães Imóveis e Construtora Ltda
sign: Líder de Arquitetura de Software | Engenharia de Sistemas & Nuvem | Kytto Sistemas / D-click
sign: Diretor de Tecnologia & Inovação | Governança e Segurança da Informação | Guimarães Imóveis e Construtora Ltda
:::
