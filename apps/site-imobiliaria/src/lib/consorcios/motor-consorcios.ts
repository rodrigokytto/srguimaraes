import type {
  AdministradoraConsorcio,
  AssembleiaAdministradora,
  CategoriaConsorcio,
  CotaConsorcio,
  FiltrosCarteiraConsorcio,
  KpisCarteiraConsorcio,
  LogTransmissaoApi,
  ModalidadeParcela,
  RegraAdministradora,
  SimulacaoEntrada,
  SimulacaoResultado,
  TesteConexaoResultado,
} from "../../types/consorcio";

export const TABELAS_ADMINISTRADORAS: Record<AdministradoraConsorcio, RegraAdministradora> = {
  porto_seguro: {
    id: "porto_seguro",
    nome: "Porto Seguro Consórcios",
    codigoBacen: "32.190",
    cnpj: "03.111.961/0001-26",
    tipoInstituicao: "especialista_independente",
    taxaAdmMediaPct: 18.0,
    fundoReservaPct: 2.0,
    seguroVidaMensalPct: 0.038,
    permiteLanceEmbutido: true,
    maxLanceEmbutidoPct: 30.0,
    prazosDisponiveis: [60, 90, 120, 150, 180, 200],
    categoriasAtendidas: ["imobiliario", "veiculo_leve", "servicos"],
    reajusteIndice: "INCC / IPCA (Anual)",
    corteLanceAssembleia: "D-1 até 18:00h",
    statusIntegracao: "ativo_online",
    protocoloIntegracao: "REST API v2.4 (OAuth 2.0 + mTLS)",
    latenciaMediaMs: 145,
    endpointBaseUrl: "https://api.portoseguro.com.br/consorcios/v2",
    recursosIntegracao: {
      catalogoGrupos: true,
      propostaDigital: true,
      protocoloLance: true,
      webhookContemplacao: true,
      extratoFinanceiro: true,
      faturamentoDigital: true,
    },
  },
  caixa_consorcios: {
    id: "caixa_consorcios",
    nome: "Caixa Consórcios",
    codigoBacen: "10.428",
    cnpj: "05.349.595/0001-09",
    tipoInstituicao: "banco_multiplo",
    taxaAdmMediaPct: 16.0,
    fundoReservaPct: 2.0,
    seguroVidaMensalPct: 0.035,
    permiteLanceEmbutido: true,
    maxLanceEmbutidoPct: 30.0,
    prazosDisponiveis: [120, 150, 180, 200, 240],
    categoriasAtendidas: ["imobiliario", "pesados_agro"],
    reajusteIndice: "INCC-DI (Anual)",
    corteLanceAssembleia: "D-1 até 20:00h",
    statusIntegracao: "ativo_online",
    protocoloIntegracao: "Open Finance / BACEN API v3",
    latenciaMediaMs: 182,
    endpointBaseUrl: "https://api.caixaconsorcios.com.br/v3",
    recursosIntegracao: {
      catalogoGrupos: true,
      propostaDigital: true,
      protocoloLance: true,
      webhookContemplacao: true,
      extratoFinanceiro: true,
      faturamentoDigital: true,
    },
  },
  rodobens: {
    id: "rodobens",
    nome: "Rodobens Consórcios",
    codigoBacen: "00.320",
    cnpj: "49.957.514/0001-35",
    tipoInstituicao: "especialista_independente",
    taxaAdmMediaPct: 17.5,
    fundoReservaPct: 2.5,
    seguroVidaMensalPct: 0.04,
    permiteLanceEmbutido: true,
    maxLanceEmbutidoPct: 30.0,
    prazosDisponiveis: [60, 84, 100, 120, 180],
    categoriasAtendidas: ["imobiliario", "veiculo_leve", "pesados_agro"],
    reajusteIndice: "IPCA / Tabela Fabricante",
    corteLanceAssembleia: "D-1 até 17:00h",
    statusIntegracao: "ativo_online",
    protocoloIntegracao: "REST / JSON v3 (Webhook Push)",
    latenciaMediaMs: 128,
    endpointBaseUrl: "https://api.rodobens.com.br/consorcios/v3",
    recursosIntegracao: {
      catalogoGrupos: true,
      propostaDigital: true,
      protocoloLance: true,
      webhookContemplacao: true,
      extratoFinanceiro: true,
      faturamentoDigital: true,
    },
  },
  embracon: {
    id: "embracon",
    nome: "Embracon Consórcios",
    codigoBacen: "00.560",
    cnpj: "58.113.877/0001-78",
    tipoInstituicao: "especialista_independente",
    taxaAdmMediaPct: 19.0,
    fundoReservaPct: 2.0,
    seguroVidaMensalPct: 0.042,
    permiteLanceEmbutido: true,
    maxLanceEmbutidoPct: 25.0,
    prazosDisponiveis: [48, 60, 80, 100, 180],
    categoriasAtendidas: ["imobiliario", "veiculo_leve", "servicos"],
    reajusteIndice: "INCC / IPCA",
    corteLanceAssembleia: "D-1 até 18:00h",
    statusIntegracao: "ativo_online",
    protocoloIntegracao: "GraphQL + REST v2",
    latenciaMediaMs: 135,
    endpointBaseUrl: "https://api.embracon.com.br/core/v2",
    recursosIntegracao: {
      catalogoGrupos: true,
      propostaDigital: true,
      protocoloLance: true,
      webhookContemplacao: true,
      extratoFinanceiro: true,
      faturamentoDigital: false,
    },
  },
  santander: {
    id: "santander",
    nome: "Santander Consórcios",
    codigoBacen: "00.033",
    cnpj: "54.856.883/0001-50",
    tipoInstituicao: "banco_multiplo",
    taxaAdmMediaPct: 17.0,
    fundoReservaPct: 2.0,
    seguroVidaMensalPct: 0.039,
    permiteLanceEmbutido: true,
    maxLanceEmbutidoPct: 30.0,
    prazosDisponiveis: [60, 84, 120, 180, 220],
    categoriasAtendidas: ["imobiliario", "veiculo_leve"],
    reajusteIndice: "INCC / FIPE",
    corteLanceAssembleia: "D-1 até 21:00h",
    statusIntegracao: "ativo_online",
    protocoloIntegracao: "Open Finance / OAuth2 mTLS",
    latenciaMediaMs: 160,
    endpointBaseUrl: "https://api.santander.com.br/consorcios/v1",
    recursosIntegracao: {
      catalogoGrupos: true,
      propostaDigital: true,
      protocoloLance: true,
      webhookContemplacao: true,
      extratoFinanceiro: true,
      faturamentoDigital: true,
    },
  },
  itau: {
    id: "itau",
    nome: "Itaú Consórcios",
    codigoBacen: "00.341",
    cnpj: "53.077.202/0001-72",
    tipoInstituicao: "banco_multiplo",
    taxaAdmMediaPct: 17.0,
    fundoReservaPct: 2.0,
    seguroVidaMensalPct: 0.038,
    permiteLanceEmbutido: true,
    maxLanceEmbutidoPct: 30.0,
    prazosDisponiveis: [60, 84, 120, 180],
    categoriasAtendidas: ["imobiliario", "veiculo_leve"],
    reajusteIndice: "INCC / FIPE",
    corteLanceAssembleia: "D-1 até 20:00h",
    statusIntegracao: "ativo_online",
    protocoloIntegracao: "Open Finance / Itaú Partner API",
    latenciaMediaMs: 152,
    endpointBaseUrl: "https://api.itau.com.br/consorcio/v2",
    recursosIntegracao: {
      catalogoGrupos: true,
      propostaDigital: true,
      protocoloLance: true,
      webhookContemplacao: true,
      extratoFinanceiro: true,
      faturamentoDigital: true,
    },
  },
  bb_consorcios: {
    id: "bb_consorcios",
    nome: "BB Consórcios (Banco do Brasil)",
    codigoBacen: "00.001",
    cnpj: "06.111.450/0001-80",
    tipoInstituicao: "banco_multiplo",
    taxaAdmMediaPct: 16.5,
    fundoReservaPct: 2.0,
    seguroVidaMensalPct: 0.036,
    permiteLanceEmbutido: true,
    maxLanceEmbutidoPct: 30.0,
    prazosDisponiveis: [60, 100, 120, 180, 200],
    categoriasAtendidas: ["imobiliario", "pesados_agro", "veiculo_leve"],
    reajusteIndice: "INCC / IPCA",
    corteLanceAssembleia: "D-1 até 19:00h",
    statusIntegracao: "ativo_online",
    protocoloIntegracao: "BB Developers API (OAuth 2.0)",
    latenciaMediaMs: 170,
    endpointBaseUrl: "https://api.bb.com.br/consorcios-v1",
    recursosIntegracao: {
      catalogoGrupos: true,
      propostaDigital: true,
      protocoloLance: true,
      webhookContemplacao: true,
      extratoFinanceiro: true,
      faturamentoDigital: true,
    },
  },
  bradesco: {
    id: "bradesco",
    nome: "Bradesco Consórcios",
    codigoBacen: "00.237",
    cnpj: "52.568.821/0001-87",
    tipoInstituicao: "banco_multiplo",
    taxaAdmMediaPct: 16.5,
    fundoReservaPct: 2.0,
    seguroVidaMensalPct: 0.036,
    permiteLanceEmbutido: true,
    maxLanceEmbutidoPct: 30.0,
    prazosDisponiveis: [60, 84, 120, 180, 200],
    categoriasAtendidas: ["imobiliario", "veiculo_leve", "pesados_agro"],
    reajusteIndice: "INCC / FIPE",
    corteLanceAssembleia: "D-1 até 18:30h",
    statusIntegracao: "ativo_online",
    protocoloIntegracao: "Bradesco Integrador API v2",
    latenciaMediaMs: 165,
    endpointBaseUrl: "https://api.bradescoconsorcios.com.br/v2",
    recursosIntegracao: {
      catalogoGrupos: true,
      propostaDigital: true,
      protocoloLance: true,
      webhookContemplacao: true,
      extratoFinanceiro: true,
      faturamentoDigital: true,
    },
  },
  ademicon: {
    id: "ademicon",
    nome: "Ademicon Consórcios",
    codigoBacen: "00.820",
    cnpj: "00.108.835/0001-61",
    tipoInstituicao: "especialista_independente",
    taxaAdmMediaPct: 15.0,
    fundoReservaPct: 2.0,
    seguroVidaMensalPct: 0.034,
    permiteLanceEmbutido: true,
    maxLanceEmbutidoPct: 33.0,
    prazosDisponiveis: [120, 150, 180, 200, 240],
    categoriasAtendidas: ["imobiliario", "veiculo_leve", "servicos"],
    reajusteIndice: "INCC / IPCA (Anual)",
    corteLanceAssembleia: "D-1 até 23:59h",
    statusIntegracao: "ativo_online",
    protocoloIntegracao: "Ademicon Partner API v3 (REST)",
    latenciaMediaMs: 115,
    endpointBaseUrl: "https://api.ademicon.com.br/core/v3",
    recursosIntegracao: {
      catalogoGrupos: true,
      propostaDigital: true,
      protocoloLance: true,
      webhookContemplacao: true,
      extratoFinanceiro: true,
      faturamentoDigital: true,
    },
  },
  magalu: {
    id: "magalu",
    nome: "Consórcio Magalu",
    codigoBacen: "00.740",
    cnpj: "59.955.946/0001-03",
    tipoInstituicao: "especialista_independente",
    taxaAdmMediaPct: 18.5,
    fundoReservaPct: 2.0,
    seguroVidaMensalPct: 0.04,
    permiteLanceEmbutido: true,
    maxLanceEmbutidoPct: 25.0,
    prazosDisponiveis: [36, 48, 60, 80, 100],
    categoriasAtendidas: ["veiculo_leve", "servicos"],
    reajusteIndice: "IPCA / Tabela Montadora",
    corteLanceAssembleia: "D-1 até 18:00h",
    statusIntegracao: "ativo_online",
    protocoloIntegracao: "Magalu Cloud Services API v1",
    latenciaMediaMs: 140,
    endpointBaseUrl: "https://api.consorciomagalu.com.br/v1",
    recursosIntegracao: {
      catalogoGrupos: true,
      propostaDigital: true,
      protocoloLance: true,
      webhookContemplacao: true,
      extratoFinanceiro: true,
      faturamentoDigital: false,
    },
  },
  yamaha: {
    id: "yamaha",
    nome: "Consórcio Yamaha",
    codigoBacen: "00.912",
    cnpj: "50.559.418/0001-06",
    tipoInstituicao: "montadora_fabricante",
    taxaAdmMediaPct: 19.5,
    fundoReservaPct: 3.0,
    seguroVidaMensalPct: 0.045,
    permiteLanceEmbutido: false,
    maxLanceEmbutidoPct: 0,
    prazosDisponiveis: [36, 48, 60, 72],
    categoriasAtendidas: ["veiculo_leve"],
    reajusteIndice: "Tabela Yamaha Fábrica",
    corteLanceAssembleia: "D-2 até 18:00h",
    statusIntegracao: "homologado",
    protocoloIntegracao: "Yamaha Motor B2B Gateway (REST)",
    latenciaMediaMs: 195,
    endpointBaseUrl: "https://api.yamaha-motor.com.br/consorcio/v1",
    recursosIntegracao: {
      catalogoGrupos: true,
      propostaDigital: true,
      protocoloLance: true,
      webhookContemplacao: false,
      extratoFinanceiro: true,
      faturamentoDigital: false,
    },
  },
  randon: {
    id: "randon",
    nome: "Randon Consórcios",
    codigoBacen: "00.418",
    cnpj: "91.108.027/0001-82",
    tipoInstituicao: "especialista_independente",
    taxaAdmMediaPct: 15.5,
    fundoReservaPct: 2.0,
    seguroVidaMensalPct: 0.035,
    permiteLanceEmbutido: true,
    maxLanceEmbutidoPct: 30.0,
    prazosDisponiveis: [60, 84, 100, 120],
    categoriasAtendidas: ["pesados_agro"],
    reajusteIndice: "IPCA / Tabela Implementos",
    corteLanceAssembleia: "D-1 até 17:00h",
    statusIntegracao: "ativo_online",
    protocoloIntegracao: "Randoncorp Conecta API (mTLS)",
    latenciaMediaMs: 155,
    endpointBaseUrl: "https://api.randonconsorcios.com.br/v2",
    recursosIntegracao: {
      catalogoGrupos: true,
      propostaDigital: true,
      protocoloLance: true,
      webhookContemplacao: true,
      extratoFinanceiro: true,
      faturamentoDigital: true,
    },
  },
  sicredi: {
    id: "sicredi",
    nome: "Sicredi Consórcios",
    codigoBacen: "00.748",
    cnpj: "00.902.936/0001-05",
    tipoInstituicao: "cooperativa_credito",
    taxaAdmMediaPct: 15.0,
    fundoReservaPct: 1.5,
    seguroVidaMensalPct: 0.032,
    permiteLanceEmbutido: true,
    maxLanceEmbutidoPct: 30.0,
    prazosDisponiveis: [60, 90, 120, 180, 200],
    categoriasAtendidas: ["imobiliario", "pesados_agro", "veiculo_leve", "servicos"],
    reajusteIndice: "INCC / IPCA (Anual)",
    corteLanceAssembleia: "D-1 até 19:00h",
    statusIntegracao: "ativo_online",
    protocoloIntegracao: "Sicredi Open Banking & Partner API",
    latenciaMediaMs: 130,
    endpointBaseUrl: "https://api.sicredi.com.br/consorcios/v2",
    recursosIntegracao: {
      catalogoGrupos: true,
      propostaDigital: true,
      protocoloLance: true,
      webhookContemplacao: true,
      extratoFinanceiro: true,
      faturamentoDigital: true,
    },
  },
  sicoob: {
    id: "sicoob",
    nome: "Sicoob Consórcios",
    codigoBacen: "00.756",
    cnpj: "10.638.411/0001-90",
    tipoInstituicao: "cooperativa_credito",
    taxaAdmMediaPct: 15.2,
    fundoReservaPct: 1.5,
    seguroVidaMensalPct: 0.033,
    permiteLanceEmbutido: true,
    maxLanceEmbutidoPct: 30.0,
    prazosDisponiveis: [60, 84, 120, 180, 216],
    categoriasAtendidas: ["imobiliario", "pesados_agro", "veiculo_leve", "servicos"],
    reajusteIndice: "INCC / FIPE / IPCA",
    corteLanceAssembleia: "D-1 até 18:00h",
    statusIntegracao: "ativo_online",
    protocoloIntegracao: "Sicoob Open Finance API (OAuth 2.0)",
    latenciaMediaMs: 142,
    endpointBaseUrl: "https://api.sicoob.com.br/consorcios/v2",
    recursosIntegracao: {
      catalogoGrupos: true,
      propostaDigital: true,
      protocoloLance: true,
      webhookContemplacao: true,
      extratoFinanceiro: true,
      faturamentoDigital: true,
    },
  },
  canopus: {
    id: "canopus",
    nome: "Consórcio Canopus",
    codigoBacen: "00.612",
    cnpj: "04.992.428/0001-59",
    tipoInstituicao: "especialista_independente",
    taxaAdmMediaPct: 17.8,
    fundoReservaPct: 2.0,
    seguroVidaMensalPct: 0.039,
    permiteLanceEmbutido: true,
    maxLanceEmbutidoPct: 30.0,
    prazosDisponiveis: [60, 80, 100, 120, 180],
    categoriasAtendidas: ["imobiliario", "veiculo_leve", "pesados_agro"],
    reajusteIndice: "INCC / IPCA",
    corteLanceAssembleia: "D-1 até 17:00h",
    statusIntegracao: "homologado",
    protocoloIntegracao: "Canopus Integrador REST v1",
    latenciaMediaMs: 188,
    endpointBaseUrl: "https://api.consorciocanopus.com.br/v1",
    recursosIntegracao: {
      catalogoGrupos: true,
      propostaDigital: true,
      protocoloLance: true,
      webhookContemplacao: false,
      extratoFinanceiro: true,
      faturamentoDigital: false,
    },
  },
  unifisa: {
    id: "unifisa",
    nome: "Consórcio Unifisa",
    codigoBacen: "00.589",
    cnpj: "00.301.696/0001-92",
    tipoInstituicao: "especialista_independente",
    taxaAdmMediaPct: 17.2,
    fundoReservaPct: 2.0,
    seguroVidaMensalPct: 0.038,
    permiteLanceEmbutido: true,
    maxLanceEmbutidoPct: 30.0,
    prazosDisponiveis: [60, 84, 100, 120, 180],
    categoriasAtendidas: ["imobiliario", "veiculo_leve", "pesados_agro", "servicos"],
    reajusteIndice: "INCC / FIPE",
    corteLanceAssembleia: "D-1 até 18:00h",
    statusIntegracao: "ativo_online",
    protocoloIntegracao: "Unifisa B2B Connect API",
    latenciaMediaMs: 168,
    endpointBaseUrl: "https://api.unifisa.com.br/v2",
    recursosIntegracao: {
      catalogoGrupos: true,
      propostaDigital: true,
      protocoloLance: true,
      webhookContemplacao: true,
      extratoFinanceiro: true,
      faturamentoDigital: false,
    },
  },
  ancora: {
    id: "ancora",
    nome: "Âncora Consórcios",
    codigoBacen: "00.834",
    cnpj: "60.103.957/0001-44",
    tipoInstituicao: "especialista_independente",
    taxaAdmMediaPct: 17.0,
    fundoReservaPct: 2.0,
    seguroVidaMensalPct: 0.038,
    permiteLanceEmbutido: true,
    maxLanceEmbutidoPct: 30.0,
    prazosDisponiveis: [60, 84, 120, 180, 200],
    categoriasAtendidas: ["imobiliario", "veiculo_leve", "servicos"],
    reajusteIndice: "INCC / IPCA",
    corteLanceAssembleia: "D-1 até 17:30h",
    statusIntegracao: "homologado",
    protocoloIntegracao: "Âncora Gateway REST v2",
    latenciaMediaMs: 175,
    endpointBaseUrl: "https://api.ancoraconsorcios.com.br/v2",
    recursosIntegracao: {
      catalogoGrupos: true,
      propostaDigital: true,
      protocoloLance: true,
      webhookContemplacao: true,
      extratoFinanceiro: true,
      faturamentoDigital: false,
    },
  },
  john_deere: {
    id: "john_deere",
    nome: "Consórcio John Deere",
    codigoBacen: "00.418",
    cnpj: "91.108.027/0001-82",
    tipoInstituicao: "montadora_fabricante",
    taxaAdmMediaPct: 14.5,
    fundoReservaPct: 2.0,
    seguroVidaMensalPct: 0.034,
    permiteLanceEmbutido: true,
    maxLanceEmbutidoPct: 30.0,
    prazosDisponiveis: [60, 72, 84, 100, 120],
    categoriasAtendidas: ["pesados_agro"],
    reajusteIndice: "Tabela Fábrica John Deere / IPCA",
    corteLanceAssembleia: "D-1 até 16:00h",
    statusIntegracao: "ativo_online",
    protocoloIntegracao: "John Deere Financial API (Randon Core)",
    latenciaMediaMs: 148,
    endpointBaseUrl: "https://api.deereconsorcios.com.br/v2",
    recursosIntegracao: {
      catalogoGrupos: true,
      propostaDigital: true,
      protocoloLance: true,
      webhookContemplacao: true,
      extratoFinanceiro: true,
      faturamentoDigital: true,
    },
  },
  cnh_industrial: {
    id: "cnh_industrial",
    nome: "Consórcio CNH Industrial (Case & New Holland)",
    codigoBacen: "00.892",
    cnpj: "05.811.082/0001-14",
    tipoInstituicao: "montadora_fabricante",
    taxaAdmMediaPct: 14.8,
    fundoReservaPct: 2.0,
    seguroVidaMensalPct: 0.035,
    permiteLanceEmbutido: true,
    maxLanceEmbutidoPct: 30.0,
    prazosDisponiveis: [60, 84, 100, 120],
    categoriasAtendidas: ["pesados_agro"],
    reajusteIndice: "Tabela Montadora CNH",
    corteLanceAssembleia: "D-1 até 16:30h",
    statusIntegracao: "ativo_online",
    protocoloIntegracao: "CNH Capital Connect API",
    latenciaMediaMs: 162,
    endpointBaseUrl: "https://api.cnhindustrial.com/capital/consorcio/v1",
    recursosIntegracao: {
      catalogoGrupos: true,
      propostaDigital: true,
      protocoloLance: true,
      webhookContemplacao: true,
      extratoFinanceiro: true,
      faturamentoDigital: true,
    },
  },
  scania: {
    id: "scania",
    nome: "Consórcio Scania",
    codigoBacen: "00.905",
    cnpj: "03.992.174/0001-20",
    tipoInstituicao: "montadora_fabricante",
    taxaAdmMediaPct: 15.0,
    fundoReservaPct: 2.0,
    seguroVidaMensalPct: 0.035,
    permiteLanceEmbutido: true,
    maxLanceEmbutidoPct: 30.0,
    prazosDisponiveis: [60, 80, 100, 120],
    categoriasAtendidas: ["pesados_agro"],
    reajusteIndice: "Tabela Scania Brasil",
    corteLanceAssembleia: "D-1 até 17:00h",
    statusIntegracao: "ativo_online",
    protocoloIntegracao: "Scania Financial Services Gateway",
    latenciaMediaMs: 150,
    endpointBaseUrl: "https://api.scania.com/finance/consorcio/v2",
    recursosIntegracao: {
      catalogoGrupos: true,
      propostaDigital: true,
      protocoloLance: true,
      webhookContemplacao: true,
      extratoFinanceiro: true,
      faturamentoDigital: true,
    },
  },
  volvo: {
    id: "volvo",
    nome: "Consórcio Volvo",
    codigoBacen: "00.920",
    cnpj: "75.045.242/0001-00",
    tipoInstituicao: "montadora_fabricante",
    taxaAdmMediaPct: 15.0,
    fundoReservaPct: 2.0,
    seguroVidaMensalPct: 0.035,
    permiteLanceEmbutido: true,
    maxLanceEmbutidoPct: 30.0,
    prazosDisponiveis: [60, 84, 100, 120],
    categoriasAtendidas: ["pesados_agro"],
    reajusteIndice: "Tabela Volvo do Brasil",
    corteLanceAssembleia: "D-1 até 17:00h",
    statusIntegracao: "ativo_online",
    protocoloIntegracao: "Volvo Financial Services API",
    latenciaMediaMs: 158,
    endpointBaseUrl: "https://api.volvofinance.com.br/consorcio/v1",
    recursosIntegracao: {
      catalogoGrupos: true,
      propostaDigital: true,
      protocoloLance: true,
      webhookContemplacao: true,
      extratoFinanceiro: true,
      faturamentoDigital: true,
    },
  },
  mercedes_benz: {
    id: "mercedes_benz",
    nome: "Consórcio Mercedes-Benz",
    codigoBacen: "00.934",
    cnpj: "60.590.872/0001-54",
    tipoInstituicao: "montadora_fabricante",
    taxaAdmMediaPct: 15.2,
    fundoReservaPct: 2.0,
    seguroVidaMensalPct: 0.035,
    permiteLanceEmbutido: true,
    maxLanceEmbutidoPct: 30.0,
    prazosDisponiveis: [60, 80, 100, 120],
    categoriasAtendidas: ["pesados_agro", "veiculo_leve"],
    reajusteIndice: "Tabela Mercedes-Benz Caminhões & Vans",
    corteLanceAssembleia: "D-1 até 17:00h",
    statusIntegracao: "ativo_online",
    protocoloIntegracao: "Mercedes-Benz Bank API v2",
    latenciaMediaMs: 164,
    endpointBaseUrl: "https://api.mercedes-benz.com.br/consorcios/v2",
    recursosIntegracao: {
      catalogoGrupos: true,
      propostaDigital: true,
      protocoloLance: true,
      webhookContemplacao: true,
      extratoFinanceiro: true,
      faturamentoDigital: true,
    },
  },
  disal: {
    id: "disal",
    nome: "Disal Consórcios",
    codigoBacen: "00.390",
    cnpj: "59.349.520/0001-70",
    tipoInstituicao: "especialista_independente",
    taxaAdmMediaPct: 17.5,
    fundoReservaPct: 2.0,
    seguroVidaMensalPct: 0.038,
    permiteLanceEmbutido: true,
    maxLanceEmbutidoPct: 25.0,
    prazosDisponiveis: [60, 72, 84],
    categoriasAtendidas: ["veiculo_leve"],
    reajusteIndice: "Tabela FIPE",
    corteLanceAssembleia: "D-1 até 18:00h",
    statusIntegracao: "ativo_online",
    protocoloIntegracao: "Disal Direct API REST v3",
    latenciaMediaMs: 138,
    endpointBaseUrl: "https://api.disalconsorcio.com.br/v3",
    recursosIntegracao: {
      catalogoGrupos: true,
      propostaDigital: true,
      protocoloLance: true,
      webhookContemplacao: true,
      extratoFinanceiro: true,
      faturamentoDigital: true,
    },
  },
  volkswagen: {
    id: "volkswagen",
    nome: "Consórcio Nacional Volkswagen",
    codigoBacen: "00.945",
    cnpj: "47.781.049/0001-74",
    tipoInstituicao: "montadora_fabricante",
    taxaAdmMediaPct: 16.8,
    fundoReservaPct: 2.0,
    seguroVidaMensalPct: 0.036,
    permiteLanceEmbutido: true,
    maxLanceEmbutidoPct: 30.0,
    prazosDisponiveis: [60, 72, 84],
    categoriasAtendidas: ["veiculo_leve", "pesados_agro"],
    reajusteIndice: "Tabela Fábrica Volkswagen / FIPE",
    corteLanceAssembleia: "D-1 até 18:00h",
    statusIntegracao: "ativo_online",
    protocoloIntegracao: "VW Financial Services API (REST)",
    latenciaMediaMs: 145,
    endpointBaseUrl: "https://api.vwconsorcio.com.br/v2",
    recursosIntegracao: {
      catalogoGrupos: true,
      propostaDigital: true,
      protocoloLance: true,
      webhookContemplacao: true,
      extratoFinanceiro: true,
      faturamentoDigital: true,
    },
  },
  chevrolet: {
    id: "chevrolet",
    nome: "Consórcio Chevrolet",
    codigoBacen: "00.956",
    cnpj: "60.407.721/0001-07",
    tipoInstituicao: "montadora_fabricante",
    taxaAdmMediaPct: 17.0,
    fundoReservaPct: 2.0,
    seguroVidaMensalPct: 0.037,
    permiteLanceEmbutido: true,
    maxLanceEmbutidoPct: 30.0,
    prazosDisponiveis: [60, 72, 84],
    categoriasAtendidas: ["veiculo_leve"],
    reajusteIndice: "Tabela Fábrica GM Chevrolet",
    corteLanceAssembleia: "D-1 até 18:00h",
    statusIntegracao: "ativo_online",
    protocoloIntegracao: "GM Financial Connect API",
    latenciaMediaMs: 152,
    endpointBaseUrl: "https://api.consorciochevrolet.com.br/v1",
    recursosIntegracao: {
      catalogoGrupos: true,
      propostaDigital: true,
      protocoloLance: true,
      webhookContemplacao: true,
      extratoFinanceiro: true,
      faturamentoDigital: true,
    },
  },
  honda: {
    id: "honda",
    nome: "Consórcio Nacional Honda",
    codigoBacen: "00.967",
    cnpj: "45.441.787/0001-45",
    tipoInstituicao: "montadora_fabricante",
    taxaAdmMediaPct: 18.0,
    fundoReservaPct: 3.0,
    seguroVidaMensalPct: 0.042,
    permiteLanceEmbutido: false,
    maxLanceEmbutidoPct: 0,
    prazosDisponiveis: [36, 48, 60, 72, 80],
    categoriasAtendidas: ["veiculo_leve"],
    reajusteIndice: "Tabela Moto Honda da Amazônia",
    corteLanceAssembleia: "D-1 até 17:00h",
    statusIntegracao: "ativo_online",
    protocoloIntegracao: "Honda Services API v3 (REST)",
    latenciaMediaMs: 132,
    endpointBaseUrl: "https://api.consorcionacionalhonda.com.br/v3",
    recursosIntegracao: {
      catalogoGrupos: true,
      propostaDigital: true,
      protocoloLance: true,
      webhookContemplacao: true,
      extratoFinanceiro: true,
      faturamentoDigital: true,
    },
  },
};

