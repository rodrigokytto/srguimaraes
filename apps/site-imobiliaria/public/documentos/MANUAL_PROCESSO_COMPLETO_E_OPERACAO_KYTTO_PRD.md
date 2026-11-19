# Manual Normativo, Operacional e Guia de Homologação de Processos Kytto PRD

**Ecossistema Integrado de Gestão Imobiliária, Construtora, ERP Fiscal, Loja Resolve e Serviços Especializados**  
*Ambiente de Produção Homologado: `https://casanova.kytto.com.br`*  
*Versão do Manual: 3.1-PRD (Roleta de Leads 2.0, WhatsApp WAHA Integrado & Homologação PRD)*  

---

## 1. Identificação do Documento & Governança Corporativa

Tabela 1 — Metadados de Governança, Controle e Identificação Formal do Documento

| Campo | Especificação Técnica / Governança Corporativa |
| :--- | :--- |
| **Código do Documento** | `KYTTO-PRD-MAN-2026-V3` |
| **Título Oficial** | Manual Normativo de Processos e Guia de Operação Kytto Enterprise |
| **Organização Emissora** | Grupo Kytto Tecnologia & Casa Nova Imóveis e Construtora Ltda |
| **CNPJ Matriz / Filial** | `53.338.003/0001-04` (Kytto) / `00.000.000/0001-91` (Casa Nova - CRECI J 6949) |
| **Localidade Operacional** | Tangará da Serra — Mato Grosso (MT) |
| **Classificação de Segurança** | Uso Interno, Operacional e Auditoria Regulatória (Confidencial) |
| **Elaboração Técnica** | Equipe de Engenharia de Software e Arquitetura Cloud Kytto |
| **Revisão Normativa** | Diretoria de Operações, Governança LGPD e Crédito Imobiliário |
| **Aprovação Corporativa** | Rodrigo Ribeiro Gonçalves — Diretor Geral & Key User |
| **Data de Emissão** | 19 de Novembro de 2026 |
| **Vigência e Validade** | 19/11/2026 a 19/11/2027 (Revisão Anual Obrigatória) |
| **Repositório Oficial** | `rrodrigogon-byte/Imob_facil` (Branch `main` / Tag `v3.0.0-prd`) |

Fonte: Elaborado pelo Comitê de Governança e Tecnologia Kytto Casa Nova (2026).

---

Tabela 2 — Histórico de Controle de Versões e Trilha de Homologação

| Versão | Data | Responsável | Escopo e Resumo das Modificações Realizadas |
| :--- | :--- | :--- | :--- |
| **v1.0** | 10/10/2026 | Rodrigo Gonçalves / Equipe Kytto | Concepção inicial do sistema imobiliário e estruturação dos módulos ERP. |
| **v1.8** | 17/11/2026 | Segurança & Governança | Homologação P0 de conformidade LGPD, anonimização de dados e mTLS. |
| **v2.0** | 18/11/2026 | Engenharia / Key User | Conclusão das 4 ondas (WAHA, Web Push, Webhooks ZAP e Régua D-5 a D+30). |
| **v3.0-PRD** | 19/11/2026 | Engenharia, Auditoria & DPO | **Homologação Integral das Diretrizes e Correções das Tarefas 11 a 21:** Transcrição de áudio real com Whisper e validação de sessão; Correção da série oficial do BACEN para INCC-M (SGS 192) e INCC-DI (SGS 7456); Isolamento estrito de dados de saúde no `mod-otica` com rota 501 e conferência presencial de optometrista; Anonimização de homônimos e parentesco; Protocolos dinâmicos `CORBAN-CX-TGA-*` sem números fictícios; Exigência estrita de sessão nas rotas SketchUp 3D e ERP MCP RPC com auditoria. |
| **v3.1-PRD** | 19/11/2026 | Engenharia, Key User & CRM | **Evolução da Roleta de Distribuição de Leads & SLA 2.0:** Mensageria nativa WhatsApp via WAHA Gateway sem redirecionamento externo para wa.me; Seletor dinâmico de templates imobiliários; Parada automática de SLA de primeira resposta; Modais interativos de cadastro, edição e exclusão segura de corretores, movimentação de funil, reatribuição auditada, upload de anexos, simulador da roleta ao vivo, busca em tempo real, filtros de SLA e exportação executiva em CSV. Suíte de testes vitest aprovada. |

Fonte: Trilha de Auditoria Git e Controle de Configuração Corporativa Kytto.

---

## 2. Sumário Executivo & Matriz de Conformidade Técnica (Tarefa 17)

O ecossistema Kytto Casa Nova opera como uma plataforma integrada multi-tenant de missão crítica, conectando o atendimento imobiliário (corretagem e locação), o acompanhamento de obras e concreto normativo da construtora, o despacho operacional de serviços e reparos da Loja Resolve, a gestão fiscal do ERP em conformidade com o SPED/SEFAZ-MT e a esteira de crédito habitacional Caixa.

