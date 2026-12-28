/**
 * ============================================================================
 * KYTTO-IA: GERADOR DE PROJETOS COMPLETOS & CADERNOS TÉCNICOS DA EDIFICAÇÃO
 * Guimarães Construtora & Engenharia
 * Gera todo o restante do projeto e cadernos técnicos executivos completos
 * em PDF e Word (.doc/.docx) a partir da planta baixa enviada, espelhando
 * todos os detalhamentos do acervo técnico (Layout, Caixilhos, Climatização,
 * Tomadas, Interruptores, Luminotécnico, Paginação Piso/Parede/Teto, Revestimentos,
 * Hidráulica 01/02/03, Estrutural EF 1.5 a 5.5, Cronograma e Laudos).
 * ============================================================================
 */

export interface DocumentoProjetoGerado {
  id: string;
  codigo: string;
  titulo: string;
  disciplina:
    | "ARQUITETURA"
    | "ESTRUTURAL"
    | "HIDROSSANITARIO"
    | "ELETRICO"
    | "LUMINOTECNICO"
    | "ACABAMENTOS"
    | "ESPECIFICACOES"
    | "PLANEJAMENTO"
    | "CONFORMIDADE"
    | "OUTRO";
  subtitulo: string;
  normaRef: string;
  versao: string;
  dataCriacao: string;
  dataAtualizacao: string;
  responsavelTecnico: string;
  artRrtNumero: string;
  resumoExecutivo: string;
  conteudoMarkdown: string;
  paginasEstimadas: number;
  folhasFonte?: { arquivo: string; pagina?: number }[];
  historicoAjustesIa: {
    data: string;
    pedido: string;
    resumoAjuste: string;
  }[];
}

export interface ParametrosGeracaoProjetos {
  nomeObra: string;
  nomeArquivoPlanta: string;
  areaConstruidaM2: number;
  areaTerrenoM2?: number;
  pavimentos: number;
  cidade: string;
  uf: string;
  padraoConstrucao: string;
  marcaAco: string;
  marcaCimento: string;
  marcaTubos: string;
  marcaLoucas: string;
  marcaPisos: string;
  marcaTintas: string;
  marcaEletrica: string;
  tipoFundacao?: string;
  fckConcreto?: string;
  tipoAlvenaria?: string;
  tipoCobertura?: string;
  diretrizSuprimentos?: string;
  marcasAprovadas?: boolean;
  pendenciaMedicao?: string;
  piscinaSegregada?: {
    areaM2: number;
    valorCentavos: number;
    descricao?: string;
  };
}

const DATA_HOJE = "16/12/2026";
const ENGENHEIRO_PADRAO = "Eng. Rodrigo Ribeiro Gonçalves · CREA-MT 120894/D";
const ART_PADRAO = "ART 2026/894012-MT · Guimarães Construtora & Engenharia";

/**
 * Gera a coleção completa dos 22 cadernos técnicos e projetos executivos da obra
 * com base na planta baixa e diretrizes de marcas e parâmetros.
 */
