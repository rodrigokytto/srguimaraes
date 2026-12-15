# Relatório Técnico de Entrega: Carga Completa de 19.000 Insumos & Reforma Tributária RTC (Receita Federal) em Produção

**Data:** 15 de Dezembro de 2026  
**Cliente / Projeto:** Guimarães Construtora & Engenharia (`rodrigokytto/srguimaraes`)  
**Ambiente de Produção:** [https://guimaraes.kytto.com.br/plataforma/construtora/cadastro-materiais](https://guimaraes.kytto.com.br/plataforma/construtora/cadastro-materiais)  
**Host Render Oficial:** `srv-dcgjq05bedkc73bknpk0` (`srguimaraes`) · Banco de Produção: `srguimaraes_db`  
**Deploy Ativo em PRD:** `dep-dcgl7g0n74is739ht9og` (Commit `f5d6e72b` - *Live*)  

---

## 1. Visão Geral da Entrega & Homologação

Atendendo às diretrizes do projeto:
1. **Expansão da Carga de Materiais**: O catálogo de suprimentos da construtora foi expandido da base reduzida anterior de 7.000 itens para **19.000 insumos e serviços unificados** (13.555 materiais físicos estruturais/hidráulicos/elétricos/acabamentos e 5.445 composições de serviços de engenharia e mão de obra com produtividade horária).
2. **Fontes de Dados Conectadas e Homologadas**:
   - **SINAPI (Caixa Econômica Federal / IBGE)** com tabela de preços de referência do Mato Grosso.
   - **CUB Brasil (27 Unidades da Federação / CBIC)** para custos unitários básicos por metro quadrado de padrão construtivo.
   - **SEFAZ-MT (Secretaria de Fazenda do Estado de Mato Grosso)**: Mapeamento de 1.516 insumos sujeitos a Substituição Tributária (ICMS-ST), CEST e FETHAB.
   - **Catálogo Brasil**: Base de marcas homologadas líderes de mercado (Gerdau, Tigre, Sil Fios, Votoran, Ciplan, Suvinil, Coral, Amanco, Tramontina, Deca, Docol, Quartzolit, etc.).
3. **Integração Contínua Ativa (Sync Scheduler)**: Rotina em segundo plano com intervalo automático de 6 horas mantendo a sincronização ativa com as fontes oficiais, além de botão manual de gatilho instantâneo na interface (`POST /api/construtora/materiais/sincronizar`).
4. **Implantação Integral dos Repositórios Git Oficiais da Receita Federal do Brasil (RTC)**:
   - Motor matemático oficial com **arredondamento bancário Half-Even (ABNT NBR 5891)**.
   - **16 Códigos de Situação Tributária (CSTs RTC)** e tabela oficial `cClassTrib` da Portaria Cotec nº 342/2026.
   - Apropriação de créditos na compra de fornecedores do **Simples Nacional** (conforme LC 214/2025).
   - Validador e gerador de **DANFSe** com destaque de CBS e IBS e chave Módulo 11.
   - **Split Payment** financeiro integrado na liquidação bancária.
   - **Crédito Integral da Construção Civil pelo Art. 295 da LC 214/2025** (compensação financeira de 100% de CBS e IBS recolhidos na compra de materiais contra o débito da venda dos imóveis).
5. **Redesenho Completo de UX Executivo e Minimalista**:
   - Folha de estilo dedicada e de alta performance (`painel-materiais-rtc.css`), sem dependências externas.
   - Header executivo com status pulsante de sincronização e métricas essenciais.
   - 4 Cards de KPIs com visual sóbrio e tipografia balanceada.
   - Navegação em abas segmentadas (pills): *Catálogo de Insumos (19.000)*, *Cadastro com IA*, *Importação em Lote* e *Reforma Tributária (RTC) RFB*.
   - Barra de pesquisa integrada com debouncing de 150ms e seletor por 18 categorias de obra.
   - Filtros rápidos em pills com contadores em tempo real.
   - Tabela responsiva com badges técnicos (NCM, CEST, ICMS-ST, CBS/IBS).
   - **Drawer Lateral (Slide-Over)** com ficha técnica completa, marcas homologadas pela construtora e enquadramento tributário da RFB.
   - Simulador interativo da Reforma Tributária com apuração do Split Payment e crédito financeiro.
   - Tabela oficial pesquisável dos 16 CSTs da Receita Federal.
   - Exportação instantânea em formato CSV formatado para planilhas.

---

## 2. Repositórios da Receita Federal Incorporados

Foram analisados e incorporados os algoritmos e schemas dos repositórios oficiais da RFB:
- `calculadora-rtc-regime-regular`: Motor de cálculo de CBS (0,9% teste / 8,8% plena), IBS (0,1% teste / 17,7% plena com rateio de 75% MT e 25% Tangará da Serra), validação de grupos tributários de produtos e serviços.
- `calculadora-rtc-simples-nacional`: Cálculo de alíquota efetiva e crédito aproveitável para aquisições de optantes pelo Simples Nacional.
- `calculadora-rtc-gerador-danfse`: Algoritmo de geração e validação de documentos fiscais eletrônicos com chave de 50 dígitos e dígito verificador Módulo 11.

---

## 3. Endpoints de API Disponibilizados e Validados em PRD

| Método | Rota | Descrição |
|---|---|---|
| `GET` | `/api/construtora/materiais` | Consulta paginada, busca fonética/textual, filtros por categoria, tipo e origem |
| `GET` | `/api/construtora/materiais/:codigo` | Detalhes completos do insumo, NCM, CEST, marcas e tributação RTC |
| `POST` | `/api/construtora/materiais` | Cadastro de novo insumo com geração automática de regras fiscais |
| `POST` | `/api/construtora/materiais/importar-lote` | Importação em lote via payload JSON ou CSV estruturado |
| `POST` | `/api/construtora/materiais/sincronizar` | Gatilho para recarga e atualização das bases externas |
| `GET` | `/api/construtora/materiais/integracao/status` | Monitoramento em tempo real do status das bases conectadas |
| `POST` | `/api/construtora/materiais/rtc/calcular` | Simulação e apuração de CBS, IBS, Split Payment e créditos do Art. 295 |
| `GET` | `/api/construtora/materiais/rtc/tabelas` | Consulta das tabelas oficiais de CST RTC e cClassTrib da Receita Federal |

---

## 4. Testes e Homologação Automatizada

1. **Testes Unitários e de Integração**: Suíte `apps/api/src/construtora-materiais-e-reforma.test.ts` executada com **10/10 testes passando (100% verde)**.
2. **Banco de Dados de Produção**: Semeadura no banco PostgreSQL do Render `srguimaraes_db` com 100% de sucesso.
3. **Navegador Real em Produção**:
   - URL `/plataforma/construtora/cadastro-materiais` acessada e renderizada sem erros.
   - Busca reativa, filtros por categoria, Drawer lateral e simulador RTC operando com precisão milimétrica.
