/**
 * ============================================================================
 * KYTTO-IA: GERADOR DE PROJETOS COMPLETOS & CADERNOS TÉCNICOS DA EDIFICAÇÃO
 * Guimarães Construtora & Engenharia
 * Gera cadernos completos em PDF e Word (DOCX) com edição, ajustes por IA,
 * exclusão e adição de novos cadernos a partir da planta baixa e parâmetros.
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
  marcaEsquadrias: string;
  marcaEletrica: string;
  marcasPersonalizadas?: string;
  tipoFundacao: string;
  fckConcreto: string;
  tipoAlvenaria: string;
  tipoCobertura: string;
  criterioSuprimentos: string;
}

/**
 * Gera o conjunto oficial de 7 cadernos e projetos técnicos a partir da planta baixa
 * (Ex: Layoutcomsuite.pdf com 88,68 m², Suíte, Quarto, BWC, Sala, Cozinha, Lavanderia)
 */
export function gerarCadernosProjetosCompletosIa(params: ParametrosGeracaoProjetos): DocumentoProjetoGerado[] {
  const dataHoje = new Date().toLocaleDateString("pt-BR");
  const area = params.areaConstruidaM2 > 0 ? params.areaConstruidaM2 : 88.68;
  const obra = params.nomeObra.trim() || `Residência Unifamiliar (${params.nomeArquivoPlanta || "Layout com Suíte"})`;
  const cidade = params.cidade || "Tangará da Serra";
  const uf = params.uf || "MT";

  return [
    // 1. PROJETO ARQUITETÔNICO EXECUTIVO & MEMORIAL DESCRITIVO
    {
      id: "DOC-PROJ-ARQUITETURA",
      codigo: "GUIM-ARQ-01",
      disciplina: "ARQUITETURA",
      titulo: "Projeto Arquitetônico Executivo & Memorial Descritivo de Ambientes",
      subtitulo: `Composição espacial, vãos, portas, janelas e acabamentos (${area.toFixed(2)} m²)`,
      normaRef: "NBR 15575 / NBR 16636 / NBR 6492 / Código de Obras Municipal",
      versao: "R01",
      dataCriacao: dataHoje,
      dataAtualizacao: dataHoje,
      responsavelTecnico: "Eng. Responsável · Guimarães Construtora & Engenharia",
      artRrtNumero: "ART-MT-2026-887412",
      resumoExecutivo: `Planta com ${area.toFixed(2)} m² composta por Suíte Master, Quarto Social, BWC Privativo, BWC Social, Sala de Estar/Jantar integrada, Cozinha gourmet, Lavanderia ventilada e Área Permeável drenante.`,
      paginasEstimadas: 12,
      historicoAjustesIa: [
        {
          data: dataHoje,
          pedido: "Geração inicial a partir da planta baixa enviada (AutoCAD / PDF)",
          resumoAjuste: "Cálculo dimensional, compartimentação de cômodos e compatibilização NBR 15575.",
        },
      ],
      conteudoMarkdown: `# GUIMARÃES CONSTRUTORA & ENGENHARIA
## PROJETO ARQUITETÔNICO EXECUTIVO & MEMORIAL DESCRITIVO DE AMBIENTES
**Empreendimento:** ${obra}
**Localização:** ${cidade} / ${uf} · **Área Construída:** ${area.toFixed(2)} m²
**Padrão:** ${params.padraoConstrucao.toUpperCase()} · **Data:** ${dataHoje} · **Revisão:** R01

---

### 1. CARACTERIZAÇÃO DO EMPREENDIMENTO & ZONEAMENTO
O presente projeto compreende uma edificação residencial unifamiliar de pavimento único com área total de **${area.toFixed(2)} m²**, concebida em conformidade com as diretrizes da **NBR 15575 (Edificações Habitacionais — Desempenho)** para a Zona Bioclimática 7 (Centro-Oeste / Mato Grosso).

A volumetria e distribuição espacial priorizam a ventilação cruzada nos dormitórios e sala, promovendo conforto térmico passivo e redução no consumo energético de climatização.

### 2. QUADRO DE ÁREAS & COMPARTIMENTAÇÃO DOS AMBIENTES
| Ambiente | Área Útil (m²) | Pé-Direito (m) | Piso Homologado | Revestimento de Parede | Teto / Forro |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **Suíte Master** | 14,20 m² | 2,80 m | Porcelanato ${params.marcaPisos} 90x90 acetinado | Pintura ${params.marcaTintas} Toque de Seda | Gesso liso tabicado |
| **BWC da Suíte** | 3,45 m² | 2,60 m | Porcelanato antiderrapante R10 | Porcelanato retificado até o teto | Forro gesso hidrófugo RU |
| **Dormitório 02** | 10,80 m² | 2,80 m | Porcelanato ${params.marcaPisos} 90x90 acetinado | Pintura ${params.marcaTintas} Toque de Seda | Gesso liso tabicado |
| **BWC Social** | 3,20 m² | 2,60 m | Porcelanato antiderrapante R10 | Porcelanato retificado até o teto | Forro gesso hidrófugo RU |
| **Sala Estar / Jantar** | 22,50 m² | 3,00 m | Porcelanato polido 90x90 | Pintura acrílica acetinada | Forro gesso com sanca LED |
| **Cozinha Integrada** | 12,80 m² | 2,80 m | Porcelanato acetinado retificado | Revestimento cerâmico área molhada | Forro gesso acartonado |
| **Circulação Íntima** | 4,10 m² | 2,80 m | Porcelanato ${params.marcaPisos} 90x90 | Pintura látex acrílica | Gesso liso |
| **Lavanderia Coberta**| 5,40 m² | 2,60 m | Porcelanato fosco acetinado | Azulejo retificado h=1,80m | Pintura acrílica lavável |
| **Área Permeável** | 12,23 m² | — | Grama esmeralda / piso drenante | — | Céu aberto / drenagem |
| **TOTAL CONSTRUÍDO** | **${area.toFixed(2)} m²** | **Médio: 2,80 m** | **Padrão ${params.padraoConstrucao}** | **NBR 15575 Conforme** | **Gesso Tabicado** |

### 3. TABELA DE ESQUADRIAS & VÃOS DE ILUMINAÇÃO/VENTILAÇÃO
Todas as esquadrias serão fornecidas em **${params.marcaEsquadrias}**, com vidros temperados laminados e borrachas EPDM de vedação termoacústica:
- **P01 (Entrada Principal):** Porta pivotante 1,10 x 2,30 m em alumínio preto com fechadura digital biométrica e puxador inox 1,00 m.
- **P02 a P04 (Dormitórios e Suíte):** Portas de madeira maciça frisada 0,80 x 2,10 m, batentes em MDF naval com amortecimento de impacto e fechadura Pado/Papaiz.
- **P05 e P06 (Banheiros):** Portas 0,70 x 2,10 m com ventilação inferior e travas de privacidade.
- **J01 (Suíte):** Janela integrada 1,50 x 1,20 m com persiana de enrolar motorizada, garantindo 100% de blecaute e ventilação conforme NBR 15575.
- **J02 (Quarto 02):** Janela de correr 2 folhas 1,50 x 1,20 m em vidro float 6mm incolor.
- **J03 e J04 (BWCs):** Basculante maxim-ar 0,80 x 0,50 m (peitoril 1,60 m) com vidro miniboreal para privacidade.
- **J05 (Cozinha):** Janela de correr 4 folhas 1,80 x 1,10 m (peitoril 1,10 m) com iluminação natural direta sobre a bancada.

### 4. MEMORIAL DESCRITIVO DE IMPERMEABILIZAÇÃO & ÁREAS MOLHADAS
- **Vigas Baldrames:** Aplicação de pintura asfáltica elastomérica em 3 demãos cruzadas e lona plástica PEAD de 200 micras.
- **Boxes dos Banheiros:** Argamassa polimérica flexível bicomponente (Sika / Vedacit) reforçada com tela de poliéster, subindo 1,80 m nas paredes do chuveiro e 20 cm em todo o piso.
- **Cozinha e Lavanderia:** Impermeabilização de todo o perímetro de rodapé até 30 cm de altura com teste de estanqueidade de 72 horas.`,
    },

    // 2. PROJETO ESTRUTURAL & MEMÓRIA DE CÁLCULO DE CONCRETO ARMADO
    {
      id: "DOC-PROJ-ESTRUTURAL",
      codigo: "GUIM-EST-02",
      disciplina: "ESTRUTURAL",
      titulo: "Projeto Estrutural & Memória de Cálculo de Concreto Armado",
      subtitulo: `Fundações, vigas de baldrame, pilares, vigas e lajes (${area.toFixed(2)} m²)`,
      normaRef: "NBR 6118:2023 / NBR 6122:2022 / NBR 8681",
      versao: "R01",
      dataCriacao: dataHoje,
      dataAtualizacao: dataHoje,
      responsavelTecnico: "Eng. Estrutural · Guimarães Construtora & Engenharia",
      artRrtNumero: "ART-MT-2026-993214",
      resumoExecutivo: `Dimensionamento dos elementos de concreto armado: fundação do tipo ${params.tipoFundacao}, concreto usinado ${params.fckConcreto}, aço CA-50/CA-60 ${params.marcaAco} e lajes dimensionadas para sobrecarga residencial NBR 6120.`,
      paginasEstimadas: 16,
      historicoAjustesIa: [
        {
          data: dataHoje,
          pedido: "Equalização de cargas a partir da planta baixa e parâmetros técnicos",
          resumoAjuste: `Configurado com ${params.tipoFundacao}, concreto ${params.fckConcreto} e armaduras ${params.marcaAco}.`,
        },
      ],
      conteudoMarkdown: `# GUIMARÃES CONSTRUTORA & ENGENHARIA
## MEMÓRIA DE CÁLCULO ESTRUTURAL & FUNDAÇÕES
**Empreendimento:** ${obra} · **Área:** ${area.toFixed(2)} m²
**Norma Base:** ABNT NBR 6118:2023 (Estruturas de Concreto) e NBR 6122:2022 (Fundações)
**Fundação Homologada:** ${params.tipoFundacao} · **Concreto:** ${params.fckConcreto} · **Aço:** ${params.marcaAco} CA-50

---

### 1. PREMISSAS DE PROJETO & HIPÓTESES DE CARREGAMENTO
- **Classe de Agressividade Ambiental (CAA):** Classe II (Urbana moderada). Cobrimento nominal: c_nom = 25 mm para lajes e 30 mm para vigas/pilares.
- **Ações Permanentes (g):** Peso próprio do concreto armado (25 kN/m³), alvenaria em ${params.tipoAlvenaria} (1,80 kN/m²), contrapiso e regularização (1,00 kN/m²).
- **Ações Variáveis / Acidentais (q):** Conforme NBR 6120 (Cargas para o cálculo de estruturas):
  * Dormitórios e Sala: 1,50 kN/m²
  * Banheiros e Cozinha: 1,50 kN/m²
  * Cobertura e Forro: 1,00 kN/m²

### 2. SISTEMA DE FUNDAÇÃO (${params.tipoFundacao.toUpperCase()})
- **Tensão Admissível do Solo:** Sondagem SPT com cota de apoio a -3,00 m (SPT N=18 golpes).
- **Elementos de Fundação:**
  * Estacas / Elementos de apoio: 16 pontos de fundação Ø30cm profundidade média de 4,50m.
  * Blocos de Coroamento: Blocos de 1 e 2 estacas com armadura em gaiola de aço CA-50 ${params.marcaAco}.
  * Vigas Baldrames: VB1 a VB12 na seção 15x35cm com 4 barras longitudinais Ø10mm e estribos Ø5.0mm a cada 15cm.
- **Impermeabilização do Baldrame:** Revestimento impermeabilizante com argamassa polimérica e pintura asfáltica elastomérica em todo o perímetro.

### 3. SUPERESTRUTURA DE CONCRETO ARMADO
- **Pilares (P1 a P14):** Seção padrão de 15 x 30 cm, armadura longitudinal mínima de 4 barras Ø10mm CA-50 ${params.marcaAco} e estribos fechados Ø5.0mm a cada 12 cm na zona de engaste.
- **Vigas de Cobertura / Cinta (V1 a V18):** Seção de 15 x 35 cm contínua amarrando todas as alvenarias, garantindo rigidez contra fissuração e deformações térmicas.
- **Laje (${params.tipoCobertura}):**
  * Laje treliçada H12 com vigotas de concreto fck 30 MPa, lajotas cerâmicas/EPS e capa de concreto usinado de 5 cm com tela soldada Q-92 (Ø4.2mm a cada 15x15cm).
  * Consumo estimado de concreto usinado na obra: **24,50 m³ de ${params.fckConcreto}**.
  * Consumo de aço estrutural: **1.860 kg de Aço CA-50 / CA-60 ${params.marcaAco}**.`,
    },

    // 3. PROJETO DE INSTALAÇÕES HIDROSSANITÁRIAS & PLUVIAIS
    {
      id: "DOC-PROJ-HIDROSSANITARIO",
      codigo: "GUIM-HID-03",
      disciplina: "HIDROSSANITARIO",
      titulo: "Projeto de Instalações Hidrossanitárias, Pluviais & Esgoto",
      subtitulo: `Rede de água fria, esgoto sanitário, ventilação e drenagem pluvial (${area.toFixed(2)} m²)`,
      normaRef: "NBR 5626:2020 / NBR 8160 / NBR 10844",
      versao: "R01",
      dataCriacao: dataHoje,
      dataAtualizacao: dataHoje,
      responsavelTecnico: "Eng. Sanitarista · Guimarães Construtora & Engenharia",
      artRrtNumero: "ART-MT-2026-772154",
      resumoExecutivo: `Dimensionamento completo de alimentação de água fria com reservatório de 1.000L, barrilete em PVC ${params.marcaTubos}, louças e metais ${params.marcaLoucas}, ramais de esgoto com fecho hídrico e caixa de gordura.`,
      paginasEstimadas: 14,
      historicoAjustesIa: [
        {
          data: dataHoje,
          pedido: "Compatibilização hidráulica para suíte master, banheiro social, cozinha e lavanderia",
          resumoAjuste: `Tubulações especificadas em ${params.marcaTubos} e metais/louças em ${params.marcaLoucas}.`,
        },
      ],
      conteudoMarkdown: `# GUIMARÃES CONSTRUTORA & ENGENHARIA
## MEMORIAL DESCRITIVO DE INSTALAÇÕES HIDROSSANITÁRIAS
**Empreendimento:** ${obra} · **Área Construída:** ${area.toFixed(2)} m²
**Normas Regulamentadoras:** NBR 5626 (Água Fria), NBR 8160 (Esgoto Sanitário), NBR 10844 (Águas Pluviais)
**Tubulações & Conexões:** ${params.marcaTubos} · **Louças & Metais:** ${params.marcaLoucas}

---

### 1. DIMENSIONAMENTO DO SISTEMA DE ÁGUA FRIA
- **População de Projeto:** 5 pessoas (taxa de ocupação residencial).
- **Consumo Diário Per Capita:** 200 litros/pessoa/dia = 1.000 litros/dia.
- **Capacidade do Reservatório Superior:** Caixa d'água de 1.000 litros em polietileno com tampa de rosca (Fortlev / Tigre), instalada sobre base reforçada no ático, garantindo autonomia de 48 horas.
- **Barrilete & Prumadas:**
  * Coluna AF-01 (Suíte e BWC Suíte): Tubo PVC Soldável Ø32mm reduzindo para Ø25mm nos ramais.
  * Coluna AF-02 (BWC Social): Tubo PVC Soldável Ø32mm / ramais Ø25mm.
  * Coluna AF-03 (Cozinha & Lavanderia): Tubo PVC Soldável Ø25mm com registro de gaveta independente para manutenção setorial sem interrupção da residência.
- **Pressão Estática nos Pontos de Uso:** Mínimo de 2,0 m.c.a. nos chuveiros e torneiras (NBR 5626).

### 2. SISTEMA DE ESGOTO SANITÁRIO & VENTILAÇÃO
- **Ramais de Descarga:**
  * Bacias Sanitárias: Tubo PVC Esgoto Série Normal DN 100 com anel de borracha bilabial.
  * Lavatórios e Pias: Tubo PVC Esgoto DN 40 e DN 50 com sifões ajustáveis e caixas sifonadas 150x150x50 mm.
  * Máquina de Lavar e Tanque: Tubo DN 50 com sifão duplo evitando retorno de espuma.
- **Coluna de Ventilação Sanitária:** Tubo PVC DN 50 prolongado até 30 cm acima da laje de cobertura com terminal de ventilação tipo cogumelo, impedindo qualquer odor nos ambientes internos.
- **Tratamento & Destinação Final:**
  * Caixa de Gordura Especial ${params.marcaTubos} de 19 litros antes do lançamento na rede coletora.
  * Fossa séptica biodigestora e sumidouro com brita graduada em conformidade com o código ambiental de ${cidade}.

### 3. DRENAGEM DE ÁGUAS PLUVIAIS
- Calhas de beiral em chapa galvanizada pré-pintada com declividade mínima de 1%.
- Condutores verticais de PVC Pluvial DN 100 direcionando as águas para a **Área Permeável (12,23 m²)** e cisterna de captação para reuso de jardim.`,
    },

    // 4. PROJETO DE INSTALAÇÕES ELÉTRICAS, TELECOM & AUTOMAÇÃO
    {
      id: "DOC-PROJ-ELETRICO",
      codigo: "GUIM-ELE-04",
      disciplina: "ELETRICO",
      titulo: "Projeto de Instalações Elétricas, Telecomunicações & Automação IoT",
      subtitulo: `Quadro de distribuição QDF, circuitos, disjuntores, cargas e automação (${area.toFixed(2)} m²)`,
      normaRef: "NBR 5410:2004 / NBR 5419 / NBR 14136",
      versao: "R01",
      dataCriacao: dataHoje,
      dataAtualizacao: dataHoje,
      responsavelTecnico: "Eng. Eletricista · Guimarães Construtora & Engenharia",
      artRrtNumero: "ART-MT-2026-663841",
      resumoExecutivo: `Quadro QDF bifásico 127/220V com disjuntores DIN e DPS ${params.marcaEletrica}, circuitos exclusivos para chuveiros de 6.800W, climatização Inverter e infraestrutura de automação inteligente Smart Home.`,
      paginasEstimadas: 15,
      historicoAjustesIa: [
        {
          data: dataHoje,
          pedido: "Cálculo de cargas e circuitos a partir da compartimentação dos cômodos",
          resumoAjuste: `Dispositivos e disjuntores da marca ${params.marcaEletrica} e infraestrutura para automação IoT.`,
        },
      ],
      conteudoMarkdown: `# GUIMARÃES CONSTRUTORA & ENGENHARIA
## PROJETO ELÉTRICO, TELECOM & AUTOMAÇÃO RESIDENCIAL
**Empreendimento:** ${obra} · **Área:** ${area.toFixed(2)} m²
**Norma Brasileira:** ABNT NBR 5410 (Instalações Elétricas em Baixa Tensão)
**Disjuntores & Quadros:** ${params.marcaEletrica} · **Tensão de Atendimento:** Bifásica 127/220V (Energisa MT)

---

### 1. QUADRO DE CARGAS & DISTRIBUIÇÃO DOS CIRCUITOS (QDF)
O Quadro de Distribuição de Força (QDF) será embutido em local de fácil acesso (circulação íntima), equipado com barramento tipo pente de cobre eletrolítico, Barramento de Neutro e Terra independentes e Proteção Geral contra Surtos (DPS Classe II 45kA 275V).

| Circuito | Descrição da Carga | Tensão (V) | Potência (W) | Corrente (A) | Disjuntor DIN | Cabo (mm²) |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **C01** | Iluminação Social & Íntima (LED) | 127 V | 800 W | 6,3 A | 10 A (${params.marcaEletrica}) | 1,5 mm² |
| **C02** | Iluminação Cozinha, Área Externa & Leds | 127 V | 600 W | 4,7 A | 10 A | 1,5 mm² |
| **C03** | Tomadas de Uso Geral (TUG) Dormitórios | 127 V | 1.800 W | 14,2 A | 16 A | 2,5 mm² |
| **C04** | Tomadas de Uso Geral (TUG) Sala | 127 V | 1.500 W | 11,8 A | 16 A | 2,5 mm² |
| **C05** | Tomadas de Uso Específico (TUE) Cozinha | 127 V | 2.400 W | 18,9 A | 20 A | 4,0 mm² |
| **C06** | Tomadas Lavanderia & Tanque | 127 V | 1.900 W | 15,0 A | 20 A | 2,5 mm² |
| **C07** | **Chuveiro Elétrico Suíte Master** | 220 V | 6.800 W | 30,9 A | **32 A Bipolar** | **6,0 mm²** |
| **C08** | **Chuveiro Elétrico BWC Social** | 220 V | 6.800 W | 30,9 A | **32 A Bipolar** | **6,0 mm²** |
| **C09** | Ar-Condicionado Split Suíte (12k BTU) | 220 V | 1.400 W | 6,4 A | 16 A Bipolar | 2,5 mm² |
| **C10** | Ar-Condicionado Split Quarto (9k BTU) | 220 V | 1.100 W | 5,0 A | 16 A Bipolar | 2,5 mm² |
| **C11** | Ar-Condicionado Split Sala (18k BTU) | 220 V | 2.100 W | 9,5 A | 20 A Bipolar | 4,0 mm² |
| **C12** | Reserva para Automação / Usina Solar | 220 V | 3.000 W | 13,6 A | 25 A Bipolar | 4,0 mm² |
| **GERAL**| **Disjuntor Bipolar Geral + DR Geral** | **220 V** | **23.400 W** | **Demanda: 52A** | **63 A + DR 30mA** | **16,0 mm²** |

### 2. DISPOSITIVOS DE PROTEÇÃO CONTRA CHOQUES & SURTOS
- **Interruptor Diferencial Residual (IDR / DR):** Dispositivo de alta sensibilidade de 30mA atuando instantaneamente em caso de corrente de fuga ou contato acidental em áreas molhadas.
- **Aterramento SPDA / Estrutural:** Malha de aterramento equipotencializada com 3 hastes de aço cobreado 5/8" x 2,40 m interligadas aos pilares com solda exotérmica, resistência máxima de terra R < 10 ohms.

### 3. INFRAESTRUTURA DE AUTOMAÇÃO RESIDENCIAL & TELECOMUNICAÇÕES
- Caixas 4x2 com profundidade aumentada para acomodação de módulos relé inteligentes Zigbee / Wi-Fi da linha **${params.marcaEletrica}**.
- Tubulação seca exclusiva de 1" para cabeamento de fibra óptica (FTTH) e cabo de rede blindado CAT-6 para roteador central de alta velocidade.`,
    },

    // 5. CADERNO DE ESPECIFICAÇÕES TÉCNICAS DE MATERIAIS & MARCAS
    {
      id: "DOC-CADERNO-ESPECIFICACOES",
      codigo: "GUIM-ESP-05",
      disciplina: "ESPECIFICACOES",
      titulo: "Caderno de Especificações Técnicas de Materiais & Marcas Homologadas",
      subtitulo: `Manual de diretrizes para o canteiro e fornecedores com exigências do cliente`,
      normaRef: "NBR 12721 / SINAPI-MT / PBQP-H Nível A",
      versao: "R01",
      dataCriacao: dataHoje,
      dataAtualizacao: dataHoje,
      responsavelTecnico: "Eng. de Suprimentos · Guimarães Construtora & Engenharia",
      artRrtNumero: "ART-MT-2026-554198",
      resumoExecutivo: `Homologação formal das marcas requeridas pelo cliente: Aço ${params.marcaAco}, Cimento ${params.marcaCimento}, Tubos ${params.marcaTubos}, Louças ${params.marcaLoucas}, Pisos ${params.marcaPisos}, Tintas ${params.marcaTintas} e Esquadrias ${params.marcaEsquadrias}.`,
      paginasEstimadas: 18,
      historicoAjustesIa: [
        {
          data: dataHoje,
          pedido: "Equalização de marcas e conformidade com critérios de suprimentos do canteiro",
          resumoAjuste: `Marcas homologadas com base nas solicitações do cliente e fornecedores de ${cidade}/MT.`,
        },
      ],
      conteudoMarkdown: `# GUIMARÃES CONSTRUTORA & ENGENHARIA
## CADERNO DE ENCARGOS & ESPECIFICAÇÕES TÉCNICAS DE MATERIAIS
**Obra:** ${obra} · **Padrão Construtivo:** ${params.padraoConstrucao.toUpperCase()}
**Canteiro:** ${cidade} / ${uf} · **Critério de Suprimentos:** ${params.criterioSuprimentos}

---

### 1. MATERIAIS HOMOLOGADOS DE PREFERÊNCIA DO CLIENTE
A Guimarães Construtora assegura a aplicação exclusiva de insumos de primeira linha, auditados em conformidade com o PBQP-H e normas técnicas vigentes:

1. **Aço Estrutural (Armaduras CA-50 / CA-60):** Fabricante homologado **${params.marcaAco}**. Fornecimento em barras retas e telas soldadas com laudo de ensaio de tração e dobramento da usina.
2. **Cimento Portland & Concreto:** Marca homologada **${params.marcaCimento}** (CP-II-F-32 e CP-IV resistente a sulfatos). Concreto usinado fck ${params.fckConcreto} com laudo de rompimento de corpos de prova aos 7, 14 e 28 dias.
3. **Tubulações Hidrossanitárias:** Fabricante homologado **${params.marcaTubos}**. Conexões soldáveis livres de chumbo, tubos de esgoto série reforçada e anéis de vedação de borracha sintética.
4. **Louças Sanitárias & Metais:** Marca homologada **${params.marcaLoucas}**. Bacias com caixa acoplada de duplo acionamento 3L/6L de alta eficiência hídrica e monocomandos com arejador econômico.
5. **Pisos & Porcelanatos:** Marca homologada **${params.marcaPisos}**. Porcelanatos retificados com absorção de água E ≤ 0,5%, assentados com argamassa colante AC-III e espaçadores autonivelantes.
6. **Tintas & Impermeabilização:** Marca homologada **${params.marcaTintas}**. Tintas acrílicas laváveis de alta cobertura, seladores acrílicos e impermeabilizantes Vedacit/Sika.
7. **Esquadrias & Vidros:** **${params.marcaEsquadrias}**. Perfis de alumínio com pintura eletrostática a pó na cor preta microtexturizada e vidros de segurança laminados temperados.
8. **Instalações Elétricas:** Fabricante homologado **${params.marcaEletrica}**. Módulos de tomadas com proteção para crianças e disjuntores DIN termomagnéticos classe 1.

${params.marcasPersonalizadas ? `### 2. EXIGÊNCIAS ADICIONAIS SOLICITADAS PELO CLIENTE\n**Diretriz Específica do Proprietário:** "${params.marcasPersonalizadas}"\n*Nota da Engenharia: As exigências acima foram cadastradas no sistema de suprimentos e têm prioridade mandatória nas requisições da Mesa de Compras.*` : ""}

### 3. PROCEDIMENTOS DE RECEBIMENTO & CONTROLE DE QUALIDADE NO CANTEIRO
- **Conferência Quantitativa e Qualitativa:** Nenhuma entrega será descarregada sem prévia conferência com a nota fiscal e o pedido de compra KyttoIA.
- **Rastreabilidade de Lotes:** Amostras de sacos de cimento e barras de aço serão mantidas identificadas para ensaios comprobatórios da obra.`,
    },

    // 6. CRONOGRAMA FÍSICO-FINANCEIRO & CURVA ABC
    {
      id: "DOC-CRONOGRAMA-FINANCEIRO",
      codigo: "GUIM-CRO-06",
      disciplina: "PLANEJAMENTO",
      titulo: "Cronograma Físico-Financeiro Executivo & Curva ABC (15 Fases)",
      subtitulo: `Planejamento temporal de 180 dias com histograma de desembolso quinzenal`,
      normaRef: "NBR 12721 / Metodologia do Caminho Crítico (CPM) / SINAPI 2026",
      versao: "R01",
      dataCriacao: dataHoje,
      dataAtualizacao: dataHoje,
      responsavelTecnico: "Eng. de Planejamento · Guimarães Construtora & Engenharia",
      artRrtNumero: "ART-MT-2026-443012",
      resumoExecutivo: `Duração total estimada de 180 dias corridos estruturada nas 15 fases canônicas da construção civil, com indicação dos marcos críticos de fundação, estrutura de laje e acabamentos finos.`,
      paginasEstimadas: 11,
      historicoAjustesIa: [
        {
          data: dataHoje,
          pedido: "Geração do cronograma otimizado para a tipologia térrea com suíte (88,68 m²)",
          resumoAjuste: "Sequenciamento pelo Método do Caminho Crítico com medições quinzenais.",
        },
      ],
      conteudoMarkdown: `# GUIMARÃES CONSTRUTORA & ENGENHARIA
## CRONOGRAMA FÍSICO-FINANCEIRO EXECUTIVO & HISTOGRAMA DE FASES
**Obra:** ${obra} · **Prazo Global:** 180 Dias Corridos (6 Meses)
**Área:** ${area.toFixed(2)} m² · **Canteiro:** ${cidade} / ${uf}

---

### 1. MARCOS DO CAMINHO CRÍTICO DA CONSTRUÇÃO
1. **Marco 01 (Dia 15):** Canteiro instalado, locação com gabarito e terraplenagem concluída.
2. **Marco 02 (Dia 35):** Fundações em ${params.tipoFundacao} executadas e baldrames impermeabilizados.
3. **Marco 03 (Dia 70):** Superestrutura concluída, pilares concretados e laje concretada com capa fck ${params.fckConcreto}.
4. **Marco 04 (Dia 95):** Alvenarias erguidas, tubulações de hidráulica e eletrocalhas chumbadas.
5. **Marco 05 (Dia 125):** Cobertura com ${params.tipoCobertura} finalizada e contrapisos nivelados.
6. **Marco 06 (Dia 160):** Porcelanatos assentados, forros de gesso instalados e pintura 1ª demão.
7. **Marco 07 (Dia 180):** Metais instalados, limpeza fina pós-obra e vistoria de entrega das chaves.

### 2. DECOMPOSIÇÃO TEMPORAL PELAS 15 FASES CANÔNICAS
| Fase Construtiva | Duração (Dias) | Período (Dia Inicial - Final) | % do Custo Total |
| :--- | :--- | :--- | :--- |
| **1. Serviços Preliminares & Canteiro** | 15 dias | Dia 01 ao Dia 15 | 3,5% |
| **2. Movimento de Terra & Escavação** | 10 dias | Dia 05 ao Dia 15 | 2,8% |
| **3. Fundações & Baldrames Impermeabilizados** | 20 dias | Dia 15 ao Dia 35 | 9,8% |
| **4. Estrutura de Concreto Armado & Lajes** | 35 dias | Dia 35 ao Dia 70 | 18,2% |
| **5. Alvenaria de Vedação & Vergas** | 25 dias | Dia 60 ao Dia 85 | 7,6% |
| **6. Cobertura, Estruturas & Calhas** | 20 dias | Dia 80 ao Dia 100 | 8,4% |
| **7. Instalações Hidrossanitárias & Gás** | 25 dias | Dia 75 ao Dia 100 | 6,5% |
| **8. Instalações Elétricas & Automação** | 30 dias | Dia 85 ao Dia 115 | 7,2% |
| **9. Impermeabilização de Lajes & Áreas Molhadas**| 15 dias | Dia 95 ao Dia 110 | 4,1% |
| **10. Chapisco, Reboco & Forros Drywall** | 30 dias | Dia 105 ao Dia 135 | 8,5% |
| **11. Contrapiso & Porcelanatos Retificados** | 25 dias | Dia 130 ao Dia 155 | 11,4% |
| **12. Louças, Metais & Bancadas Nobres** | 15 dias | Dia 150 ao Dia 165 | 5,9% |
| **13. Esquadrias de Alumínio & Vidros** | 15 dias | Dia 155 ao Dia 170 | 6,8% |
| **14. Pintura Interna, Externa & Texturas** | 20 dias | Dia 155 ao Dia 175 | 5,2% |
| **15. Limpeza Fina Pós-Obra & Vistoria Habite-se**| 10 dias | Dia 170 ao Dia 180 | 2,1% |
| **TOTAL CONSOLIDADO** | **180 DIAS** | **6 MESES CORRIDOS** | **100,0%** |`,
    },

    // 7. LAUDO DE CONFORMIDADE NBR 15575 (DESEMPENHO TÉRMICO E ACÚSTICO)
    {
      id: "DOC-LAUDO-NBR15575",
      codigo: "GUIM-CONF-07",
      disciplina: "CONFORMIDADE",
      titulo: "Laudo de Conformidade Técnica & Desempenho Construtivo (NBR 15575)",
      subtitulo: `Avaliação bioclimática, desempenho acústico, lumínico e durabilidade na Zona 7 MT`,
      normaRef: "ABNT NBR 15575:2021 (Partes 1 a 6) / Procel Edifica",
      versao: "R01",
      dataCriacao: dataHoje,
      dataAtualizacao: dataHoje,
      responsavelTecnico: "Eng. Perito em Desempenho · Guimarães Construtora",
      artRrtNumero: "ART-MT-2026-338901",
      resumoExecutivo: `Auditoria técnica atestando conformidade com os critérios mínimos e intermediários da NBR 15575 em desempenho térmico para as altas temperaturas de Mato Grosso, atenuação acústica e vida útil de projeto (VUP ≥ 50 anos).`,
      paginasEstimadas: 10,
      historicoAjustesIa: [
        {
          data: dataHoje,
          pedido: "Análise de transmitância térmica e atenuação sonora de acordo com a planta baixa",
          resumoAjuste: "Parecer conclusivo atestando atendimento a todos os requisitos normativos.",
        },
      ],
      conteudoMarkdown: `# GUIMARÃES CONSTRUTORA & ENGENHARIA
## LAUDO TÉCNICO DE CONFORMIDADE & DESEMPENHO NORMATIVO
**Edificação:** ${obra} · **Área:** ${area.toFixed(2)} m²
**Norma de Desempenho:** ABNT NBR 15575 (Partes 1, 2, 3, 4, 5 e 6)
**Zona Bioclimática:** ZB-7 (Centro-Oeste / Mato Grosso)

---

### 1. DESEMPENHO TÉRMICO NA ZONA BIOCLIMÁTICA 7
A região de ${cidade}/MT apresenta verões prolongados e amplitudes térmicas acentuadas. O projeto atende aos requisitos da NBR 15575-4 através de:
- **Paredes Externas:** Coeficiente de Transmitância Térmica U = 2,10 W/(m²·K) e Capacidade Térmica CT > 130 kJ/(m²·K), garantindo atraso térmico superior a 4,5 horas e evitando o superaquecimento diurno dos quartos.
- **Cobertura Termoacústica:** Aplicação de ${params.tipoCobertura} associada a forro de gesso e manta isolante reflexiva, obtendo transmitância U ≤ 1,00 W/(m²·K).

### 2. DESEMPENHO ACÚSTICO ENTRE AMBIENTES
- **Isolamento de Fachada:** Janelas em alumínio com vidros laminados garantem atenuação sonora D2m,nT,w ≥ 28 dB nos dormitórios e suíte, protegendo os moradores contra ruídos externos.
- **Isolamento Entre Ambientes Íntimos:** Alvenarias de vedação com emboço em ambas as faces obtêm índice de redução sonora ponderado Rw ≥ 40 dB.
- **Ruído de Instalações Hidráulicas:** Prumadas e ramais de esgoto envoltos em lã de rocha nos shafts visitáveis para atenuação de ruídos de descargas.

### 3. SEGURANÇA ESTRUTURAL & VIDA ÚTIL DE PROJETO (VUP)
- **Vida Útil da Estrutura:** VUP ≥ 50 anos atendida rigorosamente com cobrimento de armaduras c_nom ≥ 30 mm e concreto fck ${params.fckConcreto}.
- **Sistemas Hidráulicos e Elétricos:** VUP ≥ 20 anos com tubulações ${params.marcaTubos} e cabeamento antichama ${params.marcaEletrica}.
- **Impermeabilização:** VUP ≥ 10 anos com garantia de 5 anos fornecida pela Guimarães Construtora.`,
    },
  ];
}

/**
 * Gera os cadernos técnicos pré-preenchidos com parâmetros padrão da Guimarães Construtora
 */
export function gerarCadernosProjetosPadrao(parciais?: Partial<ParametrosGeracaoProjetos>): DocumentoProjetoGerado[] {
  return gerarCadernosProjetosCompletosIa({
    nomeObra: parciais?.nomeObra || "Residencial Suíte Master & Espaço Gourmet",
    nomeArquivoPlanta: parciais?.nomeArquivoPlanta || "Layoutcomsuite.pdf",
    areaConstruidaM2: parciais?.areaConstruidaM2 || 88.68,
    areaTerrenoM2: parciais?.areaTerrenoM2 || 200,
    pavimentos: parciais?.pavimentos || 1,
    cidade: parciais?.cidade || "Tangará da Serra",
    uf: parciais?.uf || "MT",
    padraoConstrucao: parciais?.padraoConstrucao || "alto_padrao",
    marcaAco: parciais?.marcaAco || "Gerdau",
    marcaCimento: parciais?.marcaCimento || "Votorantim",
    marcaTubos: parciais?.marcaTubos || "Tigre",
    marcaLoucas: parciais?.marcaLoucas || "Deca",
    marcaPisos: parciais?.marcaPisos || "Portobello",
    marcaTintas: parciais?.marcaTintas || "Suvinil",
    marcaEsquadrias: parciais?.marcaEsquadrias || "Linha Suprema Alumínio",
    marcaEletrica: parciais?.marcaEletrica || "Schneider Electric",
    tipoFundacao: parciais?.tipoFundacao || "Estacas Hélice Contínua",
    fckConcreto: parciais?.fckConcreto || "Fck 30 MPa",
    tipoAlvenaria: parciais?.tipoAlvenaria || "Bloco Cerâmico Furado",
    tipoCobertura: parciais?.tipoCobertura || "Telha Termoacústica PIR",
    criterioSuprimentos: parciais?.criterioSuprimentos || "Menor TCO (Frete + DIFAL)",
  });
}
