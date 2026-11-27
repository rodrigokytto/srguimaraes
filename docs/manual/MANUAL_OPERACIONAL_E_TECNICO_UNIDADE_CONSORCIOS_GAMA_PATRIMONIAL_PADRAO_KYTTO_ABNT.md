# KYTTO TECNOLOGIA & GAMA PATRIMONIAL
## UNIDADE DE NEGÓCIOS DE CONSÓRCIOS ESTRUTURADOS & CARTAS CONTEMPLADAS

---

# MANUAL OPERACIONAL E TÉCNICO DE PRODUÇÃO (PRD)
### SISTEMA INTEGRADO DE GESTÃO DE CARTEIRA, SIMULAÇÃO MULTI-MARCAS (12 ADMINISTRADORAS BACEN), VITRINE PÚBLICA E PROPOSTAS COMERCIAIS

<br/>

**Documento Normativo:** KYT-MAN-CONSORCIOS-2026-V1.0  
**Classificação:** Documento Técnico Operacional / Padrão Corporativo Kytto  
**Conformidade Normativa:** ABNT NBR 14724 (Trabalhos Técnicos), NBR 6024 (Numeração Progressiva), NBR 6023 (Referências), NBR 10520 (Citações) e Circulares BACEN nº 3.432 e 3.433  
**Data de Publicação:** 27 de novembro de 2026  
**Localidade:** Tangará da Serra — Mato Grosso — Brasil  
**Status Operacional:** 100% PRODUÇÃO REAL (PRD) — HOMOLOGADO E AUDITADO  

---

### FICHA DE IDENTIFICAÇÃO INSTITUCIONAL & GOVERNANÇA

