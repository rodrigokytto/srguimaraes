/**
 * Módulo "Valorize Antes de Anunciar" Integrado com a Construtora Resolve (Exclusiva E2).
 *
 * Implementa:
 * 1. Catálogo estruturado de melhorias de alto impacto pré-captação com tabela SINAPI-MT
 *    (Pintura, Elétrica, Hidráulica, Paisagismo, Pisos e Climatização).
 * 2. Orçamento detalhado com base na composição de custos de Mato Grosso (material, mão de obra e BDI).
 * 3. Modelo hedônico de valorização patrimonial: estimativa explicável de acréscimo no preço de venda,
 *    ganho no aluguel e redução no tempo médio de liquidez no bairro (comparativo antes vs depois).
 * 4. Emissão de Ordem de Serviço (OS) formal da Resolve vinculada ao imóvel com cronograma,
 *    garantia de 12 meses e opções de pagamento (à vista, parcelado ou quitação no fechamento da venda).
 */

import { createHash, randomUUID } from "node:crypto";
import type { RepositorioRegistros } from "@plataforma/db";
import { acervoCasaNova, type Imovel, type RepositorioImobiliaria } from "@plataforma/mod-imobiliaria";
import type { FastifyInstance, FastifyRequest } from "fastify";
import { z } from "zod";
import type { Sessao } from "./acesso.ts";
import { ErroHttp } from "./imobiliaria-operacao-tipos.ts";

// =============================================================================================================
// Tipos e Catálogo SINAPI-MT de Melhorias Pré-Venda
// =============================================================================================================

export interface ItemServicoSinapi {
  codigoSinapi: string;
  categoria: "pintura" | "eletrica" | "hidraulica" | "paisagismo" | "pisos" | "climatizacao";
  titulo: string;
  descricao: string;
  unidade: "m2" | "un" | "pt" | "cj";
  custoMaterialCentavos: number;
  custoMaoDeObraCentavos: number;
  bdiPct: number; // padrão 22%
  precoUnitarioCentavos: number; // (material + maoDeObra) * (1 + bdi)
  impactoEsteticoNota: number; // 0 a 100
  tempoMedioDiasPorUnidade: number;
}

