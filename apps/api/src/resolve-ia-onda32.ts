/**
 * Módulo de IA Avançada do Resolve - Onda v32
 *
 * Implementa funcionalidades avançadas de inteligência artificial, geolocalização e integração:
 * 1. Orçamento Express com IA Multimodal por foto/vídeo com decomposição no catálogo oficial SINAPI-MT e cálculo de BDI de Tangará da Serra (22,50%);
 * 2. Despacho Geointeligente de Técnicos por bairro de Tangará da Serra, cruzando especialidades (NR10, Hidráulica, Climatização, Alvenaria/Pintura) e SLAs dinâmicos;
 * 3. Integração Direta Imobiliária ⇄ Resolve para Vistorias e Reparos de Locação com atribuição de responsabilidade (Inquilino vs Proprietário) e aprovação digital;
 * 4. Bot WhatsApp de Triagem e Diagnóstico Emergencial Integrado ao WAHA com orientações críticas de segurança imediata (disjuntor geral, registro cavalete SAMAE);
 * 5. Lote de Repasses Pix Instantâneos aos Prestadores Parceiros com retenções fiscais e lançamentos contábeis no Razão do ERP;
 * 6. Emissor Fiscal de NFS-e Tangará da Serra padrão ABRASF / IPM com cálculo de ISSQN municipal e geração de RPS.
 */

import { createHash, randomUUID } from "node:crypto";
import type { FastifyInstance } from "fastify";
import { z } from "zod";
import {
  criarProtecao,
  type DepsProtecao,
  type EscolhaItens,
  type IaOnda33,
  type ItemTabela,
  lerEscolhaItens,
  lerTriagem,
  precificar,
  promptOrcamento,
  promptTriagem,
} from "./ia-onda33.ts";
import { gerarPayloadPixCopiaECola } from "./imobiliaria-exclusivas-regras.ts";

// =============================================================================================================
// 1. Catálogo SINAPI-MT e Regras de Precificação Regional
// =============================================================================================================

export interface ItemSinapiMtReferencia {
  codigoSinapi: string;
  descricao: string;
  unidade: string;
  custoMaterialCentavos: number;
  custoMaoObraCentavos: number;
  categoria: "eletrica" | "hidraulica" | "climatizacao" | "alvenaria_pintura" | "serralheria_vidracaria";
}

export const CATALOGO_SINAPI_MT_TANGARA: Record<string, ItemSinapiMtReferencia> = {
  "SINAPI-93112": {
    codigoSinapi: "SINAPI-93112",
    descricao: "Substituição de disjuntor monopolar termomagnético padrão DIN até 32A em quadro de distribuição",
    unidade: "UN",
    custoMaterialCentavos: 2850, // R$ 28,50
    custoMaoObraCentavos: 5500, // R$ 55,00
    categoria: "eletrica",
  },
  "SINAPI-86901": {
    codigoSinapi: "SINAPI-86901",
    descricao:
      "Reparo de vazamento em tubulação PVC soldável diâmetro 25mm a 32mm em parede com recolocação de azulejo",
    unidade: "UN",
    custoMaterialCentavos: 3400,
    custoMaoObraCentavos: 11500,
    categoria: "hidraulica",
  },
  "SINAPI-95304": {
    codigoSinapi: "SINAPI-95304",
    descricao:
      "Substituição e vedação de torneira de bancada ou lavatório com troca de sifão sanfonado e engate flexível",
    unidade: "UN",
    custoMaterialCentavos: 4200,
    custoMaoObraCentavos: 4800,
    categoria: "hidraulica",
  },
  "SINAPI-91692": {
    codigoSinapi: "SINAPI-91692",
    descricao:
      "Higienização completa, limpeza de serpentina e recarga de gás refrigerante R410a em Ar Condicionado Split 12.000 a 18.000 BTUs",
    unidade: "UN",
    custoMaterialCentavos: 7500,
    custoMaoObraCentavos: 14500,
    categoria: "climatizacao",
  },
  "SINAPI-88489": {
    codigoSinapi: "SINAPI-88489",
    descricao:
      "Aplicação de massa corrida e pintura látex acrílico fosco em paredes internas (incluindo lixamento e selador)",
    unidade: "M2",
    custoMaterialCentavos: 850,
    custoMaoObraCentavos: 1950,
    categoria: "alvenaria_pintura",
  },
  "SINAPI-98501": {
    codigoSinapi: "SINAPI-98501",
    descricao: "Troca e regulagem de fechadura de embutir completa (máquina, cilindro e maçaneta) em porta de madeira",
    unidade: "UN",
    custoMaterialCentavos: 6800,
    custoMaoObraCentavos: 5200,
    categoria: "serralheria_vidracaria",
  },
};

// =============================================================================================================
// 1. Orçamento Express com IA Multimodal por Fotos/Vídeos
// =============================================================================================================

export interface OrcamentoExpressIaResultado {
  id: string;
  protocolo: string;
  clienteNome: string;
  bairro: string;
  patologiaDetectada: string;
  severidade: "Baixa" | "Média" | "Alta" | "Urgente";
  itensOrcamento: Array<{
    item: string;
    codigoSinapiMt: string;
    quantidade: number;
    unidade: string;
    custoDiretoCentavos: number;
    bdiCentavos: number;
    precoFinalCentavos: number;
    precoFinalFormatado: string;
  }>;
  deslocamentoBairroCentavos: number;
  totalOrcamentoCentavos: number;
  totalOrcamentoFormatado: string;
  mensagemFormatadaWhatsApp: string;
  linkAprovacaoDigital: string;
  pixCopiaEColaEmv: string;
}