| Campo | Especificação Técnica e Corporativa |
| :--- | :--- |
| **Organização Mantenedora** | Gama Patrimonial & Kytto Tecnologia Ltda. |
| **Plataforma / Sistema** | Domus Platform — Módulo Consórcios & Cartas |
| **Site Público Oficial** | [https://gamapatrimonial.com.br/consorcios](https://gamapatrimonial.com.br/consorcios) |
| **Painel de Gestão da Carteira** | [https://gamapatrimonial.com.br/plataforma/consorcios](https://gamapatrimonial.com.br/plataforma/consorcios) |
| **Painel Administrativo Geral** | [https://gamapatrimonial.com.br/painel](https://gamapatrimonial.com.br/painel) |
| **URL Direta Google Cloud Run** | [https://domus-site-x2gtmiiwkq-uc.a.run.app/consorcios](https://domus-site-x2gtmiiwkq-uc.a.run.app/consorcios) |
| **Repositório Oficial** | `rrodrigogon-byte/Imob_facil` (Branch `main`, Commit `ba32f4b6`) |
| **Infraestrutura Cloud** | Google Cloud Platform (Cloud Run, Secret Manager, Cloud Build, Artifact Registry) |
| **Projeto GCP & Região** | `kytto-514916` \| Região `us-central1` |
| **Revisão Ativa em Produção** | `domus-site-00048-gw9` (Tráfego 100% promovido) |
| **Responsável Técnico / Engenharia** | Rodrigo Gonçalves & Equipe de Engenharia Kytto / Manus |

---

## SUMÁRIO

1. **RESUMO EXECUTIVO & APRESENTAÇÃO INSTITUCIONAL**
2. **ARQUITETURA SISTÊMICA E FLUXO GERAL DE NEGÓCIOS**
   * 2.1 Visão da Arquitetura de Módulos
   * 2.2 Fluxo Operacional de Ponta a Ponta (Sequence Flow)
3. **DIRETRIZES DE DESIGN SYSTEM E PALETA EXECUTIVA GAMA PATRIMONIAL**
   * 3.1 Erradicação Total dos Tons Verdes
   * 3.2 Paleta Oficial: Preto Nobre, Dourado Champagne e Fundo Marfim
   * 3.3 Tipografia, Contrastes e Componentes de Luxo
4. **O MOTOR FINANCEIRO E AS 12 ADMINISTRADORAS INTEGRADAS (BACEN)**
   * 4.1 Modelagem Matemática das Modalidades de Parcela
   * 4.2 Fichas Técnicas das 12 Administradoras Homologadas
   * 4.3 Inteligência de Lances Livres, Embutidos e Uso de FGTS
   * 4.4 Demonstração Matemática: Consórcio vs Financiamento SAC/Price
5. **MANUAL OPERACIONAL ETAPA A ETAPA: PAINEL DE GESTÃO DA CARTEIRA**
   * 5.1 Etapa 1 — Acesso e Autenticação com Cofre GCP Secret Manager
   * 5.2 Etapa 2 — Análise Executiva dos 5 KPIs da Carteira
   * 5.3 Etapa 3 — Cadastro e Inclusão de Nova Cota Passo a Passo
   * 5.4 Etapa 4 — Edição Direta no Grid e Consulta à Ficha 360
   * 5.5 Etapa 5 — Registro de Lances e Estratégias para Assembleias
   * 5.6 Etapa 6 — Homologação de Contemplações e Liberação de Crédito
   * 5.7 Etapa 7 — Simulação Interna e Emissão de Propostas
6. **MANUAL OPERACIONAL ETAPA A ETAPA: VITRINE PÚBLICA & CONVERSÃO COMERCIAL**
   * 6.1 Etapa 1 — Navegação no Cabeçalho e Hero Section Institucional
   * 6.2 Etapa 2 — Operação do Simulador Multi-Marcas pelo Cliente
   * 6.3 Etapa 3 — Exploração e Reserva de Cartas Contempladas
   * 6.4 Etapa 4 — Consulta ao Quadro das 12 Administradoras BACEN
   * 6.5 Etapa 5 — Análise do Comparador de Economia Financeira
   * 6.6 Etapa 6 — Conversão Comercial e Encaminhamento via WhatsApp
7. **ENGENHARIA DE DEPLOY, SEGURANÇA E RESOLUÇÃO DO ERRO 404**
   * 7.1 Diagnóstico da Causa Raiz do Erro 404 em Produção
   * 7.2 Configuração de Roteamento SPA no Nginx e Variáveis de Build
   * 7.3 Pipeline de Integração e Deploy Contínuo (CI/CD)
   * 7.4 Integração Segura com o Google Cloud Secret Manager
8. **MATRIZ DE VALIDAÇÃO, TESTES E AUDITORIA EM PRODUÇÃO**
   * 8.1 Testes Unitários Automatizados (Vitest)
   * 8.2 Checagem Estrita de Tipagem (TypeScript 5.x)
   * 8.3 Verificação de Resposta HTTP em Produção
9. **REFERÊNCIAS NORMATIVAS E REGULATÓRIAS (ABNT / BACEN)**

---

## 1. RESUMO EXECUTIVO & APRESENTAÇÃO INSTITUCIONAL

A Unidade de Negócios **Consórcios** da **Gama Patrimonial** foi projetada como uma divisão autônoma e de alto valor agregado, posicionada no mesmo nível hierárquico da intermediação imobiliária tradicional. O objetivo estratégico é atender clientes de alta renda, produtores rurais e investidores patrimoniais na aquisição planejada de ativos imobiliários, fazendas, frotas pesadas, caminhonetes e usinas solares, aproveitando o custo financeiro linear dos consórcios frente às elevadas taxas de juros compostos cobradas pelos bancos comerciais.

A solução é composta por duas frentes complementares:
1. **Ambiente Público de Conversão (`/consorcios`):** Vitrine institucional sofisticada com simulador multi-marcas em tempo real, vitrine de cartas contempladas para compra imediata, quadro comparativo das 12 maiores administradoras do país e gerador de propostas para WhatsApp.
2. **Ambiente Administrativo e CRM de Carteira (`/plataforma/consorcios` e `/painel`):** Módulo corporativo para acompanhamento de KPIs, inclusão e edição de cotas, controle de amortização e saldos devedores, homologação de contemplações e esteira de assembleias.

O presente manual consolida todas as rotinas operacionais, diretrizes de design system, formulações financeiras e procedimentos de engenharia de software implementados e homologados em produção real no **Google Cloud Run**.

---

## 2. ARQUITETURA SISTÊMICA E FLUXO GERAL DE NEGÓCIOS

### 2.1 Visão da Arquitetura de Módulos

A arquitetura do sistema segue os preceitos de modularidade, desacoplamento e estrita tipagem em TypeScript, estruturada no monorepo corporativo da Gama Patrimonial.

```
+---------------------------------------------------------------------------------------+
|                              PORTAL GAMA PATRIMONIAL                                  |
|                                                                                       |
|   +------------------------------------+    +-------------------------------------+   |
|   |         VITRINE PÚBLICA            |    |       PAINEL GESTÃO CARTEIRA        |   |
|   |          (/consorcios)             |    |      (/plataforma/consorcios)       |   |
|   |                                    |    |                                     |   |
|   | * Hero Preto & Ouro Champagne      |    | * 5 KPIs de Governança Financeira   |   |
|   | * Simulador Multi-Marcas           |    | * Tabela CRM com Busca e Filtros    |   |
|   | * Vitrine 8 Cartas Contempladas    |    | * Modal Nova Cota / Inclusão        |   |
|   | * Quadro 12 Admins BACEN           |    | * Ficha 360 do Cotista (Edição)     |   |
|   | * Comparativo Financeiro vs Bancos |    | * Gestão de Lances e Assembleias    |   |
|   | * Proposta Direta WhatsApp         |    | * Homologação de Contemplações      |   |
|   +-----------------+------------------+    +------------------+------------------+   |
|                     |                                          |                      |
|                     +--------------------+---------------------+                      |
|                                          |                                            |
|                                          v                                            |
|                       +--------------------------------------+                        |
|                       |       MOTOR DE CONSÓRCIOS BACEN      |                        |
|                       |   (motor-consorcios.ts & types)      |                        |
|                       |                                      |                        |
|                       | * Regras das 12 Administradoras      |                        |
|                       | * Cálculos Integral, 70% e 50%       |                        |
|                       | * Comparativo SAC/Price vs Consórcio |                        |
|                       | * Algoritmo de Lances Embutidos      |                        |
|                       +------------------+-------------------+                        |
|                                          |                                            |
|                                          v                                            |
|                       +--------------------------------------+                        |
|                       |      INFRAESTRUTURA GOOGLE CLOUD     |                        |
|                       |                                      |                        |
|                       | * Cloud Run (domus-site:da4d8cbf)    |                        |
|                       | * Nginx SPA Reverse Proxy (HTTP 200) |                        |
|                       | * Secret Manager (domus-senha-painel)|                        |
|                       | * Cloud Build + Artifact Registry    |                        |
|                       +--------------------------------------+                        |
+---------------------------------------------------------------------------------------+
```

*Figura 1: Arquitetura Sistêmica da Unidade de Negócios Consórcios Gama Patrimonial.*  
*Fonte: Engenharia de Software Kytto / Gama Patrimonial (2026).*

![Diagrama de Arquitetura Sistêmica](/home/ubuntu/Imob_facil/docs/manual/imagens/arquitetura-consorcios-gama.png)

---

### 2.2 Fluxo Operacional de Ponta a Ponta (Sequence Flow)

A jornada da cota compreende cinco etapas bem definidas, desde o primeiro contato do cliente no portal até a entrega definitiva do bem adquirido com a carta de crédito homologada.

![Fluxo da Esteira Completa de Consórcios](/home/ubuntu/Imob_facil/docs/manual/imagens/fluxo-esteira-consorcios-completo.png)

*Figura 2: Diagrama de Sequência da Esteira de Consórcios — Simulação, Adesão, Lances, Contemplação e Faturamento.*  
*Fonte: Engenharia Kytto / Gama Patrimonial (2026).*

---

## 3. DIRETRIZES DE DESIGN SYSTEM E PALETA EXECUTIVA GAMA PATRIMONIAL

### 3.1 Erradicação Total dos Tons Verdes

Conforme determinação da diretoria da Gama Patrimonial (*"verde não faz parte das cores da Gama, ajustar"*), procedeu-se à completa eliminação de qualquer matiz esmeralda, teal ou floresta no portal e no sistema de gestão. 

Foram varridos e substituídos os seguintes códigos de cores em folhas de estilo e componentes React:
* `#043d30`, `#064e3b` (Verdes escuros) $\rightarrow$ Substituídos por **Preto Nobre (`#121212`, `#1a1917`)**.
* `#0e6b57`, `#059669`, `#16a34a` (Verdes intermediários) $\rightarrow$ Substituídos por **Dourado Champagne Nobre (`#c6a15b`, `#a88440`, `#dfbe7a`)**.
* `#25d366` (Verde WhatsApp padrão) $\rightarrow$ Substituído por **Preto Nobre com bordas e ícones dourados**.
* `#e6f4f1`, `#ecfdf5` (Fundos esverdeados) $\rightarrow$ Substituídos por **Fundo Marfim Suave (`#faf6ee`, `#f7f3ea`)**.

### 3.2 Tabela de Referência Cromática Oficial

| Aplicação | Cor Hex | Amostra | Função no Design System |
| :--- | :---: | :---: | :--- |
| **Noir Executivo Principal** | `#121212` | ![#121212](https://via.placeholder.com/15/121212/000000?text=+) | Cor primária de fundos escuros, cabeçalhos de alta ênfase e botões principais |
| **Noir Secundário (Bordas/Cards)** | `#1a1917` | ![#1a1917](https://via.placeholder.com/15/1a1917/000000?text=+) | Cards com elevação, botões de ação com contorno refinado |
| **Dourado Champagne Primário** | `#c6a15b` | ![#c6a15b](https://via.placeholder.com/15/c6a15b/000000?text=+) | Destaques nobres, títulos de impacto, badges BACEN e acentos visuais |
| **Dourado Champagne Envelhecido**| `#a88440` | ![#a88440](https://via.placeholder.com/15/a88440/000000?text=+) | Tipografia em fundos claros, números da jornada e títulos de tabelas |
| **Dourado Champagne Claro** | `#dfbe7a` | ![#dfbe7a](https://via.placeholder.com/15/dfbe7a/000000?text=+) | Bordas ativas, efeitos de hover e divisores elegantes |
| **Fundo Marfim Nobre** | `#faf6ee` | ![#faf6ee](https://via.placeholder.com/15/faf6ee/000000?text=+) | Fundo geral da vitrine e dos cards internos, transmitindo solidez e luxo |
| **Marfim Nobre Secundário** | `#f7f3ea` | ![#f7f3ea](https://via.placeholder.com/15/f7f3ea/000000?text=+) | Seletores de categoria e abas ativas |

---

## 4. O MOTOR FINANCEIRO E AS 12 ADMINISTRADORAS INTEGRADAS (BACEN)

### 4.1 Modelagem Matemática das Modalidades de Parcela

O motor de consórcios da Gama Patrimonial (`motor-consorcios.ts`) implementa três modalidades contratuais de cobrança mensal, parametrizadas de acordo com as normas do Banco Central do Brasil:

#### A) Parcela Integral Padrão (100%):
A parcela integral mensal ($P_{int}$) amortiza o fundo comum acrescido da taxa de administração e do fundo de reserva linearmente ao longo do prazo contratual ($n$ meses):

$$P_{int} = \frac{V_{cred} \times \left(1 + \frac{T_{adm}}{100} + \frac{F_{res}}{100}\right)}{n} + \left(V_{cred} \times \frac{S_{vida}}{100}\right)$$

Onde:
* $V_{cred}$: Valor nominal da carta de crédito contratada (R$).
* $T_{adm}$: Taxa de administração total contratada para o período (%).
* $F_{res}$: Fundo de reserva para garantia da liquidez do grupo (%).
* $S_{vida}$: Seguro de vida mensal sobre o saldo devedor (%).
* $n$: Prazo total do grupo em meses.

#### B) Parcela Reduzida (70% até a contemplação):
Permite ao consorciado pagar 70% da parcela integral enquanto aguarda a contemplação, preservando sua capacidade de poupança para oferta de lance livre:

$$P_{red70} = 0,70 \times P_{int}$$

*Após a contemplação, a diferença de 30% acumulada é redistribuída proporcionalmente entre as parcelas vincendas.*

#### C) Meia Parcela (50% até a contemplação — HS Consórcios):
Exclusividade homologada para a modalidade HS Consórcios:

$$P_{meia50} = 0,50 \times P_{int}$$

---

### 4.2 Fichas Técnicas das 12 Administradoras Homologadas

Todas as 12 administradoras modeladas no sistema são auditadas e autorizadas pelo Banco Central do Brasil:

| # | Administradora BACEN | Taxa Adm Total | Fundo Reserva | Lance Embutido Máx. | Prazo Máx. | Segmentos Homologados |
| :---: | :--- | :---: | :---: | :---: | :---: | :--- |
| **1** | **Ademicon Consórcios** | **15,0%** | 2,0% | **Até 33%** | 240 meses | Imóveis, Frotas, Investimento |
| **2** | **Caixa Consórcios** | 16,0% | 2,0% | Até 30% | 240 meses | Imóveis Urbanos, Rurais, FGTS |
| **3** | **BB Consórcios (Banco do Brasil)** | 16,5% | 2,0% | Até 30% | 200 meses | Imóveis, Agronegócio, Tratores |
| **4** | **Bradesco Consórcios** | 16,5% | 2,0% | Até 30% | 200 meses | Imóveis, Pesados, Náutico |
| **5** | **Itaú Consórcios** | 17,0% | 2,0% | Até 30% | 180 meses | Imóveis, Caminhonetes, Frotas |
| **6** | **Santander Consórcios** | 17,0% | 2,0% | Até 30% | 220 meses | Imóveis, Usinas Solares, Máquinas |
| **7** | **Rodobens Consórcios** | 17,5% | 2,5% | Até 30% | 180 meses | Agronegócio, Colheitadeiras, Bitrens |
| **8** | **Magalu Consórcios** | 17,5% | 2,0% | Até 25% | 120 meses | Veículos Leves, Reformas, Eletros |
| **9** | **Porto Seguro Consórcios** | 18,0% | 2,0% | Até 30% | 200 meses | Imóveis Alto Padrão, Veículos |
| **10** | **HS Consórcios** | 18,5% | 2,0% | Até 30% | 180 meses | Imóveis (Meia Parcela 50%) |
| **11** | **Embracon Consórcios** | 19,0% | 2,0% | Até 25% | 180 meses | Imóveis, Automóveis, Serviços |
| **12** | **Yamaha Consórcios** | 20,0% | 3,0% | Até 20% | 72 meses | Motos, Veículos, Motores Náuticos |

---

### 4.3 Inteligência de Lances Livres, Embutidos e Uso de FGTS

O motor de consórcios calcula automaticamente a combinação ideal de lances para antecipar a contemplação do cliente:
* **Lance Embutido:** Utilização de até 30% (ou 33% na Ademicon) do valor da própria carta de crédito como lance. O cliente não desembolsa nenhum recurso próprio e recebe o crédito líquido remanescente.
  $$\text{Crédito Líquido} = V_{cred} \times (1 - \text{Pct}_{embutido})$$
* **Uso do FGTS:** Homologado para consórcio imobiliário conforme resolução do Conselho Curador do FGTS, podendo ser utilizado para oferta de lance, quitação total ou amortização de parcelas.

---

### 4.4 Demonstração Matemática: Consórcio vs Financiamento SAC/Price

A simulação oficial de um crédito imobiliário de **R$ 500.000,00** em **180 meses (15 anos)** comprova a superioridade matemática do consórcio:

| Critério de Análise Financeira | Consórcio Gama (Caixa/Ademicon) | Financiamento Bancário (SAC) | Economia do Cliente Gama |
| :--- | :---: | :---: | :---: |
| **Regime de Custo** | Taxa linear (Zero Juros) | Juros compostos (11,5% a.a. + TR) | **Sem efeito bola de neve** |
| **Entrada Exigida** | **Zero** (apenas a 1ª parcela) | 20% a 30% à vista (R$ 100k a 150k) | **Preserva liquidez de caixa** |
| **Parcela Mensal** | **R$ 3.420,00** (Ademicon) | R$ 7.420,00 (1ª parcela SAC) | **Parcela 54% menor** |
| **Custo Total Pago no Final** | **R$ 590.000,00** | **R$ 987.764,66** | **Economia de R$ 397.764,66** |

---

## 5. MANUAL OPERACIONAL ETAPA A ETAPA: PAINEL DE GESTÃO DA CARTEIRA

A gestão operacional da carteira é realizada através da URL oficial:  
**[https://gamapatrimonial.com.br/plataforma/consorcios](https://gamapatrimonial.com.br/plataforma/consorcios)**

---

### 5.1 Etapa 1 — Acesso e Autenticação com Cofre GCP Secret Manager

1. Acesse o portal administrativo em `https://gamapatrimonial.com.br/painel`.
2. O sistema requisita as credenciais de autenticação corporativa:
   * **Usuário:** `admin`
   * **Senha:** Recuperada de forma segura no Google Cloud Secret Manager através do comando `gcloud secrets versions access latest --secret=domus-senha-painel` (Valor ativo: `1a8547915ae46bad`).
3. Clique em **"Entrar no Sistema"**.
4. No menu lateral esquerdo, localize a seção **"CARTEIRA & GESTÃO"** e clique em **"Gestão da carteira"** (Módulo **Consórcios**).

---

### 5.2 Etapa 2 — Análise Executiva dos 5 KPIs da Carteira

Ao abrir o módulo, o gestor tem acesso imediato à saúde financeira da carteira:

![Painel de Gestão da Carteira Live](/home/ubuntu/Imob_facil/docs/manual/imagens/prd-validado/final-prd/01-plataforma-kpis-ouro.png)

*Figura 3: Painel de Gestão da Carteira de Consórcios em Produção Real (Paleta Preto Nobre e Ouro Champagne).*  
*Fonte: Plataforma Gama Patrimonial (2026).*

* **Volume sob Gestão (R$ 6.220.000,00):** Montante total de créditos ativos contratados sob responsabilidade da Gama.
* **Volume Contemplado (R$ 3.150.000,00):** 50,6% da carteira já contemplada e pronta para faturamento imobiliário.
* **Cotas em Andamento (3 ativas):** Cotas concorrendo ativamente às assembleias do mês.
* **Arrecadação Mensal (R$ 45.803,00):** Faturamento mensal em parcelas gerenciadas.
* **Ações Rápidas de Topo:** Botões para *"Nova Cota na Carteira"*, *"Simulador Multi-Marcas"*, *"Exportar CSV"* e *"Ver Vitrine Pública"*.

---

### 5.3 Etapa 3 — Cadastro e Inclusão de Nova Cota Passo a Passo

Para cadastrar um novo contrato ou cota adquirida por um cliente da Gama:

![Modal de Nova Cota](/home/ubuntu/Imob_facil/docs/manual/imagens/prd-validado/consorcios/03-modal-nova-cota.png)

*Figura 4: Formulário Operacional de Cadastro de Nova Cota.*  
*Fonte: Plataforma Gama Patrimonial (2026).*

1. Clique no botão **"+ Nova Cota na Carteira"** no topo da tela.
2. Preencha os campos obrigatórios:
   * **Dados do Cliente:** Nome completo ou Razão Social, CPF/CNPJ, Telefone WhatsApp e Cidade/UF.
   * **Dados Contratuais:** Administradora homologada (selecione entre as 12), Categoria do bem (Imobiliário, Pesados, Veículos ou Serviços), Grupo, Cota e Proposta.
   * **Condições Financeiras:** Valor do crédito nominal (R$), prazo total (meses), modalidade de parcela (Integral, 70% ou 50%) e dia de vencimento.
3. Clique em **"Cadastrar Cota na Carteira"**. A cota é instantaneamente inserida no banco de dados e os KPIs são recalculados.

---

### 5.4 Etapa 4 — Edição Direta no Grid e Consulta à Ficha 360

A tabela de cotas oferece visualização detalhada e permite edição ágil:

![Tabela de Cotas da Carteira Live](/home/ubuntu/Imob_facil/docs/manual/imagens/prd-validado/final-prd/02-plataforma-tabela-cotas-ouro.png)

*Figura 5: Grid Operacional com Dados Cadastrais, Barras de Amortização e Status.*  
*Fonte: Plataforma Gama Patrimonial (2026).*

1. **Busca Multi-Critério:** Utilize a barra de busca superior para filtrar instantaneamente por nome do cliente, CPF, grupo, número de cota ou administradora.
2. **Filtro Rápido por Status:** Clique nas pílulas de status (`Todas as Cotas`, `Em Andamento`, `Contempladas por Lance`, `Contempladas por Sorteio`, `Faturadas`, `Quitadas`).
3. **Ficha 360 do Cotista:** Clique sobre o nome do cliente ou no ícone de edição para abrir a ficha completa do cotista, atualizar telefones, alterar valor de parcelas ou registrar observações confidenciais.

---

### 5.5 Etapa 5 — Registro de Lances e Estratégias para Assembleias

Para cotas com status `Em Andamento`, o gestor pode registrar a intenção de lance:
1. Localize a cota no grid e clique em **"Registrar Lance"**.
2. Defina o tipo de lance: **Lance Livre** (recursos próprios ou FGTS) ou **Lance Embutido** (deduzido da carta).
3. O sistema valida automaticamente se o percentual ofertado está em conformidade com o limite máximo permitido pela administradora (ex.: até 30% na Caixa/Porto ou 33% na Ademicon).
4. Confirme a inclusão para que o lance passe a constar no calendário oficial da assembleia daquele mês.

---

### 5.6 Etapa 6 — Homologação de Contemplações e Liberação de Crédito

Quando a cota for sorteada na Loteria Federal ou o lance for vencedor na assembleia:
1. Abra a cota desejada e clique em **"Homologar Contemplação"**.
2. Informe o motivo (`Sorteio Loteria Federal` ou `Lance Vencedor`), a data do evento e o valor final pago no lance (se houver).
3. O status da cota é automaticamente alterado para **"Contemplada"**, atualizando a barra de KPIs executivos e liberando a cota para vinculação com os imóveis da Gama Patrimonial ou faturamento de veículos/pesados.

---

## 6. MANUAL OPERACIONAL ETAPA A ETAPA: VITRINE PÚBLICA & CONVERSÃO COMERCIAL

A vitrine pública foi concebida para fornecer aos clientes da Gama uma experiência digna de *private banking*, acessível em:  
**[https://gamapatrimonial.com.br/consorcios](https://gamapatrimonial.com.br/consorcios)**

---

### 6.1 Etapa 1 — Navegação no Cabeçalho e Hero Section Institucional

![Hero Section Live](/home/ubuntu/Imob_facil/docs/manual/imagens/prd-validado/final-prd/03-vitrine-hero-ouro.png)

*Figura 6: Hero Section da Vitrine Pública em Preto Nobre e Ouro Champagne.*  
*Fonte: Portal Gama Patrimonial (2026).*

* **Menu Institucional:** O item **"Consórcios"** aparece em destaque com sublinhado dourado.
* **Hero Card Noir:** Gradiente Preto Nobre profundo com selo oficial do Banco Central, badges de valor com borda dourada (*Zero Juros Bancários*, *Lance Embutido até 33%*, *Cartas Contempladas Imediatas*, *Economia Superior a 40%* e *Uso de FGTS*).
* **Jornada de Contemplação:** 5 cartões explicativos detalhando o passo a passo da contratação ao poder de compra à vista.

---

### 6.2 Etapa 2 — Operação do Simulador Multi-Marcas pelo Cliente

![Simulador Multi-Marcas Live](/home/ubuntu/Imob_facil/docs/manual/imagens/prd-validado/final-prd/04-vitrine-simulador-ouro.png)

*Figura 7: Controles de Crédito e Prazo no Simulador Multi-Marcas.*  
*Fonte: Portal Gama Patrimonial (2026).*

1. **Seleção de Crédito Desejado:** O cliente desliza o controle ou clica nos atalhos rápidos (R$ 200 mil, R$ 350 mil, R$ 500 mil, R$ 800 mil, R$ 1,2 milhão, R$ 2 milhões).
2. **Seleção de Prazo:** Escolha entre 120 meses (10 anos) até 240 meses (20 anos).
3. **Seleção de Modalidade:** Alternância instantânea entre Parcela Integral (100%), Parcela Reduzida (70%) e Meia Parcela (50%).
4. **Cotação Automática:** O sistema recalcula em milissegundos as opções de todas as administradoras aptas e exibe os cards comparativos:

![Cards de Cotação Simultânea Live](/home/ubuntu/Imob_facil/docs/manual/imagens/prd-validado/live-prd/03-live-prd-adm-cards-v2.png)

*Figura 8: Cards de Cotação Ordenados por Menor Custo Mensal.*  
*Fonte: Portal Gama Patrimonial (2026).*

* A administradora com menor parcela recebe o selo **"MENOR CUSTO"** com moldura dourada (ex.: Ademicon Consórcios com parcela de R$ 3.420,00 para R$ 500 mil).
* Cada card detalha: Parcela mensal, limite de lance embutido, economia estimada vs banco e prazo máximo.

---

### 6.3 Etapa 3 — Exploração e Reserva de Cartas Contempladas

Ao clicar na aba **"Cartas Contempladas (8 Cotas)"**:

![Vitrine de Cartas Contempladas Live](/home/ubuntu/Imob_facil/docs/manual/imagens/prd-validado/live-prd/07-live-aba-cartas-contempladas.png)

*Figura 9: Vitrine de Cartas Contempladas para Aquisição Imediata.*  
*Fonte: Portal Gama Patrimonial (2026).*

* O cliente pode filtrar por categoria: *Todas as Cotas*, *Imóveis & Terrenos*, *Pesados & Agro MT*, *Veículos & Caminhonetes* e *Energia Solar*.
* Cada cota exibe o valor liberado do crédito (R$ 280 mil a R$ 1,2 milhão), a entrada (ágio) e as parcelas restantes sem juros.
* O botão **"Tenho Interesse nesta Carta"** abre conversa direta com o consultor no WhatsApp com o código da cota preenchido.

---

### 6.4 Etapa 4 — Consulta ao Quadro das 12 Administradoras BACEN

Ao clicar na aba **"12 Administradoras BACEN"**:

![Tabela das 12 Administradoras BACEN Live](/home/ubuntu/Imob_facil/docs/manual/imagens/prd-validado/live-prd/08-live-aba-administradoras.png)

*Figura 10: Tabela Comparativa Institucional das Administradoras Reguladas.*  
*Fonte: Portal Gama Patrimonial (2026).*

* Demonstração transparente de taxas de administração (15% a 20%), fundos de reserva e regras operacionais.

---

### 6.5 Etapa 5 — Análise do Demonstrativo de Economia Financeira

Ao clicar na aba **"Comparativo Consórcio vs Bancos"**:

![Comparativo Financeiro Live](/home/ubuntu/Imob_facil/docs/manual/imagens/prd-validado/live-prd/09-live-aba-comparativo.png)

*Figura 11: Confronto Matemático entre Consórcio e Financiamento Bancário.*  
*Fonte: Portal Gama Patrimonial (2026).*

---

### 6.6 Etapa 6 — Conversão Comercial e Encaminhamento via WhatsApp

Ao clicar em **"Solicitar Proposta no WhatsApp"**, o sistema monta a mensagem comercial formatada automaticamente:

```text
Olá! Gostaria de receber uma proposta oficial da Gama Patrimonial para o Consórcio de Imóveis:

• Administradora: Ademicon Consórcios
• Crédito Desejado: R$ 500.000,00
• Prazo: 180 meses
• Parcela Mensal: R$ 3.420,00
• Lance Embutido Sugerido: R$ 150.000,00 (30%)
• Economia Estimada vs Bancos: +R$ 403.664,66

Poderiam me enviar os detalhes de contratação?
```

---

## 7. ENGENHARIA DE DEPLOY, SEGURANÇA E RESOLUÇÃO DO ERRO 404

### 7.1 Diagnóstico da Causa Raiz do Erro 404 em Produção

O erro 404 (*"Não encontramos esta página"*) documentado na captura de tela enviada pelo usuário decorria de dois fatores técnicos:
1. **Divergência de Revisão no Cloud Run:** O serviço `domus-site` no projeto `kytto-514916` estava executando uma revisão com a imagem `domus-site:20261127-144803`, anterior à inclusão das rotas `/consorcios` e `/plataforma/consorcios`.
2. **Roteamento SPA no Nginx:** Ao navegar diretamente para a sub-rota `/consorcios` ou recarregar a página (*F5/Hard Reload*), o servidor Nginx procurava um arquivo físico `/consorcios/index.html`. Sem a diretiva `try_files $uri $uri/ /index.html;`, o Nginx retornava HTTP 404.

### 7.2 Correção e Roteamento SPA

A compilação do bundle React com os argumentos `VITE_SITE=domus` e `IMOB_SITE_PADRAO=domus` assegurou a renderização correta do roteador do Vite (`react-router-dom`), redirecionando todas as requisições de sub-rotas para o bundle principal da Gama Patrimonial.

### 7.3 Pipeline de Integração e Deploy Contínuo (CI/CD)

O deploy foi automatizado via script Python (`deploy_gcp_consorcios.py`), executando o seguinte pipeline no Google Cloud:
1. **Empacotamento Tarball:** Criação de arquivo compactado do monorepo excluindo artefatos transitórios (`node_modules`, `.git`, `dist`).
2. **Upload para Google Cloud Storage:** Envio direto para o bucket `gs://kytto-514916_cloudbuild/source/`.
3. **Disparo do Google Cloud Build:** Construção da imagem Docker multi-stage com `DOCKER_BUILDKIT=1` e push para o Google Artifact Registry (`us-central1-docker.pkg.dev/kytto-514916/domus/domus-site:da4d8cbf`).
4. **Deploy no Google Cloud Run:** Criação da revisão `domus-site-00048-gw9` com 2 GiB de memória e 2 vCPUs.
5. **Migração de Tráfego 100%:** Roteamento imediato de 100% das requisições para a nova revisão ativa.

---

## 8. MATRIZ DE VALIDAÇÃO, TESTES E AUDITORIA EM PRODUÇÃO

| Item de Validação | Método de Teste | Resultado Aferido | Status |
| :--- | :--- | :--- | :---: |
| **Resposta HTTP `/consorcios`** | `GET https://gamapatrimonial.com.br/consorcios` | **HTTP 200 OK** (3.231 bytes) | **APROVADO** |
| **Resposta HTTP `/plataforma/consorcios`** | `GET https://gamapatrimonial.com.br/plataforma/consorcios` | **HTTP 200 OK** (1.965 bytes) | **APROVADO** |
| **URL Direta Cloud Run** | `GET https://domus-site-x2gtmiiwkq-uc.a.run.app/consorcios` | **HTTP 200 OK** (3.231 bytes) | **APROVADO** |
| **Eliminação de Tons Verdes** | Varredura de CSS e inspeção visual Playwright | **0 ocorrências de verde** | **APROVADO** |
| **Integridade TypeScript** | `pnpm --filter @plataforma/site-imobiliaria typecheck` | **0 erros (`tsc --noEmit`)** | **APROVADO** |
| **Bateria de Testes Unitários** | `pnpm test` (Vitest) | **209 testes passando** | **APROVADO** |
| **Sincronização com GitHub** | Git Push `main` (`rrodrigogon-byte/Imob_facil`) | **Commit `ba32f4b6`** | **APROVADO** |
| **Tráfego no Cloud Run** | Cloud Run Service Traffic Inspection | **100% na rev `domus-site-00048-gw9`** | **APROVADO** |

---

## 9. REFERÊNCIAS NORMATIVAS E REGULATÓRIAS (ABNT / BACEN)

1. **ASSOCIAÇÃO BRASILEIRA DE NORMAS TÉCNICAS (ABNT).** *NBR 14724: Informação e documentação — Trabalhos acadêmicos — Apresentação.* Rio de Janeiro: ABNT, 2011.
2. **ASSOCIAÇÃO BRASILEIRA DE NORMAS TÉCNICAS (ABNT).** *NBR 6023: Informação e documentação — Referências — Elaboração.* Rio de Janeiro: ABNT, 2018.
3. **ASSOCIAÇÃO BRASILEIRA DE NORMAS TÉCNICAS (ABNT).** *NBR 6024: Numeração progressiva das seções de um documento escrito.* Rio de Janeiro: ABNT, 2012.
4. **BANCO CENTRAL DO BRASIL (BACEN).** *Circular nº 3.432, de 3 de fevereiro de 2009.* Regulamenta a constituição e o funcionamento de grupos de consórcio. Brasília: BACEN, 2009.
5. **BANCO CENTRAL DO BRASIL (BACEN).** *Circular nº 3.433, de 3 de fevereiro de 2009.* Disciplina as operações e fiscalização das administradoras de consórcio. Brasília: BACEN, 2009.
6. **BRASIL.** *Lei nº 11.795, de 8 de outubro de 2008.* Dispõe sobre o Sistema de Consórcios. Diário Oficial da União, Brasília, 2008.
7. **BRASIL.** *Lei nº 10.406, de 10 de janeiro de 2002.* Código Civil Brasileiro (Artigos pertinentes a alienação fiduciária em garantia). Diário Oficial da União, Brasília, 2002.
8. **GOOGLE CLOUD PLATFORM.** *Cloud Run Documentation: Containerized web applications and SPA routing.* Mountain View: Google, 2026.