export const TAXAS_PADRAO_CATEGORIA: Record<
  CategoriaConsorcio,
  { taxaAdm: number; prazoMax: number; jurosFinanciamentoAnual: number }
> = {
  imobiliario: { taxaAdm: 17.0, prazoMax: 240, jurosFinanciamentoAnual: 11.5 },
  veiculo_leve: { taxaAdm: 18.0, prazoMax: 100, jurosFinanciamentoAnual: 18.5 },
  pesados_agro: { taxaAdm: 16.0, prazoMax: 120, jurosFinanciamentoAnual: 15.0 },
  servicos: { taxaAdm: 19.0, prazoMax: 48, jurosFinanciamentoAnual: 24.0 },
  carta_contemplada: { taxaAdm: 17.0, prazoMax: 180, jurosFinanciamentoAnual: 12.0 },
};

/**
 * Retorna a lista completa de todas as 26 administradoras cadastradas.
 */
export function obterTodasAdministradoras(): RegraAdministradora[] {
  return Object.values(TABELAS_ADMINISTRADORAS);
}

/**
 * Calcula a simulação completa de um consórcio e o comparativo de economia
 * contra o financiamento bancário tradicional de mercado.
 */
export function calcularSimulacaoConsorcio(entrada: SimulacaoEntrada): SimulacaoResultado {
  const { categoria, valorCredito, prazoMeses, modalidadeParcela = "integral", administradoraSugerida } = entrada;

  const regraAdmin = administradoraSugerida ? TABELAS_ADMINISTRADORAS[administradoraSugerida] : null;
  const padrao = TAXAS_PADRAO_CATEGORIA[categoria] ?? TAXAS_PADRAO_CATEGORIA.imobiliario;

  const taxaAdmTotalPct = regraAdmin?.taxaAdmMediaPct ?? padrao.taxaAdm;
  const fundoReservaPct = regraAdmin?.fundoReservaPct ?? 2.0;
  const seguroMensalPct = regraAdmin?.seguroVidaMensalPct ?? 0.038;

  // Custo consórcio: Fundo Comum (100%) + Taxa Adm + Fundo Reserva + Seguro
  const percentualTotal = 100 + taxaAdmTotalPct + fundoReservaPct;
  const montanteTotalBase = valorCredito * (percentualTotal / 100);
  const parcelaBaseMensal = montanteTotalBase / prazoMeses;
  const valorSeguroMensal = valorCredito * (seguroMensalPct / 100);

  const parcelaIntegralMensal = parcelaBaseMensal + valorSeguroMensal;
  const custoTotalConsorcio = parcelaIntegralMensal * prazoMeses;
  const taxaAdmMensalPct = taxaAdmTotalPct / prazoMeses;

  // Modalidade de parcela reduzida até a contemplação
  let parcelaReduzidaMensal: number | undefined;
  if (modalidadeParcela === "reduzida_70") {
    parcelaReduzidaMensal = parcelaIntegralMensal * 0.7;
  } else if (modalidadeParcela === "reduzida_50") {
    parcelaReduzidaMensal = parcelaIntegralMensal * 0.5;
  }

  // Comparativo com Financiamento Bancário (Tabela PRICE)
  const taxaJurosAnualEstimadaPct = padrao.jurosFinanciamentoAnual;
  const taxaJurosMensal = (1 + taxaJurosAnualEstimadaPct / 100) ** (1 / 12) - 1;

  const fatorPrice =
    ((1 + taxaJurosMensal) ** prazoMeses * taxaJurosMensal) / ((1 + taxaJurosMensal) ** prazoMeses - 1);
  const parcelaInicialFinanciamento = valorCredito * fatorPrice;
  const parcelaFinalFinanciamento = parcelaInicialFinanciamento;
  const custoTotalFinanciamento = parcelaInicialFinanciamento * prazoMeses;

  const economiaConsorcioValor = Math.max(0, custoTotalFinanciamento - custoTotalConsorcio);
  const economiaConsorcioPercentual = (economiaConsorcioValor / custoTotalFinanciamento) * 100;

  // Lance Embutido
  const permiteLanceEmbutido = regraAdmin ? regraAdmin.permiteLanceEmbutido : true;
  const percentualMaxLance = regraAdmin ? regraAdmin.maxLanceEmbutidoPct : 30.0;
  const valorMaximoLance = permiteLanceEmbutido ? valorCredito * (percentualMaxLance / 100) : 0;
  const creditoLiquidoRecebido = valorCredito - valorMaximoLance;

  return {
    valorCredito,
    prazoMeses,
    categoria,
    taxaAdmTotalPct,
    fundoReservaPct,
    taxaAdmMensalPct: Number(taxaAdmMensalPct.toFixed(4)),
    parcelaIntegralMensal: Math.round(parcelaIntegralMensal * 100) / 100,
    parcelaReduzidaMensal: parcelaReduzidaMensal ? Math.round(parcelaReduzidaMensal * 100) / 100 : undefined,
    custoTotalConsorcio: Math.round(custoTotalConsorcio * 100) / 100,
    comparativoFinanciamento: {
      taxaJurosAnualEstimadaPct,
      parcelaInicialFinanciamento: Math.round(parcelaInicialFinanciamento * 100) / 100,
      parcelaFinalFinanciamento: Math.round(parcelaFinalFinanciamento * 100) / 100,
      custoTotalFinanciamento: Math.round(custoTotalFinanciamento * 100) / 100,
      economiaConsorcioValor: Math.round(economiaConsorcioValor * 100) / 100,
      economiaConsorcioPercentual: Number(economiaConsorcioPercentual.toFixed(2)),
    },
    lanceEmbutidoMaximo: {
      permite: permiteLanceEmbutido,
      percentualMaximo: percentualMaxLance,
      valorMaximoLance: Math.round(valorMaximoLance * 100) / 100,
      creditoLiquidoRecebido: Math.round(creditoLiquidoRecebido * 100) / 100,
    },
  };
}