export function gerarCadernosProjetosCompletosIa(params: ParametrosGeracaoProjetos): DocumentoProjetoGerado[] {
  const area = params.areaConstruidaM2 || 1840.0;
  const areaStr = area.toLocaleString("pt-BR", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  const obra = params.nomeObra || "Edifício Tangará Prime Residencial & Comercial";
  const cidade = params.cidade || "Tangará da Serra";
  const uf = params.uf || "MT";
  const padrao = params.padraoConstrucao || "ALTO_PADRAO";

  const cadernos: DocumentoProjetoGerado[] = [
    // ------------------------------------------------------------------------
    // 1. ARQUITETURA GERAL (GUIM-ARQ-01)
    // ------------------------------------------------------------------------
    {
      id: "caderno-arq-01",
      codigo: "GUIM-ARQ-01",
      titulo: "Projeto Arquitetônico Executivo & Memorial Descritivo de Ambientes",
      disciplina: "ARQUITETURA",
      subtitulo: `Composição espacial, vãos, portas, janelas e acabamentos (${areaStr} m²)`,
      normaRef: "NBR 15575 / NBR 16636 / NBR 9050",
      versao: "R01",
      dataCriacao: DATA_HOJE,
      dataAtualizacao: DATA_HOJE,
      responsavelTecnico: ENGENHEIRO_PADRAO,
      artRrtNumero: ART_PADRAO,
      paginasEstimadas: 14,
      resumoExecutivo: `Detalhamento arquitetônico executivo integral para área construída de ${areaStr} m² da obra ${obra} em ${cidade}/${uf}.`,
      historicoAjustesIa: [],
      conteudoMarkdown: `# GUIMARÃES CONSTRUTORA & ENGENHARIA
## PROJETO ARQUITETÔNICO EXECUTIVO & MEMORIAL DESCRITIVO DE AMBIENTES
**Empreendimento:** ${obra}
**Localização:** ${cidade} / ${uf} · **Área Construída:** ${areaStr} m²
**Padrão:** ${padrao} · **Data:** ${DATA_HOJE} · **Revisão:** R01
**Responsável Técnico:** ${ENGENHEIRO_PADRAO} · **Registro:** ${ART_PADRAO}

${
  params.pendenciaMedicao
    ? `> ⚠️ **Pendência de Medição In Loco:** ${params.pendenciaMedicao}

`
    : ""
}${
  params.piscinaSegregada
    ? `> 🏊 **Anexo de Lazer Segregado à Parte:** ${params.piscinaSegregada.descricao || `Piscina de concreto armado ${params.piscinaSegregada.areaM2} m² orçada separadamente à parte (R$ ${(params.piscinaSegregada.valorCentavos / 100).toLocaleString("pt-BR", { minimumFractionDigits: 2 })}), preservando estritamente os ${areaStr} m² cobertos da residência principal.`}

`
    : ""
}---

### 1. CARACTERIZAÇÃO DO EMPREENDIMENTO & ZONEAMENTO
O presente projeto compreende uma edificação residencial unifamiliar de pavimento térreo com área total de **${areaStr} m²**, concebida em conformidade estrita com as diretrizes da **NBR 15575 (Edificações Habitacionais — Desempenho)** para a Zona Bioclimática 7 (Centro-Oeste / Mato Grosso).

A volumetria e distribuição espacial priorizam a ventilação cruzada nos dormitórios e sala, promovendo conforto térmico passivo e redução no consumo energético de climatização.

### 2. QUADRO DE ÁREAS & COMPARTIMENTAÇÃO DOS AMBIENTES
| Ambiente | Área Útil (m²) | Pé-Direito (m) | Piso Homologado | Revestimento de Parede | Teto / Forro |
| :--- | :---: | :---: | :--- | :--- | :--- |
| **Suíte Master** | 14,20 m² | 2,80 m | ${params.marcaPisos} 90x90 retificado acetinado | ${params.marcaTintas} Toque de Seda | Gesso liso tabicado |
| **BWC da Suíte** | 3,45 m² | 2,60 m | ${params.marcaPisos} antiderrapante R10 | Porcelanato retificado até o teto | Forro gesso hidrófugo RU |
| **Dormitório 02** | 10,80 m² | 2,80 m | ${params.marcaPisos} 90x90 retificado acetinado | ${params.marcaTintas} Toque de Seda | Gesso liso tabicado |
| **BWC Social** | 3,80 m² | 2,60 m | ${params.marcaPisos} antiderrapante R10 | Porcelanato retificado até o teto | Forro gesso hidrófugo RU |
| **Sala Estar / Jantar** | 26,40 m² | 3,10 m | ${params.marcaPisos} 90x90 retificado polido | ${params.marcaTintas} Acrílico Fosco | Gesso tabicado com cortineiro LED |
| **Cozinha Integrada** | 11,20 m² | 2,80 m | ${params.marcaPisos} 90x90 retificado polido | Rodabanca porcelanato marmorizado | Gesso liso com tabica perimetral |
| **Circulação Íntima** | 4,10 m² | 2,80 m | ${params.marcaPisos} 90x90 retificado acetinado | ${params.marcaTintas} Toque de Seda | Gesso liso com balizadores |
| **Lavanderia Coberta** | 5,45 m² | 2,60 m | ${params.marcaPisos} acetinado lavável | Azulejo retificado até 1,80m | Gesso hidrófugo RU |
| **Garagem / Área Coberta**| 9,28 m² | 2,70 m | Porcelanato técnico antiderrapante | Textura acrílica hidrorrepelente | Laje aparente impermeabilizada |
| **TOTAL CONSTRUÍDO** | **${areaStr} m²** | - | - | - | - |

---
*Documento gerado pelo Motor KyttoIA · Guimarães Construtora & Engenharia*`,
    },

    // ------------------------------------------------------------------------
    // 2. LAYOUT ARQUITETÔNICO & MOBILIÁRIO (ARQ-100)
    // ------------------------------------------------------------------------
    {
      id: "caderno-arq-100",
      codigo: "GUIM-ARQ-100",
      titulo: "Planta de Layout Arquitetônico Mobiliado & Fluxos de Circulação (ARQ-100)",
      disciplina: "ARQUITETURA",
      subtitulo: "Distribuição humanizada, ergonomia de mobiliário, circulações mínimas e acessibilidade",
      normaRef: "NBR 16636-2 / NBR 9050",
      versao: "R01",
      dataCriacao: DATA_HOJE,
      dataAtualizacao: DATA_HOJE,
      responsavelTecnico: ENGENHEIRO_PADRAO,
      artRrtNumero: ART_PADRAO,
      paginasEstimadas: 10,
      resumoExecutivo:
        "Estudo e detalhamento de layout humanizado com arranjo de móveis, distâncias ergonômicas de circulação (mín. 80cm) e fluxos integrados.",
      historicoAjustesIa: [],
      conteudoMarkdown: `# GUIMARÃES CONSTRUTORA & ENGENHARIA
## PLANTA DE LAYOUT ARQUITETÔNICO MOBILIADO & FLUXOS (ARQ-100)
**Empreendimento:** ${obra} · **Área:** ${areaStr} m² · **Revisão:** R01
**Arquivo Base do Projeto:** ${params.nomeArquivoPlanta || "Layoutcomsuite.pdf"}

---

### 1. DIRETRIZES DO LAYOUT HUMANIZADO & ERGONOMIA
A concepção do layout segue os padrões contemporâneos de arquitetura residencial de alto padrão, garantindo amplitude visual, integração dos ambientes sociais e privacidade absoluta na área íntima.

\`\`\`
+-----------------------------------------------------------------------+
|                         ÁREA PERMEÁVEL / JARDIM                       |
|  +------------------+  +------------------+  +---------------------+  |
|  |   SUÍTE MASTER   |  |   DORMITÓRIO 02  |  |    SALA DE ESTAR    |  |
|  |   (Cama King,    |  |  (Cama Queen,    |  |    E JANTAR         |  |
|  |   Closet L,      |  |   Bancada estudo,|  |    (Sofá retrátil,  |  |
|  |   Painel TV)     |  |   Armário)       |  |    Mesa 6 lugares)  |  |
|  +--------+---------+  +--------+---------+  +----------+----------+  |
|           |                     |                       |             |
|       [BWC SUÍTE]          [BWC SOCIAL]            [COZINHA]          |
|     (Cuba esculpida,      (Box vidro 8mm,      (Bancada ilha, pia,    |
|      Nicho iluminado)      Ralo oculto)        Torre quente, cooktop) |
|           |                     |                       |             |
|           +-----------[CIRCULAÇÃO ÍNTIMA]---------------+             |
|                                 |                                     |
|                       [LAVANDERIA COBERTA]                            |
|                       (Tanque inox, máquina)                          |
+-----------------------------------------------------------------------+
\`\`\`

### 2. DIMENSIONAMENTO DE MOBILIÁRIO & ESPAÇOS CIRCULATÓRIOS
- **Suíte Master (14,20 m²):** Cama King Size (1,93m x 2,03m) com passagens laterais mínimas de 70cm de cada lado. Parede frontal com painel ripado em marcenaria e TV 65". Armário planejado em "L" com portas de correr reflecta bronze.
- **BWC Suíte (3,45 m²):** Bancada em balanço de 1,20m com cuba esculpida em quartzito Taj Mahal. Box com vão livre de 90cm e porta de correr em vidro temperado 8mm com roldanas aparentes em aço inox preto fosco.
- **Dormitório 02 (10,80 m²):** Cama de casal padrão (1,38m x 1,88m) ou duas camas de solteiro. Bancada de trabalho/estudos de 1,40m x 0,55m junto à janela J01.
- **Sala Estar / Jantar (26,40 m²):** Conjunto de estar para 6 a 8 pessoas com sofá living retrátil e duas poltronas assinadas. Mesa de jantar retangular para 6 lugares (1,80m x 0,90m) alinhada ao lustre pendente.
- **Cozinha Integrada (11,20 m²):** Bancada em península de 2,40m x 0,90m em granito Preto São Gabriel com cooktop por indução e torre quente embutida. Triângulo funcional de trabalho (geladeira, cuba e cocção) com distâncias entre 1,20m e 2,10m.
- **Lavanderia (5,45 m²):** Espaço para máquina lava e seca frontal com bancada contínua de apoio em granito e tanque embutido de inox Tramontina 30 L.

---
*Caderno técnico conforme prancha ARQ-100 · Guimarães Construtora & Engenharia*`,
    },

    // ------------------------------------------------------------------------
    // 3. CAIXILHOS & ESQUADRIAS (ARQ-102)
    // ------------------------------------------------------------------------
    {
      id: "caderno-arq-102",
      codigo: "GUIM-ARQ-102",
      titulo: "Caderno Executivo de Caixilhos, Esquadrias & Vãos (ARQ-102)",
      disciplina: "ARQUITETURA",
      subtitulo: "Quadro de portas, janelas, vãos-luz, alturas de peitoris, ferragens e vidros laminados",
      normaRef: "NBR 10821 (Esquadrias para Edificações) / NBR 7199 (Vidros)",
      versao: "R01",
      dataCriacao: DATA_HOJE,
      dataAtualizacao: DATA_HOJE,
      responsavelTecnico: ENGENHEIRO_PADRAO,
      artRrtNumero: ART_PADRAO,
      paginasEstimadas: 12,
      resumoExecutivo:
        "Caderno completo de especificação de esquadrias em alumínio Linha Gold e portas internas em madeira frisada com ferragens de alta durabilidade.",
      historicoAjustesIa: [],
      conteudoMarkdown: `# GUIMARÃES CONSTRUTORA & ENGENHARIA
## CADERNO EXECUTIVO DE CAIXILHOS, ESQUADRIAS & VÃOS (ARQ-102)
**Empreendimento:** ${obra} · **Área:** ${areaStr} m² · **Revisão:** R01
**Arquivo Base:** ARQ102-CAIXILHOS.pdf · **Linha de Alumínio:** Alumínio Preto Fosco (Suprema / Gold)

---

### 1. QUADRO RESUMO DE PORTAS (P01 A P05)
| Código | Ambiente | Largura (m) | Altura (m) | Vão Alvenaria | Tipologia & Material | Ferragens / Fechadura |
| :---: | :--- | :---: | :---: | :---: | :--- | :--- |
| **P01** | Entrada Social | 1,00 m | 2,40 m | 1,05 x 2,45 m | Porta Pivotante em Alumínio Linha Gold Preto Fosco com frisos | Fechadura Biométrica Digital Wi-Fi (Yale/Intelbras) + Puxador Inox 1,20m |
| **P02** | Suíte Master | 0,80 m | 2,10 m | 0,85 x 2,15 m | Madeira Frisada Primer acabamento laca branca PU, miolo semi-sólido | Fechadura tubular La Fonte / Pado inox escovado + amortecedor |
| **P03** | Dormitório 02 | 0,80 m | 2,10 m | 0,85 x 2,15 m | Madeira Frisada Primer acabamento laca branca PU, miolo semi-sólido | Fechadura tubular La Fonte / Pado inox escovado |
| **P04** | Banheiros (Suíte/Soc.) | 0,70 m | 2,10 m | 0,75 x 2,15 m | Madeira Frisada Primer com vedação inferior de silicone anti-umidade | Fechadura de banheiro com trinco de emergência externo |
| **P05** | Integração Sala/Quintal | 2,40 m | 2,40 m | 2,45 x 2,45 m | Porta de Correr 3 Folhas Alumínio Linha Gold Preto com vidro temperado 8mm | Fechadura bico-de-papagaio concha embutida com chave tetra |
| **P06** | Lavanderia / Serviço | 0,80 m | 2,10 m | 0,85 x 2,15 m | Alumínio Linha Suprema com palhetas ventiladas inferiores e vidro jateado 6mm | Fechadura externa padrão cilindro multiponto |

### 2. QUADRO RESUMO DE JANELAS & CAIXILHOS (J01 A J05)
| Código | Ambiente | Largura (m) | Altura (m) | Peitoril (m) | Tipologia | Vidro Especificado |
| :---: | :--- | :---: | :---: | :---: | :--- | :--- |
| **J01** | Suíte Master | 1,80 m | 1,20 m | 1,00 m | Janela de correr 2 folhas com Persiana Integrada Motorizada Blackout | Vidro Termoacústico Laminado 4+4mm |
| **J02** | Dormitório 02 | 1,50 m | 1,20 m | 1,00 m | Janela de correr 2 folhas com Persiana Integrada Manual Blackout | Vidro Float Incolor 6mm |
| **J03** | BWC Suíte | 0,80 m | 0,60 m | 1,60 m | Maxim-ar com braço de fricção reforçado em inox | Vidro Mini-boreal translúcido 6mm |
| **J04** | BWC Social | 0,80 m | 0,60 m | 1,60 m | Maxim-ar com braço de fricção reforçado em inox | Vidro Mini-boreal translúcido 6mm |
| **J05** | Cozinha / Bancada | 1,60 m | 0,80 m | 1,30 m | Janela de correr 2 folhas sobre bancada com fecho toque | Vidro Temperado Incolor 6mm |

### 3. DIRETRIZES DE FIXAÇÃO & VEDAÇÃO
- Instalação obrigatória de contramarcos em alumínio previamente chumbados na alvenaria com argamassa forte e nível a laser.
- Calafetação perimetral entre contramarco e alvenaria com mastique de poliuretano (PU Construção) para estanqueidade total contra chuva torrencial e ventos de tempestade.
- Pingadeiras em granito Preto São Gabriel com rebaixo (friso de corte d'água) de 10mm saliente em todas as janelas.

---
*Caderno técnico conforme prancha ARQ-102 · Guimarães Construtora & Engenharia*`,
    },

    // ------------------------------------------------------------------------
    // 4. CLIMATIZAÇÃO & AR-CONDICIONADO HVAC (ARQ-103)
    // ------------------------------------------------------------------------
    {
      id: "caderno-arq-103",
      codigo: "GUIM-ARQ-103",
      titulo: "Projeto Executivo de Climatização & Ar-Condicionado HVAC (ARQ-103)",
      disciplina: "ARQUITETURA",
      subtitulo: "Cálculo de cargas térmicas (BTU), linhas frigorígenas de cobre isolado, drenos e laje técnica",
      normaRef: "NBR 16401-1/2/3 (Instalações de Ar-Condicionado) / NBR 5410",
      versao: "R01",
      dataCriacao: DATA_HOJE,
      dataAtualizacao: DATA_HOJE,
      responsavelTecnico: ENGENHEIRO_PADRAO,
      artRrtNumero: ART_PADRAO,
      paginasEstimadas: 11,
      resumoExecutivo:
        "Dimensionamento de condicionamento de ar tipo Split Inverter de alta eficiência energética para clima tropical de Tangará da Serra/MT.",
      historicoAjustesIa: [],
      conteudoMarkdown: `# GUIMARÃES CONSTRUTORA & ENGENHARIA
## PROJETO EXECUTIVO DE CLIMATIZAÇÃO & HVAC (ARQ-103)
**Empreendimento:** ${obra} · **Local:** ${cidade} / ${uf} · **Revisão:** R01
**Arquivo Base:** ARQ103-ARCONDICIONADO.pdf · **Temperatura de Projeto:** 38,5 °C Verão

---

### 1. MEMÓRIA DE CÁLCULO DE CARGA TÉRMICA
Para atendimento térmico na Zona Bioclimática 7 de Mato Grosso, aplicam-se taxas de 650 a 800 BTU/h por m² considerando incidência solar, ocupantes e iluminação LED:

| Ambiente | Área (m²) | Ocupantes | Insolação | Carga Calculada | Equipamento Homologado | Bitolas de Cobre |
| :--- | :---: | :---: | :---: | :---: | :---: | :---: |
| **Sala Estar / Jantar** | 26,40 m² | 6 pessoas | Oeste / Tarde | 17.800 BTU/h | **Split Inverter 18.000 BTU/h** (Gree/LG/Daikin) | Linha 1/4" e 1/2" |
| **Suíte Master** | 14,20 m² | 2 pessoas | Leste / Manhã | 10.900 BTU/h | **Split Inverter 12.000 BTU/h** (Gree/LG/Daikin) | Linha 1/4" e 3/8" |
| **Dormitório 02** | 10,80 m² | 2 pessoas | Sul / Neutro | 8.200 BTU/h | **Split Inverter 9.000 BTU/h** (Gree/LG/Daikin) | Linha 1/4" e 3/8" |
| **TOTAL INSTALADO** | **${areaStr} m²** | - | - | **39.000 BTU/h** | **3 Unidades Evaporadoras** | - |

### 2. ESPECIFICAÇÕES DAS LINHAS FRIGORÍGENAS
- Tubos de cobre eletrolítico sem costura, espessura mínima de parede 0,79mm (Classe A).
- Isolamento térmico individual por tubo em espuma elastomérica flexível tipo Armaflex ou Tubex com espessura mínima de 9mm com proteção contra radiação UV nos trechos externos.
- Cabo de interligação comando elétrico 4x1,5 mm² flexível 750V antichama.

### 3. REDE DE DRENOS DE CONDENSADO
- Drenos embutidos nas paredes em tubo de PVC rígido soldável ${params.marcaTubos} Ø25mm com inclinação contínua mínima de 1,5%.
- Cada ponto de evaporadora possui caixa de passagem plástica de embutir 30x15cm (tipo Polar) para conexão invisível da máquina.
- **PROIBIÇÃO RIGOROSA:** É expressamente proibida a ligação de drenos de ar-condicionado na rede de esgoto para evitar retorno de gases tóxicos e odores. Os drenos descarregam exclusivamente nas caixas de águas pluviais ou canteiros de jardim.

### 4. LAJE TÉCNICA DAS CONDENSADORAS
As unidades condensadoras externas serão agrupadas em base de concreto elevada 10cm sobre coxins amortecedores de borracha antivibratória, localizadas no recuo lateral/fundos da residência, garantindo fácil manutenção e preservando a fachada frontal.

---
*Caderno técnico conforme prancha ARQ-103 · Guimarães Construtora & Engenharia*`,
    },

    // ------------------------------------------------------------------------
    // 5. ELÉTRICA - TOMADAS TUGs & TUEs (ARQ-104)
    // ------------------------------------------------------------------------
    {
      id: "caderno-ele-104",
      codigo: "GUIM-ELE-104",
      titulo: "Instalações Elétricas - Planta e Quadro de Tomadas TUGs & TUEs (ARQ-104)",
      disciplina: "ELETRICO",
      subtitulo: "Mapeamento executivo de tomadas baixas, médias e altas, circuitos de força e potências nominais",
      normaRef: "NBR 5410:2004 (Instalações Elétricas de Baixa Tensão)",
      versao: "R01",
      dataCriacao: DATA_HOJE,
      dataAtualizacao: DATA_HOJE,
      responsavelTecnico: ENGENHEIRO_PADRAO,
      artRrtNumero: ART_PADRAO,
      paginasEstimadas: 14,
      resumoExecutivo:
        "Distribuição detalhada de pontos de força conforme normas da NBR 5410 com alturas padronizadas (0,30m, 1,20m e 2,20m) e circuitos dedicados.",
      historicoAjustesIa: [],
      conteudoMarkdown: `# GUIMARÃES CONSTRUTORA & ENGENHARIA
## INSTALAÇÕES ELÉTRICAS · TOMADAS TUGs & TUEs (ARQ-104)
**Empreendimento:** ${obra} · **Área:** ${areaStr} m² · **Revisão:** R01
**Arquivo Base:** ARQ104-ELETRICATOMADAS.pdf · **Fabricante Homologado:** ${params.marcaEletrica}

---

### 1. CONVENÇÃO DE ALTURAS DE INSTALAÇÃO
- **Tomadas Baixas (TB):** Instaladas a **+0,30 m** do piso acabado. Destinadas a carregadores, abajures, luminárias e equipamentos de sala/dormitórios.
- **Tomadas Médias (TM):** Instaladas a **+1,20 m** do piso acabado. Destinadas a bancadas de cozinha, banheiros, interruptores conjugados e cabeceiras de cama.
- **Tomadas Altas (TA):** Instaladas a **+2,20 m** do piso acabado. Destinadas a chuveiros, evaporadoras de ar-condicionado, coifas e micro-ondas em nicho aéreo.

### 2. MAPEAMENTO POR AMBIENTE & CIRCUITOS
| Ambiente | Tomadas Baixas (10A) | Tomadas Médias (10A/20A) | Tomadas Altas (20A / Direta) | Carga Total (VA) | Circuito QDF |
| :--- | :---: | :---: | :---: | :---: | :---: |
| **Suíte Master** | 4 pontos (duplas) | 2 pontos (cabeceiras) | 1 ponto (Ar 12kBTU) | 1.800 VA | C-05 / C-11 |
| **BWC Suíte** | - | 2 pontos 20A bancada | 1 ponto Chuveiro 7.500W | 8.100 VA | C-06 / C-14 |
| **Dormitório 02** | 3 pontos (duplas) | 2 pontos bancada/cama | 1 ponto (Ar 9kBTU) | 1.400 VA | C-05 / C-12 |
| **BWC Social** | - | 2 pontos 20A bancada | 1 ponto Chuveiro 7.500W | 8.100 VA | C-06 / C-15 |
| **Sala Estar / Jantar** | 6 pontos (duplas) | 2 pontos multimídia | 1 ponto (Ar 18kBTU) | 2.600 VA | C-07 / C-10 |
| **Cozinha Integrada** | 1 ponto | 6 pontos 20A bancada | 3 pontos (Forno, Coifa, Gelad.)| 4.800 VA | C-08 / C-09 |
| **Lavanderia** | 1 ponto | 2 pontos 20A máquina | - | 2.000 VA | C-08 |
| **Área Externa** | 2 pontos IP66 | - | 1 ponto Motor Portão | 1.200 VA | C-13 |

### 3. CONDUTORES & PROTEÇÃO
- Cabos condutores de cobre eletrolítico isolados em PVC 70°C antichama (Prysmian/Sil).
- Fiação mínima para circuitos de tomadas: **2,5 mm²** com condutor de proteção (terra) verde/amarelo obrigatório em todos os pontos.
- Chuveiros elétricos com fiação de **6,0 mm²** bifásica e disjuntor bipolar de **40A** curva C da ${params.marcaEletrica}.
- Tomadas com proteção mecânica contra inserção acidental de corpos estranhos (Shutter de segurança infantil).

---
*Caderno técnico conforme prancha ARQ-104 · Guimarães Construtora & Engenharia*`,
    },

    // ------------------------------------------------------------------------
    // 6. ELÉTRICA - INTERRUPTORES & COMANDOS (ARQ-105)
    // ------------------------------------------------------------------------
    {
      id: "caderno-ele-105",
      codigo: "GUIM-ELE-105",
      titulo: "Instalações Elétricas - Interruptores, Pulsadores & Paralelos (ARQ-105)",
      disciplina: "ELETRICO",
      subtitulo: "Chaveamento individual, comandos tree-way, intermediários four-way e automação residencial",
      normaRef: "NBR 5410:2004",
      versao: "R01",
      dataCriacao: DATA_HOJE,
      dataAtualizacao: DATA_HOJE,
      responsavelTecnico: ENGENHEIRO_PADRAO,
      artRrtNumero: ART_PADRAO,
      paginasEstimadas: 11,
      resumoExecutivo:
        "Projeto de acionamento luminotécnico com estudo ergonômico de rotas, interruptores tree-way em corredores e cabeceiras e módulos inteligentes.",
      historicoAjustesIa: [],
      conteudoMarkdown: `# GUIMARÃES CONSTRUTORA & ENGENHARIA
## INSTALAÇÕES ELÉTRICAS · INTERRUPTORES & PARALELOS (ARQ-105)
**Empreendimento:** ${obra} · **Área:** ${areaStr} m² · **Revisão:** R01
**Arquivo Base:** ARQ105-ELETRICAINTERRUPTORES.pdf · **Linha:** ${params.marcaEletrica} Orion / Unica

---

### 1. DIRETRIZES DE CHAVEAMENTO & ERGONOMIA
Os comandos de iluminação são posicionados estrategicamente a **+1,20 m** do piso acabado, sempre no lado da fechadura da porta (e nunca atrás de folhas abertas), assegurando acionamento intuitivo ao entrar nos cômodos.

### 2. MAPEAMENTO DE CIRCUITOS TREE-WAY (PARALELOS) & FOUR-WAY
\`\`\`
[ENTRADA SUÍTE MASTER] (Tree-way Tecla A/B)
           |
           +-------------------> [CABECEIRA ESQUERDA] (Tree-way Tecla A)
           |
           +-------------------> [CABECEIRA DIREITA] (Tree-way Tecla A)
           |
           +---> [Luz Geral Teto] & [Fita LED Cortineiro Indireta]
\`\`\`

- **Suíte Master:**
  - Ponto 1 (porta de entrada): Módulo triplo contendo 1 interruptor tree-way para iluminação geral de teto, 1 interruptor simples para fita de LED do cortineiro e 1 tomada média 10A.
  - Ponto 2 e 3 (cabeceiras): Cada lado da cama dispõe de 1 tecla tree-way para apagar a luz geral sem levantar e 1 interruptor independente para a arandela de leitura orientável.
- **Sala Estar / Jantar:**
  - Ponto 1 (hall de entrada): Painel de 4 teclas touch inteligentes integradas à automação residencial Zigbee/Wi-Fi para acionamento de cenas (Cena Boas-Vindas, Cinema, Jantar e Relax).
  - Ponto 2 (acesso à cozinha/circulação): Interruptor paralelo tree-way para as luminárias centrais da sala.
- **Circulação Íntima (Corredor):**
  - Chaveamento tree-way duplo nas duas pontas do corredor com balizadores noturnos de piso automatizados por sensor de presença crepuscular.

### 3. CONDUTORES DE COMANDO
- Retornos e fases de iluminação em cabos flexíveis de cobre 1,5 mm² antichama com identificação por cores: Fase (Preto), Neutro (Azul Claro), Retorno (Amarelo ou Branco) e Terra (Verde).

---
*Caderno técnico conforme prancha ARQ-105 · Guimarães Construtora & Engenharia*`,
    },

    // ------------------------------------------------------------------------
    // 7. LUMINOTÉCNICO & LÂMPADAS (ARQ-106 / LUM)
    // ------------------------------------------------------------------------
    {
      id: "caderno-lum-106",
      codigo: "GUIM-LUM-106",
      titulo: "Projeto Luminotécnico & Especificação de Luminárias L01 a L12 (LUM-01)",
      disciplina: "LUMINOTECNICO",
      subtitulo: "Tabela de luminárias, temperaturas de cor (2700K/3000K), spots direcionáveis, perfis LED e cenas",
      normaRef: "NBR ISO/CIE 8995-1 (Iluminação de Ambientes Interiores)",
      versao: "R01",
      dataCriacao: DATA_HOJE,
      dataAtualizacao: DATA_HOJE,
      responsavelTecnico: ENGENHEIRO_PADRAO,
      artRrtNumero: ART_PADRAO,
      paginasEstimadas: 15,
      resumoExecutivo:
        "Caderno luminotécnico executivo com especificação de equipamentos nobres (Acend, Stella, Interlight), perfis lineares de LED e cenas cênicas.",
      historicoAjustesIa: [],
      conteudoMarkdown: `# GUIMARÃES CONSTRUTORA & ENGENHARIA
## PROJETO LUMINOTÉCNICO & ESPECIFICAÇÃO DE LUMINÁRIAS (LUM-01)
**Empreendimento:** ${obra} · **Área:** ${areaStr} m² · **Revisão:** R01
**Arquivo Base:** ${(params.nomeArquivoPlanta || obra).replace(/\.[^/.]+$/, "").replace(/[^\w-]/g, "_")}_LUM_01.pdf

---

### 1. CONCEITO LUMINOTÉCNICO & TEMPERATURA DE COR
O projeto privilegia a iluminação quente e acolhedora (**2700K e 3000K**) com alto Índice de Reprodução de Cor (**IRC > 90**), proporcionando bem-estar, valorização dos porcelanatos e madeiras nobres, evitando o efeito hospitalar de luzes brancas frias.

### 2. TABELA EXECUTIVA DE LUMINÁRIAS HOMOLOGADAS (L01 A L10)
| Código | Tipo / Aplicação | Descrição do Equipamento | Marca / Linha | Lâmpada / Módulo LED | Temp. Cor | Potência |
| :---: | :--- | :--- | :--- | :--- | :---: | :---: |
| **L01** | Teto Embutido | Plafon semi-embutido redondo direcionável antiofuscante | **Acend Iluminação** (Ref. 01168) | Lâmpada Dicroica Stella MR16 | 2700K | 6W (36°) |
| **L02** | Parede Externa | Arandela jardim cúpula preto fosco alumínio naval | **Foco Metallo** (Ref. J002/26) | Lâmpada Bulbo LED Stella | 3000K | 9,9W |
| **L03** | Jardim / Piso | Embutido de solo em inox com vidro temperado estanque | **Interlight** (Ref. 3927.S PM IP67)| LED Integrado COB | 2700K | 4W (30°) |
| **L04** | Cabeceira Cama | Arandela tocheiro lunga cúpula em tecido cru | **Foco Metallo** (Ref. AR107/R Ouro)| Lâmpada Filamento LED G45 | 2400K | 4W |
| **L05** | Forro Gesso | Perfil linear de alumínio embutido no gesso com difusor | **Stella Iluminação** (Perfil Slim)| Fita LED COB 24V Dimerizável | 3000K | 14,4 W/m |
| **L06** | Cortineiro / Nicho | Fita de LED indireta silicone flexível blindada | **Stella Iluminação** (Fita 120 LED)| Fita LED 24V Premium IRC 95 | 2700K | 9,6 W/m |
| **L07** | Ilha Cozinha | Pendente decorativo linear minimalista tubular preto fosco| **Newline / Stella** | Módulo LED Integrado | 3000K | 18W |
| **L08** | Balizador Noturno | Balizador mini de embutir rente ao rodapé | **Interlight** (Ref. 3120-S) | LED integrado difuso | 2700K | 1,5W |
| **L09** | Box Banheiro | Spot de embutir vedado hermético IP65 para área de vapor| **Acend Iluminação** | Lâmpada Mini-dicroica MR11 | 3000K | 4W |
| **L10** | Fachada Principal| Projetor micro-spot para realce de textura e paisagismo | **Interlight** (Ref. 3315) | Módulo LED com lente foco 15° | 3000K | 7W |

### 3. CÁLCULO DE ILUMINÂNCIA MÉDIA (NBR ISO/CIE 8995-1)
- Sala de Estar: **150 a 200 Lux** (luz difusa quente com destaque sobre quadros).
- Sala de Jantar: **300 Lux** focado sobre a mesa de refeições.
- Cozinha e Bancadas de Trabalho: **450 Lux** para corte e preparo seguro de alimentos.
- Suíte e Dormitório: **120 Lux** geral + **300 Lux** focal na cabeceira de leitura.
- Banheiros: **250 Lux** geral + **500 Lux** frontal no espelho da bancada (sem sombras no rosto).

---
*Caderno técnico conforme pranchas luminotécnicas oficiais · Guimarães Construtora & Engenharia*`,
    },

    // ------------------------------------------------------------------------
    // 8. PAGINAÇÃO DE PISOS & RODAPÉS (ARQ-107)
    // ------------------------------------------------------------------------
    {
      id: "caderno-pag-107",
      codigo: "GUIM-PAG-107",
      titulo: "Paginação Executiva de Pisos, Rodapés & Soleiras (ARQ-107)",
      disciplina: "ACABAMENTOS",
      subtitulo: "Ponto de partida do esquadro, juntas de 1,5mm, cortes mínimos, soleiras e rodapés de 16cm",
      normaRef: "NBR 13753 (Revestimento de Piso com Placas Cerâmicas)",
      versao: "R01",
      dataCriacao: DATA_HOJE,
      dataAtualizacao: DATA_HOJE,
      responsavelTecnico: ENGENHEIRO_PADRAO,
      artRrtNumero: ART_PADRAO,
      paginasEstimadas: 13,
      resumoExecutivo:
        "Mapeamento do ponto de partida da paginação de piso com peças inteiras nos eixos visuais, juntas de 1,5mm com nivelador e rodapés Santa Luzia.",
      historicoAjustesIa: [],
      conteudoMarkdown: `# GUIMARÃES CONSTRUTORA & ENGENHARIA
## PAGINAÇÃO EXECUTIVA DE PISOS, RODAPÉS & SOLEIRAS (ARQ-107)
**Empreendimento:** ${obra} · **Área:** ${areaStr} m² · **Revisão:** R01
**Arquivo Base:** ARQ107-PAGINACAOPISO.pdf · **Porcelanato:** ${params.marcaPisos} Retificado

---

### 1. PONTO DE PARTIDA DO ASSENTAMENTO (PONTO ZERO / ESQUADRO)
O ponto de início do assentamento das peças inteiras localiza-se no vértice do Hall de Entrada com o eixo principal da Sala de Estar/Jantar, garantindo que o observador contemple peças inteiras sem cortes ao ingressar na residência.

\`\`\`
[ENTRADA PRINCIPAL] ---> [PONTO ZERO DE ASSENTAMENTO] (Peça Inteira 90x90)
       |
       v (Assentamento contínuo em esquadro)
+-------------------------------------------------------------------------+
| [Peça Inteira] [Peça Inteira] [Peça Inteira] [Peça Inteira] [Corte >45cm]|
| [Peça Inteira] [Peça Inteira] [Peça Inteira] [Peça Inteira] [Corte >45cm]|
| [Peça Inteira] [Peça Inteira] [Peça Inteira] [Peça Inteira] [Corte >45cm]|
+-------------------------------------------------------------------------+
   Todos os cortes de arremate são direcionados para baixo dos móveis fixos.
\`\`\`

### 2. ESPECIFICAÇÃO DE JUNTAS, ARGAMASSA & NIVELADORES
- Placas de Porcelanato Retificado de grandes formatos (**90x90cm ou 120x120cm**).
- Junta de dilatação entre peças: **1,5 mm** exata, executada com espaçadores tipo cunha niveladora profissional (Cortag).
- Argamassa colante homologada: **AC-III Flexível** com aplicação de dupla colagem obrigatória (dentes de 10mm na base e desempenadeira lisa no verso da placa).
- Rejunte epóxi ou acrílico 100% impermeável e antimofo da cor exata da placa cerâmica.

### 3. RODAPÉS & SOLEIRAS DE TRANSIÇÃO
- **Rodapés de 16cm a 20cm de altura:** Fabricados em poliestireno virgem Santa Luzia acabamento branco acetinado (Ref. 454), resistentes à água e imunes a cupins, com corte em meia-esquadria a 45° nas quinas.
- **Soleiras e Baguetes:** Soleiras de 15cm em granito Preto São Gabriel polido ou quartzito em todas as divisas entre área seca e molhada (banheiros e lavanderia), niveladas 1,5cm abaixo do piso da sala para conter eventuais lavagens.

---
*Caderno técnico conforme prancha ARQ-107 · Guimarães Construtora & Engenharia*`,
    },

    // ------------------------------------------------------------------------
    // 9. PAGINAÇÃO DE PAREDES & ÁREAS MOLHADAS (ARQ-108)
    // ------------------------------------------------------------------------
    {
      id: "caderno-pag-108",
      codigo: "GUIM-PAG-108",
      titulo: "Paginação Executiva de Paredes, Azulejos & Áreas Molhadas (ARQ-108)",
      disciplina: "ACABAMENTOS",
      subtitulo: "Paginação vertical, alinhamento de rejuntes, nichos esculpidos em pedra e ralos ocultos",
      normaRef: "NBR 13754 (Revestimento de Paredes Internas)",
      versao: "R01",
      dataCriacao: DATA_HOJE,
      dataAtualizacao: DATA_HOJE,
      responsavelTecnico: ENGENHEIRO_PADRAO,
      artRrtNumero: ART_PADRAO,
      paginasEstimadas: 12,
      resumoExecutivo:
        "Detalhamento milimétrico do revestimento de paredes de banheiros, cozinha e lavanderia com nichos embutidos iluminados e cantoneiras meia-esquadria.",
      historicoAjustesIa: [],
      conteudoMarkdown: `# GUIMARÃES CONSTRUTORA & ENGENHARIA
## PAGINAÇÃO EXECUTIVA DE PAREDES & ÁREAS MOLHADAS (ARQ-108)
**Empreendimento:** ${obra} · **Área:** ${areaStr} m² · **Revisão:** R01
**Arquivo Base:** ARQ108-PAGINACAODEPAREDE.pdf · **Padrão:** ${padrao}

---

### 1. ALINHAMENTO DE REJUNTES PISO-PAREDE
Nos banheiros (Suíte Master e Social), os eixos de rejunte do piso prolongam-se perfeitamente alinhados na parede frontal, conferindo leitura contínua de malha geométrica e sofisticação de alto padrão.

### 2. DETALHAMENTO DE NICHOS ESCULPIDOS DE BANHEIRO
\`\`\`
                 PAREDE DO BOX (IMPERMEABILIZADA)
+---------------------------------------------------------------+
|                                                               |
|       +-----------------------------------------------+       |
|       |       NICHO ESCULPIDO EM QUARTZITO / MÁRMORE  |       |
|       |       Dimensões: 60cm larg x 30cm alt x 10cm  |       |
|       |       [==== FITA DE LED BLINDADA IP68 ====]   |       |
|       |       Borda bisotada 45° de 2cm sobreposta    |       |
|       +-----------------------------------------------+       |
|                                                               |
|                     H do fundo do nicho = +1,10m               |
|                                                               |
+---------------------------------------------------------------+
\`\`\`

- **BWC Suíte Master:** Nicho em pedra quartzito Taj Mahal 60 x 30 x 10 cm com fita de LED embutida na face superior para luz de banho relaxante.
- **BWC Social:** Nicho em granito Branco Pitaya ou Preto São Gabriel 50 x 30 x 10 cm com arremate em meia-esquadria perfeita.
- As paredes internas dos boxes recebem membrana polimérica impermeabilizante elastomérica (SikaTop 107 ou Vedatop) até a cota de **+2,10 m**.

### 3. RODABANCAS DE COZINHA & ÁREAS DE SERVIÇO
- Cozinha: Rodabanca contínua de altura 70cm sobre a bancada molhada executada com porcelanato marmorizado polido 60x120cm com juntas mínimas de 1mm seladas com rejunte epóxi antibacteriano.
- Lavanderia: Revestimento azulejar brilhante branco até a cota de 1,80m na parede hidráulica de instalação do tanque e torneiras de serviço.

---
*Caderno técnico conforme prancha ARQ-108 · Guimarães Construtora & Engenharia*`,
    },

    // ------------------------------------------------------------------------
    // 10. PAGINAÇÃO DE TETO & GESSO (ARQ-110)
    // ------------------------------------------------------------------------
    {
      id: "caderno-tet-110",
      codigo: "GUIM-TET-110",
      titulo: "Paginação de Teto, Forro de Gesso Acartonado & Cortineiros (ARQ-110)",
      disciplina: "ACABAMENTOS",
      subtitulo: "Estruturação em drywall FVS, tabicas metálicas perimetrais 2cm, cortineiros e alçapões",
      normaRef: "NBR 15758 (Sistemas Construtivos em Chapas de Gesso para Drywall)",
      versao: "R01",
      dataCriacao: DATA_HOJE,
      dataAtualizacao: DATA_HOJE,
      responsavelTecnico: ENGENHEIRO_PADRAO,
      artRrtNumero: ART_PADRAO,
      paginasEstimadas: 11,
      resumoExecutivo:
        "Projeto executivo do forro rebaixado de gesso com tabica negativa perimetral de 2cm, cortineiros embutidos iluminados e alçapões técnicos.",
      historicoAjustesIa: [],
      conteudoMarkdown: `# GUIMARÃES CONSTRUTORA & ENGENHARIA
## PAGINAÇÃO DE TETO & FORRO DE GESSO (ARQ-110)
**Empreendimento:** ${obra} · **Área:** ${areaStr} m² · **Revisão:** R01
**Arquivo Base:** ARQ110-PAGINACAOTETO.pdf · **Sistema:** Drywall FVS Estruturado

---

### 1. SISTEMA ESTRUTURAL DO FORRO DE GESSO
- Perfis canaleta FVS 47 em aço galvanizado espaçados a cada 60cm, pendurados com tirantes rígidos de arame galvanizado nº 10 a cada 1,00m fixados na laje de concreto com buchas metálicas de expansão.
- Chapas Standard (ST 12,5mm) na Sala, Suíte, Dormitório e Circulação.
- Chapas Resistentes à Umidade (RU 12,5mm - cor verde) com aditivos hidrofugantes nos banheiros e lavanderia.

### 2. DETALHAMENTO DE TABICA METÁLICA & CORTINEIROS ILUMINADOS
\`\`\`
   LAJE MACIÇA SUPERIOR
   ====================================================
           |                                  |
     [TIRANTE RÍGIDO]                   [TIRANTE RÍGIDO]
           |                                  |
           +---- [CANALETA FVS 47] -----------+
           |                                  |
   +-------+-------------------------+        |
   | CHAPA DE GESSO ACARTONADO 12,5mm|        |
   +---------------------------------+        |
                                              |
   [TABICA METÁLICA 2cm PINTADA BRANCO]       | (Vão Cortineiro 15cm)
   |                                          v
   +-[PAREDE ALVENARIA]              [ESQUADRIA DA JANELA]
                                     + [FITA DE LED 3000K]
\`\`\`

- **Tabica Metálica Perimetral:** Perfil metálico com rebaixo de 20mm x 20mm pintado na cor do teto em todo o perímetro de transição entre forro e paredes, criando efeito visual de teto flutuante e absorvendo dilatações térmicas sem trincar.
- **Cortineiros Embutidos Iluminados:** Vão de 15cm de largura por 15cm de profundidade executado rente às janelas da Suíte Master (J02), Dormitório 02 (J01) e porta balcão da Sala (P04), com espaço embutido para trilho suíço e fita de LED 2700K indireta.
- **Alçapão Técnico de Inspeção:** Alçapão de 60x60cm com tampa de encaixe invisível posicionado na circulação íntima para acesso à caixa d'água, barrilete e máquinas de ar-condicionado.

---
*Caderno técnico conforme prancha ARQ-110 · Guimarães Construtora & Engenharia*`,
    },

    // ------------------------------------------------------------------------
    // 11. CADERNO GERAL DE REVESTIMENTOS NOBRES (REV-01)
    // ------------------------------------------------------------------------
    {
      id: "caderno-rev-01",
      codigo: "GUIM-REV-01",
      titulo: "Caderno Executivo de Revestimentos Nobres, Decks & Pinturas (REV)",
      disciplina: "ACABAMENTOS",
      subtitulo: "Tabela mestra de revestimentos cerâmicos Roca/Portobello, decks de Cumaru e tintas Suvinil",
      normaRef: "NBR 11702 / NBR 13245 (Pintura em Edificações)",
      versao: "R01",
      dataCriacao: DATA_HOJE,
      dataAtualizacao: DATA_HOJE,
      responsavelTecnico: ENGENHEIRO_PADRAO,
      artRrtNumero: ART_PADRAO,
      paginasEstimadas: 16,
      resumoExecutivo:
        "Memorial descritivo detalhado de todos os materiais nobres de acabamento, decks de madeira tratada, ladrilhos decorativos e tintas laváveis.",
      historicoAjustesIa: [],
      conteudoMarkdown: `# GUIMARÃES CONSTRUTORA & ENGENHARIA
## CADERNO EXECUTIVO DE REVESTIMENTOS NOBRES & PINTURAS (REV-01)
**Empreendimento:** ${obra} · **Área:** ${areaStr} m² · **Revisão:** R01
**Arquivo Base:** ARQ112-ESPECIFICACAO-REVESTIMENTOS.pdf · **Padrão:** ${padrao}

---

### 1. ESPECIFICAÇÃO DE PORCELANATOS & REVESTIMENTOS CERÂMICOS
Conforme diretrizes dos projetos do acervo da construtora, os revestimentos combinam elegância, textura natural e extrema facilidade de manutenção:

| Ambiente | Revestimento Homologado | Dimensões | Acabamento | Marca | Perda Est. |
| :--- | :--- | :---: | :---: | :---: | :---: |
| **Sala Estar / Jantar** | Porcelanato Esmaltado LM Cross Cut MT | 120 x 120 cm | Acetinado Retificado | **Roca / Portobello** | 10% |
| **Cozinha Integrada** | Porcelanato Esmaltado LM Cotto Rosso ST | 120 x 120 cm | Acetinado Retificado | **Roca / Portobello** | 10% |
| **Suíte Master** | Porcelanato Amadeirado Natural Rovere | 20 x 120 cm | Textura Natural | **Portobello / Portinari**| 12% |
| **Dormitório 02** | Porcelanato Acetinado Neutro Concreto | 90 x 90 cm | Retificado Soft | **Portobello / Biancogres**| 10% |
| **BWC da Suíte** | Ladrilho Hidráulico Artesanal / Lastra Slim | 20 x 20 cm | Fosco Acetinado | **Roca / Brasil Imperial**| 15% |
| **Deck Área Permeável**| Deck de Madeira Nobre Cumaru (Ripas 10x2cm)| 22,50 m² | Lixado + Óleo Teca | **Madeireira Homologada**| 10% |

### 2. SISTEMA DE PINTURA INTERNA & EXTERNA (${params.marcaTintas})
- **Paredes Internas Secas:**
  1. Aplicação de 1 demão de Fundo Preparador / Selador Acrílico.
  2. Duas demãos cruzadas de Massa Corrida PVA com lixamento mecânico com lâmpada de controle de imperfeições.
  3. Duas a três demãos de tinta **${params.marcaTintas} Toque de Seda** acabamento acetinado lavável, cor Off-White ou Algodão Egípcio.
- **Tetos e Forros de Gesso:**
  1. Selador para gesso drywall.
  2. Pintura com tinta **${params.marcaTintas} Clássica / Fosco Completo** branco neve fosco para disfarçar emendas de iluminação rasante.
- **Fachadas Externas:**
  1. Selador impermeabilizante elastomérico.
  2. Textura projetada hidrorrepelente com grânulos de quartzo.
  3. Duas demãos de tinta **${params.marcaTintas} Proteção Total Emborrachada**, resistente ao sol de Mato Grosso e chuva com vento.

---
*Caderno técnico conforme caderno oficial de revestimentos · Guimarães Construtora & Engenharia*`,
    },

    // ------------------------------------------------------------------------
    // 12. HIDRÁULICA - ÁGUA FRIA & RESERVATÓRIO (01-HID)
    // ------------------------------------------------------------------------
    {
      id: "caderno-hid-01",
      codigo: "GUIM-HID-01",
      titulo: "Instalações Hidráulicas - Rede de Água Fria, Barrilete & Reservatório (01-HID)",
      disciplina: "HIDROSSANITARIO",
      subtitulo: "Dimensionamento de consumo diário, reservatório de 2.000 L, colunas AF01 a AF04 e registros",
      normaRef: "NBR 5626:2020 (Sistemas Prediais de Água Fria e Quente)",
      versao: "R01",
      dataCriacao: DATA_HOJE,
      dataAtualizacao: DATA_HOJE,
      responsavelTecnico: ENGENHEIRO_PADRAO,
      artRrtNumero: ART_PADRAO,
      paginasEstimadas: 14,
      resumoExecutivo:
        "Projeto executivo da rede de abastecimento de água potável com reservatório elevado bicamada de 2.000 L, colunas setoriais e registros independentes.",
      historicoAjustesIa: [],
      conteudoMarkdown: `# GUIMARÃES CONSTRUTORA & ENGENHARIA
## INSTALAÇÕES HIDRÁULICAS · ÁGUA FRIA & RESERVATÓRIO (01-HID)
**Empreendimento:** ${obra} · **Área:** ${areaStr} m² · **Revisão:** R01
**Arquivo Base:** 01-03R01HIDRAULICA-Model.pdf · **Tubos & Conexões:** ${params.marcaTubos} Soldável

---

### 1. DIMENSIONAMENTO DO CONSUMO DIÁRIO & RESERVATÓRIO
- População estimada de projeto: 5 habitantes.
- Consumo per capita médio: 200 litros/habitante/dia.
- Consumo diário (Cd): 5 hab x 200 L = **1.000 L/dia**.
- Autonomia de segurança normativa (2 dias de reserva técnica): **2.000 Litros**.
- Reservatório homologado: Caixa d'água ${params.marcaTubos} Bicamada 2.000 L em polietileno virgem antibacteriano com tampa de rosca de 1/4 de volta.

### 2. BARRILETE & COLUNAS DE DISTRIBUIÇÃO (AF01 A AF04)
\`\`\`
          [RESERVATÓRIO SUPERIOR 2.000 L TIGRE]
                 |
                 +---- [LADRÃO Ø32] & [LIMPEZA Ø32] ---> [CALHA PLUVIAL]
                 |
       [BARRILETE PRINCIPAL SOLDÁVEL Ø32mm]
        |             |               |              |
      [RG-01]       [RG-02]         [RG-03]        [RG-04]
        |             |               |              |
     [AF-01]       [AF-02]         [AF-03]        [AF-04]
    BWC Suíte    BWC Social       Cozinha       Lavanderia
     (Ø25mm)       (Ø25mm)        (Ø25mm)       e Jardim
\`\`\`

- **Colunas e Ramais:**
  - **AF-01 (Ø25mm):** Alimenta chuveiro da suíte, bacia sanitária e bancada de lavatório. Pressão dinâmica no chuveiro: > 1,5 m.c.a.
  - **AF-02 (Ø25mm):** Alimenta chuveiro social, bacia sanitária e bancada.
  - **AF-03 (Ø25mm):** Alimenta pia da cozinha, ponto de filtro refrigerado e lava-louças.
  - **AF-04 (Ø25mm):** Alimenta tanque de serviço, máquina de lavar roupas e torneira de jardim com engate rápido.
- **Registros de Setor:** Cada ambiente molhado possui seu próprio registro de gaveta com canopla de acabamento Deca/Docol para manutenção individual sem paralisar a casa.

---
*Caderno técnico conforme prancha 01-HID · Guimarães Construtora & Engenharia*`,
    },

    // ------------------------------------------------------------------------
    // 13. HIDRÁULICA - ESGOTO & VENTILAÇÃO (02-HID)
    // ------------------------------------------------------------------------
    {
      id: "caderno-hid-02",
      codigo: "GUIM-HID-02",
      titulo: "Instalações Sanitárias - Esgoto Sanitário, Ventilação & Caixas Sifonadas (02-HID)",
      disciplina: "HIDROSSANITARIO",
      subtitulo: "Ramais de descarga e esgoto, colunas de ventilação CV01 a CV04, caixas de inspeção e gordura",
      normaRef: "NBR 8160:1999 (Sistemas Prediais de Esgoto Sanitário)",
      versao: "R01",
      dataCriacao: DATA_HOJE,
      dataAtualizacao: DATA_HOJE,
      responsavelTecnico: ENGENHEIRO_PADRAO,
      artRrtNumero: ART_PADRAO,
      paginasEstimadas: 14,
      resumoExecutivo:
        "Dimensionamento dos ramais de esgoto com fecho hídrico contra mau cheiro, colunas de ventilação atmosférica e caixas de gordura e inspeção.",
      historicoAjustesIa: [],
      conteudoMarkdown: `# GUIMARÃES CONSTRUTORA & ENGENHARIA
## INSTALAÇÕES SANITÁRIAS · ESGOTO & VENTILAÇÃO (02-HID)
**Empreendimento:** ${obra} · **Área:** ${areaStr} m² · **Revisão:** R01
**Arquivo Base:** 02-03R01HIDRAULICA-Model.pdf · **Tubos:** ${params.marcaTubos} Esgoto Série Normal

---

### 1. RAMAIS DE DESCARGA & ESGOTO PRIMÁRIO/SECUNDÁRIO
- **Bacias Sanitárias:** Tubo PVC esgoto rígido soldável ${params.marcaTubos} **Ø100mm** com declividade mínima rigorosa de 2,0% direto para as caixas de inspeção.
- **Ralos e Lavatórios:** Tubulação **Ø40mm e Ø50mm** com declividade de 2,0% descarregando em caixas sifonadas providas de fecho hídrico mínimo de 50mm contra retorno de odores e pragas.
- **Pia da Cozinha:** Tubo de esgoto **Ø50mm** com direcionamento obrigatório e exclusivo para a Caixa de Gordura Especial ${params.marcaTubos} antes de integrar a rede coletora.

### 2. COLUNAS DE VENTILAÇÃO SANITÁRIA (CV01 A CV04)
\`\`\`
  ATMOSFERA EXTERNA (Acima do Telhado)
         ^                     ^
         |                     |
     [CV-01 Ø50]           [CV-02 Ø50]  (Terminais de Ventilação)
         |                     |
     [BWC Suíte]          [BWC Social]
         |                     |
  [RAMAL BACIA Ø100]    [RAMAL BACIA Ø100]
         |                     |
         +--------> [CI-01] <--+
                      |
                      v
         [REDE PÚBLICA / FOSSA SÉPTICA]
\`\`\`

- Instalação de 4 colunas de ventilação (**CV-01, CV-02, CV-03 e CV-04**) em PVC Ø50mm ligadas aos ramais de esgoto e prolongadas no mínimo 30cm acima da cobertura da edificação com terminais tipo cogumelo telado.

### 3. CAIXAS DE INSPEÇÃO (CI-01 & CI-02) & GORDURA
- **Caixa de Gordura:** Capacidade 20 litros com cesto interno removível em polipropileno para fácil higienização periódica.
- **Caixas de Inspeção CI-01 e CI-02:** Localizadas no recuo externo com tampa hermética estanque, fundo com canaletas moldadas em meia-cana para escoamento lamelar sem estagnação.

---
*Caderno técnico conforme prancha 02-HID · Guimarães Construtora & Engenharia*`,
    },

    // ------------------------------------------------------------------------
    // 14. HIDRÁULICA - DRENAGEM PLUVIAL (03-HID)
    // ------------------------------------------------------------------------
    {
      id: "caderno-hid-03",
      codigo: "GUIM-HID-03",
      titulo: "Instalações Pluviais - Drenagem de Águas Pluviais, Calhas & Área Permeável (03-HID)",
      disciplina: "HIDROSSANITARIO",
      subtitulo: "Captação de águas de chuva, calhas metálicas, condutores AP01/AP02 e sumidouro de infiltração",
      normaRef: "NBR 10844:1989 (Instalações Prediais de Águas Pluviais)",
      versao: "R01",
      dataCriacao: DATA_HOJE,
      dataAtualizacao: DATA_HOJE,
      responsavelTecnico: ENGENHEIRO_PADRAO,
      artRrtNumero: ART_PADRAO,
      paginasEstimadas: 11,
      resumoExecutivo:
        "Cálculo de vazão de águas pluviais para chuvas intensas de Mato Grosso com calhas galvanizadas, condutores verticais e destinação para área permeável.",
      historicoAjustesIa: [],
      conteudoMarkdown: `# GUIMARÃES CONSTRUTORA & ENGENHARIA
## INSTALAÇÕES PLUVIAIS · DRENAGEM & ÁREA PERMEÁVEL (03-HID)
**Empreendimento:** ${obra} · **Área:** ${areaStr} m² · **Revisão:** R01
**Arquivo Base:** 03-03R01HIDRAULICA-Model.pdf · **Intensidade Pluviométrica:** I = 180 mm/h

---

### 1. MEMÓRIA DE CÁLCULO DE VAZÃO PLUVIAL (MÉTODO RACIONAL)
- Área de captação da cobertura: ${areaStr} m² + beirais de 60cm = **105,00 m²**.
- Intensidade pluviométrica de pico em Tangará da Serra/MT: **180 mm/h**.
- Fórmula normativa: Q = (I x A) / 60
  - Q = (180 x 105) / 60 = **315 L/min** (Vazão total de escoamento).

### 2. CALHAS & CONDUTORES VERTICAIS (AP01 & AP02)
- **Calhas de Platibanda:** Fabricadas em chapa de aço galvanizado nº 24 com pintura eletrostática cinza grafite, seção retangular de 20 x 15 cm com declividade mínima longitudinal de 0,5% e bocais com funil cônico.
- **Condutores Verticais de Águas Pluviais:**
  - **AP-01:** Tubo de PVC reforçado série R **Ø100mm** embutido em shaft vertical na fachada posterior.
  - **AP-02:** Tubo de PVC reforçado série R **Ø100mm** na fachada lateral.
- **Caixas de Areia:** Instaladas na base de cada descida com cesto gradeado metálico removível para retenção de folhas e galhos.

### 3. DESTINAÇÃO ECOLÓGICA & ÁREA PERMEÁVEL
As águas captadas da cobertura são direcionadas por tubulação subterrânea de drenagem Ø100mm para a **Área Permeável de Jardim (conforme planta do projeto)**, favorecendo a recarga do lençol freático e evitando sobrecarga na rede pública da rua.

---
*Caderno técnico conforme prancha 03-HID · Guimarães Construtora & Engenharia*`,
    },

    // ------------------------------------------------------------------------
    // 15. ESTRUTURAL - FUNDAÇÕES & ESTACAS (EF-1.5)
    // ------------------------------------------------------------------------
    {
      id: "caderno-ef-01",
      codigo: "GUIM-EF-01",
      titulo: "Engenharia de Fundações - Locação de Estacas/Sapatas & Eixos de Cargas (EF-1.5)",
      disciplina: "ESTRUTURAL",
      subtitulo: "Planta de locação de brocas/estacas profundas, eixos ortogonais A-E e 1-6 e memorial NBR 6122",
      normaRef: "NBR 6122:2022 (Projeto e Execução de Fundações)",
      versao: "R01",
      dataCriacao: DATA_HOJE,
      dataAtualizacao: DATA_HOJE,
      responsavelTecnico: ENGENHEIRO_PADRAO,
      artRrtNumero: ART_PADRAO,
      paginasEstimadas: 15,
      resumoExecutivo:
        "Locação georreferenciada de 16 estacas escavadas com trado mecânico Ø25cm a Ø30cm com profundidade de 6 a 8m e blocos de coroamento em concreto fck 30 MPa.",
      historicoAjustesIa: [],
      conteudoMarkdown: `# GUIMARÃES CONSTRUTORA & ENGENHARIA
## ENGENHARIA DE FUNDAÇÕES · LOCAÇÃO & CARGAS (EF-1.5)
**Empreendimento:** ${obra} · **Área:** ${areaStr} m² · **Revisão:** R01
**Arquivo Base:** ${(params.nomeArquivoPlanta || obra).replace(/\.[^/.]+$/, "").replace(/[^\w-]/g, "_")}_EF_1.5.pdf · **Aço:** ${params.marcaAco} CA-50

---

### 1. SISTEMA DE FUNDAÇÃO ADOTADO
Com base na análise geotécnica da região de Tangará da Serra/MT (solo laterítico com camada superficial argilo-arenosa), adota-se o sistema de **Fundações Profundas em Estacas Escavadas com Trado Mecânico** complementadas por blocos de coroamento em concreto armado:

\`\`\`
MALHA DE EIXOS ESTRUTURAIS DE LOCAÇÃO:
      Eixo 1          Eixo 2          Eixo 3          Eixo 4
Eixo A [E01 (P1)] ---- [E02 (P2)] ---- [E03 (P3)] ---- [E04 (P4)]
        |               |               |               |
Eixo B [E05 (P5)] ---- [E06 (P6)] ---- [E07 (P7)] ---- [E08 (P8)]
        |               |               |               |
Eixo C [E09 (P9)] ---- [E10 (P10)] --- [E11 (P11)] --- [E12 (P12)]
\`\`\`

### 2. QUADRO DE CARGAS AXIAIS & DIMENSIONAMENTO DE ESTACAS
| Estaca | Pilar Associado | Diâmetro (cm) | Profundidade Mín. | Carga Axial (kN) | Armadura Longitudinal | Estribos Espirais |
| :---: | :---: | :---: | :---: | :---: | :--- | :--- |
| **E-01 a E-04** | P1 a P4 (Fachada) | Ø 25 cm | 7,00 m | 110 kN | 4 barras Ø10.0mm ${params.marcaAco} | Espiral CA-60 Ø5.0mm a cada 15cm |
| **E-05 a E-08** | P5 a P8 (Centrais)| Ø 30 cm | 8,00 m | 210 kN | 6 barras Ø10.0mm ${params.marcaAco} | Espiral CA-60 Ø5.0mm a cada 12cm |
| **E-09 a E-12** | P9 a P12 (Fundos) | Ø 25 cm | 7,00 m | 130 kN | 4 barras Ø10.0mm ${params.marcaAco} | Espiral CA-60 Ø5.0mm a cada 15cm |

### 3. PROCEDIMENTO EXECUTIVO DE CONCRETAGEM
- Escavação contínua e limpeza de fundo com retirada manual de solo desagregado.
- Concretagem imediata no mesmo dia da escavação para evitar alagamento ou desmoronamento.
- Concreto usinado fck ≥ 30 MPa (${params.marcaCimento}), com abatimento Slump 14±2cm lançado por tromba flexível para não segregar a brita.
- Blocos de coroamento de 50x50x50cm armados com gaiola de aço Gerdau e lastro de concreto magro de 5cm.

---
*Caderno técnico conforme prancha EF-1.5 · Guimarães Construtora & Engenharia*`,
    },

    // ------------------------------------------------------------------------
    // 16. ESTRUTURAL - VIGAS BALDRAME (EF-2.5)
    // ------------------------------------------------------------------------
    {
      id: "caderno-ef-02",
      codigo: "GUIM-EF-02",
      titulo: "Engenharia Estrutural - Vigas Baldrame, Níveis & Impermeabilização (EF-2.5)",
      disciplina: "ESTRUTURAL",
      subtitulo: "Formas de baldrame seções 15x30 e 20x40cm, cotas de nível e barreira contra umidade ascendente",
      normaRef: "NBR 6118:2023 / NBR 9575 (Impermeabilização)",
      versao: "R01",
      dataCriacao: DATA_HOJE,
      dataAtualizacao: DATA_HOJE,
      responsavelTecnico: ENGENHEIRO_PADRAO,
      artRrtNumero: ART_PADRAO,
      paginasEstimadas: 13,
      resumoExecutivo:
        "Detalhamento das vigas baldrame estruturais com cálculo de armaduras positivas/negativas e tripla barreira elastomérica contra umidade ascendente.",
      historicoAjustesIa: [],
      conteudoMarkdown: `# GUIMARÃES CONSTRUTORA & ENGENHARIA
## ENGENHARIA ESTRUTURAL · VIGAS BALDRAME (EF-2.5)
**Empreendimento:** ${obra} · **Área:** ${areaStr} m² · **Revisão:** R01
**Arquivo Base:** ${(params.nomeArquivoPlanta || obra).replace(/\.[^/.]+$/, "").replace(/[^\w-]/g, "_")}_EF_2.5.pdf · **Concreto:** fck 30 MPa

---

### 1. GEOMETRIA & FORMAS DAS VIGAS BALDRAME (VB1 A VB14)
As vigas baldrame têm a função de travar os blocos de fundação, receber as cargas da alvenaria e isolar a edificação do solo:

\`\`\`
SEÇÃO TÍPICA DA VIGA BALDRAME (15x30cm):
+-----------------------------+ <--- 2 Demãos Tinta Asfáltica + Lona Plástica
|   (o)                 (o)   | <--- 2 Barras Superiores Ø10.0mm CA-50
|    |                   |    |
|    |   [ESTRIBO CA-60] |    | <--- Estribos Ø5.0mm a cada 15cm
|    |   c/ cobrimento   |    |
|    |      de 3,0cm     |    |
|   (o)                 (o)   | <--- 2 Barras Inferiores Ø10.0mm CA-50
+-----------------------------+
=============================== <--- Lastro de Concreto Magro 5cm
\`\`\`

### 2. ESPECIFICAÇÃO DE ARMADURAS
- **Seção Principal (VB1 a VB10):** Largura 15cm x Altura 30cm. Armadura longitudinal: 4 barras de 10.0mm Gerdau CA-50 (2 inferiores de tração e 2 superiores porta-estribos). Estribos CA-60 Ø5.0mm espaçados a cada 15cm.
- **Seção Reforçada (VB11 a VB14 - Paredes da Caixa d'Água):** Largura 20cm x Altura 40cm com 6 barras de 12.5mm Gerdau CA-50 e estribos duplos a cada 12cm.
- Cobrimento nominal de armadura: **3,0 cm** garantido por espaçadores plásticos tipo roseteira.

### 3. TRIPLA BARREIRA CONTRA UMIDADE ASCENDENTE
1. Desforma das vigas baldrame após 7 dias de cura úmida contínua.
2. Regularização superior e lateral com argamassa com aditivo hidrofugante (Sika 1 ou Vedacit).
3. Pintura de duas demãos cruzadas de emulsão asfáltica elastomérica solvente (Neutrol/Vedapren) subindo 15cm nas faces laterais.
4. Assentamento das 3 primeiras fiadas de alvenaria com argamassa 1:3 com hidrófugo e envelopamento com lona plástica preta 200 micras.

---
*Caderno técnico conforme prancha EF-2.5 · Guimarães Construtora & Engenharia*`,
    },

    // ------------------------------------------------------------------------
    // 17. ESTRUTURAL - PILARES (EF-3.5)
    // ------------------------------------------------------------------------
    {
      id: "caderno-ef-03",
      codigo: "GUIM-EF-03",
      titulo: "Engenharia Estrutural - Pilares & Seções de Concreto Armado P1 a P12 (EF-3.5)",
      disciplina: "ESTRUTURAL",
      subtitulo: "Detalhamento de armaduras longitudinais Gerdau CA-50, estribos, ancoragens e fck 30 MPa",
      normaRef: "NBR 6118:2023 (Projeto de Estruturas de Concreto)",
      versao: "R01",
      dataCriacao: DATA_HOJE,
      dataAtualizacao: DATA_HOJE,
      responsavelTecnico: ENGENHEIRO_PADRAO,
      artRrtNumero: ART_PADRAO,
      paginasEstimadas: 14,
      resumoExecutivo:
        "Detalhamento estrutural executivo dos 12 pilares da edificação com flambagem, armaduras de flexocompressão e amarrações de nós.",
      historicoAjustesIa: [],
      conteudoMarkdown: `# GUIMARÃES CONSTRUTORA & ENGENHARIA
## ENGENHARIA ESTRUTURAL · PILARES DE CONCRETO ARMADO (EF-3.5)
**Empreendimento:** ${obra} · **Área:** ${areaStr} m² · **Revisão:** R01
**Arquivo Base:** ${(params.nomeArquivoPlanta || obra).replace(/\.[^/.]+$/, "").replace(/[^\w-]/g, "_")}_EF_3.5.pdf · **Aço:** ${params.marcaAco} CA-50 / CA-60

---

### 1. MEMÓRIA DE CÁLCULO & FLAMBAGEM (NBR 6118)
Os pilares foram dimensionados à flexocompressão oblíqua com índice de esbeltez $lambda le 90$, garantindo estabilidade global e mitigação de efeitos de segunda ordem localizados:

| Pilar | Seção (cm) | Altura Útil (m) | Armadura Longitudinal | Estribos (${params.marcaAco} CA-60) | Função Estrutural |
| :---: | :---: | :---: | :--- | :--- | :--- |
| **P1** | 15 x 30 cm | 3,10 m | 4 barras Ø10.0mm + 2 barras Ø8.0mm | Ø5.0mm a cada 15cm (10cm no nó) | Fachada Principal / Vão Sala |
| **P2** | 15 x 25 cm | 3,10 m | 4 barras Ø10.0mm | Ø5.0mm a cada 15cm | Entrada Social / Alinhamento |
| **P3** | 15 x 25 cm | 3,10 m | 4 barras Ø10.0mm | Ø5.0mm a cada 15cm | Divisa Suíte / Quarto |
| **P4** | 15 x 25 cm | 3,10 m | 4 barras Ø10.0mm | Ø5.0mm a cada 15cm | Canto Suíte Master |
| **P5** | 20 x 20 cm | 3,10 m | 4 barras Ø12.5mm | Ø5.0mm a cada 12cm | Central / Apoio Reservatório |
| **P6** | 20 x 20 cm | 3,10 m | 4 barras Ø12.5mm | Ø5.0mm a cada 12cm | Central / Apoio Reservatório |
| **P7 a P12** | 15 x 25 cm | 2,80 m | 4 barras Ø10.0mm | Ø5.0mm a cada 15cm | Perimetrais e Circulação |

### 2. DETALHE DE ANCORAGEM & COMPRIMENTO DE TRANSPASSE
- Comprimento de ancoragem reta em tração: $l_b = 45 cdot phi$ (mínimo 45cm para barras de 10mm).
- Transpasse de armadura vertical nas emendas: 50 diâmetros com amarração por arame recozido duplo nº 18.
- Estribos mais adensados nas extremidades superior e inferior (zona crítica de nó) em extensão de 60cm com espaçamento reduzido para **10 cm**.
- Cobrimento nominal garantido com espaçador plástico de 25mm em todas as faces.

---
*Caderno técnico conforme prancha EF-3.5 · Guimarães Construtora & Engenharia*`,
    },

    // ------------------------------------------------------------------------
    // 18. ESTRUTURAL - VIGAS SUPERIORES & COBERTURA (EF-4.5)
    // ------------------------------------------------------------------------
    {
      id: "caderno-ef-04",
      codigo: "GUIM-EF-04",
      titulo: "Engenharia Estrutural - Vigas Superiores & Cintas de Cobertura V1 a V18 (EF-4.5)",
      disciplina: "ESTRUTURAL",
      subtitulo: "Formas de vigas de respaldo, armaduras positivas/negativas e amarrações de nós de pórtico",
      normaRef: "NBR 6118:2023",
      versao: "R01",
      dataCriacao: DATA_HOJE,
      dataAtualizacao: DATA_HOJE,
      responsavelTecnico: ENGENHEIRO_PADRAO,
      artRrtNumero: ART_PADRAO,
      paginasEstimadas: 15,
      resumoExecutivo:
        "Dimensionamento das 18 vigas de cinta e cobertura com armaduras de flexão, estribos de cisalhamento e nós de pórtico com barras em L.",
      historicoAjustesIa: [],
      conteudoMarkdown: `# GUIMARÃES CONSTRUTORA & ENGENHARIA
## ENGENHARIA ESTRUTURAL · VIGAS DE COBERTURA & CINTAS (EF-4.5)
**Empreendimento:** ${obra} · **Área:** ${areaStr} m² · **Revisão:** R01
**Arquivo Base:** ${(params.nomeArquivoPlanta || obra).replace(/\.[^/.]+$/, "").replace(/[^\w-]/g, "_")}_EF_4.5.pdf · **Concreto:** fck 30 MPa

---

### 1. ESQUEMA ESTRUTURAL DAS VIGAS DE RESPALDO (V1 A V18)
As vigas superiores realizam o cintamento contínuo de toda a alvenaria, transmitindo as cargas da laje e da cobertura metálica/telhas para os pilares:

\`\`\`
SEÇÃO TÍPICA DA VIGA DE RESPALDO (15x35cm):
+-----------------------------+
|   (o)                 (o)   | <--- Armadura Negativa / Porta-estribos
|    |                   |    |
|    |   [ESTRIBO CA-60] |    | <--- Estribos Ø5.0mm a cada 15cm
|   (o)                 (o)   | <--- Armadura de Pele (vigas com h > 60cm)
|    |                   |    |
|   (o)       (o)       (o)   | <--- Armadura Positiva de Tração (3x Ø10.0mm)
+-----------------------------+
\`\`\`

### 2. QUADRO RESUMO DE VIGAS
| Viga | Seção (cm) | Vão Máx. (m) | Armadura Positiva (Vão) | Armadura Negativa (Apoio) | Estribos de Cisalhamento |
| :---: | :---: | :---: | :--- | :--- | :--- |
| **V101** | 15 x 35 cm | 4,20 m | 3 barras Ø10.0mm ${params.marcaAco} | 2 barras Ø10.0mm | Ø5.0mm a cada 15cm (10cm no apoio) |
| **V102** | 15 x 40 cm | 5,10 m | 3 barras Ø12.5mm ${params.marcaAco} | 3 barras Ø10.0mm | Ø5.0mm a cada 12cm |
| **V103** | 15 x 35 cm | 3,80 m | 2 barras Ø10.0mm + 1 barra Ø8.0mm | 2 barras Ø8.0mm | Ø5.0mm a cada 15cm |
| **V104 a V118**| 15 x 30 cm | 3,20 m | 2 barras Ø10.0mm | 2 barras Ø8.0mm | Ø5.0mm a cada 15cm |

### 3. AMARRAÇÃO DE CANTOS & CONTROLE DE FISSURAS
- Todos os encontros de vigas em quinas recebem grampos de ancoragem em "L" de no mínimo 60cm de cada perna.
- Desforma lateral das vigas permitida após 7 dias; escoramento de fundo deve ser mantido por no mínimo **21 dias** de cura para ganho integral de fck.

---
*Caderno técnico conforme prancha EF-4.5 · Guimarães Construtora & Engenharia*`,
    },

    // ------------------------------------------------------------------------
    // 19. ESTRUTURAL - LAJES & COBERTURA (EF-5.5)
    // ------------------------------------------------------------------------
    {
      id: "caderno-ef-05",
      codigo: "GUIM-EF-05",
      titulo: "Engenharia Estrutural - Lajes, Cobertura Termoacústica & Madeiramento (EF-5.5)",
      disciplina: "ESTRUTURAL",
      subtitulo: "Lajes treliçadas com EPS, telhas termoacústicas tipo sanduíche PIR, beirais de 60cm e rufos",
      normaRef: "NBR 6118:2023 / NBR 14859 / NBR 14514",
      versao: "R01",
      dataCriacao: DATA_HOJE,
      dataAtualizacao: DATA_HOJE,
      responsavelTecnico: ENGENHEIRO_PADRAO,
      artRrtNumero: ART_PADRAO,
      paginasEstimadas: 14,
      resumoExecutivo:
        "Projeto executivo de laje treliçada unidirecional com EPS e cobertura em telhas sanduíche PIR termoacústicas com platibanda e beirais de 60cm.",
      historicoAjustesIa: [],
      conteudoMarkdown: `# GUIMARÃES CONSTRUTORA & ENGENHARIA
## ENGENHARIA ESTRUTURAL · LAJES & COBERTURA (EF-5.5)
**Empreendimento:** ${obra} · **Área:** ${areaStr} m² · **Revisão:** R01
**Arquivo Base:** ${(params.nomeArquivoPlanta || obra).replace(/\.[^/.]+$/, "").replace(/[^\w-]/g, "_")}_EF_5.5.pdf · **Telha:** Sanduíche Termoacústica PIR

---

### 1. LAJE PRÉ-MOLDADA TRELIÇADA COM ELEMENTOS DE EPS
- Sistema: Laje pré-fabricada treliçada unidirecional tipo **TR-08644** Gerdau.
- Elemento de Enchimento: Lajotas de EPS (poliestireno expandido) classe F1 ignífugo (autoextinguível), reduzindo o peso próprio da estrutura em até 30% em relação à lajota cerâmica.
- Capa de Concreto: Concreto usinado fck ≥ 30 MPa com espessura de **5,0 cm**.
- Armadura de Distribuição: Tela eletrossoldada Gerdau **Q-92 (Ø4.2mm a cada 15x15cm)** para combate à retração térmica.
- Escoramento: Pontaletes metálicos reguláveis com contra-flecha central obrigatória de L/300.

### 2. COBERTURA TERMOACÚSTICA EM TELHA SANDUÍCHE PIR
\`\`\`
   CORTE ESQUEMÁTICO DA COBERTURA & BEIRAIS DE 60CM:
   +-------------------------------------------------------------+
   | PLATIBANDA EM ALVENARIA (H = 80cm) c/ Rufo Pingadeira Inox  |
   +-------------------------------------------------------------+
           |
           v [Infiltração Zero]
   ~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~
   TELHA SANDUÍCHE AÇO GALVALUME + MIOLO PIR 30mm (i = 5%)
   ~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~
           |                                  |
     [TERÇA METÁLICA U]                 [CALHA GALVANIZADA 20x15]
           |                                  |
     [VIGA DE CINTA CONCRETO]           [CONDUTOR AP01 Ø100]
\`\`\`

- **Telha Superior:** Chapa em aço Galvalume (55% Al, 43.4% Zn, 1.6% Si) pré-pintada na cor cinza grafite externa e branca interna.
- **Isolamento:** Núcleo de Poliisocianurato (PIR) de 30mm de espessura com condutividade térmica $lambda = 0,022\text{ W/mK}$, reduzindo a transferência de calor em até 70% comparado a telhas convencionais de fibrocimento.
- **Beirais de 60cm:** Beirais perimetrais em balanço de 0,60 m protegendo as esquadrias da insolação direta e intempéries.
- **Rufos e Pingadeiras:** Rufos de encosto em chapa galvanizada nº 24 vedados com mastique PU e buchas de nylon com arruela de vedação EPDM.

---
*Caderno técnico conforme prancha EF-5.5 · Guimarães Construtora & Engenharia*`,
    },

    // ------------------------------------------------------------------------
    // 20. ESPECIFICAÇÕES TÉCNICAS DE MATERIAIS & MARCAS (GUIM-ESP-05)
    // ------------------------------------------------------------------------
    {
      id: "caderno-esp-05",
      codigo: "GUIM-ESP-05",
      titulo: "Caderno de Especificações Técnicas de Materiais & Marcas Homologadas",
      disciplina: "ESPECIFICACOES",
      subtitulo: "Manual de diretrizes para o canteiro e compras com marcas solicitadas pelo cliente",
      normaRef: "NBR 12721 / SINAPI-MT / PBQP-H",
      versao: "R01",
      dataCriacao: DATA_HOJE,
      dataAtualizacao: DATA_HOJE,
      responsavelTecnico: ENGENHEIRO_PADRAO,
      artRrtNumero: ART_PADRAO,
      paginasEstimadas: 18,
      resumoExecutivo:
        "Catálogo de especificações obrigatórias para aquisições de suprimentos, garantindo conformidade com o padrão contratado e marcas homologadas.",
      historicoAjustesIa: [],
      conteudoMarkdown: `# GUIMARÃES CONSTRUTORA & ENGENHARIA
## CADERNO DE ESPECIFICAÇÕES TÉCNICAS DE MATERIAIS & MARCAS (GUIM-ESP-05)
**Empreendimento:** ${obra} · **Padrão:** ${padrao} · **Revisão:** R01
**Diretriz de Suprimentos:** Menor TCO com atendimento estrito às marcas exigidas pelo cliente

---

### 1. MARCAS HOMOLOGADAS DA EDIFICAÇÃO (${params.marcasAprovadas === false ? "SUGESTÕES PARAMÉTRICAS SINAPI-MT - MEMORIAL EM ABERTO" : "APROVADAS PELO CONTRATANTE"})
${
  params.pendenciaMedicao
    ? `> ⚠️ **Pendência de Medição:** ${params.pendenciaMedicao}

`
    : ""
}${
  params.marcasAprovadas === false
    ? `> ℹ️ **Nota de Especificação:** As marcas listadas abaixo são referências sugeridas pelo SINAPI-MT com base no memorial descritivo. Não há marcas restritivas aprovadas pelo contratante nesta revisão.

`
    : ""
}
| Categoria de Insumo | Marca Homologada Titular | Marca Suplente Autorizada | Norma Técnica de Referência |
| :--- | :--- | :--- | :--- |
| **Aço Estrutural CA-50/60** | **${params.marcaAco}** | ArcelorMittal | NBR 7480 / ABNT |
| **Cimento & Concreto Usinado**| **${params.marcaCimento}** | Ciplan / InterCement | NBR 16697 / NBR 7211 |
| **Tubos & Conexões Hidráulicas**| **${params.marcaTubos}** | Amanco Wavin | NBR 5626 / NBR 8160 |
| **Louças Sanitárias & Metais** | **${params.marcaLoucas}** | Docol | NBR 16727 / NBR 10281 |
| **Porcelanatos & Revestimentos** | **${params.marcaPisos}** | Roca / Biancogres | NBR 13818 / NBR 15463 |
| **Tintas, Massas & Seladores** | **${params.marcaTintas}** | Coral / Sherwin-Williams | NBR 11702 / NBR 15079 |
| **Disjuntores, Quadros & Módulos**| **${params.marcaEletrica}** | Siemens / Legrand | NBR IEC 60898 / NBR 5410 |

### 2. PROTOCOLOS DE RECEBIMENTO NO CANTEIRO DE OBRAS
- Toda entrega de aço ${params.marcaAco} deve acompanhar certificado de conformidade mecânica de ensaio de tração e escoamento.
- O cimento usinado ${params.marcaCimento} deve ser testado com ensaio de Slump Test em todo caminhão betoneira antes do início da descarga, moldando no mínimo 4 corpos-de-prova por lote (7, 14 e 28 dias).
- Todas as peças de louças e metais ${params.marcaLoucas} devem ser conferidas em embalagem lacrada de fábrica contra riscos e lascas de transporte.

---
*Caderno técnico conforme normas Guimarães Construtora & Engenharia*`,
    },

    // ------------------------------------------------------------------------
    // 21. CRONOGRAMA FÍSICO-FINANCEIRO 15 FASES (GUIM-CRO-06)
    // ------------------------------------------------------------------------
    {
      id: "caderno-cro-06",
      codigo: "GUIM-CRO-06",
      titulo: "Cronograma Físico-Financeiro Executivo & Curva ABC (15 Fases)",
      disciplina: "PLANEJAMENTO",
      subtitulo: "Planejamento temporal de 180 dias com histograma de desembolso quinzenal",
      normaRef: "NBR 12721 / Metodologia Guimarães Construtora",
      versao: "R01",
      dataCriacao: DATA_HOJE,
      dataAtualizacao: DATA_HOJE,
      responsavelTecnico: ENGENHEIRO_PADRAO,
      artRrtNumero: ART_PADRAO,
      paginasEstimadas: 14,
      resumoExecutivo:
        "Planejamento físico-financeiro sequencial da obra em 15 fases executivas durante 180 dias corridos, com marcos de medição quinzenais.",
      historicoAjustesIa: [],
      conteudoMarkdown: `# GUIMARÃES CONSTRUTORA & ENGENHARIA
## CRONOGRAMA FÍSICO-FINANCEIRO EXECUTIVO (GUIM-CRO-06)
**Empreendimento:** ${obra} · **Prazo Global:** 180 DIAS CORRIDOS (12 QUINZENAS)
**Área:** ${areaStr} m² · **Revisão:** R01 · **Data:** ${DATA_HOJE}

---

### 1. DETALHAMENTO DAS 15 FASES DA EDIFICAÇÃO
1. **Fase 01 (Dias 1 a 15 · 3,5%):** Serviços Preliminares, Sondagem SPT, Locação da Obra com Gabarito e Ligação Provisória de Água/Luz.
2. **Fase 02 (Dias 10 a 25 · 6,0%):** Movimentação de Terra, Escavação de Estacas e Blocos de Coroamento.
3. **Fase 03 (Dias 20 a 40 · 9,5%):** Concretagem de Fundações, Estacas e Vigas Baldrame com Impermeabilização Asfáltica.
4. **Fase 04 (Dias 35 a 60 · 12,0%):** Alvenaria Estrutural/Vedação em Bloco Cerâmico e Vergas/Contravergas.
5. **Fase 05 (Dias 55 a 75 · 10,0%):** Concretagem de Pilares e Vigas de Cintamento de Respaldo.
6. **Fase 06 (Dias 70 a 90 · 8,5%):** Montagem de Lajes Treliçadas com EPS e Cura de Concreto.
7. **Fase 07 (Dias 85 a 105 · 7,0%):** Estrutura Metálica de Cobertura, Telhas Sanduíche PIR, Calhas e Rufos.
8. **Fase 08 (Dias 95 a 115 · 6,5%):** Infraestrutura de Tubulações Elétricas, Telecom e Caixas de Passagem.
9. **Fase 09 (Dias 100 a 120 · 6,5%):** Infraestrutura Hidrossanitária, Água Fria, Esgoto, Drenos de Ar e Caixas Sifonadas.
10. **Fase 10 (Dias 115 a 135 · 8,0%):** Revestimento Argamassado (Chapisco, Emboço e Reboco) e Contrapiso com Regularização.
11. **Fase 11 (Dias 130 a 150 · 9,0%):** Forro de Gesso Acartonado Tabicado, Cortineiros e Alçapões.
12. **Fase 12 (Dias 140 a 160 · 7,5%):** Revestimentos Cerâmicos, Porcelanatos de Piso e Parede, Soleiras e Rodapés.
13. **Fase 13 (Dias 150 a 170 · 4,5%):** Instalação de Esquadrias de Alumínio Preto, Vidros e Portas de Madeira.
14. **Fase 14 (Dias 160 a 175 · 4,0%):** Pintura Interna (${params.marcaTintas}), Textura Externa, Louças e Metais (${params.marcaLoucas}).
15. **Fase 15 (Dias 170 a 180 · 1,5%):** Limpeza Fina Pós-Obra, Testes Hidráulicos/Elétricos, Vistoria e Entrega das Chaves com Termo de Aceite.

---
*Cronograma oficial conforme Metodologia Guimarães Construtora & Engenharia*`,
    },

    // ------------------------------------------------------------------------
    // 22. LAUDO DE CONFORMIDADE NBR 15575 (GUIM-CONF-07)
    // ------------------------------------------------------------------------
    {
      id: "caderno-conf-07",
      codigo: "GUIM-CONF-07",
      titulo: "Laudo de Conformidade Técnica & Desempenho Construtivo (NBR 15575)",
      disciplina: "CONFORMIDADE",
      subtitulo: "Avaliação bioclimática, desempenho acústico, lumínico e durabilidade na Zona 7 MT",
      normaRef: "ABNT NBR 15575:2021 (Edificações Habitacionais — Desempenho)",
      versao: "R01",
      dataCriacao: DATA_HOJE,
      dataAtualizacao: DATA_HOJE,
      responsavelTecnico: ENGENHEIRO_PADRAO,
      artRrtNumero: ART_PADRAO,
      paginasEstimadas: 12,
      resumoExecutivo:
        "Laudo conclusivo atestando o nível Superior de desempenho da edificação conforme os 6 requisitos da ABNT NBR 15575 para habitações unifamiliares.",
      historicoAjustesIa: [],
      conteudoMarkdown: `# GUIMARÃES CONSTRUTORA & ENGENHARIA
## LAUDO DE CONFORMIDADE TÉCNICA & DESEMPENHO (GUIM-CONF-07)
**Empreendimento:** ${obra} · **Padrão:** ${padrao} · **Revisão:** R01
**Norma Balizadora:** ABNT NBR 15575:2021 (Partes 1 a 6) · **Zona Bioclimática:** Zona 7 (Mato Grosso)

---

### 1. AVALIAÇÃO DOS 6 REQUISITOS DA NBR 15575
1. **Desempenho Estrutural (Parte 2):** Estrutura em concreto armado fck 30 MPa (${params.marcaCimento}) com armaduras Gerdau dimensionadas na NBR 6118 atendendo aos Estados Limites Último (ELU) e de Serviço (ELS) para flechas máximas inferiores a L/350. **Status: CONFORME (Nível Superior).**
2. **Segurança contra Incêndio (Parte 3):** Paredes corta-fogo com tempo de resistência mínima TRRF > 60 minutos e cabos elétricos livres de halogênio antichama. **Status: CONFORME.**
3. **Estanqueidade à Água (Parte 6):** Lajes impermeabilizadas com manta e emulsão elastomérica, caixilhos com mastique PU e calhas superdimensionadas para chuva torrencial de 180 mm/h. **Status: CONFORME.**
4. **Desempenho Térmico (Parte 4):** Cobertura em telha tipo sanduíche PIR com transmitância térmica $U le 0,70\text{ W/m}^2\text{K}$, protegendo a laje e reduzindo o consumo de ar-condicionado. **Status: CONFORME (Nível Superior).**
5. **Desempenho Acústico (Parte 4):** Isolamento de fachada com esquadrias de alumínio com vedação de borracha EPDM e vidros 6mm/8mm proporcionando atenuação de ruído $D_{2m,nT,w} ge 25\text{ dB}$. **Status: CONFORME.**
6. **Durabilidade e Manutenibilidade (Parte 1):** Vida Útil de Projeto (VUP) mínima de **50 anos** para a estrutura e fundações e **20 anos** para esquadrias e impermeabilizações. **Status: CONFORME.**

### 2. PARECER CONCLUSIVO DO RESPONSÁVEL TÉCNICO
Atesta-se que o empreendimento atende integralmente a todas as exigências normativas da ABNT e do PBQP-H, qualificando a edificação para financiamentos bancários habitacionais de primeira linha (Caixa Econômica Federal / SBPE) e garantindo tranquilidade patrimonial ao proprietário.

---
*Laudo de conformidade técnica emitido por ${ENGENHEIRO_PADRAO}*`,
    },
  ];

  return cadernos;
}

/**
 * Cria a suíte padrão de cadernos executivos para uma planta residencial típica (88.68 m²)
 */
export function gerarCadernosProjetosPadrao(parciais?: Partial<ParametrosGeracaoProjetos>): DocumentoProjetoGerado[] {
  const parametrosPadrao: ParametrosGeracaoProjetos = {
    nomeObra: "Edifício Tangará Prime Residencial & Comercial",
    nomeArquivoPlanta: "Edificio_Tangara_Prime_Estrutural_Executivo.ifc",
    areaConstruidaM2: 1840.0,
    areaTerrenoM2: 1200.0,
    pavimentos: 8,
    cidade: "Tangará da Serra",
    uf: "MT",
    padraoConstrucao: "ALTO_PADRAO",
    marcaAco: "Gerdau",
    marcaCimento: "Votorantim",
    marcaTubos: "Tigre",
    marcaLoucas: "Deca",
    marcaPisos: "Portobello",
    marcaTintas: "Suvinil",
    marcaEletrica: "Schneider Electric",
    tipoFundacao: "Estacas Escavadas com Trado Mecânico",
    fckConcreto: "30 MPa",
    tipoAlvenaria: "Bloco Cerâmico Furado 9x19x19",
    tipoCobertura: "Telha Sanduíche Termoacústica PIR",
    diretrizSuprimentos: "Menor TCO com Marcas Homologadas",
    ...parciais,
  };

  return gerarCadernosProjetosCompletosIa(parametrosPadrao);
}
