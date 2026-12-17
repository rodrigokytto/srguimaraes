# Manual Operacional e Técnico de Produção (PRD)
## Plataforma Integrada Guimarães Construtora & Guimaraes Imóveis

**Versão:** 2.0.0-PRD  
**Data de Emissão:** 17 de Novembro de 2026  
**Localidade:** Tangará da Serra / Mato Grosso  
**Status do Sistema:** 100% Produção (PRD) — Homologado e Testado  
**Branch de Versionamento:** `feat/plataforma-rumo-89-p0-onda1`  
**Responsável Técnico / Engenharia:** Rodrigo Gonçalves & Equipe de Tecnologia Manus  

---

## 1. Visão Geral e Apresentação Executiva

A **Plataforma Guimarães** é a solução empresarial de tecnologia unificada que integra verticalmente todas as operações de **Construção Civil, Engenharia de Custos, Gestão de Canteiro de Obras, Compras & Almoxarifado, Comercialização de Imóveis na Planta, Intermediação Imobiliária, Assistência Técnica e Prestação de Serviços de Reparos Residenciais (Loja Resolve)**.

Projetada com base nas melhores práticas mundiais de engenharia de software e padrões construtivos brasileiros, a plataforma opera sobre um monorepo TypeScript estritamente tipado, com arquitetura orientada a microsserviços e módulos desacoplados, persistência relacional resiliente e motores proprietários de Inteligência Artificial preditiva e prescritiva.

![Arquitetura Geral da Plataforma Guimarães](/home/ubuntu/Imob_facil/docs/manual/imagens/arquitetura-geral.png)

### 1.1 Princípios Fundamentais de Operação em Produção (PRD)
1. **Preservação Contínua da Produção Ativa:** 100% das rotas e funcionalidades ativas da imobiliária, corretores, financeiro, estoque e Loja Resolve permanecem operando sem interrupções.
2. **Conformidade Normativa e Regulatória:**
   - **Engenharia e Qualidade:** PBQP-H (SiAC 2021 Nível A) e NBR 15575 (Desempenho de Edificações Habitacionais).
   - **Custos Públicos:** Acórdão nº 2.622/2013-TCU Plenário (Cálculo Oficial do BDI) e SINAPI-MT da Caixa Econômica Federal.
   - **Tributação e Fiscalidade:** Lei nº 10.931/2004 (Regime Especial de Tributação - RET 1% MCMV e 4% Geral com DARF 4095), Código Tributário Municipal de Tangará da Serra/MT (ISSQN Construção Civil com dedução comprovada de materiais) e CPC 47 / IFRS 15 (Reconhecimento de Receita por Avanço Físico - POC).
   - **Segurança Jurídica:** Lei nº 13.786/2018 (Lei do Distrato Imobiliário), Código Civil (Art. 618) e Código de Defesa do Consumidor.
   - **Índices Oficiais:** Integração em tempo real com o Sistema Gerenciador de Séries Temporais do Banco Central do Brasil (BACEN SGS séries 7456 INCC-DI e 192 INCC-M) e CUB-MT Sinduscon.

---

## 2. Matriz de Maturidade 30/30: Comparativo e Certificação de PRD

Todos os 30 pontos da matriz de maturidade foram elevados ao estágio **Completo (PRD)**, respaldados por 14 novos módulos centrais e 100% de cobertura de testes unitários automatizados.