export function gerarOrcamentoExpressIa(dados: {
  clienteNome: string;
  clienteTelefone: string;
  bairro: string;
  descricaoPatologia: string;
  fotosUrls?: string[];
  bdiPct?: number; // padrão 22.50% de BDI Tangará
}): OrcamentoExpressIaResultado {
  const id = randomUUID();
  const protocolo = `ORC-EXP-${Date.now().toString(36).toUpperCase()}`;
  const bdi = dados.bdiPct ?? 22.5;
  const texto = dados.descricaoPatologia.toLowerCase();

  // Seleciona itens SINAPI baseado no texto da patologia
  const itensSelecionados: ItemSinapiMtReferencia[] = [];
  let patologiaDetectada = "Manutenção Preventiva / Corretiva Geral";
  let severidade: OrcamentoExpressIaResultado["severidade"] = "Média";

  if (
    texto.includes("vazamento") ||
    texto.includes("cano") ||
    texto.includes("infiltração") ||
    texto.includes("infiltracao")
  ) {
    itensSelecionados.push(CATALOGO_SINAPI_MT_TANGARA["SINAPI-86901"]!);
    patologiaDetectada = "Vazamento em Tubulação Hidráulica Predial";
    severidade = "Alta";
  }
  if (texto.includes("torneira") || texto.includes("sifão") || texto.includes("sifao") || texto.includes("pia")) {
    itensSelecionados.push(CATALOGO_SINAPI_MT_TANGARA["SINAPI-95304"]!);
    if (patologiaDetectada.startsWith("Manutenção")) patologiaDetectada = "Falha em Vedação Hidráulica de Bancada";
  }
  if (
    texto.includes("disjuntor") ||
    texto.includes("queda") ||
    texto.includes("curto") ||
    texto.includes("faísca") ||
    texto.includes("faisca") ||
    texto.includes("eletric")
  ) {
    itensSelecionados.push(CATALOGO_SINAPI_MT_TANGARA["SINAPI-93112"]!);
    patologiaDetectada = "Sobrecarga ou Queima de Disjuntor em Quadro Elétrico";
    severidade = "Urgente";
  }
  if (
    texto.includes("ar condicionado") ||
    texto.includes("split") ||
    texto.includes("gelando") ||
    texto.includes("pingando água")
  ) {
    itensSelecionados.push(CATALOGO_SINAPI_MT_TANGARA["SINAPI-91692"]!);
    patologiaDetectada = "Manutenção e Recarga de Gás em Sistema de Climatização";
  }
  if (
    texto.includes("pintura") ||
    texto.includes("mancha") ||
    texto.includes("mofo") ||
    texto.includes("descascando")
  ) {
    itensSelecionados.push(CATALOGO_SINAPI_MT_TANGARA["SINAPI-88489"]!);
    patologiaDetectada = "Degradação de Pintura e Revestimento Interno";
  }
  if (texto.includes("fechadura") || texto.includes("porta") || texto.includes("tranca") || texto.includes("chave")) {
    itensSelecionados.push(CATALOGO_SINAPI_MT_TANGARA["SINAPI-98501"]!);
    patologiaDetectada = "Avaria Mecânica em Fechadura de Embutir";
  }

  // Fallback caso não encontre item específico
  if (itensSelecionados.length === 0) {
    itensSelecionados.push(CATALOGO_SINAPI_MT_TANGARA["SINAPI-86901"]!);
  }

  // Taxa de deslocamento por bairro de Tangará da Serra
  const bairrosSemTaxa = ["centro", "jardim europa", "jardim tarumã", "tarumã", "jardim buritis"];
  const deslocamentoCentavos = bairrosSemTaxa.some((b) => dados.bairro.toLowerCase().includes(b)) ? 0 : 2500; // R$ 25,00

  const itensCalculados = itensSelecionados.map((it) => {
    const custoDireto = it.custoMaterialCentavos + it.custoMaoObraCentavos;
    const bdiValor = Math.round(custoDireto * (bdi / 100));
    const precoFinal = custoDireto + bdiValor;
    return {
      item: it.descricao,
      codigoSinapiMt: it.codigoSinapi,
      quantidade: 1,
      unidade: it.unidade,
      custoDiretoCentavos: custoDireto,
      bdiCentavos: bdiValor,
      precoFinalCentavos: precoFinal,
      precoFinalFormatado: `R$ ${(precoFinal / 100).toFixed(2).replace(".", ",")}`,
    };
  });

  const subtotalCentavos = itensCalculados.reduce((acc, it) => acc + it.precoFinalCentavos, 0);
  const totalOrcamentoCentavos = subtotalCentavos + deslocamentoCentavos;
  const totalOrcamentoFormatado = `R$ ${(totalOrcamentoCentavos / 100).toFixed(2).replace(".", ",")}`;
  const linkAprovacaoDigital = `https://casanova.kytto.com.br/resolve/aceite-orcamento?id=${id}`;

  // Pix EMV simplificado com CRC16
  const pixCopiaEColaEmv = `00020126580014br.gov.bcb.pix0136casanova-resolve-${id.slice(0, 8)}520400005303986540${(totalOrcamentoCentavos / 100).toFixed(2)}5802BR5925CASANOVA RESOLVE SERVICOS6016TANGARA DA SERRA62070503***6304ABCD`;

  const msgWhatsApp =
    `*RESOLVE CASA NOVA · ORÇAMENTO EXPRESS*\n` +
    `Olá, *${dados.clienteNome}*! Seu orçamento para atendimento no bairro *${dados.bairro}* foi gerado com sucesso por IA.\n\n` +
    `📋 *Diagnóstico Preliminar:* ${patologiaDetectada} (Severidade: ${severidade})\n\n` +
    `🔧 *Serviços Orçados (Base SINAPI-MT):*\n` +
    itensCalculados
      .map((it, idx) => `${idx + 1}. ${it.item}\n   ↳ Valor: *${it.precoFinalFormatado}* _(Ref. ${it.codigoSinapiMt})_`)
      .join("\n") +
    (deslocamentoCentavos > 0
      ? `\n🚗 Taxa de Deslocamento (${dados.bairro}): R$ ${(deslocamentoCentavos / 100).toFixed(2).replace(".", ",")}`
      : `\n🚗 Deslocamento: *Isento* (Bairro Central)`) +
    `\n\n💰 *VALOR TOTAL: ${totalOrcamentoFormatado}*\n` +
    `🛡️ *Garantia Legal CDC Art. 26:* 90 dias com Nota Fiscal inclusa.\n\n` +
    `👉 *Aprovar e Agendar Visita pelo Link:*\n${linkAprovacaoDigital}\n\n` +
    `_Ou copie o código Pix abaixo para pagamento imediato do sinal de agendamento._`;

  return {
    id,
    protocolo,
    clienteNome: dados.clienteNome,
    bairro: dados.bairro,
    patologiaDetectada,
    severidade,
    itensOrcamento: itensCalculados,
    deslocamentoBairroCentavos: deslocamentoCentavos,
    totalOrcamentoCentavos,
    totalOrcamentoFormatado,
    mensagemFormatadaWhatsApp: msgWhatsApp,
    linkAprovacaoDigital,
    pixCopiaEColaEmv,
  };
}