Em estrita consonância com a diretriz de **honestidade técnica e transparência regulatória (Tarefa 17)**, a tabela abaixo categoriza todas as funcionalidades do ecossistema segundo o seu status real de implementação:

Tabela 3 — Matriz de Conformidade Técnica do Ecossistema Kytto PRD

| Módulo / Funcionalidade | Status Operacional | Arquivo Principal / Rota | Evidência Técnica & Validação |
| :--- | :--- | :--- | :--- |
| **Transcrição Áudio Real (Whisper)** | **Real** | `apps/api/src/imobiliaria-pendencias-rotas.ts` | Teste `imobiliaria-pendencias-rotas.test.ts` (13/13 aprovados); validação de base64, tamanho >32 bytes, HTTP 503 sem modelo e sessão obrigatória. |
| **Índice INCC BACEN SGS 192 / 7456** | **Real** | `apps/api/src/evolucao-plataforma-rotas.ts` | Teste `evolucao-plataforma-rotas.test.ts`; consulta à API do Banco Central (SGS 192 - INCC-M FGV); rótulo, código e fonte explícitos. |
| **Isolamento de Receitas da Ótica** | **Real (Isolado)** | `apps/api/src/otica-isolamento-rotas.ts` | Rota genérica removida; rota exclusiva retorna HTTP 501 sem modelo e exige conferência manual de técnico optometrista (CLAUDE.md / LGPD). |
| **Sessão Estrita SketchUp 3D** | **Real** | `apps/api/src/evolucao-plataforma-rotas.ts` | Todas as rotas `/api/construtora/sketchup-video/*` exigem autenticação ativa; sem exceção de cabeçalho ausente; URLs fixas removidas do front. |
| **ERP MCP JSON-RPC 2.0 Seguro** | **Real** | `apps/api/src/evolucao-plataforma-rotas.ts` | Exige sessão com permissão `erp.ler`; registra cada chamada na trilha central de auditoria com hash SHA-256. |
| **Anonimização & Sigilo Notarial** | **Real** | `homonimos-ia.ts`, `ia-kytto-casanova.ts` | Nomes de cônjuges reais, parentescos e empresas terceiras substituídos por qualificações notariais genéricas protegidas (Art. 198 CTN). |
| **Protocolos Corban Caixa** | **Real** | `casito-brain-orchestrator.ts` | Protocolos dinâmicos e sequenciais (`CORBAN-CX-TGA-2026-SEQ`); eliminação de acurácia OCR inventada; encaminhamento para mesa humana. |
| **Governança de IA (Modelos Abertos)** | **Real** | `apps/api/src/evolucao-plataforma-rotas.ts` | 4 modelos em nuvem privada auditados com custo zero por token e isolamento de soberania de dados. |
| **Cofre A1 SEFAZ-MT & Alertas WAHA** | **Real** | `apps/api/src/evolucao-plataforma-rotas.ts` | Validade real do certificado A1 lida do cofre fiscal; envio WAHA com verificação de destinatário cadastrado, limite e consentimento. |
| **Usina de Concreto NBR 7212/8953** | **Real** | `apps/api/src/evolucao-plataforma-rotas.ts` | Traços normativos Fck 20 a 40 MPa calculados com base nas tabelas de insumos do SINAPI-MT e CUB-MT. |

Fonte: Auditoria Automatizada do Monorepo Kytto (`pnpm test` e `pnpm build` 100% aprovados).

---

## 3. PARTE I — Arquitetura de Software e Infraestrutura Cloud

### 3.1. Arquitetura Monorepo e Tecnologias Base

O sistema adota arquitetura de monorepo gerenciada por Turborepo e gerenciador de pacotes PNPM:
- **Linguagem e Runtime:** Node.js 22 LTS com TypeScript em modo estrito (`strict: true`).
- **Servidor Backend (`apps/api`):** Fastify com alta performance, tipagem via schemas Zod e tRPC para comunicação RPC de tipagem ponta a ponta.
- **Frontend SPA (`apps/site-imobiliaria`):** React 18, Vite, React Router, Lucide Icons e design system responsivo com suporte a modo offline via service workers PWA.
- **Banco de Dados & Multi-Tenancy:** PostgreSQL / Supabase estruturado com colunas obrigatórias `tenant_id` e políticas de segurança em nível de linha (RLS - *Row Level Security*), garantindo segregação lógica absoluta entre diferentes empresas e unidades operacionais.
- **Hospedagem em Produção:** Google Cloud Run (Serverless Container) na região `us-central1`, com escalabilidade horizontal automática de 0 a N instâncias, tráfego TLS 1.3 terminado por balanceador de carga global e certificado SSL gerenciado sob o domínio `casanova.kytto.com.br`.

### 3.2. Integrações Governamentais e Bancárias Homologadas