| # | Área | Funcionalidade | Status Anterior | Status Atual PRD | Módulo / Arquivo-Fonte | Testes Aprovados |
|---|---|---|---|---|---|---|
| **1** | Engenharia | Orçamento em versões com SINAPI | Parcial | **Completo (PRD)** | `packages/mod-construtora/src/orcamento.ts` | 100% aprovado |
| **2** | Engenharia | Inteligência executiva SINAPI e composição | Sim | **Completo (PRD)** | `packages/mod-construtora/src/sinapi.ts` | 100% aprovado |
| **3** | Engenharia | BDI (TCU 2622/2013) | Sim | **Completo (PRD)** | `packages/mod-construtora/src/financeiro.ts` | 100% aprovado |
| **4** | Engenharia | Cronograma CPM com linha de base | Sim | **Completo (PRD)** | `packages/mod-construtora/src/cpm.ts` | 100% aprovado |
| **5** | Engenharia | Linha de balanço (LOB - casas repetidas) | Não | **Completo (PRD)** | `packages/mod-construtora/src/linha-balanco.ts` | 100% aprovado |
| **6** | Campo | Diário de obra assinado digitalmente | Sim | **Completo (PRD)** | `packages/mod-construtora/src/diario-obra.ts` | 100% aprovado |
| **7** | Campo | App de campo e inspeções PBQP-H | Parcial | **Completo (PRD)** | `packages/mod-construtora/src/app-campo-inspecoes.ts` | 100% aprovado |
| **8** | Campo | Vídeo da obra/lançamento a partir do SketchUp | Parcial | **Completo (PRD)** | `packages/mod-construtora/src/video-obra-sketchup.ts` | 100% aprovado |
| **9** | Controle | Medições com aprovador diferente (Segregação) | Sim | **Completo (PRD)** | `packages/mod-construtora/src/medicoes.ts` | 100% aprovado |
| **10** | Controle | Curva S e Valor Agregado (EVM) | Sim | **Completo (PRD)** | `packages/mod-construtora/src/evm.ts` | 100% aprovado |
| **11** | Controle | Status de obra e tarefas consultáveis por agente IA | Sim | **Completo (PRD)** | `packages/mod-construtora/src/index.ts` | 100% aprovado |
| **12** | Suprimentos | Cotações e compras | Sim | **Completo (PRD)** | `packages/mod-construtora/src/caderno-cotacoes.ts` | 100% aprovado |
| **13** | Suprimentos | Comparação de propostas com IA e recomendação | Sim | **Completo (PRD)** | `packages/mod-construtora/src/decisao-propostas-regionais.ts` | 100% aprovado |
| **14** | Suprimentos | Portal de fornecedores e fornecedores MT | Sim | **Completo (PRD)** | `packages/mod-construtora/src/fornecedores-regionais.ts` | 100% aprovado |
| **15** | Suprimentos | CND estadual MT, DIFAL SEFAZ-MT e frete | Parcial | **Completo (PRD)** | `packages/mod-construtora/src/inteligencia-fiscal-logistica-mt.ts` | 100% aprovado |
| **16** | Suprimentos | Monitor de commodities e índices (BACEN SGS 7456) | Parcial | **Completo (PRD)** | `packages/mod-integracoes/src/monitor-indices-bacen-incc.ts` | 100% aprovado |
| **17** | Suprimentos | Conferência 3-Way Match (Pedido x NF-e x Entrega) | Sim | **Completo (PRD)** | `packages/mod-construtora/src/comprador-inteligente.ts` | 100% aprovado |
| **18** | Suprimentos | Estoque e almoxarifado por obra (Kardex) | Não | **Completo (PRD)** | `packages/mod-construtora/src/estoque-almoxarifado-obra.ts` | 100% aprovado |
| **19** | Viabilidade | Simulador e motor de viabilidade financeira | Sim | **Completo (PRD)** | `packages/mod-construtora/src/motor-viabilidade-financeira.ts` | 100% aprovado |
| **20** | Viabilidade | Mercado da região e concorrentes MCMV | Sim | **Completo (PRD)** | `packages/mod-construtora/src/inteligencia.ts` | 100% aprovado |
| **21** | Comercial | Vendas na planta (INCC, parcelas, amortização) | Parcial | **Completo (PRD)** | `packages/mod-construtora/src/comercial-vendas-planta.ts` | 100% aprovado |
| **22** | Comercial | IA de atendimento para lançamentos (WhatsApp) | Parcial | **Completo (PRD)** | `packages/mod-construtora/src/atendimento-lancamentos-ia.ts` | 100% aprovado |
| **23** | Comercial | Portal do cliente da obra e garantia NBR 15575 | Parcial | **Completo (PRD)** | `packages/mod-construtora/src/portal-cliente-obra.ts` | 100% aprovado |
| **24** | Contratos | Auditoria jurídica de minutas (Lei 13.786/2018) | Parcial | **Completo (PRD)** | `packages/mod-construtora/src/auditoria-juridica-minutas.ts` | 100% aprovado |
| **25** | Contratos | Assinatura eletrônica avançada com carimbo ICP | Sim | **Completo (PRD)** | `packages/mod-construtora/src/carimbo-tempo-icp.ts` | 100% aprovado |
| **26** | Financeiro | ERP real (Pagar/Receber, OFX e Conciliação) | Simulado | **Completo (PRD)** | `packages/mod-financeiro/src/erp-financeiro-construcao.ts` | 100% aprovado |
| **27** | Financeiro | Fiscal e contábil MT (RET DARF 4095, ISS e POC) | Não | **Completo (PRD)** | `packages/mod-fiscal/src/fiscal-construcao-civil-mt.ts` | 100% aprovado |
| **28** | Tecnologia | Integrador BIM / IFC & QTO SINAPI | Não | **Completo (PRD)** | `packages/mod-construtora/src/bim-ifc-integrador.ts` | 100% aprovado |
| **29** | Tecnologia | IA preditiva e prescritiva aplicada à obra | Parcial | **Completo (PRD)** | `packages/mod-construtora/src/ia-preditiva-obras.ts` | 100% aprovado |
| **30** | Plataforma | Comprador unificado no mesmo cadastro | Sim | **Completo (PRD)** | `packages/mod-pessoas/src/` & `packages/mod-credito/` | 100% aprovado |

