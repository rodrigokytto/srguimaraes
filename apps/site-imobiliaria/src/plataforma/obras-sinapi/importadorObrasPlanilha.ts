import { estimarProdutividadePorDescricao } from "./motorIaPrazosCronograma";
import type { LinhaImportacaoPlanilha, ServicoTecnicoObra } from "./tiposObrasSinapi";

// Limpa strings de valor monetário e números brasileiros
export function limparNumeroBr(val: string | number | undefined | null): number {
  if (val === undefined || val === null || val === "") return 0;
  if (typeof val === "number") return Number.isNaN(val) ? 0 : val;
  const str = String(val).replace(/R\$/g, "").replace(/\s/g, "").trim();
  // Se contem ponto e virgula: 1.250,50 -> 1250.50
  if (str.includes(",") && str.includes(".")) {
    const limpo = str.replace(/\./g, "").replace(",", ".");
    const num = parseFloat(limpo);
    return Number.isNaN(num) ? 0 : num;
  }
  // Se contem apenas virgula: 1250,50 -> 1250.50
  if (str.includes(",")) {
    const num = parseFloat(str.replace(",", "."));
    return Number.isNaN(num) ? 0 : num;
  }
  const num = parseFloat(str);
  return Number.isNaN(num) ? 0 : num;
}

// Categoriza a etapa com base na descrição caso a planilha não traga
export function inferirEtapaPorDescricao(descricao: string): string {
  const d = descricao.toLowerCase();
  if (d.includes("demoli") || d.includes("remoção") || d.includes("retirada") || d.includes("desmonte")) {
    return "Demolições Controladas & Reforço Metálico";
  }
  if (
    d.includes("cozinha") ||
    d.includes("exaust") ||
    d.includes("coifa") ||
    d.includes("duto") ||
    d.includes("gordura")
  ) {
    return "Adequação de Cozinha Industrial & Exaustão";
  }
  if (d.includes("gás") || d.includes("glp") || d.includes("spoiler") || d.includes("cilindro")) {
    return "Instalações de Gás GLP & Spoilers";
  }
  if (d.includes("epóxi") || d.includes("antiderrapante") || d.includes("piso") || d.includes("autonivelante")) {
    return "Revestimento Epóxi & Pisos Antiderrapantes";
  }
  if (
    d.includes("acm") ||
    d.includes("letreiro") ||
    d.includes("fachada") ||
    d.includes("avcb") ||
    d.includes("bombeiro") ||
    d.includes("extintor")
  ) {
    return "Fachada ACM, Letreiro LED & AVCB Bombeiros";
  }
  if (d.includes("sondagem") || d.includes("preliminar") || d.includes("canteiro") || d.includes("locação")) {
    return "Serviços Preliminares & Canteiro";
  }
  if (d.includes("estaca") || d.includes("baldrame") || d.includes("fundação") || d.includes("sapata")) {
    return "Fundações Profundas & Baldrames";
  }
  if (
    d.includes("estrutura") ||
    d.includes("concreto") ||
    d.includes("pilar") ||
    d.includes("viga") ||
    d.includes("laje")
  ) {
    return "Estrutura de Concreto Armado";
  }
  if (d.includes("alvenaria") || d.includes("bloco") || d.includes("vedação") || d.includes("tijolo")) {
    return "Alvenaria e Vedações";
  }
  if (d.includes("elétric") || d.includes("hidrául") || d.includes("esgoto") || d.includes("água")) {
    return "Instalações Prediais (Hidráulica e Elétrica)";
  }
  if (d.includes("pintura") || d.includes("acabamento") || d.includes("porcelanato") || d.includes("gesso")) {
    return "Acabamentos e Revestimentos Finais";
  }
  return "Serviços de Engenharia e Instalações";
}

/**
 * PARSER UNIVERSAL DE TABELAS / PLANILHAS COPIADAS OU ARQUIVOS CSV
 * Suporta copiar e colar diretamente do Excel ou Google Sheets
 */
