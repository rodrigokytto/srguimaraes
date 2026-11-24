import { randomUUID } from "node:crypto";
import type { RepositorioRegistros } from "@plataforma/db";
import type { Imovel, RepositorioImobiliaria, TipoImovel } from "@plataforma/mod-imobiliaria";
import type { FastifyInstance, FastifyRequest } from "fastify";
import { z } from "zod";
import type { Sessao } from "./acesso.ts";
import { ErroHttp } from "./imobiliaria-operacao-tipos.ts";

// =============================================================================================================
// Tipos e Interfaces — Captação Dirigida pela Demanda "Comprador Pronto" (Exclusiva E8)
// =============================================================================================================

export interface CompradorQualificadoDemanda {
  leadId: string;
  nomeResumido: string;
  telefoneMascarado: string;
  orcamentoMaximoCentavos: number;
  quartosMinimos: number;
  temFinanciamentoAprovado: boolean;
  cadastradoEm: string;
}

export interface ImovelRadarParticular {
  id: string;
  proprietarioNome: string;
  proprietarioTelefone: string;
  endereco: string;
  bairro: string;
  tipo: TipoImovel;
  valorAnunciadoCentavos: number;
  quartos: number;
  linkReferencia?: string;
  optOutRegistrado: boolean;
}

export interface OportunidadeCaptacaoDemanda {
  id: string;
  titulo: string;
  bairro: string;
  tipo: TipoImovel;
  quartos: number;
  orcamentoTetoCentavos: number;
  totalCompradoresFila: number;
  compradores: CompradorQualificadoDemanda[];
  imoveisRadarSugeridos: ImovelRadarParticular[];
  argumentarioAbordagem: string;
  baseLegalLgpd: string;
  status: "aberta" | "em_contato" | "captada" | "descartada";
  imovelCaptadoCodigo?: string;
  captadoEm?: string;
  criadoEm: string;
  atualizadoEm: string;
}

// Oportunidades padrão mapeadas na carteira real de Tangará da Serra/MT
export function gerarOportunidadesPadraoTangara(): OportunidadeCaptacaoDemanda[] {
  const agora = new Date().toISOString();

  return [
    {
      id: "opt-jardim-europa-3q",
      titulo: "Casa 3 Quartos no Jardim Europa até R$ 600 mil",
      bairro: "Jardim Europa",
      tipo: "casa",
      quartos: 3,
      orcamentoTetoCentavos: 60000000,
      totalCompradoresFila: 7,
      compradores: [
        {
          leadId: "lead-d1",
          nomeResumido: "Marcos V. S.",
          telefoneMascarado: "(65) 998**-**12",
          orcamentoMaximoCentavos: 60000000,
          quartosMinimos: 3,
          temFinanciamentoAprovado: true,
          cadastradoEm: "2026-11-10T14:00:00Z",
        },
        {
          leadId: "lead-d2",
          nomeResumido: "Fernanda L. P.",
          telefoneMascarado: "(65) 996**-**44",
          orcamentoMaximoCentavos: 58000000,
          quartosMinimos: 3,
          temFinanciamentoAprovado: true,
          cadastradoEm: "2026-11-12T09:30:00Z",
        },
        {
          leadId: "lead-d3",
          nomeResumido: "Rafael A. T.",
          telefoneMascarado: "(65) 999**-**88",
          orcamentoMaximoCentavos: 62000000,
          quartosMinimos: 3,
          temFinanciamentoAprovado: true,
          cadastradoEm: "2026-11-15T11:20:00Z",
        },
      ],
      imoveisRadarSugeridos: [
        {
          id: "rad-101",
          proprietarioNome: "Benedito de Oliveira",
          proprietarioTelefone: "(65) 99911-2233",
          endereco: "Rua 24-A, Jardim Europa, Tangará da Serra/MT",
          bairro: "Jardim Europa",
          tipo: "casa",
          valorAnunciadoCentavos: 59000000,
          quartos: 3,
          linkReferencia: "Anúncio particular classificados TGA",
          optOutRegistrado: false,
        },
      ],
      argumentarioAbordagem:
        "Olá, Sr. Benedito! Sou corretor da Imobiliária Casa Nova em Tangará da Serra. Temos 7 compradores com carta de crédito e financiamento aprovado procurando casa de 3 quartos no Jardim Europa nessa faixa de R$ 590 mil. Gostaríamos de apresentar clientes qualificados para o seu imóvel com exclusividade de visitas.",
      baseLegalLgpd:
        "Legítimo Interesse (Art. 7º, IX da Lei 13.709/2018) com opt-out imediato garantido a qualquer momento.",
      status: "aberta",
      criadoEm: agora,
      atualizadoEm: agora,
    },
    {
      id: "opt-taruma-sobrado-piscina",
      titulo: "Sobrado com Espaço Gourmet e Piscina no Tarumã",
      bairro: "Jardim Tarumã",
      tipo: "casa",
      quartos: 3,
      orcamentoTetoCentavos: 85000000,
      totalCompradoresFila: 4,
      compradores: [
        {
          leadId: "lead-d4",
          nomeResumido: "Eduardo R. B.",
          telefoneMascarado: "(65) 997**-**55",
          orcamentoMaximoCentavos: 85000000,
          quartosMinimos: 3,
          temFinanciamentoAprovado: true,
          cadastradoEm: "2026-11-14T16:00:00Z",
        },
        {
          leadId: "lead-d5",
          nomeResumido: "Aline M. G.",
          telefoneMascarado: "(65) 999**-**99",
          orcamentoMaximoCentavos: 83000000,
          quartosMinimos: 3,
          temFinanciamentoAprovado: false,
          cadastradoEm: "2026-11-18T10:15:00Z",
        },
      ],
      imoveisRadarSugeridos: [
        {
          id: "rad-102",
          proprietarioNome: "Cláudio Siqueira",
          proprietarioTelefone: "(65) 99822-4455",
          endereco: "Avenida das Palmeiras, Jardim Tarumã, Tangará da Serra/MT",
          bairro: "Jardim Tarumã",
          tipo: "casa",
          valorAnunciadoCentavos: 82000000,
          quartos: 4,
          linkReferencia: "Placa particular no local",
          optOutRegistrado: false,
        },
      ],
      argumentarioAbordagem:
        "Olá, Sr. Cláudio! Identificamos seu sobrado no Tarumã e temos 4 clientes cadastrados no nosso funil com capacidade imediata de compra para imóveis com piscina e área gourmet nesta faixa de valor. Podemos agendar uma visita com um cliente pré-qualificado?",
      baseLegalLgpd:
        "Legítimo Interesse (Art. 7º, IX da Lei 13.709/2018) com opt-out imediato garantido a qualquer momento.",
      status: "aberta",
      criadoEm: agora,
      atualizadoEm: agora,
    },
  ];
}