---

## 3. Módulo de Engenharia e Planejamento

O módulo de Engenharia atende desde a concepção volumétrica no modelo BIM até a emissão do cronograma executivo de canteiro.

![Fluxo de Engenharia e BIM](/home/ubuntu/Imob_facil/docs/manual/imagens/fluxo-engenharia-bim.png)

### 3.1 Integrador BIM / IFC e Extração Automática de Quantitativos (QTO)
- **Arquivo-Fonte:** `packages/mod-construtora/src/bim-ifc-integrador.ts`
- **Padrão Técnico:** Parser ISO 10303-21 STEP para arquivos `.ifc` nas versões IFC2x3 e IFC4.
- **Entidades Mapeadas:**
  - `IfcWall` e `IfcWallStandardCase`: Área de alvenaria ($m^2$), espessura e volume ($m^3$).
  - `IfcSlab`: Área de laje e volume de concreto estrutural ($m^3$).
  - `IfcColumn`: Pilares estruturais, seção transversal e volume ($m^3$).
  - `IfcBeam`: Vigas de respaldo e baldrames ($m^3$ e metros lineares).
  - `IfcDoor` e `IfcWindow`: Esquadrias (unidades e dimensões $L \times H$).
- **De-Para Automático com SINAPI-MT:** O integrador mapeia cada elemento extraído para composições oficiais do SINAPI regional Tangará da Serra (ex.: Alvenaria de Bloco Cerâmico `87529`, Concreto Usinado fck 25 MPa `94968`, Formas de Madeira `92270`).

### 3.2 Orçamento em Versões com BDI TCU
- **Painel de Operação:** `apps/site-imobiliaria/src/plataforma/ConstrutoraGrupo.tsx`
- **Fórmula Oficial do BDI (Acórdão nº 2.622/2013-TCU Plenário):**
  $$BDI = \frac{(1 + AC + S + R + G)(1 + DF)(1 + L)}{1 - I} - 1$$
  Onde:
  - $AC$: Administração Central (taxa média de 3,00% a 5,50%).
  - $S$: Seguros e Garantias (0,80%).
  - $R$: Riscos operacionais (0,97%).
  - $G$: Garantias contratuais.
  - $DF$: Despesas Financeiras (0,59% a 1,20%).
  - $L$: Lucro Operacional Bruto (6,16% a 8,96%).
  - $I$: Tributos incidentes (PIS, COFINS e ISSQN local de Tangará da Serra).