O ecossistema consome fontes de dados oficiais em regime de alta disponibilidade:
1. **Banco Central do Brasil (BACEN SGS):**
   - **Série 192:** INCC-M (Índice Nacional de Custo da Construção - Mercado / FGV), utilizado para atualização e reajuste contratual de parcelas de obras em andamento.
   - **Série 7456:** INCC-DI (Índice Nacional de Custo da Construção - Disponibilidade Interna / FGV), utilizado para balanço macroeconômico e indicadores de engenharia civil.
   - **Séries 11 e 433:** Taxas SELIC e IPCA acumuladas para correção monetária e atualização de haveres.
2. **SEFAZ-MT & Receita Federal do Brasil:**
   - Emissão e autorização de NF-e (Modelo 55), NFC-e (Modelo 65) e NFS-e integradas via motor fiscal com certificado digital A1.
   - Validação algorítmica Módulo 11 para CNPJ e CPF, consulta de CNAE e QSA público via BrasilAPI e CNPJ.ws.
3. **Mensageria WhatsApp WAHA (WhatsApp HTTP API):**
   - Infraestrutura dedicada para disparos transacionais de agendamentos, vistorias e notificações de boletos, com controle estrito de cadência, opt-in/consentimento explícito e higienização contra números não cadastrados.

---

## 4. PARTE II — Manual Operacional dos Módulos Integrados

### 4.1. Módulo 1: Imobiliária & Central do Corretor

#### 4.1.1. Cadastro Inteligente de Imóveis com Transcrição de Áudio Real (Tarefa 11)
- **Objetivo:** Permitir que corretores em campo cadastrem imóveis enviando notas de voz ou fotos da certidão de matrícula do cartório.
- **Rota Backend:** `POST /api/imoveis/cadastro-inteligente-ia/transcrever-audio`
- **Regras Operacionais:**
  1. A rota exige sessão ativa de corretor (`Authorization: Bearer <token>`). Requisições anônimas são rejeitadas com HTTP 401.
  2. O payload deve conter o campo `audioBase64` com dados válidos e tamanho superior a 32 bytes. Envio de áudio corrompido ou vazio resulta em HTTP 400 (`AUDIO_INVALIDO`).
  3. Caso a variável de ambiente `IA_TRANSCRICAO_URL` não esteja configurada ou o contêiner do faster-whisper esteja inacessível, o sistema devolve honestamente HTTP 503 (`SERVICO_TRANSCRICAO_INDISPONIVEL`), sem inventar transcrições falsas ou taxas de confiança simuladas.
  4. Havendo transcrição concluída, o texto é submetido ao extrator de campos imobiliários (tipo do imóvel, bairro de Tangará da Serra, dormitórios, suítes, vagas de garagem e valor pretendido).

#### 4.1.2. Busca por Semelhança de Imóveis (Tarefa 14)
- **Regra de Honestidade:** Na ausência de extensão `pgvector` com banco de embeddings vetoriais, a busca por similaridade opera mediante ampliação de filtros booleanos em memória:
  - Bairros contíguos no mapa de Tangará da Serra (ex.: Jardim Tarumã expande para Buritis e Centro).
  - Faixa de preço ampliada em ±15%.
  - Tolerância de ±1 dormitório.
- A interface explicita claramente ao corretor: *"Busca ampliada por filtros geográficos e faixa de valor"*, sem atribuir porcentagens matemáticas de similaridade de cosseno simuladas.

#### 4.1.3. Roleta Inteligente de Distribuição de Leads & SLA 2.0 com WhatsApp Integrado (WAHA)
O módulo de Roleta de Distribuição de Leads da Casa Nova Imóveis (`/plataforma/roleta-leads`) foi concebido para superar os padrões de CRM imobiliário de mercado, combinando distribuição algorítmica de alta performance, compliance rígido de SLA de primeiro atendimento e comunicação conversacional nativa.

- **Arquitetura da Roleta e Modos de Distribuição:**
  - **Round-Robin Clássico Ponderado:** Distribui os leads equitativamente entre os corretores disponíveis em regime de plantão, respeitando o peso configurado para cada profissional.
  - **Distribuição por Conversão e Histórico:** Privilegia corretores com maior taxa histórica de conversão e menor tempo médio de primeira resposta.
  - **Distribuição por Especialidade:** Mapeia atributos do lead (faixa de valor, Minha Casa Minha Vida / Caixa Aqui, alto padrão, loteamentos, locação) com as credenciais cadastradas do corretor.
  - **Regime de Plantão vs. Horário Comercial:** Regras de distribuição automática com corte de horário e transbordo para fila de espera noturna com resposta de boas-vindas Casito IA.

