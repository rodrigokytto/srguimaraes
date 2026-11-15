export { formatarCep, limparCep } from "./cepsTangara";

import { BAIRROS_TANGARA, buscarCepTangara, formatarCep, limparCep } from "./cepsTangara";

export interface MunicipioMT {
  codigoIbge: string;
  nome: string;
  cepGeral: string;
  faixaInicio: string;
  faixaFim: string;
  distanciaKmTga: number;
  atendidoPresencial: boolean;
}

export interface InformacoesCepBrasil {
  cep: string;
  logradouro: string;
  complemento?: string;
  bairro: string;
  cidade: string;
  uf: string;
  ibge?: string;
  atendidoPresencial: boolean;
  distanciaKmAprox?: number;
  taxaDeslocamento: number;
  tempoMedioMin: number;
  bairroTgaId?: string;
  mensagemStatus: string;
  tipoAtendimento: "presencial_tga" | "remoto_consultoria";
  fonte: "tga_local" | "mt_catalogo" | "viacep" | "brasilapi" | "awesomeapi" | "brasil_catalogo";
}

/**
 * Faixas Oficiais de CEP dos 26 Estados e Distrito Federal (Brasil)
 */
export const FAIXAS_ESTADOS_BRASIL = [
  { uf: "SP", nome: "São Paulo", capital: "São Paulo", cepIni: 1000000, cepFim: 19999999 },
  { uf: "RJ", nome: "Rio de Janeiro", capital: "Rio de Janeiro", cepIni: 20000000, cepFim: 28999999 },
  { uf: "ES", nome: "Espírito Santo", capital: "Vitória", cepIni: 29000000, cepFim: 29999999 },
  { uf: "MG", nome: "Minas Gerais", capital: "Belo Horizonte", cepIni: 30000000, cepFim: 39999999 },
  { uf: "BA", nome: "Bahia", capital: "Salvador", cepIni: 40000000, cepFim: 48999999 },
  { uf: "SE", nome: "Sergipe", capital: "Aracaju", cepIni: 49000000, cepFim: 49999999 },
  { uf: "PE", nome: "Pernambuco", capital: "Recife", cepIni: 50000000, cepFim: 56999999 },
  { uf: "AL", nome: "Alagoas", capital: "Maceió", cepIni: 57000000, cepFim: 57999999 },
  { uf: "PB", nome: "Paraíba", capital: "João Pessoa", cepIni: 58000000, cepFim: 58999999 },
  { uf: "RN", nome: "Rio Grande do Norte", capital: "Natal", cepIni: 59000000, cepFim: 59999999 },
  { uf: "CE", nome: "Ceará", capital: "Fortaleza", cepIni: 60000000, cepFim: 63999999 },
  { uf: "PI", nome: "Piauí", capital: "Teresina", cepIni: 64000000, cepFim: 64999999 },
  { uf: "MA", nome: "Maranhão", capital: "São Luís", cepIni: 65000000, cepFim: 65999999 },
  { uf: "PA", nome: "Pará", capital: "Belém", cepIni: 66000000, cepFim: 68899999 },
  { uf: "AP", nome: "Amapá", capital: "Macapá", cepIni: 68900000, cepFim: 68999999 },
  { uf: "AM", nome: "Amazonas", capital: "Manaus", cepIni: 69000000, cepFim: 69299999 },
  { uf: "RR", nome: "Roraima", capital: "Boa Vista", cepIni: 69300000, cepFim: 69389999 },
  { uf: "AC", nome: "Acre", capital: "Rio Branco", cepIni: 69900000, cepFim: 69999999 },
  { uf: "DF", nome: "Distrito Federal", capital: "Brasília", cepIni: 70000000, cepFim: 72799999 },
  { uf: "GO", nome: "Goiás", capital: "Goiânia", cepIni: 72800000, cepFim: 76799999 },
  { uf: "TO", nome: "Tocantins", capital: "Palmas", cepIni: 77000000, cepFim: 77995999 },
  { uf: "MT", nome: "Mato Grosso", capital: "Cuiabá", cepIni: 78000000, cepFim: 78899999 },
  { uf: "MS", nome: "Mato Grosso do Sul", capital: "Campo Grande", cepIni: 79000000, cepFim: 79999999 },
  { uf: "PR", nome: "Paraná", capital: "Curitiba", cepIni: 80000000, cepFim: 87999999 },
  { uf: "SC", nome: "Santa Catarina", capital: "Florianópolis", cepIni: 88000000, cepFim: 89999999 },
  { uf: "RS", nome: "Rio Grande do Sul", capital: "Porto Alegre", cepIni: 90000000, cepFim: 99999999 },
];