export const simularConsorcio = calcularSimulacaoConsorcio;

/**
 * Simula em paralelo todas as administradoras aptas para a categoria
 * e retorna lista ordenada por menor parcela mensal.
 */
export function simularMultiplasAdministradoras(
  entradaOuValor: SimulacaoEntrada | number,
  prazoMeses?: number,
  categoria?: CategoriaConsorcio,
  modalidadeParcela?: ModalidadeParcela,
): {
  administradora: RegraAdministradora;
  resultado: SimulacaoResultado;
}[] {
  const entrada: SimulacaoEntrada =
    typeof entradaOuValor === "object"
      ? entradaOuValor
      : {
          valorCredito: entradaOuValor,
          prazoMeses: prazoMeses ?? 180,
          categoria: categoria ?? "imobiliario",
          modalidadeParcela: modalidadeParcela ?? "integral",
        };

  const adminsAptas = Object.values(TABELAS_ADMINISTRADORAS).filter((adm) =>
    adm.categoriasAtendidas.includes(entrada.categoria),
  );

  return adminsAptas
    .map((adm) => {
      const resultado = calcularSimulacaoConsorcio({
        ...entrada,
        administradoraSugerida: adm.id,
      });
      return { administradora: adm, resultado };
    })
    .sort((a, b) => a.resultado.parcelaIntegralMensal - b.resultado.parcelaIntegralMensal);
}

