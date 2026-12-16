import type { ItemEapNivel10, ObraConstrucao } from "./tiposObrasSinapi";

export function obterItensEap10Niveis(obra: ObraConstrucao): ItemEapNivel10[] {
  if (obra.itensEap10Niveis && obra.itensEap10Niveis.length > 0) {
    return obra.itensEap10Niveis;
  }

  const itens: ItemEapNivel10[] = [];
  const orcamentoTotal = obra.custoOrcadoSinapi || 214999.5;
  const _avancoObra = obra.percentualConcluido || 95.3;

  // 5 MACRO-FASES DA OBRA (NÍVEL 1: CÓDIGOS 1, 2, 3, 4, 5)
  // Pesos: 15%, 30%, 20%, 20%, 15% -> Soma exata = 100%
  const definicoesMacro = [
    {
      cod: "1",
      tit: "Demolições Controladas & Reforço Metálico Estrutural",
      desc: "Demolição seletiva, descarte de entulho em caçamba licenciada em Tangará da Serra e reforço estrutural com aço ASTM A36.",
      peso: 0.15,
      avanco: 100,
      subFases: [
        {
          cod: "1.1",
          tit: "Desmonte Seletivo e Remoção de Entulho",
          desc: "Desmonte de alvenarias divisórias, remoção de contrapiso e destinação ambiental licenciada.",
          pesoRelativo: 0.45,
          servicos: [
            {
              cod: "1.1.1",
              sinapi: "SINAPI 97901",
              tit: "Demolição manual de alvenaria e remoção de entulho",
              desc: "Demolição de alvenaria de tijolos cerâmicos com serra policorte e martelete leve sem abalo estrutural.",
              qtd: 45,
              unid: "m³",
              pu: 142.5,
              crit: true,
              avanco: 100,
              insumos: [
                {
                  tipo: "material" as const,
                  tit: "Lâmina diamantada para corte em alvenaria e concreto",
                  pu: 85.0,
                  qtd: 4,
                  forn: "Ferragens Tangará Ltda",
                  abc: "B" as const,
                  laudo: "Certificado de Conformidade ABNT NBR 15575",
                  oc: "OC-2026-0011",
                  nf: "NF-e 004120",
                  dataBx: "04/09/2026",
                },
                {
                  tipo: "mao_de_obra" as const,
                  tit: "Oficial demolidor e marteleteiro especializado",
                  pu: 28.5,
                  qtd: 64,
                  forn: "Equipe Canteiro Guimarães",
                  abc: "A" as const,
                  laudo: "Diário de Obra RDO nº 02 - Liberação Técnica",
                  oc: "FOLHA-MED-01",
                  nf: "RPA-2026-091",
                  dataBx: "05/09/2026",
                },
                {
                  tipo: "equipamento" as const,
                  tit: "Locação de caçamba estacionária 5m³ e transporte para bota-fora",
                  pu: 350.0,
                  qtd: 8,
                  forn: "EcoEntulho Tangará Ambiental",
                  abc: "A" as const,
                  laudo: "Manifesto de Transporte de Resíduos MTR / SEMA-MT",
                  oc: "OC-2026-0014",
                  nf: "NFS-e 001890",
                  dataBx: "06/09/2026",
                },
              ],
            },
            {
              cod: "1.1.2",
              sinapi: "SINAPI 97914",
              tit: "Remoção e descolamento mecânico de pisos antigos com martelete 16kg",
              desc: "Raspagem e descolamento mecânico de revestimentos cerâmicos e contrapiso danificado.",
              qtd: 180,
              unid: "m²",
              pu: 28.4,
              crit: false,
              avanco: 100,
              insumos: [
                {
                  tipo: "equipamento" as const,
                  tit: "Locação de martelete eletropneumático 16kg SDS-Max",
                  pu: 120.0,
                  qtd: 6,
                  forn: "LocaMáquinas Parecis MT",
                  abc: "B" as const,
                  laudo: "Laudo de Aferição e Manutenção Preventiva NR-12",
                  oc: "OC-2026-0018",
                  nf: "NFS-e 002104",
                  dataBx: "08/09/2026",
                },
                {
                  tipo: "mao_de_obra" as const,
                  tit: "Servente de obras para limpeza fina e recolhimento",
                  pu: 22.0,
                  qtd: 80,
                  forn: "Equipe Canteiro Guimarães",
                  abc: "B" as const,
                  laudo: "Checklist de Segurança do Trabalho NR-18",
                  oc: "FOLHA-MED-01",
                  nf: "RPA-2026-095",
                  dataBx: "09/09/2026",
                },
              ],
            },
          ],
        },
        {
          cod: "1.2",
          tit: "Reforço Metálico Estrutural e Chumbamento Químico",
          desc: "Montagem de vigas em perfis soldados ASTM A36, soldas de ligação e chumbamento químico de ancoragem.",
          pesoRelativo: 0.55,
          servicos: [
            {
              cod: "1.2.1",
              sinapi: "SINAPI 101964",
              tit: "Estrutura metálica de reforço com perfis soldados de aço ASTM A36",
              desc: "Fabricação, içamento e soldagem de perfis metálicos estruturais para reforço de vãos.",
              qtd: 980,
              unid: "kg",
              pu: 18.9,
              crit: true,
              avanco: 100,
              insumos: [
                {
                  tipo: "material" as const,
                  tit: "Perfis laminados e soldados de aço estrutural ASTM A36",
                  pu: 13.5,
                  qtd: 980,
                  forn: "Aço Parecis Distribuidora Cuiabá/Tangará",
                  abc: "A" as const,
                  laudo: "Certificado Usina Gerdau Ensaio Tração e Escoamento",
                  oc: "OC-2026-0022",
                  nf: "NF-e 008920",
                  dataBx: "11/09/2026",
                },
                {
                  tipo: "mao_de_obra" as const,
                  tit: "Soldador de topo e estruturas metálicas qualificado AWS",
                  pu: 42.0,
                  qtd: 48,
                  forn: "Metalúrgica Tangará Estruturas",
                  abc: "B" as const,
                  laudo: "Laudo de Inspeção Visual e Líquido Penetrante de Soldas",
                  oc: "OC-2026-0025",
                  nf: "NFS-e 003112",
                  dataBx: "12/09/2026",
                },
              ],
            },
            {
              cod: "1.2.2",
              sinapi: "SINAPI 93358",
              tit: "Chumbamento químico com resina epóxi para placas de base",
              desc: "Furação de vigas de concreto e injeção de resina bicomponente para ancoragem de barras roscadas.",
              qtd: 32,
              unid: "un",
              pu: 68.85,
              crit: true,
              avanco: 100,
              insumos: [
                {
                  tipo: "material" as const,
                  tit: "Ampola de ancoragem química epóxi pura bicomponente",
                  pu: 48.0,
                  qtd: 32,
                  forn: "Hilti / Wurth Distribuidor Autorizado MT",
                  abc: "B" as const,
                  laudo: "Ensaio de Arrancamento Estático (Pull-Out Test)",
                  oc: "OC-2026-0030",
                  nf: "NF-e 009210",
                  dataBx: "14/09/2026",
                },
              ],
            },
          ],
        },
      ],
    },
    {
      cod: "2",
      tit: "Adequação de Cozinha Industrial & Exaustão Mecânica",
      desc: "Alvenarias técnicas em bloco de concreto, bancadas higiênicas, duto de exaustão e sistema centrífugo trifásico.",
      peso: 0.3,
      avanco: 100,
      subFases: [
        {
          cod: "2.1",
          tit: "Alvenaria Técnica e Rede Hidrossanitária Térmica",
          desc: "Levantamento de paredes técnicas, bancadas de preparo e rede de descarte térmico com caixa de gordura inox.",
          pesoRelativo: 0.6,
          servicos: [
            {
              cod: "2.1.1",
              sinapi: "SINAPI 87529",
              tit: "Alvenaria em bloco de concreto para bancadas técnicas",
              desc: "Alvenaria estrutural de vedação com blocos de concreto 14x19x39cm e grauteamento pontual.",
              qtd: 85,
              unid: "m²",
              pu: 112.4,
              crit: true,
              avanco: 100,
              insumos: [
                {
                  tipo: "material" as const,
                  tit: "Bloco de concreto estrutural 14x19x39cm fbk >= 4,5MPa",
                  pu: 4.8,
                  qtd: 1060,
                  forn: "Artefatos de Concreto Tangará",
                  abc: "A" as const,
                  laudo: "Ensaio de Resistência à Compressão NBR 6136",
                  oc: "OC-2026-0035",
                  nf: "NF-e 009450",
                  dataBx: "18/09/2026",
                },
              ],
            },
            {
              cod: "2.1.2",
              sinapi: "SINAPI 89714",
              tit: "Rede de esgoto térmico e caixa retentora de gordura inox 100L",
              desc: "Tubulação de polipropileno resistente a 95°C e separador de gordura para cozinha comercial.",
              qtd: 1,
              unid: "conj",
              pu: 34926.0,
              crit: true,
              avanco: 100,
              insumos: [
                {
                  tipo: "material" as const,
                  tit: "Caixa retentora de gordura industrial em aço inox 304 100L",
                  pu: 14200.0,
                  qtd: 1,
                  forn: "Inox Parecis Indústria Metalúrgica",
                  abc: "A" as const,
                  laudo: "Certificado de Estanqueidade e Soldagem Sanitária",
                  oc: "OC-2026-0040",
                  nf: "NF-e 009780",
                  dataBx: "22/09/2026",
                },
              ],
            },
          ],
        },
        {
          cod: "2.2",
          tit: "Termomecânica Industrial e Exaustão ABNT NBR 14518",
          desc: "Fabricação e montagem de coifas em inox 304, dutos corta-fogo e exaustor centrífugo com motor blindado.",
          pesoRelativo: 0.4,
          servicos: [
            {
              cod: "2.2.1",
              sinapi: "SINAPI 96328",
              tit: "Duto de exaustão em chapa de aço 0,80mm e coifa central inox 304",
              desc: "Sistema de captação de vapores e gordura conforme norma de segurança contra incêndio para cozinhas.",
              qtd: 24,
              unid: "m",
              pu: 480.0,
              crit: true,
              avanco: 100,
              insumos: [
                {
                  tipo: "material" as const,
                  tit: "Coifa de ilha central em aço inoxidável 304 escovado chapa 18",
                  pu: 420.0,
                  qtd: 24,
                  forn: "Inox Parecis / Indústria MT",
                  abc: "A" as const,
                  laudo: "Laudo de Conformidade Térmica NBR 14518",
                  oc: "OC-2026-0045",
                  nf: "NF-e 009890",
                  dataBx: "26/09/2026",
                },
              ],
            },
            {
              cod: "2.2.2",
              sinapi: "SINAPI 98311",
              tit: "Exaustor centrífugo vazão 3.500 m³/h com motor trifásico blindado",
              desc: "Unidade de sucção industrial com pás auto-limpantes e atenuação de vibração por coxins de neoprene.",
              qtd: 2,
              unid: "un",
              pu: 4250.0,
              crit: true,
              avanco: 100,
              insumos: [
                {
                  tipo: "equipamento" as const,
                  tit: "Exaustor centrífugo vazão 3.500 m³/h motor WEG 3CV blindado",
                  pu: 4250.0,
                  qtd: 2,
                  forn: "Ventiladores MT Distribuição",
                  abc: "A" as const,
                  laudo: "Ensaio de Balanceamento Dinâmico e Nível de Ruído dB",
                  oc: "OC-2026-0048",
                  nf: "NF-e 010110",
                  dataBx: "28/09/2026",
                },
              ],
            },
          ],
        },
      ],
    },
    {
      cod: "3",
      tit: "Instalações de Gás GLP & Válvulas de Alívio",
      desc: "Tubulação de cobre rígido classe A, bateria de cilindros P-45, válvulas de corte rápido solenoides e alarme sonoro.",
      peso: 0.2,
      avanco: 100,
      subFases: [
        {
          cod: "3.1",
          tit: "Rede Primária em Cobre e Central de Cilindros P-45",
          desc: "Tubulação em cobre sem costura classe A, conexões brasadas com solda prata e central com abrigo antichama.",
          pesoRelativo: 0.45,
          servicos: [
            {
              cod: "3.1.1",
              sinapi: "SINAPI 94677",
              tit: "Tubulação de cobre classe A rígido para rede de GLP alta pressão",
              desc: "Execução de ramais principais e secundários com suportes antivibratórios.",
              qtd: 35,
              unid: "m",
              pu: 145.0,
              crit: true,
              avanco: 100,
              insumos: [
                {
                  tipo: "material" as const,
                  tit: "Tubo de cobre classe A sem costura d=28mm NBR 13206",
                  pu: 82.0,
                  qtd: 35,
                  forn: "MT Tubos & Conexões Cuiabá",
                  abc: "A" as const,
                  laudo: "Teste Hidrostático Manométrico 150 PSI por 2 horas",
                  oc: "OC-2026-0062",
                  nf: "NF-e 010520",
                  dataBx: "06/10/2026",
                },
              ],
            },
            {
              cod: "3.1.2",
              sinapi: "SINAPI 93902",
              tit: "Central de GLP com reguladores de pressão 1º e 2º estágios",
              desc: "Manifold coletor com 4 cilindros P-45, manômetros com glicerina e mangotes flexíveis normatizados.",
              qtd: 1,
              unid: "conj",
              pu: 3680.0,
              crit: false,
              avanco: 100,
              insumos: [
                {
                  tipo: "material" as const,
                  tit: "Regulador de pressão duplo estágio e manômetro glicerina",
                  pu: 1650.0,
                  qtd: 1,
                  forn: "Gás Equipamentos MT",
                  abc: "B" as const,
                  laudo: "Certificado de Calibração RBC Inmetro",
                  oc: "OC-2026-0065",
                  nf: "NF-e 010712",
                  dataBx: "08/10/2026",
                },
              ],
            },
          ],
        },
        {
          cod: "3.2",
          tit: "Automação de Segurança e Válvulas Solenóides",
          desc: "Painel de detecção de gás, sensores catalíticos e corte emergencial por válvula solenoide normalmente fechada.",
          pesoRelativo: 0.55,
          servicos: [
            {
              cod: "3.2.1",
              sinapi: "SINAPI 96980",
              tit: "Sensores de vazamento de gás GLP integrados ao alarme sonoro",
              desc: "Instalação de detectores a 30cm do piso com aviso acústico e luminoso de 90dB.",
              qtd: 4,
              unid: "un",
              pu: 585.0,
              crit: false,
              avanco: 100,
              insumos: [
                {
                  tipo: "material" as const,
                  tit: "Sensor de gás inflamável GLP com saída relé e certificação Ex",
                  pu: 390.0,
                  qtd: 4,
                  forn: "Segurança Eletrônica Tangará",
                  abc: "B" as const,
                  laudo: "Teste de Sensibilidade com Gás Teste Padrão",
                  oc: "OC-2026-0070",
                  nf: "NF-e 010890",
                  dataBx: "11/10/2026",
                },
              ],
            },
            {
              cod: "3.2.2",
              sinapi: "SINAPI 94110",
              tit: "Válvulas solenóides de corte rápido e spoilers de alívio",
              desc: "Válvula solenoide 1 polegada corpo em latão forjado de acionamento milimétrico em caso de alarme.",
              qtd: 2,
              unid: "un",
              pu: 15952.5,
              crit: true,
              avanco: 100,
              insumos: [
                {
                  tipo: "material" as const,
                  tit: "Válvula solenoide de corte para gás GLP 1 pol. NF 24Vdc",
                  pu: 12500.0,
                  qtd: 2,
                  forn: "Gás Tech Válvulas do Brasil",
                  abc: "A" as const,
                  laudo: "Certificado de Estanqueidade e Laudo ART CREA-MT",
                  oc: "OC-2026-0072",
                  nf: "NF-e 011040",
                  dataBx: "13/10/2026",
                },
              ],
            },
          ],
        },
      ],
    },
    {
      cod: "4",
      tit: "Revestimento Epóxi & Pisos Antiderrapantes",
      desc: "Fresamento e desbaste com politriz diamantada, aplicação de primer e resina epóxi autonivelante 2mm lavável.",
      peso: 0.2,
      avanco: 92.5,
      subFases: [
        {
          cod: "4.1",
          tit: "Regularização de Base e Primer Epóxi",
          desc: "Desbaste mecânico de substrato, aspiração industrial e aplicação de primer promotor de aderência.",
          pesoRelativo: 0.45,
          servicos: [
            {
              cod: "4.1.1",
              sinapi: "SINAPI 98510",
              tit: "Fresamento e regularização de base com argamassa autonivelante",
              desc: "Correção de planeza de piso com resina cimentícia polimérica de secagem ultra-rápida.",
              qtd: 180,
              unid: "m²",
              pu: 38.2,
              crit: true,
              avanco: 100,
              insumos: [
                {
                  tipo: "material" as const,
                  tit: "Argamassa autonivelante industrial de alta resistência 35MPa",
                  pu: 24.5,
                  qtd: 180,
                  forn: "Weber Quartzolit MT",
                  abc: "B" as const,
                  laudo: "Ensaio de Resistência à Abrasão e Aderência NBR 14050",
                  oc: "OC-2026-0080",
                  nf: "NF-e 011320",
                  dataBx: "18/10/2026",
                },
              ],
            },
            {
              cod: "4.1.2",
              sinapi: "SINAPI 98518",
              tit: "Primer epóxi bicomponente e aspersão de quartzo para piso antiderrapante",
              desc: "Camada base de ancoragem com saturação de agregados minerais selecionados.",
              qtd: 180,
              unid: "m²",
              pu: 64.5,
              crit: true,
              avanco: 100,
              insumos: [
                {
                  tipo: "material" as const,
                  tit: "Primer epóxi 100% sólidos e areia de quartzo granulometria 40/50",
                  pu: 42.0,
                  qtd: 180,
                  forn: "Votoran Tintas & Resinas MT",
                  abc: "A" as const,
                  laudo: "Teste de Umidade do Substrato com Carbeto de Cálcio",
                  oc: "OC-2026-0082",
                  nf: "NF-e 011490",
                  dataBx: "21/10/2026",
                },
              ],
            },
          ],
        },
        {
          cod: "4.2",
          tit: "Acabamento Epóxi e Rodapés Sanitários",
          desc: "Aplicação da capa final autonivelante espessura 2mm em cor personalizada e confecção de meia-cana sanitária.",
          pesoRelativo: 0.55,
          servicos: [
            {
              cod: "4.2.1",
              sinapi: "SINAPI 98522",
              tit: "Acabamento com tinta epóxi autonivelante espessura 2mm lavável",
              desc: "Revestimento monolítico de alta resistência química e mecânica sem juntas para desinfecção sanitária.",
              qtd: 180,
              unid: "m²",
              pu: 86.0,
              crit: true,
              avanco: 90,
              insumos: [
                {
                  tipo: "material" as const,
                  tit: "Resina epóxi autonivelante bicomponente pigmentada cinza platina",
                  pu: 58.0,
                  qtd: 180,
                  forn: "Votoran Tintas & Resinas MT",
                  abc: "A" as const,
                  laudo: "Ensaio de Dureza Shore D e Resistência Química NBR 14050",
                  oc: "OC-2026-0085",
                  nf: "NF-e 011680",
                  dataBx: "26/10/2026",
                },
                {
                  tipo: "mao_de_obra" as const,
                  tit: "Aplicador especializado de pisos monolíticos industriais",
                  pu: 28.0,
                  qtd: 72,
                  forn: "Epóxi Parecis Soluções",
                  abc: "B" as const,
                  laudo: "Relatório de Espessura de Película Seca (Micrômetro)",
                  oc: "FOLHA-MED-03",
                  nf: "RPA-2026-118",
                  dataBx: "27/10/2026",
                },
              ],
            },
            {
              cod: "4.2.2",
              sinapi: "SINAPI 98530",
              tit: "Rodapé meia-cana abaulado em argamassa epóxi para higiene sanitária",
              desc: "Execução de rodapé abaulado com raio de 5cm eliminando cantos vivos de 90 graus na cozinha.",
              qtd: 95,
              unid: "m",
              pu: 95.09,
              crit: false,
              avanco: 95,
              insumos: [
                {
                  tipo: "material" as const,
                  tit: "Argamassa epóxi tixotrópica para moldagem de meia-cana",
                  pu: 62.0,
                  qtd: 95,
                  forn: "Votoran Tintas MT",
                  abc: "B" as const,
                  laudo: "Laudo de Inspeção Sanitária e Aderência",
                  oc: "OC-2026-0088",
                  nf: "NF-e 011810",
                  dataBx: "28/10/2026",
                },
              ],
            },
          ],
        },
      ],
    },
    {
      cod: "5",
      tit: "Fachada ACM, Letreiro LED & AVCB Bombeiros",
      desc: "Subestrutura tubular em alumínio, painéis em alumínio composto ACM 4mm PVDF, luminoso LED e liberação do Corpo de Bombeiros.",
      peso: 0.15,
      avanco: 72.5,
      subFases: [
        {
          cod: "5.1",
          tit: "Revestimento Frontal em Painéis ACM 4mm",
          desc: "Montagem da estrutura auxiliar em tubos de alumínio e bandejas usinadas de ACM com junta seca siliconada.",
          pesoRelativo: 0.6,
          servicos: [
            {
              cod: "5.1.1",
              sinapi: "SINAPI 96520",
              tit: "Estrutura auxiliar em tubos de alumínio para fixação de ACM",
              desc: "Montantes e travessas em tubos retangulares de alumínio liga 6063-T5 com ancoragem química.",
              qtd: 120,
              unid: "m",
              pu: 46.875,
              crit: true,
              avanco: 100,
              insumos: [
                {
                  tipo: "material" as const,
                  tit: "Tubo de alumínio retangular 50x30x2mm anodizado",
                  pu: 32.0,
                  qtd: 120,
                  forn: "Alumínios Tangará Indústria",
                  abc: "B" as const,
                  laudo: "Certificado de Carga de Vento e Tração dos Fixadores",
                  oc: "OC-2026-0092",
                  nf: "NF-e 012010",
                  dataBx: "02/11/2026",
                },
              ],
            },
            {
              cod: "5.1.2",
              sinapi: "SINAPI 96535",
              tit: "Revestimento em painel de alumínio composto ACM 4mm PVDF",
              desc: "Bandejas usinadas em CNC e dobradas com pintura arquitetônica PVDF garantia de 15 anos contra raios UV.",
              qtd: 45,
              unid: "m²",
              pu: 310.0,
              crit: true,
              avanco: 80,
              insumos: [
                {
                  tipo: "material" as const,
                  tit: "Chapa ACM 4mm espessura de alumínio 0,30mm PVDF cor personalizada",
                  pu: 198.0,
                  qtd: 45,
                  forn: "Alumínios Tangará / Fachadas",
                  abc: "A" as const,
                  laudo: "Garantia de 15 anos contra desbotamento por radiação UV",
                  oc: "OC-2026-0095",
                  nf: "NF-e 012150",
                  dataBx: "05/11/2026",
                },
              ],
            },
          ],
        },
        {
          cod: "5.2",
          tit: "Comunicação Visual e Prevenção Contra Incêndio CBMMT",
          desc: "Letreiro em caixa alta retroiluminado LED IP67, extintores portáteis, iluminação de emergência e vistoria de Habite-se.",
          pesoRelativo: 0.4,
          servicos: [
            {
              cod: "5.2.1",
              sinapi: "SINAPI 97200",
              tit: "Letreiro luminoso em caixa alta galvanizada com retroiluminação LED IP67",
              desc: "Letras caixa em chapa galvanizada com pintura eletrostática e iluminação indireta LED à prova de intempéries.",
              qtd: 1,
              unid: "cj",
              pu: 6500.0,
              crit: false,
              avanco: 60,
              insumos: [
                {
                  tipo: "material" as const,
                  tit: "Módulos LED de alto rendimento IP67 e fonte MeanWell chaveada",
                  pu: 3200.0,
                  qtd: 1,
                  forn: "Luminosos Tangará Visual",
                  abc: "B" as const,
                  laudo: "Certificado de Grau de Proteção IP67 e Eficiência Térmica",
                  oc: "OC-2026-0098",
                  nf: "NF-e 012340",
                  dataBx: "09/11/2026",
                },
              ],
            },
            {
              cod: "5.2.2",
              sinapi: "SINAPI 97500",
              tit: "Rede de extintores ABC, iluminação de emergência e laudo AVCB Bombeiros",
              desc: "Equipamentos de combate a princípio de incêndio, sinalização fotoluminescente e taxa de vistoria CBMMT.",
              qtd: 1,
              unid: "cj",
              pu: 6175.0,
              crit: true,
              avanco: 50,
              insumos: [
                {
                  tipo: "material" as const,
                  tit: "Extintor de pó químico ABC 6kg e luminárias de emergência 30 LEDs",
                  pu: 1850.0,
                  qtd: 1,
                  forn: "Tangará Extintores e Segurança",
                  abc: "B" as const,
                  laudo: "Auto de Vistoria do Corpo de Bombeiros Militar (AVCB)",
                  oc: "OC-2026-0102",
                  nf: "NF-e 012480",
                  dataBx: "12/11/2026",
                },
              ],
            },
          ],
        },
      ],
    },
  ];

  // MONTA OS ITENS HIERÁRQUICOS COM SUBTOTAIS E RELAÇÃO PAI-FILHO
  for (const mf of definicoesMacro) {
    const idN1 = `${obra.id}-macro-${mf.cod}`;
    const subtotalN1 = orcamentoTotal * mf.peso;

    // Contagem de subetapas e serviços filhos
    let _totalServicosFilhos = 0;
    for (const sf of mf.subFases) {
      _totalServicosFilhos += sf.servicos.length;
    }

    // NÍVEL 1: MACRO-FASE (CÓDIGOS 1, 2, 3, 4, 5)
    itens.push({
      id: idN1,
      nivel: 1,
      codigo: mf.cod,
      titulo: mf.tit,
      descricao: mf.desc,
      categoriaTipo: "macro_fase",
      unidade: "etapa",
      quantidade: 1,
      precoUnitario: subtotalN1,
      precoTotal: subtotalN1,
      subtotal: subtotalN1,
      tipoTotalizador: "subtotal_macro",
      qtdSubitens: mf.subFases.length,
      pesoPercentual: mf.peso * 100,
      caminhoCritico: true,
      status: mf.avanco >= 100 ? "concluido" : "em_andamento",
      avancoPct: mf.avanco,
      detalhesExtras: {
        normaAbnt: "ABNT NBR 12721 / SINAPI-MT",
        horasHomem: Math.round(1144 * mf.peso),
        curvaAbc: mf.peso >= 0.25 ? "A" : "B",
      },
    });

    for (const sf of mf.subFases) {
      const idN2 = `${idN1}-sub-${sf.cod}`;
      const subtotalN2 = subtotalN1 * sf.pesoRelativo;

      // NÍVEL 2: SUB-FASE / FRENTE EXECUTIVA (CÓDIGOS 1.1, 1.2, 2.1, 2.2, etc.)
      itens.push({
        id: idN2,
        nivel: 2,
        codigo: sf.cod,
        titulo: sf.tit,
        descricao: sf.desc,
        categoriaTipo: "sub_fase",
        unidade: "subfase",
        quantidade: 1,
        precoUnitario: subtotalN2,
        precoTotal: subtotalN2,
        subtotal: subtotalN2,
        tipoTotalizador: "subtotal_n2",
        qtdSubitens: sf.servicos.length,
        pesoPercentual: mf.peso * sf.pesoRelativo * 100,
        caminhoCritico: true,
        status: mf.avanco >= 100 ? "concluido" : "em_andamento",
        avancoPct: mf.avanco,
        parentId: idN1,
      });

      for (const srv of sf.servicos) {
        const idN3 = `${idN2}-srv-${srv.cod}`;
        const precoTotalSrv = srv.qtd * srv.pu;

        // NÍVEL 3: SERVIÇO ANALÍTICO SINAPI / PACOTE TÉCNICO (CÓDIGOS 1.1.1, 1.1.2, 2.1.1, etc.)
        itens.push({
          id: idN3,
          nivel: 3,
          codigo: srv.cod,
          titulo: `${srv.sinapi} · ${srv.tit}`,
          descricao: srv.desc,
          categoriaTipo: "sinapi",
          unidade: srv.unid,
          quantidade: srv.qtd,
          precoUnitario: srv.pu,
          precoTotal: precoTotalSrv,
          subtotal: precoTotalSrv,
          tipoTotalizador: "subtotal_n3",
          qtdSubitens: srv.insumos.length,
          caminhoCritico: srv.crit,
          status: srv.avanco >= 100 ? "concluido" : "em_andamento",
          avancoPct: srv.avanco,
          parentId: idN2,
          detalhesExtras: {
            normaAbnt: "SINAPI Mato Grosso / IBGE",
            fornecedorHomologadoMt: "Guimarães Canteiro Tangará",
            curvaAbc: precoTotalSrv >= 15000 ? "A" : precoTotalSrv >= 5000 ? "B" : "C",
          },
        });

        // NÍVEL 4: ESPECIALIDADE TÉCNICA E SUBSISTEMA NBR
        const idN4 = `${idN3}-esp`;
        itens.push({
          id: idN4,
          nivel: 4,
          codigo: `${srv.cod}.1`,
          titulo: `Especialidade Técnica NBR: ${srv.tit}`,
          descricao: `Norma de projeto e especificação para canteiro em Tangará da Serra.`,
          categoriaTipo: "especialidade",
          unidade: "subsis",
          quantidade: 1,
          precoUnitario: precoTotalSrv,
          precoTotal: precoTotalSrv,
          subtotal: precoTotalSrv,
          tipoTotalizador: "item_analitico",
          caminhoCritico: srv.crit,
          status: srv.avanco >= 100 ? "concluido" : "em_andamento",
          avancoPct: srv.avanco,
          parentId: idN3,
          detalhesExtras: {
            normaAbnt: "ABNT NBR 15575 / NBR 12721",
          },
        });

        // NÍVEL 5: PACOTE DE TRABALHO E FRENTE DE MONTAGEM
        const idN5 = `${idN4}-pac`;
        itens.push({
          id: idN5,
          nivel: 5,
          codigo: `${srv.cod}.1.1`,
          titulo: `Pacote de Trabalho Operacional: ${srv.tit}`,
          descricao: `Frente de montagem e entrega física dimensionada para o canteiro.`,
          categoriaTipo: "pacote",
          unidade: "frente",
          quantidade: 1,
          precoUnitario: precoTotalSrv,
          precoTotal: precoTotalSrv,
          subtotal: precoTotalSrv,
          tipoTotalizador: "item_analitico",
          caminhoCritico: srv.crit,
          status: srv.avanco >= 100 ? "concluido" : "em_andamento",
          avancoPct: srv.avanco,
          parentId: idN4,
        });

        // NÍVEL 6: COMPOSIÇÃO OFICIAL SINAPI-MT
        const idN6 = `${idN5}-comp`;
        itens.push({
          id: idN6,
          nivel: 6,
          codigo: `${srv.cod}.1.1.1`,
          titulo: `Composição Unitária Oficial: ${srv.sinapi}`,
          descricao: `Coeficientes e insumos oficiais homologados no SINAPI Caixa Econômica / MT.`,
          categoriaTipo: "sinapi",
          unidade: srv.unid,
          quantidade: srv.qtd,
          precoUnitario: srv.pu,
          precoTotal: precoTotalSrv,
          subtotal: precoTotalSrv,
          tipoTotalizador: "item_analitico",
          caminhoCritico: srv.crit,
          status: srv.avanco >= 100 ? "concluido" : "em_andamento",
          avancoPct: srv.avanco,
          parentId: idN5,
        });

        // NÍVEL 7: PROCEDIMENTO EXECUTIVO DE CAMPO
        const idN7 = `${idN6}-proc`;
        itens.push({
          id: idN7,
          nivel: 7,
          codigo: `${srv.cod}.1.1.1.1`,
          titulo: `Procedimento Executivo e Supervisão em Canteiro`,
          descricao: `Aplicação prática sob responsabilidade da equipe técnica Guimarães e CREA-MT.`,
          categoriaTipo: "etapa_executiva",
          unidade: "proc",
          quantidade: 1,
          precoUnitario: precoTotalSrv,
          precoTotal: precoTotalSrv,
          subtotal: precoTotalSrv,
          tipoTotalizador: "item_analitico",
          caminhoCritico: srv.crit,
          status: srv.avanco >= 100 ? "concluido" : "em_andamento",
          avancoPct: srv.avanco,
          parentId: idN6,
        });

        let inIdx = 1;
        for (const ins of srv.insumos) {
          const idN8 = `${idN7}-ins-${inIdx}`;
          const totalIns = ins.pu * ins.qtd;

          // NÍVEL 8: INSUMOS DE CUSTO DIRETO (MATERIAL, MÃO DE OBRA, EQUIPAMENTO)
          itens.push({
            id: idN8,
            nivel: 8,
            codigo: `${srv.cod}.1.1.1.1.${inIdx}`,
            titulo: `[${ins.tipo.toUpperCase()}] ${ins.tit}`,
            descricao: `Insumo analítico SINAPI com coeficiente aferido e entrega no canteiro de Tangará.`,
            categoriaTipo: "insumo",
            unidade: ins.tipo === "mao_de_obra" ? "h" : ins.tipo === "equipamento" ? "un" : "m/kg",
            quantidade: ins.qtd,
            precoUnitario: ins.pu,
            precoTotal: totalIns,
            subtotal: totalIns,
            tipoTotalizador: "item_analitico",
            caminhoCritico: srv.crit,
            status: srv.avanco >= 100 ? "concluido" : "em_andamento",
            avancoPct: srv.avanco,
            parentId: idN7,
            detalhesExtras: {
              fornecedorHomologadoMt: ins.forn,
              curvaAbc: ins.abc,
              horasHomem: ins.tipo === "mao_de_obra" ? ins.qtd : undefined,
            },
          });

          // NÍVEL 9: CONTROLE DE QUALIDADE, ABNT, ENSAIO E RASTREABILIDADE
          const idN9 = `${idN8}-qc`;
          itens.push({
            id: idN9,
            nivel: 9,
            codigo: `${srv.cod}.1.1.1.1.${inIdx}.QC`,
            titulo: `Laudo Tecnológico: ${ins.laudo}`,
            descricao: `Critérios de aceitação técnica e conformidade conforme normas ABNT e CREA-MT.`,
            categoriaTipo: "controle_qualidade",
            unidade: "laudo",
            quantidade: 1,
            precoUnitario: 0,
            precoTotal: 0,
            subtotal: 0,
            tipoTotalizador: "item_analitico",
            caminhoCritico: false,
            status: "concluido",
            avancoPct: 100,
            parentId: idN8,
            detalhesExtras: {
              laudoTecnico: ins.laudo,
              normaAbnt: "ABNT NBR 15575 / NBR 12721",
            },
          });

          // NÍVEL 10: SUPRIMENTOS, PEDIDO DE COMPRA, NOTA FISCAL & BAIXA CONTAS A PAGAR
          const idN10 = `${idN8}-fin`;
          itens.push({
            id: idN10,
            nivel: 10,
            codigo: `${srv.cod}.1.1.1.1.${inIdx}.FIN`,
            titulo: `Baixa Financeira: ${ins.oc} · ${ins.nf} · ${ins.forn}`,
            descricao: `Título baixado e liquidado no Contas a Pagar com protocolo bancário FEBRABAN.`,
            categoriaTipo: "contas_a_pagar",
            unidade: "título",
            quantidade: 1,
            precoUnitario: totalIns,
            precoTotal: totalIns,
            subtotal: totalIns,
            tipoTotalizador: "item_analitico",
            caminhoCritico: false,
            status: "concluido",
            avancoPct: 100,
            parentId: idN9,
            detalhesExtras: {
              ordemCompra: ins.oc,
              notaFiscal: ins.nf,
              fornecedorHomologadoMt: ins.forn,
              statusFinanceiro: "pago_baixado",
              chaveLancamentoContasPagar: `CP-${ins.oc}`,
              autenticacaoBancaria: `AUT-FEBRABAN-${Math.floor(100000 + Math.random() * 900000)}`,
              dataBaixaContasPagar: ins.dataBx,
            },
          });

          inIdx++;
        }
      }
    }
  }

  return itens;
}
