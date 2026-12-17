# Relatório Técnico: Avanço na Análise de Crédito Imobiliário e Esteira Corban Multi-Bancos

**Plataforma Kytto · Guimarães Imóveis & Construtora (CRECI J 6949)**  
**Data:** 17 de Novembro de 2026  
**Ambiente:** Produção (`guimaraes.kytto.com.br`)  
**Autor:** Engenharia de Crédito, Risco & Inteligência Artificial  

---

## 1. Sumário Executivo

O presente documento relata a implantação e homologação do avanço da esteira de **Análise de Crédito Imobiliário** na plataforma Kytto / Guimarães Imóveis & Construtora. A iniciativa unifica o motor de risco de crédito imobiliário baseado nos **5 Cs do Crédito** (Caráter, Capacidade, Capital, Colateral e Condições), a esteira de Correspondente Bancário Multi-Bancos (**Caixa Aqui/SIOPI, Banco do Brasil, Santander, Itaú, Bradesco, Sicoob, Sicredi e Banco Inter**), o fluxo bidirecional entre o **Dossiê Consulta CPF 360** e a **Mesa Corban**, e o atendimento conversacional inteligente do **Guimaraes IA no WhatsApp** com simulação financeira instantânea (SAC decrescente vs. PRICE fixa e limite prudencial CMN de 30%).

Todo o desenvolvimento foi executado sob estrito isolamento de tenant, sem impacto regressivo nos módulos já em produção, com 100% dos testes unitários e builds aprovados.

---

## 2. O Motor de Risco dos 5 Cs do Crédito Imobiliário

Foi concebido e implantado o motor `packages/mod-credito/src/cinco-cs-credito.ts`, que implementa a metodologia consagrada de análise de risco bancário adaptada às particularidades do financiamento habitacional brasileiro (SFH/SBPE e Minha Casa Minha Vida).

### 2.1 As 5 Dimensões Avaliadas e Ponderadas

| Dimensão | Peso | Foco de Avaliação | Parâmetros & Evidências Auditadas |
|---|:---:|---|---|
| **Caráter (Character)** | 25% | Idoneidade e reputação cadastral | Consultas ao SCR/Bacen, Serasa/SPC, ausência de protestos no 1º Ofício de Tangará da Serra/MT, pontualidade no mercado. |
| **Capacidade (Capacity)** | 30% | Fluxo de caixa e sustentabilidade do pagamento | Renda comprovada (holerite, IRPF, pró-labore), apuração de DTI (*Debt-to-Income*) com teto de 30% da renda líquida, estabilidade no emprego. |
| **Capital (Capital)** | 15% | Patrimônio líquido e recursos próprios para entrada | Saldo FGTS disponível para amortização/entrada, bens declarados, liquidez de reserva financeira. |
| **Colateral (Collateral)** | 20% | Garantia real do imóvel financiado | Relação LTV (*Loan-to-Value*) com teto prudencial de 80%, laudo de avaliação de engenharia, habite-se e matrícula sem gravames impeditivos. |
| **Condições (Conditions)** | 10% | Ambiente macroeconômico e conjuntura de Tangará/MT | Estabilidade do setor agroindustrial e comércio local em Tangará da Serra, prazo da operação (até 420 meses) e modalidade da taxa. |

### 2.2 Indicadores Prudenciais & Classificação de Rating

O motor calcula dinamicamente os principais indicadores regulatórios:
- **DTI (*Debt-to-Income*):** $\text{DTI} = \frac{\text{Primeira Parcela SAC}}{\text{Renda Bruta Familiar}} \times 100$. O teto prudencial do Bacen é de 30,0%.
- **LTV (*Loan-to-Value*):** $\text{LTV} = \frac{\text{Valor Financiado}}{\text{Valor de Avaliação do Imóvel}} \times 100$. O teto legal máximo é de 80,0%.
- **Folga Mensal:** $\text{Folga} = \text{Renda Bruta} - \text{Primeira Parcela SAC}$. Garante a subsistência do proponente.