/** Formata valor numérico como moeda corrente nacional BRL. */
export function formatarMoeda(valor: number): string {
  return valor.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
}

/** Formata percentual padrão brasileiro. */
export function formatarPercentual(pct: number, decimais = 2): string {
  return `${pct.toFixed(decimais).replace(".", ",")}%`;
}

// ============================================================================
// CARTEIRA DE CONSÓRCIOS — SEED DATA E PERSISTÊNCIA REAL
// ============================================================================

export const COTAS_CARTEIRA_DEMO: CotaConsorcio[] = [
  {
    id: "COT-2026-001",
    numeroProposta: "PRP-90214",
    grupo: "1085",
    cota: "0342",
    versao: "01",
    clienteNome: "Agropecuária Rio Formoso Ltda (Marcos Vinicius)",
    clienteCpfCnpj: "04.882.194/0001-45",
    clienteEmail: "financeiro@rioformoso.agr.br",
    clienteTelefone: "(62) 99823-1100",
    cidade: "Goiânia",
    uf: "GO",
    administradora: "caixa_consorcios",
    administradoraNome: "Caixa Consórcios",
    categoria: "imobiliario",
    descricaoBem: "Aquisição de Fazenda Produtiva de Grãos no Vale do Araguaia (1.200 ha)",
    valorCredito: 2_500_000,
    valorParcelaIntegral: 13_854.17,
    valorParcelaAtual: 13_854.17,
    modalidadeParcela: "integral",
    prazoTotalMeses: 200,
    parcelasPagas: 28,
    parcelasRestantes: 172,
    saldoDevedor: 2_382_917,
    taxaAdmTotalPct: 16.0,
    fundoReservaPct: 2.0,
    diaVencimento: 15,
    status: "contemplada_lance",
    dataAdesao: "2024-03-10",
    dataContemplacao: "2026-09-18",
    lanceOfertado: {
      valor: 750_000,
      percentual: 30.0,
      tipo: "embutido",
      statusLance: "vencedor",
      dataAssembleia: "2026-09-18",
      observacoes: "Lance embutido de 30% homologado. Recursos alocados para escrituração definitiva.",
    },
    proximaAssembleia: "2026-12-18",
    consultorResponsavel: "Rodrigo Gonçalves",
    observacoes: "Cota com processo de faturamento imobiliário em cartório de registro de imóveis.",
  },
  {
    id: "COT-2026-002",
    numeroProposta: "PRP-88412",
    grupo: "0840",
    cota: "0118",
    versao: "02",
    clienteNome: "Dra. Beatriz Helena Silveira",
    clienteCpfCnpj: "018.492.831-20",
    clienteEmail: "beatriz.silveira@medclin.com.br",
    clienteTelefone: "(62) 98144-2233",
    cidade: "Goiânia",
    uf: "GO",
    administradora: "porto_seguro",
    administradoraNome: "Porto Seguro Consórcios",
    categoria: "imobiliario",
    descricaoBem: "Cobertura Duplex no Setor Marista — Edifício Horizonte Nobre",
    valorCredito: 1_200_000,
    valorParcelaIntegral: 7_200.0,
    valorParcelaAtual: 5_040.0,
    modalidadeParcela: "reduzida_70",
    prazoTotalMeses: 180,
    parcelasPagas: 14,
    parcelasRestantes: 166,
    saldoDevedor: 1_195_200,
    taxaAdmTotalPct: 18.0,
    fundoReservaPct: 2.0,
    diaVencimento: 10,
    status: "em_andamento",
    dataAdesao: "2025-08-15",
    lanceOfertado: {
      valor: 360_000,
      percentual: 30.0,
      tipo: "embutido",
      statusLance: "ofertado",
      dataAssembleia: "2026-12-15",
      observacoes: "Lance embutido de 30% programado para a próxima assembleia de dezembro/2026.",
    },
    proximaAssembleia: "2026-12-15",
    consultorResponsavel: "Consultor Gama Patrimonial",
    observacoes: "Cliente com excelente histórico de pagamentos e interesse em antecipar contemplação.",
  },
  {
    id: "COT-2026-003",
    numeroProposta: "PRP-77190",
    grupo: "0512",
    cota: "0089",
    versao: "01",
    clienteNome: "Construtora e Incorporadora Alvorada S.A.",
    clienteCpfCnpj: "12.345.678/0001-90",
    clienteEmail: "diretoria@alvoradaconstrutora.com.br",
    clienteTelefone: "(62) 3211-9000",
    cidade: "Anápolis",
    uf: "GO",
    administradora: "ademicon",
    administradoraNome: "Ademicon Consórcios",
    categoria: "imobiliario",
    descricaoBem: "Aquisição de Galpão Logístico no DAIA — 4.500 m² de Área Construída",
    valorCredito: 3_000_000,
    valorParcelaIntegral: 14_625.0,
    valorParcelaAtual: 14_625.0,
    modalidadeParcela: "integral",
    prazoTotalMeses: 240,
    parcelasPagas: 42,
    parcelasRestantes: 198,
    saldoDevedor: 2_895_750,
    taxaAdmTotalPct: 15.0,
    fundoReservaPct: 2.0,
    diaVencimento: 20,
    status: "contemplada_sorteio",
    dataAdesao: "2023-05-10",
    dataContemplacao: "2026-04-12",
    proximaAssembleia: "2026-12-20",
    consultorResponsavel: "Rodrigo Gonçalves",
    observacoes:
      "Contemplada por sorteio federal. Cota em fase de emissão de certidões para pagamento à vista do imóvel.",
  },
  {
    id: "COT-2026-004",
    numeroProposta: "PRP-66120",
    grupo: "0318",
    cota: "0215",
    versao: "01",
    clienteNome: "Dr. Eduardo Camargo Fonseca",
    clienteCpfCnpj: "419.821.031-77",
    clienteEmail: "eduardo.fonseca@direito.adv.br",
    clienteTelefone: "(62) 99122-8877",
    cidade: "Goiânia",
    uf: "GO",
    administradora: "santander",
    administradoraNome: "Santander Consórcios",
    categoria: "veiculo_leve",
    descricaoBem: "Porsche Cayenne E-Hybrid Platinum Edition 0km",
    valorCredito: 650_000,
    valorParcelaIntegral: 7_735.0,
    valorParcelaAtual: 7_735.0,
    modalidadeParcela: "integral",
    prazoTotalMeses: 100,
    parcelasPagas: 18,
    parcelasRestantes: 82,
    saldoDevedor: 634_270,
    taxaAdmTotalPct: 17.0,
    fundoReservaPct: 2.0,
    diaVencimento: 0.5,
    status: "em_andamento",
    dataAdesao: "2025-04-10",
    lanceOfertado: {
      valor: 227_500,
      percentual: 35.0,
      tipo: "livre",
      statusLance: "ofertado",
      dataAssembleia: "2026-12-10",
      observacoes: "Lance livre de 35% com recursos próprios para contemplação imediata.",
    },
    proximaAssembleia: "2026-12-10",
    consultorResponsavel: "Consultor Gama Patrimonial",
    observacoes: "Cliente aguarda resultado da assembleia de dezembro/2026 para faturamento na concessionária.",
  },
  {
    id: "COT-2026-005",
    numeroProposta: "PRP-55901",
    grupo: "0199",
    cota: "0054",
    versao: "01",
    clienteNome: "Transportes & Logística Centro-Oeste Eireli",
    clienteCpfCnpj: "28.910.455/0001-12",
    clienteEmail: "operacoes@centroostetransp.com.br",
    clienteTelefone: "(62) 3945-6600",
    cidade: "Rio Verde",
    uf: "GO",
    administradora: "randon",
    administradoraNome: "Randon Consórcios",
    categoria: "pesados_agro",
    descricaoBem: "Frota de 3 Cavalos Mecânicos Scania R450 6x2 com Semirreboques Graneleiros",
    valorCredito: 2_100_000,
    valorParcelaIntegral: 20_562.5,
    valorParcelaAtual: 20_562.5,
    modalidadeParcela: "integral",
    prazoTotalMeses: 120,
    parcelasPagas: 30,
    parcelasRestantes: 90,
    saldoDevedor: 1_850_625,
    taxaAdmTotalPct: 15.5,
    fundoReservaPct: 2.0,
    diaVencimento: 25,
    status: "em_andamento",
    dataAdesao: "2025-11-25",
    lanceOfertado: {
      valor: 630_000,
      percentual: 30.0,
      tipo: "embutido",
      statusLance: "ofertado",
      dataAssembleia: "2026-12-25",
      observacoes: "Lance embutido de 30% ofertado para entrega dos cavalos antes da safra.",
    },
    proximaAssembleia: "2026-12-25",
    consultorResponsavel: "Consultor Gama Patrimonial",
    observacoes: "Grupo com média de lances em 28%. Forte chance de contemplação em dezembro.",
  },
];