export function parsearTextoPlanilha(
  textoBruto: string,
  _obraIdPadrao: string = "obra-ativa",
): LinhaImportacaoPlanilha[] {
  if (!textoBruto?.trim()) return [];

  const linhas = textoBruto
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter((l) => l.length > 0);

  if (linhas.length === 0) return [];

  // Detecta separador predominante
  const primeiraLinha = linhas[0]!;
  let separador = "\t";
  if (primeiraLinha.includes("\t")) {
    separador = "\t";
  } else if (primeiraLinha.includes(";")) {
    separador = ";";
  } else if (primeiraLinha.includes("|")) {
    separador = "|";
  } else if (primeiraLinha.includes(",")) {
    separador = ",";
  }

  // Tenta mapear cabeçalho
  let indexCodigo = -1;
  let indexDescricao = -1;
  let indexUnidade = -1;
  let indexQuantidade = -1;
  let indexPreco = -1;
  let _indexTotal = -1;
  let indexEtapa = -1;
  let temCabecalho = false;

  const cabecalhoPossivel = primeiraLinha.split(separador).map((c) => c.trim().toLowerCase());
  cabecalhoPossivel.forEach((col, idx) => {
    if (col.includes("cód") || col.includes("cod") || col.includes("item") || col.includes("sinapi")) indexCodigo = idx;
    else if (col.includes("descri") || col.includes("serviço") || col.includes("especifica")) indexDescricao = idx;
    else if (col.includes("unid") || col === "un" || col === "und") indexUnidade = idx;
    else if (col.includes("qtd") || col.includes("quant")) indexQuantidade = idx;
    else if (col.includes("unit") || col.includes("preço") || col.includes("preco") || col.includes("valor"))
      indexPreco = idx;
    else if (col.includes("total")) _indexTotal = idx;
    else if (col.includes("etapa") || col.includes("fase") || col.includes("macro")) indexEtapa = idx;
  });

  if (indexDescricao !== -1 || (indexCodigo !== -1 && indexQuantidade !== -1)) {
    temCabecalho = true;
  }

  const linhasDados = temCabecalho ? linhas.slice(1) : linhas;
  const resultados: LinhaImportacaoPlanilha[] = [];

  for (let i = 0; i < linhasDados.length; i++) {
    const l = linhasDados[i]!;
    const partes = l.split(separador).map((p) => p.trim());
    if (partes.length === 0 || (partes.length === 1 && !partes[0])) continue;

    let codigo = "";
    let descricao = "";
    let unidade = "un";
    let quantidade = 1;
    let precoUnit = 0;
    let etapaNome = "";

    if (temCabecalho) {
      if (indexCodigo >= 0 && partes[indexCodigo]) codigo = partes[indexCodigo]!;
      if (indexDescricao >= 0 && partes[indexDescricao]) descricao = partes[indexDescricao]!;
      if (indexUnidade >= 0 && partes[indexUnidade]) unidade = partes[indexUnidade]!;
      if (indexQuantidade >= 0 && partes[indexQuantidade]) quantidade = limparNumeroBr(partes[indexQuantidade]);
      if (indexPreco >= 0 && partes[indexPreco]) precoUnit = limparNumeroBr(partes[indexPreco]);
      if (indexEtapa >= 0 && partes[indexEtapa]) etapaNome = partes[indexEtapa]!;
    } else {
      // Posicionamento inteligente por padrão de colunas comuns:
      // [0] Código/Item, [1] Descrição, [2] Unidade, [3] Qtd, [4] Preço Unitário
      if (partes.length >= 5) {
        codigo = partes[0]!;
        descricao = partes[1]!;
        unidade = partes[2]! || "un";
        quantidade = limparNumeroBr(partes[3]);
        precoUnit = limparNumeroBr(partes[4]);
        if (partes[5]) etapaNome = partes[5];
      } else if (partes.length === 4) {
        codigo = partes[0]!;
        descricao = partes[1]!;
        unidade = partes[2]! || "un";
        quantidade = limparNumeroBr(partes[3]);
      } else if (partes.length === 3) {
        descricao = partes[0]!;
        quantidade = limparNumeroBr(partes[1]);
        precoUnit = limparNumeroBr(partes[2]);
      } else if (partes.length === 2) {
        descricao = partes[0]!;
        quantidade = limparNumeroBr(partes[1]);
      } else {
        descricao = partes[0]!;
      }
    }

    if (!descricao) continue;

    // Se não tem código, gera um
    if (!codigo) {
      codigo = `SINAPI-${91000 + (i + 1) * 23}`;
    }

    // Se não tem etapa, infere semanticamente
    if (!etapaNome) {
      etapaNome = inferirEtapaPorDescricao(descricao);
    }

    // Se não tem preço, estima com base na unidade e tipo
    if (precoUnit <= 0) {
      if (unidade === "m³") precoUnit = 480.0;
      else if (unidade === "m²") precoUnit = 115.0;
      else if (unidade === "kg") precoUnit = 18.5;
      else if (unidade === "m") precoUnit = 45.0;
      else precoUnit = 250.0;
    }

    if (quantidade <= 0) quantidade = 1;

    const refProd = estimarProdutividadePorDescricao(descricao, unidade);

    resultados.push({
      itemEap: `${i + 1}`,
      codigoSinapi: codigo,
      descricao,
      unidade,
      quantidade,
      custoUnitario: precoUnit,
      custoTotal: Math.round(quantidade * precoUnit * 100) / 100,
      etapaNome,
      produtividadeDiaria: refProd.produtividadeDiaria,
      equipePadrao: refProd.equipePadrao,
      duracaoDias: Math.max(1, Math.ceil(quantidade / refProd.produtividadeDiaria)),
    });
  }

  return resultados;
}