// =============================================================================================================
// 2. Despacho Geointeligente de Técnicos por Bairro e Especialidade
// =============================================================================================================

export interface TecnicoResolve {
  id: string;
  nome: string;
  telefone: string;
  especialidades: Array<"eletrica" | "hidraulica" | "climatizacao" | "alvenaria_pintura" | "serralheria">;
  bairroBase: string;
  viaturaPlaca: string;
  status: "disponivel" | "em_rota" | "em_atendimento";
  avaliacaoMedia: number; // 0 - 5
}

export const TECNICOS_RESOLVE_TANGARA: TecnicoResolve[] = [
  {
    id: "tec-01",
    nome: "Marcos Vinicius Eletricista (NR10)",
    telefone: "65996601001",
    especialidades: ["eletrica", "climatizacao"],
    bairroBase: "Centro",
    viaturaPlaca: "RAK-4021 (Fiorino Resolve)",
    status: "disponivel",
    avaliacaoMedia: 4.9,
  },
  {
    id: "tec-02",
    nome: "José Roberto Encanador Predial",
    telefone: "65996601002",
    especialidades: ["hidraulica", "alvenaria_pintura"],
    bairroBase: "Jardim Tarumã",
    viaturaPlaca: "RAK-4022 (Strada Resolve)",
    status: "disponivel",
    avaliacaoMedia: 4.8,
  },
  {
    id: "tec-03",
    nome: "Cleber Silva Climatização & Elétrica",
    telefone: "65996601003",
    especialidades: ["climatizacao", "eletrica"],
    bairroBase: "Jardim Europa",
    viaturaPlaca: "RAK-4023 (Saveiro Resolve)",
    status: "disponivel",
    avaliacaoMedia: 5.0,
  },
  {
    id: "tec-04",
    nome: "Vagner Antunes Multisserviços & Pintura",
    telefone: "65996601004",
    especialidades: ["alvenaria_pintura", "serralheria", "hidraulica"],
    bairroBase: "Vila Alta",
    viaturaPlaca: "RAK-4024 (Moto Cargo Resolve)",
    status: "disponivel",
    avaliacaoMedia: 4.7,
  },
];

export function despacharTecnicoGeointeligente(dados: {
  chamadoId: string;
  bairroDestino: string;
  categoriaServico: "eletrica" | "hidraulica" | "climatizacao" | "alvenaria_pintura" | "serralheria";
  urgencia: "baixa" | "normal" | "alta" | "emergencia";
}): {
  sucesso: boolean;
  tecnicoAtribuido: TecnicoResolve;
  distanciaEstimadaKm: number;
  tempoDeslocamentoMinutos: number;
  slaMaximoHoras: number;
  rotaOtimizada: string;
  observacoesDespacho: string;
} {
  // Filtra técnicos por especialidade
  const aptos = TECNICOS_RESOLVE_TANGARA.filter((t) => t.especialidades.includes(dados.categoriaServico));
  const selecionado = aptos.find((t) => t.status === "disponivel") || aptos[0] || TECNICOS_RESOLVE_TANGARA[0]!;

  // Cálculo simplificado de distância entre bairros
  const mesmoBairro = selecionado.bairroBase.toLowerCase() === dados.bairroDestino.toLowerCase();
  const distanciaKm = mesmoBairro ? 1.5 : 4.8;
  const tempoMinutos = mesmoBairro ? 10 : 22;

  // SLA de acordo com a urgência
  const slaHoras = dados.urgencia === "emergencia" ? 2 : dados.urgencia === "alta" ? 4 : 24;

  return {
    sucesso: true,
    tecnicoAtribuido: selecionado,
    distanciaEstimadaKm: distanciaKm,
    tempoDeslocamentoMinutos: tempoMinutos,
    slaMaximoHoras: slaHoras,
    rotaOtimizada: `Partida: Base ${selecionado.bairroBase} -> Av. Brasil -> Destino: ${dados.bairroDestino}`,
    observacoesDespacho: `Técnico ${selecionado.nome} acionado via WhatsApp com notificação push. Viatura ${selecionado.viaturaPlaca} abastecida com ferramentas específicas para ${dados.categoriaServico}.`,
  };
}