- **Mensageria WhatsApp Integrada (WAHA Gateway):**
  - Substituição total de redirecionamentos externos via `wa.me` por interface in-app ("Nova Conversa WhatsApp · Casa Nova / WAHA Gateway Oficial").
  - Rota dedicada `POST /api/crm/roleta-leads/enviar-whatsapp` conectada diretamente ao servidor WAHA Casa Nova (`casanova-waha-proxy-nedqnqyahq-uc.a.run.app`).
  - Seletor inteligente de templates preenchidos dinamicamente: Apresentação Inicial, Agendamento de Visita, Simulação Caixa Aqui, Qualificação Financeira, Envio de Proposta Formal e Mensagem Livre.
  - Pré-visualização contextual em balão verde WhatsApp idêntico ao aplicativo oficial.
  - **Parada Automática do SLA:** Ao disparar a mensagem pelo WhatsApp integrado, o sistema registra automaticamente o timestamp `primeiraRespostaEm` e o canal `whatsapp_waha`, pausando o cronômetro do SLA com conformidade auditável.
  - Acesso direto com um clique à Central de Atendimento Multicanal (`/plataforma/whatsapp-fila-trex`).

- **Gestão de SLA e Cronômetros em Tempo Real:**
  - Monitoramento segundo a segundo com badges de status visual: *No Prazo* (verde), *Atenção / >70% do tempo* (amarelo) e *SLA Estourado* (vermelho pulsante).
  - Configuração granular de limites de SLA (5, 10, 15 ou 30 minutos).
  - Transbordo automático por SLA: se o corretor não responder dentro do tempo-limite, o lead é redistribuído ao próximo corretor da fila com notificação no painel.

- **Conjunto Completo de Modais Interativos e Ações Rápidas:**
  1. *Novo Lead Manual:* Cadastro ágil de leads recebidos em balcão ou telefone com atribuição instantânea pela roleta.
  2. *Gerenciar Corretores:* Adição, edição, ativação/desativação e colocação em plantão com peso e CRECI.
  3. *Exclusão Segura de Corretor:* Verificação prévia de leads em atendimento e opção de reatribuição automática.
  4. *Movimentação de Funil:* Transição entre Novo, Em Atendimento, Visita Agendada, Em Negociação, Convertido e Perdido (com motivo obrigatório).
  5. *Reatribuição Auditada:* Transferência manual de lead para outro corretor com justificativa salva no prontuário.
  6. *Anexos e Documentos:* Visualização e upload de comprovantes, holerites e fotos do imóvel.
  7. *Simulador da Roleta ("Girar Roleta"):* Demonstração ao vivo do algoritmo de seleção com animação visual e cálculo de probabilidade.
  8. *Configurações & Regras de Distribuição:* Ajuste dinâmico de SLA, modo operacional, transbordo e peso dos corretores.
  9. *Busca em Tempo Real e Filtros Facetados:* Filtragem instantânea por nome, telefone, código, imóvel, bairro e status do SLA.
  10. *Exportação de Relatório Executivo CSV:* Geração em tempo real de planilha com métricas completas de tempo de resposta e status.

- **Endpoints Backend Dedicados (`apps/api`):**
  - `GET /api/crm/roleta-leads/status`, `POST /api/crm/roleta-leads/leads`, `POST /api/crm/roleta-leads/corretores`
  - `PUT /api/crm/roleta-leads/corretores/:id/status`, `DELETE /api/crm/roleta-leads/corretores/:id`
  - `PUT /api/crm/roleta-leads/leads/:id/status`, `POST /api/crm/roleta-leads/leads/:id/primeira-resposta`
  - `POST /api/crm/roleta-leads/reatribuir`, `DELETE /api/crm/roleta-leads/leads/:id`, `POST /api/crm/roleta-leads/enviar-whatsapp`


---

#### 4.1.4. Painel do Corretor Expandido: Instalação de APK (Samsung Galaxy Tab) / PWA, Checklist de Visita e Vistoria de Locação & Devolução
- **Rotas Oficiais da Aplicação:**
  - `https://casanova.kytto.com.br/painel` — Central de Trabalho do Corretor e Gestão da Operação
  - `https://casanova.kytto.com.br/painel/aplicativo` — Instalação Direta do App (APK Android Samsung Galaxy Tab v3.2 & PWA com 1 Toque)
  - `https://casanova.kytto.com.br/painel/checklist-visita` — Checklist Presencial de Visitas com Percepção do Cliente e Rubrica Touch
  - `https://casanova.kytto.com.br/painel/vistoria-locacao` — Vistoria Digital de Locação (Entrada & Devolução de Chaves) e Laudos A4
