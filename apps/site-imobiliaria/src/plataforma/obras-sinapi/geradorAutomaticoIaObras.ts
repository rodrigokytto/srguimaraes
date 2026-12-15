import { calcularPrazosCronogramaComIa, formatarDataBr } from "./motorIaPrazosCronograma";
import type { ObraConstrucao, RequisicaoGeracaoIa, ServicoTecnicoObra } from "./tiposObrasSinapi";

// Bairros e engenheiros credenciados em Tangará da Serra-MT
const BAIRROS_TANGARA = [
  "Centro",
  "Jardim Europa",
  "Residencial Tarumã",
  "Vila Alta",
  "Jardim São Paulo",
  "Vila Fabiano",
  "Parque Vale do Sol",
  "Jardim Monte Líbano",
];

const ENGENHEIROS_RESPONSAVEIS = [
  { nome: "Eng. Paulo Henrique Zanin", crea: "CREA-MT 120489/D" },
  { nome: "Engª. Juliana Mendes Prado", crea: "CREA-MT 098432/D" },
  { nome: "Eng. Rodrigo Ribeiro Gonçalves", crea: "CREA-MT 143890/D" },
];

/**
 * GERADOR AUTOMÁTICO DE OBRAS E CRONOGRAMAS VIA INTELIGÊNCIA ARTIFICIAL
 * Gera instantaneamente a obra completa com:
 * - Metadados técnicos e ART do CREA-MT
 * - Lista de 15 a 25 serviços analíticos com códigos SINAPI-MT oficiais
 * - Quantitativos calibrados geometricamente para a área
 * - Prazos e durações em dias úteis com base em equipes e produtividade
 * - Encadeamento de predecessoras e Caminho Crítico (CPM)
 * - Cronograma físico-financeiro com Curva S integrada
 */
export function gerarObraCompletaComIa(requisicao: RequisicaoGeracaoIa): ObraConstrucao {
  const { promptDescricao, areaM2, tipoObra, padraoAcabamento, tamanhoEquipe, dataInicioDesejada } = requisicao;

  const area = Math.max(50, Math.min(10000, Number(areaM2) || 200));
  const dataInicio = dataInicioDesejada || formatarDataBr(new Date());
  const obraId = `obra-ia-${Date.now()}`;

  // Multiplicador de equipe
  const multEquipe = tamanhoEquipe === "reforcada" ? 1.35 : tamanhoEquipe === "enxuta" ? 0.75 : 1.0;

  // Fator de acabamento
  const fatorPadrao = padraoAcabamento === "Luxo" ? 1.3 : padraoAcabamento === "Alto Padrão" ? 1.15 : 1.0;

  // Seleciona responsável técnico e localização
  const rt = ENGENHEIROS_RESPONSAVEIS[Math.floor(Math.random() * ENGENHEIROS_RESPONSAVEIS.length)]!;
  const bairro = BAIRROS_TANGARA[Math.floor(Math.random() * BAIRROS_TANGARA.length)]!;
  const artNumero = `ART-MT-2026-${Math.floor(100000 + Math.random() * 900000)}`;

  // Título inteligente
  let titulo = promptDescricao.trim();
  if (titulo.length > 60) {
    titulo = `${titulo.slice(0, 57)}...`;
  }
  if (!titulo) {
    titulo = `${tipoObra} · ${bairro}`;
  }

  // Gera a lista técnica analítica de acordo com a tipologia
  const servicosGerados = gerarServicosPorTipologia(obraId, tipoObra, area, fatorPadrao, promptDescricao);

  // Cria objeto base da obra
  const obraBase: ObraConstrucao = {
    id: obraId,
    nome: titulo,
    localizacao: `Rua das Camélias, nº ${Math.floor(100 + Math.random() * 900)}`,
    bairro,
    tipo: tipoObra,
    areaM2: area,
    engenheiroResponsavel: rt.nome,
    creaRt: rt.crea,
    artNumero,
    dataInicio,
    previsaoTermino: "", // Será calculada pela IA no CPM
    percentualConcluido: 0,
    percentualPrevisto: 10,
    custoOrcadoSinapi: 0,
    custoRealizado: 0,
    status: "No Prazo",
    etapas: [],
    anexos: [
      {
        id: `anx-${obraId}-1`,
        nome: `${artNumero}_ART_CREA_MT_Oficial.pdf`,
        tipo: "art_crea",
        tamanhoKb: 480,
        dataUpload: dataInicio,
      },
    ],
  };

  // Executa o motor de cálculo de prazos e CPM
  const { obraAtualizada } = calcularPrazosCronogramaComIa(obraBase, servicosGerados, {
    tamanhoEquipeMultiplicador: multEquipe,
    incluirAlertasClimaticosMt: true,
  });

  return obraAtualizada;
}