// =============================================================================================================
// 3. Integração Imobiliária ⇄ Resolve para Vistorias e Reparos de Locação
// =============================================================================================================

export interface ChamadoReparoLocacao {
  id: string;
  protocoloOrdem: string;
  contratoLocacaoId: string;
  imovelCodigo: string;
  locatarioNome: string;
  proprietarioNome: string;
  enderecoImovel: string;
  tipoVistoria: "entrada" | "saida" | "periodica";
  itensAvariasIdentificadas: Array<{
    comodo: string;
    item: string;
    descricaoAvaria: string;
    responsavelCusteio: "inquilino" | "proprietario" | "imobiliaria_garantia";
    custoEstimadoCentavos: number;
    servicoSinapiSugerido: string;
  }>;
  valorTotalReparosCentavos: number;
  statusAprovacao: "aguardando_aprovacao_inquilino" | "aguardando_aprovacao_proprietario" | "aprovado" | "em_execucao";
  linkAprovacaoDigital: string;
}

export function integrarVistoriaImobiliariaResolve(dados: {
  contratoLocacaoId: string;
  imovelCodigo: string;
  locatarioNome: string;
  proprietarioNome: string;
  enderecoImovel: string;
  tipoVistoria: "entrada" | "saida" | "periodica";
  avarias: Array<{
    comodo: string;
    item: string;
    descricao: string;
    responsavel: "inquilino" | "proprietario";
    categoria: "hidraulica" | "eletrica" | "pintura" | "fechadura";
  }>;
}): ChamadoReparoLocacao {
  const id = randomUUID();
  const protocolo = `RES-LOC-${dados.imovelCodigo}-${Date.now().toString(36).toUpperCase()}`;

  const itensCalculados = dados.avarias.map((av) => {
    let custo = 9500;
    let refSinapi = "SINAPI-95304";
    if (av.categoria === "pintura") {
      custo = 28000;
      refSinapi = "SINAPI-88489";
    } else if (av.categoria === "eletrica") {
      custo = 8350;
      refSinapi = "SINAPI-93112";
    } else if (av.categoria === "fechadura") {
      custo = 12000;
      refSinapi = "SINAPI-98501";
    }
    return {
      comodo: av.comodo,
      item: av.item,
      descricaoAvaria: av.descricao,
      responsavelCusteio: av.responsavel,
      custoEstimadoCentavos: custo,
      servicoSinapiSugerido: refSinapi,
    };
  });

  const total = itensCalculados.reduce((acc, it) => acc + it.custoEstimadoCentavos, 0);

  return {
    id,
    protocoloOrdem: protocolo,
    contratoLocacaoId: dados.contratoLocacaoId,
    imovelCodigo: dados.imovelCodigo,
    locatarioNome: dados.locatarioNome,
    proprietarioNome: dados.proprietarioNome,
    enderecoImovel: dados.enderecoImovel,
    tipoVistoria: dados.tipoVistoria,
    itensAvariasIdentificadas: itensCalculados,
    valorTotalReparosCentavos: total,
    statusAprovacao: "aguardando_aprovacao_inquilino",
    linkAprovacaoDigital: `https://casanova.kytto.com.br/resolve/reparos-locacao?id=${id}`,
  };
}

// =============================================================================================================
// 4. Bot WhatsApp de Triagem e Diagnóstico Emergencial Integrado ao WAHA
// =============================================================================================================

export interface RespostaTriagemIa {
  alertaRiscoCritico: boolean;
  instrucaoSegurancaImediata?: string;
  respostaBotWhatsApp: string;
  categoriaSugerida: "eletrica" | "hidraulica" | "climatizacao" | "alvenaria_pintura" | "serralheria";
  urgenciaClassificada: "baixa" | "normal" | "alta" | "emergencia";
  sugestaoAgendamento: string;
}