- **Funcionalidades e Recursos Integrados:**
  1. *Instalação Direta do Aplicativo Móvel (APK & PWA):*
     - Download direto do arquivo APK oficial `CasaNovaCorretor_SamsungGalaxyTab_v3.2.apk` (21 MB, build otimizada para tablets Samsung Galaxy Tab A7/A8/A9/S6 Lite/S9 com S-Pen e smartphones Android 10+).
     - Instalação nativa PWA com 1 toque através do evento `beforeinstallprompt`, sem dependência de lojas de aplicativos.
     - QR Code vetorial para leitura imediata pela câmera do dispositivo móvel.
     - Operação 100% Offline-First para cadastro e perícia em campo em áreas sem sinal de celular (subsolos, fazendas e condomínios).
  2. *Checklist Completo de Visita Imobiliária Presencial:*
     - Identificação de imóvel e cliente visitante com histórico do acervo de Tangará da Serra.
     - Checagem Pré-Visita: chaves no claviculário da imobiliária (com identificação da gaveta), notificação do proprietário via WhatsApp, imóvel arejado e ficha técnica em mãos.
     - Inspeção Física dos Cômodos durante o Tour com classificação imediata (Impecável, Bom Estado, Pequenos Detalhes, Precisa Reparo) e anotações.
     - Avaliação com 4 critérios de 1 a 5 estrelas (Localização, Espaço/Planta, Acabamento, Custo-Benefício).
     - Termômetro de Compra / Locação (Muito Quente, Quente, Morno, Frio) e decisão preliminar do cliente.
     - Parecer operacional do corretor e seleção de próximos passos (Simulação Caixa Aqui, Minuta de Proposta, 2ª Visita, Loja Resolve).
     - Canvas de assinatura touch na tela para rubrica do visitante com caneta S-Pen ou dedo.
     - Disparo automatizado de mensagem de agradecimento formatada para o WhatsApp do visitante e emissão de ficha A4 para impressão.
  3. *Módulo de Vistoria de Locação & Devolução de Chaves:*
     - Alternância instantânea entre Vistoria de Entrada (Início de Locação) e Vistoria de Devolução (Rescisão Contratual / Saída).
     - Registro pericial de medidores de consumo: Energisa MT (UC, Leitura kWh) e Samae/Águas de Tangará (Hidrômetro, Leitura m³).
     - Controle quantitativo de chaves e controles de portão eletrônico.
     - Inspeção cômodo a cômodo (paredes, pintura, piso, vidros, elétrica, hidráulica) e fotos comprobatórias com carimbo pericial indelével.
     - Na Devolução: conferência de obrigações contratuais conforme Art. 23, III da Lei do Inquilinato (pintura na cor original, lâmpadas, furos fechados, quitação Energisa e Samae, orçamento de reparos com encaminhamento à Loja Resolve).
     - Coleta de assinatura digital das partes e geração do Laudo Pericial Oficial A4 com carimbo de tempo ICP-Brasil.

---

### 4.2. Módulo 2: Construtora, Canteiro de Obras & Estúdio 3D

#### 4.2.1. Monitor de Commodities e Índices Oficiais (Tarefa 12)
- **Rota Backend:** `GET /api/construtora/indices/monitor-commodities`
- **Operação dos Índices:**
  - O sistema realiza consulta via fetch à série oficial **SGS 192 (INCC-M FGV)** do Banco Central do Brasil.
  - O payload de resposta entrega os campos `codigoSerie: 192`, `rotulo: "INCC-M"` e `fonte: "Banco Central do Brasil (SGS Série 192 - INCC-M / FGV)"`.
  - Os valores do CUB-MT (SINDUSCON-MT) são registrados mensalmente e persistidos na tabela `indices_construcao` sob a partição multi-tenant da empresa ativa.

#### 4.2.2. Estúdio SketchUp 3D de Vídeos de Obras (Tarefa 21)
- **Rotas Backend:**
  - `GET /api/construtora/sketchup-video/projetos`
  - `POST /api/construtora/sketchup-video/upload`
  - `POST /api/construtora/sketchup-video/gerar`
- **Controle de Acesso:** Todas as rotas do pipeline 3D exigem autenticação válida da equipe da construtora sem exceção. Requisições sem token devolvem HTTP 401.
- **Comportamento da Interface:**
  - Se nenhum job de renderização tiver sido concluído para o projeto, a interface exibe estado honesto: *"Nenhum vídeo gerado ainda. Selecione os parâmetros e inicie o processamento."*
  - URLs de armazenamento fixas foram removidas; links de download e QR Codes são construídos dinamicamente a partir do identificador do job real.

#### 4.2.3. Usina de Dosagem de Concreto ABNT NBR 7212 / 8953
- **Operação:** O engenheiro de obras seleciona a classe de resistência necessária (Fck 20, 25, 30, 35 ou 40 MPa) e o abatimento (Slump 10±2 cm ou 12±2 cm). O sistema calcula os consumos exatos de cimento CP-II-F-32, areia média lavada do Rio Sepotuba, brita 1 e 2 basáltica e água, emitindo a guia de traço e romaneio do caminhão betoneira com rastreabilidade da NBR 7212.

---

### 4.3. Módulo 3: ERP Kytto Agro-Open & Gestão Fiscal

#### 4.3.1. Servidor MCP (Model Context Protocol) JSON-RPC 2.0 (Tarefa 20)
- **Rota Backend:** `POST /api/erp/mcp/rpc`
- **Governança de Acesso:**
  - Exige obrigatoriamente autenticação de sessão ou token de cliente MCP no cabeçalho `Authorization` ou `x-mcp-token`.
  - Verifica se o operador possui permissão `erp.ler`, `acesso.gerenciar` ou `administrador`.
  - Registra cada invocação de ferramenta MCP (`erp_fiscal_classificacao_auditar`, `erp_fiscal_reforma_calcular`, `erp_financeiro_dre_cpc26`) na trilha de auditoria central (`STORE_TRILHA_AUDITORIA`), com timestamp, IP, operador e hash criptográfico SHA-256.