/**
 * Converte linhas importadas em ServicoTecnicoObra[] prontos para a obra
 */
export function converterLinhasEmServicos(linhas: LinhaImportacaoPlanilha[], obraId: string): ServicoTecnicoObra[] {
  return linhas.map((l, idx) => {
    const id = `srv-${obraId}-${idx + 1}`;
    const itemEap = l.itemEap || `${idx + 1}`;
    const etapaNome = l.etapaNome || inferirEtapaPorDescricao(l.descricao);
    const qtd = l.quantidade || 1;
    const custoUnit = l.custoUnitario || 100;
    const custoTotal = l.custoTotal || Math.round(qtd * custoUnit * 100) / 100;
    const prod = l.produtividadeDiaria || 15;
    const equipe = l.equipePadrao || "1 Pedreiro + 2 Serventes";
    const duracao = l.duracaoDias || Math.max(1, Math.ceil(qtd / prod));

    return {
      id,
      obraId,
      etapaNome,
      itemEap,
      codigoSinapi: l.codigoSinapi || `SINAPI-${92000 + idx * 17}`,
      descricao: l.descricao,
      unidade: l.unidade || "un",
      quantidade: qtd,
      custoUnitario: custoUnit,
      custoTotal,
      produtividadeDiaria: prod,
      equipePadrao: equipe,
      equipeQtdOperarios: 3,
      duracaoDias: duracao,
      dataInicio: "",
      dataFim: "",
      predecessoras: idx > 0 ? [`srv-${obraId}-${idx}`] : [],
      caminhoCritico: false,
      folgaDias: 0,
      realizadoPct: 0,
      custoRealizado: 0,
      status: "pendente",
    };
  });
}

/**
 * PRESETS OFICIAIS PRONTOS PARA IMPORTAÇÃO INSTANTÂNEA
 */