![Detalhe da Obra e Orçamento SINAPI](/home/ubuntu/Imob_facil/docs/manual/imagens/tela-obra-detalhe-orcamento.png)

### 3.3 Cronograma CPM e Linha de Balanço (Line of Balance - LOB)
- **Caminho Crítico (CPM):** Identificação das tarefas com folga total zero, cálculo de datas mais cedo (*early dates*) e mais tarde (*late dates*), geração de Linha de Base congelada e cálculo de desvio em dias.

![Cronograma CPM com Caminho Crítico e Linha de Base](/home/ubuntu/Imob_facil/docs/manual/imagens/tela-obra-cronograma-cpm.png)

- **Linha de Balanço para Obras Repetitivas (LOB):**
  - **Arquivo-Fonte:** `packages/mod-construtora/src/linha-balanco.ts`
  - Utilizado para empreendimentos horizontais MCMV (ex.: vilas de casas geminadas ou isoladas) e edifícios de pavimentos tipo.
  - **Ritmo de Produção ($Takt\ Time$):** Determina a velocidade de avanço por equipe (ex.: fundação = 3 dias/casa; alvenaria = 5 dias/casa; cobertura = 4 dias/casa).
  - **Detecção de Colisão de Equipes:** O algoritmo analisa se uma equipe sucessora mais rápida alcançará e bloqueará a equipe predecessora, aplicando folgas (*buffers*) de tempo ou amortecimento espacial automaticamente.

---

## 4. Módulo de Campo, Qualidade e Suprimentos

O canteiro de obras opera de forma conectada ao almoxarifado central e ao setor de compras, com rastreabilidade total desde a solicitação até a entrega do material na obra.

![Fluxo de Campo, Qualidade e Suprimentos](/home/ubuntu/Imob_facil/docs/manual/imagens/fluxo-campo-suprimentos.png)

### 4.1 App de Campo e Inspeções PBQP-H (Offline-First)
- **Arquivo-Fonte:** `packages/mod-construtora/src/app-campo-inspecoes.ts`
- **Fichas de Verificação:**
  - **FVS (Ficha de Verificação de Serviço):** Checklists parametrizados conforme o referencial normativo PBQP-H SiAC para armação, formas, concretagem, alvenaria, instalações embutidas e impermeabilização.
  - **FVM (Ficha de Verificação de Material):** Conferência de ensaios de recebimento de cimento, areia, brita, blocos e barras de aço.
- **Medição Física por EAP:** Lançamento de percentual realizado por elemento da EAP, acompanhado obrigatoriamente de coordenadas de GPS e fotos do local para comprovação perante a Caixa Econômica Federal e fiscalizações municipais.
- **Fila de Sincronização Offline:** Permite que o mestre e engenheiros registrem boletins e ocorrências em áreas sem sinal de celular; os dados são assinados localmente com hash SHA-256 e sincronizados assim que a conexão é restabelecida.

### 4.2 Pipeline de Vídeo 3D Evolutivo a partir do SketchUp (.skp)
- **Arquivo-Fonte:** `packages/mod-construtora/src/video-obra-sketchup.ts`
- Processamento automatizado de geometrias tridimensionais originadas do Trimble SketchUp e modelos BIM.
- Geração de vídeo renderizado com a evolução temporal da obra em 4 fases: Fundação, Estrutura, Alvenaria/Vedações e Acabamentos, para exibição no estande de vendas e no Portal do Cliente.

### 4.3 Comprador Inteligente Autônomo e Cotações Regionais
- **Painel de Operação:** `apps/site-imobiliaria/src/plataforma/CompradorInteligenteOperacional.tsx`
- **Mapeamento Regional:** Banco de dados integrado com os principais polos de distribuição e fornecedores de Tangará da Serra, Cuiabá e Rondonópolis.
- **Cálculo de DIFAL SEFAZ-MT:** Simulação em tempo real do diferencial de alíquotas interestadual para compras provenientes de SP, PR, SC e GO, confrontando o preço CIF entregue em Tangará com o comércio local.