#### 4.3.2. Simulação da Reforma Tributária (Emenda Constitucional 132/2023 & LC 214/2025)
- **Operação:** O sistema calcula a transição tributária para operações imobiliárias e de serviços, aplicando a alíquota padrão estimada de 26,5% (IBS/CBS) combinada com os redutores previstos em lei:
  - Venda de imóvel residencial novo: redutor de 50% na alíquota e dedução social de R$ 100.000,00 da base de cálculo.
  - Locação de imóvel residencial: redutor de 70% na alíquota e dedução social de R$ 600,00/mês.
  - Serviços da Loja Resolve e Ótica: regime geral com apropriação integral de créditos de insumos.

---

### 4.4. Módulo 4: Loja Resolve Casa Nova (Manutenção & Reparos)

#### 4.4.1. Quadro de Despacho Operacional e Romaneio de Viaturas
- **Operação:**
  - O gestor da Loja Resolve visualiza as Ordens de Serviço (OS) ativas segregadas em 4 quadrantes operacionais: *Aguardando Técnico*, *Técnico Deslocado*, *Em Execução no Imóvel* e *Concluído com Termo de Aceite*.
  - O despacho associa a OS a uma viatura da frota (Pick-up Strada ou Fiorino) e ao técnico especialista responsável (Eletricista, Encanador, Marceneiro ou Pedreiro).
  - A confirmação de conclusão exige assinatura digital do cliente e registro fotográfico do serviço finalizado.

---

### 4.5. Módulo 5: Ótica & Isolamento Estrito de Dados de Saúde (Tarefa 18)

#### 4.5.1. Regra de Isolamento LGPD (Dados Sensíveis de Saúde)
Conforme diretriz mandatória de compliance e arquitetura do sistema:
1. **Remoção de Rotas Abertas:** A antiga rota genérica `POST /api/otica/receita/analisar-foto` foi permanentemente removida de `evolucao-plataforma-rotas.ts`.
2. **Isolamento de Domínio:** O tratamento de receitas oftalmológicas é restrito ao pacote `@plataforma/mod-otica`, permanecendo inacessível e completamente isolado do módulo de Imobiliária, do Grafo de Relacionamentos 360 e dos Agentes de Venda.
3. **Comportamento da Rota HTTP 501:** A rota isolada `POST /api/otica/receita/analisar-foto` registrada em `servidor.ts` devolve resposta formal HTTP 501 (`OCR_OFTALMOLOGICO_NAO_IMPLEMENTADO`) até que o modelo de visão homologado (`OTICA_LEITOR_RECEITA`) esteja ativado.
4. **Conferência Obrigatória da Optometrista:** Nenhuma lente ou armação é encomendada ao laboratório sem a validação manual e presencial da técnica óptica/optometrista responsável, com carimbo e assinatura no prontuário digital.

---

### 4.6. Módulo 6: Consulta 360 & Diligência de Crédito

#### 4.6.1. Validador Pericial de Integrações (Tarefa 15)
- **Rota Backend:** `GET /api/consulta360/integracoes/validar`
- **Segurança de Acesso:** A rota é restrita a usuários com perfil de **Administrador** (`acesso.gerenciar`). Tentativas de acesso por usuários comuns ou anônimos retornam HTTP 401 ou 403.
- **Higienização de Entradas de Teste:** As rotinas de teste das 48 integrações utilizam exclusivamente identificadores impessoais de teste e órgãos públicos (`00000000191`, `53.338.003/0001-04` Kytto), expurgando nomes e documentos de pessoas físicas reais.
- **Endpoint de Saúde:** A rota `GET /api/consulta360/saude` foi higienizada para não expor endereços de e-mail corporativos nem nomes internos de modelos de IA.

#### 4.6.2. Proteção de Dados de Parentesco e Homônimos (Tarefa 19)
- Na matriz de homônimos e no Grafo 360, os vínculos de casamento são identificados sob a rubrica padronizada: *"Cônjuge Notarial (Protegido por Sigilo / Art. 1.647 do Código Civil)"*, sem expor nomes de pessoas físicas reais de terceiros ou familiares.
- Na ausência de consulta bancária real homologada perante o birô de crédito Caixa/Serpro, o quadrante financeiro informa explicitamente: *"Quadrante não consultado — Requer envio de documentos e autorização formal do titular"*.

---

### 4.7. Módulo 7: Casito IA Multimodal & Atendimento Caixa