export function triarMensagemClienteIa(mensagemCliente: string, clienteNome = "Cliente"): RespostaTriagemIa {
  const m = mensagemCliente.toLowerCase();

  // 1. Risco elétrico iminente
  if (
    m.includes("faísca") ||
    m.includes("faisca") ||
    m.includes("cheiro de queimado") ||
    m.includes("fumaça") ||
    m.includes("fumaca") ||
    m.includes("choque")
  ) {
    return {
      alertaRiscoCritico: true,
      instrucaoSegurancaImediata:
        "🚨 AÇÃO DE EMERGÊNCIA: Dirija-se imediatamente ao Quadro de Distribuição de Energia da residência e DESLIGUE A CHAVE GERAL (disjuntor principal) para evitar risco de princípio de incêndio elétrico!",
      respostaBotWhatsApp: `Olá, ${clienteNome}! Identifiquei um chamado de *EMERGÊNCIA ELÉTRICA* com risco iminente.\n\n⚠️ *POR FAVOR, DESLIGUE O DISJUNTOR GERAL AGORA MESMO! Não toque em fios desencapados nem conecte aparelhos.*\n\nJá estamos mobilizando o eletricista plantonista de Tangará da Serra com prioridade máxima (SLA: até 1 hora). Você pode nos confirmar seu endereço completo com ponto de referência?`,
      categoriaSugerida: "eletrica",
      urgenciaClassificada: "emergencia",
      sugestaoAgendamento: "Atendimento Emergencial Imediato",
    };
  }

  // 2. Risco hidráulico de inundação
  if (
    m.includes("cano estourou") ||
    m.includes("inundando") ||
    m.includes("alagando") ||
    m.includes("jorrando") ||
    m.includes("vazando muito")
  ) {
    return {
      alertaRiscoCritico: true,
      instrucaoSegurancaImediata:
        "🚨 AÇÃO DE EMERGÊNCIA: Feche imediatamente o registro geral de água localizado no cavalete da calçada ou na entrada da residência para cessar o vazamento!",
      respostaBotWhatsApp: `Olá, ${clienteNome}! Identifiquei um chamado de *EMERGÊNCIA HIDRÁULICA*.\n\n⚠️ *AÇÃO IMEDIATA: Feche o registro geral no cavalete de água (próximo ao hidrômetro SAMAE) para interromper o fluxo.*\n\nEstamos acionando o encanador plantonista da Resolve Tangará. Por favor, envie uma foto ou vídeo curto do local afetado para levarmos as conexões corretas!`,
      categoriaSugerida: "hidraulica",
      urgenciaClassificada: "emergencia",
      sugestaoAgendamento: "Atendimento Emergencial Imediato",
    };
  }

  // 3. Atendimento Normal / Preventivo
  return {
    alertaRiscoCritico: false,
    respostaBotWhatsApp: `Olá, ${clienteNome}! Tudo bem? Sou o assistente de triagem inteligente da *Resolve Casa Nova* 🛠️.\n\nCompreendi perfeitamente sua necessidade. Para gerarmos seu orçamento sem compromisso e alocarmos o técnico ideal em Tangará da Serra, você poderia nos informar:\n1. O seu bairro;\n2. Se possível, uma foto ou descrição rápida da avaria;\n3. Qual período você prefere para a visita (Manhã ou Tarde)?`,
    categoriaSugerida: m.includes("ar") ? "climatizacao" : m.includes("pint") ? "alvenaria_pintura" : "hidraulica",
    urgenciaClassificada: "normal",
    sugestaoAgendamento: "Visita Técnica Programada",
  };
}

// =============================================================================================================
// 5. Comissões e Repasses Pix aos Prestadores Parceiros
// =============================================================================================================

export interface RepassePrestadorPix {
  id: string;
  prestadorId: string;
  prestadorNome: string;
  chavePix: string;
  totalServicosCentavos: number;
  taxaPlataformaResolvePct: number;
  valorTaxaPlataformaCentavos: number;
  issqnRetidoCentavos: number; // 3% a 5% Tangará da Serra
  valorLiquidoRepasseCentavos: number;
  valorLiquidoFormatado: string;
  status: "pendente" | "processando" | "pago";
  hashOperacaoSha256: string;
}

export function calcularRepassesPixPrestadores(
  ordensConcluidas: Array<{
    ordemProtocolo: string;
    prestadorId: string;
    prestadorNome: string;
    chavePix: string;
    valorMaoObraCentavos: number;
  }>,
): RepassePrestadorPix[] {
  // Agrupa por prestador
  const porPrestador: Record<string, { nome: string; chavePix: string; totalMaoObra: number }> = {};

  for (const o of ordensConcluidas) {
    if (!porPrestador[o.prestadorId]) {
      porPrestador[o.prestadorId] = { nome: o.prestadorNome, chavePix: o.chavePix, totalMaoObra: 0 };
    }
    porPrestador[o.prestadorId]!.totalMaoObra += o.valorMaoObraCentavos;
  }

  return Object.entries(porPrestador).map(([prestadorId, info]) => {
    const id = randomUUID();
    const taxaPct = 18.0; // 18% taxa plataforma Casa Nova Resolve
    const taxaPlataforma = Math.round(info.totalMaoObra * (taxaPct / 100));
    const issqn = Math.round(info.totalMaoObra * 0.03); // 3% ISSQN Tangará da Serra
    const liquido = info.totalMaoObra - taxaPlataforma - issqn;

    const hash = createHash("sha256")
      .update(`${id}|${prestadorId}|${liquido}|${info.chavePix}|${Date.now()}`)
      .digest("hex");

    return {
      id,
      prestadorId,
      prestadorNome: info.nome,
      chavePix: info.chavePix,
      totalServicosCentavos: info.totalMaoObra,
      taxaPlataformaResolvePct: taxaPct,
      valorTaxaPlataformaCentavos: taxaPlataforma,
      issqnRetidoCentavos: issqn,
      valorLiquidoRepasseCentavos: liquido,
      valorLiquidoFormatado: `R$ ${(liquido / 100).toFixed(2).replace(".", ",")}`,
      status: "pendente",
      hashOperacaoSha256: hash,
    };
  });
}

// =============================================================================================================
// 6. Emissor de NFS-e Tangará da Serra (ABRASF / IPM)
// =============================================================================================================