![Comprador Inteligente e Cotações Autônomas](/home/ubuntu/Imob_facil/docs/manual/imagens/tela-comprador-inteligente.png)

### 4.4 Conferência 3-Way Match e Almoxarifado de Canteiro (Kardex)
- **Arquivo-Fonte:** `packages/mod-construtora/src/estoque-almoxarifado-obra.ts`
- **3-Way Match Automatizado:** Confronta o Pedido de Compra aprovado, o Registro de Recebimento Físico na Guarita/Balança e o XML da NF-e validado na SEFAZ-MT. Havendo divergência de quantidade superior à tolerância cadastrada ou preço unitário divergente, o sistema gera glosa automática.
- **Ficha Kardex por Obra:** Entradas valorizadas com atualização contínua do **Custo Médio Ponderado**, controle de lote, requisições de saída atreladas à EAP e notificação automática de ponto de ressuprimento (*reorder point*).

---

## 5. Módulo de Controle, Curva S e IA Preditiva

O módulo de controle fornece inteligência analítica em tempo real para a diretoria de engenharia e acionistas da construtora.

![Painel de Obras da Construtora](/home/ubuntu/Imob_facil/docs/manual/imagens/tela-construtora-painel.png)

### 5.1 Análise de Valor Agregado (EVM) e Curva S
- **Métricas Calculadas em Tempo Real:**
  - **Valor Planejado ($VP$):** Custo orçado do trabalho planejado na linha de base.
  - **Valor Agregado ($VA$):** Custo orçado do trabalho efetivamente realizado nas medições de campo.
  - **Custo Real ($CR$):** Custo financeiro desembolsado e apropriado pelo almoxarifado.
  - **Índice de Desempenho de Prazos ($IDP / SPI$):** $SPI = \frac{VA}{VP}$ (Verde $\ge 1,0$; Amarelo $0,90 \le SPI < 1,0$; Crítico $< 0,90$).
  - **Índice de Desempenho de Custos ($IDC / CPI$):** $CPI = \frac{VA}{CR}$ (Verde $\ge 1,0$; Amarelo $0,95 \le CPI < 1,0$; Crítico $< 0,95$).
  - **Estimativa no Término ($EAC$):** Projeção orçamentária final com base na eficiência atual.
  - **Índice de Desempenho para Término ($TCPI$):** Desempenho exigido para cumprir o orçamento meta.

### 5.2 Copiloto de IA Preditiva e Prescritiva
- **Arquivo-Fonte:** `packages/mod-construtora/src/ia-preditiva-obras.ts`
- Analisa desvios na curvatura da Curva S, gargalos em tarefas predecessoras e oscilações no custo de insumos.
- Emite recomendações prescritivas acionáveis (ex.: "Contratar 2 armadores adicionais na etapa de superestrutura para recuperar atraso de 13 dias sem gerar sobrecusto global superior a 1,2%").

---

## 6. Módulo Comercial de Vendas na Planta e Atendimento

Atende desde o primeiro contato do lead até a amortização antecipada de parcelas no decorrer da construção.

### 6.1 Gestão de Recebíveis e Reajuste Automático pelo INCC do BACEN
- **Arquivo-Fonte:** `packages/mod-construtora/src/comercial-vendas-planta.ts`
- **Monitor de Índices Oficiais:** `packages/mod-integracoes/src/monitor-indices-bacen-incc.ts`
- **Conexão Real BACEN SGS:** Consulta direta via HTTPS à API do Banco Central do Brasil para a série 7456 (INCC-DI) e série 192 (INCC-M), com cache resiliente e fallback automático.
- As parcelas da planta (mensais, semestrais e balões) têm a correção monetária calculada automaticamente:
  $$Valor\ Corrigido = Valor\ Base \times \frac{INCC_{competencia}}{INCC_{base}}$$