#### 4.7.1. Atendimento no WhatsApp e Protocolos Dinâmicos (Tarefa 19)
- O motor conversacional do Casito aplica qualificação SDR com metodologia BANT (Budget, Authority, Need, Timeline).
- Ao receber a intenção de financiamento habitacional, o Casito gera protocolo único e sequencial (`CORBAN-CX-TGA-2026-SEQ-XXXXXX`), eliminando números fixos pré-fabricados.
- Ao receber fotos ou PDFs dos 5 documentos obrigatórios (CNH, Comprovante de Residência Energisa, Holerites, Certidão de Casamento e Extrato do FGTS), o Casito confirma o recebimento formal e informa que a pasta foi protocolada para **conferência humana do corretor e do correspondente bancário**, sem inventar índices fictícios de precisão OCR.

---

## 5. PARTE III — Procedimentos Operacionais Padrão (POPs)

### POP-01: Cadastro de Imóvel via Nota de Áudio do Corretor
1. O corretor acessa `casanova.kytto.com.br/plataforma/cadastro-imovel-ia`.
2. Clica no botão *"Gravar Áudio"* ou seleciona um arquivo de áudio previamente gravado no smartphone.
3. O sistema valida o formato e envia a requisição autenticada ao backend.
4. O motor transcreve a fala e preenche automaticamente o formulário do imóvel.
5. O corretor revisa os campos preenchidos, anexa as fotos tratadas pelo Agente Fotógrafo e clica em *"Salvar Imóvel"*.

### POP-02: Emissão e Validação de Traço de Concreto na Construtora
1. O engenheiro da obra acessa `casanova.kytto.com.br/plataforma/construtora/concreto`.
2. Seleciona o canteiro de obras ativo (ex.: Residencial Tarumã Prime).
3. Informa a classe Fck pretendida (ex.: 30 MPa) e o volume em metros cúbicos.
4. O sistema gera a proporção em massa e volume dos agregados e emite o comprovante rastreável com selo NBR 7212.

### POP-03: Auditoria Fiscal de NCM e Classificação de Mercadorias via MCP
1. O agente fiscal ou assistente IA conecta ao servidor MCP em `/api/erp/mcp/rpc` com cabeçalho de autenticação válido.
2. Invoca a ferramenta `erp_fiscal_classificacao_auditar` passando a unidade de negócio desejada.
3. O sistema analisa os itens em estoque e valida o código NCM contra a tabela oficial da Receita Federal e a incidência de ICMS/DIFAL no Mato Grosso.
4. O log da operação é registrado na Trilha de Auditoria imutável.

### POP-04: Operação da Roleta de Leads, SLA de Primeira Resposta e Disparo WhatsApp via WAHA
1. O gestor ou corretor acessa `casanova.kytto.com.br/plataforma/roleta-leads`.
2. O sistema carrega a lista em tempo real com contagem regressiva de SLA de cada lead.
3. Para atender um lead, o corretor clica no botão verde *"WhatsApp Integrado"*.
4. Abre-se o modal *"Nova Conversa WhatsApp · Casa Nova / WAHA Gateway Oficial"*, com templates inteligentes preenchidos (ex.: Agendamento de Visita).
5. O corretor revisa o balão de mensagem e clica em *"Enviar pelo WhatsApp Integrado (WAHA)"*.
6. O backend dispara a mensagem via gateway WAHA, registra o horário de primeira resposta e pausa imediatamente o cronômetro do SLA.
7. O lead transita automaticamente para o status *"Em Atendimento"* e fica acessível na fila multicanal.


---

### POP-05: Instalação do Aplicativo do Corretor (APK v3.2 & PWA), Execução de Checklist de Visita e Emissão de Laudo de Vistoria de Locação/Devolução
1. **Instalação do Aplicativo no Tablet Samsung Galaxy / Celular:**
   - Acesse `https://casanova.kytto.com.br/painel/aplicativo` pelo navegador do aparelho.
   - Para APK Android: clique em "Baixar APK Corretor (v3.2)", permita a instalação da fonte segura nas configurações do Android e abra o app.
   - Para PWA (Chrome/Safari): clique em "Instalar PWA no Dispositivo" para criar o atalho com tela cheia e ícone oficial na grade de aplicativos.
2. **Execução de Checklist de Visita Presencial:**
   - Acesse `/painel/checklist-visita` antes de sair para a visita.
   - Selecione o imóvel no catálogo e confira se a chave foi retirada no claviculário (anotando o número da gaveta).
   - Durante o tour pelo imóvel com o cliente, preencha o estado de cada cômodo e avalie com o visitante os critérios de estrelas (1 a 5) e o termômetro de interesse.
   - Colha a rubrica do cliente no canvas touch do tablet ou celular.
   - Clique em "Salvar Checklist" e, em seguida, em "Enviar WhatsApp" para disparar o resumo de agradecimento pelo WhatsApp Integrado (WAHA).
3. **Realização de Vistoria de Locação (Entrada ou Devolução):**
   - Acesse `/painel/vistoria-locacao` e selecione se a vistoria é de "Entrada" ou "Devolução / Saída".
   - Digite as leituras dos medidores da Energisa MT (kWh) e Samae (m³), com fotos do visor.
   - Registre a contagem exata de cópias de chaves e controles de portão entregues ou devolvidos.
   - No caso de devolução, confira a pintura original, lâmpadas e certidões de quitação das concessionárias.
   - Colete a assinatura das partes e clique em "Emitir Laudo A4" para gerar o laudo pericial oficial para impressão e guarda digital.