/**
 * Biblioteca paramétrica inteligente de serviços por tipologia
 */
function gerarServicosPorTipologia(
  obraId: string,
  tipo: ObraConstrucao["tipo"],
  areaM2: number,
  fatorPadrao: number,
  prompt: string,
): ServicoTecnicoObra[] {
  const lista: ServicoTecnicoObra[] = [];
  let srvIdx = 1;

  const addSrv = (
    etapaNome: string,
    codigoSinapi: string,
    descricao: string,
    unidade: string,
    qtd: number,
    custoUnit: number,
    prodDiaria: number,
    equipe: string,
    operarios: number,
    caminhoCritico: boolean = false,
  ) => {
    const custoUnitAjustado = Math.round(custoUnit * fatorPadrao * 100) / 100;
    const custoTotal = Math.round(qtd * custoUnitAjustado * 100) / 100;
    const duracao = Math.max(1, Math.ceil(qtd / prodDiaria));

    lista.push({
      id: `srv-${obraId}-${srvIdx}`,
      obraId,
      etapaNome,
      itemEap: `${lista.length + 1}`,
      codigoSinapi,
      descricao,
      unidade,
      quantidade: Math.round(qtd * 10) / 10,
      custoUnitario: custoUnitAjustado,
      custoTotal,
      produtividadeDiaria: prodDiaria,
      equipePadrao: equipe,
      equipeQtdOperarios: operarios,
      duracaoDias: duracao,
      dataInicio: "",
      dataFim: "",
      predecessoras: srvIdx > 1 ? [`srv-${obraId}-${srvIdx - 1}`] : [],
      caminhoCritico,
      folgaDias: caminhoCritico ? 0 : 2,
      realizadoPct: 0,
      custoRealizado: 0,
      status: "pendente",
      parecerIa: `Dimensionado para ${areaM2} m² com produtividade média de ${prodDiaria} ${unidade}/dia.`,
    });
    srvIdx++;
  };

  // Se o prompt menciona "retrofit" ou "reforma" ou "pastelaria" ou "comercial"
  const isRetrofit =
    prompt.toLowerCase().includes("reforma") ||
    prompt.toLowerCase().includes("retrofit") ||
    tipo === "Reforma & Retrofit";

  if (isRetrofit || tipo === "Comercial / Loja") {
    // 1. Demolições & Preparação
    addSrv(
      "1. Demolições Controladas & Reforço",
      "SINAPI 97901",
      "Demolição manual de alvenaria e remoção de entulho com caçamba",
      "m³",
      Math.round(areaM2 * 0.25),
      142.5,
      10,
      "1 Pedreiro + 2 Serventes",
      3,
      true,
    );
    addSrv(
      "1. Demolições Controladas & Reforço",
      "SINAPI 97914",
      "Remoção mecânica de pisos e contrapisos com martelete 16kg",
      "m²",
      areaM2,
      28.4,
      30,
      "1 Pedreiro + 1 Servente",
      2,
    );
    addSrv(
      "1. Demolições Controladas & Reforço",
      "SINAPI 101964",
      "Reforço estrutural com perfis de aço laminado soldados no local",
      "kg",
      Math.round(areaM2 * 7),
      18.9,
      250,
      "1 Soldador + 1 Montador + 1 Ajudante",
      3,
      true,
    );

    // 2. Instalações Especiais & Cozinha Industrial
    addSrv(
      "2. Instalações Especiais & Exaustão",
      "SINAPI 96328",
      "Duto e coifa central de exaustão em chapa de aço galvanizada e inox",
      "m",
      Math.round(areaM2 * 0.15),
      480.0,
      6,
      "2 Montadores Especializados",
      2,
      true,
    );
    addSrv(
      "2. Instalações Especiais & Exaustão",
      "SINAPI 98112",
      "Exaustor centrífugo com motor trifásico de alta vazão para cozinha",
      "un",
      2,
      4250.0,
      1,
      "1 Técnico Mecânico + 1 Eletricista",
      2,
    );
    addSrv(
      "2. Instalações Especiais & Exaustão",
      "SINAPI 94677",
      "Tubulação de gás GLP em cobre classe A com válvulas de segurança",
      "m",
      Math.round(areaM2 * 0.2),
      145.0,
      8,
      "1 Instalador Gás + 1 Auxiliar",
      2,
    );

    // 3. Alvenarias & Fechamentos
    addSrv(
      "3. Alvenarias & Fechamentos Internos",
      "SINAPI 87529",
      "Alvenaria divisória em bloco cerâmico e bancadas técnicas em concreto",
      "m²",
      Math.round(areaM2 * 0.45),
      112.4,
      18,
      "1 Pedreiro + 1 Servente",
      2,
    );
    addSrv(
      "3. Alvenarias & Fechamentos Internos",
      "SINAPI 87878",
      "Emboço e reboco com argamassa estabilizada pronta traço 1:4",
      "m²",
      Math.round(areaM2 * 0.9),
      42.5,
      20,
      "1 Pedreiro + 1 Servente",
      2,
    );

    // 4. Instalações Elétricas & Hidráulicas
    addSrv(
      "4. Instalações Hidrossanitárias & Elétricas",
      "SINAPI 89707",
      "Rede de esgoto predial com caixas sifonadas e caixa de gordura inox",
      "m",
      Math.round(areaM2 * 0.3),
      75.0,
      12,
      "1 Encanador + 1 Servente",
      2,
    );
    addSrv(
      "4. Instalações Hidrossanitárias & Elétricas",
      "SINAPI 92982",
      "Pontos de força, iluminação em LED e quadro de distribuição disjuntores",
      "pt",
      Math.round(areaM2 * 0.4),
      115.0,
      15,
      "1 Eletricista + 1 Ajudante",
      2,
      true,
    );

    // 5. Pisos & Revestimentos Técnicos
    addSrv(
      "5. Pisos Epóxi & Revestimentos",
      "SINAPI 87251",
      "Regularização de piso com argamassa autonivelante polimérica",
      "m²",
      areaM2,
      38.2,
      45,
      "1 Aplicador + 1 Auxiliar",
      2,
      true,
    );
    addSrv(
      "5. Pisos Epóxi & Revestimentos",
      "SINAPI 98516",
      "Primer e revestimento autonivelante epóxi de alta resistência sanitária",
      "m²",
      areaM2,
      98.0,
      50,
      "1 Aplicador Especializado + 1 Ajudante",
      2,
      true,
    );

    // 6. Fachada, Comunicação Visual & AVCB
    addSrv(
      "6. Fachada ACM, Letreiro & AVCB",
      "SINAPI 96535",
      "Revestimento de fachada com placas de ACM 4mm e estrutura de alumínio",
      "m²",
      Math.round(areaM2 * 0.25),
      310.0,
      10,
      "2 Montadores de ACM",
      2,
    );
    addSrv(
      "6. Fachada ACM, Letreiro & AVCB",
      "SINAPI 101412",
      "Letreiro em caixa alta luminosa com fitas de LED IP67",
      "cj",
      1,
      6500.0,
      2,
      "1 Montador Luminoso + 1 Eletricista",
      2,
    );
    addSrv(
      "6. Fachada ACM, Letreiro & AVCB",
      "SINAPI 92398",
      "Sistema preventivo de combate a incêndio AVCB e sinalização de emergência",
      "vb",
      1,
      5200.0,
      3,
      "1 Técnico em AVCB + 1 Encanador",
      2,
      true,
    );
  } else {
    // Padrão Residencial / Sobrado / Condomínio / Galpão
    // 1. Preliminares & Sondagem
    addSrv(
      "1. Serviços Preliminares & Sondagem",
      "SINAPI 98458",
      "Sondagem a percussão SPT com relatório geotécnico completo",
      "vb",
      1,
      3800.0,
      2,
      "1 Sondador + 2 Auxiliares",
      3,
      true,
    );
    addSrv(
      "1. Serviços Preliminares & Sondagem",
      "SINAPI 98462",
      "Locação topográfica da obra com gabarito de tábuas corridas",
      "m²",
      areaM2,
      12.5,
      120,
      "1 Topógrafo + 1 Servente",
      2,
    );

    // 2. Fundações
    addSrv(
      "2. Fundações Profundas & Baldrames",
      "SINAPI 96541",
      "Estacas hélice contínua diâmetro 40cm monitoradas eletronicamente",
      "m",
      Math.round(areaM2 * 0.9),
      185.0,
      15,
      "1 Perfuratriz + 3 Auxiliares",
      4,
      true,
    );
    addSrv(
      "2. Fundações Profundas & Baldrames",
      "SINAPI 96550",
      "Vigas baldrames e blocos de coroamento em concreto usinado Fck 30 MPa",
      "m³",
      Math.round(areaM2 * 0.14),
      640.0,
      6,
      "1 Pedreiro + 2 Serventes",
      3,
      true,
    );

    // 3. Estrutura de Concreto
    addSrv(
      "3. Estrutura de Concreto Armado",
      "SINAPI 103670",
      "Pilares e vigas de concreto armado Fck 30 MPa com fôrmas plastificadas",
      "m³",
      Math.round(areaM2 * 0.2),
      980.0,
      8,
      "2 Carpinteiros + 1 Armador + 3 Serventes",
      6,
      true,
    );
    addSrv(
      "3. Estrutura de Concreto Armado",
      "SINAPI 101560",
      "Lajes maciças/treliçadas com concreto bombeável usinado e escoramento metálico",
      "m²",
      areaM2,
      155.0,
      35,
      "2 Carpinteiros + 2 Serventes",
      4,
      true,
    );

    // 4. Alvenarias
    addSrv(
      "4. Alvenaria Estrutural & Vedações",
      "SINAPI 87532",
      "Alvenaria de vedação com bloco cerâmico furado e argamassa industrializada",
      "m²",
      Math.round(areaM2 * 1.6),
      88.0,
      18,
      "1 Pedreiro + 1 Servente",
      2,
    );
    addSrv(
      "4. Alvenaria Estrutural & Vedações",
      "SINAPI 87878",
      "Chapisco e emboço paulista em paredes internas e externas",
      "m²",
      Math.round(areaM2 * 3.2),
      38.0,
      25,
      "1 Pedreiro + 1 Servente",
      2,
    );

    // 5. Cobertura & Instalações
    addSrv(
      "5. Cobertura & Instalações Prediais",
      "SINAPI 94412",
      "Estrutura de cobertura metálica e telhas termoacústicas trapezoidais",
      "m²",
      Math.round(areaM2 * 1.1),
      125.0,
      40,
      "1 Montador + 2 Ajudantes",
      3,
    );
    addSrv(
      "5. Cobertura & Instalações Prediais",
      "SINAPI 89707",
      "Instalações de esgoto e águas pluviais com caixas de inspeção e gordura",
      "m",
      Math.round(areaM2 * 0.5),
      68.0,
      15,
      "1 Encanador + 1 Servente",
      2,
    );
    addSrv(
      "5. Cobertura & Instalações Prediais",
      "SINAPI 91834",
      "Rede de água fria e quente em PPR com barrilete e reservatório",
      "m",
      Math.round(areaM2 * 0.6),
      82.0,
      14,
      "1 Encanador + 1 Auxiliar",
      2,
    );
    addSrv(
      "5. Cobertura & Instalações Prediais",
      "SINAPI 92982",
      "Pontos de tomada, iluminação, circuitos e quadros de disjuntores DIN",
      "pt",
      Math.round(areaM2 * 0.4),
      110.0,
      15,
      "1 Eletricista + 1 Auxiliar",
      2,
      true,
    );

    // 6. Acabamentos & Entrega
    addSrv(
      "6. Acabamentos Finos & Pintura",
      "SINAPI 87248",
      "Contrapiso regularizado autonivelante para assentamento de pisos",
      "m²",
      areaM2,
      38.0,
      50,
      "1 Pedreiro + 1 Servente",
      2,
      true,
    );
    addSrv(
      "6. Acabamentos Finos & Pintura",
      "SINAPI 98504",
      "Porcelanato retificado de grande formato com rejunte epóxi lavável",
      "m²",
      areaM2,
      165.0,
      14,
      "1 Ladrilhista + 1 Ajudante",
      2,
      true,
    );
    addSrv(
      "6. Acabamentos Finos & Pintura",
      "SINAPI 88489",
      "Pintura látex acrílica premium em paredes internas e fachada com selador",
      "m²",
      Math.round(areaM2 * 3.2),
      36.0,
      35,
      "1 Pintor + 1 Ajudante",
      2,
    );
    addSrv(
      "6. Acabamentos Finos & Pintura",
      "SINAPI 92398",
      "Vistoria final, limpeza pós-obra especializada e entrega das chaves",
      "vb",
      1,
      3500.0,
      2,
      "1 Equipe de Limpeza Especializada",
      3,
    );
  }

  return lista;
}