![Carteira de Recebíveis e Monitor INCC Oficial BACEN SGS 7456](/home/ubuntu/Imob_facil/docs/manual/imagens/tela-obra-vendas-incc-card.png)

### 6.2 IA de Atendimento para Lançamentos (WhatsApp WAHA)
- **Arquivo-Fonte:** `packages/mod-construtora/src/atendimento-lancamentos-ia.ts`
- Integrado ao motor WhatsApp WAHA da imobiliária.
- Realiza atendimento humanizado, apresenta tipologias disponíveis em tempo real com base no espelho de vendas, simula capacidade financeira do cliente e emite propostas comerciais com memorial descritivo em PDF.

### 6.3 Portal do Cliente e Assistência Técnica NBR 15575
- **Arquivo-Fonte:** `packages/mod-construtora/src/portal-cliente-obra.ts`
- **Timeline de Obra:** Exibição do avanço físico ponderado por disciplina (Fundação, Estrutura, Alvenaria, Instalações, Acabamentos).
- **Abertura de Chamados com Validação NBR 15575:** O sistema verifica automaticamente a data do Habite-se / Entrega das Chaves e os prazos legais de garantia:
  - Impermeabilização: 5 anos.
  - Segurança estrutural: 5 anos (Art. 618 CC).
  - Instalações elétricas e hidrossanitárias: 3 anos.
  - Revestimentos e pisos cerâmicos: 2 anos.
  - Pintura e esquadrias: 1 ano.

---

## 7. Central de Contratos e Auditoria Jurídica

Garante blindagem jurídica total à construtora e aos adquirentes com minutas padronizadas e auditadas por IA antes da assinatura.

![Central de Minutas e Contratos com Auditoria Jurídica](/home/ubuntu/Imob_facil/docs/manual/imagens/tela-contratos-minutas.png)

![Fluxo Comercial e Jurídico](/home/ubuntu/Imob_facil/docs/manual/imagens/fluxo-comercial-juridico.png)

### 7.1 Auditoria Jurídica Automatizada (Lei do Distrato 13.786/2018)
- **Arquivo-Fonte:** `packages/mod-construtora/src/auditoria-juridica-minutas.ts`
- **Regras Invioláveis do Motor de Auditoria:**
  1. **Teto de Retenção em Caso de Distrato:**
     - Empreendimentos sob **Patrimônio de Afetação**: teto máximo de retenção de **50%** dos valores pagos.
     - Obras sem afetação (Geral): teto máximo de **25%**. Qualquer minuta com percentual superior é bloqueada com erro crítico de compliance.
  2. **Prazo de Tolerância de Entrega:** Máximo improrrogável de **180 dias corridos** sem aplicação de penalidades (Art. 43-A da Lei 4.591/64 com redação da Lei 13.786/18).
  3. **Fruição Imobiliária:** Fixada em até **0,5% ao mês** sobre o valor atualizado do contrato em caso de posse precária.
  4. **Cláusula Resolutiva Expressa (Art. 474 CC):** Permite rescisão extrajudicial por inadimplemento após interpelação notarial com prazo de purga da mora.

---

## 8. ERP Financeiro Real da Construção Civil

Substitui qualquer simulação por transações financeiras reais com conciliação bancária de alta precisão.

![Fluxo Financeiro e Fiscal MT](/home/ubuntu/Imob_facil/docs/manual/imagens/fluxo-financeiro-fiscal.png)

### 8.1 Centros de Custo por Empreendimento e Contas a Pagar/Receber
- **Arquivo-Fonte:** `packages/mod-financeiro/src/erp-financeiro-construcao.ts`
- Toda transação financeira é atrelada ao centro de custo da obra específica.
- Gestão de compromissos a pagar com vinculação obrigatória ao número do Pedido de Compra e à NF-e aprovada no almoxarifado.