const CHAVE_STORAGE_CARTEIRA = "gama_carteira_consorcios_v1";

export function carregarCarteiraConsorcios(): CotaConsorcio[] {
  if (typeof window === "undefined") return COTAS_CARTEIRA_DEMO;
  try {
    const salvo = localStorage.getItem(CHAVE_STORAGE_CARTEIRA);
    if (!salvo) {
      localStorage.setItem(CHAVE_STORAGE_CARTEIRA, JSON.stringify(COTAS_CARTEIRA_DEMO));
      return COTAS_CARTEIRA_DEMO;
    }
    const lista = JSON.parse(salvo);
    return Array.isArray(lista) && lista.length > 0 ? (lista as CotaConsorcio[]) : COTAS_CARTEIRA_DEMO;
  } catch {
    return COTAS_CARTEIRA_DEMO;
  }
}

export function salvarCarteiraConsorcios(cotas: CotaConsorcio[]): void {
  if (typeof window === "undefined") return;
  try {
    localStorage.setItem(CHAVE_STORAGE_CARTEIRA, JSON.stringify(cotas));
  } catch (err) {
    console.error("Erro ao salvar carteira de consórcios:", err);
  }
}

export function adicionarCotaCarteira(nova: Omit<CotaConsorcio, "id" | "criadoEm" | "atualizadoEm">): CotaConsorcio {
  const carteira = carregarCarteiraConsorcios();
  const id = `COT-2026-${String(carteira.length + 1).padStart(3, "0")}`;
  const agora = new Date().toISOString().slice(0, 10);

  const parcelasRestantes = Math.max(0, nova.prazoTotalMeses - (nova.parcelasPagas || 0));
  const saldoDevedor = nova.saldoDevedor || parcelasRestantes * nova.valorParcelaIntegral;

  const cotaCompleta: CotaConsorcio = {
    ...nova,
    id,
    parcelasRestantes,
    saldoDevedor,
    criadoEm: agora,
    atualizadoEm: agora,
  };

  const atualizada = [cotaCompleta, ...carteira];
  salvarCarteiraConsorcios(atualizada);
  return cotaCompleta;
}