/**
 * Catálogo dos principais Municípios de Mato Grosso com faixas de CEP oficiais dos Correios
 */
export const MUNICIPIOS_MATO_GROSSO: MunicipioMT[] = [
  {
    codigoIbge: "5107958",
    nome: "Tangará da Serra",
    cepGeral: "78300-000",
    faixaInicio: "78300-000",
    faixaFim: "78309-999",
    distanciaKmTga: 0,
    atendidoPresencial: true,
  },
  {
    codigoIbge: "5106208",
    nome: "Nova Olímpia",
    cepGeral: "78370-000",
    faixaInicio: "78370-000",
    faixaFim: "78374-999",
    distanciaKmTga: 42,
    atendidoPresencial: false,
  },
  {
    codigoIbge: "5101704",
    nome: "Barra do Bugres",
    cepGeral: "78390-000",
    faixaInicio: "78390-000",
    faixaFim: "78394-999",
    distanciaKmTga: 75,
    atendidoPresencial: false,
  },
  {
    codigoIbge: "5103502",
    nome: "Denise",
    cepGeral: "78380-000",
    faixaInicio: "78380-000",
    faixaFim: "78384-999",
    distanciaKmTga: 68,
    atendidoPresencial: false,
  },
  {
    codigoIbge: "5101209",
    nome: "Arenápolis",
    cepGeral: "78420-000",
    faixaInicio: "78420-000",
    faixaFim: "78424-999",
    distanciaKmTga: 82,
    atendidoPresencial: false,
  },
  {
    codigoIbge: "5102637",
    nome: "Campo Novo do Parecis",
    cepGeral: "78360-000",
    faixaInicio: "78360-000",
    faixaFim: "78364-999",
    distanciaKmTga: 145,
    atendidoPresencial: false,
  },
  {
    codigoIbge: "5103403",
    nome: "Cuiabá",
    cepGeral: "78000-000",
    faixaInicio: "78000-000",
    faixaFim: "78099-999",
    distanciaKmTga: 240,
    atendidoPresencial: false,
  },
  {
    codigoIbge: "5108402",
    nome: "Várzea Grande",
    cepGeral: "78110-000",
    faixaInicio: "78110-000",
    faixaFim: "78159-999",
    distanciaKmTga: 235,
    atendidoPresencial: false,
  },
  {
    codigoIbge: "5107602",
    nome: "Rondonópolis",
    cepGeral: "78700-000",
    faixaInicio: "78700-000",
    faixaFim: "78759-999",
    distanciaKmTga: 450,
    atendidoPresencial: false,
  },
  {
    codigoIbge: "5107925",
    nome: "Sinop",
    cepGeral: "78550-000",
    faixaInicio: "78550-000",
    faixaFim: "78559-999",
    distanciaKmTga: 510,
    atendidoPresencial: false,
  },
  {
    codigoIbge: "5107909",
    nome: "Sorriso",
    cepGeral: "78890-000",
    faixaInicio: "78890-000",
    faixaFim: "78899-999",
    distanciaKmTga: 430,
    atendidoPresencial: false,
  },
  {
    codigoIbge: "5105259",
    nome: "Lucas do Rio Verde",
    cepGeral: "78455-000",
    faixaInicio: "78455-000",
    faixaFim: "78459-999",
    distanciaKmTga: 360,
    atendidoPresencial: false,
  },
  {
    codigoIbge: "5106224",
    nome: "Nova Mutum",
    cepGeral: "78450-000",
    faixaInicio: "78450-000",
    faixaFim: "78454-999",
    distanciaKmTga: 290,
    atendidoPresencial: false,
  },
  {
    codigoIbge: "5107040",
    nome: "Primavera do Leste",
    cepGeral: "78850-000",
    faixaInicio: "78850-000",
    faixaFim: "78859-999",
    distanciaKmTga: 460,
    atendidoPresencial: false,
  },
  {
    codigoIbge: "5101803",
    nome: "Barra do Garças",
    cepGeral: "78600-000",
    faixaInicio: "78600-000",
    faixaFim: "78609-999",
    distanciaKmTga: 740,
    atendidoPresencial: false,
  },
  {
    codigoIbge: "5102504",
    nome: "Cáceres",
    cepGeral: "78200-000",
    faixaInicio: "78200-000",
    faixaFim: "78209-999",
    distanciaKmTga: 210,
    atendidoPresencial: false,
  },
  {
    codigoIbge: "5107875",
    nome: "Sapezal",
    cepGeral: "78365-000",
    faixaInicio: "78365-000",
    faixaFim: "78369-999",
    distanciaKmTga: 245,
    atendidoPresencial: false,
  },
  {
    codigoIbge: "5105150",
    nome: "Juína",
    cepGeral: "78320-000",
    faixaInicio: "78320-000",
    faixaFim: "78329-999",
    distanciaKmTga: 490,
    atendidoPresencial: false,
  },
  {
    codigoIbge: "5105101",
    nome: "Juara",
    cepGeral: "78575-000",
    faixaInicio: "78575-000",
    faixaFim: "78579-999",
    distanciaKmTga: 460,
    atendidoPresencial: false,
  },
  {
    codigoIbge: "5100250",
    nome: "Alta Floresta",
    cepGeral: "78580-000",
    faixaInicio: "78580-000",
    faixaFim: "78589-999",
    distanciaKmTga: 720,
    atendidoPresencial: false,
  },
  {
    codigoIbge: "5106752",
    nome: "Pontes e Lacerda",
    cepGeral: "78250-000",
    faixaInicio: "78250-000",
    faixaFim: "78259-999",
    distanciaKmTga: 330,
    atendidoPresencial: false,
  },
  {
    codigoIbge: "5103437",
    nome: "Diamantino",
    cepGeral: "78400-000",
    faixaInicio: "78400-000",
    faixaFim: "78409-999",
    distanciaKmTga: 135,
    atendidoPresencial: false,
  },
  {
    codigoIbge: "5102678",
    nome: "Campo Verde",
    cepGeral: "78840-000",
    faixaInicio: "78840-000",
    faixaFim: "78849-999",
    distanciaKmTga: 370,
    atendidoPresencial: false,
  },
  {
    codigoIbge: "5104807",
    nome: "Jaciara",
    cepGeral: "78820-000",
    faixaInicio: "78820-000",
    faixaFim: "78829-999",
    distanciaKmTga: 380,
    atendidoPresencial: false,
  },
  {
    codigoIbge: "5103007",
    nome: "Chapada dos Guimarães",
    cepGeral: "78195-000",
    faixaInicio: "78195-000",
    faixaFim: "78199-999",
    distanciaKmTga: 300,
    atendidoPresencial: false,
  },
];