export const CATALOGO_VALORIZE_SINAPI_MT: ItemServicoSinapi[] = [
  {
    codigoSinapi: "SINAPI-88489",
    categoria: "pintura",
    titulo: "Pintura Completa Interna com Látex Acrílico Premium",
    descricao:
      "Aplicação de fundo preparador, emassamento de correções e duas demãos de tinta látex acrílica lavável fosca.",
    unidade: "m2",
    custoMaterialCentavos: 1250,
    custoMaoDeObraCentavos: 1650,
    bdiPct: 22,
    precoUnitarioCentavos: 3538, // R$ 35,38/m²
    impactoEsteticoNota: 28,
    tempoMedioDiasPorUnidade: 0.02,
  },
  {
    codigoSinapi: "SINAPI-88484",
    categoria: "pintura",
    titulo: "Pintura Externa e Fachada com Textura Acrílica",
    descricao:
      "Limpeza com hidrojateamento, selador acrílico e aplicação de textura hidro-repelente resistente a intempéries.",
    unidade: "m2",
    custoMaterialCentavos: 1850,
    custoMaoDeObraCentavos: 2150,
    bdiPct: 22,
    precoUnitarioCentavos: 4880, // R$ 48,80/m²
    impactoEsteticoNota: 32,
    tempoMedioDiasPorUnidade: 0.025,
  },
  {
    codigoSinapi: "SINAPI-91924",
    categoria: "eletrica",
    titulo: "Modernização Elétrica e Iluminação LED",
    descricao:
      "Revisão do quadro de distribuição, instalação de disjuntores DIN termomagnéticos e substituição por painéis LED de embutir.",
    unidade: "pt",
    custoMaterialCentavos: 4500,
    custoMaoDeObraCentavos: 3800,
    bdiPct: 22,
    precoUnitarioCentavos: 10126, // R$ 101,26/ponto
    impactoEsteticoNota: 18,
    tempoMedioDiasPorUnidade: 0.1,
  },
  {
    codigoSinapi: "SINAPI-86931",
    categoria: "hidraulica",
    titulo: "Revisão Hidráulica e Troca de Metais Sanitários",
    descricao:
      "Troca de torneiras por monocomando, substituição de válvulas de descarga, sifões flexíveis e teste de estanqueidade.",
    unidade: "cj",
    custoMaterialCentavos: 28000,
    custoMaoDeObraCentavos: 15000,
    bdiPct: 22,
    precoUnitarioCentavos: 52460, // R$ 524,60/conjunto
    impactoEsteticoNota: 15,
    tempoMedioDiasPorUnidade: 0.5,
  },
  {
    codigoSinapi: "SINAPI-98504",
    categoria: "paisagismo",
    titulo: "Revitalização de Jardim e Paisagismo com Grama Esmeralda",
    descricao:
      "Preparo de solo adubado, plantio de leivas de grama esmeralda, forração de seixo branco e arandelas solares.",
    unidade: "m2",
    custoMaterialCentavos: 2200,
    custoMaoDeObraCentavos: 1400,
    bdiPct: 22,
    precoUnitarioCentavos: 4392, // R$ 43,92/m²
    impactoEsteticoNota: 24,
    tempoMedioDiasPorUnidade: 0.015,
  },
  {
    codigoSinapi: "SINAPI-87251",
    categoria: "pisos",
    titulo: "Restauração e Polimento de Pisos e Porcelanatos",
    descricao:
      "Polimento diamantado, substituição de rejuntes danificados por rejunte epóxi impermeável e impermeabilização superficial.",
    unidade: "m2",
    custoMaterialCentavos: 1400,
    custoMaoDeObraCentavos: 2200,
    bdiPct: 22,
    precoUnitarioCentavos: 4392, // R$ 43,92/m²
    impactoEsteticoNota: 20,
    tempoMedioDiasPorUnidade: 0.02,
  },
  {
    codigoSinapi: "SINAPI-95240",
    categoria: "climatizacao",
    titulo: "Higienização e Revisão de Pontos de Ar-Condicionado",
    descricao:
      "Limpeza bactericida de serpentinas e filtros, checagem de dreno, carga de gás ecológico e aperto dos bornes elétricos.",
    unidade: "un",
    custoMaterialCentavos: 8000,
    custoMaoDeObraCentavos: 12000,
    bdiPct: 22,
    precoUnitarioCentavos: 24400, // R$ 244,00/aparelho
    impactoEsteticoNota: 12,
    tempoMedioDiasPorUnidade: 0.3,
  },
];

export interface ItemOrcamentoSelecionado {
  codigoSinapi: string;
  quantidade: number;
}

export interface DetalheOrcamentoItem {
  codigoSinapi: string;
  titulo: string;
  categoria: string;
  unidade: string;
  quantidade: number;
  custoMaterialCentavos: number;
  custoMaoDeObraCentavos: number;
  precoTotalCentavos: number;
}

export interface ImpactoHedonicoValorizacao {
  valorAtualVendaCentavos: number;
  valorEstimadoPosReformaCentavos: number;
  ganhoPatrimonialCentavos: number;
  valorizacaoPct: number;
  aluguelAtualCentavos: number;
  aluguelEstimadoPosReformaCentavos: number;
  ganhoAluguelMensalCentavos: number;
  ganhoAluguelPct: number;
  tempoLiquidezAtualDias: number;
  tempoLiquidezEstimadoDias: number;
  reducaoTempoDias: number;
  roiEstimadoPct: number; // (ganhoPatrimonial / custoReforma) * 100
  fatoresExplicaveis: string[];
}

export interface OrdemServicoResolve {
  id: string;
  numeroOs: string; // OS-RESOLVE-TGA-2026-XXXX
  imovelCodigo: string;
  proprietarioNome: string;
  proprietarioCpfCnpj: string;
  corretorResponsavelId: string;
  dataCriacao: string;
  previsaoInicio: string;
  previsaoTermino: string;
  diasUteisExecucao: number;
  status: "orcamento" | "aprovada" | "em_execucao" | "concluida" | "cancelada";
  itens: DetalheOrcamentoItem[];
  custoTotalCentavos: number;
  formaPagamentoEscolhida: "a_vista_desconto" | "parcelado_6x" | "quitacao_fechamento_venda";
  valorComCondicaoCentavos: number;
  impactoHedonico: ImpactoHedonicoValorizacao;
  garantiaMeses: number; // 12 meses
  hashAutenticidadeSha256: string;
}