export function atualizarCotaCarteira(id: string, alteracoes: Partial<CotaConsorcio>): CotaConsorcio[] {
  const carteira = carregarCarteiraConsorcios();
  const agora = new Date().toISOString().slice(0, 10);

  const atualizada = carteira.map((cota) => {
    if (cota.id !== id) return cota;
    const combinada = { ...cota, ...alteracoes, atualizadoEm: agora };
    if (alteracoes.prazoTotalMeses !== undefined || alteracoes.parcelasPagas !== undefined) {
      combinada.parcelasRestantes = Math.max(0, combinada.prazoTotalMeses - combinada.parcelasPagas);
      combinada.saldoDevedor = combinada.parcelasRestantes * combinada.valorParcelaIntegral;
    }
    return combinada;
  });

  salvarCarteiraConsorcios(atualizada);
  return atualizada;
}

export function excluirCotaCarteira(id: string): CotaConsorcio[] {
  const carteira = carregarCarteiraConsorcios();
  const atualizada = carteira.filter((cota) => cota.id !== id);
  salvarCarteiraConsorcios(atualizada);
  return atualizada;
}

export function calcularKpisCarteira(cotas: CotaConsorcio[]): KpisCarteiraConsorcio {
  let volumeTotal = 0;
  let volumeContemplado = 0;
  let ativas = 0;
  let contempladas = 0;
  let arrecadacaoMensal = 0;
  let lancesAtivos = 0;

  for (const cota of cotas) {
    if (cota.status !== "cancelada") {
      volumeTotal += cota.valorCredito;
      arrecadacaoMensal += cota.valorParcelaAtual || cota.valorParcelaIntegral;
    }

    if (cota.status === "contemplada_sorteio" || cota.status === "contemplada_lance" || cota.status === "faturada") {
      volumeContemplado += cota.valorCredito;
      contempladas++;
    } else if (cota.status === "em_andamento") {
      ativas++;
    }

    if (cota.lanceOfertado && cota.lanceOfertado.statusLance === "ofertado") {
      lancesAtivos++;
    }
  }

  return {
    volumeTotalSobGestao: volumeTotal,
    volumeContemplado,
    totalCotasAtivas: ativas,
    totalCotasContempladas: contempladas,
    arrecadacaoMensalParcelas: arrecadacaoMensal,
    totalLancesAtivos: lancesAtivos,
  };
}

export function filtrarCarteira(cotas: CotaConsorcio[], filtros: FiltrosCarteiraConsorcio): CotaConsorcio[] {
  const buscaLimpa = filtros.busca.trim().toLowerCase();

  return cotas.filter((cota) => {
    if (filtros.status !== "todos" && cota.status !== filtros.status) return false;
    if (filtros.administradora !== "todas" && cota.administradora !== filtros.administradora) return false;
    if (filtros.categoria !== "todas" && cota.categoria !== filtros.categoria) return false;

    if (!buscaLimpa) return true;

    return (
      cota.clienteNome.toLowerCase().includes(buscaLimpa) ||
      cota.clienteCpfCnpj.toLowerCase().includes(buscaLimpa) ||
      cota.grupo.toLowerCase().includes(buscaLimpa) ||
      cota.cota.toLowerCase().includes(buscaLimpa) ||
      cota.numeroProposta.toLowerCase().includes(buscaLimpa) ||
      cota.administradoraNome.toLowerCase().includes(buscaLimpa) ||
      cota.descricaoBem.toLowerCase().includes(buscaLimpa) ||
      cota.cidade.toLowerCase().includes(buscaLimpa)
    );
  });
}

export function exportarCarteiraCsv(cotas: CotaConsorcio[]): string {
  const cabecalho = [
    "ID Cota",
    "Proposta",
    "Grupo",
    "Cota",
    "Versão",
    "Cliente",
    "CPF/CNPJ",
    "Telefone",
    "Cidade",
    "UF",
    "Administradora",
    "Categoria",
    "Descrição do Bem",
    "Valor Crédito (R$)",
    "Parcela Integral (R$)",
    "Parcela Atual (R$)",
    "Modalidade",
    "Prazo Meses",
    "Parcelas Pagas",
    "Parcelas Restantes",
    "Saldo Devedor (R$)",
    "Status",
    "Data Adesão",
    "Data Contemplação",
    "Próxima Assembleia",
  ];

  const linhas = cotas.map((c) => [
    `"${c.id}"`,
    `"${c.numeroProposta}"`,
    `"${c.grupo}"`,
    `"${c.cota}"`,
    `"${c.versao}"`,
    `"${c.clienteNome}"`,
    `"${c.clienteCpfCnpj}"`,
    `"${c.clienteTelefone}"`,
    `"${c.cidade}"`,
    `"${c.uf}"`,
    `"${c.administradoraNome}"`,
    `"${c.categoria}"`,
    `"${c.descricaoBem.replace(/"/g, '""')}"`,
    c.valorCredito.toFixed(2),
    c.valorParcelaIntegral.toFixed(2),
    c.valorParcelaAtual.toFixed(2),
    `"${c.modalidadeParcela}"`,
    c.prazoTotalMeses,
    c.parcelasPagas,
    c.parcelasRestantes,
    c.saldoDevedor.toFixed(2),
    `"${c.status}"`,
    `"${c.dataAdesao}"`,
    `"${c.dataContemplacao || ""}"`,
    `"${c.proximaAssembleia || ""}"`,
  ]);

  return [cabecalho.join(";"), ...linhas.map((l) => l.join(";"))].join("\r\n");
}

export function gerarTextoPropostaWhatsApp(
  nomeCliente: string,
  simulacao: SimulacaoResultado,
  regraAdmin: RegraAdministradora,
): string {
  const categoriaFormatada =
    simulacao.categoria === "imobiliario"
      ? "Imobiliário"
      : simulacao.categoria === "pesados_agro"
        ? "Pesados & Agrícola"
        : simulacao.categoria === "veiculo_leve"
          ? "Automóveis & Veículos"
          : "Serviços & Reformas";

  return `*PROPOSTA EXCLUSIVA DE CONSÓRCIO — GAMA PATRIMONIAL* 🏛️
Olá, *${nomeCliente}*! Conforme conversamos, preparamos a sua simulação oficial com as melhores condições do mercado:

📋 *DADOS DA OPERAÇÃO*
• *Administradora:* ${regraAdmin.nome}
• *Segmento:* Consórcio ${categoriaFormatada}
• *Crédito / Carta:* ${formatarMoeda(simulacao.valorCredito)}
• *Prazo do Plano:* ${simulacao.prazoMeses} meses

💰 *CONDIÇÕES DAS PARCELAS*
• *Parcela Integral:* ${formatarMoeda(simulacao.parcelaIntegralMensal)} /mês
${
  simulacao.parcelaReduzidaMensal
    ? `• *Parcela Reduzida (até a contemplação):* ${formatarMoeda(simulacao.parcelaReduzidaMensal)} /mês ✨`
    : ""
}
• *Taxa de Adm. Total:* ${formatarPercentual(simulacao.taxaAdmTotalPct)} (${formatarPercentual(simulacao.taxaAdmMensalPct)}/mês)
• *Fundo de Reserva:* ${formatarPercentual(simulacao.fundoReservaPct)}

🎯 *ESTRATÉGIA DE LANCES & CONTEMPLAÇÃO*
• *Lance Embutido:* ${
    regraAdmin.permiteLanceEmbutido
      ? `Permitido até ${regraAdmin.maxLanceEmbutidoPct}% (você usa até ${formatarMoeda(simulacao.lanceEmbutidoMaximo.valorMaximoLance)} da própria carta para dar lance!)`
      : "Não aplicável nesta modalidade"
  }
• *Lance com FGTS:* Permitido para amortização ou oferta de lance residencial

📊 *COMPARATIVO DE ECONOMIA vs FINANCIAMENTO BANCÁRIO*
• Custo estimado financiamento bancário: ${formatarMoeda(simulacao.comparativoFinanciamento.custoTotalFinanciamento)}
• Custo total consórcio: ${formatarMoeda(simulacao.custoTotalConsorcio)}
• 💥 *Sua Economia Real em Juros:* ${formatarMoeda(simulacao.comparativoFinanciamento.economiaConsorcioValor)} (${simulacao.comparativoFinanciamento.economiaConsorcioPercentual.toFixed(1)}% mais econômico!)

Entre em contato com nossa equipe para garantir sua vaga neste grupo!
*Gama Patrimonial · Gestão de Patrimônio e Consórcios*`;
}

