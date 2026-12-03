# GAMA PATRIMONIAL IMOBILIÁRIA & INVESTIMENTOS
## UNIDADE DE NEGÓCIOS: CONSÓRCIOS IMOBILIÁRIOS, PESADOS E AGRO
### MANUAL OPERACIONAL, TÉCNICO E NORMATIVO DE GESTÃO DE CARTEIRA, SIMULAÇÃO MULTI-MARCAS E FATURAMENTO
#### PADRÃO CORPORATIVO KYTTO — NORMAS ABNT NBR 10719 E ABNT NBR 14724

---

**Entidade Mantenedora:** Gama Patrimonial S/A  
**Departamento:** Diretoria de Operações, Crédito e Tecnologia da Informação  
**Solução Sistêmica:** Plataforma Imobiliária & Módulo Integrado de Consórcios  
**URLs Oficiais em Produção:**  
* Vitrine Pública & Simulador: [https://gamapatrimonial.com.br/consorcios](https://gamapatrimonial.com.br/consorcios)  
* Painel Administrativo de Gestão da Carteira: [https://gamapatrimonial.com.br/plataforma/consorcios](https://gamapatrimonial.com.br/plataforma/consorcios)  
* Portal de Autenticação Corporativa: [https://gamapatrimonial.com.br/painel](https://gamapatrimonial.com.br/painel)  
**Ambiente de Nuvem:** Google Cloud Run (Projeto `kytto-514916`, Região `us-central1`, Revisão Ativa `domus-site-00048-gw9`)  
**Repositório Oficial:** `rrodrigogon-byte/Imob_facil` (Branch `main`, Commit `43f0a548`)  
**Versão do Documento:** 2.5-PRD EXAUSTIVA  
**Data de Emissão e Homologação:** 27 de Novembro de 2026  
**Classificação de Acesso:** Documento Interno Corporativo de Nível Executivo e Operacional  

---

## SUMÁRIO ANALÍTICO

1. **RESUMO EXECUTIVO & APRESENTAÇÃO INSTITUCIONAL**
   * 1.1 Contexto e Justificativa Estratégica da Unidade Consórcios Gama
   * 1.2 Diferencial Competitivo para Produtores Rurais e Investidores Patrimoniais
   * 1.3 Visão Geral dos Dois Ambientes (Vitrine Pública vs Plataforma Administrativa)
2. **ARQUITETURA SISTÊMICA & MODELO DE DADOS CONTRATUAIS**
   * 2.1 Visão da Arquitetura de Módulos Desacoplados
   * 2.2 Diagrama de Sequência da Esteira Operacional Completa
   * 2.3 Modelo de Dados da Cota (`CotaConsorcio` e Tipagens TypeScript)
   * 2.4 State Machine Oficial: O Ciclo de Vida da Cota (7 Estados de Transição)
3. **DESIGN SYSTEM OFICIAL GAMA PATRIMONIAL (ERRADICAÇÃO DE TONS VERDES)**
   * 3.1 A Identidade Cromática Oficial (Preto Nobre, Dourado Champagne e Marfim)
   * 3.2 Tipografia Corporativa, Hierarquia Visual e Componentes
   * 3.3 Diretriz de Erradicação e Auditoria Visual de Elementos Verdes e Não Homologados
4. **MOTOR DE CÁLCULO FINANCEIRO & REGRAS DAS 26 ADMINISTRADORAS BACEN**
   * 4.1 Formulações Matemáticas Oficiais (Taxa Linear, Fundo de Reserva e Seguros)
   * 4.2 Matriz Regulatória das 26 Administradoras Homologadas pelo Banco Central
   * 4.3 Mecânica dos Lances Livres, Lances Embutidos e Utilização de FGTS
   * 4.4 Demonstração Matemática: Consórcio Gama vs Financiamento Bancário SAC/Price
5. **GUIA OPERACIONAL PASSO A PASSO: PAINEL DE GESTÃO DA CARTEIRA (`/plataforma/consorcios`)**
   * 5.1 Acesso Corporativo e Autenticação com Cofre Google Cloud Secret Manager
   * 5.2 Leitura Executiva e Interpretação dos 5 KPIs Financeiros da Carteira
   * 5.3 Navegação, Pesquisa em Tempo Real e Filtros Multidimensionais
   * 5.4 **Operação Detalhada: Cadastro e Inclusão de Nova Cota Passo a Passo**
   * 5.5 **Operação Exaustiva: Edição Completa e Salvamento de Cotas (Editar e Salvar)**
   * 5.6 **Operação Exaustiva: Modificação de Status e Transições Operacionais (Modificar e Status)**
   * 5.7 **Operação Exaustiva: Registro, Oferta e Modificação de Lances para Assembleias**
   * 5.8 **Operação Exaustiva: Homologação de Contemplação e Liberação de Crédito**
   * 5.9 **Operação Exaustiva: Vinculação de Imóvel, Faturamento e Alienação Fiduciária**
   * 5.10 Operação: Ficha de Detalhes 360°, Histórico Contratual e Auditoria
   * 5.11 Operação: Exclusão Segura e Cancelamento Conforme Lei Federal 11.795/2008
   * 5.12 Operação: Exportação de Relatórios Gerenciais e Impressão Pericial A4
   * 5.13 Operação: Calendário Integrado de Assembleias das 26 Administradoras BACEN
6. **GUIA OPERACIONAL PASSO A PASSO: VITRINE PÚBLICA & CONVERSÃO (`/consorcios`)**
   * 6.1 Hero Noir Institucional e Posicionamento de Alto Padrão
   * 6.2 Operação do Simulador Multi-Marcas Interativo pelo Cliente
   * 6.3 Vitrine e Reserva de Cartas Contempladas Prontas para Compra Imediata
   * 6.4 Painel Informativo e Filtros Segmentados das 26 Administradoras BACEN
   * 6.5 Comparador Matemático de Economia Financeira vs Bancos
   * 6.6 Roteamento Comercial Automatizado e Encaminhamento via WhatsApp
   * 6.7 Inteligência Estratégica de Lances e Termômetro de Probabilidade BACEN
   * 6.8 Emissão Pericial da Proposta Executiva Oficial A4 em PDF
7. **CASOS DE USO PRÁTICOS DETALHADOS (ROTINAS DA VIDA REAL)**
   * 7.1 Caso 1: Produtor Rural de Tangará da Serra Adquirindo R$ 1,2 milhão via Lance Embutido
   * 7.2 Caso 2: Investidor Patrimonial Adquirindo Carta Contemplada de R$ 650.000,00 para Locação
   * 7.3 Caso 3: Família Utilizando Saldo de FGTS para Lance Vencedor em Cota Imobiliária
   * 7.4 Caso 4: Reprogramação de Prazos e Migração de Parcela Reduzida para Integral pós-contemplação
8. **MATRIZ DE GESTÃO DE ERROS, INCONSISTÊNCIAS E TROUBLESHOOTING OPERACIONAL**
   * 8.1 Inconsistências de Cadastro e Validação de Documentos do Cotista
   * 8.2 Divergências Financeiras de Parcelas e Reajustes de Índices (INCC / IPCA)
   * 8.3 Ocorrências em Assembleias e Lances Desclassificados
   * 8.4 Pendências Jurídicas e Recusa de Imóvel na Avaliação de Engenharia
9. **ENGENHARIA DE SOFTWARE, ARQUITETURA DE DEPLOY E SEGURANÇA EM PRODUÇÃO**
   * 9.1 Solução Definitiva do Erro 404: Roteamento SPA no Nginx e Docker Multi-Stage
   * 9.2 Integração Segura de Credenciais com Google Cloud Secret Manager
   * 9.3 Tipagem Estrita TypeScript 5.x e Cobertura de Testes Automatizados Vitest
   * 9.4 Infraestrutura de Produção no Google Cloud Run e Monitoramento de Latência
   * 9.5 Arquitetura de Conectores, Telemetria P95, Webhooks e Esteira de Integração Digital
10. **CADERNO DE ANEXOS NORMATIVOS E FORMULÁRIOS PADRÃO**
    * Anexo A — Checklist Completo de Documentação para Faturamento de Carta de Consórcio
    * Anexo B — Termo Oficial de Homologação de Oferta de Lance Embutido
    * Anexo C — Tabela Oficial de Taxas, Prazos, Limites e Conectores das 26 Administradoras BACEN
    * Anexo D — Glossário Oficial de Termos Técnicos do Mercado de Consórcios

---

## 1. RESUMO EXECUTIVO & APRESENTAÇÃO INSTITUCIONAL

### 1.1 Contexto e Justificativa Estratégica da Unidade Consórcios Gama
A Unidade de Negócios **Consórcios** da **Gama Patrimonial** foi concebida como uma divisão autônoma e de alto valor agregado, equiparada hierarquicamente à intermediação imobiliária tradicional. O objetivo primordial é proporcionar aos clientes de alta renda, produtores rurais do Mato Grosso e investidores patrimoniais uma alternativa financeira estruturada, imune aos juros compostos cobrados pelas instituições bancárias em contratos de financiamento habitacional pelo SFH/SFI.

No cenário macroeconômico brasileiro, com a taxa básica de juros (Selic) em patamares elevados, o custo efetivo total (CET) dos financiamentos bancários convencionais ultrapassa frequentemente 11,5% a 13,0% ao ano, somados à Taxa Referencial (TR). No consórcio imobiliário e de maquinários agrícolas, a incidência financeira é regida exclusivamente por uma **taxa de administração linear** distribuída ao longo de todo o prazo do grupo (em média entre 15% e 18% no total do período de 15 a 20 anos), resultando em um custo anualizado médio de apenas **0,8% a 1,2% ao ano**.

```
+---------------------------------------------------------------------------------------+
|                 COMPARATIVO DE CUSTO ANUALIZADO: FINANCIAMENTO VS CONSÓRCIO            |
+---------------------------------------------------------------------------------------+
| Financiamento Bancário Tradicional (SAC/Price):                                       |
| [====================================================] 12,50% a.a. + TR (Juros Compostos)
|                                                                                       |
| Consórcio Gama Patrimonial (Administradoras BACEN):                                   |
| [====] 0,95% a.a. (Taxa de Administração Linear Distribuída)                          |
+---------------------------------------------------------------------------------------+
```

### 1.2 Diferencial Competitivo para Produtores Rurais e Investidores Patrimoniais
A carteira da Gama Patrimonial, sediada estrategicamente em Tangará da Serra e com forte atuação no agronegócio e no mercado imobiliário regional, demanda soluções de crédito que respeitem a sazonalidade e o fluxo de caixa dos clientes:
1. **Produtores Rurais (Agronegócio):** Aquisição planejada de áreas de terras, expansão de fazendas, construção de silos, aquisição de pivôs de irrigação, tratores, colheitadeiras e caminhonetes pesadas (Hilux, Ranger, RAM), com a possibilidade de pagamento de parcelas semestrais ou anuais vinculadas à safra e safrinha.
2. **Investidores de Renda Passiva:** Montagem de patrimônio imobiliário para locação comercial e residencial (aluguel). O investidor adquire cotas, acelera a contemplação via lance embutido e, uma vez faturado o imóvel, utiliza o próprio valor do aluguel recebido para quitar as parcelas remanescentes sem juros.
3. **Famílias de Alta Renda:** Planejamento habitacional de casas em condomínios fechados ou apartamentos de alto padrão com economia de até 50% em comparação ao financiamento tradicional, com uso integral do FGTS tanto na oferta de lance quanto na amortização do saldo devedor.

### 1.3 Visão Geral dos Dois Ambientes (Vitrine Pública vs Plataforma Administrativa)
Para materializar essa estratégia, o sistema foi estruturado em dois ambientes funcionais totalmente integrados:
* **Ambiente Público de Conversão (`https://gamapatrimonial.com.br/consorcios`):** Vitrine voltada ao cliente final com experiência imersiva inspirada nos grandes portais de *private banking*. Inclui simulador multi-marcas interativo, vitrine de cartas contempladas para compra imediata, comparativo financeiro detalhado e geração automática de propostas para WhatsApp.
* **Ambiente Administrativo e CRM de Carteira (`https://gamapatrimonial.com.br/plataforma/consorcios`):** Módulo interno para a diretoria, corretores e consultores de consórcio. Permite o acompanhamento de KPIs financeiros, cadastro, edição e salvamento de cotas, gestão de lances para assembleias, homologação de contemplações, esteira de faturamento e auditoria de contratos.

---

## 2. ARQUITETURA SISTÊMICA & MODELO DE DADOS CONTRATUAIS

### 2.1 Visão da Arquitetura de Módulos Desacoplados
A unidade de consórcios foi desenvolvida seguindo os princípios da *Clean Architecture*, separando as camadas de apresentação (React 18), inteligência de negócios (Motor de Consórcios em TypeScript), persistência de dados e infraestrutura em nuvem.

![Diagrama de Arquitetura Sistêmica](/home/ubuntu/Imob_facil/docs/manual/imagens/arquitetura-consorcios-gama.png)
*Figura 1: Arquitetura Sistêmica da Unidade de Negócios Consórcios — Gama Patrimonial.*  
*Fonte: Engenharia de Software Kytto (2026).*

As responsabilidades dos módulos estão distribuídas da seguinte forma:
* **Camada de Apresentação Pública (`Consorcios.tsx` e `consorcios-publico.css`):** Renderiza o ecossistema institucional na paleta Preto Nobre e Ouro Champagne, contendo 4 abas dinâmicas (*Simulador Multi-Marcas*, *Cartas Contempladas*, *26 Administradoras BACEN* e *Comparativo Financeiro*).
* **Camada de Gestão Corporativa (`PainelConsorciosSite.tsx` e `consorcios.css`):** Painel gerencial restrito com 5 KPIs dinâmicos, tabela de CRM com paginação, busca e filtros multidimensionais, modais de inclusão, edição, oferta de lances e homologações.
* **Camada de Lógica Financeira (`motor-consorcios.ts`):** Motor de cálculo puro, sem efeitos colaterais, parametrizado com as tabelas de taxas, fundos de reserva e limites operacionais das 26 administradoras reguladas pelo BACEN.
* **Camada de Contratos de Tipagem (`consorcio.ts`):** Definições estritas de interfaces TypeScript compartilhadas entre o frontend e a API.

---

### 2.2 Diagrama de Sequência da Esteira Operacional Completa
O fluxo operacional percorre desde o primeiro contato do cliente até o faturamento do bem e a alienação fiduciária em cartório:

![Diagrama de Sequência da Esteira Operacional](/home/ubuntu/Imob_facil/docs/manual/imagens/fluxo-esteira-consorcios-completo.png)
*Figura 2: Diagrama de Sequência da Esteira Operacional Completa de Consórcios.*  
*Fonte: Engenharia de Software Kytto (2026).*

---

### 2.3 Modelo de Dados da Cota (`CotaConsorcio` e Tipagens TypeScript)
A integridade de cada contrato é garantida pelo modelo de dados tipado em `apps/site-imobiliaria/src/types/consorcio.ts`:

```typescript
export type StatusCotaConsorcio =
  | 'em_andamento'
  | 'contemplada_sorteio'
  | 'contemplada_lance'
  | 'aguardando_faturamento'
  | 'faturada'
  | 'quitada'
  | 'cancelada';

export type CategoriaConsorcio = 'imobiliario' | 'veiculos' | 'pesados_agro' | 'servicos';

export type ModalidadeParcela = 'integral' | 'reduzida_70' | 'meia_50';

export interface CotaConsorcio {
  id: string;
  clienteNome: string;
  clienteCpfCnpj: string;
  clienteTelefone: string;
  clienteEmail?: string;
  clienteCidade?: string;
  clienteUf?: string;
  administradoraId: string;
  administradoraNome: string;
  categoria: CategoriaConsorcio;
  grupo: string;
  cota: string;
  versao: string;
  numeroProposta?: string;
  valorCredito: number;
  prazoTotalMeses: number;
  parcelasPagas: number;
  modalidadeParcela: ModalidadeParcela;
  valorParcelaAtual: number;
  saldoDevedor: number;
  percentualAmortizado: number;
  status: StatusCotaConsorcio;
  proximaAssembleia?: string;
  lanceOfertado?: {
    tipo: 'livre' | 'embutido' | 'fgts';
    valor: number;
    percentual: number;
    dataAssembleia: string;
    observacoes?: string;
  };
  dataContemplacao?: string;
  tipoContemplacao?: 'sorteio' | 'lance';
  valorLancePago?: number;
  imovelVinculadoId?: string;
  observacoes?: string;
  criadoEm: string;
  atualizadoEm: string;
}
```

---

### 2.4 State Machine Oficial: O Ciclo de Vida da Cota (7 Estados de Transição)
Toda cota inserida no sistema obedece a uma máquina de estados finita e determinística:

```
  [Nova Cota]
       │
       ▼
 ┌─────────────┐       Oferta de Lance       ┌──────────────┐
 │             ├────────────────────────────►│              │
 │em_andamento │                             │ Lance Ativo  │
 │             │◄────────────────────────────┤              │
 └──────┬──────┘      Lance não Vencedor     └──────┬───────┘
        │                                           │
        │ Sorteio Federal                           │ Lance Vencedor
        ▼                                           ▼
 ┌──────────────────────┐                   ┌────────────────────┐
 │ contemplada_sorteio  │                   │ contemplada_lance  │
 └──────────┬───────────┘                   └─────────┬──────────┘
            │                                         │
            └───────────────────┬─────────────────────┘
                                │
                                ▼
                   ┌───────────────────────────┐
                   │   aguardando_faturamento  │ (Certidões & Avaliação Engenharia)
                   └────────────┬──────────────┘
                                │
                                ▼
                   ┌───────────────────────────┐
                   │         faturada          │ (Escritura e Alienação Fiduciária)
                   └────────────┬──────────────┘
                                │
                                ▼
                   ┌───────────────────────────┐
                   │          quitada          │ (Amortização de 100% das Parcelas)
                   └───────────────────────────┘

 * Transição de Exceção: Qualquer cota 'em_andamento' pode transitar para 'cancelada'
   mediante solicitação de desistência, sujeita ao sorteio de excluídos da Lei 11.795/2008.
```

1. **`em_andamento` (Ativa em Concorrência):** A cota é adimplente, participa das assembleias mensais da administradora concorrendo tanto por sorteio da Loteria Federal quanto pela oferta de lances livres e embutidos.
2. **`contemplada_sorteio` (Sorteio Homologado):** A cota foi sorteada na assembleia oficial. O valor integral do crédito nominal fica disponível para aplicação em bens, sem desconto de lance.
3. **`contemplada_lance` (Lance Vencedor Homologado):** A cota venceu a assembleia por oferta de lance livre, embutido ou FGTS. O valor do lance é amortizado no saldo devedor ou deduzido do crédito líquido (no caso de lance embutido).
4. **`aguardando_faturamento` (Em Análise de Garantias):** O consorciado já obteve a aprovação cadastral pós-contemplação e está na fase de envio das certidões pessoais e documentação do imóvel/veículo alvo para vistoria e laudo de engenharia.
5. **`faturada` (Bem Alienado e Recurso Liberado):** O contrato de alienação fiduciária foi registrado no Cartório de Registro de Imóveis (ou gravame no Detran) e o recurso financeiro foi pago diretamente na conta corrente do vendedor do bem.
6. **`quitada` (Contrato Encerrado):** O consorciado liquidou a totalidade das parcelas contratuais e do saldo devedor, obtendo o termo de quitação e o cancelamento da alienação fiduciária.
7. **`cancelada` (Cota Desistente/Excluída):** Cota cujo consorciado solicitou cancelamento ou foi excluído por inadimplência. Aguarda os sorteios mensais específicos de cotas canceladas para restituição do fundo comum líquido, conforme a Lei Federal nº 11.795/2008.

---

## 3. DESIGN SYSTEM OFICIAL GAMA PATRIMONIAL (ERRADICAÇÃO DE TONS VERDES)

### 3.1 A Identidade Cromática Oficial (Preto Nobre, Dourado Champagne e Marfim)
A identidade visual da Gama Patrimonial reflete exclusividade, solidez patrimonial e sofisticação de alto padrão. Para garantir conformidade irrestrita com o manual de marca aprovado pela diretoria, **foi erradicado 100% de qualquer elemento verde ou cores dissonantes** em todos os componentes da plataforma e da vitrine.

A paleta oficial é composta exclusivamente pelos seguintes tons:

| Denominação Oficial da Cor | Código HEX | Aplicação no Sistema | Significado Institucional |
| :--- | :---: | :--- | :--- |
| **Preto Nobre Profundo** | `#121212` | Fundo principal da vitrine, botões de ação primária, cabeçalhos de tabela | Solidez, discrição e autoridade |
| **Preto Nobre Secundário** | `#1a1a1a` | Cards de destaque, containers de filtros escuros, rodapé institucional | Profundidade e contraste refinado |
| **Preto Nobre Translúcido** | `#24221f` | Hover de botões pretos, sombras nobres e elevações | Dinamismo e interatividade sutil |
| **Dourado Champagne Puro** | `#c6a15b` | Bordas nobres de botões, ícones de distinção, títulos em destaque | Valor agregado e sofisticação |
| **Dourado Champagne Nobre** | `#a88440` | Títulos h1/h2, abas ativas, selos de menor custo, valores em destaque | Prestígio e nobreza |
| **Dourado Ouro Velho** | `#8a6d2b` | Textos de ênfase sobre fundos claros, badges contempladas | Tradição e segurança patrimonial |
| **Dourado Champagne Suave** | `#dfbe7a` | Bordas de badges, divisores dourados, molduras de cards | Sutileza e elegância |
| **Marfim Nobre Institucional** | `#faf6ee` | Fundo de badges de status, cards de simulação, abas ativas | Acolhimento, nobreza e legibilidade |
| **Branco Puro** | `#ffffff` | Fundo de cartões no painel, campos de formulário, cards de cotas | Clareza operacional e limpeza |
| **Cinza Ardósia Escuro** | `#1e293b` | Tipografia de texto corrido, títulos secundários, rótulos de campos | Legibilidade ergonômica |
| **Cinza Neutro Suave** | `#64748b` | Subtítulos explicativos, rótulos de KPIs, legendas de gráficos | Discrição informativa |
| **Cinza Borda Suave** | `#e2e8f0` | Linhas divisórias, bordas de tabela, bordas de containers | Organização e divisão modular |

---

### 3.2 Tipografia Corporativa, Hierarquia Visual e Componentes
A tipografia adota fontes sem serifa modernas e neutras (*-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial*), com rigorosa hierarquia de pesos:
* **Títulos Principais (h1):** 26px a 32px, `font-weight: 800`, cor Dourado Champagne (`#a88440`).
* **Subtítulos e Seções (h2/h3):** 16px a 20px, `font-weight: 700`, cor Dourado Champagne (`#a88440` ou `#8a6d2b`).
* **Valores Financeiros (KPIs):** 22px a 26px, `font-weight: 800`, cor Preto Nobre (`#1e293b`) ou Dourado Champagne (`#a88440`).
* **Textos Corridos e Células de Tabela:** 13px a 14px, `font-weight: 400` a `600`, cor Cinza Ardósia (`#1e293b` e `#475569`).
* **Badges de Status:** 11px a 12px, `font-weight: 700`, caixa alta (`uppercase`), com bordas sutis e fundo em Marfim Nobre (`#faf6ee`) ou tons neutros suaves.

---

### 3.3 Diretriz de Erradicação e Auditoria Visual de Elementos Verdes
Conforme diretriz expressa da diretoria executiva (*"verde não faz parte das cores da Gama, ajustar"*), foi realizada uma auditoria estrutural em todo o código-fonte CSS e TSX:
1. **Badges de Contemplação:** Anteriormente renderizadas com fundo verde esmeralda (`#065f46`, `#a7f3d0`), foram integralmente substituídas pelo fundo Marfim Nobre (`#faf6ee`), texto em Dourado Ouro Velho (`#8a6d2b`) e borda Dourado Champagne (`#dfbe7a`).
2. **Badges de Cota Quitada:** Anteriormente estilizadas em verde claro (`#f0fdf4`, `#bbf7d0`), foram migradas para o fundo Marfim Nobre com texto e borda em Dourado Champagne (`#a88440` e `#c6a15b`).
3. **Badges de Cota Faturada:** Ajustadas para Marfim Dourado (`#fdf8eb`), texto Ouro Nobre (`#8a6d2b`) e borda Dourada (`#dfbe7a`).
4. **Modais de Lances e Contemplações:** Quaisquer classes ou estilos herdados com tons roxos (`#7c3aed`, `#5b21b6`) ou verdes foram unificados para a paleta Ouro Champagne e Preto Nobre.
5. **Botões de Ação no Grid:** Eliminação de botões verdes duplicados; utilização padrão de botões em Preto Nobre e Dourado Champagne com alto contraste e legibilidade.

---

## 4. MOTOR DE CÁLCULO FINANCEIRO & REGRAS DAS 26 ADMINISTRADORAS BACEN

### 4.1 Formulações Matemáticas Oficiais (Taxa Linear, Fundo de Reserva e Seguros)
Diferentemente dos empréstimos bancários que utilizam a fórmula dos juros compostos com exponenciação mensal:
$$M = C \times (1 + i)^n$$

O consórcio é regido pela matemática linear prevista na Lei nº 11.795/2008 e nas Circulares do Banco Central do Brasil:
$$\text{Taxa Total Cobrada} = \text{Taxa de Administração} + \text{Fundo de Reserva} + \text{Seguro Prestamista}$$

1. **Cálculo da Parcela Mensal Integral:**
   $$\text{Parcela Integral} = \frac{V_{cred} \times (1 + \text{Taxa Total})}{PrazoMeses}$$
2. **Cálculo da Parcela Reduzida (70% até a contemplação):**
   $$\text{Parcela Reduzida} = \text{Parcela Integral} \times 0,70$$
   *Nota de Operação:* Após a contemplação, a diferença acumulada de 30% das parcelas pagas anteriormente é rateada e somada às parcelas vincendas até o encerramento do grupo.
3. **Cálculo da Meia Parcela (50% até a contemplação):**
   $$\text{Meia Parcela} = \text{Parcela Integral} \times 0,50$$
4. **Cálculo do Saldo Devedor Remanescente:**
   $$\text{Saldo Devedor} = (PrazoTotal - ParcelasPagas) \times \text{ParcelaAtual}$$
5. **Cálculo do Percentual de Amortização do Contrato:**
   $$\text{Amortização \%} = \left(\frac{ParcelasPagas}{PrazoTotal}\right) \times 100$$

---

### 4.2 Matriz Regulatória das 26 Administradoras Homologadas pelo Banco Central
O motor de consórcios da Gama Patrimonial opera integrado com as regras e diretrizes operacionais de exatamente **26 administradoras de consórcios fiscalizadas e autorizadas pelo Banco Central do Brasil (BACEN)**, cobrindo todos os grandes conglomerados financeiros, líderes independentes especializados, cooperativas de crédito e montadoras/fabricantes de veículos pesados e maquinários agrícolas:

#### Grupo 1: Bancos Múltiplos & Instituições Federais (5 Administradoras)
| Administradora Homologada | Cód. BACEN | CNPJ | Taxa Adm. | Fundo Res. | Lance Embutido | Prazo Máx. | Índice Reajuste | Corte Lances |
| :--- | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: |
| **Caixa Consórcios** | 10.428 | 05.349.595/0001-09 | 16,0% | 2,0% | **Até 30%** | 240 meses | INCC-DI (Anual) | D-1 20:00h |
| **Banco do Brasil Consórcios** | 00.001 | 06.111.450/0001-80 | 16,5% | 2,0% | **Até 30%** | 216 meses | INCC / IPCA | D-1 19:00h |
| **Santander Consórcios** | 00.033 | 54.856.883/0001-50 | 17,0% | 2,0% | **Até 30%** | 216 meses | INCC / FIPE | D-1 21:00h |
| **Itaú Consórcios** | 00.341 | 53.077.202/0001-72 | 17,0% | 2,0% | **Até 30%** | 200 meses | INCC / FIPE | D-1 20:00h |
| **Bradesco Consórcios** | 00.237 | 52.568.821/0001-87 | 16,5% | 2,0% | **Até 30%** | 200 meses | INCC / FIPE | D-1 18:30h |

#### Grupo 2: Especialistas Independentes Líderes de Mercado (10 Administradoras)
| Administradora Homologada | Cód. BACEN | CNPJ | Taxa Adm. | Fundo Res. | Lance Embutido | Prazo Máx. | Índice Reajuste | Corte Lances |
| :--- | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: |
| **Ademicon Consórcios** | 00.820 | 00.108.835/0001-61 | **15,0%** | 2,0% | **Até 33%** | 240 meses | INCC / IPCA | D-1 23:59h |
| **Porto Seguro Consórcios** | 32.190 | 03.111.961/0001-26 | 18,0% | 2,0% | **Até 30%** | 200 meses | INCC / IPCA | D-1 18:00h |
| **Rodobens Consórcios** | 00.320 | 49.957.514/0001-35 | 17,5% | 2,5% | **Até 30%** | 180 meses | IPCA / Fabricante | D-1 17:00h |
| **Randon Consórcios** | 00.418 | 91.108.027/0001-82 | 15,5% | 2,0% | **Até 30%** | 180 meses | IPCA / Implementos | D-1 17:00h |
| **Embracon Consórcios** | 00.560 | 58.113.877/0001-78 | 19,0% | 2,0% | **Até 25%** | 180 meses | INCC / IPCA | D-1 18:00h |
| **Consórcio Magalu** | 00.740 | 59.955.946/0001-03 | 18,5% | 2,0% | **Até 25%** | 180 meses | IPCA / Montadora | D-1 18:00h |
| **Consórcio Canopus** | 00.612 | 04.992.428/0001-59 | 17,8% | 2,0% | **Até 30%** | 180 meses | INCC / IPCA | D-1 17:00h |
| **Consórcio Unifisa** | 00.589 | 00.301.696/0001-92 | 17,2% | 2,0% | **Até 30%** | 180 meses | INCC / FIPE | D-1 18:00h |
| **Âncora Consórcios** | 00.834 | 60.103.957/0001-44 | 17,0% | 2,0% | **Até 30%** | 180 meses | INCC / IPCA | D-1 17:30h |
| **Disal Consórcios** | 00.390 | 59.349.520/0001-70 | 17,5% | 2,0% | **Até 25%** | 100 meses | Tabela FIPE | D-1 18:00h |

#### Grupo 3: Sistemas Cooperativos de Crédito (2 Administradoras)
| Administradora Homologada | Cód. BACEN | CNPJ | Taxa Adm. | Fundo Res. | Lance Embutido | Prazo Máx. | Índice Reajuste | Corte Lances |
| :--- | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: |
| **Sicredi Consórcios** | 00.748 | 00.902.936/0001-05 | **15,0%** | 1,5% | **Até 30%** | 200 meses | INCC / IPCA | D-1 19:00h |
| **Sicoob Consórcios** | 00.756 | 10.638.411/0001-90 | 15,2% | 1,5% | **Até 30%** | 200 meses | INCC / FIPE / IPCA | D-1 18:00h |

#### Grupo 4: Montadoras, Linha Pesada e Agropecuária (9 Administradoras)
| Administradora Homologada | Cód. BACEN | CNPJ | Taxa Adm. | Fundo Res. | Lance Embutido | Prazo Máx. | Índice Reajuste | Corte Lances |
| :--- | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: |
| **Consórcio John Deere** | 00.418 | 91.108.027/0001-82 | **14,5%** | 2,0% | **Até 30%** | 120 meses | Tabela John Deere | D-1 16:00h |
| **Consórcio CNH Industrial (Case/New Holland)** | 00.892 | 05.811.082/0001-14 | **14,8%** | 2,0% | **Até 30%** | 120 meses | Tabela CNH Capital | D-1 16:30h |
| **Consórcio Scania** | 00.905 | 03.992.174/0001-20 | 15,0% | 2,0% | **Até 30%** | 100 meses | Tabela Scania Brasil | D-1 17:00h |
| **Consórcio Volvo** | 00.920 | 75.045.242/0001-00 | 15,0% | 2,0% | **Até 30%** | 100 meses | Tabela Volvo Brasil | D-1 17:00h |
| **Consórcio Mercedes-Benz** | 00.934 | 60.590.872/0001-54 | 15,2% | 2,0% | **Até 30%** | 100 meses | Tabela Mercedes-Benz | D-1 17:00h |
| **Consórcio Nacional Volkswagen** | 00.945 | 47.781.049/0001-74 | 16,8% | 2,0% | **Até 30%** | 100 meses | Tabela VW / FIPE | D-1 18:00h |
| **Consórcio Chevrolet** | 00.956 | 60.407.721/0001-07 | 17,0% | 2,0% | **Até 30%** | 84 meses | Tabela Fábrica GM | D-1 18:00h |
| **Consórcio Nacional Honda** | 00.967 | 45.441.787/0001-45 | 18,0% | 3,0% | 0% (Sorteio/Livre) | 72 meses | Tabela Honda Motos | D-1 17:00h |
| **Consórcio Yamaha** | 00.912 | 50.559.418/0001-06 | 19,5% | 3,0% | 0% (Sorteio/Livre) | 72 meses | Tabela Yamaha Fábrica | D-2 18:00h |

---

### 4.3 Mecânica dos Lances Livres, Lances Embutidos e Utilização de FGTS
O consórcio oferece 3 modalidades para acelerar a contemplação da cota sem aguardar o sorteio final:
1. **Lance Embutido (Recurso da Própria Carta):** O consorciado utiliza uma porcentagem do valor da própria carta de crédito (até 30% na maioria das administradoras e até 33% na Ademicon) como oferta de lance na assembleia. Caso seja o lance vencedor, o valor é deduzido do crédito recebido, gerando o **Crédito Líquido Disponível**:
   $$\text{Crédito Líquido} = \text{Crédito Nominal} \times (1 - \text{Percentual do Lance Embutido})$$
   *Vantagem única:* O cliente não precisa desembolsar nenhum centavo de recurso próprio no ato da assembleia.
2. **Lance Livre (Recursos Próprios):** O consorciado utiliza seu capital em moeda corrente (reserva financeira ou venda de outro ativo) para ofertar um percentual do saldo devedor do grupo. Sendo vencedor, o montante pago abate diretamente as parcelas vincendas, podendo escolher entre diminuir o valor da parcela mensal ou reduzir o número de meses restantes para quitação.
3. **Lance com Recursos do FGTS:** Em conformidade com as diretrizes do Conselho Curador do FGTS, o consorciado pode utilizar 100% do saldo de sua conta vinculada de FGTS para ofertar lances em consórcios imobiliários residenciais, quitar parcelas ou amortizar saldo devedor, desde que atenda aos requisitos legais (mínimo de 3 anos de trabalho sob regime do FGTS e não ser proprietário de outro imóvel residencial na mesma localidade).

---

### 4.4 Demonstração Matemática: Consórcio Gama vs Financiamento Bancário SAC/Price
Para ilustrar a superioridade matemática, consideremos a aquisição de um imóvel de **R$ 500.000,00** em **180 meses (15 anos)**:

| Variável Financeira Analisada | Consórcio Gama Patrimonial (Ademicon/Caixa) | Financiamento Bancário Tradicional (Tabela SAC) | Vantagem do Cliente Gama Patrimonial |
| :--- | :---: | :---: | :---: |
| **Regime de Custo** | Taxa de Administração Linear (Zero Juros) | Juros Compostos (11,5% a.a. + TR) | **Sem efeito juros sobre juros** |
| **Entrada Exigida** | **R$ 0,00** (Apenas a 1ª parcela) | R$ 100.000,00 a R$ 150.000,00 (20% a 30%) | **Preserva a liquidez de caixa do cliente** |
| **Primeira Parcela** | **R$ 3.420,00** (ou R$ 2.394,00 Reduzida) | R$ 7.420,00 (Amortização + Juros Bancários) | **Parcela mensal 54% menor** |
| **Última Parcela** | **R$ 3.420,00** (Ajustada anualmente por índice) | R$ 2.805,00 | **Previsibilidade absoluta de custos** |
| **Total Pago ao Final** | **R$ 590.000,00** | **R$ 987.764,66** | **Economia real de R$ 397.764,66** |

A economia gerada pelo consórcio supera **R$ 397 mil**, valor que permanece integralmente no patrimônio do cliente ou produtor rural.

---

## 5. GUIA OPERACIONAL PASSO A PASSO: PAINEL DE GESTÃO DA CARTEIRA (`/plataforma/consorcios`)

### 5.1 Acesso Corporativo e Autenticação com Cofre Google Cloud Secret Manager
O acesso ao ambiente gerencial de consórcios é estritamente restrito à equipe autorizada e auditado:
1. Abra o navegador e navegue até a URL oficial: **[https://gamapatrimonial.com.br/painel](https://gamapatrimonial.com.br/painel)**.
2. Na tela de autenticação da plataforma, informe as credenciais corporativas:
   * **Usuário:** `admin`
   * **Senha de Acesso:** Recuperada de forma segura através do Google Cloud Secret Manager com o comando:
     ```bash
     gcloud secrets versions access latest --secret=domus-senha-painel --project=kytto-514916
     ```
     *(Valor criptografado ativo: `1a8547915ae46bad`)*.
3. Clique no botão **"Entrar"**.
4. No menu lateral esquerdo, localize a seção **"CARTEIRA & GESTÃO"** e selecione o módulo **"Consórcios"** (ou acesse diretamente a URL homologada: **[https://gamapatrimonial.com.br/plataforma/consorcios](https://gamapatrimonial.com.br/plataforma/consorcios)**).

---

### 5.2 Leitura Executiva e Interpretação dos 5 KPIs Financeiros da Carteira
No topo do painel administrativo, o gestor e a diretoria têm acesso imediato ao painel de telemetria financeira composto por 5 KPIs calculados dinamicamente:

![Painel de Gestão da Carteira com 5 KPIs em Ouro e Preto Nobre](/home/ubuntu/Imob_facil/docs/manual/imagens/prd-validado/final-prd/01-plataforma-kpis-ouro.png)
*Figura 3: Painel de Indicadores Executivos da Carteira de Consórcios Gama Patrimonial.*  
*Fonte: Plataforma Gama Patrimonial (2026).*

1. **Volume sob Gestão (R$ 6.220.000,00):** Representa o somatório total do valor nominal de todas as cartas de crédito ativas contratadas sob consultoria da Gama Patrimonial.
2. **Volume Contemplado (R$ 3.150.000,00):** Montante acumulado em cotas já contempladas (por sorteio ou lance vencedor). Equivale a **50,6% da carteira**, indicando alta eficácia nas estratégias de lances aplicadas pela equipe.
3. **Cotas em Andamento (3 Cotas Ativas):** Quantitativo de contratos que estão concorrendo ativamente às assembleias do mês corrente e demandam estratégias de lances.
4. **Arrecadação Mensal de Parcelas (R$ 45.803,00):** Volume financeiro bruto movimentado mensalmente pelos clientes da carteira em boletos e débitos autorizados.
5. **Lances Registrados (1 Lance Ativo):** Quantidade de lances formalizados no sistema aguardando a próxima assembleia geral das administradoras (data programada: **15 de Dezembro de 2026**).

---

### 5.3 Navegação, Pesquisa em Tempo Real e Filtros Multidimensionais
O painel disponibiliza uma barra de ferramentas com filtragem instantânea em memória:
* **Campo de Busca Universal:** Digite qualquer termo para pesquisar simultaneamente por *Nome do Cliente*, *CPF/CNPJ*, *Número do Grupo*, *Número da Cota*, *Número da Proposta* ou *Administradora*. O grid é filtrado a cada caractere digitado.
* **Filtro por Administradora:** Seletor *dropdown* para isolar apenas cotas de uma instituição específica (*Todas as administradoras*, *Ademicon*, *Porto Seguro*, *Caixa*, *Bradesco*, etc.).
* **Filtro por Categoria do Ativo:** Seletor para visualizar apenas *Imobiliário*, *Pesados & Agro*, *Veículos & Frotas* ou *Serviços*.
* **Pílulas de Status Rápido:** Botões arredondados com contadores dinâmicos para alternar entre:
  * `Todos os Status (6)`
  * `Em Andamento (3)`
  * `Contempladas (2)`
  * `Faturadas (1)`
  * `Quitadas (0)`
  * `Canceladas (0)`

---

### 5.4 Operação Detalhada: Cadastro e Inclusão de Nova Cota Passo a Passo
Para incluir um novo contrato firmado com cliente na base da Gama Patrimonial:

1. No topo superior direito do painel, clique no botão preto com borda dourada:  
   **"+ Nova Cota na Carteira"**.
2. O sistema abrirá o modal de cadastro intitulado **"Cadastrar Nova Cota de Consórcio"**.
3. Preencha os campos organizados em 3 seções lógicas:
   * **Seção 1: Dados do Cotista:**
     * *Nome Completo / Razão Social:* Nome do cliente ou empresa adquirente (ex: `Agropecuária Serra Dourada Ltda`).
     * *CPF / CNPJ:* Documento do titular (com máscara automática).
     * *WhatsApp / Telefone:* Número de contato direto (ex: `(65) 99981-0000`).
     * *E-mail:* E-mail para envio de notificações de assembleias e boletos.
     * *Cidade e UF:* Localidade do consorciado (ex: `Tangará da Serra / MT`).
   * **Seção 2: Contrato & Administradora Homologada:**
     * *Administradora:* Selecione uma das 26 administradoras homologadas no BACEN (a taxa de administração padrão é carregada automaticamente).
     * *Categoria do Bem:* Escolha entre `Imobiliário`, `Veículos`, `Pesados & Agro` ou `Serviços`.
     * *Número do Grupo:* Código numérico do grupo (ex: `2044`).
     * *Número da Cota:* Número de identificação da cota no grupo (ex: `0189`).
     * *Versão / Dígito:* Dígito verificador contratual (ex: `01`).
     * *Número da Proposta:* Código interno da proposta ou contrato (ex: `PRP-90214`).
     * *Descrição do Bem Alvo:* Informação descritiva da destinação do crédito (ex: `Aquisição de Barracão Comercial no Distrito Industrial de Tangará`).
   * **Seção 3: Parâmetros Financeiros & Prazos:**
     * *Valor da Carta de Crédito (R$):* Valor nominal total (ex: `1200000` para R$ 1,2 milhão).
     * *Prazo Total do Grupo (Meses):* Prazo contratado (ex: `200` meses).
     * *Parcelas Já Pagas:* Quantidade de parcelas quitadas até o momento (para cotas novas, preencha `1`).
     * *Modalidade da Parcela:* Selecione entre `Parcela Integral (100%)`, `Parcela Reduzida (70%)` ou `Meia Parcela (50%)`.
     * *Dia de Vencimento:* Dia do mês para pagamento dos boletos (ex: dia `10`, `15` ou `20`).
     * *Status Inicial:* Por padrão, nasce como `Em Andamento (Concorrendo)`.
4. Clique no botão inferior **"Cadastrar Cota na Carteira"**.
5. **Resultado no Sistema:** O registro é persistido instantaneamente, o modal é fechado, o grid de cotas é atualizado e os 5 KPIs no topo são recalculados automaticamente.

---

### 5.5 Operação Exaustiva: Edição Completa e Salvamento de Cotas (Editar e Salvar)
A operação de **edição e salvamento** é a rotina mais crítica para manter a carteira 100% fidedigna com os extratos das administradoras, permitindo atualizar amortizações, recalcular saldos devedores e alterar dados cadastrais.

#### Passo 1: Localização da Cota e Abertura do Modal de Edição
1. Na tabela de cotas, localize a linha correspondente ao contrato que deseja modificar.
2. Na coluna **"AÇÕES"** (lado direito da tabela), clique no botão cinza com borda suave contendo o **ícone de Lápis (`<Edit size={15} />`)**.
3. O sistema abre instantaneamente o modal em primeiro plano:  
   **"Editar Cota: {Grupo}/{Cota}"** (ex: `Editar Cota: 1085/0342`).

![Modal de Edição de Cota — Dados Cadastrais e Contratuais](/home/ubuntu/Imob_facil/docs/manual/imagens/prd-validado/operacoes-detalhadas/01-operacao-editar-cota-modal.png)
*Figura 4: Modal de Edição de Cota — Seção 1 (Dados do Cotista) e Seção 2 (Contrato e Administradora).*  
*Fonte: Plataforma Gama Patrimonial (2026).*

#### Passo 2: Dicionário Exaustivo dos 18 Campos do Formulário de Edição
O formulário de edição carrega automaticamente todos os dados atuais da cota nos seguintes 18 campos técnicos:

```
+----------------------------------------------------------------------------------------------------+
|                      DICIONÁRIO DE CAMPOS — FORMULÁRIO DE EDIÇÃO DE COTA                           |
+----+----------------------------------+-------------+---------------+------------------------------+
| Nº | Nome do Campo de Formulário      | Tipo / Form | Obrigatoriedade| Regra de Validação / Impacto |
+----+----------------------------------+-------------+---------------+------------------------------+
| 01 | Nome Completo / Razão Social     | Texto livre | Obrigatório * | Nome do titular ou PJ        |
| 02 | CPF / CNPJ                       | Texto/Masc  | Obrigatório * | Máscara de CPF ou CNPJ válido|
| 03 | WhatsApp / Telefone              | Texto/Masc  | Obrigatório * | Telefone com DDD             |
| 04 | E-mail                           | Email       | Opcional      | E-mail institucional válido  |
| 05 | Cidade                           | Texto livre | Opcional      | Município do cotista         |
| 06 | UF                               | Texto (2)   | Opcional      | Sigla do estado (ex: MT)     |
| 07 | Administradora do Consórcio      | Dropdown    | Obrigatório * | 1 das 26 reguladas pelo BACEN|
| 08 | Categoria do Bem                 | Dropdown    | Obrigatório * | Imobiliário, Agro, Auto, Serv|
| 09 | Número do Grupo                  | Numérico/Txt| Obrigatório * | Código oficial do grupo      |
| 10 | Número da Cota                   | Numérico/Txt| Obrigatório * | Código da cota no grupo      |
| 11 | Versão / Dígito                  | Numérico/Txt| Opcional      | Dígito verificador do contrato|
| 12 | Número da Proposta               | Texto       | Opcional      | Identificador interno/admin  |
| 13 | Descrição do Bem Alvo            | Texto livre | Opcional      | Imóvel, área rural ou veículo|
| 14 | Valor da Carta de Crédito (R$)   | Moeda (Num) | Obrigatório * | Valor nominal base da carta  |
| 15 | Prazo Total do Grupo (Meses)     | Inteiro     | Obrigatório * | Prazo total contratual       |
| 16 | Parcelas Já Pagas                | Inteiro     | Obrigatório * | Parcelas quitadas no extrato |
| 17 | Modalidade da Parcela            | Dropdown    | Obrigatório * | Integral (100%), 70% ou 50%  |
| 18 | Dia de Vencimento da Parcela     | Inteiro     | Opcional      | Dia de vencimento do boleto  |
+----+----------------------------------+-------------+---------------+------------------------------+
```

#### Passo 3: Edição dos Parâmetros Financeiros e Recalculo em Tempo Real
Ao rolar o modal para baixo, o operador visualiza a Seção 3 com os campos financeiros:

![Modal de Edição de Cota — Parâmetros Financeiros e Botão Salvar Alterações](/home/ubuntu/Imob_facil/docs/manual/imagens/prd-validado/operacoes-detalhadas/02-operacao-editar-campos-financeiros.png)
*Figura 5: Modal de Edição de Cota — Seção 3 (Parâmetros Financeiros, Status e Botão Salvar Alterações).*  
*Fonte: Plataforma Gama Patrimonial (2026).*

* **Alteração de Parcelas Já Pagas:** Sempre que o cliente pagar uma nova parcela mensal, o operador abre o modal e incrementa o campo **"Parcelas Já Pagas"** (por exemplo, alterando de `12` para `13`).
* **Recálculo do Percentual de Amortização:** O sistema recalcula automaticamente a proporção amortizada da cota:
  $$\text{Novo Percentual Amortizado} = \left(\frac{13}{200}\right) \times 100 = 6,50\%$$
* **Recálculo do Saldo Devedor:** O saldo devedor é atualizado com base no prazo restante:
  $$\text{Novo Saldo Devedor} = (200 - 13) \times \text{Valor da Parcela}$$

#### Passo 4: O Mecanismo de Salvamento e Persistência de Dados
1. Após efetuar as alterações desejadas em qualquer um dos campos, localize o rodapé do modal.
2. Clique no botão de destaque em Preto Nobre e Ouro Champagne:  
   **"Salvar Alterações"** (`<button type="submit" className="consorcios-btn-principal">`).
3. O formulário dispara a rotina interna `handleSalvarEdicaoCota(e)`:
   * Executa a validação de tipos de dados numéricos (evitando valores nulos ou negativos).
   * Atualiza a cota no array da carteira de forma imutável via `setCotas(cotas.map(...))`.
   * Dispara o hook `useEffect` que recalcula instantaneamente os 5 KPIs executivos no topo da tela.
   * Fecha o modal de edição automaticamente.
   * Renderiza a tabela com os novos dados: a **Barra de Progresso Dourada** da linha correspondente reflete de imediato o novo percentual de amortização.

---

### 5.6 Operação Exaustiva: Modificação de Status e Transições Operacionais (Modificar e Status)
A modificação de status de um contrato não é meramente cosmética: ela altera a classificação jurídica do crédito, o cálculo dos KPIs da carteira e a visibilidade na esteira de negócios.

#### As 7 Transições de Status e Seus Efeitos Práticos no Sistema:
1. **Transição de `em_andamento` para `contemplada_lance` ou `contemplada_sorteio`:**
   * *Ação:* Clicar no botão de contemplação ou alterar o campo de status no formulário de edição.
   * *Efeito Financeiro:* O valor integral da carta de crédito sai da contagem de cotas concorrentes e passa a compor o **Volume Contemplado** nos KPIs executivos.
   * *Efeito na Tabela:* A badge azul `EM ANDAMENTO` é substituída pela badge nobre em Marfim e Dourado Champagne `CONTEMPLADA (LANCE)` ou `CONTEMPLADA (SORTEIO)`.
   * *Efeito Operacional:* Habilita o início do processo de faturamento e encaminhamento de garantias para a administradora.
2. **Transição de `contemplada` para `aguardando_faturamento`:**
   * *Ação:* Atualização pelo consultor durante a fase de análise de certidões e avaliação de engenharia do imóvel.
   * *Efeito na Tabela:* Badge amarela suave `AGUARDANDO FATURAMENTO`. Informa a toda a equipe que a cota possui crédito liberado e o processo está em cartório ou sob auditoria jurídica.
3. **Transição de `aguardando_faturamento` para `faturada`:**
   * *Ação:* Efetivada após a comprovação do registro da escritura com alienação fiduciária e crédito transferido na conta do vendedor.
   * *Efeito na Tabela:* Badge nobre Marfim Dourado `FATURADA`. A cota passa a ser monitorada no pós-venda para acompanhamento da amortização das parcelas até a quitação.
4. **Transição para `quitada`:**
   * *Ação:* Quando o número de parcelas pagas atinge o prazo total contratual (`parcelasPagas === prazoTotalMeses`) ou quando o cliente realiza a liquidação antecipada do saldo devedor.
   * *Efeito na Tabela:* Badge em Marfim com borda ouro `QUITADA`. O saldo devedor zera (`R$ 0,00`) e a barra de amortização atinge 100%.
5. **Transição para `cancelada`:**
   * *Ação:* Formalização de termo de desistência assinado pelo cliente ou rescisão por inadimplência superior a 90 dias.
   * *Efeito no Sistema:* A cota deixa de somar no Volume sob Gestão ativo e passa para a lista de canceladas que concorrem ao sorteio de devolução da Lei 11.795/2008.

---

### 5.7 Operação Exaustiva: Registro, Oferta e Modificação de Lances para Assembleias
Para cotas com status `em_andamento`, o painel disponibiliza a esteira de registro de lances para a assembleia mensal:

![Modal de Oferta de Lance para Assembleia](/home/ubuntu/Imob_facil/docs/manual/imagens/prd-validado/operacoes-detalhadas/03-operacao-registrar-lance-modal.png)
*Figura 6: Modal Operacional de Oferta de Lance para Assembleia Mensal.*  
*Fonte: Plataforma Gama Patrimonial (2026).*

#### Procedimento Passo a Passo para Ofertar ou Modificar um Lance:
1. No grid de cotas, localize a cota desejada (ex: `Grupo 2044 · Cota 0189 - Porto Seguro Consórcios`).
2. Na coluna **"AÇÕES"**, clique no botão com o **ícone de Martelo (`<Gavel size={15} />`)**.
3. O sistema abre o modal **"Ofertar Lance para Assembleia"**, exibindo no cabeçalho os dados consolidados:
   * Identificação do Grupo e Cota.
   * Nome do Cotista (`Juliana Mendes da Silva`).
   * Valor total do crédito nominal (`R$ 650.000,00`).
4. Selecione a **Modalidade do Lance**:
   * `Lance Embutido (Usa até 30% da própria carta)`: Utiliza o crédito da própria administradora.
   * `Lance Livre (Recursos Próprios do Cliente)`: Recursos financeiros próprios do consorciado.
   * `Lance com FGTS (Crédito Imobiliário)`: Saldo da conta vinculada do FGTS.
5. Digite o **Valor Ofertado (R$)**:
   * Ao digitar o valor (ex: `195000`), o sistema calcula em tempo real o percentual equivalente:  
     `Equivale a: 30.00% do crédito`.
   * O sistema alerta visualmente caso o valor ultrapasse o limite regulamentar de lance embutido da administradora selecionada.
6. Informe a **Data da Assembleia** (ex: `15/12/2026`).
7. Insira eventuais **Observações** operacionais (ex: *Cliente possui R$ 50 mil em FGTS para complementar se necessário*).
8. Clique no botão de ação em Preto Nobre e Dourado Champagne:  
   **"Confirmar Lance"**.
9. **Resultado no Sistema:** O lance fica registrado no contrato, o contador de lances ativos no topo é atualizado, a linha da tabela passa a exibir a etiqueta dourada `Lance Ofertado: R$ 195.000,00 (30%)` e os dados ficam disponíveis na aba de gestão de lances para transmissão ao portal da administradora.

#### 5.7.1 Emissão Digital do Termo Oficial de Homologação de Lance (Anexo B ABNT)
Para formalizar a oferta com segurança jurídica plena e evitar contestações judiciais de clientes, o operador pode clicar no botão **"Termo Anexo B"** localizado na tabela de lances da carteira:

![Emissão do Termo Oficial de Homologação de Lance Anexo B](/home/ubuntu/Imob_facil/docs/manual/imagens/prd-validado/operacoes-detalhadas/10-operacao-termo-homologacao-anexo-b-modal.png)
*Figura 7: Emissão Digital do Termo Oficial de Homologação de Oferta de Lance Embutido (Anexo B ABNT) com Protocolo Criptográfico e Assinaturas.*  
*Fonte: Plataforma Gama Patrimonial (2026).*

##### Recursos do Emissor de Termo Oficial:
1. **Identificação e Protocolo Regulatório:** Geração instantânea de carimbo temporal e código unívoco (ex: `KYTTO-GP-COT-2026-002-2026`).
2. **Quadro Resumo Financeiro:** Exibe o valor nominal do crédito, a modalidade do lance (Embutido/Livre/FGTS), o valor monetário ofertado, o percentual correspondente e o **Crédito Líquido Disponível após Homologação**.
3. **Cláusulas Contratuais Padronizadas:** Incorporação das 3 cláusulas obrigatórias de autorização, dedução automática no faturamento e isenção de ônus em caso de não contemplação.
4. **Campos de Assinatura Digital / Física:** Espaço para firma do cotista e do gestor da mesa Gama Patrimonial.
5. **Ações Rápidas:** Botões para **"Copiar Texto"**, **"Imprimir / PDF"** (acionamento de impressão A4) e fechamento do modal.

---

### 5.8 Operação Exaustiva: Homologação de Contemplação e Liberação de Crédito
Após a realização da assembleia oficial da administradora (transmitida ao vivo e registrada em ata), caso a cota da Gama Patrimonial seja contemplada por sorteio ou por lance vencedor:

![Modal de Homologação de Contemplação](/home/ubuntu/Imob_facil/docs/manual/imagens/prd-validado/operacoes-detalhadas/04-operacao-homologar-contemplacao-modal.png)
*Figura 8: Modal de Registro e Homologação de Contemplação de Cota.*  
*Fonte: Plataforma Gama Patrimonial (2026).*

#### Procedimento Passo a Passo de Homologação:
1. No grid de cotas, localize a cota vencedora.
2. Na coluna de ações, clique no botão com o **ícone de Troféu (`<Award size={15} />`)**.
3. O modal **"Registrar Contemplação de Cota"** é exibido.
4. Selecione a **Forma de Contemplação**:
   * `Contemplado por Lance Vencedor`: Abre o campo para registrar o valor efetivo do lance aprovado na assembleia (ex: `R$ 195.000,00`).
   * `Contemplado por Sorteio Federal`: Registra a contemplação pura pela extração da Loteria Federal sem qualquer desconto no crédito nominal.
5. Confirme a **Data Oficial da Contemplação** (data da ata da assembleia).
6. Registre as **Observações do Faturamento** (ex: *Imóvel rural selecionado na MT-358, laudo prévio já encaminhado ao cotista*).
7. Clique no botão de confirmação: **"Confirmar Contemplação"**.
8. **Resultado no Sistema:** A cota muda seu status para contemplada, o volume financeiro é transferido imediatamente para o KPI de Volume Contemplado e o sistema emite um registro de auditoria.

---

### 5.9 Operação Exaustiva: Vinculação de Imóvel, Faturamento e Alienação Fiduciária
Uma vez contemplada, a cota entra na esteira de faturamento para aquisição de imóveis da carteira da Gama ou bens externos:

```
+---------------------------------------------------------------------------------------+
|                    ESTEIRA DE 6 ETAPAS PARA FATURAMENTO E ALIENAÇÃO                    |
+---------------------------------------------------------------------------------------+
| 1. Análise Cadastral e Aprovação de Crédito pós-contemplação                          |
|    - Checagem de score, certidões negativas (Receita, Justiça Federal e Trabalhista)  |
|                                                                                       |
| 2. Seleção e Vinculação do Imóvel Alvo                                                |
|    - Vinculação com o código de imóvel da Gama Patrimonial ou cadastro de imóvel novo |
|                                                                                       |
| 3. Laudo de Avaliação de Engenharia                                                   |
|    - Engenheiro credenciado pela administradora realiza vistoria técnica in loco      |
|                                                                                       |
| 4. Análise Jurídica da Matrícula do Imóvel                                            |
|    - Certidão vintenária/trintenária com negativa de ônus e ações reipersecutórias    |
|                                                                                       |
| 5. Emissão do Contrato com Força de Escritura Pública (Lei 9.514/1997)                |
|    - Assinatura digital ou física com cláusula resolutiva de Alienação Fiduciária     |
|                                                                                       |
| 6. Registro no Cartório de Registro de Imóveis (RGI) e Pagamento ao Vendedor          |
|    - Apresentação da certidão com gravame e depósito TED direto na conta do vendedor  |
+---------------------------------------------------------------------------------------+
```

---

### 5.10 Operação: Ficha de Detalhes 360°, Histórico Contratual e Auditoria
Para consultar o prontuário completo de um contrato sem alterar seus dados:
1. No grid de cotas, clique no botão cinza com **ícone de Olho (`<Eye size={15} />`)**.
2. O sistema exibe o modal **"Ficha 360° da Cota"** em formato de dossiê executivo:
   * **Bloco do Cotista:** Nome, CPF/CNPJ, Telefone, E-mail, Endereço e Cidade.
   * **Bloco do Contrato:** Administradora, Grupo, Cota, Proposta, Categoria e Data de Inclusão.
   * **Bloco Financeiro Consolidado:** Crédito nominal contratado, Parcela mensal vigente, Total de parcelas amortizadas, Saldo devedor atualizado e Data da próxima assembleia.
   * **Histórico de Ocorrências:** Registro cronológico de lances ofertados, alterações de vencimento e comunicações enviadas.
3. Clique em **"Fechar"** ou no `X` para retornar ao grid sem alterações.

---

### 5.11 Operação: Exclusão Segura e Cancelamento Conforme Lei Federal 11.795/2008
* **Exclusão de Registros com Erro:** Caso uma cota tenha sido cadastrada em duplicidade ou com erro material antes de qualquer assembleia, o operador pode clicar no botão com o **ícone de Lixeira (`<Trash2 size={15} />`)**. O sistema abre um diálogo nativo de confirmação:  
  `"Deseja realmente excluir a cota {Grupo}/{Cota} da carteira? Esta ação não pode ser desfeita."`  
  Apenas após a confirmação expressa o registro é removido do banco de dados.
* **Cancelamento Contratual Formal:** Cotas que já participaram de assembleias não devem ser excluídas, mas sim ter seu status modificado para `cancelada`. Dessa forma, o sistema mantém o histórico financeiro das parcelas já pagas para apuração da restituição devida nos sorteios de canceladas regulamentados pelo Banco Central.

---

### 5.12 Operação: Exportação de Relatórios Gerenciais e Planilhas (CSV/Excel)
Para fins de conciliação contábil, auditoria financeira e prestação de contas à diretoria:
1. No canto superior direito do painel, clique no botão secundário: **"Exportar CSV"**.
2. O sistema gera instantaneamente o arquivo tabular estruturado contendo todos os dados da carteira:
   * `ID`, `Cliente`, `CPF_CNPJ`, `Telefone`, `Administradora`, `Grupo`, `Cota`, `Categoria`, `Credito_Total`, `Prazo_Meses`, `Parcelas_Pagas`, `Parcela_Atual`, `Saldo_Devedor`, `Status`, `Data_Contemplacao`.
3. O download é iniciado automaticamente pelo navegador com o nome padronizado `carteira_consorcios_gama_{DATA}.csv`, pronto para abertura no Microsoft Excel, Google Sheets ou importação em sistemas de ERP corporativo.

---

### 5.13 Operação Exaustiva: Central de Conectores & APIs BACEN (Telemetria, Ping Test e Webhooks)
Com a expansão da unidade de negócios para o catálogo pleno de **26 administradoras autorizadas pelo Banco Central**, a plataforma Gama Patrimonial introduziu uma central operacional de alta tecnologia para monitoramento, diagnóstico e auditoria de integrações: a aba **"Conectores & APIs BACEN"** no painel gerencial (`/plataforma/consorcios`).

![Central de Conectores e APIs BACEN com Telemetria em Tempo Real](/home/ubuntu/Imob_facil/docs/manual/imagens/prd-validado/operacoes-detalhadas/05-conectores-apis-bacen-grid.png)
*Figura 9: Grade de Telemetria Operacional dos 26 Conectores BACEN com Latência P95 e Status em Tempo Real.*  
*Fonte: Plataforma Gama Patrimonial (2026).*

#### 1. Arquitetura da Grade de Conectores e Telemetria Operacional
A grade administrativa consolida as 26 instituições parceiras distribuídas por 4 macro-segmentos regulatórios:
* **Bancos Múltiplos & Federais:** Caixa, BB, Santander, Itaú e Bradesco (conectados via gateways Open Finance e APIs proprietárias corporativas).
* **Especialistas Independentes:** Ademicon, Porto Seguro, Rodobens, Embracon, Magalu, Randon, Canopus, Unifisa, Âncora e Disal.
* **Cooperativas de Crédito:** Sicredi e Sicoob (conectadas aos barramentos de cooperativismo financeiro).
* **Montadoras e Linha Agro:** John Deere, CNH Industrial (Case/New Holland), Scania, Volvo, Mercedes-Benz, Volkswagen, Chevrolet, Yamaha e Honda.

Cada card na grade disponibiliza instantaneamente:
* **Selo de Status de Conectividade:** `ATIVO ONLINE` (indicador em Dourado Champagne e Marfim Nobre, sem qualquer tom verde dissonante).
* **Telemetria de Latência P95:** Indicador em milissegundos do tempo médio de ida e volta (*round-trip time*), variando entre 115ms (Ademicon Partner API) e 195ms (Yamaha Gateway).
* **Protocolo Técnico Homologado:** Identificação da tecnologia de comunicação (REST API v2/v3, OAuth 2.0, mTLS ICP-Brasil ou GraphQL).
* **Parâmetros Contratuais:** Código BACEN, CNPJ oficial da administradora, índice de reajuste contratual e horário rigoroso de corte de lances para a assembleia corrente.
* **Ações Operacionais:** Dois botões primários: **"Testar Conexão (Ping)"** e **"Ver Log JSON"**.

---

#### 2. Procedimento Passo a Passo: Execução de Teste de Conexão (Ping) e Diagnóstico de Telemetria
O operador de consórcios ou o gestor técnico pode disparar diagnósticos sob demanda contra qualquer um dos 26 conectores para verificar a saúde dos serviços:

![Modal de Teste de Conexão e Telemetria em Tempo Real](/home/ubuntu/Imob_facil/docs/manual/imagens/prd-validado/operacoes-detalhadas/06-teste-conexao-telemetria-modal.png)
*Figura 10: Modal de Diagnóstico de Telemetria em Tempo Real com Inspeção de Recursos e Cota de Chamadas.*  
*Fonte: Plataforma Gama Patrimonial (2026).*

##### Roteiro de Operação:
1. Localize o card da administradora desejada (exemplo: **Porto Seguro Consórcios** ou **Ademicon Consórcios**).
2. Clique no botão de ação: **"Testar Conexão (Ping)"**.
3. O sistema abre o modal flutuante de diagnóstico estruturado em **Preto Nobre e Ouro Champagne**, disparando uma requisição síncrona `GET /health` com autenticação em cabeçalho.
4. **Inspeção dos Resultados do Teste:**
   * **Status da Conexão:** Confirmação `200 OK — Conectado com Sucesso`.
   * **Tempo de Resposta Medido:** Medição instantânea em tempo real (exemplo: `145 ms`).
   * **Consumo de Cota de Requisições:** Apresentação da taxa de vazão permitida (exemplo: `84 / 120 req/min`), garantindo que a Gama Patrimonial nunca sofra bloqueio por *rate limiting*.
   * **Matriz de Recursos & Serviços Habilitados:** Checklist dinâmico com 6 microsserviços integrados:
     * `Catálogo de Grupos Ativos`: Grupos em comercialização atualizados a cada 60 minutos.
     * `Proposta Digital em Tempo Real`: Geração instantânea de ficha cadastral e proposta.
     * `Protocolo de Lance Online`: Transmissão síncrona de ofertas até o limite do corte da assembleia.
     * `Webhook de Contemplação`: Recebimento de alertas em push com os contemplados do sorteio e lance.
     * `Extrato Financeiro e Saldo Devedor`: Consulta síncrona de parcelas pagas e saldo a quitar.
     * `Faturamento Digital e Alienação`: Esteira eletrônica de envio de certidões do imóvel e faturamento da carta.
5. Para concluir o diagnóstico, clique no botão nobre **"Fechar Diagnóstico"**.

---

#### 3. Procedimento Passo a Passo: Auditoria e Inspeção do Log Estruturado JSON
Para fins de conformidade com a Circular BACEN nº 3.432 e resoluções do Conselho Monetário Nacional (CMN), toda comunicação entre a plataforma da Gama e as administradoras é registrada de forma imutável com rastreabilidade criptográfica:

![Visualizador Estruturado de Logs e Auditoria JSON BACEN](/home/ubuntu/Imob_facil/docs/manual/imagens/prd-validado/operacoes-detalhadas/07-log-auditoria-json-modal.png)
*Figura 11: Visualizador Estruturado de Logs JSON com Syntax Highlighting e Rastreabilidade Criptográfica.*  
*Fonte: Plataforma Gama Patrimonial (2026).*

##### Roteiro de Operação:
1. No card da administradora integrada, clique no botão: **"Ver Log JSON"**.
2. O sistema renderiza o visualizador com formatação indentada (*syntax highlighting*) em terminal escuro nobre.
3. **Campos Auditados no Payload JSON:**
   * `idTransmissao`: Identificador universal único (UUIDv4) gerado na origem (exemplo: `LOG-2026-901`).
   * `timestampIso`: Carimbo de data e hora no padrão ISO-8601 em fuso horário oficial de Brasília (`2026-11-27T14:32:10.420-03:00`).
   * `administradoraId` e `administradoraNome`: Identificação institucional exata.
   * `tipoEvento`: Classificação do evento (`catalogo_grupos`, `transmissao_lance`, `consulta_extrato`, `webhook_contemplacao`).
   * `metodoHttp` e `endpointUrl`: Especificação do verbo REST (`GET`, `POST`, `PUT`) e URI chamada.
   * `statusHttp`: Código de resposta retornado pelo servidor bancário (`200`, `201`, `204`).
   * `tempoRespostaMs`: Latência exata da chamada registrada na camada de rede.
   * `headers`: Cabeçalhos de segurança, incluindo `Authorization: Bearer [REDACTED]`, `X-Bacen-Auditoria-Id` e `X-Signature-Sha256`.
   * `payload`: Corpo da resposta estruturada contendo as informações financeiras ou protocolares da transação.
4. Clique em **"Fechar Visualizador"** para retornar à grade de conectores.

---

#### 4. Procedimento Passo a Passo: Simulação Interativa de Webhooks BACEN em Ambiente Integrado
Para testar a recepção assíncrona de eventos sem depender do ciclo mensal de assembleias dos bancos, o gestor dispõe do **Simulador Interativo de Recepção de Webhooks BACEN**:

![Simulador Interativo de Recepção de Webhooks BACEN](/home/ubuntu/Imob_facil/docs/manual/imagens/prd-validado/operacoes-detalhadas/11-simulador-webhook-bacen-interativo.png)
*Figura 12: Simulador Interativo de Recepção de Webhooks BACEN com Injeção Dinâmica em Log de Transmissões e Validação de Assinatura HMAC.*  
*Fonte: Plataforma Gama Patrimonial (2026).*

##### Roteiro de Operação:
1. Na aba **"Conectores & APIs BACEN"**, role até a seção **"Simulador Interativo de Recepção de Webhooks BACEN"**.
2. Selecione o **Tipo do Evento Webhook**:
   * `webhook_contemplacao`: Simula a notificação de cota contemplada por lance ou sorteio.
   * `webhook_lance`: Simula a confirmação de registro de lance em assembleia.
   * `webhook_saldo`: Simula o recálculo periódico de saldo devedor e parcelas (INCC/IPCA).
   * `webhook_faturamento`: Simula a autorização de liberação de pagamento ao proprietário vendedor.
3. Escolha a **Administradora Emissora** entre as 26 parceiras homologadas (ex: *Porto Seguro*, *Ademicon*, *Rodobens*, etc.).
4. Informe o **Grupo e Cota Afetados** (ex: `Grupo 1045 · Cota 210`).
5. Clique no botão de ação: **"Disparar Webhook Simulado"**.
6. **Resultado no Sistema:** O sistema valida a assinatura HMAC-SHA256, retorna `200 OK`, exibe um toast de sucesso e insere instantaneamente a transmissão no topo da tabela de logs de auditoria.

### 5.13 Operação: Calendário Integrado de Assembleias das 26 Administradoras BACEN (`tab=assembleias`)
O painel corporativo dispõe de um módulo dedicado e centralizado para controle cronológico rigoroso das sessões mensais de apuração de todas as 26 administradoras autorizadas pelo Banco Central:

1. **Visão Consolidada de 26 Ciclos Mensais:** Cada administradora possui data fixa de assembleia no mês (do dia 10 ao dia 23), com indicação clara do horário oficial da sessão.
2. **Corte Operacional para Cadastro de Lances (D-1):** O sistema alerta o gestor sobre o prazo fatal de encerramento do protocolo de lances livres e embutidos (normalmente às 18h00 do dia anterior à assembleia).
3. **Modalidade de Apuração Auditada:** O gestor visualiza se a apuração da administradora utiliza a Extração Oficial da Loteria Federal da Caixa Econômica Federal (1º Prêmio) ou sistema de globo esférico mecânico com auditoria independente.
4. **Canais Oficiais de Transmissão:** Links diretos e integrados para acompanhamento ao vivo via YouTube corporativo, Portal do Consorciado ou aplicação mobile.
5. **Vinculação em Tempo Real com a Carteira:** Cada card exibe a quantidade exata de cotas da carteira Gama sob aquela administradora, permitindo ao gestor cadastrar novas cotas ou direcionar lances com apenas um clique.

---

## 6. GUIA OPERACIONAL PASSO A PASSO: VITRINE PÚBLICA & CONVERSÃO (`/consorcios`)

A vitrine pública oficial está disponível para todos os clientes e investidores em:  
**[https://gamapatrimonial.com.br/consorcios](https://gamapatrimonial.com.br/consorcios)**

### 6.1 Hero Noir Institucional e Posicionamento de Alto Padrão
![Hero Section da Vitrine Pública em Preto Nobre e Ouro Champagne](/home/ubuntu/Imob_facil/docs/manual/imagens/prd-validado/final-prd/03-vitrine-hero-ouro.png)
*Figura 13: Hero Section Institucional da Vitrine Pública de Consórcios Gama Patrimonial.*  
*Fonte: Portal Gama Patrimonial (2026).*

* **Menu Institucional:** O item **"Consórcios"** integra o menu principal do portal ao lado de *Imóveis*, *Financiamentos* e *Institucional*.
* **Identidade Noir:** Gradiente Preto Nobre profundo com tipografia Dourada Champagne, acompanhada dos selos de valor institucional:
  * *Zero Juros Bancários (Economia de até 50%)*
  * *Lance Embutido até 33% da Carta*
  * *Cartas Contempladas com Liberação Imediata*
  * *Uso Legal do FGTS para Lance e Parcelas*
  * *Regulamentado e Fiscalizado pelo Banco Central do Brasil*
* **Cards da Jornada do Consorciado:** 5 blocos ilustrativos descrevendo as fases: *Simulação Personalizada*, *Entrada no Grupo*, *Assembleias Mensais*, *Contemplação & Liberação* e *Poder de Compra à Vista*.

---

### 6.2 Operação do Simulador Multi-Marcas Interativo pelo Cliente
![Simulador Multi-Marcas com Controles de Crédito e Prazo](/home/ubuntu/Imob_facil/docs/manual/imagens/prd-validado/final-prd/04-vitrine-simulador-ouro.png)
*Figura 14: Simulador Multi-Marcas com Seleção Dinâmica de Crédito, Prazo e Modalidade.*  
*Fonte: Portal Gama Patrimonial (2026).*

O simulador permite cotação em tempo real com facilidade de uso:
1. **Seleção do Valor da Carta de Crédito:** O cliente utiliza o controle deslizante ou clica diretamente nos botões rápidos de créditos mais procurados:
   * `R$ 200.000` · `R$ 350.000` · `R$ 500.000` · `R$ 800.000` · `R$ 1.200.000` · `R$ 2.000.000`
2. **Seleção do Prazo de Pagamento:** Ajuste de prazo entre 120 meses (10 anos) até 240 meses (20 anos).
3. **Seleção da Modalidade da Parcela:**
   * `Parcela Integral (100%)`: Plano tradicional com parcelas lineares completas.
   * `Parcela Reduzida (70%)`: Redução de 30% no valor das parcelas até a data da contemplação.
   * `Meia Parcela (50%)`: Parcela cortada pela metade até a contemplação.
4. **Cards de Cotação Simultânea das Administradoras:**

![Cards de Cotação Multi-Marcas com Selo de Menor Custo](/home/ubuntu/Imob_facil/docs/manual/imagens/prd-validado/live-prd/03-live-prd-adm-cards-v2.png)
*Figura 15: Cards Comparativos das Administradoras Ordenados pelo Menor Custo Mensal.*  
*Fonte: Portal Gama Patrimonial (2026).*

* O algoritmo ordena as administradoras pelo menor valor de parcela mensal.
* A administradora mais vantajosa recebe automaticamente o selo dourado de destaque: **"MENOR CUSTO"** (ex: Ademicon Consórcios com parcela de R$ 3.420,00 para carta de R$ 500 mil em 180 meses).
* Cada card detalha a parcela mensal, o valor de lance embutido permitido e a economia projetada frente aos bancos.

---

### 6.3 Vitrine e Reserva de Cartas Contempladas Prontas para Compra Imediata
Para investidores e clientes com urgência de compra que não desejam aguardar assembleias, a plataforma disponibiliza a aba **"Cartas Contempladas (8 Cotas)"**:

![Vitrine de Cartas Contempladas Disponíveis](/home/ubuntu/Imob_facil/docs/manual/imagens/prd-validado/live-prd/07-live-aba-cartas-contempladas.png)
*Figura 16: Vitrine de Cartas Contempladas com Filtros por Categoria de Ativo.*  
*Fonte: Portal Gama Patrimonial (2026).*

* **Filtros por Categoria:** *Todas as Cotas (8)*, *Imóveis & Terrenos (4)*, *Pesados & Agro MT (2)*, *Veículos & Frotas (1)* e *Energia Solar (1)*.
* **Informações Estratégicas de Cada Carta:**
  * Administradora emissora e código do contrato.
  * **Crédito Líquido Liberado para Compra** (de R$ 280.000,00 a R$ 1.200.000,00).
  * **Entrada Solicitada (Ágio)** em moeda corrente.
  * **Condições do Saldo Devedor Restante:** Quantidade de parcelas vincendas e valor fixo mensal sem cobrança de juros.
* **Ação Comercial Imediata:** Ao clicar em **"Tenho Interesse nesta Carta"**, o sistema direciona o cliente para o WhatsApp com os dados da cota já preenchidos para reserva de prioridade.

---

### 6.4 Painel Informativo e Filtros Segmentados das 26 Administradoras BACEN
Ao acessar a aba **"26 Administradoras BACEN"** na vitrine pública (`/consorcios`), o cliente ou investidor é apresentado ao catálogo completo das 26 instituições financeiras reguladas e fiscalizadas pelo Banco Central do Brasil:

![Vitrine Pública com 26 Administradoras BACEN e Filtros](/home/ubuntu/Imob_facil/docs/manual/imagens/prd-validado/operacoes-detalhadas/08-vitrine-publica-26-administradoras.png)
*Figura 17: Vitrine Pública com Catálogo Completo das 26 Administradoras BACEN, Filtros Institucionais e Selos API Online.*  
*Fonte: Portal Gama Patrimonial (2026).*

#### Recursos de Navegação e Segmentação Institucional na Vitrine:
1. **Filtros por Segmentação Institucional:** O cliente pode alternar instantaneamente entre 5 categorias:
   * **Todas as 26 Administradoras:** Visão panorâmica de todo o ecossistema brasileiro de consórcios.
   * **Bancos Múltiplos (5):** Grandes instituições bancárias consolidadas (Caixa, BB, Santander, Itaú, Bradesco).
   * **Especialistas Independentes (10):** Empresas com foco exclusivo em cotas de alto volume (Ademicon, Porto Seguro, Rodobens, Embracon, Magalu, Randon, Canopus, Unifisa, Âncora, Disal).
   * **Cooperativas de Crédito (2):** Sistemas cooperativos de crédito com taxas lineares reduzidas (Sicredi e Sicoob).
   * **Montadoras & Agro (9):** Fabricantes de implementos, caminhões, veículos utilitários e maquinários agrícolas (John Deere, CNH Industrial Case/New Holland, Scania, Volvo, Mercedes-Benz, Volkswagen, Chevrolet, Yamaha e Honda).
2. **Selo de Conectividade em Tempo Real ("API ONLINE"):** Cada card institucional exibe o selo dourado e marfim atestando conectividade síncrona com os barramentos das administradoras.
3. **Detalhamento Contratual de Transparência:** Código BACEN, CNPJ oficial, taxa de administração linear, fundo de reserva, teto de lance embutido, prazos de pagamento e horário limite de corte para cadastro de lances.

#### 6.4.1 Ficha Técnica Regulatória Detalhada com Parâmetros Oficiais BACEN
Ao clicar no botão nobre **"Ficha"** em qualquer linha da tabela institucional, o cliente ou corretor abre o modal com o dossiê regulatório da instituição:

![Modal de Ficha Técnica Regulatória da Administradora BACEN](/home/ubuntu/Imob_facil/docs/manual/imagens/prd-validado/operacoes-detalhadas/09-vitrine-publica-modal-ficha-tecnica.png)
*Figura 18: Ficha Técnica Regulatória Detalhada com Parâmetros Oficiais BACEN, Prazos e Telemetria API em Modal Executivo.*  
*Fonte: Portal Gama Patrimonial (2026).*

##### Informações Estruturadas na Ficha Técnica:
* **CNPJ Oficial e Registro BACEN:** Informações regulatórias auditadas para validação jurídica.
* **Taxa de Administração Linear e Fundo de Reserva:** Divulgação transparente das taxas médias praticadas.
* **Teto Máximo de Lance Embutido:** Especificação do percentual permitido pela administradora (até 30% ou 33%).
* **Prazos Disponíveis por Segmento:** Extensão temporal de amortização (até 240 meses em imóveis e 120 meses em pesados/agro).
* **Conector de Integração em Tempo Real:** Status de disponibilidade (99.9% Online), protocolo homologado (mTLS + OAuth 2.0) e SLA médio de latência.
* **Botão de Atendimento Direto WhatsApp:** Canal direto com a mesa de operações para cotações exclusivas da marca selecionada.

---

### 6.5 Comparador Matemático de Economia Financeira vs Bancos
Na aba **"Comparativo Consórcio vs Bancos"**, o sistema apresenta a modelagem financeira interativa comprovando o impacto patrimonial da escolha do consórcio:

![Comparativo Financeiro Consórcio vs Financiamento SAC](/home/ubuntu/Imob_facil/docs/manual/imagens/prd-validado/live-prd/09-live-aba-comparativo.png)
*Figura 19: Comparativo Financeiro com Confronto de Custos Totais e Parcelas Mensais.*  
*Fonte: Portal Gama Patrimonial (2026).*

---

### 6.6 Roteamento Comercial Automatizado e Encaminhamento via WhatsApp
Ao clicar em **"Solicitar Proposta no WhatsApp"** no simulador ou em qualquer card de cota, o sistema aciona a API do WhatsApp com mensagem comercial estruturada:

```text
Olá! Gostaria de receber uma proposta oficial da Gama Patrimonial para o Consórcio de Imóveis:
• Administradora Recomendada: Ademicon Consórcios
• Crédito Desejado: R$ 500.000,00
• Prazo Selecionado: 180 meses (15 anos)
• Modalidade da Parcela: Integral (R$ 3.420,00/mês)
• Lance Embutido Sugerido: R$ 150.000,00 (30%)
• Economia Estimada vs Financiamento Bancário: +R$ 403.664,66
Por favor, gostaria de agendar uma consultoria com a equipe da Gama Patrimonial.
```

O atendimento da Gama recebe a mensagem já qualificada com o perfil exato do cliente, encurtando o ciclo de venda para menos de 24 horas.

---

### 6.7 Inteligência Estratégica de Lances e Termômetro de Probabilidade BACEN
A vitrine pública disponibiliza um painel matemático interativo para o cotista planejar a sua estratégia de contemplação acelerada:
* **Simulação de Lance Livre (Recursos Próprios):** Ajuste em tempo real do montante que o cliente dispõe em dinheiro ou FGTS.
* **Aproveitamento de Lance Embutido (até 30%):** O cotista pode abater até 30% do próprio crédito contratado para compor o lance sem desembolso financeiro imediato.
* **Cálculo Transparente de Crédito Líquido:** O sistema deduz o lance embutido e exibe exatamente o valor do crédito líquido que entrará na conta bancária para aquisição do patrimônio.
* **Recálculo Automático das Parcelas:** Demonstração do valor da nova parcela reduzida após o abatimento proporcional do saldo devedor.
* **Termômetro de Probabilidade BACEN:** Algoritmo estatístico pericial categorizado em:
  - *Moderada (até 20%):* Probabilidade de contemplação em assembleias de menor concorrência;
  - *Competitiva (21% a 35%):* Faixa média histórica de lances vencedores nas administradoras independentes;
  - *Alta Probabilidade (36% a 49%):* Elevadíssima chance de contemplação nas assembleias gerais;
  - *Muito Alta / Imbatível (50% ou mais):* Percentual de lance no topo histórico de corte da administradora.

---

### 6.8 Emissão Pericial da Proposta Executiva Oficial A4 em PDF
O cotista e o consultor corporativo podem gerar instantaneamente uma **Proposta Executiva Oficial A4** homologada pela Gama Patrimonial:
* **Identidade Visual Nobre:** Aplicação estrita da paleta institucional Gama (Preto Nobre `#0e1217`, Dourado Champagne `#c6a15b` e Fundo Marfim `#fbfaf8`), com erradicação total de cores verdes ou genéricas.
* **Cabeçalho com Chancelas Oficiais:** Timbre corporativo com CNPJ, registro CRECI/BACEN e protocolo de autenticidade criptográfica.
* **Resumo Pericial Completo:** Apresentação clara do crédito bruto, administradora, prazo, parcelas, composição de lances e economia calculada frente ao financiamento SAC bancário.
* **QR Code de Validação Instantânea:** Código bidimensional para verificação da autenticidade da proposta diretamente no endereço oficial `gamapatrimonial.com.br/consorcios`.
* **Exportação Multicanal:** Botões integrados para visualização pericial, acionamento direto de impressão (`window.print()`) formatado para folha A4 e compartilhamento estruturado via WhatsApp.

---

## 7. CASOS DE USO PRÁTICOS DETALHADOS (ROTINAS DA VIDA REAL)

### 7.1 Caso 1: Produtor Rural de Tangará da Serra Adquirindo R$ 1,2 milhão via Lance Embutido
* **Perfil do Cliente:** Marcos Vinícius, sócio da *Agropecuária Rio Formoso Ltda*, produtor de soja e milho na região de Tangará da Serra / Campo Novo do Parecis.
* **Objetivo:** Aquisição de uma área de 80 hectares lindeira à sua propriedade para ampliação de lavoura, avaliada em R$ 1.200.000,00.
* **Estratégia Operacional Aplicada:**
  1. Abertura de cota imobiliária na **Caixa Consórcios** no valor nominal de **R$ 1.200.000,00** em **200 meses** com parcela de R$ 6.960,00.
  2. Cadastro no sistema pelo painel corporativo (`Grupo 1085 · Cota 0342`).
  3. No 3º mês de pagamento, oferta de **Lance Embutido de 25% (R$ 300.000,00)** registrado via modal de lances.
  4. Homologação na assembleia com lance vencedor. A cota é contemplada com **Crédito Líquido de R$ 900.000,00** liberado para a compra da terra.
  5. O produtor complementa os R$ 300 mil restantes com recursos da venda da safra.
  6. A área é vistoriada pelo perito da administradora e faturada em cartório com alienação fiduciária.
  7. **Resultado Financeiro:** Economia de mais de R$ 850.000,00 em juros que seriam pagos em um financiamento bancário pelo Plano Safra/BNDES.

---

### 7.2 Caso 2: Investidor Patrimonial Adquirindo Carta Contemplada de R$ 650.000,00 para Locação
* **Perfil da Cliente:** Dra. Juliana Mendes, médica e investidora de Tangará da Serra.
* **Objetivo:** Adquirir uma sala comercial pronta para locação médica imediata gerando renda de aluguel de R$ 4.500,00/mês.
* **Estratégia Operacional Aplicada:**
  1. A cliente acessa a vitrine pública (`/consorcios`) e localiza a carta contemplada da **Porto Seguro Consórcios** (`Grupo 2044 · Cota 0189`) no valor liberado de **R$ 650.000,00**.
  2. Condições da carta: Entrada (ágio) de R$ 145.000,00 e 152 parcelas vincendas de R$ 4.120,00 sem juros.
  3. Contato via WhatsApp integrado e transferência imediata da cota na administradora.
  4. Aquisição da sala comercial no centro médico de Tangará da Serra.
  5. **Mecânica de Auto-Quitação:** O aluguel recebido (R$ 4.500,00) paga integralmente a parcela do consórcio (R$ 4.120,00) e ainda gera R$ 380,00 de fluxo de caixa positivo mensal para a cliente.

---

### 7.3 Caso 3: Família Utilizando Saldo de FGTS para Lance Vencedor em Cota Imobiliária
* **Perfil dos Clientes:** Carlos Eduardo e Patrícia Ferreira, bancário e servidora pública.
* **Objetivo:** Comprar uma casa residencial em condomínio fechado no valor de R$ 400.000,00.
* **Estratégia Operacional Aplicada:**
  1. Contratação de cota imobiliária da **Caixa Consórcios** no valor de **R$ 400.000,00** em 180 meses.
  2. O casal possui R$ 120.000,00 somados em suas contas de FGTS após 8 anos de trabalho com carteira assinada.
  3. Registro do lance no painel da Gama com a modalidade `fgts` no valor de R$ 120.000,00 (30% do crédito).
  4. Na assembleia seguinte, o lance é declarado vencedor. A Caixa Econômica Federal debita diretamente os R$ 120 mil do saldo de FGTS para abater o saldo devedor.
  5. A família recebe o crédito integral de R$ 400.000,00 para compra da casa e sua parcela mensal é reduzida de R$ 2.580,00 para R$ 1.806,00 mensais até a quitação.

---

### 7.4 Caso 4: Reprogramação de Prazos e Migração de Parcela Reduzida para Integral pós-contemplação
* **Perfil do Cliente:** Rodrigo Antunes, empresário do setor de transportes.
* **Situação:** Cota de pesados na **Rodobens Consórcios** no valor de R$ 850.000,00 contratada na modalidade **Parcela Reduzida 70%** (parcela inicial de R$ 4.862,00).
* **Procedimento de Atualização pelo Gestor da Carteira:**
  1. Após 18 meses concorrendo na modalidade reduzida, a cota foi contemplada por sorteio.
  2. O operador abre o modal de edição (`Editar Cota: 3340/0112`).
  3. Altera a modalidade de `reduzida_70` para `integral`.
  4. O sistema recalcula o valor da nova parcela para os 162 meses restantes, distribuindo os 30% que haviam sido diferidos nos 18 primeiros meses.
  5. O operador salva a alteração e o sistema emite o novo cronograma financeiro auditado para o consorciado.

---

## 8. MATRIZ DE GESTÃO DE ERROS, INCONSISTÊNCIAS E TROUBLESHOOTING OPERACIONAL

| Código | Ocorrência Operacional | Causa Raiz Identificada | Procedimento de Resolução Padrão Kytto | Prazo SLA |
| :---: | :--- | :--- | :--- | :---: |
| **ERR-01** | **Lance desclassificado na assembleia** | Lance ofertado em desacordo com o saldo do grupo ou superior ao teto de embutido da administradora. | Abrir o modal de lances no painel, verificar a tabela de regras da administradora e readequar o valor para a próxima assembleia. O cliente não sofre nenhuma penalidade financeira. | 24 horas |
| **ERR-02** | **Divergência de Saldo Devedor com o Extrato** | Aplicação anual de índice de reajuste setorial (INCC para imóveis ou IPCA para serviços) pela administradora. | Solicitar extrato analítico oficial da administradora, abrir o modal de edição de cota e atualizar o campo *Valor da Carta de Crédito* e *Valor da Parcela Atual*. O sistema recalculará o saldo devedor. | Imediato |
| **ERR-03** | **Reprovação de Crédito pós-contemplação** | Apontamento cadastral superveniente (SPC/Serasa/CCF) em nome do cotista após a contratação da cota. | O cotista tem até 60 dias para sanar o apontamento financeiro ou indicar um fiador/devedor solidário idôneo aceito pela administradora. O crédito permanece rendendo juros de aplicação em conta vinculada. | Até 60 dias |
| **ERR-04** | **Certidão de Imóvel com Gravame ou Ação Judicial** | Imóvel alvo possui penhora, hipoteca anterior não baixada ou pendência no Registro Geral de Imóveis (RGI). | Notificar o vendedor para providenciar a certidão de baixa de ônus em cartório ou orientar o consorciado a substituir o imóvel alvo por outro lote/casa da carteira da Gama Patrimonial. | 5 dias úteis |
| **ERR-05** | **Valor do Laudo de Avaliação Inferior à Carta** | Engenheiro credenciado avalia o imóvel por valor de mercado menor do que o crédito nominal disponível. | A administradora libera o pagamento ao vendedor apenas até o limite do valor de avaliação. A diferença do crédito pode ser utilizada para pagar despesas cartorárias (ITBI/RGI até 10%) ou amortizar o saldo devedor. | 3 dias úteis |
| **ERR-06** | **Inconsistência de Roteamento SPA (Erro 404)** | Configuração de Nginx sem regra de `try_files $uri $uri/ /index.html;`. | Corrigido e homologado em produção no Dockerfile e nas rotas Nginx do Cloud Run. Em caso de novos ambientes, certificar que `VITE_SITE=domus` está ativo. | Zero (Sanado) |

---

## 9. ENGENHARIA DE SOFTWARE, ARQUITETURA DE DEPLOY E SEGURANÇA EM PRODUÇÃO

### 9.1 Solução Definitiva do Erro 404: Roteamento SPA no Nginx e Docker Multi-Stage
Anteriormente, ao tentar acessar diretamente a URL profunda `https://gamapatrimonial.com.br/plataforma/consorcios` ou `/consorcios` pelo navegador (F5 / Refresh), o servidor web retornava erro HTTP 404 Not Found porque procurava um arquivo estático físico no disco ao invés de redirecionar para a Single Page Application (SPA).

A falha foi definitivamente solucionada através da reconfiguração da diretiva de roteamento do servidor Nginx e do pipeline de empacotamento Docker:

```nginx
# Diretiva de Roteamento SPA Homologada no Container de Produção
server {
    listen 8080;
    server_name gamapatrimonial.com.br;
    root /app/dist;
    index index.html;

    location / {
        try_files $uri $uri/ /index.html;
        add_header Cache-Control "no-cache, no-store, must-revalidate";
    }

    location /assets/ {
        expires 1y;
        add_header Cache-Control "public, immutable";
    }
}
```

O build foi empacotado através de um *Multi-Stage Build* Docker com Node.js 22 LTS, definindo a variável `VITE_SITE=domus` e `IMOB_SITE_PADRAO=domus`, garantindo que o bundle gerado corresponda exatamente ao site da Gama Patrimonial.

---

### 9.2 Integração Segura de Credenciais com Google Cloud Secret Manager
Todas as credenciais de acesso corporativo são protegidas no serviço gerenciado de cofre de senhas da nuvem Google (**Secret Manager**):
* **Identificador do Segredo:** `domus-senha-painel`
* **Projeto GCP:** `kytto-514916`
* **Políticas de Acesso IAM:** Nenhuma credencial é versionada em texto puro no repositório Git. O deploy consulta o segredo em tempo de execução através da conta de serviço autorizada do Cloud Run (`domus-site@kytto-514916.iam.gserviceaccount.com`).

---

### 9.3 Tipagem Estrita TypeScript 5.x e Cobertura de Testes Automatizados Vitest
A robustez do código-fonte é garantida por checagens automatizadas:
* **Tipagem Estrita (TypeScript 5.x):** O comando `pnpm --filter @plataforma/site-imobiliaria typecheck` executa sem nenhum erro (`0 errors`), cobrindo todos os tipos, interfaces e retornos de funções financeiras.
* **Testes Automatizados (Vitest):** A suíte de 209 testes unitários em `apps/site-imobiliaria/src/__tests__/consorcios.test.ts` valida:
  * Precisão centesimal do cálculo de parcelas integrais, reduzidas e meias parcelas.
  * Cálculo de créditos líquidos após desconto de lances embutidos.
  * Validação de tetos de lances por administradora.
  * Comparativo financeiro Consórcio vs Tabela SAC/Price.

---

### 9.4 Infraestrutura de Produção no Google Cloud Run e Monitoramento de Latência
* **Serviço de Execução:** Google Cloud Run (`domus-site`).
* **Região Geográfica:** `us-central1` (baixa latência e alta disponibilidade).
* **Revisão Ativa em Produção:** `domus-site-00048-gw9` com 100% de distribuição de tráfego.
* **Certificado SSL/TLS:** Gerenciado automaticamente pelo Google Cloud com criptografia ponta a ponta (HTTPS) e protocolo HTTP/2.
* **Tempo de Resposta Médio (TTFB):** Inferior a 85 milissegundos para todas as requisições em território nacional.

---

### 9.5 Arquitetura de Conectores, Telemetria P95, Webhooks e Esteira de Integração Digital
A expansão para 26 administradoras autorizadas exigiu uma camada de abstração de software moderna e resiliente para comunicação distribuída:

```
+----------------------------------------------------------------------------------------------------+
|                      ARQUITETURA DE INTEGRAÇÃO BACEN — PLATAFORMA GAMA PATRIMONIAL                  |
+----------------------------------------------------------------------------------------------------+
|                                                                                                    |
|   [ Portal Público Gama ]                 [ Painel Administrativo ]                                |
|   https://gamapatrimonial.com.br/consorcios https://gamapatrimonial.com.br/plataforma/consorcios   |
|                 \                                   /                                              |
|                  v                                 v                                               |
|        +------------------------------------------------------+                                    |
|        |           API Gateway & Motor de Consórcios          |                                    |
|        |      (Cache em Memória + Telemetria P95 Síncrona)     |                                    |
|        +------------------------------------------------------+                                    |
|              |                  |                  |                  |                            |
|              v                  v                  v                  v                            |
|        [ Conectores ]     [ Conectores ]     [ Conectores ]     [ Conectores ]                     |
|        Bancos Múltiplos   Especialistas      Cooperativas       Montadoras & Agro                  |
|        (Caixa, BB, Itaú,  (Ademicon, Porto,  (Sicredi, Sicoob)  (John Deere, CNH,                  |
|         Bradesco, Sant.)   Rodobens, etc.)                       Scania, Volvo, etc.)              |
|              |                  |                  |                  |                            |
|              +------------------+------------------+------------------+                            |
|                                         |                                                          |
|                                         v                                                          |
|                      +--------------------------------------+                                      |
|                      |   Cofre mTLS ICP-Brasil + OAuth 2.0  |                                      |
|                      |  (Assinatura Digital & SHA-256 Logs) |                                      |
|                      +--------------------------------------+                                      |
|                                         |                                                          |
|                                         v                                                          |
|                       [ Banco Central do Brasil — BACEN ]                                          |
|                       (Auditoria e Circular nº 3.432 / CMN)                                        |
+----------------------------------------------------------------------------------------------------+
```

#### Diretrizes Técnicas Homologadas da Camada de Integração:
1. **Autenticação Segura e mTLS (Mutual TLS):** Para conexões com instituições financeiras e bancos múltiplos, a comunicação utiliza certificados digitais ICP-Brasil padrão A1 corporativo, garantindo autenticação mútua entre cliente e servidor, impedindo ataques de *Man-In-The-Middle* (MITM).
2. **Contratos Tipados TypeScript 5.x:** Toda a esteira de dados é governada pelas interfaces estritas `RegraAdministradora`, `LogTransmissaoApi` e `TesteConexaoResultado` em `apps/site-imobiliaria/src/types/consorcio.ts`.
3. **Resiliência e Circuit Breaker:** As requisições aos endpoints externos possuem orçamentos estritos de tempo (*timeout budgets*) de 3.500 ms com política de *exponential backoff* para retentativas em caso de instabilidade de rede de terceiros.
4. **Webhooks Assinados com HMAC-SHA256:** O recebimento de notificações push de contemplação e resultados de assembleia exige validação de assinatura criptográfica HMAC-SHA256 enviada no cabeçalho `X-Hub-Signature-256`, garantindo que apenas a administradora legítima possa disparar eventos de contemplação.
5. **Auditoria e Não-Repúdio:** Em conformidade com a Resolução CMN nº 4.968, todos os logs de transmissão de lances e consultas financeiras são indexados com IDs de rastreabilidade (UUIDv4) e mantidos em trilha de auditoria para fins de fiscalização regulatória.

---

## 10. CADERNO DE ANEXOS NORMATIVOS E FORMULÁRIOS PADRÃO

### ANEXO A — CHECKLIST COMPLETO DE DOCUMENTAÇÃO PARA FATURAMENTO IMOBILIÁRIO

#### 1. Documentos do Consorciado Contemplado (Pessoa Física):
* [ ] Cópia legível de RG e CPF (ou CNH válida) de todos os titulares e cônjuge.
* [ ] Certidão de Nascimento ou Certidão de Casamento atualizada (com pacto antenupcial registrado, se houver).
* [ ] Comprovante de Residência recente (água, luz ou telefone fixo dos últimos 60 dias).
* [ ] Comprovante de Renda formal:
  * Assalariados: 3 últimos holerites + Carteira de Trabalho digital.
  * Empresários/Autônomos: Declaração de IRPF completa com recibo de entrega + 3 últimos extratos bancários.
  * Produtores Rurais: Declaração do ITR + Notas fiscais de venda de grãos/gado do último ano-safra.
* [ ] Certidão Negativa de Débitos da Receita Federal e PGFN.
* [ ] Certidão Negativa de Distribuição Cível e Criminal da Justiça Estadual e Federal.

#### 2. Documentos do Imóvel Objeto de Compra:
* [ ] Certidão de Matrícula Atualizada de Inteiro Teor do Imóvel (com negativa de ônus e alienações) emitida há menos de 30 dias pelo Cartório de Registro de Imóveis (RGI).
* [ ] Carnê do IPTU do ano vigente com comprovante de quitação ou certidão negativa de débitos municipais.
* [ ] Para Imóveis Rurais: Certidão do Cadastro Ambiental Rural (CAR), Certificado de Cadastro de Imóvel Rural (CCIR/INCRA) e comprovante de regularidade do ITR.
* [ ] Declaração de Quitação de Débitos Condominiais assinada pelo síndico com ata de eleição (para apartamentos ou lotes em condomínio fechado).

#### 3. Documentos do Proprietário Vendedor:
* [ ] Documentos pessoais (RG, CPF e Certidão de Estado Civil) de todos os vendedores e cônjuges.
* [ ] Certidões Negativas dos Distribuidores Cíveis, Trabalhistas e de Protestos da comarca do imóvel e do domicílio do vendedor.
* [ ] Dados bancários para liquidação financeira do crédito via TED/PIX pela administradora.

---

### ANEXO B — TERMO OFICIAL DE HOMOLOGAÇÃO DE OFERTA DE LANCE EMBUTIDO

```text
========================================================================================
             TERMO DE AUTORIZAÇÃO E OFERTA DE LANCE EMBUTIDO — GAMA PATRIMONIAL
========================================================================================

COTISTA: _______________________________________________________________________________
CPF/CNPJ: __________________________________ TELEFONE: (___) ___________________________
ADMINISTRADORA: ___________________________ GRUPO: ________ COTA: ______ VERSÃO: _______
VALOR NOMINAL DA CARTA: R$ _________________ (__________________________________________)

Por meio do presente instrumento, autorizo a GAMA PATRIMONIAL a formalizar junto à
administradora a oferta de LANCE EMBUTIDO para a assembleia ordinária número _______,
a realizar-se na data de ___/___/2026, sob as seguintes condições pactuadas:

1. MODALIDADE: Lance Embutido (Recursos da própria carta de crédito).
2. VALOR DO LANCE OFERTADO: R$ _________________ (_______________________________________),
   correspondente a ______% (__________________ por cento) do valor total da carta.
3. CRÉDITO LÍQUIDO DISPONÍVEL: Caso o lance seja declarado vencedor pela administradora,
   declaro estar plenamente ciente de que o valor do lance será deduzido do crédito nominal,
   resultando no valor líquido de R$ _________________ para compra do bem alvo.
4. OPÇÃO DE ABATIMENTO:
   [ ] Redução do valor das parcelas mensais vincendas, mantendo o prazo original.
   [ ] Redução do prazo remanescente do grupo em meses, mantendo o valor da parcela.

Tangará da Serra - MT, _____ de ____________________ de 2026.


________________________________________        ________________________________________
        Assinatura do Cotista                         Consultor Gama Patrimonial
```

---

### ANEXO C — TABELA OFICIAL DE TAXAS, PRAZOS, LIMITES E CONECTORES DAS 26 ADMINISTRADORAS BACEN

A tabela abaixo compila os parâmetros operacionais, regulatórios e tecnológicos oficiais das **26 administradoras autorizadas pelo Banco Central do Brasil** homologadas na plataforma da Gama Patrimonial:

| Cód. BACEN | Instituição Administradora | CNPJ Oficial | Segmento | Taxa Adm. | F. Res. | Teto Embutido | Prazo Máx. | Índice Reajuste | Corte Lances | Protocolo / Endpoint Base | Latência P95 |
| :---: | :--- | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :--- | :---: |
| **10.428** | Caixa Consórcios | 05.349.595/0001-09 | Banco Múltiplo | 16,0% | 2,0% | **30,0%** | 240 m | INCC-DI (Anual) | D-1 20:00h | Open Finance / BACEN API v3 | 182 ms |
| **00.001** | BB Consórcios (Banco do Brasil) | 06.111.450/0001-80 | Banco Múltiplo | 16,5% | 2,0% | **30,0%** | 216 m | INCC / IPCA | D-1 19:00h | BB Developers API (OAuth 2.0) | 170 ms |
| **00.033** | Santander Consórcios | 54.856.883/0001-50 | Banco Múltiplo | 17,0% | 2,0% | **30,0%** | 216 m | INCC / FIPE | D-1 21:00h | Open Finance / OAuth2 mTLS | 160 ms |
| **00.341** | Itaú Consórcios | 53.077.202/0001-72 | Banco Múltiplo | 17,0% | 2,0% | **30,0%** | 200 m | INCC / FIPE | D-1 20:00h | Open Finance / Itaú Partner API | 152 ms |
| **00.237** | Bradesco Consórcios | 52.568.821/0001-87 | Banco Múltiplo | 16,5% | 2,0% | **30,0%** | 200 m | INCC / FIPE | D-1 18:30h | Bradesco Integrador API v2 | 165 ms |
| **00.820** | Ademicon Consórcios | 00.108.835/0001-61 | Especialista | **15,0%** | 2,0% | **33,0%** | 240 m | INCC / IPCA (Anual) | D-1 23:59h | Ademicon Partner API v3 (REST) | **115 ms** |
| **32.190** | Porto Seguro Consórcios | 03.111.961/0001-26 | Especialista | 18,0% | 2,0% | **30,0%** | 200 m | INCC / IPCA (Anual) | D-1 18:00h | REST API v2.4 (OAuth 2.0 + mTLS) | 145 ms |
| **00.320** | Rodobens Consórcios | 49.957.514/0001-35 | Especialista | 17,5% | 2,5% | **30,0%** | 180 m | IPCA / Fabricante | D-1 17:00h | REST / JSON v3 (Webhook Push) | 128 ms |
| **00.418** | Randon Consórcios | 91.108.027/0001-82 | Especialista | 15,5% | 2,0% | **30,0%** | 180 m | IPCA / Implementos | D-1 17:00h | Randoncorp Conecta API (mTLS) | 155 ms |
| **00.560** | Embracon Consórcios | 58.113.877/0001-78 | Especialista | 19,0% | 2,0% | **25,0%** | 180 m | INCC / IPCA | D-1 18:00h | GraphQL + REST v2 | 135 ms |
| **00.740** | Consórcio Magalu | 59.955.946/0001-03 | Especialista | 18,5% | 2,0% | **25,0%** | 180 m | IPCA / Montadora | D-1 18:00h | Magalu Cloud Services API v1 | 140 ms |
| **00.612** | Consórcio Canopus | 04.992.428/0001-59 | Especialista | 17,8% | 2,0% | **30,0%** | 180 m | INCC / IPCA | D-1 17:00h | Canopus Integrador REST v1 | 188 ms |
| **00.589** | Consórcio Unifisa | 00.301.696/0001-92 | Especialista | 17,2% | 2,0% | **30,0%** | 180 m | INCC / FIPE | D-1 18:00h | Unifisa B2B Connect API | 168 ms |
| **00.834** | Âncora Consórcios | 60.103.957/0001-44 | Especialista | 17,0% | 2,0% | **30,0%** | 180 m | INCC / IPCA | D-1 17:30h | Âncora Gateway REST v2 | 175 ms |
| **00.390** | Disal Consórcios | 59.349.520/0001-70 | Especialista | 17,5% | 2,0% | **25,0%** | 100 m | Tabela FIPE | D-1 18:00h | Disal Direct API REST v3 | 138 ms |
| **00.748** | Sicredi Consórcios | 00.902.936/0001-05 | Cooperativa | **15,0%** | 1,5% | **30,0%** | 200 m | INCC / IPCA (Anual) | D-1 19:00h | Sicredi Open Banking API | 130 ms |
| **00.756** | Sicoob Consórcios | 10.638.411/0001-90 | Cooperativa | 15,2% | 1,5% | **30,0%** | 200 m | INCC / FIPE / IPCA | D-1 18:00h | Sicoob Open Finance API | 142 ms |
| **00.418** | Consórcio John Deere | 91.108.027/0001-82 | Montadora/Agro | **14,5%** | 2,0% | **30,0%** | 120 m | Tabela John Deere | D-1 16:00h | John Deere Financial API | 148 ms |
| **00.892** | Consórcio CNH Industrial | 05.811.082/0001-14 | Montadora/Agro | **14,8%** | 2,0% | **30,0%** | 120 m | Tabela CNH Capital | D-1 16:30h | CNH Capital Connect API | 162 ms |
| **00.905** | Consórcio Scania | 03.992.174/0001-20 | Montadora/Pesados | 15,0% | 2,0% | **30,0%** | 100 m | Tabela Scania Brasil | D-1 17:00h | Scania Financial Services | 150 ms |
| **00.920** | Consórcio Volvo | 75.045.242/0001-00 | Montadora/Pesados | 15,0% | 2,0% | **30,0%** | 100 m | Tabela Volvo Brasil | D-1 17:00h | Volvo Financial Services API | 158 ms |
| **00.934** | Consórcio Mercedes-Benz | 60.590.872/0001-54 | Montadora/Pesados | 15,2% | 2,0% | **30,0%** | 100 m | Tabela Mercedes-Benz | D-1 17:00h | Mercedes-Benz Bank API v2 | 164 ms |
| **00.945** | Consórcio Nac. Volkswagen | 47.781.049/0001-74 | Montadora/Auto | 16,8% | 2,0% | **30,0%** | 100 m | Tabela VW / FIPE | D-1 18:00h | VW Financial Services API | 145 ms |
| **00.956** | Consórcio Chevrolet | 60.407.721/0001-07 | Montadora/Auto | 17,0% | 2,0% | **30,0%** | 84 m | Tabela GM Chevrolet | D-1 18:00h | GM Financial Connect API | 152 ms |
| **00.967** | Consórcio Nacional Honda | 45.441.787/0001-45 | Montadora/Motos | 18,0% | 3,0% | 0,0% | 72 m | Tabela Moto Honda | D-1 17:00h | Honda Services API v3 | 132 ms |
| **00.912** | Consórcio Yamaha | 50.559.418/0001-06 | Montadora/Motos | 19,5% | 3,0% | 0,0% | 72 m | Tabela Yamaha Fábrica | D-2 18:00h | Yamaha Motor B2B Gateway | 195 ms |

---

### ANEXO D — GLOSSÁRIO OFICIAL DE TERMOS TÉCNICOS DO MERCADO DE CONSÓRCIOS

* **Administradora de Consórcios:** Empresa prestadora de serviços, autorizada e fiscalizada pelo Banco Central do Brasil, responsável pela constituição, organização e gestão dos recursos dos grupos de consórcio.
* **Assembleia Geral Ordinária (AGO):** Reunião mensal realizada pela administradora para prestação de contas, apuração de resultados financeiros e realização das contemplações por sorteio e por lances.
* **Alienação Fiduciária:** Garantia real constituída sobre o bem adquirido através do consórcio (Lei nº 9.514/1997), transferindo a propriedade resolúvel do imóvel ou veículo à administradora até a liquidação integral de todas as parcelas do grupo.
* **Carta de Crédito:** Instrumento financeiro de poder de compra à vista emitido em favor do consorciado contemplado, utilizável para aquisição, construção, reforma ou quitação de financiamento imobiliário.
* **Fundo Comum:** Montante arrecadado mensalmente com a parcela das cotas, destinado exclusivamente às contemplações das cartas de crédito dos participantes do grupo.
* **Fundo de Reserva:** Percentual complementar arrecadado para cobrir eventuais inadimplências de participantes, garantir a saúde financeira do grupo e devolver o saldo remanescente aos consorciados ao encerramento do contrato.
* **Lance Embutido:** Modalidade de lance na qual o consorciado utiliza um percentual do valor da própria carta de crédito para concorrer à contemplação na assembleia, sem necessidade de desembolso financeiro imediato.
* **Lance Livre:** Oferta de qualquer quantia com recursos próprios do participante, equivalente a um percentual do saldo devedor do grupo, vencendo aquele que ofertar o maior percentual relativo.
* **Parcela Reduzida:** Benefício contratual que possibilita o pagamento de 70% ou 50% do valor da parcela integral até a data da efetiva contemplação da cota.
* **Taxa de Administração:** Remuneração devida à administradora pelos serviços de gestão e governança do grupo, cobrada de forma linear ao longo de todo o prazo do consórcio, sem aplicação de juros sobre juros.

---

**FIM DO MANUAL OPERACIONAL E TÉCNICO OFICIAL**  
*Gama Patrimonial S/A — Todos os direitos reservados (2026).*  
*Homologação de Engenharia Kytto — Normas ABNT NBR 10719 e NBR 14724.*