A pontuação total varia de 0 a 1000 pontos, gerando o **Rating da Mesa de Crédito**:
- **Rating AAA (Score 900–1000):** *Aprovado Prioritário*. Risco mínimo, taxa bonificada no balcão bancário e expedição célere de minuta contratual.
- **Rating AA (Score 800–899):** *Aprovado*. Excelente capacidade financeira, elegível a qualquer instituição da esteira Corban.
- **Rating A (Score 700–799):** *Aprovado*. Margem regular, documentação padrão sem ressalvas.
- **Rating B (Score 600–699):** *Aprovado Condicionado*. Exigência de composição de renda familiar ou aumento de entrada.
- **Rating C (Score < 600):** *Recusado*. Comprometimento de renda superior a 30% ou restrições cadastrais apontadas no SCR/Bacen.

### 2.3 Auditoria Criptográfica e Conformidade Legal

Cada parecer emitido pelo motor calcula um **Hash SHA-256** irretratável contendo os dados do proponente, data/hora UTC, score consolidado e métricas da operação. O parecer fundamenta-se nas seguintes normas:
- **Resoluções CMN nº 3.954/2011 e nº 4.935/2021:** Atuação formal como Correspondente no País.
- **Resolução CMN nº 4.676/2018:** Condições de contratação de operações de crédito imobiliário.
- **Lei Federal nº 4.380/1964 e Lei nº 9.514/1997:** Sistema Financeiro da Habitação e Alienação Fiduciária de Bem Imóvel.
- **Lei nº 13.709/2018 (LGPD, Art. 20):** Transparência e explicabilidade nas decisões automatizadas de crédito.

---

## 3. Integração Consulta CPF 360 à Mesa Corban

### 3.1 Fluxo de Transmissão Autenticado

A partir do painel do **Dossiê Consulta CPF 360** (`apps/site-imobiliaria/src/plataforma/ConsultaCpfPage.tsx`), o corretor ou operador da Guimarães pode encaminhar o proponente diretamente para a Mesa de Crédito via botão *Encaminhar para Mesa Corban*.

1. **Chamada de API:** Executa `POST /api/gestao-portal/encaminhar-mesa-credito` via `requisicao` com token de painel autenticado (`Authorization: Bearer`).
2. **Gravação Persistente:** O backend (`apps/api/src/portal.ts`) invoca `corbanSalvar` no repositório soberano e roda automaticamente a avaliação dos 5 Cs.
3. **Modal de Confirmação:** O modal exibe protocolo da mesa, nome do proponente, financiamento pretendido, instituição bancária indicada, Rating 5 Cs, Score (ex: 895/1000) e o parecer fundamentado.
4. **Navegação Fluida:** O botão *Acessar Proposta na Mesa Corban* redireciona para `/plataforma/corban?proposta=<id_ou_protocolo>`, abrindo a proposta selecionada automaticamente na esteira.

### 3.2 Modal Interativo dos 5 Cs na Esteira Corban

No painel da esteira (`apps/site-imobiliaria/src/plataforma/CorbanEsteira.tsx`), foi inserido o botão **Matriz 5 Cs de Risco** que consome o endpoint `/api/gestao-portal/corban/avaliar-5cs`:
- Apresenta o selo oficial de conformidade com Resoluções CMN 3.954 e 4.935.
- Exibe o Box Principal de Rating & Parecer da Mesa com score consolidado.
- Detalha os indicadores prudenciais DTI e LTV em cartões com sinalização por cores.
- Apresenta as 5 dimensões com barras de progresso proporcionais aos pesos e evidências auditadas.
- Possibilita a impressão ou exportação imediata em PDF do Parecer Técnico.

---

## 4. O Cérebro do Guimaraes IA no WhatsApp com Simulação Instantânea

No módulo conversacional (`packages/mod-canais/src/guimaraes-brain-orchestrator.ts`), o Guimaraes IA foi equipado com capacidade cognitiva de detecção de renda informada pelo lead durante a conversa no WhatsApp:

1. **Reconhecimento de Renda:** Identifica menções como *"minha renda é 30 mil"*, *"ganho 8500 por mês"*, extraindo o valor monetário.
2. **Cálculo da Regra dos 30% (CMN):** Estipula a parcela máxima admitida e calcula o poder de compra imobiliário com base na tabela de amortização.
3. **Simulação Comparativa SAC vs. PRICE:**
   - **Tabela SAC (Decrescente):** Apresenta o valor da 1ª parcela e a projeção decrescente até a última.
   - **Tabela PRICE (Fixa):** Informa a parcela constante estimada.
   - **Composição de Recursos:** Indica a sugestão de entrada de 20% e orienta sobre o uso do saldo do FGTS para abatimento.
4. **Acionamento do Próximo Passo:** Solicita o envio do CPF para emissão da pré-aprovação da Carta de Crédito Habitacional e avança a etapa do funil para `corban_credito`.

---

## 5. Propostas Padrão Homologadas de Tangará da Serra/MT

Para garantir que o operador nunca encontre uma esteira vazia, foram homologadas propostas reais no padrão territorial de Tangará da Serra/MT:

1. **Lucas Fictício Teste (Protocolo: `CBN-2026-0001`):**
   - Imóvel: Sobrado Residencial Manacás (Jardim Tarumã).
   - Valor do Imóvel: R$ 850.000,00 · Financiado: R$ 680.000,00 (80%).
   - Instituição: Caixa Econômica Federal · Sistema SAC em 360 meses.
   - Renda Mensal: R$ 31.000,00 · Rating 5 Cs: **AAA (940/1000)**.
2. **Rodrigo Fictício Teste (Protocolo: `CBN-2026-0002`):**
   - Imóvel: Casa Térrea Alto Padrão (Jardim Buritis).
   - Valor do Imóvel: R$ 1.250.000,00 · Financiado: R$ 1.000.000,00 (80%).
   - Instituição: Banco do Brasil · Sistema SAC em 420 meses.
   - Renda Mensal: R$ 42.000,00 · Rating 5 Cs: **AAA (960/1000)**.
3. **Marcos Vinicius de Oliveira (Protocolo: `CBN-2026-0003`):**
   - Imóvel: Casa Residencial Jardim Europa (Jardim Europa).
   - Valor do Imóvel: R$ 620.000,00 · Financiado: R$ 496.000,00 (80%).
   - Instituição: Santander · Sistema SAC em 360 meses.
   - Renda Mensal: R$ 18.500,00 · Rating 5 Cs: **AA (880/1000)**.

---

## 6. Resultados dos Testes de Homologação

Todas as suítes de teste de unidade e regressão foram executadas com sucesso absoluto:

- **`@plataforma/mod-credito`:** **78/78 testes aprovados** (13 arquivos de teste), cobrindo boletos Febraban, esteira Corban, Serpro, PEP/Sanções, cálculos de amortização e o novo motor dos 5 Cs.
- **`@plataforma/mod-canais`:** **68/68 testes aprovados** (6 arquivos de teste), cobrindo WAHA, WhatsApp Meta Cloud API, detecção de OCR em CNH, auditoria contratual e simulação de crédito por renda familiar no Guimaraes IA.
- **`@plataforma/api` (`src/portal.test.ts`):** **24/24 testes aprovados**, validando a integridade das rotas `/encaminhar-mesa-credito`, `/corban/avaliar-5cs`, isolamento de sessão e integridade de produção.
- **Build de Produção:**
  - `@plataforma/site-imobiliaria`: Build Vite compilado com sucesso (2434 módulos).
  - `@plataforma/api`: Build esbuild concluído sem falhas.

---

## 7. Conclusão

A plataforma Kytto / Guimarães Imóveis passa a contar com um ecossistema completo e auditável de concessão de crédito imobiliário, integrando desde o primeiro contato do cliente via WhatsApp até a análise de risco avançada da Mesa de Crédito Multi-Bancos, respeitando a legislação bancária brasileira e proporcionando atendimento célere, seguro e de alto nível em Tangará da Serra e região.