// ============================================================================
// CENTRAL DE INTEGRAÇÕES & APIS — LOGS, TELEMETRIA E CONECTORES BACEN
// ============================================================================

export const LOGS_TRANSMISSAO_DEMO: LogTransmissaoApi[] = [
  {
    id: "LOG-2026-901",
    administradoraId: "porto_seguro",
    administradoraNome: "Porto Seguro Consórcios",
    tipoEvento: "catalogo_grupos",
    metodo: "GET",
    endpoint: "/consorcios/v2/grupos/imobiliario/disponiveis",
    statusHttp: 200,
    latenciaMs: 142,
    timestamp: "2026-11-27 16:30:12",
    sucesso: true,
    detalhePayload: '{"gruposRetornados": 18, "vagasDisponiveis": 412, "filtro": "imobiliario", "status": "SYNC_OK"}',
  },
  {
    id: "LOG-2026-902",
    administradoraId: "caixa_consorcios",
    administradoraNome: "Caixa Consórcios",
    tipoEvento: "oferta_lance",
    metodo: "POST",
    endpoint: "/v3/assembleias/lances/registrar",
    statusHttp: 201,
    latenciaMs: 185,
    timestamp: "2026-11-27 15:45:00",
    sucesso: true,
    detalhePayload:
      '{"proposta": "PRP-90214", "grupo": "1085", "cota": "0342", "percentual": 30.0, "protocolo": "CXA-2026-88192"}',
  },
  {
    id: "LOG-2026-903",
    administradoraId: "ademicon",
    administradoraNome: "Ademicon Consórcios",
    tipoEvento: "webhook_assembleia",
    metodo: "POST",
    endpoint: "/webhooks/ademicon/resultado-assembleia",
    statusHttp: 200,
    latenciaMs: 98,
    timestamp: "2026-11-27 14:10:22",
    sucesso: true,
    detalhePayload:
      '{"evento": "CONTEMPLACAO_HOMOLOGADA", "grupo": "0512", "cota": "0089", "tipo": "SORTEIO", "credito": 3000000}',
  },
  {
    id: "LOG-2026-904",
    administradoraId: "rodobens",
    administradoraNome: "Rodobens Consórcios",
    tipoEvento: "envio_proposta",
    metodo: "POST",
    endpoint: "/consorcios/v3/propostas/submeter",
    statusHttp: 201,
    latenciaMs: 134,
    timestamp: "2026-11-27 12:20:45",
    sucesso: true,
    detalhePayload:
      '{"propostaId": "RDB-88190", "segmento": "pesados", "cliente": "Agro Transportes", "status": "ANALISE_CREDITO_APROVADA"}',
  },
  {
    id: "LOG-2026-905",
    administradoraId: "sicredi",
    administradoraNome: "Sicredi Consórcios",
    tipoEvento: "ping_saude",
    metodo: "GET",
    endpoint: "/consorcios/v2/healthcheck",
    statusHttp: 200,
    latenciaMs: 122,
    timestamp: "2026-11-27 11:00:00",
    sucesso: true,
    detalhePayload: '{"status": "UP", "openBankingReady": true, "bacenCertStatus": "VALID", "expiresInDays": 340}',
  },
  {
    id: "LOG-2026-906",
    administradoraId: "santander",
    administradoraNome: "Santander Consórcios",
    tipoEvento: "consulta_extrato",
    metodo: "GET",
    endpoint: "/consorcios/v1/cotas/0318-0215/extrato",
    statusHttp: 200,
    latenciaMs: 168,
    timestamp: "2026-11-27 09:30:15",
    sucesso: true,
    detalhePayload: '{"cota": "0215", "saldoDevedor": 634270, "parcelasPagas": 18, "fundoComumAcumulado": 114168.60}',
  },
  {
    id: "LOG-2026-907",
    administradoraId: "john_deere",
    administradoraNome: "Consórcio John Deere",
    tipoEvento: "catalogo_grupos",
    metodo: "GET",
    endpoint: "/capital/v2/grupos/tratores-colheitadeiras",
    statusHttp: 200,
    latenciaMs: 145,
    timestamp: "2026-11-27 08:15:30",
    sucesso: true,
    detalhePayload:
      '{"gruposAtivos": 12, "tabelaPrecoVigente": "2026-Q4", "taxaAdmMedia": 14.5, "status": "SYNC_CONCLUIDO"}',
  },
  {
    id: "LOG-2026-908",
    administradoraId: "sicoob",
    administradoraNome: "Sicoob Consórcios",
    tipoEvento: "ping_saude",
    metodo: "GET",
    endpoint: "/consorcios/v2/status-operacional",
    statusHttp: 200,
    latenciaMs: 138,
    timestamp: "2026-11-27 07:00:00",
    sucesso: true,
    detalhePayload: '{"status": "OPERATIONAL", "tempoAtividade": "99.98%", "segurancaMtls": "ACTIVE"}',
  },
];

const CHAVE_STORAGE_LOGS = "gama_logs_integracao_v1";
let memoriaLogsIntegracao: LogTransmissaoApi[] = [...LOGS_TRANSMISSAO_DEMO];

export function carregarLogsIntegracao(): LogTransmissaoApi[] {
  if (typeof window === "undefined") return memoriaLogsIntegracao;
  try {
    const salvo = localStorage.getItem(CHAVE_STORAGE_LOGS);
    if (!salvo) {
      localStorage.setItem(CHAVE_STORAGE_LOGS, JSON.stringify(LOGS_TRANSMISSAO_DEMO));
      return LOGS_TRANSMISSAO_DEMO;
    }
    const lista = JSON.parse(salvo);
    return Array.isArray(lista) && lista.length > 0 ? (lista as LogTransmissaoApi[]) : LOGS_TRANSMISSAO_DEMO;
  } catch {
    return memoriaLogsIntegracao;
  }
}

export function salvarLogsIntegracao(logs: LogTransmissaoApi[]): void {
  memoriaLogsIntegracao = logs;
  if (typeof window === "undefined") return;
  try {
    localStorage.setItem(CHAVE_STORAGE_LOGS, JSON.stringify(logs));
  } catch (err) {
    console.error("Erro ao salvar logs de integração:", err);
  }
}

/**
 * Teste de conexão com a API da administradora. Não há integração contratada nesta instalação: nenhuma chamada é
 * feita, então não há status HTTP, latência nem resposta para mostrar. O resultado e o log dizem isso, em vez de
 * montar uma resposta de sucesso com números de referência.
 */
export function executarTesteIntegracao(
  administradoraId: AdministradoraConsorcio,
  tipoTeste: "ping" | "catalogo" | "simulacao_proposta" = "ping",
): TesteConexaoResultado {
  const admin = TABELAS_ADMINISTRADORAS[administradoraId];
  const agora = new Date().toISOString().replace("T", " ").slice(0, 19);
  const caminho =
    tipoTeste === "catalogo"
      ? "/grupos/catalogo"
      : tipoTeste === "simulacao_proposta"
        ? "/propostas/simulacao-online"
        : "/healthcheck";
  const tipoEvento: LogTransmissaoApi["tipoEvento"] =
    tipoTeste === "catalogo" ? "catalogo_grupos" : tipoTeste === "simulacao_proposta" ? "envio_proposta" : "ping_saude";
  const mensagem = `Integração com a API da administradora ${admin.nome} não configurada: nenhuma chamada foi feita.`;

  const resultado: TesteConexaoResultado = {
    administradoraId,
    administradoraNome: admin.nome,
    status: "nao_configurado",
    statusHttp: 0,
    latenciaMs: null,
    endpointTestado: admin.endpointBaseUrl ? `${admin.endpointBaseUrl}${caminho}` : caminho,
    timestamp: agora,
    mensagem,
    detalhesJson: { chamadaRealizada: false },
  };

  const logsAtuais = carregarLogsIntegracao();
  const novoLog: LogTransmissaoApi = {
    id: `LOG-${crypto.randomUUID().slice(0, 8).toUpperCase()}`,
    administradoraId,
    administradoraNome: admin.nome,
    tipoEvento,
    metodo: tipoTeste === "simulacao_proposta" ? "POST" : "GET",
    endpoint: caminho,
    statusHttp: 0,
    latenciaMs: null,
    timestamp: agora,
    sucesso: false,
    detalhePayload: JSON.stringify({ chamadaRealizada: false, motivo: mensagem }),
  };

  salvarLogsIntegracao([novoLog, ...logsAtuais.slice(0, 49)]); // mantem ultimos 50 logs

  return resultado;
}

/**
 * Calcula os KPIs consolidados da central de conectores e integrações BACEN.
 */