export const PRESETS_IMPORTACAO_OBRAS = [
  {
    id: "preset-leo-pastel",
    titulo: "Comercial Léo Pastel • Retrofit & Cozinha Industrial (180 m²)",
    descricao: "Lista técnica completa com 16 serviços analíticos SINAPI-MT exata da tela oficial",
    tipoObra: "Comercial / Loja" as const,
    areaM2: 180,
    custoTotalEstimado: 215000,
    csvExemplo: `Código SINAPI\tDescrição do Serviço Técnico\tUnidade\tQuantidade\tPreço Unitário (R$)\tEtapa Construtiva
SINAPI 97901\tDemolição controlada manual de alvenarias de tijolo cerâmico com martelete\tm³\t45\t142.50\tDemolições Controladas & Reforço Metálico
SINAPI 97914\tRemoção e descolamento mecânico de pisos cimentados e cerâmicas antigas\tm²\t180\t28.40\tDemolições Controladas & Reforço Metálico
SINAPI 101964\tEstrutura de reforço metálico com perfis soldados de aço ASTM A36\tkg\t1250\t18.90\tDemolições Controladas & Reforço Metálico
SINAPI 93358\tChumbamento químico de tirantes e placas de base em concreto armado\tun\t32\t65.80\tDemolições Controladas & Reforço Metálico
SINAPI 87529\tAlvenaria de bloco de concreto para bancadas, cubas e divisão de praças\tm²\t85\t112.40\tAdequação de Cozinha Industrial & Exaustão
SINAPI 96328\tDuto de exaustão em chapa de aço galvanizado 0,80mm e coifa central inox\tm\t24\t480.00\tAdequação de Cozinha Industrial & Exaustão
SINAPI 98112\tExaustor centrífugo industrial vazão 3.500 m³/h com motor trifásico blindado\tun\t2\t4250.00\tAdequação de Cozinha Industrial & Exaustão
SINAPI 89714\tPonto de esgoto técnico com caixa retentora de gordura inox 100L\tcj\t1\t3840.00\tAdequação de Cozinha Industrial & Exaustão
SINAPI 94677\tTubulação de cobre classe A para rede de gás GLP alta e baixa pressão\tm\t35\t145.00\tInstalações de Gás GLP & Spoilers
SINAPI 94711\tCentral de GLP com reguladores de pressão 1º e 2º estágios e manômetros\tun\t4\t920.00\tInstalações de Gás GLP & Spoilers
SINAPI 98402\tSensores eletrônicos de vazamento de gás GLP integrados ao alarme sonoro\tun\t3\t780.00\tInstalações de Gás GLP & Spoilers
SINAPI 94723\tVálvula solenóide de bloqueio rápido de emergência para GLP\tun\t2\t1450.00\tInstalações de Gás GLP & Spoilers
SINAPI 87251\tRegularização e fresamento de base com argamassa autonivelante\tm²\t180\t38.20\tRevestimento Epóxi & Pisos Antiderrapantes
SINAPI 98516\tPrimer epóxi bicomponente e aspersão de quartzo para piso antiderrapante\tm²\t180\t64.50\tRevestimento Epóxi & Pisos Antiderrapantes
SINAPI 98522\tAcabamento com tinta epóxi autonivelante espessura 2mm de alta resistência\tm²\t180\t86.00\tRevestimento Epóxi & Pisos Antiderrapantes
SINAPI 87630\tRodapé meia-cana abaulado em argamassa epóxi para higiene sanitária\tm\t68\t45.00\tRevestimento Epóxi & Pisos Antiderrapantes
SINAPI 96522\tEstrutura auxiliar em tubos de alumínio para fixação de painéis ACM\tm²\t45\t125.00\tFachada ACM, Letreiro LED & AVCB Bombeiros
SINAPI 96535\tRevestimento de fachada com painel de alumínio composto ACM 4mm\tm²\t45\t310.00\tFachada ACM, Letreiro LED & AVCB Bombeiros
SINAPI 101412\tLetreiro frontal em caixa alta galvanizada com retroiluminação LED IP67\tcj\t1\t6500.00\tFachada ACM, Letreiro LED & AVCB Bombeiros
SINAPI 92398\tSistema de combate a incêndio AVCB (extintores ABC, sinalização e luz emergência)\tvb\t1\t4800.00\tFachada ACM, Letreiro LED & AVCB Bombeiros`,
  },
  {
    id: "preset-residencial-taruma",
    titulo: "Residencial Tarumã • Casa Alto Padrão A (245,5 m²)",
    descricao: "EAP completa para residência térrea de alto padrão em Tangará da Serra com fundações profundas",
    tipoObra: "Residencial Alto Padrão" as const,
    areaM2: 245.5,
    custoTotalEstimado: 687400,
    csvExemplo: `Código SINAPI\tDescrição do Serviço Técnico\tUnidade\tQuantidade\tPreço Unitário (R$)\tEtapa Construtiva
SINAPI 98458\tSondagem a percussão SPT com 3 furos e laudo geotécnico ART\tvb\t1\t3800.00\tServiços Preliminares & Sondagem
SINAPI 98462\tLocação da obra com gabarito de tábuas corridas e teodolito\tm²\t245\t12.50\tServiços Preliminares & Sondagem
SINAPI 96541\tEstacas hélice contínua monitorada diâmetro 40cm profundidade 12m\tm\t210\t185.00\tFundações Profundas (Estacas Hélice)
SINAPI 96550\tBlocos de coroamento e vigas baldrame em concreto usinado Fck 30 MPa\tm³\t32\t620.00\tFundações Profundas (Estacas Hélice)
SINAPI 103670\tPilares e vigas de concreto armado Fck 30 MPa com fôrmas resinadas\tm³\t48\t950.00\tEstrutura de Concreto Armado
SINAPI 101560\tLaje pré-moldada treliçada unidirecional com capa de concreto 6cm\tm²\t260\t145.00\tEstrutura de Concreto Armado
SINAPI 87532\tAlvenaria de vedação com bloco cerâmico furado 11,5x19x29cm\tm²\t380\t88.00\tAlvenaria Estrutural & Vedação
SINAPI 89707\tTubulações embutidas de esgoto sanitário PVC rígido e caixas de gordura\tm\t120\t65.00\tInstalações Hidrossanitárias & Elétricas
SINAPI 91834\tTubulação de água fria e quente PPR termofusão com registros de pressão\tm\t140\t78.00\tInstalações Hidrossanitárias & Elétricas
SINAPI 92982\tPontos de tomada, iluminação e quadro geral de disjuntores DIN\tpt\t85\t110.00\tInstalações Hidrossanitárias & Elétricas
SINAPI 87248\tContrapiso autonivelante espessura 4cm para assentamento de porcelanato\tm²\t245\t38.00\tAcabamentos, Porcelanatos & Pintura
SINAPI 98504\tPorcelanato retificado 90x90cm polido de alto padrão assentado com argamassa AC-III\tm²\t245\t148.00\tAcabamentos, Porcelanatos & Pintura
SINAPI 88489\tPintura látex acrílica premium acetinada em paredes com massa corrida\tm²\t760\t34.00\tAcabamentos, Porcelanatos & Pintura`,
  },
  {
    id: "preset-galpao-logistico",
    titulo: "Galpão Logístico & Centro de Distribuição (1.200 m²)",
    descricao: "Estrutura pré-moldada, piso industrial de alta resistência polido e telhas termoacústicas",
    tipoObra: "Galpão Industrial / Logístico" as const,
    areaM2: 1200,
    custoTotalEstimado: 1850000,
    csvExemplo: `Código SINAPI\tDescrição do Serviço Técnico\tUnidade\tQuantidade\tPreço Unitário (R$)\tEtapa Construtiva
SINAPI 96528\tTerraplenagem com corte, aterro compactado e regularização mecânica\tm³\t1800\t22.00\tTerraplenagem & Fundações
SINAPI 96530\tEstacas tubulões a céu aberto e blocos de fundação para pilares\tm³\t65\t580.00\tTerraplenagem & Fundações
SINAPI 101980\tEstrutura pré-fabricada de pilares de concreto armado para pé-direito 8m\tun\t24\t8500.00\tEstrutura Pré-Moldada
SINAPI 102450\tTesouras metálicas e terças em perfil U enrijecido galvanizado\tkg\t14500\t16.80\tCobertura & Telhas Termoacústicas
SINAPI 94412\tCobertura com telha sanduíche termoacústica PIR espessura 30mm\tm²\t1350\t115.00\tCobertura & Telhas Termoacústicas
SINAPI 98530\tPiso de concreto industrial Fck 35 MPa espessura 15cm polido com fibra de aço\tm²\t1200\t165.00\tPiso Industrial de Alta Resistência
SINAPI 92390\tSistema de hidrantes com reservatório 30.000L e bomba de incêndio\tvb\t1\t45000.00\tInstalações & AVCB Bombeiros`,
  },
];