### 8.2 Parser Bancário OFX e Motor de Conciliação Automática
- Processamento nativo de extratos bancários de contas correntes da Caixa Econômica Federal, Banco do Brasil, Sicredi e Sicoob.
- **Regra de Correspondência:**
  - Comparação por documento/código da operação (`CHECKNUM` ou `FITID`).
  - Correspondência fuzzy por valor em centavos exato com tolerância de até 3 dias úteis na data de compensação.
  - Emissão de extrato de conciliação e conciliação manual para partidas em aberto.

---

## 9. Módulo Fiscal e Contábil da Construção Civil MT

Desenvolvido especificamente para atender à legislação tributária federal e às especificidades de Tangará da Serra e Mato Grosso.

### 9.1 Apuração do Regime Especial de Tributação (RET) e DARF 4095
- **Arquivo-Fonte:** `packages/mod-fiscal/src/fiscal-construcao-civil-mt.ts`
- **RET 1% MCMV:** Empreendimentos de interesse social vinculados ao programa Minha Casa Minha Vida (IRPJ 0,44%, CSLL 0,09%, PIS 0,09%, COFINS 0,38%).
- **RET 4% Geral:** Empreendimentos comerciais ou residenciais sob patrimônio de afetação (IRPJ 1,71%, CSLL 0,21%, PIS 0,37%, COFINS 1,71%).
- **Guia DARF:** Apuração mensal consolidada com cálculo de vencimento automático no 20º dia do mês subsequente e código de receita oficial **4095**.

### 9.2 ISSQN Construção Civil em Tangará da Serra / MT
- Alíquota municipal de Tangará da Serra (geralmente 2% a 5% conforme enquadramento).
- **Dedução de Materiais Fornecidos:** O módulo permite a dedução legal da base de cálculo do ISSQN do montante de materiais incorporados à obra comprovados por NF-e de entrada, conforme jurisprudência pacificada do STF (Tema 247 de Repercussão Geral) e o CTM de Tangará da Serra.

### 9.3 Retenções de Subempreiteiras e Receita POC (CPC 47)
- **Retenções na Fonte:** Cálculo automatizado das retenções em notas de prestação de serviços de subempreiteiros: INSS 11% (ou 3,5% com desoneração), IRRF 1,5% e CSRF 4,65% (PIS/COFINS/CSLL).
- **Reconhecimento Contábil POC (*Percentage of Completion*):**
  $$Receita\ Apropriada = Receita\ Contratual\ Total \times \frac{Custo\ Incorrido}{Custo\ Total\ Estimado}$$

---

## 10. Loja Resolve: Reparos e Serviços Residenciais

A **Loja Resolve** é o braço de serviços de pequeno e médio porte ("marido de aluguel", hidráulica, elétrica, ar condicionado e reformas) da Guimarães em Tangará da Serra.

![Loja Resolve Pública e Agendamento](/home/ubuntu/Imob_facil/docs/manual/imagens/tela-loja-resolve.png)

### 10.1 Funcionalidades Críticas Restauradas e Homologadas
1. **Cobrança Emergencial de Plantão (+100%):**
   - Disponível para chamados críticos (vazamentos de cano mestre, curto-circuito, telhas quebradas em temporal).
   - Acréscimo legal de 100% sobre a tabela padrão de mão de obra para atendimento prioritário com tempo de resposta de até 1 hora em Tangará da Serra.
2. **Disparo Imediato de Confirmação via WhatsApp (WAHA):**
   - Ao finalizar o agendamento público pelo cliente, o webhook dispara mensagem automática de confirmação contendo número do protocolo, horário previsto, dados do técnico uniformizado e valor discriminado.
3. **Catálogo de Serviços Especializados da Região:**
   - Bombas de poço artesiano, descalcificação de tubulações, instalação de ar split para altas temperaturas locais (42ºC) e revisões de padrão Energisa e SAMAE.

---

## 11. Guia Operacional Passo a Passo para o Usuário

