# Relatório Técnico de Entrega: Carga Completa de 19.000 Insumos & Reforma Tributária RTC (Receita Federal) em Produção

**Data:** 15 de Dezembro de 2026  
**Cliente / Projeto:** Guimarães Construtora & Engenharia (`rodrigokytto/srguimaraes`)  
**Ambiente de Produção:** [https://guimaraes.kytto.com.br/plataforma/construtora/cadastro-materiais](https://guimaraes.kytto.com.br/plataforma/construtora/cadastro-materiais)  
**Host Render Oficial:** `srv-dcgjq05bedkc73bknpk0` (`srguimaraes`) · Banco de Produção: `srguimaraes_db`  
**Deploy em Produção:** Commit `0baa4d8b`  

---

## 1. Visão Geral da Entrega & Homologação

Atendendo a todas as solicitações e refinamentos do usuário:
1. **Expansão da Carga de Materiais**: O catálogo de suprimentos da construtora foi expandido da base reduzida anterior de 7.000 itens para **19.000 insumos e serviços unificados** (13.555 materiais físicos estruturais/hidráulicos/elétricos/acabamentos e 5.445 composições de serviços de engenharia e mão de obra com produtividade horária).
2. **Fontes de Dados Conectadas e Homologadas**:
   - **SINAPI (Caixa Econômica Federal / IBGE)** com tabela de preços de referência do Mato Grosso.
   - **CUB Brasil (27 Unidades da Federação / CBIC)** para custos unitários básicos por metro quadrado de padrão construtivo.
   - **SEFAZ-MT (Secretaria de Fazenda do Estado de Mato Grosso)**: Mapeamento de 1.516 insumos sujeitos a Substituição Tributária (ICMS-ST), CEST e FETHAB.
   - **Catálogo Brasil**: Base de marcas homologadas líderes de mercado (Gerdau, Tigre, Sil Fios, Votoran, Ciplan, Suvinil, Coral, Amanco, Tramontina, Deca, Docol, Quartzolit, etc.).
3. **Integração Contínua Ativa (Sync Scheduler)**: Rotina em segundo plano com intervalo automático de 6 horas mantendo a sincronização ativa com as fontes oficiais, além de endpoint manual de gatilho instantâneo na interface (`POST /api/construtora/materiais/sincronizar`).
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
   - **Drawer Lateral (Slide-Over) e Modal de Cadastro/Edição** totalmente minimalistas, alinhados à identidade visual da Guimarães Construtora (`#E0531A`), permitindo o ciclo completo de ações: **Visualizar, Editar, Modificar, Excluir, Duplicar, Salvar e Copiar Memorial**.

---

## 2. Redesenho Minimalista do Drawer Lateral e Modal com Ciclo Completo de Ações

Conforme a solicitação do usuário para transformar a experiência ao clicar em "Editar" (e visualizar) na gaveta/modal em algo totalmente minimalista, combinando com as cores da Guimarães Construtora (`#E0531A`), foi realizada uma reformulação profunda tanto no **Drawer Lateral (Slide-Over)** quanto no **Modal de Cadastro/Edição**:

### 2.1. O Novo Drawer Lateral (Slide-Over)
- **Largura ampliada e design limpo**: Estrutura espaçosa (`wide`), fundo branco, bordas sutis (`border-slate-100` e `border-slate-200`), tipografia moderna e hierarquia visual clara.
- **Header Inteligente**: Badges de código em destaque laranja `#E0531A`, categoria, tipo do insumo (material/serviço), status de homologação e descrição do material em fonte bold.
- **Barra de Navegação em Abas Internas**:
  1. **Visão Geral**: Preço de referência SINAPI MT, unidade de medida, perda técnica estimada (%) e memorial de engenharia.
  2. **Custos & Marcas Homologadas**: Comparativo de preço desonerado vs não desonerado, fator regional MT (+8% vs SP) e chips de marcas homologadas aceitas em obra.
  3. **Fiscal SEFAZ-MT**: NCM Canônico (8 dígitos), CEST MT, CFOP Padrão de Entrada (1.102 / 1.405), ICMS Alíquota Interna MT (17%), Substituição Tributária (ICMS-ST MT), FETHAB MT e PIS/COFINS.
  4. **Reforma RTC RFB**: Enquadramento no CST 820 oficial, alíquotas CBS (0,90% teste / 8,80% plena) e IBS (0,10% teste / 17,70% plena), crédito integral Art. 295 LC 214/2025 e **Simulador interativo de Split Payment embutido no Drawer** (com quantidade ajustável).
  5. **Modificar / Editar**: Modo de edição rápida inline no próprio Drawer com inputs minimalistas para alterar preço, perda técnica, marcas, NCM, CEST, ICMS-ST e salvar diretamente no servidor.
  6. **Ficha Timbrada**: Espelho timbrado executivo da Guimarães Construtora & Engenharia com botão para copiar memorial descritivo completo em 1 clique.
- **Barra de Ações Fixa no Rodapé**:
  - **Excluir**: Remove o material da base com confirmação elegante e chamada `DELETE /api/construtora/materiais/:id`.
  - **Duplicar**: Cria uma cópia pré-preenchida do material para agilizar novos cadastros.
  - **Copiar Dados / Memorial**: Copia a ficha técnica completa para orçamentos e cotações.
  - **Editar Material / Salvar Modificações**: Alterna instantaneamente para o modo de edição inline e salva no servidor via `PUT /api/construtora/materiais/:id`.

### 2.2. O Novo Modal de Cadastro e Edição (`ModalCadastroMaterial.tsx`)
- **Assistente de Inteligência Artificial**: Campo de entrada rápida onde o engenheiro ou comprador digita a descrição ou cola a especificação técnica e a IA preenche automaticamente categoria, NCM, CEST, marcas homologadas, perdas técnicas e alíquotas da Reforma Tributária.
- **5 Abas Temáticas Especializadas**:
  1. *Engenharia & Especificação*: Código, tipo, descrição, categoria, unidade, fases da obra, perda estimada, lead time e memorial descritivo.
  2. *Custos & Suprimentos*: Preço base, preço última compra, curva ABC, política de marcas e gerenciador dinâmico de marcas homologadas (adiciona com Enter, remove com 1 clique).
  3. *Fiscal SEFAZ-MT*: NCM, CEST, CFOP, origem da mercadoria, tipo SPED, alíquota interna MT, switches de ICMS-ST e FETHAB MT.
  4. *Reforma Tributária RTC*: Seletor dos 16 CSTs oficiais da Portaria Cotec nº 342/2026, código `cClassTrib`, alíquotas de teste 2026 e transição plena 2033, apropriação de crédito e regras de Split Payment.
  5. *Ficha Timbrada*: Pré-visualização do memorial técnico timbrado pronto para impressão.
- **Totalmente Minimalista**: Removidos todos os elementos escuros ou pesados da versão anterior, adotando cartões em branco puro, cinza suave e toques precisos no laranja da Guimarães Construtora (`#E0531A`).

---

## 3. Repositórios da Receita Federal Incorporados

Foram analisados e incorporados os algoritmos e schemas dos repositórios oficiais da RFB:
- `calculadora-rtc-regime-regular`: Motor de cálculo de CBS (0,9% teste / 8,8% plena), IBS (0,1% teste / 17,7% plena com rateio de 75% MT e 25% Tangará da Serra), validação de grupos tributários de produtos e serviços.
- `calculadora-rtc-simples-nacional`: Cálculo de alíquota efetiva e crédito aproveitável para aquisições de optantes pelo Simples Nacional.
- `calculadora-rtc-gerador-danfse`: Algoritmo de geração e validação de documentos fiscais eletrônicos com chave de 50 dígitos e dígito verificador Módulo 11.

---

## 4. Endpoints de API Disponibilizados e Validados em PRD

| Método | Rota | Descrição |
|---|---|---|
| `GET` | `/api/construtora/materiais` | Consulta paginada, busca fonética/textual, filtros por categoria, tipo e origem |
| `GET` | `/api/construtora/materiais/:id` | Detalhes completos do insumo, NCM, CEST, marcas e tributação RTC |
| `POST` | `/api/construtora/materiais` | Cadastro de novo insumo com geração automática de regras fiscais |
| `PUT` | `/api/construtora/materiais/:id` | Atualização e modificação de insumos existentes no catálogo |
| `DELETE` | `/api/construtora/materiais/:id` | Remoção e inativação de insumos da base da construtora |
| `POST` | `/api/construtora/materiais/importar-lote` | Importação em lote via payload JSON ou CSV estruturado |
| `POST` | `/api/construtora/materiais/sincronizar` | Gatilho para recarga e atualização das bases externas |
| `GET` | `/api/construtora/materiais/status-integracao` | Monitoramento em tempo real do status das bases conectadas |
| `POST` | `/api/construtora/reforma-tributaria/calcular` | Simulação e apuração de CBS, IBS, Split Payment e créditos do Art. 295 |

---

## 5. Testes e Homologação Automatizada

1. **Testes Unitários e de Integração**: Suíte `apps/api/src/construtora-materiais-e-reforma.test.ts` executada com **10/10 testes passando (100% verde)**.
2. **Build de Produção do Frontend**: Vite 6 compilou com sucesso 2.612 módulos sem nenhum erro de tipagem.
3. **Conformidade de Estilo e Linter**: Biome executado com 100% de conformidade.
4. **Deploy Automatizado no Render**: Serviço `srv-dcgjq05bedkc73bknpk0` (`srguimaraes`) atualizado na branch `main`.