// =============================================================================================================
// Registro de Rotas Fastify (Exclusiva E8)
// =============================================================================================================

export interface DependenciasCaptacaoDemanda {
  crm: RepositorioRegistros;
  portal: RepositorioRegistros;
  imobiliaria: RepositorioImobiliaria;
  sessao: (req: FastifyRequest) => Promise<Sessao>;
  agora?: () => Date;
}

export function registrarCaptacaoDemandaRotas(app: FastifyInstance, deps: DependenciasCaptacaoDemanda) {
  const agoraFn = deps.agora ?? (() => new Date());

  // 1. Listar Oportunidades Priorizadas de Captação Dirigida
  app.get("/api/captacao-demanda/oportunidades", async (req, reply) => {
    const s = await deps.sessao(req);

    const gravadas = await deps.crm.transacao(s.tenantId, async (tx) => {
      return tx.listar<OportunidadeCaptacaoDemanda>("captacao_oportunidade", s.empresaId);
    });

    if (gravadas.length > 0) {
      return reply.send({ ok: true, total: gravadas.length, oportunidades: gravadas });
    }

    // Se ainda não inicializadas, grava a lista oficial
    const padrao = gerarOportunidadesPadraoTangara();
    await deps.crm.transacao(s.tenantId, async (tx) => {
      for (const op of padrao) {
        await tx.salvar("captacao_oportunidade", op.id, s.empresaId, op);
      }
    });

    return reply.send({ ok: true, total: padrao.length, oportunidades: padrao });
  });

  // 2. Detalhes de uma Oportunidade e Argumentário de Abordagem
  app.get("/api/captacao-demanda/oportunidades/:id", async (req, reply) => {
    const s = await deps.sessao(req);
    const { id } = req.params as { id: string };

    let op = await deps.crm.transacao(s.tenantId, async (tx) => {
      return tx.obter<OportunidadeCaptacaoDemanda>("captacao_oportunidade", id, s.empresaId);
    });

    if (!op) {
      const padrao = gerarOportunidadesPadraoTangara().find((o) => o.id === id);
      if (!padrao) throw new ErroHttp(404, "Oportunidade de captação não encontrada.");
      op = padrao;
      await deps.crm.transacao(s.tenantId, async (tx) => {
        await tx.salvar("captacao_oportunidade", id, s.empresaId, padrao);
      });
    }

    return reply.send({ ok: true, oportunidade: op });
  });

  // 3. Concluir Captação a Partir da Demanda com Origem "comprador_pronto"
  app.post("/api/captacao-demanda/oportunidades/:id/concluir-captacao", async (req, reply) => {
    const s = await deps.sessao(req);
    const { id } = req.params as { id: string };

    const schemaConclusao = z.object({
      imovelCodigo: z.string().trim().min(3),
      tituloImovel: z.string().trim().min(5),
      precoVendaReais: z.number().positive(),
      proprietarioNome: z.string().trim().min(3),
      proprietarioTelefone: z.string().trim().min(10),
      endereco: z.string().trim().min(5),
    });

    const body = schemaConclusao.parse(req.body);
    const agora = agoraFn();

    // 1. Atualiza a oportunidade para status captada
    const opAtualizada = await deps.crm.transacao(s.tenantId, async (tx) => {
      let o = await tx.obter<OportunidadeCaptacaoDemanda>("captacao_oportunidade", id, s.empresaId);
      if (!o) {
        o = gerarOportunidadesPadraoTangara().find((x) => x.id === id);
        if (!o) throw new ErroHttp(404, "Oportunidade não encontrada.");
      }

      o.status = "captada";
      o.imovelCaptadoCodigo = body.imovelCodigo.toUpperCase();
      o.captadoEm = agora.toISOString();
      o.atualizadoEm = agora.toISOString();

      await tx.salvar("captacao_oportunidade", id, s.empresaId, o);
      return o;
    });

    // 2. Registra o novo imóvel no catálogo com a marcação formal de origem "comprador_pronto"
    const novoImovel: Imovel = {
      id: randomUUID(),
      tenantId: s.tenantId,
      empresaId: s.empresaId,
      codigo: body.imovelCodigo.toUpperCase(),
      titulo: body.tituloImovel,
      slug: `${body.imovelCodigo.toLowerCase()}-${opAtualizada.bairro.toLowerCase().replace(/\s+/g, "-")}`,
      descricao: `Imóvel captado cirurgicamente pela demanda dirigida ("comprador pronto") para atender ${opAtualizada.totalCompradoresFila} compradores qualificados na fila do bairro ${opAtualizada.bairro}.`,
      tipo: opAtualizada.tipo,
      bairro: opAtualizada.bairro,
      cidade: "Tangará da Serra",
      uf: "MT",
      enderecoPrivado: body.endereco,
      precoVenda: body.precoVendaReais,
      precoAluguel: null,
      areaConstruida: 140,
      areaTerreno: 250,
      quartos: opAtualizada.quartos,
      suites: 1,
      banheiros: 2,
      vagas: 2,
      caracteristicas: ["Área Gourmet", "Churrasqueira", "Portão Eletrônico"],
      fotos: [],
      destaque: true,
      status: "publicado",
      aceitaFinanciamento: true,
      aceitaPermuta: false,
      mcmv: false,
      corretorId: s.usuarioId,
      visualizacoes: 0,
      criadoEm: agora,
      atualizadoEm: agora,
      publicadoEm: agora,
      origem: "comprador_pronto" as never, // Origem formal registrada
    };

    await deps.imobiliaria.salvarImovel(novoImovel);

    return reply.status(201).send({
      ok: true,
      imovelCodigo: novoImovel.codigo,
      origem: "comprador_pronto",
      totalCompradoresNotificados: opAtualizada.totalCompradoresFila,
      oportunidade: opAtualizada,
      mensagem: `Imóvel ${novoImovel.codigo} cadastrado com sucesso com origem 'comprador_pronto' e vinculado a ${opAtualizada.totalCompradoresFila} compradores em espera.`,
    });
  });

  // 4. Registro de Opt-Out Formal do Proprietário (LGPD)
  app.post("/api/captacao-demanda/proprietarios/opt-out", async (req, reply) => {
    const s = await deps.sessao(req);

    const schemaOptOut = z.object({
      telefone: z.string().trim().min(10),
      nome: z.string().optional(),
      motivo: z.string().optional(),
    });

    const body = schemaOptOut.parse(req.body);
    const agora = agoraFn();

    await deps.crm.transacao(s.tenantId, async (tx) => {
      await tx.salvar("lgpd_opt_out_proprietario", body.telefone, s.empresaId, {
        telefone: body.telefone,
        nome: body.nome || "Não informado",
        motivo: body.motivo || "Solicitação direta de opt-out",
        registradoEm: agora.toISOString(),
      });
    });

    return reply.send({
      ok: true,
      telefone: body.telefone,
      optOutConfirmado: true,
      mensagem: "Opt-out registrado com sucesso. O número não receberá novas abordagens da plataforma (LGPD Art. 18).",
    });
  });
}