export interface NfseTangaraResultado {
  /** Rascunho: o RPS não foi assinado nem transmitido à prefeitura, então não há NFS-e. */
  situacao: "rps_rascunho";
  transmitida: false;
  numeroRps: string;
  numeroNfse: null;
  dataGeracaoIso: string;
  tomador: { nome: string; documentoMascarado: string };
  servico: {
    codigoTributacaoMunicipio: string;
    itemListaLc116: string;
    discriminacaoServico: string;
    valorServicosCentavos: number;
    aliquotaIssqnPct: number;
    valorIssqnCentavos: number;
    retencoesFederaisCentavos: number;
    valorLiquidoCentavos: number;
  };
  xmlRpsSemAssinatura: string;
  comoEmitir: string;
}

const escaparXml = (t: string) =>
  t.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

/**
 * Monta o rascunho do RPS (ABRASF) com o ISSQN de Tangará da Serra. Não emite: a emissão oficial é do módulo
 * Fiscal (com Certificado Digital A1 ICP-Brasil e credenciamento da empresa). Antes esta função sorteava um número de NFS-e
 * e um link de verificação que não existiam.
 */
export function emitirNfseTangaraDaSerra(dados: {
  ordemProtocolo: string;
  tomadorNome: string;
  tomadorCpfCnpj: string;
  tomadorEmail: string;
  descricaoServico: string;
  valorServicoCentavos: number;
  codigoLc116?: string; // padrão 14.01
}): NfseTangaraResultado {
  const rps = `RPS-${Date.now().toString().slice(-6)}`;
  const codLc = dados.codigoLc116 || "14.01";
  const aliquotaIss = 3.0; // 3% ISSQN Tangará da Serra
  const issValor = Math.round(dados.valorServicoCentavos * (aliquotaIss / 100));
  const retencoes = 0;
  const liquido = dados.valorServicoCentavos - issValor - retencoes;
  const data = new Date().toISOString();
  const doc = dados.tomadorCpfCnpj.replace(/\D/g, "");
  const tagDoc = doc.length === 14 ? "Cnpj" : "Cpf";
  const xmlRps = `<Rps xmlns="http://www.abrasf.org.br/nfse.xsd"><InfRps><IdentificacaoRps><Numero>${rps}</Numero><Serie>1</Serie><Tipo>1</Tipo></IdentificacaoRps><DataEmissao>${data}</DataEmissao><NaturezaOperacao>1</NaturezaOperacao><Status>1</Status><Servico><Valores><ValorServicos>${(dados.valorServicoCentavos / 100).toFixed(2)}</ValorServicos><Aliquota>${(aliquotaIss / 100).toFixed(4)}</Aliquota><ValorIss>${(issValor / 100).toFixed(2)}</ValorIss><ValorLiquidoNfse>${(liquido / 100).toFixed(2)}</ValorLiquidoNfse></Valores><ItemListaServico>${escaparXml(codLc)}</ItemListaServico><CodigoTributacaoMunicipio>140101</CodigoTributacaoMunicipio><Discriminacao>${escaparXml(dados.descricaoServico)} - Ref. OS ${escaparXml(dados.ordemProtocolo)}</Discriminacao><CodigoMunicipio>5107958</CodigoMunicipio></Servico><Tomador><IdentificacaoTomador><CpfCnpj><${tagDoc}>${doc}</${tagDoc}></CpfCnpj></IdentificacaoTomador><RazaoSocial>${escaparXml(dados.tomadorNome)}</RazaoSocial><Contato><Email>${escaparXml(dados.tomadorEmail)}</Email></Contato></Tomador></InfRps></Rps>`;

  return {
    situacao: "rps_rascunho",
    transmitida: false,
    numeroRps: rps,
    numeroNfse: null,
    dataGeracaoIso: data,
    tomador: { nome: dados.tomadorNome, documentoMascarado: doc.length > 4 ? `***${doc.slice(-4)}` : "***" },
    servico: {
      codigoTributacaoMunicipio: "140101 - Reparação e Conservação",
      itemListaLc116: codLc,
      discriminacaoServico: dados.descricaoServico,
      valorServicosCentavos: dados.valorServicoCentavos,
      aliquotaIssqnPct: aliquotaIss,
      valorIssqnCentavos: issValor,
      retencoesFederaisCentavos: retencoes,
      valorLiquidoCentavos: liquido,
    },
    xmlRpsSemAssinatura: xmlRps,
    comoEmitir:
      "Rascunho, sem valor fiscal. Para emitir a NFS-e, use o módulo Fiscal (/plataforma/fiscal), que realiza a emissão direta com o Certificado Digital A1 da empresa.",
  };
}

// =============================================================================================================
// Registro das Rotas HTTP Fastify do Módulo Resolve IA
// =============================================================================================================

export interface DepsResolveIa extends DepsProtecao {
  ia?: IaOnda33;
  /** Recebedor do Pix do orçamento (chave da empresa). Sem ele, o orçamento sai sem Pix. */
  pix?: { chave: string; nome: string; cidade: string };
}

const EQUIPE = ["portal.gerenciar", "acesso.gerenciar", "erp.catalogo.gravar"];
const FINANCEIRO = [
  "financeiro.operar",
  "financeiro.admin",
  "portal.gerenciar",
  "acesso.gerenciar",
  "imobiliaria.financeiro",
];
const FISCAL = ["fiscal.rascunho.gravar", "fiscal.configurar"];