export function calcularKpisIntegracao() {
  const todas = obterTodasAdministradoras();
  const logs = carregarLogsIntegracao();

  const totalAdministradoras = todas.length;
  const ativasOnline = todas.filter((a) => a.statusIntegracao === "ativo_online").length;
  const homologadas = todas.filter((a) => a.statusIntegracao === "homologado").length;
  const emTestes = todas.filter((a) => a.statusIntegracao === "em_testes").length;

  const latencias = todas.map((a) => a.latenciaMediaMs ?? 150);
  const latenciaMedia = Math.round(latencias.reduce((acc, curr) => acc + curr, 0) / latencias.length);

  const totalLogs = logs.length;
  const logsSucesso = logs.filter((l) => l.sucesso).length;
  const taxaDisponibilidadePct = totalLogs > 0 ? (logsSucesso / totalLogs) * 100 : 100;

  return {
    totalAdministradoras,
    ativasOnline,
    homologadas,
    emTestes,
    latenciaMedia,
    totalLogs,
    taxaDisponibilidadePct: Number(taxaDisponibilidadePct.toFixed(1)),
  };
}

/**
 * Calendário oficial e consolidado de assembleias para as 26 administradoras autorizadas pelo BACEN.
 * Fornece datas de assembleia, horário, corte para oferta de lances e link do canal de apuração.
 */
export function obterCalendarioAssembleias(cotasCarteira?: CotaConsorcio[]): AssembleiaAdministradora[] {
  const cotas = cotasCarteira || carregarCarteiraConsorcios();
  const contagemPorAdmin: Record<string, number> = {};
  for (const c of cotas) {
    contagemPorAdmin[c.administradora] = (contagemPorAdmin[c.administradora] || 0) + 1;
  }

  const cronogramas: Array<{
    id: AdministradoraConsorcio;
    dia: number;
    proxima: string;
    horario: string;
    corte: string;
    canal: string;
    apuracao: string;
  }> = [
    {
      id: "porto_seguro",
      dia: 15,
      proxima: "15/12/2026",
      horario: "15:00",
      corte: "14/12/2026 às 18:00",
      canal: "YouTube Porto & Portal do Consorciado",
      apuracao: "Loteria Federal (1º Prêmio) + Lances Livres e Embutidos",
    },
    {
      id: "caixa_consorcios",
      dia: 20,
      proxima: "20/12/2026",
      horario: "10:30",
      corte: "19/12/2026 às 17:00",
      canal: "Portal Caixa Consórcios & App Caixa",
      apuracao: "Extração Oficial Loteria Federal",
    },
    {
      id: "rodobens",
      dia: 18,
      proxima: "18/12/2026",
      horario: "14:00",
      corte: "17/12/2026 às 18:00",
      canal: "Portal Rodobens & Webcast Ao Vivo",
      apuracao: "Loteria Federal + Lance Livre + Fixo 30%",
    },
    {
      id: "santander",
      dia: 16,
      proxima: "16/12/2026",
      horario: "11:00",
      corte: "15/12/2026 às 17:00",
      canal: "Internet Banking Santander & App",
      apuracao: "Extração BACEN / Loteria Federal",
    },
    {
      id: "itau",
      dia: 14,
      proxima: "14/12/2026",
      horario: "15:30",
      corte: "13/12/2026 às 18:00",
      canal: "App Itaú Consórcios & Portal",
      apuracao: "Loteria Federal + Lance Embutido 30%",
    },
    {
      id: "bb_consorcios",
      dia: 22,
      proxima: "22/12/2026",
      horario: "10:00",
      corte: "21/12/2026 às 17:00",
      canal: "Portal Banco do Brasil & App BB",
      apuracao: "Loteria Federal + Lance Livre",
    },
    {
      id: "bradesco",
      dia: 17,
      proxima: "17/12/2026",
      horario: "14:00",
      corte: "16/12/2026 às 18:00",
      canal: "Bradesco Net Empresa & App",
      apuracao: "Loteria Federal + Lances Fixo e Livre",
    },
    {
      id: "embracon",
      dia: 19,
      proxima: "19/12/2026",
      horario: "16:00",
      corte: "18/12/2026 às 19:00",
      canal: "TV Embracon Online & YouTube",
      apuracao: "Loteria Federal + Lance Embutido 25%",
    },
    {
      id: "ademicon",
      dia: 21,
      proxima: "21/12/2026",
      horario: "15:00",
      corte: "20/12/2026 às 18:00",
      canal: "Portal Ademicon Consórcio e Investimento",
      apuracao: "Loteria Federal + Lances Livres",
    },
    {
      id: "magalu",
      dia: 12,
      proxima: "12/12/2026",
      horario: "16:00",
      corte: "11/12/2026 às 18:00",
      canal: "YouTube Oficial Consórcio Magalu",
      apuracao: "Loteria Federal + Lance Fidelidade",
    },
    {
      id: "yamaha",
      dia: 10,
      proxima: "10/12/2026",
      horario: "14:00",
      corte: "09/12/2026 às 17:00",
      canal: "Portal Yamaha Motor & App Consórcio",
      apuracao: "Globo Esférico Auditado + LF",
    },
    {
      id: "randon",
      dia: 23,
      proxima: "23/12/2026",
      horario: "15:30",
      corte: "22/12/2026 às 18:00",
      canal: "Portal Randon Consórcios Pesados",
      apuracao: "Loteria Federal + Lances Livres Agro/Frota",
    },
    {
      id: "sicredi",
      dia: 15,
      proxima: "15/12/2026",
      horario: "14:00",
      corte: "14/12/2026 às 16:00",
      canal: "Sicredi Conecta & Portal Cooperativa",
      apuracao: "Loteria Federal Auditada",
    },
    {
      id: "sicoob",
      dia: 18,
      proxima: "18/12/2026",
      horario: "10:00",
      corte: "17/12/2026 às 17:00",
      canal: "App Sicoob & Portal do Associado",
      apuracao: "Loteria Federal + Lances Cooperativos",
    },
    {
      id: "canopus",
      dia: 20,
      proxima: "20/12/2026",
      horario: "15:00",
      corte: "19/12/2026 às 18:00",
      canal: "Portal Canopus Webcast",
      apuracao: "Loteria Federal + Lance Livre",
    },
    {
      id: "unifisa",
      dia: 19,
      proxima: "19/12/2026",
      horario: "14:30",
      corte: "18/12/2026 às 18:00",
      canal: "Portal Unifisa Ao Vivo",
      apuracao: "Loteria Federal + Lances Livres",
    },
    {
      id: "ancora",
      dia: 17,
      proxima: "17/12/2026",
      horario: "11:00",
      corte: "16/12/2026 às 17:00",
      canal: "Portal Âncora Consórcios",
      apuracao: "Loteria Federal (1º ao 5º Prêmio)",
    },
    {
      id: "john_deere",
      dia: 22,
      proxima: "22/12/2026",
      horario: "14:00",
      corte: "21/12/2026 às 18:00",
      canal: "John Deere Financial Web",
      apuracao: "Loteria Federal + Lances Agro",
    },
    {
      id: "cnh_industrial",
      dia: 21,
      proxima: "21/12/2026",
      horario: "10:30",
      corte: "20/12/2026 às 17:00",
      canal: "CNH Capital Online",
      apuracao: "Loteria Federal + Lances Maquinário",
    },
    {
      id: "scania",
      dia: 16,
      proxima: "16/12/2026",
      horario: "14:00",
      corte: "15/12/2026 às 18:00",
      canal: "Scania Consórcio Ao Vivo",
      apuracao: "Loteria Federal + Lances Caminhões",
    },
    {
      id: "volvo",
      dia: 18,
      proxima: "18/12/2026",
      horario: "15:00",
      corte: "17/12/2026 às 17:00",
      canal: "Volvo Financial Services Ao Vivo",
      apuracao: "Loteria Federal + Lances Ônibus & Caminhões",
    },
    {
      id: "mercedes_benz",
      dia: 19,
      proxima: "19/12/2026",
      horario: "11:00",
      corte: "18/12/2026 às 18:00",
      canal: "Banco Mercedes-Benz Portal",
      apuracao: "Loteria Federal + Lance Livre",
    },
    {
      id: "disal",
      dia: 13,
      proxima: "13/12/2026",
      horario: "14:30",
      corte: "12/12/2026 às 18:00",
      canal: "Canal Disal YouTube Oficial",
      apuracao: "Loteria Federal + Lance Livre",
    },
    {
      id: "volkswagen",
      dia: 14,
      proxima: "14/12/2026",
      horario: "16:00",
      corte: "13/12/2026 às 18:00",
      canal: "Portal do Consorciado VW",
      apuracao: "Loteria Federal + Lances Livres",
    },
    {
      id: "chevrolet",
      dia: 15,
      proxima: "15/12/2026",
      horario: "11:30",
      corte: "14/12/2026 às 17:00",
      canal: "Consórcio Chevrolet Online",
      apuracao: "Loteria Federal + Lance Embutido",
    },
    {
      id: "honda",
      dia: 11,
      proxima: "11/12/2026",
      horario: "10:00",
      corte: "10/12/2026 às 18:00",
      canal: "App Honda & Webcast Nacional",
      apuracao: "Globo Esférico Auditado + LF",
    },
  ];

  return cronogramas
    .map((c) => {
      const adm = TABELAS_ADMINISTRADORAS[c.id];
      return {
        administradoraId: c.id,
        administradoraNome: adm?.nome || c.id,
        diaPadraoMes: c.dia,
        proximaData: c.proxima,
        horario: c.horario,
        corteLance: c.corte,
        canalTransmissao: c.canal,
        modalidadeApuracao: c.apuracao,
        portalUrl: adm?.endpointBaseUrl || "https://gamapatrimonial.com.br/consorcios",
        totalCotasCarteira: contagemPorAdmin[c.id] || 0,
      };
    })
    .sort((a, b) => a.diaPadraoMes - b.diaPadraoMes);
}