// Cache em memória para consultas rápidas
const CACHE_CEPS = new Map<string, InformacoesCepBrasil>();

/**
 * Consulta CEP em qualquer lugar do Brasil com identificação de atendimento presencial em Tangará da Serra (MT)
 */
export async function consultarEnderecoCep(cepEntrada: string): Promise<InformacoesCepBrasil | null> {
  const limpo = limparCep(cepEntrada);
  if (limpo?.length !== 8) {
    return null;
  }

  // 1. Verifica cache local em memória
  if (CACHE_CEPS.has(limpo)) {
    return CACHE_CEPS.get(limpo)!;
  }

  const cepFormatado = formatarCep(limpo);
  const cepNum = parseInt(limpo, 10);

  // 2. Verifica se está na faixa estrita de Tangará da Serra (78300-000 a 78309-999)
  const isTangaraRange = cepNum >= 78300000 && cepNum <= 78309999;
  const itemTangara = buscarCepTangara(limpo);

  // Se estiver em Tangará da Serra, busca dados locais e tenta enriquecer via ViaCEP para pegar nome de rua exato
  if (isTangaraRange || itemTangara) {
    let logradouroTga = "";
    if (itemTangara?.logradourosPrincipais?.length) {
      logradouroTga = itemTangara.logradourosPrincipais[0] ?? "";
    }

    let bairroNome = itemTangara?.bairro ?? "Centro";
    const bairroTgaId =
      itemTangara?.bairroId ??
      BAIRROS_TANGARA.find((b) => b.nome.toLowerCase() === bairroNome.toLowerCase())?.id ??
      "centro";
    const bairroObj = BAIRROS_TANGARA.find((b) => b.id === bairroTgaId) ?? BAIRROS_TANGARA[0];

    // Tenta enriquecer via ViaCEP rapidamente para trazer rua exata
    try {
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 2000);
      const resp = await fetch(`https://viacep.com.br/ws/${limpo}/json/`, {
        signal: controller.signal,
      });
      clearTimeout(timeoutId);
      if (resp.ok) {
        const data = await resp.json();
        if (data && !data.erro) {
          if (data.logradouro) logradouroTga = data.logradouro;
          if (data.bairro) bairroNome = data.bairro;
        }
      }
    } catch {
      // Falha silenciosa de rede: mantém dados locais de Tangará da Serra
    }

    const resultadoTga: InformacoesCepBrasil = {
      cep: cepFormatado,
      logradouro: logradouroTga,
      bairro: bairroNome,
      cidade: "Tangará da Serra",
      uf: "MT",
      ibge: "5107958",
      atendidoPresencial: true,
      distanciaKmAprox: 0,
      taxaDeslocamento: itemTangara?.taxaDeslocamento ?? bairroObj?.taxaDeslocamento ?? 0,
      tempoMedioMin: itemTangara?.tempoMedioMin ?? bairroObj?.tempoMedioMin ?? 15,
      bairroTgaId: bairroObj?.id ?? "centro",
      mensagemStatus: "Atendimento presencial homologado em Tangará da Serra (MT)",
      tipoAtendimento: "presencial_tga",
      fonte: "tga_local",
    };

    CACHE_CEPS.set(limpo, resultadoTga);
    return resultadoTga;
  }

  // 3. Consulta online para qualquer outro CEP do Brasil (ViaCEP com fallback BrasilAPI)
  let logradouroApi = "";
  let complementoApi = "";
  let bairroApi = "";
  let cidadeApi = "";
  let ufApi = "";
  let ibgeApi = "";
  let fonteUsada: InformacoesCepBrasil["fonte"] = "viacep";

  let sucessoOnline = false;

  try {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 3500);
    const resp = await fetch(`https://viacep.com.br/ws/${limpo}/json/`, {
      signal: controller.signal,
    });
    clearTimeout(timeoutId);
    if (resp.ok) {
      const data = await resp.json();
      if (data && !data.erro) {
        logradouroApi = data.logradouro || "";
        complementoApi = data.complemento || "";
        bairroApi = data.bairro || "";
        cidadeApi = data.localidade || "";
        ufApi = data.uf || "";
        ibgeApi = data.ibge || "";
        sucessoOnline = true;
      }
    }
  } catch {
    // ViaCEP falhou ou timeout, tenta BrasilAPI
  }

  if (!sucessoOnline) {
    try {
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 3000);
      const resp = await fetch(`https://brasilapi.com.br/api/cep/v1/${limpo}`, {
        signal: controller.signal,
      });
      clearTimeout(timeoutId);
      if (resp.ok) {
        const data = await resp.json();
        if (data && !data.errors) {
          logradouroApi = data.street || "";
          bairroApi = data.neighborhood || "";
          cidadeApi = data.city || "";
          ufApi = data.state || "";
          ibgeApi = data.ibge?.city || "";
          fonteUsada = "brasilapi";
          sucessoOnline = true;
        }
      }
    } catch {
      // Ambas falharam
    }
  }

  // 3.1. Tenta AwesomeAPI como terceiro provedor nacional
  if (!sucessoOnline) {
    try {
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 2500);
      const resp = await fetch(`https://cep.awesomeapi.com.br/json/${limpo}`, {
        signal: controller.signal,
      });
      clearTimeout(timeoutId);
      if (resp.ok) {
        const data = await resp.json();
        if (data?.cep) {
          logradouroApi = data.address || "";
          bairroApi = data.district || "";
          cidadeApi = data.city || "";
          ufApi = data.state || "";
          ibgeApi = data.city_ibge || "";
          fonteUsada = "awesomeapi";
          sucessoOnline = true;
        }
      }
    } catch {
      // Falha de rede
    }
  }

  // 4. Se falhou online, tenta catálogo offline de cidades do MT
  if (!sucessoOnline) {
    const munMt = MUNICIPIOS_MATO_GROSSO.find((m) => {
      const ini = parseInt(limparCep(m.faixaInicio), 10);
      const fim = parseInt(limparCep(m.faixaFim), 10);
      return cepNum >= ini && cepNum <= fim;
    });

    if (munMt) {
      cidadeApi = munMt.nome;
      ufApi = "MT";
      ibgeApi = munMt.codigoIbge;
      bairroApi = "Centro";
      fonteUsada = "mt_catalogo";
      sucessoOnline = true;
    }
  }

  // 5. Fallback por Faixas de CEP de Todos os Estados do Brasil
  if (!sucessoOnline) {
    const estadoBrasil = FAIXAS_ESTADOS_BRASIL.find((e) => cepNum >= e.cepIni && cepNum <= e.cepFim);
    if (estadoBrasil) {
      cidadeApi = estadoBrasil.capital;
      ufApi = estadoBrasil.uf;
      bairroApi = "Região Central";
      fonteUsada = "brasil_catalogo";
      sucessoOnline = true;
    }
  }

  if (!sucessoOnline) {
    // CEP inválido ou não encontrado
    return null;
  }

  // Verifica se porventura a API retornou Tangará da Serra
  const isTangaraNome = cidadeApi.toLowerCase().includes("tangará") || cidadeApi.toLowerCase().includes("tangara");

  if (isTangaraNome) {
    const bairroTgaId = BAIRROS_TANGARA.find((b) => b.nome.toLowerCase() === bairroApi.toLowerCase())?.id ?? "centro";
    const bairroObj = BAIRROS_TANGARA.find((b) => b.id === bairroTgaId) ?? BAIRROS_TANGARA[0];

    const resultado: InformacoesCepBrasil = {
      cep: cepFormatado,
      logradouro: logradouroApi,
      complemento: complementoApi,
      bairro: bairroApi || "Centro",
      cidade: "Tangará da Serra",
      uf: "MT",
      ibge: ibgeApi || "5107958",
      atendidoPresencial: true,
      distanciaKmAprox: 0,
      taxaDeslocamento: bairroObj?.taxaDeslocamento ?? 0,
      tempoMedioMin: bairroObj?.tempoMedioMin ?? 15,
      bairroTgaId: bairroObj?.id ?? "centro",
      mensagemStatus: "Atendimento presencial homologado em Tangará da Serra (MT)",
      tipoAtendimento: "presencial_tga",
      fonte: fonteUsada,
    };
    CACHE_CEPS.set(limpo, resultado);
    return resultado;
  }

  // Endereço válido em qualquer lugar do Brasil fora de Tangará da Serra
  const munMt = MUNICIPIOS_MATO_GROSSO.find((m) => m.nome.toLowerCase() === cidadeApi.toLowerCase());
  const distanciaEstimada = munMt ? munMt.distanciaKmTga : 500;

  const resultadoForaTga: InformacoesCepBrasil = {
    cep: cepFormatado,
    logradouro: logradouroApi,
    complemento: complementoApi,
    bairro: bairroApi || "Bairro Central",
    cidade: cidadeApi,
    uf: ufApi,
    ibge: ibgeApi,
    atendidoPresencial: false,
    distanciaKmAprox: distanciaEstimada,
    taxaDeslocamento: 0,
    tempoMedioMin: 0,
    mensagemStatus: `Endereço localizado em ${cidadeApi} (${ufApi}). A base operacional presencial do Resolve Casa Nova é exclusiva para Tangará da Serra (MT). Oferecemos Consultoria Técnica Remota ou você pode informar o endereço do imóvel em Tangará da Serra.`,
    tipoAtendimento: "remoto_consultoria",
    fonte: fonteUsada,
  };

  CACHE_CEPS.set(limpo, resultadoForaTga);
  return resultadoForaTga;
}

export interface ResultadoCep {
  cep: string;
  logradouro: string;
  bairro: string;
  localidade: string;
  uf: string;
  ibge?: string;
  provedor: string;
}

export async function consultarCepBrasil(cep: string): Promise<ResultadoCep> {
  const info = await consultarEnderecoCep(cep);
  if (info) {
    return {
      cep: info.cep,
      logradouro: info.logradouro,
      bairro: info.bairro,
      localidade: info.cidade,
      uf: info.uf,
      ibge: info.ibge,
      provedor: info.fonte,
    };
  }
  return {
    cep,
    logradouro: "",
    bairro: "Centro",
    localidade: "Tangará da Serra",
    uf: "MT",
    provedor: "offline_tga",
  };
}