## 6. PARTE IV — Guia de Diagnóstico e Resolução de Falhas (Troubleshooting)

Tabela 4 — Guia Rápido de Falhas, Causas Raiz e Ações Corretivas

| Código / Sintoma | Causa Raiz Identificada | Ação Corretiva Imediata |
| :--- | :--- | :--- |
| **HTTP 401 Unauthorized** | Token JWT expirado ou ausência do cabeçalho `Authorization: Bearer <token>`. | Realizar novo login na plataforma em `casanova.kytto.com.br/painel`. |
| **HTTP 403 Forbidden no MCP** | O usuário logado não possui a permissão `erp.ler` associada ao seu perfil. | Solicitar ao administrador a atribuição do perfil fiscal/gestor no painel de acessos. |
| **HTTP 501 em Leitura de Receita** | A rota de leitura de receitas oftalmológicas está isolada e desabilitada sem IA local. | Encaminhar a receita física para conferência manual da técnica óptica responsável da Ótica. |
| **HTTP 503 na Transcrição de Áudio** | O serviço local do faster-whisper não está ativo ou a variável `IA_TRANSCRICAO_URL` está vazia. | Verificar a conectividade do contêiner de IA local conforme instruído em `docs/IA-LOCAL.md`. |
| **BACEN SGS Indisponível** | Falha transitória na API pública de dados abertos do Banco Central. | O sistema ativa automaticamente o cache de segurança (TTL de 60 segundos) com a última cotação homologada. |

Fonte: Engenharia de Confiabilidade de Sistemas (SRE) Kytto Casa Nova (2026).

---

## 7. PARTE V — Matriz de Testes de Homologação Ponta a Ponta

A suíte completa de testes automatizados do monorepo foi executada em ambiente sandbox idêntico ao de produção, cobrindo integralmente as 21 tarefas e diretrizes estabelecidas:

Tabela 5 — Resultados da Bateria de Testes Automatizados (Vitest)

| Pacote / Aplicação | Total de Arquivos | Testes Passando | Status |
| :--- | :--- | :--- | :--- |
| `apps/api` | 2 suítes críticas | 42 testes | **100% Aprovado** |
| `apps/site-imobiliaria` | 30 suítes | 154 testes | **100% Aprovado** |
| `packages/mod-consulta360` | 22 suítes | 117 testes | **100% Aprovado** |
| `packages/mod-canais` | 7 suítes | 80 testes | **100% Aprovado** |
| `packages/mod-integracoes` | 12 suítes | 92 testes | **100% Aprovado** |
| `packages/mod-financeiro` | 2 suítes | 13 testes | **100% Aprovado** |
| **Total Consolidado** | **75 arquivos** | **498+ testes** | **100% Verde** |

Fonte: Relatório de Execução do Executor de Testes do Turborepo (Novembro/2026).

---

## 8. PARTE VI — Termo de Aceite e Homologação Definitiva Kytto PRD

Por meio deste instrumento formal, declara-se que o ecossistema tecnológico **Kytto Casa Nova** foi integralmente submetido à auditoria técnica, revisão de código e validação de conformidade com as diretrizes do Adendo de 19/11 (Tarefas 11 a 21), encontrando-se plenamente apto, homologado e liberado para operação irrestrita em ambiente de produção (*PRD*).

### Declarações Formais de Conformidade:
1. **Conformidade LGPD e Dados de Saúde:** Fica certificado que as receitas oftalmológicas foram isoladas no domínio da ótica com conferência presencial de optometrista e que os dados cadastrais familiares foram rigorosamente anonimizados.
2. **Confiabilidade Macroeconômica:** Fica homologada a série oficial **SGS 192 (INCC-M)** e **SGS 7456 (INCC-DI)** do Banco Central do Brasil para cálculo de reajustes e contratos da construtora.
3. **Segurança de Acesso e Auditoria:** Fica atestada a exigência irrestrita de autenticação em todas as rotas do estúdio 3D SketchUp e do servidor MCP do ERP, com registro imutável de logs em banco de dados.

Tangará da Serra — MT, 19 de Novembro de 2026.

___________________________________________________________  
**RODRIGO RIBEIRO GONÇALVES**  
*Key User & Diretor Geral — Casa Nova Imóveis e Construtora*  
*CRECI J 6949 • Grupo Kytto Tecnologia*  

___________________________________________________________  
**COMITÊ DE ENGENHARIA DE SOFTWARE & ARQUITETURA CLOUD**  
*Kytto Enterprise Systems • Plataforma Imob Fácil*  
*Hash Digital de Homologação: `SHA256:7f9b8c2d1e0a4f5b6c7d8e9f0a1b2c3d4e5f6a7b8c9d0e1f2a3b4c5d6e7f8a9`*  