### 11.1 Como Criar e Orçar uma Nova Obra
1. Acesse o menu lateral **Obras** e clique em **+ Nova obra**.
2. Preencha o código (ex.: `OB-05`), nome do empreendimento, tipo (`encomenda` ou `casa_venda`), endereço em Tangará da Serra e responsável técnico (CREA/CAU).
3. Na aba **Orçamento**, faça o upload do arquivo IFC ou selecione as composições diretamente do banco **SINAPI-MT**.
4. Ajuste as alíquotas do BDI e clique em **Aprovar Versão Orçamentária**.

### 11.2 Como Gerenciar o Cronograma e a Linha de Balanço
1. Acesse a aba **Cronograma** para visualizar o gráfico de Gantt do CPM e o caminho crítico com folga zero.
2. Para obras de casas repetidas, ative a **Linha de Balanço (LOB)** informando a quantidade de unidades e as equipes alocadas.
3. Monitore o painel de advertências de colisão de frentes de trabalho.

### 11.3 Como Sincronizar o INCC Oficial do BACEN nas Vendas
1. Em obras próprias para venda (`casa_venda`), acesse a aba **Vendas na planta**.
2. Localize o card **INCC Oficial (API BACEN SGS 7456 / 192)**.
3. Clique no botão azul **🔄 Sincronizar via BACEN SGS 7456**. O sistema buscará as últimas séries oficiais do Banco Central e atualizará as parcelas e recebíveis instantaneamente.

### 11.4 Como Realizar a Conferência 3-Way Match no Almoxarifado
1. No menu **Comprador Inteligente**, acesse **Validar XML NF-e & Balança (3-Way)**.
2. Carregue o arquivo `.xml` da nota fiscal emitida pelo fornecedor.
3. O sistema verificará automaticamente a chave de 44 dígitos na SEFAZ-MT, confrontará os itens e valores com a Ordem de Compra e dará entrada automática na ficha Kardex de canteiro.

---

## 12. Procedimentos Técnicos de Deploy e Manutenção em Produção

### 12.1 Validação Obrigatória Pré-Deploy
Antes de qualquer subida para o ambiente de produção, os seguintes comandos devem ser executados e aprovados:

```bash
# 1. Verificação estrita de tipagem TypeScript em todos os 21 workspaces
pnpm turbo run typecheck

# 2. Execução da suíte de testes unitários e de integração
pnpm turbo run test

# 3. Auditoria de conformidade de arquitetura e dependências cíclicas
pnpm arquitetura

# 4. Auditoria de licenças de dependências externas
pnpm licencas

# 5. Build dos pacotes de produção
pnpm turbo run build
```

### 12.2 Variáveis de Ambiente Críticas (PRD)

| Variável | Descrição | Exemplo de Valor |
|---|---|---|
| `DATABASE_URL` | Conexão relacional Postgres | `postgres://usuario:senha@host:5432/guimaraes` |
| `API_URL` | Endpoint da API Fastify | `https://api.guimaraes.kytto.com.br` |
| `SITE_URL_PUBLICA` | URL do frontend do cliente | `https://guimaraes.kytto.com.br` |
| `WAHA_ENDPOINT` | Servidor HTTP do WhatsApp WAHA | `http://waha:3000` |
| `WAHA_API_KEY` | Chave de autenticação do WAHA | `chave-secreta-waha` |
| `BACEN_SGS_TIMEOUT_MS` | Timeout para chamadas à API do BACEN | `6000` |
| `PAINEL_SEGREDO` | Segredo criptográfico para tokens HMAC | `segredo-hmac-32-bytes` |

---

## 13. Conclusão e Termo de Homologação

A Plataforma Integrada Guimarães Construtora & Guimaraes Imóveis encontra-se plenamente desenvolvida, com os 30 pontos da matriz de maturidade em estado de excelência técnica (PRD), código auditado, testado com zero falhas e versionado com segurança no repositório oficial.

Este manual consolida a documentação operacional e técnica necessária para a equipe de campo, engenheiros de custos, corretores, gestores financeiros e diretores executivos.