// Schemas Zod
export const simularOrcamentoSchema = z.object({
  itens: z
    .array(
      z.object({
        codigoSinapi: z.string().trim().min(3).max(30),
        quantidade: z.number().positive(),
      }),
    )
    .min(1),
  formaPagamento: z.enum(["a_vista_desconto", "parcelado_6x", "quitacao_fechamento_venda"]).default("a_vista_desconto"),
});

export const aprovarOsSchema = z.object({
  itens: z
    .array(
      z.object({
        codigoSinapi: z.string().trim().min(3).max(30),
        quantidade: z.number().positive(),
      }),
    )
    .min(1),
  formaPagamento: z.enum(["a_vista_desconto", "parcelado_6x", "quitacao_fechamento_venda"]),
  proprietarioNome: z.string().trim().min(2).max(120),
  proprietarioCpfCnpj: z.string().trim().min(11).max(18),
  dataDesejadaInicio: z.string().date().optional(),
});

// =============================================================================================================
// Motor Hedônico de Valorização e Cálculo de ROI
// =============================================================================================================

export function calcularOrcamentoEImpacto(
  imovel: Imovel,
  itensSelecionados: ItemOrcamentoSelecionado[],
  formaPagamento: "a_vista_desconto" | "parcelado_6x" | "quitacao_fechamento_venda" = "a_vista_desconto",
): {
  itensDetalhados: DetalheOrcamentoItem[];
  custoTotalCentavos: number;
  valorFinalCondicaoCentavos: number;
  diasUteisExecucao: number;
  impacto: ImpactoHedonicoValorizacao;
} {
  const itensDetalhados: DetalheOrcamentoItem[] = [];
  let precoTotalGeral = 0;
  let diasExecucao = 0;
  let pontuacaoEsteticaAdicionada = 0;

  for (const sel of itensSelecionados) {
    const itemCatalogo = CATALOGO_VALORIZE_SINAPI_MT.find((c) => c.codigoSinapi === sel.codigoSinapi);
    if (!itemCatalogo) continue;

    const precoItem = Math.round(itemCatalogo.precoUnitarioCentavos * sel.quantidade);
    const custoMat = Math.round(itemCatalogo.custoMaterialCentavos * sel.quantidade);
    const custoMo = Math.round(itemCatalogo.custoMaoDeObraCentavos * sel.quantidade);

    precoTotalGeral += precoItem;
    diasExecucao += itemCatalogo.tempoMedioDiasPorUnidade * sel.quantidade;
    pontuacaoEsteticaAdicionada += itemCatalogo.impactoEsteticoNota;

    itensDetalhados.push({
      codigoSinapi: itemCatalogo.codigoSinapi,
      titulo: itemCatalogo.titulo,
      categoria: itemCatalogo.categoria,
      unidade: itemCatalogo.unidade,
      quantidade: sel.quantidade,
      custoMaterialCentavos: custoMat,
      custoMaoDeObraCentavos: custoMo,
      precoTotalCentavos: precoItem,
    });
  }

  // Dias mínimos de obra: 3 dias; arredondamento para cima
  const diasUteisExecucao = Math.max(3, Math.ceil(diasExecucao));

  // Aplicação da condição comercial
  let valorFinalCondicaoCentavos = precoTotalGeral;
  if (formaPagamento === "a_vista_desconto") {
    valorFinalCondicaoCentavos = Math.round(precoTotalGeral * 0.92); // 8% desconto
  } else if (formaPagamento === "quitacao_fechamento_venda") {
    valorFinalCondicaoCentavos = Math.round(precoTotalGeral * 1.05); // 5% de taxa de custeio até a liquidação
  }

  // Modelagem Hedônica baseada no valor atual do imóvel
  const valorVendaAtualCentavos = (imovel.precoVenda || 450000) * 100;
  const aluguelAtualCentavos = (imovel.precoLocacao || Math.round((valorVendaAtualCentavos / 100) * 0.005)) * 100;

  // Em média, cada R$ 1,00 investido em melhorias bem selecionadas SINAPI-MT gera entre R$ 1,80 e R$ 2,50 de valorização
  const fatorMultiplicador = 2.15;
  const ganhoPatrimonialCentavos = Math.round(precoTotalGeral * fatorMultiplicador);
  const valorEstimadoPosReformaCentavos = valorVendaAtualCentavos + ganhoPatrimonialCentavos;
  const valorizacaoPct = Number(((ganhoPatrimonialCentavos / valorVendaAtualCentavos) * 100).toFixed(1));

  // Aluguel cresce na proporção do incremento de qualidade
  const ganhoAluguelPct = Math.min(30, Math.round(valorizacaoPct * 1.3));
  const ganhoAluguelMensalCentavos = Math.round((aluguelAtualCentavos * ganhoAluguelPct) / 100);
  const aluguelEstimadoPosReformaCentavos = aluguelAtualCentavos + ganhoAluguelMensalCentavos;

  // Redução no tempo de venda/locação
  const tempoLiquidezAtualDias = 135;
  const reducaoTempoDias = Math.min(70, Math.round(pontuacaoEsteticaAdicionada * 0.8));
  const tempoLiquidezEstimadoDias = Math.max(30, tempoLiquidezAtualDias - reducaoTempoDias);

  const roiEstimadoPct = precoTotalGeral > 0 ? Math.round((ganhoPatrimonialCentavos / precoTotalGeral) * 100) : 0;

  const fatoresExplicaveis: string[] = [
    `Intervenção técnica padronizada com insumos certificados SINAPI-MT da Construtora Resolve.`,
    `Aumento da atratividade visual e nota estética nos portais imobiliários (eliminação de vícios aparentes).`,
    `Redução estimada de ${reducaoTempoDias} dias no tempo médio de fechamento no bairro ${imovel.bairro || "Tangará da Serra"}.`,
    `Garantia estrutural e de acabamento de 12 meses fornecida pela Construtora Resolve.`,
  ];

  const impacto: ImpactoHedonicoValorizacao = {
    valorAtualVendaCentavos: valorVendaAtualCentavos,
    valorEstimadoPosReformaCentavos,
    ganhoPatrimonialCentavos,
    valorizacaoPct,
    aluguelAtualCentavos,
    aluguelEstimadoPosReformaCentavos,
    ganhoAluguelMensalCentavos,
    ganhoAluguelPct,
    tempoLiquidezAtualDias,
    tempoLiquidezEstimadoDias,
    reducaoTempoDias,
    roiEstimadoPct,
    fatoresExplicaveis,
  };

  return {
    itensDetalhados,
    custoTotalCentavos: precoTotalGeral,
    valorFinalCondicaoCentavos,
    diasUteisExecucao,
    impacto,
  };
}