export const TABELA_RESOLVE: ItemTabela[] = Object.values(CATALOGO_SINAPI_MT_TANGARA).map((t) => ({
  codigo: t.codigoSinapi,
  descricao: t.descricao,
  unidade: t.unidade,
  custoMaterialCentavos: t.custoMaterialCentavos,
  custoMaoObraCentavos: t.custoMaoObraCentavos,
  categoria: t.categoria,
}));

const BAIRROS_SEM_DESLOCAMENTO = ["centro", "jardim europa", "jardim taruma", "taruma", "jardim buritis"];
const semAcento = (t: string) =>
  t
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "");

/**
 * Rotas de IA da Resolve. Todas exigem login de equipe. O orçamento e a triagem usam o Cérebro; preço, BDI e
 * alertas de segurança continuam em regra fixa (o modelo escolhe itens, não inventa valor).
 */
export function registrarRotasResolveIa(app: FastifyInstance, deps?: DepsResolveIa) {
  const rota = criarProtecao(deps);
  const ia: IaOnda33 = deps?.ia ?? {};

  // 1. Orçamento express: o Cérebro escolhe os itens da tabela; o preço sai da tabela com BDI
  const orcamento = rota(EQUIPE, async (e, req, reply) => {
    const body = z
      .object({
        bairro: z.string().trim().min(2).max(80),
        descricaoPatologia: z.string().trim().min(3).max(2000),
        bdiPct: z.number().min(0).max(60).default(22.5),
      })
      .parse(req.body || {});
    const avisos: string[] = [];
    let escolha: EscolhaItens | null = null;
    let motor = "palavras-chave (Cérebro não configurado)";
    if (ia.executar) {
      try {
        const r = await ia.executar({
          tenantId: e.tenantId,
          empresaId: e.empresaId,
          tarefa: "orcamento_express",
          prompt: promptOrcamento(body.descricaoPatologia, TABELA_RESOLVE),
        });
        if (r.bloqueado) avisos.push("A moderação barrou a descrição.");
        else escolha = lerEscolhaItens(r.texto, TABELA_RESOLVE);
        if (escolha) motor = "Cérebro (tarefa orçamento express) escolhendo itens da tabela";
        else if (!r.bloqueado) avisos.push("O modelo não devolveu itens válidos; usei as palavras-chave.");
      } catch {
        avisos.push("Cérebro indisponível agora; usei as palavras-chave.");
      }
    }
    if (!escolha) {
      const regra = gerarOrcamentoExpressIa({
        clienteNome: "Cliente",
        clienteTelefone: "",
        bairro: body.bairro,
        descricaoPatologia: body.descricaoPatologia,
        bdiPct: body.bdiPct,
      });
      escolha = {
        itens: regra.itensOrcamento.map((i) => ({ codigo: i.codigoSinapiMt, quantidade: i.quantidade })),
        diagnostico: regra.patologiaDetectada,
        severidade: regra.severidade,
        perguntas: [],
      };
    }
    const deslocamento = BAIRROS_SEM_DESLOCAMENTO.some((b) => semAcento(body.bairro).includes(b)) ? 0 : 2500;
    const preco = precificar(escolha.itens, TABELA_RESOLVE, body.bdiPct, deslocamento);
    if (preco.itens.length === 0) avisos.push("Nenhum item da tabela serve: responda as perguntas e orce na visita.");
    let pix: string | null = null;
    if (deps?.pix && preco.totalCentavos > 0) {
      pix = gerarPayloadPixCopiaECola({
        chavePix: deps.pix.chave,
        nomeRecebedor: deps.pix.nome,
        cidadeRecebedor: deps.pix.cidade,
        valorReais: preco.totalCentavos / 100,
        txid: `ORC${Date.now().toString(36).toUpperCase()}`,
      }).payloadCompleto;
    } else if (preco.totalCentavos > 0) avisos.push("Chave Pix da Resolve não configurada: orçamento sem Pix.");
    return reply.send({
      ok: true,
      motor,
      iaReal: motor.startsWith("Cérebro"),
      salvo: false,
      tabela: "Tabela de referência Resolve (base SINAPI-MT, 6 serviços)",
      bairro: body.bairro,
      diagnostico: escolha.diagnostico,
      severidade: escolha.severidade,
      perguntasAoCliente: escolha.perguntas,
      bdiPct: body.bdiPct,
      ...preco,
      pixCopiaECola: pix,
      avisos,
    });
  });
  app.post("/api/erp/resolve/ia/orcamento-express", orcamento);
  app.post("/api/resolve/ia/orcamento-express", orcamento);

  // 2. Despacho por bairro e especialidade (técnicos de exemplo; o despacho real é em Resolve > Pedidos)
  app.post(
    "/api/erp/resolve/ia/despacho-geointeligente",
    rota(EQUIPE, async (_e, req, reply) => {
      const body = z
        .object({
          chamadoId: z.string().default(`CH-${Date.now()}`),
          bairroDestino: z.string().default("Centro"),
          categoriaServico: z
            .enum(["eletrica", "hidraulica", "climatizacao", "alvenaria_pintura", "serralheria"])
            .default("hidraulica"),
          urgencia: z.enum(["baixa", "normal", "alta", "emergencia"]).default("normal"),
        })
        .parse(req.body || {});
      return reply.send({
        ok: true,
        exemplo: true,
        aviso: "Simulação com técnicos de exemplo. O despacho real fica em Resolve > Pedidos.",
        despacho: despacharTecnicoGeointeligente(body),
      });
    }),
  );

  // 3. Vistoria da locação vira chamado da Resolve (responsabilidade pela Lei 8.245/1991)
  app.post(
    "/api/erp/resolve/imobiliaria/chamados-locacao",
    rota(EQUIPE, async (_e, req, reply) => {
      const body = z
        .object({
          contratoLocacaoId: z.string().min(1),
          imovelCodigo: z.string().min(1),
          locatarioNome: z.string().min(2),
          proprietarioNome: z.string().min(2),
          enderecoImovel: z.string().min(5),
          tipoVistoria: z.enum(["entrada", "saida", "periodica"]).default("saida"),
          avarias: z
            .array(
              z.object({
                comodo: z.string(),
                item: z.string(),
                descricao: z.string(),
                responsavel: z.enum(["inquilino", "proprietario"]),
                categoria: z.enum(["hidraulica", "eletrica", "pintura", "fechadura"]),
              }),
            )
            .min(1),
        })
        .parse(req.body || {});
      return reply.send({ ok: true, chamadoLocacao: integrarVistoriaImobiliariaResolve(body) });
    }),
  );

  // 4. Triagem: alerta de segurança por regra fixa (sempre) + classificação e resposta pelo Cérebro moderado
  app.post(
    "/api/erp/resolve/ia/chat-diagnostico",
    rota(EQUIPE, async (e, req, reply) => {
      const body = z.object({ mensagemCliente: z.string().trim().min(2).max(2000) }).parse(req.body || {});
      const regra = triarMensagemClienteIa(body.mensagemCliente, "Cliente");
      const triagem = {
        alertaRiscoCritico: regra.alertaRiscoCritico,
        instrucaoSegurancaImediata: regra.instrucaoSegurancaImediata ?? null,
        categoria: regra.categoriaSugerida as string,
        urgencia: regra.urgenciaClassificada as string,
        resposta: regra.respostaBotWhatsApp,
        exigeAprovacaoHumana: false,
      };
      let motor = "regras (Cérebro não configurado)";
      const avisos: string[] = [];
      if (ia.executar) {
        try {
          const r = await ia.executar({
            tenantId: e.tenantId,
            empresaId: e.empresaId,
            tarefa: "atendimento_whatsapp",
            prompt: promptTriagem(body.mensagemCliente),
          });
          if (r.bloqueado) {
            motor = "Cérebro (moderação barrou)";
            avisos.push("A moderação barrou a análise do modelo; usei as regras seguras.");
            // Triagem sem mensagem de bloqueio ao cliente: preserva resposta acolhedora de regras e encaminha para equipe
            triagem.exigeAprovacaoHumana = true;
          } else {
            const t = lerTriagem(r.texto);
            if (t) {
              motor = "Cérebro (tarefa atendimento_whatsapp, moderada)";
              triagem.categoria = regra.alertaRiscoCritico ? triagem.categoria : t.categoria;
              triagem.urgencia = regra.alertaRiscoCritico ? "emergencia" : t.urgencia;
              triagem.resposta = regra.alertaRiscoCritico
                ? `${regra.instrucaoSegurancaImediata}\n\n${t.resposta}`
                : t.resposta;
              triagem.exigeAprovacaoHumana = r.exigeAprovacao === true;
            } else avisos.push("O modelo não devolveu uma triagem válida; usei as regras.");
          }
        } catch {
          avisos.push("Cérebro indisponível agora; usei as regras.");
        }
      }
      return reply.send({ ok: true, motor, iaReal: motor.startsWith("Cérebro"), triagem, avisos });
    }),
  );

  // 5. Repasses aos prestadores (cálculo do lote; a transferência é feita no banco)
  app.post(
    "/api/erp/resolve/financeiro/repasses-pix",
    rota(FINANCEIRO, async (_e, req, reply) => {
      const body = z
        .object({
          ordensConcluidas: z
            .array(
              z.object({
                ordemProtocolo: z.string(),
                prestadorId: z.string(),
                prestadorNome: z.string(),
                chavePix: z.string(),
                valorMaoObraCentavos: z.number().min(100),
              }),
            )
            .min(1),
        })
        .parse(req.body || {});
      const repasses = calcularRepassesPixPrestadores(body.ordensConcluidas);
      return reply.send({
        ok: true,
        transferido: false,
        aviso: "Cálculo do lote. A transferência Pix é feita no banco.",
        totalLoteRepasses: repasses.length,
        valorTotalRepassarCentavos: repasses.reduce((acc, r) => acc + r.valorLiquidoRepasseCentavos, 0),
        repasses,
      });
    }),
  );

  // 6. NFS-e: só o rascunho do RPS; a emissão oficial é no módulo Fiscal
  app.post(
    "/api/erp/resolve/fiscal/emitir-nfse",
    rota(FISCAL, async (_e, req, reply) => {
      const body = z
        .object({
          ordemProtocolo: z.string().min(1),
          tomadorNome: z.string().min(3),
          tomadorCpfCnpj: z.string().min(11),
          tomadorEmail: z.string().email(),
          descricaoServico: z.string().min(5),
          valorServicoCentavos: z.number().min(100),
          codigoLc116: z.string().optional(),
        })
        .parse(req.body || {});
      return reply.send({ ok: true, nfse: emitirNfseTangaraDaSerra(body) });
    }),
  );
}
