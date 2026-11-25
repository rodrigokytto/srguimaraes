import { createHash, randomUUID } from "node:crypto";
import { normalizarEmail, normalizarTelefoneBR } from "@plataforma/mod-pessoas";
import {
  type BarramentoEventos,
  definirModulo,
  type FerramentaAgente,
  novoEvento,
  podeVerAgendaEquipe,
  procedimentoComPermissao,
  procedimentoPublico,
  router,
} from "@plataforma/modulo-sdk";
import { protegerAgenda } from "./agenda.ts";
import { descobrirImoveis, preferenciasDescoberta } from "./descoberta.ts";
import { reprocessarEventosPedidos } from "./eventos-pedido.ts";

export { reprocessarEventosPedidos } from "./eventos-pedido.ts";

import { TRPCError } from "@trpc/server";
import { z } from "zod";
import { correspondeOferta, type OfertaComparavel } from "./correspondencias.ts";
import { gravarMetadadosCrm, type ItemHistoricoMovimentacao, validarPassagemEtapa } from "./crm-metadados.ts";
import {
  entradaSimulacao,
  entradaSimulacaoMultiBancos,
  simularFinanciamento,
  simularMultiBancos,
} from "./financiamento.ts";
import { interpretarBusca } from "./linguagem.ts";
import { type IndicadorMercado, indicadoresMercado } from "./mercado.ts";
import { gerarFeedOpennavent } from "./opennavent.ts";
import { criarRouterPlataforma } from "./plataforma.ts";
import { entradaPreAnalise, preAnalisarCompra } from "./pre-analise.ts";
import { lerTokenProprietario, tokenProprietario } from "./proprietario-token.ts";
import {
  atendeFiltros,
  buscarImoveis,
  formatarBairro,
  gerarCodigo,
  gerarProtocolo,
  gerarSlug,
  normalizarTexto,
  paraPublico,
  recomendarImoveis,
  similares,
  validarPublicacao,
} from "./regras.ts";
import type { RepositorioImobiliaria } from "./repositorio.ts";
import { bairrosDoMunicipio, coberturaTerritorial, perfilTerritorial } from "./territorio-censo.ts";
import {
  dadosImovel,
  filtrosBusca,
  finalidade,
  type Imovel,
  type Lead,
  type SiteImobiliaria,
  type SitePublico,
  STATUS_VISIVEIS,
  statusImovel,
  statusLead,
  TIPOS_IMOVEL,
  type TipoImovel,
  tipoImovel,
  tipoLead,
} from "./tipos.ts";
import { estimarValor, montarPainelProprietario, responderAssistente } from "./valor.ts";
import { gerarFeedVrsync, lerFeedVrsync } from "./vrsync.ts";

export * from "./aderencia.ts";
export * from "./agentes.ts";
export * from "./demo.ts";
export * from "./financiamento.ts";
export { referenciaBairroTga } from "./geografia-tga.ts";
export * from "./grafo.ts";
export * from "./inteligencia.ts";
export * from "./linguagem.ts";
export * from "./locacao.ts";
export * from "./mercado.ts";
export { ofertasMercado } from "./ofertas-mercado.ts";
export * from "./plataforma.ts";
export * from "./proprietario-token.ts";
export * from "./regras.ts";
export * from "./repasse.ts";
export * from "./repositorio.ts";
export * from "./repositorio-arquivo.ts";
export * from "./repositorio-pg.ts";
export * as schemaImobiliaria from "./schema.ts";
export * from "./sincronizar-acervo.ts";
export * from "./territorio-censo.ts";
export * from "./tipos.ts";
export * from "./titular.ts";
export * from "./valor.ts";
export * from "./vrsync.ts";
export * from "./widesys.ts";

export const EVENTOS_IMOBILIARIA = {
  leadRecebido: "imobiliaria.lead.recebido",
  leadQualificado: "imobiliaria.lead.qualificado",
  leadAtualizado: "imobiliaria.lead.atualizado",
  imovelPublicado: "imobiliaria.imovel.publicado",
  imovelStatus: "imobiliaria.imovel.status_alterado",
  encomendaCompativel: "imobiliaria.encomenda.compativel",
} as const;

export interface OpcoesModuloImobiliaria {
  historicoVendas?: import("./plataforma.ts").DepsPlataforma["historicoVendas"];
  repositorio: RepositorioImobiliaria;
  referenciasFinanciamento?: () => Promise<{
    modalidade: string;
    descricao: string;
    inicio: string;
    fim: string;
    consultadaEm: string;
    fonte: string;
    instituicoes: { instituicao: string; cnpjBase: string; taxaMensal: number; taxaAnual: number }[];
    aviso: string;
  }>;

  agora?: () => Date;
  gerarId?: () => string;
  /** Limite de pedidos por telefone por hora, contra robôs e cliques repetidos. */
  limitePedidosPorHora?: number;
  /** Redação com IA para o agente redator (ex.: Cérebro, rota "redacao_anuncio"). Sem isso, o texto sai da ficha. */
  redigir?: (tenantId: string, prompt: string) => Promise<string>;
  /** Atendimento público separado da redação editorial; somente resultado moderado e liberado é exibido. */
  atenderPublico?: (
    tenantId: string,
    empresaId: string,
    prompt: string,
  ) => Promise<{
    texto: string;
    exigeAprovacao: boolean;
    bloqueado?: boolean;
    moderacao?: { entrada?: { acao: string }; saida?: { acao: string } };
  }>;
  /** Ordenação de catálogo público: o domínio aceita somente permutação de códigos elegíveis, sem texto livre. */
  ordenarDescoberta?: (
    tenantId: string,
    empresaId: string,
    prompt: string,
  ) => Promise<{ texto: string; exigeAprovacao: boolean; bloqueado?: boolean }>;
  validarResponsavel?: (site: SiteImobiliaria, id: string) => Promise<boolean>;
  /** Segredo dos links privados do proprietário (o mesmo do painel serve). Sem ele, os links mudam a cada reinício. */
  segredoProprietario?: string;
  /** Vetorização e busca semântica por embeddings (bge-m3 / 1024 dimensões). */
  embeddings?: (textos: string[]) => Promise<number[][]>;
}

const entradaSite = z.object({ site: z.string().min(2).max(120) });

const entradaLead = entradaSite.extend({
  tipo: tipoLead,
  qualificacao: entradaSimulacao.optional(),
  preAnalise: entradaPreAnalise.optional(),
  imovel: z.string().max(160).optional(),
  nome: z.string().trim().min(2).max(100),
  telefone: z.string().min(8).max(30),
  email: z.string().max(120).optional(),
  mensagem: z.string().max(2000).optional(),
  visita: z
    .object({ data: z.string().regex(/^\d{4}-\d{2}-\d{2}$/), periodo: z.enum(["manha", "tarde", "noite"]) })
    .optional(),
  proposta: z
    .object({ valor: z.number().positive(), forma: z.enum(["a_vista", "financiamento", "permuta", "outro"]) })
    .optional(),
  encomenda: filtrosBusca.partial().optional(),
  anuncio: z
    .object({
      tipo: tipoImovel,
      finalidade,
      bairro: z.string().min(2).max(80),
      valorPretendido: z.number().positive().optional(),
    })
    .optional(),
  consentimentoContato: z.literal(true, { message: "É preciso autorizar o contato para enviar o pedido." }),
  consentimentoGrupo: z.boolean().default(false),
  utm: z.record(z.string(), z.string().max(120)).optional(),
  /** Campo invisível no formulário: robôs preenchem, pessoas não. */
  website: z.string().max(0).optional(),
});

/** Tipa a entrada da ferramenta pelo schema zod e devolve no formato do catálogo. */
function ferramenta<E extends z.ZodType>(f: FerramentaAgente<E>): FerramentaAgente {
  return f as unknown as FerramentaAgente;
}

/** Coleções da página inicial: atalhos por estilo de vida, com contagem e capa. */
const COLECOES: { chave: string; titulo: string; descricao: string; filtros: z.input<typeof filtrosBusca> }[] = [
  {
    chave: "primeiro",
    titulo: "Primeiro imóvel",
    descricao: "Casas e apartamentos até R$ 400 mil",
    filtros: { finalidade: "venda", tipos: ["casa", "casa_condominio", "sobrado", "apartamento"], precoMax: 400_000 },
  },
  {
    chave: "piscina",
    titulo: "Com piscina",
    descricao: "Para os dias de calor de Tangará",
    filtros: { finalidade: "venda", caracteristicas: ["Piscina"] },
  },
  {
    chave: "terrenos",
    titulo: "Terrenos para construir",
    descricao: "Lotes na cidade e em loteamentos novos",
    filtros: { finalidade: "venda", tipos: ["terreno"] },
  },
  {
    chave: "rural",
    titulo: "Chácaras e sítios",
    descricao: "Perto da cidade, com espaço de sobra",
    filtros: { finalidade: "venda", tipos: ["chacara", "sitio", "fazenda"] },
  },
  {
    chave: "alto-padrao",
    titulo: "Alto padrão",
    descricao: "Acima de R$ 1 milhão",
    filtros: { finalidade: "venda", precoMin: 1_000_000 },
  },
  {
    chave: "alugar",
    titulo: "Para alugar",
    descricao: "Casas, apartamentos e pontos comerciais",
    filtros: { finalidade: "aluguel" },
  },
  {
    chave: "comercial",
    titulo: "Comercial",
    descricao: "Salas, barracões e prédios",
    filtros: { tipos: ["sala_comercial", "barracao", "predio_comercial"] },
  },
];

function comMercado<T extends { id: string }>(itens: T[], mercado: Map<string, IndicadorMercado>) {
  return itens.map((i) => ({ ...i, mercado: mercado.get(i.id) ?? null }));
}

function sitePublico(site: SiteImobiliaria): SitePublico {
  const { tenantId: _t, empresaId: _e, tokenFeed: _k, hosts: _h, ...publico } = site;
  return publico;
}