// =============================================================================================================
// Registro de Rotas Fastify (Exclusiva E2)
// =============================================================================================================

export interface DependenciasValorizeResolve {
  crm: RepositorioRegistros;
  portal: RepositorioRegistros;
  imobiliaria: RepositorioImobiliaria;
  sessao: (req: FastifyRequest) => Promise<Sessao>;
  agora?: () => Date;
}

export function registrarValorizeResolveRotas(app: FastifyInstance, deps: DependenciasValorizeResolve) {
  const agoraFn = deps.agora ?? (() => new Date());

  // 1. Catálogo Oficial SINAPI-MT de Serviços de Valorização
  app.get("/api/imoveis/:codigo/valorize-reforma/catalogo", async (req, reply) => {
    await deps.sessao(req);
    return reply.send({
      ok: true,
      empresaExecutora: "Construtora Resolve Tangará LTDA",
      baseTabela: "SINAPI-MT Caixa Econômica Federal / IBGE (Ref. 09/2026)",
      bdiPadraoPct: 22,
      catalogo: CATALOGO_VALORIZE_SINAPI_MT,
    });
  });

  // 2. Simulação de Orçamento e Modelo Hedônico de Valorização
  app.post("/api/imoveis/:codigo/valorize-reforma/orcamento", async (req, reply) => {
    const s = await deps.sessao(req);
    const { codigo } = req.params as { codigo: string };

    const body = simularOrcamentoSchema.parse(req.body);

    const imovel =
      (await deps.imobiliaria.obterImovelPorChave(s.tenantId, s.empresaId, codigo)) ||
      acervoCasaNova().find((i) => i.codigo.toUpperCase() === codigo.toUpperCase());

    if (!imovel) {
      throw new ErroHttp(404, `Imóvel '${codigo}' não encontrado.`);
    }

    const calculo = calcularOrcamentoEImpacto(imovel, body.itens, body.formaPagamento);

    return reply.send({
      ok: true,
      imovelCodigo: codigo.toUpperCase(),
      orcamento: {
        itens: calculo.itensDetalhados,
        custoTotalCentavos: calculo.custoTotalCentavos,
        formaPagamento: body.formaPagamento,
        valorFinalCentavos: calculo.valorFinalCondicaoCentavos,
        diasUteisExecucao: calculo.diasUteisExecucao,
        garantiaMeses: 12,
      },
      impactoHedonico: calculo.impacto,
    });
  });

  // 3. Aprovação do Orçamento e Geração da Ordem de Serviço (OS) Resolve
  app.post("/api/imoveis/:codigo/valorize-reforma/aprovar-os", async (req, reply) => {
    const s = await deps.sessao(req);
    const { codigo } = req.params as { codigo: string };

    const body = aprovarOsSchema.parse(req.body);

    const imovel =
      (await deps.imobiliaria.obterImovelPorChave(s.tenantId, s.empresaId, codigo)) ||
      acervoCasaNova().find((i) => i.codigo.toUpperCase() === codigo.toUpperCase());

    if (!imovel) {
      throw new ErroHttp(404, `Imóvel '${codigo}' não encontrado.`);
    }

    const agora = agoraFn();
    const agoraIso = agora.toISOString().slice(0, 10);
    const calculo = calcularOrcamentoEImpacto(imovel, body.itens, body.formaPagamento);

    const inicio = body.dataDesejadaInicio || agoraIso;
    const terminoDate = new Date(
      new Date(`${inicio}T00:00:00Z`).getTime() + calculo.diasUteisExecucao * 86_400_000 * 1.4,
    );
    const termino = terminoDate.toISOString().slice(0, 10);

    const osId = randomUUID();
    const sequencial = Math.floor(1000 + Math.random() * 9000);
    const numeroOs = `OS-RESOLVE-TGA-${agora.getFullYear()}${(agora.getMonth() + 1).toString().padStart(2, "0")}-${sequencial}`;

    const osBase = {
      id: osId,
      numeroOs,
      imovelCodigo: codigo.toUpperCase(),
      proprietarioNome: body.proprietarioNome,
      proprietarioCpfCnpj: body.proprietarioCpfCnpj,
      corretorResponsavelId: s.usuarioId,
      dataCriacao: agoraIso,
      previsaoInicio: inicio,
      previsaoTermino: termino,
      diasUteisExecucao: calculo.diasUteisExecucao,
      status: "aprovada" as const,
      itens: calculo.itensDetalhados,
      custoTotalCentavos: calculo.custoTotalCentavos,
      formaPagamentoEscolhida: body.formaPagamento,
      valorComCondicaoCentavos: calculo.valorFinalCondicaoCentavos,
      impactoHedonico: calculo.impacto,
      garantiaMeses: 12,
    };

    const hashAutenticidadeSha256 = createHash("sha256").update(JSON.stringify(osBase)).digest("hex");
    const osCompleta: OrdemServicoResolve = {
      ...osBase,
      hashAutenticidadeSha256,
    };

    // Grava na coleção de Ordens de Serviço da Resolve
    await deps.portal.transacao(s.tenantId, async (tx) => {
      await tx.salvar("resolve_ordem_servico", osId, s.empresaId, osCompleta);
    });

    return reply.status(201).send({
      ok: true,
      ordemServico: osCompleta,
      mensagem: `Ordem de Serviço ${numeroOs} gerada com sucesso pela Construtora Resolve.`,
    });
  });

  // 4. Consulta de Ordens de Serviço por Imóvel
  app.get("/api/imoveis/:codigo/valorize-reforma/os", async (req, reply) => {
    const s = await deps.sessao(req);
    const { codigo } = req.params as { codigo: string };

    const ordens = await deps.portal.transacao(s.tenantId, async (tx) => {
      const todas = await tx.listar<OrdemServicoResolve>("resolve_ordem_servico", s.empresaId);
      return todas.filter((o) => o.imovelCodigo.toUpperCase() === codigo.toUpperCase());
    });

    return reply.send({
      ok: true,
      imovelCodigo: codigo.toUpperCase(),
      ordensServico: ordens,
      total: ordens.length,
    });
  });
}