export function criarModuloImobiliaria(opcoes: OpcoesModuloImobiliaria) {
  const repo = opcoes.repositorio;
  let validarResponsavel = opcoes.validarResponsavel ?? (async () => false);
  async function conferirResponsavel(site: SiteImobiliaria, id: string | null | undefined) {
    if (id && !(await validarResponsavel(site, id)))
      throw new TRPCError({ code: "BAD_REQUEST", message: "Escolha uma pessoa ativa da equipe de atendimento." });
  }
  const agora = opcoes.agora ?? (() => new Date());
  const gerarId = opcoes.gerarId ?? randomUUID;
  const limitePorHora = opcoes.limitePedidosPorHora ?? 5;
  const tentativas = new Map<string, number[]>();
  let eventos: BarramentoEventos | null = null;
  /** Última busca registrada por filtros, para não contar duas vezes a mesma busca (texto + lista). */
  const segredoProprietario = opcoes.segredoProprietario ?? randomUUID();

  async function publicar(tipo: string, tenantId: string, dados: Record<string, unknown>) {
    await eventos?.publicar(tipo, tenantId, dados);
  }

  async function site(chave: string): Promise<SiteImobiliaria> {
    const s = await repo.resolverSite(chave);
    if (!s) throw new TRPCError({ code: "NOT_FOUND", message: "Site não encontrado." });
    return s;
  }

  /** No painel, o site precisa ser do mesmo tenant do usuário. */
  async function siteDoTenant(chave: string, tenantId: string): Promise<SiteImobiliaria> {
    const s = await site(chave);
    if (s.tenantId !== tenantId) throw new TRPCError({ code: "FORBIDDEN", message: "Este site é de outro cliente." });
    return s;
  }

  function contarTentativa(telefone: string): void {
    const limite = agora().getTime() - 3_600_000;
    const lista = (tentativas.get(telefone) ?? []).filter((t) => t > limite);
    if (lista.length >= limitePorHora) {
      throw new TRPCError({
        code: "TOO_MANY_REQUESTS",
        message: "Recebemos vários pedidos deste telefone. Tente de novo mais tarde ou chame no WhatsApp.",
      });
    }
    lista.push(agora().getTime());
    tentativas.set(telefone, lista);
  }

  async function avisarEncomendas(imovel: Imovel): Promise<number> {
    const abertas = await repo.listarLeads(imovel.tenantId, imovel.empresaId, {
      tipo: ["encomenda"],
      status: ["novo", "em_atendimento"],
    });
    let n = 0;
    for (const lead of abertas) {
      if (lead.encomenda && atendeFiltros(imovel, lead.encomenda)) {
        n++;
        await publicar(EVENTOS_IMOBILIARIA.encomendaCompativel, imovel.tenantId, {
          leadId: lead.id,
          imovelId: imovel.id,
          codigo: imovel.codigo,
          empresaId: imovel.empresaId,
        });
      }
    }
    return n;
  }

  async function registrarLead(
    s: SiteImobiliaria,
    entrada: z.infer<typeof entradaLead>,
    origem: Lead["origem"],
    manual?: { id: string; responsavelId: string | null; proximaAcao: Lead["proximaAcao"] },
  ): Promise<Lead> {
    if (entrada.website) throw new TRPCError({ code: "BAD_REQUEST", message: "Pedido inválido." });
    const telefone = normalizarTelefoneBR(entrada.telefone);
    if (!telefone) throw new TRPCError({ code: "BAD_REQUEST", message: "Informe um telefone com DDD." });
    const email = entrada.email?.trim() ? normalizarEmail(entrada.email) : null;
    if (entrada.email?.trim() && !email) throw new TRPCError({ code: "BAD_REQUEST", message: "E-mail inválido." });
    if (entrada.tipo === "visita" && !entrada.visita)
      throw new TRPCError({ code: "BAD_REQUEST", message: "Escolha o dia e o período da visita." });
    if (entrada.tipo === "proposta" && !entrada.proposta)
      throw new TRPCError({ code: "BAD_REQUEST", message: "Informe o valor da proposta." });
    if (entrada.tipo === "anunciar" && !entrada.anuncio)
      throw new TRPCError({ code: "BAD_REQUEST", message: "Conte qual imóvel você quer anunciar." });
    if (origem === "site") contarTentativa(telefone);

    let imovel: Imovel | null = null;
    if (entrada.imovel) {
      imovel = await repo.obterImovelPorChave(s.tenantId, s.empresaId, entrada.imovel);
      if (!imovel || !STATUS_VISIVEIS.includes(imovel.status)) {
        throw new TRPCError({ code: "NOT_FOUND", message: "Imóvel não encontrado ou já negociado." });
      }
      if (entrada.tipo === "proposta" && imovel.status === "reservado") {
        throw new TRPCError({
          code: "PRECONDITION_FAILED",
          message: "Este imóvel está reservado. Fale com a imobiliária para entrar na fila.",
        });
      }
    }
    let triagem: ReturnType<typeof preAnalisarCompra> | null = null;
    if (entrada.preAnalise) {
      if (
        entrada.tipo !== "simulacao" ||
        !imovel ||
        !imovel.precoVenda ||
        !imovel.finalidades.includes("venda") ||
        imovel.status === "reservado"
      )
        throw new TRPCError({
          code: "BAD_REQUEST",
          message: "A pré-análise exige imóvel à venda, disponível para financiamento e pedido de simulação.",
        });
      try {
        triagem = preAnalisarCompra(imovel.precoVenda, entrada.preAnalise, s.financiamento);
      } catch {
        throw new TRPCError({ code: "BAD_REQUEST", message: "Confira os valores da pré-análise." });
      }
    }
    const qualificacao = entrada.qualificacao ? simularFinanciamento(entrada.qualificacao) : null;
    if (qualificacao && entrada.tipo !== "simulacao")
      throw new TRPCError({ code: "BAD_REQUEST", message: "Qualificação financeira exige pedido de simulação." });
    const faixa = entrada.qualificacao
      ? {
          finalidade: "venda" as const,
          precoMin: Math.floor(entrada.qualificacao.valorImovel / 50000) * 50000,
          precoMax: Math.ceil(entrada.qualificacao.valorImovel / 50000) * 50000,
        }
      : null;
    const momento = agora();
    const lead: Lead = {
      id: manual?.id ?? gerarId(),
      // Iniciais da marca (Casa Nova → CN), para não confundir com o prefixo dos códigos de imóvel.
      protocolo: gerarProtocolo(
        s.marca.nomeCurto
          .split(/\s+/)
          .map((p) => p.charAt(0))
          .join("")
          .toUpperCase()
          .slice(0, 3)
          .padEnd(2, "X"),
        momento,
      ),
      tenantId: s.tenantId,
      empresaId: s.empresaId,
      tipo: entrada.tipo,
      status: "novo",
      imovelId: imovel?.id ?? null,
      imovelCodigo: imovel?.codigo ?? null,
      nome: entrada.nome,
      telefone,
      email,
      mensagem: entrada.mensagem?.trim() || null,
      visita: entrada.visita ?? null,
      proposta: entrada.proposta ?? null,
      encomenda: faixa ?? entrada.encomenda ?? null,
      anuncio: entrada.anuncio ?? null,
      consentimentoContato: true,
      consentimentoGrupo: entrada.consentimentoGrupo,
      origem,
      utm: entrada.utm ?? null,
      responsavelId: manual?.responsavelId ?? null,
      proximaAcao:
        manual?.proximaAcao ??
        (triagem
          ? {
              id: gerarId(),
              descricao: `Crédito do imóvel: ${triagem.situacao === "enquadramento_preliminar" ? "enquadramento preliminar" : "ajustes necessários"}. Confirmar identidade, ativar acesso individual e solicitar documentação privada. Nenhuma aprovação bancária.`,
              prazo: new Date(momento.getTime() + 86_400_000),
              concluidaEm: null,
            }
          : null),
      observacoesInternas: null,
      criadoEm: momento,
      atualizadoEm: momento,
    };
    // Pessoas e CRM escutam este evento para unificar o cliente e abrir a oportunidade.
    const evento = novoEvento(
      EVENTOS_IMOBILIARIA.leadRecebido,
      s.tenantId,
      {
        leadId: lead.id,
        empresaId: s.empresaId,
        empresaNome: s.marca.nome,
        tipo: lead.tipo,
        imovelId: lead.imovelId,
        imovelCodigo: lead.imovelCodigo,
        nome: lead.nome,
        telefone: lead.telefone,
        email: lead.email,
        consentimentoGrupo: lead.consentimentoGrupo,
        origem,
      },
      { id: `pedido:${lead.id}`, aggregateId: lead.id, ocorridoEm: momento.toISOString() },
    );
    let salvo: { novo: boolean; lead: Lead };
    try {
      salvo = await repo.criarPedidoComEvento(lead, evento);
    } catch (e) {
      if (manual && e instanceof Error && e.message.startsWith("Chave de pedido"))
        throw new TRPCError({ code: "CONFLICT", message: "Esta chave já foi usada para outro atendimento." });
      throw e;
    }
    // Pedido persistido é confirmado mesmo se o consumidor estiver temporariamente indisponível.
    if (eventos) await reprocessarEventosPedidos(repo, eventos, s.tenantId);
    if (faixa && eventos)
      try {
        // Id estável: repetir o pedido republica sem duplicar. Falha do consumidor não derruba o pedido já
        // gravado (o visitante não reenvia e cria outro); a qualificação é só a próxima ação sugerida.
        await eventos.publicar(
          EVENTOS_IMOBILIARIA.leadQualificado,
          s.tenantId,
          {
            leadId: salvo.lead.id,
            empresaId: s.empresaId,
            faixaCompraMinCentavos: Math.round(faixa.precoMin * 100),
            faixaCompraMaxCentavos: Math.round(faixa.precoMax * 100),
          },
          { id: `qualificado:${salvo.lead.id}`, aggregateId: salvo.lead.id },
        );
      } catch {
        // Sem dados pessoais em log; o barramento com outbox retenta a entrega.
      }
    return salvo.lead;
  }

  async function salvarImovel(
    s: SiteImobiliaria,
    id: string | undefined,
    dados: z.infer<typeof dadosImovel>,
  ): Promise<Imovel> {
    const momento = agora();
    const existente = id ? await repo.obterImovel(s.tenantId, id) : null;
    if (id && (!existente || existente.empresaId !== s.empresaId)) {
      throw new TRPCError({ code: "NOT_FOUND", message: "Imóvel não encontrado." });
    }
    const base = {
      ...dados,
      // Clientes anteriores que não conhecem a ficha nova não apagam mídias ou detalhes já cadastrados.
      videos: dados.videos ?? existente?.videos ?? [],
      fichaDetalhada: dados.fichaDetalhada ?? existente?.fichaDetalhada,
      bairro: formatarBairro(dados.bairro),
      uf: dados.uf.toUpperCase(),
    };
    const codigo = existente?.codigo ?? gerarCodigo(dados.tipo, await repo.proximoSequencial(s.tenantId, s.empresaId));
    const imovel: Imovel = {
      ...base,
      id: existente?.id ?? gerarId(),
      tenantId: s.tenantId,
      empresaId: s.empresaId,
      codigo,
      slug: "",
      status: existente?.status ?? "rascunho",
      visualizacoes: existente?.visualizacoes ?? 0,
      criadoEm: existente?.criadoEm ?? momento,
      atualizadoEm: momento,
      publicadoEm: existente?.publicadoEm ?? null,
    };
    imovel.slug = gerarSlug(imovel);
    if (imovel.status === "publicado") {
      const v = validarPublicacao(imovel);
      if (!v.ok) throw new TRPCError({ code: "PRECONDITION_FAILED", message: v.erros.join(" ") });
    }
    return repo.salvarImovel(imovel);
  }

  async function alterarStatus(s: SiteImobiliaria, id: string, novo: z.infer<typeof statusImovel>) {
    const imovel = await repo.obterImovel(s.tenantId, id);
    if (!imovel || imovel.empresaId !== s.empresaId)
      throw new TRPCError({ code: "NOT_FOUND", message: "Imóvel não encontrado." });
    const validacao = validarPublicacao(imovel);
    if (novo === "publicado" && !validacao.ok) {
      throw new TRPCError({ code: "PRECONDITION_FAILED", message: validacao.erros.join(" ") });
    }
    const anterior = imovel.status;
    const momento = agora();
    const atualizado: Imovel = {
      ...imovel,
      status: novo,
      atualizadoEm: momento,
      publicadoEm: novo === "publicado" && !imovel.publicadoEm ? momento : imovel.publicadoEm,
    };
    await repo.salvarImovel(atualizado);
    await publicar(EVENTOS_IMOBILIARIA.imovelStatus, s.tenantId, {
      imovelId: id,
      codigo: imovel.codigo,
      de: anterior,
      para: novo,
    });
    let encomendasCompativeis = 0;
    if (novo === "publicado" && anterior !== "publicado") {
      await publicar(EVENTOS_IMOBILIARIA.imovelPublicado, s.tenantId, {
        imovelId: id,
        codigo: imovel.codigo,
        empresaId: s.empresaId,
      });
      encomendasCompativeis = await avisarEncomendas(atualizado);
    }
    return { imovel: atualizado, avisos: validacao.avisos, encomendasCompativeis };
  }

  const publico = router({
    site: procedimentoPublico.input(entradaSite).query(async ({ input }) => sitePublico(await site(input.site))),

    buscar: procedimentoPublico
      .input(entradaSite.extend({ filtros: filtrosBusca.partial().default({}) }))
      .query(async ({ input }) => {
        const s = await site(input.site);
        const todos = await repo.listarImoveis(s.tenantId, s.empresaId, STATUS_VISIVEIS);
        let f = { ...input.filtros };
        if (f.texto?.trim()) {
          const cod = f.texto.trim().toUpperCase().replace(/\s/g, "");
          const ehCodigo = /^[A-Z]{2}\d{2,5}$/.test(cod);
          if (!ehCodigo) {
            const bairros = [...new Set(todos.map((i) => i.bairro))];
            const interpretado = interpretarBusca(f.texto, bairros);
            if (interpretado.entendido.length > 0) {
              f = {
                ...interpretado.filtros,
                ...f,
                finalidade: f.finalidade ?? interpretado.filtros.finalidade,
                tipos: f.tipos ?? interpretado.filtros.tipos,
                bairros: f.bairros ?? interpretado.filtros.bairros,
                precoMin: f.precoMin ?? interpretado.filtros.precoMin,
                precoMax: f.precoMax ?? interpretado.filtros.precoMax,
                quartosMin: f.quartosMin ?? interpretado.filtros.quartosMin,
                vagasMin: f.vagasMin ?? interpretado.filtros.vagasMin,
                areaMin: f.areaMin ?? interpretado.filtros.areaMin,
                texto: interpretado.filtros.texto,
              };
            }
          }
        }
        const r = buscarImoveis(todos, f);
        let semelhantes:
          | Array<{
              id: string;
              codigo: string;
              slug: string;
              titulo: string;
              bairro: string;
              tipo: TipoImovel;
              quartos: number;
              precoVenda?: number;
              precoAluguel?: number;
              fotos: Array<{ url: string; legenda?: string }>;
              motivos: string[];
            }>
          | undefined;

        if (r.total < 6 && opcoes.embeddings && (f.texto || f.bairros?.length || f.tipos?.length)) {
          try {
            const consulta = [
              f.texto,
              f.tipos?.join(" "),
              f.bairros?.join(" "),
              f.quartosMin ? `${f.quartosMin} quartos` : "",
            ]
              .filter(Boolean)
              .join(". ");
            const [vq] = await opcoes.embeddings([consulta]);
            if (vq) {
              const cos = (a: number[], v: number[]) => {
                let dot = 0,
                  na = 0,
                  nv = 0;
                for (let k = 0; k < Math.min(a.length, v.length); k++) {
                  dot += a[k]! * v[k]!;
                  na += a[k]! * a[k]!;
                  nv += v[k]! * v[k]!;
                }
                return na && nv ? dot / Math.sqrt(na * nv) : 0;
              };
              const idsJa = new Set(r.itens.map((i) => i.id));
              const candidatos = todos.filter(
                (i) => !idsJa.has(i.id) && Array.isArray(i.embedding) && i.embedding.length > 0,
              );
              const rankeados = candidatos
                .map((i) => ({ i, s: cos(vq, i.embedding!) }))
                .sort((a, b) => b.s - a.s)
                .slice(0, 12);

              if (rankeados.length > 0) {
                semelhantes = rankeados.map(({ i }) => {
                  const motivos: string[] = [];
                  if (f.tipos?.includes(i.tipo)) motivos.push(`mesmo tipo: ${TIPOS_IMOVEL[i.tipo]?.nome || i.tipo}`);
                  if (f.bairros?.some((b) => b.toLowerCase() === i.bairro.toLowerCase()))
                    motivos.push(`mesmo bairro: ${i.bairro}`);
                  if (f.quartosMin && i.quartos >= f.quartosMin) motivos.push(`${i.quartos} quartos atendem à busca`);
                  if (f.precoMax && i.precoVenda && i.precoVenda <= f.precoMax * 1.15)
                    motivos.push("faixa de valor compatível");
                  if (i.caracteristicas?.length)
                    motivos.push(`diferenciais: ${i.caracteristicas.slice(0, 2).join(", ")}`);
                  return {
                    id: i.id,
                    codigo: i.codigo,
                    slug: i.slug,
                    titulo: i.titulo,
                    bairro: i.bairro,
                    tipo: i.tipo,
                    quartos: i.quartos,
                    precoVenda: i.precoVenda,
                    precoAluguel: i.precoAluguel,
                    fotos: i.fotos.slice(0, 3).map((f) => ({ url: f.url, legenda: f.legenda })),
                    motivos: motivos.length ? motivos : ["sugestão compatível por semelhança"],
                  };
                });
              }
            }
          } catch {
            // Fallback gracioso: sem embeddings, o bloco simplesmente não é exibido
          }
        }
        return {
          ...r,
          itens: comMercado(r.itens, indicadoresMercado(todos)),
          semelhantes,
          consultadoEm: agora().toISOString(),
          escopo: "acervo_proprio" as const,
        };
      }),

    mapaResultados: procedimentoPublico
      .input(
        entradaSite.extend({
          filtros: filtrosBusca.partial().default({}),
          area: z
            .object({
              sul: z.number().min(-90).max(90),
              norte: z.number().min(-90).max(90),
              oeste: z.number().min(-180).max(180),
              leste: z.number().min(-180).max(180),
            })
            .refine((a) => a.sul < a.norte && a.oeste < a.leste, "Área de mapa inválida.")
            .optional(),
        }),
      )
      .query(async ({ input }) => {
        const s = await site(input.site),
          todos = await repo.listarImoveis(s.tenantId, s.empresaId, STATUS_VISIVEIS),
          f = { ...input.filtros, pagina: 1, porPagina: 48 };
        const validos = todos.filter(
          (i) =>
            i.latitude !== undefined &&
            i.longitude !== undefined &&
            Number.isFinite(i.latitude) &&
            Number.isFinite(i.longitude) &&
            Math.abs(i.latitude) <= 90 &&
            Math.abs(i.longitude) <= 180 &&
            !(i.latitude === 0 && i.longitude === 0),
        );
        const totalRecorte = buscarImoveis(todos, f).total,
          geolocalizados = buscarImoveis(validos, f).total;
        const a = input.area,
          naArea = a
            ? validos.filter(
                (i) =>
                  i.latitude! >= a.sul && i.latitude! <= a.norte && i.longitude! >= a.oeste && i.longitude! <= a.leste,
              )
            : validos;
        const resultado = buscarImoveis(naArea, f, 1000);
        return {
          totalRecorte,
          totalArea: resultado.total,
          semCoordenadas: totalRecorte - geolocalizados,
          limitado: resultado.total > resultado.itens.length,
          itens: resultado.itens.map((i) => ({
            id: i.id,
            codigo: i.codigo,
            slug: i.slug,
            bairro: i.bairro,
            latitude: i.latitude!,
            longitude: i.longitude!,
            precoVenda: i.precoVenda,
            precoAluguel: i.precoAluguel,
          })),
        };
      }),

    /** Busca escrita do jeito da pessoa: devolve os filtros entendidos (o site mostra em chips). */
    entender: procedimentoPublico
      .input(entradaSite.extend({ texto: z.string().max(200), filtrosBase: filtrosBusca.partial().optional() }))
      .query(async ({ input }) => {
        const s = await site(input.site);
        const todos = await repo.listarImoveis(s.tenantId, s.empresaId, STATUS_VISIVEIS);
        const bairros = [...new Set(todos.map((i) => i.bairro))];
        const r = interpretarBusca(input.texto, bairros);
        const filtros = { ...input.filtrosBase, ...r.filtros, texto: r.filtros.texto, pagina: undefined };
        return { ...r, filtros, total: buscarImoveis(todos, { ...filtros, porPagina: 1 }).total };
      }),

    colecoes: procedimentoPublico.input(entradaSite).query(async ({ input }) => {
      const s = await site(input.site);
      const todos = await repo.listarImoveis(s.tenantId, s.empresaId, STATUS_VISIVEIS);
      return COLECOES.map((c) => {
        const r = buscarImoveis(todos, { ...c.filtros, porPagina: 1 });
        return { ...c, total: r.total, capa: r.itens[0]?.fotos[0]?.url ?? null };
      }).filter((c) => c.total > 0);
    }),

    /** Quantos imóveis entraram desde a última visita da pessoa (data guardada no aparelho dela). */
    novidades: procedimentoPublico
      .input(entradaSite.extend({ desde: z.string().datetime() }))
      .query(async ({ input }) => {
        const s = await site(input.site);
        const desde = new Date(input.desde).getTime();
        const todos = await repo.listarImoveis(s.tenantId, s.empresaId, STATUS_VISIVEIS);
        return { total: todos.filter((i) => (i.publicadoEm?.getTime() ?? 0) > desde).length };
      }),

    detalhe: procedimentoPublico
      .input(entradaSite.extend({ chave: z.string().min(2).max(160) }))
      .query(async ({ input }) => {
        const s = await site(input.site);
        const imovel = await repo.obterImovelPorChave(s.tenantId, s.empresaId, input.chave);
        if (!imovel || !STATUS_VISIVEIS.includes(imovel.status)) {
          throw new TRPCError({ code: "NOT_FOUND", message: "Imóvel não encontrado ou já negociado." });
        }
        await repo.registrarVisualizacao(s.tenantId, imovel.id);
        const todos = await repo.listarImoveis(s.tenantId, s.empresaId, STATUS_VISIVEIS);
        const mercado = indicadoresMercado(todos);
        return {
          imovel: { ...paraPublico(imovel), mercado: mercado.get(imovel.id) ?? null },
          similares: comMercado(similares(imovel, todos), mercado),
          recomendacoes: recomendarImoveis(imovel, todos).map((r) => ({
            ...r,
            imovel: { ...r.imovel, mercado: mercado.get(r.imovel.id) ?? null },
          })),
        };
      }),

    /** Vários imóveis pelo código — usado em favoritos e comparação. */
    porCodigos: procedimentoPublico
      .input(entradaSite.extend({ codigos: z.array(z.string().max(20)).max(30) }))
      .query(async ({ input }) => {
        const s = await site(input.site);
        const todos = await repo.listarImoveis(s.tenantId, s.empresaId, STATUS_VISIVEIS);
        const codigos = new Set(input.codigos.map((c) => c.toUpperCase()));
        return comMercado(todos.filter((i) => codigos.has(i.codigo)).map(paraPublico), indicadoresMercado(todos));
      }),

    preAnalisarCompra: procedimentoPublico
      .input(entradaSite.extend({ imovel: z.string().min(1).max(160), dados: entradaPreAnalise }))
      .mutation(async ({ input }) => {
        const s = await site(input.site);
        const imovel = await repo.obterImovelPorChave(s.tenantId, s.empresaId, input.imovel);
        if (
          !imovel ||
          !STATUS_VISIVEIS.includes(imovel.status) ||
          imovel.status === "reservado" ||
          !imovel.finalidades.includes("venda") ||
          !imovel.precoVenda
        )
          throw new TRPCError({ code: "NOT_FOUND", message: "Imóvel indisponível para esta pré-análise." });
        try {
          return {
            ...preAnalisarCompra(imovel.precoVenda, input.dados, s.financiamento),
            imovelCodigo: imovel.codigo,
            valorImovel: imovel.precoVenda,
            financiamentoInformado: imovel.aceitaFinanciamento,
          };
        } catch {
          throw new TRPCError({ code: "BAD_REQUEST", message: "Confira renda, entrada e prazo informados." });
        }
      }),

    simularFinanciamento: procedimentoPublico.input(entradaSimulacao).mutation(({ input }) => {
      try {
        return simularFinanciamento(input);
      } catch (erro) {
        throw new TRPCError({ code: "BAD_REQUEST", message: (erro as Error).message });
      }
    }),

    simularMultiBancos: procedimentoPublico.input(entradaSimulacaoMultiBancos).mutation(({ input }) => {
      try {
        return simularMultiBancos(input);
      } catch (erro) {
        throw new TRPCError({ code: "BAD_REQUEST", message: (erro as Error).message });
      }
    }),

    referenciasFinanciamento: procedimentoPublico.query(async () => {
      if (!opcoes.referenciasFinanciamento)
        throw new TRPCError({
          code: "PRECONDITION_FAILED",
          message: "Referência pública indisponível. Informe uma taxa para simulação.",
        });
      try {
        return await opcoes.referenciasFinanciamento();
      } catch {
        throw new TRPCError({
          code: "SERVICE_UNAVAILABLE",
          message: "Banco Central indisponível ou referência defasada. Informe uma taxa para simulação.",
        });
      }
    }),

    /** "Quanto vale meu imóvel?": estimativa pelo m² dos parecidos (não é laudo). */
    avaliar: procedimentoPublico
      .input(
        entradaSite.extend({
          tipo: tipoImovel,
          bairro: z.string().min(2).max(80),
          area: z.number().min(20).max(100_000),
          quartos: z.number().int().min(0).max(20).optional(),
        }),
      )
      .query(async ({ input }) => {
        const s = await site(input.site);
        return estimarValor(
          { ...input, cidade: s.contatos.cidade, uf: s.contatos.uf, agora: agora() },
          await repo.listarImoveis(s.tenantId, s.empresaId),
        );
      }),

    /** Seleção guiada: critérios verificáveis; modelo restrito à ordem de candidatos elegíveis. */
    descobrir: procedimentoPublico
      .input(entradaSite.extend({ preferencias: preferenciasDescoberta }))
      .mutation(async ({ input }) => {
        const s = await site(input.site);
        const imoveis = await repo.listarImoveis(s.tenantId, s.empresaId, ["publicado"]);
        const r = await descobrirImoveis(
          imoveis,
          input.preferencias,
          s,
          opcoes.ordenarDescoberta
            ? async (prompt) => {
                const resposta = await opcoes.ordenarDescoberta!(s.tenantId, s.empresaId, prompt);
                if (resposta.bloqueado || resposta.exigeAprovacao)
                  throw Error("Ordenação não liberada pelo roteador de IA.");
                return resposta.texto;
              }
            : undefined,
        );
        await repo.registrarBusca({
          id: gerarId(),
          tenantId: s.tenantId,
          empresaId: s.empresaId,
          texto: "Descoberta guiada",
          filtros: r.filtros,
          total: r.total,
          criadoEm: agora(),
        });
        const porCodigo = new Map(
          imoveis.filter((i) => i.tenantId === s.tenantId && i.empresaId === s.empresaId).map((i) => [i.codigo, i]),
        );
        const mercado = indicadoresMercado(imoveis);
        return {
          ...r,
          consultadoEm: agora().toISOString(),
          cartoes: comMercado(
            r.selecao.map((i) => paraPublico(porCodigo.get(i.codigo)!)),
            mercado,
          ),
        };
      }),

    /** Assistente do site: conversa sobre o acervo e oferece o próximo passo. Não guarda a conversa. */
    assistente: procedimentoPublico
      .input(
        entradaSite.extend({
          mensagem: z.string().trim().min(1).max(400),
          historico: z
            .array(z.object({ papel: z.enum(["pessoa", "assistente"]), texto: z.string().max(1200) }))
            .max(12)
            .default([]),
        }),
      )
      .mutation(async ({ input }) => {
        const s = await site(input.site);
        const imoveis = await repo.listarImoveis(s.tenantId, s.empresaId, STATUS_VISIVEIS);
        const r = await responderAssistente(
          { mensagem: input.mensagem, historico: input.historico, imoveis, site: s },
          opcoes.atenderPublico
            ? async (prompt) => {
                const resposta = await opcoes.atenderPublico!(s.tenantId, s.empresaId, prompt);
                if (
                  resposta.bloqueado ||
                  resposta.exigeAprovacao ||
                  resposta.moderacao?.entrada?.acao !== "seguir" ||
                  resposta.moderacao?.saida?.acao !== "seguir"
                ) {
                  throw new Error("Resposta não liberada para atendimento público.");
                }
                return resposta.texto;
              }
            : undefined,
        );
        if (r.filtros) {
          // Conta como busca para "procura × oferta" (sem a conversa, só os filtros entendidos).
          await repo.registrarBusca({
            id: gerarId(),
            tenantId: s.tenantId,
            empresaId: s.empresaId,
            texto: input.mensagem.slice(0, 200),
            filtros: r.filtros,
            total: r.total,
            criadoEm: agora(),
          });
        }
        const porCodigo = new Map(imoveis.map((i) => [i.codigo, i]));
        const mercado = indicadoresMercado(imoveis);
        return {
          ...r,
          cartoes: comMercado(
            r.imoveis.map((c) => paraPublico(porCodigo.get(c)!)),
            mercado,
          ),
        };
      }),

    /** Link privado do proprietário: como o anúncio está indo, sem dado pessoal de quem visitou. */
    proprietario: procedimentoPublico
      .input(entradaSite.extend({ token: z.string().min(10).max(200) }))
      .query(async ({ input }) => {
        const s = await site(input.site);
        const id = lerTokenProprietario(input.token, segredoProprietario, agora());
        const imovel = id ? await repo.obterImovel(s.tenantId, id) : null;
        if (!imovel || imovel.empresaId !== s.empresaId)
          throw new TRPCError({
            code: "NOT_FOUND",
            message: "Link inválido ou expirado. Peça um novo ao seu corretor.",
          });
        const momento = agora();
        return montarPainelProprietario(
          imovel,
          await repo.listarImoveis(s.tenantId, s.empresaId),
          await repo.listarLeads(s.tenantId, s.empresaId),
          await repo.listarBuscas(s.tenantId, s.empresaId, new Date(momento.getTime() - 90 * 86_400_000)),
          await repo.listarSugestoes(s.tenantId, s.empresaId, { status: ["aprovada"] }),
        );
      }),

    /** Registra a busca para a tela "Site e portais" (o que procuram × o que temos). Sem dado pessoal. */
    registrarBusca: procedimentoPublico
      .input(
        entradaSite.extend({
          eventoId: z.string().uuid().optional(),
          texto: z.string().max(200).optional(),
          filtros: filtrosBusca.partial().default({}),
        }),
      )
      .mutation(async ({ input }) => {
        const s = await site(input.site);
        const { pagina: _p, porPagina: _pp, ordem: _o, ...filtros } = input.filtros;
        const momento = agora();
        // ID estável por evento, isolado por empresa. Não identifica o visitante.
        const hash = input.eventoId
          ? createHash("sha256").update(`${s.tenantId}:${s.empresaId}:${input.eventoId}`).digest("hex")
          : null;
        const eventoId = hash
          ? `${hash.slice(0, 8)}-${hash.slice(8, 12)}-4${hash.slice(13, 16)}-a${hash.slice(17, 20)}-${hash.slice(20, 32)}`
          : gerarId();
        const todos = await repo.listarImoveis(s.tenantId, s.empresaId, STATUS_VISIVEIS);
        await repo.registrarBusca({
          id: eventoId,
          tenantId: s.tenantId,
          empresaId: s.empresaId,
          texto: input.texto?.trim() || null,
          filtros,
          total: buscarImoveis(todos, { ...filtros, porPagina: 1 }).total,
          criadoEm: momento,
        });
        return { ok: true };
      }),

    enviarPedido: procedimentoPublico.input(entradaLead).mutation(async ({ input }) => {
      const s = await site(input.site);
      const lead = await registrarLead(s, input, "site");
      return { protocolo: lead.protocolo, tipo: lead.tipo };
    }),
  });

  const plataforma = criarRouterPlataforma({
    historicoVendas: opcoes.historicoVendas,
    repo,
    agora,
    gerarId,
    siteDoTenant,
    redigir: opcoes.redigir,
    async gravarImovel(_s, imovel) {
      if (imovel.status === "publicado") {
        const v = validarPublicacao(imovel);
        if (!v.ok) throw new TRPCError({ code: "PRECONDITION_FAILED", message: v.erros.join(" ") });
      }
      return repo.salvarImovel(imovel);
    },
  });

  const admin = router({
    plataforma: plataforma.router,
    /** Perfil do entorno pelo Censo 2022 (IBGE): dado público agregado, sem chamada externa. */
    territorio: router({
      consultar: procedimentoComPermissao("imobiliaria.ler")
        .input(
          z
            .object({
              bairro: z.string().trim().max(120).optional(),
              cidade: z.string().trim().max(120).optional(),
              uf: z.string().trim().length(2).optional(),
              latitude: z.number().min(-90).max(90).optional(),
              longitude: z.number().min(-180).max(180).optional(),
            })
            .refine((e) => !!e.cidade || !!e.bairro || (e.latitude !== undefined && e.longitude !== undefined), {
              message: "Informe bairro, cidade ou coordenada.",
            }),
        )
        .query(({ input }) => ({ perfil: perfilTerritorial(input) ?? null, cobertura: coberturaTerritorial() })),
      bairros: procedimentoComPermissao("imobiliaria.ler")
        .input(z.object({ cidade: z.string().trim().min(2).max(120), uf: z.string().trim().length(2).optional() }))
        .query(({ input }) => bairrosDoMunicipio(input.cidade, input.uf)),
      porImovel: procedimentoComPermissao("imobiliaria.ler")
        .input(entradaSite.extend({ imovelId: z.string().min(1).max(80) }))
        .query(async ({ ctx, input }) => {
          const s = await siteDoTenant(input.site, ctx.tenantId);
          const imovel = await repo.obterImovel(s.tenantId, input.imovelId);
          if (!imovel || imovel.empresaId !== s.empresaId)
            throw new TRPCError({ code: "NOT_FOUND", message: "Imóvel não encontrado." });
          return {
            perfil:
              perfilTerritorial({
                latitude: imovel.latitude,
                longitude: imovel.longitude,
                bairro: imovel.bairro,
                cidade: imovel.cidade,
                uf: imovel.uf,
              }) ?? null,
            cobertura: coberturaTerritorial(),
          };
        }),
    }),
    imoveis: router({
      listar: procedimentoComPermissao("imobiliaria.ler")
        .input(entradaSite.extend({ status: z.array(statusImovel).optional(), texto: z.string().max(120).optional() }))
        .query(async ({ ctx, input }) => {
          const s = await siteDoTenant(input.site, ctx.tenantId);
          const lista = await repo.listarImoveis(s.tenantId, s.empresaId, input.status);
          const filtrada = input.texto?.trim() ? lista.filter((i) => atendeFiltros(i, { texto: input.texto })) : lista;
          return filtrada
            .sort((a, b) => b.atualizadoEm.getTime() - a.atualizadoEm.getTime())
            .map((i) => {
              const dataRef = i.dataCaptacaoOriginal ? new Date(i.dataCaptacaoOriginal) : (i.publicadoEm ?? i.criadoEm);
              const diasNaCarteira = Math.max(
                0,
                Math.floor((agora().getTime() - new Date(dataRef).getTime()) / (1000 * 60 * 60 * 24)),
              );
              return { ...i, diasNaCarteira, validacao: validarPublicacao(i) };
            });
        }),

      opcoes: procedimentoComPermissao("imobiliaria.ler")
        .input(
          entradaSite.extend({ texto: z.string().trim().min(2).max(120), status: z.array(statusImovel).optional() }),
        )
        .query(async ({ ctx, input }) => {
          const s = await siteDoTenant(input.site, ctx.tenantId);
          const termos = normalizarTexto(input.texto).split(/\s+/).filter(Boolean);
          if (!termos.length) return [];
          const lista = await repo.listarImoveis(s.tenantId, s.empresaId, input.status);
          return lista
            .filter((i) => {
              const alvo = normalizarTexto(
                [i.codigo, i.titulo, i.bairro, i.cidade, i.nomeCondominio, i.tipo].join(" "),
              );
              return termos.every((termo) => alvo.includes(termo));
            })
            .sort(
              (a, b) =>
                Number(normalizarTexto(b.codigo) === termos.join(" ")) -
                  Number(normalizarTexto(a.codigo) === termos.join(" ")) || a.codigo.localeCompare(b.codigo, "pt-BR"),
            )
            .slice(0, 30)
            .map(({ id, codigo, titulo, cidade, bairro, status }) => ({ id, codigo, titulo, cidade, bairro, status }));
        }),

      obter: procedimentoComPermissao("imobiliaria.ler")
        .input(entradaSite.extend({ id: z.string().uuid() }))
        .query(async ({ ctx, input }) => {
          const s = await siteDoTenant(input.site, ctx.tenantId);
          const imovel = await repo.obterImovel(s.tenantId, input.id);
          if (!imovel || imovel.empresaId !== s.empresaId)
            throw new TRPCError({ code: "NOT_FOUND", message: "Imóvel não encontrado." });
          const pedidos = (await repo.listarLeads(s.tenantId, s.empresaId)).filter((l) => l.imovelId === imovel.id);
          return { imovel, validacao: validarPublicacao(imovel), pedidos };
        }),

      salvar: procedimentoComPermissao("imobiliaria.imovel.gravar")
        .input(entradaSite.extend({ id: z.string().uuid().optional(), dados: dadosImovel }))
        .mutation(async ({ ctx, input }) => {
          const s = await siteDoTenant(input.site, ctx.tenantId);
          const imovel = await salvarImovel(s, input.id, input.dados);
          return { imovel, validacao: validarPublicacao(imovel) };
        }),

      alterarStatus: procedimentoComPermissao("imobiliaria.imovel.publicar")
        .input(entradaSite.extend({ id: z.string().uuid(), status: statusImovel }))
        .mutation(async ({ ctx, input }) =>
          alterarStatus(await siteDoTenant(input.site, ctx.tenantId), input.id, input.status),
        ),

      /** Link privado para mandar ao proprietário (WhatsApp ou e-mail). */
      linkProprietario: procedimentoComPermissao("imobiliaria.imovel.gravar")
        .input(entradaSite.extend({ id: z.string().uuid() }))
        .mutation(async ({ ctx, input }) => {
          const s = await siteDoTenant(input.site, ctx.tenantId);
          const imovel = await repo.obterImovel(s.tenantId, input.id);
          if (!imovel || imovel.empresaId !== s.empresaId)
            throw new TRPCError({ code: "NOT_FOUND", message: "Imóvel não encontrado." });
          return {
            url: `${s.urlPublica.replace(/\/$/, "")}/proprietario/${tokenProprietario(imovel.id, segredoProprietario, agora())}`,
          };
        }),

      previaVrsync: procedimentoComPermissao("imobiliaria.imovel.gravar")
        .input(entradaSite.extend({ xml: z.string().min(20).max(30_000_000) }))
        .mutation(async ({ ctx, input }) => {
          const s = await siteDoTenant(input.site, ctx.tenantId);
          const { imoveis, erros } = lerFeedVrsync(input.xml);
          const existentes = await repo.listarImoveis(s.tenantId, s.empresaId);
          const codigos = new Set(existentes.map((i) => i.codigo.toUpperCase()));
          const itens = imoveis.map((item, indice) => {
            const parsed = dadosImovel.safeParse(item.dados);
            const duplicado = codigos.has(item.codigoOrigem.toUpperCase());
            codigos.add(item.codigoOrigem.toUpperCase());
            return {
              linha: indice + 1,
              codigo: item.codigoOrigem,
              titulo: item.dados.titulo,
              estado: !parsed.success
                ? ("invalido" as const)
                : duplicado
                  ? ("ignorado" as const)
                  : ("rascunho" as const),
              motivo: !parsed.success
                ? parsed.error.issues.map((i) => i.message).join("; ")
                : duplicado
                  ? "Código já existente ou repetido no arquivo."
                  : "Será criado como rascunho, sem publicação.",
            };
          });
          return { assinatura: createHash("sha256").update(input.xml).digest("hex"), itens, erros };
        }),

      importarVrsync: procedimentoComPermissao("imobiliaria.imovel.gravar")
        .input(
          entradaSite.extend({
            xml: z.string().min(20).max(30_000_000),
            assinaturaPrevia: z.string().length(64).optional(),
          }),
        )
        .mutation(async ({ ctx, input }) => {
          const s = await siteDoTenant(input.site, ctx.tenantId);
          if (input.assinaturaPrevia && input.assinaturaPrevia !== createHash("sha256").update(input.xml).digest("hex"))
            throw new TRPCError({
              code: "CONFLICT",
              message: "O arquivo mudou. Confira uma nova prévia antes de importar.",
            });
          const { imoveis, erros } = lerFeedVrsync(input.xml);
          const resultado = { criados: 0, ignorados: 0, erros };
          for (const item of imoveis) {
            const parsed = dadosImovel.safeParse(item.dados);
            if (!parsed.success) {
              erros.push({ codigo: item.codigoOrigem, motivo: parsed.error.issues.map((i) => i.message).join("; ") });
              continue;
            }
            const existente = await repo.obterImovelPorChave(s.tenantId, s.empresaId, item.codigoOrigem);
            if (existente) {
              resultado.ignorados++;
              continue;
            }
            const novo = await salvarImovel(s, undefined, parsed.data);
            // Mantém o código do sistema antigo para não quebrar links e anúncios já divulgados.
            if (/^(?:[A-Z]{2}\d{3,}|\d{1,12})$/.test(item.codigoOrigem)) {
              novo.codigo = item.codigoOrigem;
              novo.slug = gerarSlug(novo);
              await repo.salvarImovel(novo);
            }
            resultado.criados++;
          }
          return resultado;
        }),
    }),

    pedidos: router({
      agendarVisita: procedimentoComPermissao("imobiliaria.lead.gravar")
        .input(
          entradaSite.extend({
            id: z.string().uuid(),
            inicio: z.string().datetime({ offset: true }),
            fim: z.string().datetime({ offset: true }),
            responsavelId: z.string().trim().min(1).max(100),
          }),
        )
        .mutation(async ({ ctx, input }) => {
          const s = await siteDoTenant(input.site, ctx.tenantId),
            momento = agora();
          const inicio = Date.parse(input.inicio),
            fim = Date.parse(input.fim);
          if (
            !Number.isFinite(inicio) ||
            !Number.isFinite(fim) ||
            inicio <= momento.getTime() ||
            fim <= inicio ||
            fim - inicio > 4 * 3_600_000
          )
            throw new TRPCError({
              code: "BAD_REQUEST",
              message: "Informe horário futuro e duração de até quatro horas.",
            });
          const equipe = podeVerAgendaEquipe(ctx.permissoes);
          if (!equipe && input.responsavelId !== ctx.usuarioId)
            throw new TRPCError({ code: "FORBIDDEN", message: "Reserve o horário na sua própria agenda." });
          await conferirResponsavel(s, input.responsavelId);
          const pedido = await repo.agendarVisita(
            s.tenantId,
            s.empresaId,
            input.id,
            {
              inicio: input.inicio,
              fim: input.fim,
              responsavelId: input.responsavelId,
              confirmacao: "equipe",
              registradoPor: ctx.usuarioId ?? "equipe",
              registradoEm: momento.toISOString(),
            },
            momento,
            !equipe,
          );
          if (!pedido)
            throw new TRPCError({
              code: "CONFLICT",
              message: "Horário ocupado, conflito com outra visita ou pedido indisponível. Atualize a agenda.",
            });
          await repo.registrarAuditoria({
            id: gerarId(),
            tenantId: s.tenantId,
            empresaId: s.empresaId,
            acao: "visita.agendada_equipe",
            alvo: input.id,
            detalhe: "Agendamento interno registrado; confirmação do cliente e calendário externo não presumidos.",
            usuario: ctx.usuarioId ?? "equipe",
            criadoEm: momento,
          });
          await publicar(EVENTOS_IMOBILIARIA.leadAtualizado, s.tenantId, { leadId: pedido.id, empresaId: s.empresaId });
          return pedido;
        }),
      criar: procedimentoComPermissao("imobiliaria.lead.gravar")
        .input(
          entradaLead.extend({
            chave: z.string().uuid(),
            origem: z.enum(["painel", "whatsapp", "portal"]),
            responsavelId: z.string().trim().min(1).max(100).nullable().default(null),
            proximaAcao: z
              .object({ descricao: z.string().trim().min(3).max(200), prazo: z.string().datetime({ offset: true }) })
              .optional(),
          }),
        )
        .mutation(async ({ ctx, input }) => {
          const s = await siteDoTenant(input.site, ctx.tenantId);
          await conferirResponsavel(s, input.responsavelId);
          const prazo = input.proximaAcao ? new Date(input.proximaAcao.prazo) : null;
          if (prazo && prazo <= agora())
            throw new TRPCError({ code: "BAD_REQUEST", message: "A próxima ação precisa de um prazo futuro." });
          const h = createHash("sha256")
            .update(JSON.stringify([s.tenantId, s.empresaId, input.chave]))
            .digest("hex");
          const id = `${h.slice(0, 8)}-${h.slice(8, 12)}-4${h.slice(13, 16)}-8${h.slice(17, 20)}-${h.slice(20, 32)}`;
          const lead = await registrarLead(s, input, input.origem, {
            id,
            responsavelId: input.responsavelId,
            proximaAcao:
              input.proximaAcao && prazo
                ? { id: gerarId(), descricao: input.proximaAcao.descricao, prazo, concluidaEm: null }
                : null,
          });
          return { id: lead.id, protocolo: lead.protocolo };
        }),
      agendarAcao: procedimentoComPermissao("imobiliaria.lead.gravar")
        .input(
          entradaSite.extend({
            id: z.string().uuid(),
            descricao: z.string().trim().min(3).max(200),
            prazo: z.string().datetime({ offset: true }),
          }),
        )
        .mutation(async ({ ctx, input }) => {
          const s = await siteDoTenant(input.site, ctx.tenantId);
          const lead = await repo.obterLead(s.tenantId, input.id);
          if (!lead || lead.empresaId !== s.empresaId)
            throw new TRPCError({ code: "NOT_FOUND", message: "Pedido não encontrado." });
          if (["ganho", "perdido"].includes(lead.status))
            throw new TRPCError({ code: "BAD_REQUEST", message: "Pedido encerrado não aceita próxima ação." });
          const prazo = new Date(input.prazo);
          if (prazo.getTime() <= agora().getTime())
            throw new TRPCError({ code: "BAD_REQUEST", message: "Informe um prazo futuro." });
          const atualizado = await repo.salvarProximaAcao(
            s.tenantId,
            s.empresaId,
            lead.id,
            { id: gerarId(), descricao: input.descricao, prazo, concluidaEm: null },
            agora(),
          );
          if (!atualizado)
            throw new TRPCError({
              code: "CONFLICT",
              message: "O pedido mudou ou foi encerrado. Atualize antes de agendar.",
            });
          await repo.registrarAuditoria({
            id: gerarId(),
            tenantId: s.tenantId,
            empresaId: s.empresaId,
            acao: "pedido.acao.agendada",
            alvo: lead.id,
            detalhe: atualizado.proximaAcao!.id,
            usuario: ctx.usuarioId ?? "equipe",
            criadoEm: agora(),
          });
          return protegerAgenda(atualizado, ctx.usuarioId, podeVerAgendaEquipe(ctx.permissoes));
        }),
      concluirAcao: procedimentoComPermissao("imobiliaria.lead.gravar")
        .input(entradaSite.extend({ id: z.string().uuid(), acaoId: z.string().uuid() }))
        .mutation(async ({ ctx, input }) => {
          const s = await siteDoTenant(input.site, ctx.tenantId);
          const lead = await repo.obterLead(s.tenantId, input.id);
          if (!lead || lead.empresaId !== s.empresaId)
            throw new TRPCError({ code: "NOT_FOUND", message: "Pedido não encontrado." });
          if (!lead.proximaAcao || lead.proximaAcao.id !== input.acaoId)
            throw new TRPCError({
              code: "CONFLICT",
              message: "A ação foi substituída. Atualize o pedido antes de concluir.",
            });
          if (lead.proximaAcao.concluidaEm)
            return protegerAgenda(lead, ctx.usuarioId, podeVerAgendaEquipe(ctx.permissoes));
          const atualizado = await repo.salvarProximaAcao(
            s.tenantId,
            s.empresaId,
            lead.id,
            { ...lead.proximaAcao, concluidaEm: agora() },
            agora(),
            input.acaoId,
          );
          if (!atualizado)
            throw new TRPCError({
              code: "CONFLICT",
              message: "A ação foi substituída ou concluída. Atualize o pedido.",
            });
          await repo.registrarAuditoria({
            id: gerarId(),
            tenantId: s.tenantId,
            empresaId: s.empresaId,
            acao: "pedido.acao.concluida",
            alvo: lead.id,
            detalhe: input.acaoId,
            usuario: ctx.usuarioId ?? "equipe",
            criadoEm: agora(),
          });
          return protegerAgenda(atualizado, ctx.usuarioId, podeVerAgendaEquipe(ctx.permissoes));
        }),
      listar: procedimentoComPermissao("imobiliaria.lead.ler")
        .input(
          entradaSite.extend({
            status: z.array(statusLead).optional(),
            tipo: z.array(tipoLead).optional(),
            agenda: z.boolean().default(false),
            somenteMinhas: z.boolean().default(false),
            limite: z.number().int().min(1).max(500).optional(),
            offset: z.number().int().min(0).optional(),
            pagina: z.number().int().min(1).optional(),
          }),
        )
        .query(async ({ ctx, input }) => {
          const s = await siteDoTenant(input.site, ctx.tenantId);
          const equipe = podeVerAgendaEquipe(ctx.permissoes) && !input.somenteMinhas;
          let pedidos = (
            await repo.listarLeads(s.tenantId, s.empresaId, { status: input.status, tipo: input.tipo })
          ).map((lead) => protegerAgenda(lead, ctx.usuarioId, equipe));
          if (input.agenda) {
            pedidos = pedidos.filter((lead) => lead.visita !== null);
          }
          if (input.limite || input.pagina || input.offset) {
            const limit = input.limite ?? 50;
            const start = input.offset ?? (input.pagina ? (input.pagina - 1) * limit : 0);
            pedidos = pedidos.slice(start, start + limit);
          }
          return pedidos;
        }),

      atualizar: procedimentoComPermissao("imobiliaria.lead.gravar")
        .input(
          entradaSite.extend({
            id: z.string().uuid(),
            status: statusLead.optional(),
            responsavelId: z.string().max(80).nullable().optional(),
            observacoesInternas: z.string().max(4000).nullable().optional(),
            imovelId: z.string().uuid().nullable().optional(),
            imovelCodigo: z.string().max(40).nullable().optional(),
            valorFechamento: z.number().min(0).optional(),
            motivoPerda: z.string().trim().max(100).optional(),
            detalhePerda: z.string().trim().max(500).optional(),
          }),
        )
        .mutation(async ({ ctx, input }) => {
          const s = await siteDoTenant(input.site, ctx.tenantId);
          const lead = await repo.obterLead(s.tenantId, input.id);
          if (!lead || lead.empresaId !== s.empresaId)
            throw new TRPCError({ code: "NOT_FOUND", message: "Pedido não encontrado." });
          await conferirResponsavel(s, input.responsavelId);
          if (
            lead.visita?.agendamento &&
            input.responsavelId !== undefined &&
            input.responsavelId !== lead.responsavelId
          )
            throw new TRPCError({
              code: "CONFLICT",
              message: "Reagende a visita para trocar o responsável e conferir disponibilidade.",
            });
          const campos: Partial<Pick<Lead, "status" | "responsavelId" | "observacoesInternas">> = {};
          if (input.status !== undefined) campos.status = input.status;
          if (input.responsavelId !== undefined) campos.responsavelId = input.responsavelId;
          if (input.observacoesInternas !== undefined) campos.observacoesInternas = input.observacoesInternas;

          // Validação de regra de passagem de etapa e histórico de movimentação
          if (input.status !== undefined && input.status !== lead.status) {
            const validacao = validarPassagemEtapa(lead, input.status, {
              imovelId: input.imovelId,
              imovelCodigo: input.imovelCodigo,
              valorFechamento: input.valorFechamento,
              motivoPerda: input.motivoPerda,
            });
            if (!validacao.valido) {
              throw new TRPCError({
                code: "BAD_REQUEST",
                message: validacao.mensagem || "Transição de etapa inválida.",
              });
            }

            const momentoIso = agora().toISOString();
            const usuarioNome = ctx.usuarioId ?? "Equipe";
            const novoMovimento: ItemHistoricoMovimentacao = {
              id: `mov-${Date.now()}`,
              de: lead.status,
              para: input.status,
              usuario: ctx.usuarioId ?? "equipe",
              usuarioNome,
              data: momentoIso,
              motivoPerda: input.motivoPerda,
              detalhePerda: input.detalhePerda,
              imovelCodigo: input.imovelCodigo ?? lead.imovelCodigo ?? undefined,
              valorFechamento: input.valorFechamento ?? lead.proposta?.valor,
            };

            const obsAtual =
              input.observacoesInternas !== undefined ? input.observacoesInternas : lead.observacoesInternas;
            campos.observacoesInternas = gravarMetadadosCrm(
              obsAtual,
              {
                motivoPerda: input.motivoPerda,
                detalhePerda: input.detalhePerda,
                valorFechamento: input.valorFechamento,
                imovelCodigoFechamento: input.imovelCodigo,
              },
              novoMovimento,
            );
          }

          const equipe = podeVerAgendaEquipe(ctx.permissoes);
          const atualizado = await repo.atualizarLead(
            s.tenantId,
            s.empresaId,
            input.id,
            campos,
            agora(),
            equipe ? undefined : ctx.usuarioId,
          );
          if (!atualizado) throw new TRPCError({ code: "NOT_FOUND", message: "Pedido não encontrado." });
          await publicar(EVENTOS_IMOBILIARIA.leadAtualizado, s.tenantId, {
            leadId: atualizado.id,
            empresaId: s.empresaId,
          });
          return protegerAgenda(atualizado, ctx.usuarioId, equipe);
        }),

      /** Pedido lançado pela equipe (ligação, balcão, WhatsApp). */
      registrar: procedimentoComPermissao("imobiliaria.lead.gravar")
        .input(entradaLead.extend({ origem: z.enum(["whatsapp", "portal", "painel"]).default("painel") }))
        .mutation(async ({ ctx, input }) =>
          protegerAgenda(
            await registrarLead(await siteDoTenant(input.site, ctx.tenantId), input, input.origem),
            ctx.usuarioId,
            podeVerAgendaEquipe(ctx.permissoes),
          ),
        ),
    }),

    resumo: procedimentoComPermissao("imobiliaria.ler")
      .input(entradaSite)
      .query(async ({ ctx, input }) => {
        const s = await siteDoTenant(input.site, ctx.tenantId);
        const imoveis = await repo.listarImoveis(s.tenantId, s.empresaId);
        const trintaDias = new Date(agora().getTime() - 30 * 86_400_000);
        const pedidos = await repo.listarLeads(s.tenantId, s.empresaId, { desde: trintaDias });
        const porStatus: Record<string, number> = {};
        for (const i of imoveis) porStatus[i.status] = (porStatus[i.status] ?? 0) + 1;
        const pedidosPorTipo: Record<string, number> = {};
        for (const l of pedidos) pedidosPorTipo[l.tipo] = (pedidosPorTipo[l.tipo] ?? 0) + 1;
        const pedidosPorImovel = new Map<string, number>();
        for (const l of pedidos)
          if (l.imovelId) pedidosPorImovel.set(l.imovelId, (pedidosPorImovel.get(l.imovelId) ?? 0) + 1);
        const visiveis = imoveis.filter((i) => STATUS_VISIVEIS.includes(i.status));
        return {
          imoveisPorStatus: porStatus,
          pedidos30Dias: pedidos.length,
          pedidosNovos: pedidos.filter((l) => l.status === "novo").length,
          pedidosPorTipo,
          maisVistos: [...visiveis]
            .sort((a, b) => b.visualizacoes - a.visualizacoes)
            .slice(0, 5)
            .map((i) => ({
              id: i.id,
              codigo: i.codigo,
              titulo: i.titulo,
              visualizacoes: i.visualizacoes,
              pedidos: pedidosPorImovel.get(i.id) ?? 0,
            })),
          // Muita visita e nenhum pedido costuma ser preço, fotos ou descrição.
          precisamAtencao: visiveis
            .filter((i) => i.visualizacoes >= 30 && !pedidosPorImovel.get(i.id))
            .sort((a, b) => b.visualizacoes - a.visualizacoes)
            .slice(0, 5)
            .map((i) => ({ id: i.id, codigo: i.codigo, titulo: i.titulo, visualizacoes: i.visualizacoes })),
          pendentesPublicacao: imoveis
            .filter((i) => i.status === "rascunho")
            .map((i) => ({ id: i.id, codigo: i.codigo, titulo: i.titulo, erros: validarPublicacao(i).erros })),
        };
      }),
  });

  const ferramentas: FerramentaAgente[] = [
    ferramenta({
      nome: "imobiliaria_perfil_bairro",
      descricao:
        "Perfil agregado de um bairro ou cidade de Mato Grosso pelo Censo 2022 do IBGE: renda mediana do responsável comparada ao município, tipo de moradia, tamanho das famílias, faixa etária e infraestrutura. É dado do território, nunca da pessoa: não use para decidir crédito nem para supor a renda de um cliente.",
      entrada: z.object({
        bairro: z.string().trim().max(120).optional(),
        cidade: z.string().trim().min(2).max(120),
        uf: z.string().trim().length(2).optional(),
      }),
      permissao: "imobiliaria.ler",
      efeitoColateral: false,
      async executar(_ctx, e) {
        const p = perfilTerritorial(e);
        if (!p) return { encontrado: false, cobertura: coberturaTerritorial() };
        return {
          encontrado: true,
          nivel: p.nivel,
          nome: p.nome,
          municipio: p.municipio.nome,
          rendaMediana: p.renda.mediana,
          rendaMedianaMunicipio: p.renda.medianaMunicipio,
          leitura: p.leitura,
          fonte: p.fonte.nome,
          aviso: p.aviso,
        };
      },
    }),
    ferramenta({
      nome: "imobiliaria_buscar_imoveis",
      descricao:
        "Busca imóveis disponíveis no site da imobiliária pelos critérios do cliente (venda ou aluguel, tipo, bairro, faixa de preço, quartos). Devolve código, título, bairro, preço e link.",
      entrada: entradaSite.extend({ filtros: filtrosBusca.partial() }),
      permissao: "imobiliaria.ler",
      efeitoColateral: false,
      async executar(ctx, entrada) {
        const s = await siteDoTenant(entrada.site, ctx.tenantId);
        const r = buscarImoveis(await repo.listarImoveis(s.tenantId, s.empresaId, STATUS_VISIVEIS), {
          ...entrada.filtros,
          porPagina: 5,
        });
        return {
          total: r.total,
          imoveis: r.itens.map((i) => ({
            codigo: i.codigo,
            titulo: i.titulo,
            bairro: i.bairro,
            precoVenda: i.precoVenda ?? null,
            precoAluguel: i.precoAluguel ?? null,
            quartos: i.quartos,
            link: `${s.urlPublica.replace(/\/$/, "")}/imovel/${i.slug}`,
          })),
        };
      },
    }),
    ferramenta({
      nome: "imobiliaria_registrar_visita",
      descricao:
        "Registra um pedido de visita a um imóvel para a equipe confirmar. Usar só depois que o cliente escolheu o imóvel, o dia e o período e autorizou o contato.",
      entrada: z.object({
        site: z.string(),
        imovel: z.string(),
        nome: z.string(),
        telefone: z.string(),
        data: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
        periodo: z.enum(["manha", "tarde", "noite"]),
      }),
      permissao: "imobiliaria.lead.gravar",
      efeitoColateral: true,
      async executar(ctx, e) {
        const s = await siteDoTenant(e.site, ctx.tenantId);
        const lead = await registrarLead(
          s,
          {
            site: e.site,
            tipo: "visita",
            imovel: e.imovel,
            nome: e.nome,
            telefone: e.telefone,
            visita: { data: e.data, periodo: e.periodo },
            consentimentoContato: true,
            consentimentoGrupo: false,
          },
          "whatsapp",
        );
        return { protocolo: lead.protocolo };
      },
    }),
  ];

  const comercial = {
    async diagnosticoNegocios(tenant: string, empresa: string) {
      const [pedidos, estoque] = await Promise.all([
        repo.listarLeads(tenant, empresa, { status: ["novo", "em_atendimento", "visita_agendada", "proposta"] }),
        repo.listarImoveis(tenant, empresa, ["publicado"]),
      ]);
      const imoveis = estoque.slice(0, 1000);
      return {
        parcial: pedidos.length > 1000 || estoque.length > 1000,
        pedidos: pedidos.slice(0, 1000).map((l) => ({
          id: l.id,
          protocolo: l.protocolo,
          tipo: l.tipo,
          status: l.status,
          imovelId: l.imovelId,
          responsavelId: l.responsavelId,
          atualizadoEm: new Date(l.atualizadoEm).toISOString(),
          criadoEm: new Date(l.criadoEm).toISOString(),
          procura: l.encomenda
            ? {
                criteriosHash: createHash("sha256").update(JSON.stringify(l.encomenda)).digest("hex"),
                textoLivre: !!l.encomenda.texto?.trim(),
                cidade: l.encomenda.cidade,
                bairros: l.encomenda.bairros,
                tipos: l.encomenda.tipos,
                finalidade: l.encomenda.finalidade,
                precoMin: l.encomenda.precoMin,
                precoMax: l.encomenda.precoMax,
                quartosMin: l.encomenda.quartosMin,
                areaMin: l.encomenda.areaMin,
              }
            : null,
          anuncio: l.anuncio,
          compativeis: l.encomenda ? imoveis.filter((i) => atendeFiltros(i, l.encomenda!)).map((i) => i.id) : [],
        })),
        imoveis: imoveis.map((i) => ({
          id: i.id,
          codigo: i.codigo,
          tipo: i.tipo,
          cidade: i.cidade,
          bairro: i.bairro,
          finalidades: i.finalidades,
          precoVenda: i.precoVenda,
          precoAluguel: i.precoAluguel,
          aceitaPermuta: i.aceitaPermuta,
          atualizadoEm: new Date(i.atualizadoEm).toISOString(),
        })),
      };
    },
    async acoesExternas(tenant: string, empresa: string, ofertas: OfertaComparavel[]) {
      const leads = await repo.listarLeads(tenant, empresa, {
        tipo: ["encomenda"],
        status: ["novo", "em_atendimento"],
      });
      return leads.flatMap((lead) =>
        !lead.encomenda
          ? []
          : ofertas
              .filter((o) => correspondeOferta(lead.encomenda!, o, agora()))
              .map((o) => ({
                origem: o.origem,
                referenciaId: lead.id,
                classe: "encomenda" as const,
                responsavelId: lead.responsavelId,
                pessoaId: null,
                criadaEm: new Date(lead.criadoEm).toISOString(),
                versaoOrigem: createHash("sha256")
                  .update(`${new Date(lead.atualizadoEm).toISOString()}:${o.versao}`)
                  .digest("hex"),
                itemId: createHash("sha256").update(`${o.origem}:${o.id}`).digest("hex"),
                ...(o.link
                  ? {
                      evidencia: {
                        precoCentavos: Math.round(o.preco * 100),
                        natureza: o.naturezaPreco ?? ("anunciado" as const),
                        observadoEm: o.observadoEm,
                        link: o.link,
                      },
                    }
                  : {}),
              })),
      );
    },
    async acoes(tenant: string, empresa: string) {
      const leads = await repo.listarLeads(tenant, empresa, {
        status: ["novo", "em_atendimento", "visita_agendada", "proposta"],
      });
      const imoveis = await repo.listarImoveis(tenant, empresa, ["publicado"]);
      const acoes: {
        origem: "imobiliaria";
        referenciaId: string;
        classe: "primeiro_contato" | "confirmar_visita" | "revisar_proposta" | "encomenda";
        responsavelId: string | null;
        pessoaId: null;
        criadaEm: string;
        versaoOrigem: string;
        itemId?: string;
      }[] = [];
      for (const lead of leads) {
        const base = {
          origem: "imobiliaria" as const,
          referenciaId: lead.id,
          responsavelId: lead.responsavelId,
          pessoaId: null,
          criadaEm: new Date(lead.criadoEm).toISOString(),
          versaoOrigem: new Date(lead.atualizadoEm).toISOString(),
        };
        if (lead.status === "novo") acoes.push({ ...base, classe: "primeiro_contato" });
        if (lead.status === "visita_agendada") acoes.push({ ...base, classe: "confirmar_visita" });
        if (lead.status === "proposta") acoes.push({ ...base, classe: "revisar_proposta" });
        if (lead.tipo === "encomenda" && lead.encomenda)
          for (const imovel of imoveis.filter((i) => atendeFiltros(i, lead.encomenda!)))
            acoes.push({
              ...base,
              classe: "encomenda",
              itemId: imovel.id,
              versaoOrigem: `${base.versaoOrigem}:${new Date(imovel.atualizadoEm).toISOString()}`,
            });
      }
      return acoes;
    },
  };

  const routerImobiliaria = router({ publico, admin });

  const modulo = definirModulo({
    nome: "imobiliaria",
    versao: "0.1.0",
    descricao: "Site da imobiliária, acervo de imóveis, pedidos de visita e proposta, feed para portais.",
    dependeDe: [],
    permissoes: [
      "imobiliaria.ler",
      "imobiliaria.imovel.gravar",
      "imobiliaria.midia.publicar",
      "imobiliaria.imovel.publicar",
      "imobiliaria.lead.ler",
      "imobiliaria.lead.gravar",
    ],
    eventosPublicados: Object.values(EVENTOS_IMOBILIARIA),
    router: routerImobiliaria,
    ferramentas,
    iniciar(deps) {
      eventos = deps.eventos;
      deps.servicos.registrar("imobiliaria.comercial", comercial);
    },
  });

  /** Rotas fora do tRPC: feed dos portais e sitemap. */
  const http = {
    async reconciliarLeads(tenantId: string, empresaId: string) {
      let recebidos = 0;
      for (const lead of await repo.listarLeads(tenantId, empresaId)) {
        if (!eventos) throw new Error("Barramento não inicializado.");
        const dados = {
          leadId: lead.id,
          empresaId: lead.empresaId,
          tipo: lead.tipo,
          imovelId: lead.imovelId,
          imovelCodigo: lead.imovelCodigo,
          nome: lead.nome,
          telefone: lead.telefone,
          email: lead.email,
          consentimentoGrupo: lead.consentimentoGrupo,
          origem: lead.origem,
        };
        const idEvento = `reconciliar-lead-${lead.id}-${lead.atualizadoEm.toISOString()}`;
        await eventos.publicar(EVENTOS_IMOBILIARIA.leadRecebido, tenantId, dados, { id: idEvento });
        recebidos++;
      }
      return { recebidos, contatosEnviados: 0 };
    },
    async feedVrsync(chaveSite: string, token: string | undefined): Promise<string | null> {
      const s = await repo.resolverSite(chaveSite);
      if (!s?.tokenFeed || token !== s.tokenFeed) return null;
      return gerarFeedVrsync(s, await repo.listarImoveis(s.tenantId, s.empresaId, STATUS_VISIVEIS), agora());
    },
    async feedOpennavent(chaveSite: string, token: string | undefined): Promise<string | null> {
      const s = await repo.resolverSite(chaveSite);
      if (!s?.tokenFeed || token !== s.tokenFeed) return null;
      return gerarFeedOpennavent(s, await repo.listarImoveis(s.tenantId, s.empresaId, STATUS_VISIVEIS), agora());
    },
    /** Chamado pelo agendador (Cloud Scheduler) com token próprio; ver servidor.ts. */
    async rodarAgentes(chaveSite: string) {
      const s = await repo.resolverSite(chaveSite);
      return s ? plataforma.executarAgendado(s) : null;
    },
    async sitemap(chaveOuHost: string, origemCanonica?: string): Promise<string | null> {
      const s = await repo.resolverSite(chaveOuHost);
      if (!s) return null;
      const base = (origemCanonica ?? s.urlPublica).replace(/\/$/, "");
      const imoveis = await repo.listarImoveis(s.tenantId, s.empresaId, STATUS_VISIVEIS);
      const urls = [
        `${base}/`,
        `${base}/imoveis?finalidade=venda`,
        `${base}/imoveis?finalidade=aluguel`,
        `${base}/financiamento`,
        `${base}/descobrir`,
        `${base}/anunciar`,
        `${base}/encomendar`,
        `${base}/a-imobiliaria`,
        ...imoveis.map((i) => `${base}/imovel/${i.slug}`),
      ];
      return [
        '<?xml version="1.0" encoding="UTF-8"?>',
        '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
        ...urls.map((u) => `  <url><loc>${u.replace(/&/g, "&amp;")}</loc></url>`),
        "</urlset>",
        "",
      ].join("\n");
    },
  };

  return {
    modulo,
    router: routerImobiliaria,
    comercial,
    http,
    repositorio: repo,
    definirValidadorResponsavel: (validar: NonNullable<OpcoesModuloImobiliaria["validarResponsavel"]>) => {
      validarResponsavel = validar;
    },
  };
}

export * from "./controle-chaves.ts";
export { correspondeOferta, type OfertaComparavel } from "./correspondencias.ts";
export * from "./crm-metadados.ts";
export * from "./dimob.ts";
export * from "./extrator-matricula-ia.ts";
export * from "./imobiliaria-avancada.ts";
export * from "./matchmaking-ia.ts";
export * from "./opennavent.ts";
export * from "./radar-prospeccao-clientes.ts";
export * from "./roleta-preditiva.ts";
export * from "./termo-visita.ts";
export * from "./vistoria-locacao.ts";
