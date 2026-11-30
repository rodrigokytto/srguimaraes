import { normalizarEmail, normalizarTelefoneBR } from "@plataforma/mod-pessoas";
import { podeVerAgendaEquipe, procedimentoComPermissao, router } from "@plataforma/modulo-sdk";
import { TRPCError } from "@trpc/server";
import { z } from "zod";
import { protegerAgenda } from "./agenda.ts";
import {
  AGENTES,
  type AgenteId,
  BASE_TECNICA,
  CATALOGO_AGENTES,
  type ConfigAgentes,
  type ExecucaoAgente,
  FICHAS_AUTONOMIA,
  normalizarConfig,
  rodarAgente,
  type SugestaoAgente,
  textoSeguroParaPublicar,
} from "./agentes.ts";
import { prepararAtendimento } from "./atendimento-contextual.ts";
import { type AlteracaoSugestao, assinaturaImovel } from "./decisao-atomica.ts";
import { priorizarPedidos } from "./decisoes.ts";
import { montarGrafo } from "./grafo.ts";
import {
  funilSite,
  problemasAcervo,
  processosImobiliaria,
  procuraOferta,
  resumoAcervo,
  situacaoPortais,
} from "./inteligencia.ts";
import { type HistoricoVendasMapa, mapaTerritorialSite } from "./mapa-site.ts";
import {
  diagnosticarEstoque,
  fontesConferencia,
  lerArquivoEstoque,
  medirPedidos,
  orientarCaptacao,
  reconciliarEstoque,
} from "./operacao-confiavel.ts";
import { periodoMapa } from "./periodo-mapa.ts";
import { CIDADES_RADAR, radarDemanda } from "./radar-demanda.ts";
import type { RepositorioImobiliaria } from "./repositorio.ts";
import { finalidade, type Imovel, type Lead, type SiteImobiliaria, STATUS_VISIVEIS, tipoImovel } from "./tipos.ts";
import { anonimizarPedido, exportacaoTitular, motivoGuardaLegal, pedidosDoTitular, pseudonimo } from "./titular.ts";

export interface DepsPlataforma {
  repo: RepositorioImobiliaria;
  historicoVendas?: (tenant: string, empresa: string) => Promise<HistoricoVendasMapa>;
  agora: () => Date;
  gerarId: () => string;
  siteDoTenant: (chave: string, tenantId: string) => Promise<SiteImobiliaria>;
  /** Grava o imóvel alterado (mesmas regras do painel). */
  gravarImovel: (site: SiteImobiliaria, imovel: Imovel) => Promise<Imovel>;
  redigir?: (tenantId: string, prompt: string) => Promise<string>;
  /** Intervalo mínimo entre rodadas automáticas dos agentes. */
  intervaloAgentesMs?: number;
}

const DIA = 86_400_000;
const entradaSite = z.object({ site: z.string().min(2).max(120) });
const agenteId = z.enum(AGENTES);

const PRIORIDADE: Record<SugestaoAgente["tipo"], number> = {
  alerta: 0,
  responder: 1,
  encomenda: 2,
  descricao: 3,
  preco: 4,
  tarefa: 5,
};

const NOMES: Record<AgenteId, string> = Object.fromEntries(CATALOGO_AGENTES.map((a) => [a.id, a.nome])) as Record<
  AgenteId,
  string
>;

/** Telas "Hoje", "Site e portais" e "Agentes e processos" da plataforma, com dados reais da imobiliária. */
export function criarRouterPlataforma(d: DepsPlataforma) {
  const rodando = new Map<string, Promise<ExecucaoAgente[]>>();

  async function config(s: SiteImobiliaria): Promise<ConfigAgentes> {
    return normalizarConfig((await d.repo.obterConfigAgentes(s.tenantId, s.empresaId)) as Record<string, unknown>);
  }

  async function auditar(s: SiteImobiliaria, acao: string, alvo: string, detalhe: string, usuario: string) {
    await d.repo.registrarAuditoria({
      id: d.gerarId(),
      tenantId: s.tenantId,
      empresaId: s.empresaId,
      acao,
      alvo,
      detalhe,
      usuario,
      criadoEm: d.agora(),
    });
  }

  /** O modo automático só age dentro da alçada de cada agente (FICHAS_AUTONOMIA). */
  function podeAplicarSozinho(cfg: ConfigAgentes, sug: SugestaoAgente): boolean {
    if (cfg[sug.agente].modo !== "automatico" || !FICHAS_AUTONOMIA[sug.agente].permitido) return false;
    if (sug.agente === "redator")
      return sug.tipo === "descricao" && textoSeguroParaPublicar(sug.proposta.descricao ?? "");
    if (sug.agente === "revisor" || sug.agente === "captador") return sug.tipo === "tarefa";
    return false;
  }

  /** Roda os agentes (todos os ligados, ou só um). Uma rodada por empresa de cada vez. */
  async function executar(s: SiteImobiliaria, apenas?: AgenteId): Promise<ExecucaoAgente[]> {
    const chave = `${s.tenantId}:${s.empresaId}`;
    const emAndamento = rodando.get(chave);
    if (emAndamento) return emAndamento;
    const tarefa = (async () => {
      const cfg = await config(s);
      const alvos = apenas ? [apenas] : AGENTES.filter((a) => cfg[a].ligado);
      const imoveis = await d.repo.listarImoveis(s.tenantId, s.empresaId);
      const leads = await d.repo.listarLeads(s.tenantId, s.empresaId);
      const jaSugeridas = await d.repo.chavesSugeridas(s.tenantId, s.empresaId);
      const buscas = await d.repo.listarBuscas(s.tenantId, s.empresaId, new Date(d.agora().getTime() - 30 * DIA));
      const execucoes: ExecucaoAgente[] = [];
      for (const agente of alvos) {
        const inicio = d.agora();
        let novas = 0;
        let automaticas = 0;
        let erro: string | null = null;
        try {
          const rascunhos = await rodarAgente(agente, {
            site: s,
            imoveis,
            leads,
            agora: inicio,
            jaSugeridas,
            buscas,
            redigir: d.redigir ? (prompt) => d.redigir!(s.tenantId, prompt) : undefined,
          });
          for (const r of rascunhos) {
            const sug: SugestaoAgente = {
              ...r,
              proposta: {
                ...r.proposta,
                ...(r.imovelId
                  ? {
                      assinaturaOrigem: assinaturaImovel(imoveis.find((i) => i.id === r.imovelId)!),
                      ...(r.tipo === "descricao"
                        ? { anterior: imoveis.find((i) => i.id === r.imovelId)!.descricao ?? "" }
                        : {}),
                    }
                  : {}),
              },
              id: d.gerarId(),
              tenantId: s.tenantId,
              empresaId: s.empresaId,
              status: "pendente",
              criadoEm: d.agora(),
              decididoEm: null,
              decididoPor: null,
            };
            for (const c of r.chave.split("|")) jaSugeridas.add(c);
            await d.repo.salvarSugestao(sug);
            if (podeAplicarSozinho(cfg, sug)) {
              try {
                await decidirSugestao(s, sug, "aprovar", {}, `automático (${NOMES[agente]})`, false, true);
                automaticas++;
              } catch {
                // Conflito ou validação mantém a sugestão pendente para revisão.
              }
            }
          }
          novas = rascunhos.length;
        } catch (e) {
          erro = e instanceof Error ? e.message : String(e);
        }
        const execucao: ExecucaoAgente = {
          id: d.gerarId(),
          tenantId: s.tenantId,
          empresaId: s.empresaId,
          agente,
          inicio,
          fim: d.agora(),
          novas,
          resumo: erro
            ? "Parou com erro"
            : novas
              ? `${novas} ${novas === 1 ? "sugestão nova" : "sugestões novas"}${automaticas ? `, ${automaticas} aplicadas sozinho` : ""}`
              : "Nada novo",
          erro,
        };
        await d.repo.salvarExecucao(execucao);
        execucoes.push(execucao);
      }
      return execucoes;
    })().finally(() => rodando.delete(chave));
    rodando.set(chave, tarefa);
    return tarefa;
  }

  async function decidirSugestao(
    s: SiteImobiliaria,
    sug: SugestaoAgente,
    decisao: "aprovar" | "recusar",
    edicao: { descricao?: string; precoVenda?: number },
    usuario: string,
    desfazer = false,
    automatica = false,
  ): Promise<SugestaoAgente> {
    const momento = d.agora();
    let mudanca: AlteracaoSugestao | undefined;
    const proposta = { ...sug.proposta };
    if (desfazer || (decisao === "aprovar" && (sug.tipo === "descricao" || sug.tipo === "preco"))) {
      const imovel = sug.imovelId ? await d.repo.obterImovel(s.tenantId, sug.imovelId) : null;
      if (!imovel || imovel.empresaId !== s.empresaId)
        throw new TRPCError({ code: "NOT_FOUND", message: "O imóvel não está disponível." });
      const assinatura = desfazer ? proposta.assinaturaAplicada : proposta.assinaturaOrigem;
      if (!assinatura || assinatura !== assinaturaImovel(imovel))
        throw new TRPCError({
          code: "CONFLICT",
          message: "O anúncio mudou ou a sugestão é de uma versão antiga. Gere uma nova revisão antes de publicar.",
        });
      mudanca = { id: imovel.id, assinatura };
      if (sug.tipo === "descricao") {
        const texto = (desfazer ? proposta.anterior : (edicao.descricao ?? proposta.descricao))?.trim() ?? "";
        if (texto.length < 60)
          throw new TRPCError({ code: "BAD_REQUEST", message: "A descrição precisa de pelo menos 60 caracteres." });
        mudanca.descricao = texto.slice(0, 6000);
        if (!desfazer) proposta.descricao = mudanca.descricao;
      } else {
        const preco = edicao.precoVenda ?? proposta.precoVenda;
        if (!preco || preco <= 0) throw new TRPCError({ code: "BAD_REQUEST", message: "Informe o novo preço." });
        mudanca.precoVenda = preco;
        proposta.precoVenda = preco;
      }
    }
    const decidida = await d.repo.confirmarDecisao(
      {
        ...sug,
        proposta,
        status: decisao === "aprovar" ? "aprovada" : "recusada",
        decididoEm: momento,
        decididoPor: usuario,
      },
      desfazer ? "aprovada" : "pendente",
      mudanca,
    );
    if (!decidida)
      throw new TRPCError({
        code: "CONFLICT",
        message: "Esta sugestão já foi decidida ou o anúncio mudou. Atualize a lista.",
      });
    if (decisao === "aprovar" && (sug.tipo === "responder" || sug.tipo === "encomenda"))
      await auditar(
        s,
        "mensagem.rascunho_aprovado",
        sug.id,
        "Texto revisado pela equipe; envio não confirmado.",
        usuario,
      );
    else if (sug.tipo === "alerta" && sug.leadId)
      await auditar(
        s,
        decisao === "aprovar" ? "pld.comunicar" : "pld.sem_indicio",
        sug.leadId,
        decisao === "aprovar"
          ? "Decisão humana de comunicação registrada; transmissão não confirmada."
          : "Análise humana sem indício registrada.",
        usuario,
      );
    else
      await auditar(
        s,
        automatica
          ? "agente.automatico"
          : desfazer
            ? "agente.desfeito"
            : `agente.${decisao === "aprovar" ? "aprovado" : "recusado"}`,
        sug.id,
        "Revisão da sugestão registrada.",
        usuario,
      );
    return decidida;
  }

  const resumoPedidos = (leads: Lead[], agora: Date) => {
    const novos = leads.filter((l) => l.status === "novo");
    return {
      novos: novos.length,
      esperandoMaisDe2h: novos.filter((l) => agora.getTime() - l.criadoEm.getTime() > 2 * 3_600_000).length,
      ultimos30Dias: leads.filter((l) => agora.getTime() - l.criadoEm.getTime() <= 30 * DIA).length,
      ganhos30Dias: leads.filter((l) => l.status === "ganho" && agora.getTime() - l.atualizadoEm.getTime() <= 30 * DIA)
        .length,
    };
  };

  const fichaAgentes = async (s: SiteImobiliaria) => {
    const cfg = await config(s);
    const execucoes = await d.repo.listarExecucoes(s.tenantId, s.empresaId, 200);
    const sugestoes = await d.repo.listarSugestoes(s.tenantId, s.empresaId);
    return CATALOGO_AGENTES.map((a) => {
      const minhas = sugestoes.filter((x) => x.agente === a.id);
      return {
        ...a,
        ligado: cfg[a.id].ligado,
        modo: cfg[a.id].modo,
        autonomia: FICHAS_AUTONOMIA[a.id],
        pendentes: minhas.filter((x) => x.status === "pendente").length,
        aprovadas: minhas.filter((x) => x.status === "aprovada").length,
        recusadas: minhas.filter((x) => x.status === "recusada").length,
        historico: execucoes.filter((e) => e.agente === a.id).slice(0, 6),
      };
    });
  };

  const prioridadesVisiveis = (
    leads: Parameters<typeof priorizarPedidos>[0],
    escopo: Parameters<typeof priorizarPedidos>[1],
    ctx: { usuarioId: string | null; permissoes: ReadonlySet<string> },
  ) => {
    const equipe = podeVerAgendaEquipe(ctx.permissoes);
    return priorizarPedidos(
      leads.map((lead) => protegerAgenda(lead, ctx.usuarioId, equipe)),
      escopo,
    );
  };

  const rotas = router({
    contextoPedido: procedimentoComPermissao("imobiliaria.lead.ler")
      .input(entradaSite.extend({ id: z.string().uuid() }))
      .query(async ({ ctx, input }) => {
        const s = await d.siteDoTenant(input.site, ctx.tenantId);
        const pedido = await d.repo.obterLead(s.tenantId, input.id);
        if (!pedido || pedido.empresaId !== s.empresaId)
          throw new TRPCError({ code: "NOT_FOUND", message: "Pedido não encontrado." });
        const [leads, imoveis] = await Promise.all([
          d.repo.listarLeads(s.tenantId, s.empresaId),
          d.repo.listarImoveis(s.tenantId, s.empresaId),
        ]);
        return prepararAtendimento(pedido, leads, imoveis, d.agora());
      }),

    hoje: procedimentoComPermissao("imobiliaria.ler")
      .input(entradaSite)
      .query(async ({ ctx, input }) => {
        const s = await d.siteDoTenant(input.site, ctx.tenantId);
        const agora = d.agora();
        const imoveis = await d.repo.listarImoveis(s.tenantId, s.empresaId);
        const leads = await d.repo.listarLeads(s.tenantId, s.empresaId);
        const pendentes = await d.repo.listarSugestoes(s.tenantId, s.empresaId, { status: ["pendente"] });
        const ontem = new Date(agora.getTime() - DIA);
        const buscas = await d.repo.listarBuscas(s.tenantId, s.empresaId, ontem);
        const execucoes = await d.repo.listarExecucoes(s.tenantId, s.empresaId, 20);
        const resumo = resumoAcervo(imoveis);
        const problemas = problemasAcervo(imoveis, agora);
        const procura = procuraOferta(
          await d.repo.listarBuscas(s.tenantId, s.empresaId, new Date(agora.getTime() - 30 * DIA)),
          imoveis,
          30,
        );

        const mudou: { quando: Date; texto: string; tipo: "imovel" | "pedido" | "agente" | "busca" }[] = [];
        for (const i of imoveis) {
          if (i.publicadoEm && i.publicadoEm >= ontem)
            mudou.push({ quando: i.publicadoEm, texto: `${i.codigo} publicado: ${i.titulo}`, tipo: "imovel" });
          else if (i.atualizadoEm >= ontem && i.atualizadoEm > i.criadoEm)
            mudou.push({ quando: i.atualizadoEm, texto: `${i.codigo} alterado (${i.status})`, tipo: "imovel" });
        }
        for (const l of leads)
          if (l.criadoEm >= ontem)
            mudou.push({
              quando: l.criadoEm,
              texto: `Pedido de ${l.tipo} ${l.imovelCodigo ? `no ${l.imovelCodigo}` : ""} (${l.protocolo})`.replace(
                "  ",
                " ",
              ),
              tipo: "pedido",
            });
        for (const e of execucoes)
          if (e.inicio >= ontem && e.novas)
            mudou.push({ quando: e.inicio, texto: `${NOMES[e.agente]}: ${e.resumo}`, tipo: "agente" });
        if (buscas.length)
          mudou.push({
            quando: agora,
            texto: `${buscas.length} ${buscas.length === 1 ? "busca" : "buscas"} no site nas últimas 24 h (${buscas.filter((b) => b.total === 0).length} sem resultado)`,
            tipo: "busca",
          });

        const cfg = await config(s);
        return {
          empresa: s.marca.nome,
          decisoes:
            ctx.permissoes.has("*") || ctx.permissoes.has("imobiliaria.lead.ler")
              ? prioridadesVisiveis(leads, { tenantId: s.tenantId, empresaId: s.empresaId, agora }, ctx)
              : null,
          acervo: {
            total: resumo.total,
            conciliacao: resumo.conciliacao,
            venda: resumo.venda,
            aluguel: resumo.aluguel,
            valorAnunciado: resumo.valorAnunciado,
            bairros: resumo.bairros,
            abaixoDoBairro: resumo.abaixoDoBairro,
          },
          pedidos: resumoPedidos(leads, agora),
          agentes: {
            ligados: AGENTES.filter((a) => cfg[a].ligado).length,
            automaticos: AGENTES.filter((a) => cfg[a].ligado && cfg[a].modo === "automatico").length,
            total: AGENTES.length,
            pendentes: pendentes.length,
            ultimaRodada: execucoes[0]?.inicio ?? null,
          },
          // Primeiro quem tem cliente esperando, depois o que muda o site.
          fila: [...pendentes]
            .sort((a, b) => PRIORIDADE[a.tipo] - PRIORIDADE[b.tipo] || b.criadoEm.getTime() - a.criadoEm.getTime())
            .slice(0, 8),
          processos: processosImobiliaria(leads, agora),
          problemas: problemas.filter((p) => p.quantidade > 0).map(({ exemplos: _e, ...p }) => p),
          faltaOferta: procura.filter((p) => p.situacao !== "boa").slice(0, 4),
          mudou: mudou.sort((a, b) => b.quando.getTime() - a.quando.getTime()).slice(0, 12),
        };
      }),

    mapaSite: procedimentoComPermissao("imobiliaria.ler")
      .input(
        entradaSite
          .extend({
            dias: z.number().int().min(1).max(180).default(30),
            finalidade: finalidade.optional(),
            tipo: tipoImovel.optional(),
            tipos: z.array(tipoImovel).max(13).optional(),
            inicio: z.string().max(10).optional(),
            fim: z.string().max(10).optional(),
            precoMin: z.number().nonnegative().optional(),
            precoMax: z.number().nonnegative().optional(),
            quartosMin: z.number().int().min(0).max(50).optional(),
          })
          .refine(
            (i) => !(i.precoMin !== undefined || i.precoMax !== undefined) || !!i.finalidade,
            "Selecione venda ou locação para filtrar por preço.",
          )
          .refine(
            (i) => i.precoMin === undefined || i.precoMax === undefined || i.precoMin <= i.precoMax,
            "O preço mínimo deve ser menor ou igual ao máximo.",
          ),
      )
      .query(async ({ ctx, input }) => {
        const s = await d.siteDoTenant(input.site, ctx.tenantId);
        const agora = d.agora();
        let periodo: ReturnType<typeof periodoMapa>;
        try {
          periodo = periodoMapa(input, agora);
        } catch (erro) {
          throw new TRPCError({
            code: "BAD_REQUEST",
            message: erro instanceof Error ? erro.message : "Período inválido.",
          });
        }
        const podePedidos = ctx.permissoes.has("*") || ctx.permissoes.has("imobiliaria.lead.ler");
        const podeVendas = ctx.permissoes.has("*") || ctx.permissoes.has("dados.ler");
        const podeValores = ctx.permissoes.has("*") || ctx.permissoes.has("portal.financeiro");
        let historicoEstado = !podeVendas ? "sem_permissao" : !d.historicoVendas ? "nao_configurado" : "disponivel";
        const [imoveis, buscas, leads, historico] = await Promise.all([
          d.repo.listarImoveis(s.tenantId, s.empresaId),
          d.repo.listarBuscas(s.tenantId, s.empresaId, periodo.consultarDesde),
          podePedidos ? d.repo.listarLeads(s.tenantId, s.empresaId, { desde: periodo.inicio }) : Promise.resolve(null),
          podeVendas && d.historicoVendas
            ? d.historicoVendas(s.tenantId, s.empresaId).catch(() => {
                historicoEstado = "indisponivel";
                return null;
              })
            : Promise.resolve(null),
        ]);
        return {
          historicoEstado,
          ...mapaTerritorialSite({
            historico,
            valoresVendasDisponiveis: podeValores,
            tenantId: s.tenantId,
            empresaId: s.empresaId,
            agora,
            dias: input.dias,
            finalidade: input.finalidade,
            tipo: input.tipo,
            tipos: input.tipos,
            inicio: periodo.inicio,
            fim: periodo.fim,
            precoMin: input.precoMin,
            precoMax: input.precoMax,
            quartosMin: input.quartosMin,
            imoveis,
            buscas,
            leads,
          }),
        };
      }),

    site: procedimentoComPermissao("imobiliaria.ler")
      .input(entradaSite.extend({ dias: z.number().int().min(1).max(180).default(30) }))
      .query(async ({ ctx, input }) => {
        const s = await d.siteDoTenant(input.site, ctx.tenantId);
        const agora = d.agora();
        const desde = new Date(agora.getTime() - input.dias * DIA);
        const imoveis = await d.repo.listarImoveis(s.tenantId, s.empresaId);
        const buscas = await d.repo.listarBuscas(s.tenantId, s.empresaId, desde);
        const leads = await d.repo.listarLeads(s.tenantId, s.empresaId, { desde });
        const visualizacoes = imoveis
          .filter((i) => STATUS_VISIVEIS.includes(i.status))
          .reduce((a, i) => a + i.visualizacoes, 0);
        return {
          urlPublica: s.urlPublica,
          dias: input.dias,
          periodo: { desde: desde.toISOString(), ate: agora.toISOString(), criterio: "janela_movel" as const },
          consultadoEm: agora.toISOString(),
          resumo: resumoAcervo(imoveis),
          problemas: problemasAcervo(imoveis, agora),
          procura: procuraOferta(buscas, imoveis),
          buscas: {
            total: buscas.length,
            semResultado: buscas.filter((b) => b.total === 0).length,
            escritas: buscas.filter((b) => b.texto).length,
          },
          funil: funilSite(buscas, visualizacoes, leads),
          portais: {
            ...situacaoPortais(imoveis),
            feed: `${s.urlPublica.replace(/\/$/, "")}/imobiliaria/${s.chave}/vrsync.xml`,
            temToken: !!s.tokenFeed,
          },
          maisVistos: imoveis
            .filter((i) => STATUS_VISIVEIS.includes(i.status) && i.visualizacoes > 0)
            .sort((a, b) => b.visualizacoes - a.visualizacoes)
            .slice(0, 8)
            .map((i) => ({
              id: i.id,
              codigo: i.codigo,
              titulo: i.titulo,
              visualizacoes: i.visualizacoes,
              pedidos: leads.filter((l) => l.imovelId === i.id).length,
            })),
        };
      }),

    agentes: router({
      listar: procedimentoComPermissao("imobiliaria.ler")
        .input(entradaSite)
        .query(async ({ ctx, input }) => {
          const s = await d.siteDoTenant(input.site, ctx.tenantId);
          return {
            agentes: await fichaAgentes(s),
            processos: processosImobiliaria(await d.repo.listarLeads(s.tenantId, s.empresaId), d.agora()),
            base: BASE_TECNICA,
            iaLigada: !!d.redigir,
          };
        }),

      alternar: procedimentoComPermissao("imobiliaria.imovel.gravar")
        .input(
          entradaSite.extend({
            agente: agenteId,
            ligado: z.boolean().optional(),
            modo: z.enum(["sugerir", "automatico"]).optional(),
          }),
        )
        .mutation(async ({ ctx, input }) => {
          const s = await d.siteDoTenant(input.site, ctx.tenantId);
          if (input.modo === "automatico" && !FICHAS_AUTONOMIA[input.agente].permitido) {
            throw new TRPCError({ code: "BAD_REQUEST", message: FICHAS_AUTONOMIA[input.agente].regra });
          }
          const atual = await config(s);
          const novo: ConfigAgentes = {
            ...atual,
            [input.agente]: {
              ligado: input.ligado ?? atual[input.agente].ligado,
              modo: input.modo ?? atual[input.agente].modo,
            },
          };
          await d.repo.salvarConfigAgentes(s.tenantId, s.empresaId, novo);
          await auditar(
            s,
            "agente.configuracao",
            input.agente,
            `${NOMES[input.agente]}: ${novo[input.agente].ligado ? "ligado" : "pausado"}, modo ${novo[input.agente].modo}`,
            ctx.usuarioId ?? "equipe",
          );
          return novo;
        }),

      executar: procedimentoComPermissao("imobiliaria.imovel.gravar")
        .input(entradaSite.extend({ agente: agenteId.optional() }))
        .mutation(async ({ ctx, input }) => executar(await d.siteDoTenant(input.site, ctx.tenantId), input.agente)),
    }),

    sugestoes: router({
      listar: procedimentoComPermissao("imobiliaria.ler")
        .input(
          entradaSite.extend({
            status: z.array(z.enum(["pendente", "aprovada", "recusada"])).optional(),
            agente: agenteId.optional(),
          }),
        )
        .query(async ({ ctx, input }) => {
          const s = await d.siteDoTenant(input.site, ctx.tenantId);
          return (
            await d.repo.listarSugestoes(s.tenantId, s.empresaId, {
              status: input.status,
              agente: input.agente ? [input.agente] : undefined,
            })
          ).slice(0, 200);
        }),

      decidir: procedimentoComPermissao("imobiliaria.imovel.gravar")
        .input(
          entradaSite.extend({
            id: z.string().uuid(),
            decisao: z.enum(["aprovar", "recusar"]),
            descricao: z.string().max(6000).optional(),
            precoVenda: z.number().positive().optional(),
          }),
        )
        .mutation(async ({ ctx, input }) => {
          const s = await d.siteDoTenant(input.site, ctx.tenantId);
          const sug = await d.repo.obterSugestao(s.tenantId, input.id);
          if (!sug || sug.empresaId !== s.empresaId)
            throw new TRPCError({ code: "NOT_FOUND", message: "Sugestão não encontrada." });
          if (sug.status !== "pendente")
            throw new TRPCError({ code: "PRECONDITION_FAILED", message: "Esta sugestão já foi decidida." });
          return decidirSugestao(s, sug, input.decisao, input, ctx.usuarioId ?? "equipe");
        }),

      /**
       * Aprovar ou recusar várias sugestões de uma vez (sem edição de texto ou preço): cada uma passa pela mesma
       * regra de `decidir` e ganha a própria linha de auditoria. A falha de uma não desfaz as outras.
       */
      decidirLote: procedimentoComPermissao("imobiliaria.imovel.gravar")
        .input(
          entradaSite.extend({
            ids: z.array(z.string().uuid()).min(1).max(100),
            decisao: z.enum(["aprovar", "recusar"]),
          }),
        )
        .mutation(async ({ ctx, input }) => {
          const s = await d.siteDoTenant(input.site, ctx.tenantId);
          const resultados: { id: string; ok: boolean; status?: SugestaoAgente["status"]; erro?: string }[] = [];
          for (const id of [...new Set(input.ids)]) {
            try {
              const sug = await d.repo.obterSugestao(s.tenantId, id);
              if (!sug || sug.empresaId !== s.empresaId) throw new Error("Sugestão não encontrada.");
              if (sug.status !== "pendente") throw new Error("Esta sugestão já foi decidida.");
              const decidida = await decidirSugestao(s, sug, input.decisao, {}, ctx.usuarioId ?? "equipe");
              resultados.push({ id, ok: true, status: decidida.status });
            } catch (e) {
              resultados.push({ id, ok: false, erro: e instanceof Error ? e.message : String(e) });
            }
          }
          return {
            decididas: resultados.filter((r) => r.ok).length,
            falhas: resultados.filter((r) => !r.ok).length,
            resultados,
          };
        }),

      /** Volta o texto anterior de uma descrição aprovada (inclusive as aplicadas sozinho). */
      desfazer: procedimentoComPermissao("imobiliaria.imovel.gravar")
        .input(entradaSite.extend({ id: z.string().uuid() }))
        .mutation(async ({ ctx, input }) => {
          const s = await d.siteDoTenant(input.site, ctx.tenantId);
          const sug = await d.repo.obterSugestao(s.tenantId, input.id);
          if (!sug || sug.empresaId !== s.empresaId)
            throw new TRPCError({ code: "NOT_FOUND", message: "Sugestão não encontrada." });
          if (
            sug.status !== "aprovada" ||
            sug.tipo !== "descricao" ||
            sug.proposta.anterior === undefined ||
            !sug.imovelId
          ) {
            throw new TRPCError({
              code: "PRECONDITION_FAILED",
              message: "Só dá para desfazer uma descrição aprovada.",
            });
          }
          return decidirSugestao(s, sug, "recusar", {}, ctx.usuarioId ?? "equipe", true);
        }),
    }),

    pendenciasHoje: procedimentoComPermissao("imobiliaria.ler")
      .input(entradaSite)
      .query(async ({ ctx, input }) => {
        const site = await d.siteDoTenant(input.site, ctx.tenantId),
          agora = d.agora();
        const podePedidos = ctx.permissoes.has("*") || ctx.permissoes.has("imobiliaria.lead.ler");
        const [imoveis, auditoria, leads] = await Promise.all([
          d.repo.listarImoveis(site.tenantId, site.empresaId),
          d.repo.listarAuditoria(site.tenantId, site.empresaId, 20000),
          podePedidos ? d.repo.listarLeads(site.tenantId, site.empresaId) : Promise.resolve([]),
        ]);
        const estoque = diagnosticarEstoque({ site, imoveis, auditoria, agora });
        return {
          calculadoEm: agora,
          estoque: {
            ...estoque,
            itens: estoque.itens.slice(0, 1000),
            historicoLimitado: auditoria.length >= 20000,
            limiteItens: 1000,
          },
          pedidos: podePedidos
            ? prioridadesVisiveis(leads, { tenantId: site.tenantId, empresaId: site.empresaId, agora }, ctx)
            : null,
        };
      }),
    operacao: procedimentoComPermissao("imobiliaria.ler")
      .input(entradaSite.extend({ dias: z.number().int().min(7).max(90).default(30) }))
      .query(async ({ ctx, input }) => {
        const s = await d.siteDoTenant(input.site, ctx.tenantId),
          agora = d.agora();
        const permitePedidos = ctx.permissoes.has("*") || ctx.permissoes.has("imobiliaria.lead.ler");
        const [imoveis, auditoria, buscas, leads] = await Promise.all([
          d.repo.listarImoveis(s.tenantId, s.empresaId),
          d.repo.listarAuditoria(s.tenantId, s.empresaId, 20000),
          d.repo.listarBuscas(s.tenantId, s.empresaId, new Date(+agora - input.dias * 2 * DIA)),
          permitePedidos ? d.repo.listarLeads(s.tenantId, s.empresaId) : Promise.resolve([]),
        ]);
        const estoque = diagnosticarEstoque({ site: s, imoveis, auditoria, agora });
        const confirmados = new Set(
          estoque.itens.filter((i) => i.conferencia.estado === "recente" && i.status === "publicado").map((i) => i.id),
        );
        const radar = radarDemanda({ site: s, imoveis, buscas, leads, agora, dias: input.dias });
        // A lista de exemplos do radar é limitada; a contagem confirmada usa toda a oferta do escopo.
        const confirmado = imoveis.filter((i) => confirmados.has(i.id));
        const radarConfirmado = radarDemanda({ site: s, imoveis: confirmado, buscas, leads, agora, dias: input.dias });
        return {
          empresaId: s.empresaId,
          calculadoEm: agora,
          estoque: {
            ...estoque,
            itens: estoque.itens.slice(0, 1000),
            limiteItens: 1000,
            historicoLimitado: auditoria.length >= 20000,
          },
          captacao: radar.segmentos
            .filter((s) => s.buscas + s.encomendasAbertas > 0)
            .slice(0, 30)
            .map((s) => {
              const ofertaConfirmada = radarConfirmado.segmentos.find((x) => x.id === s.id)?.oferta ?? 0;
              return { ...s, ofertaConfirmada, orientacao: orientarCaptacao({ ...s, ofertaConfirmada }) };
            }),
          pedidos: permitePedidos ? medirPedidos({ site: s, agora, dias: input.dias, leads }) : null,
          acoes: permitePedidos
            ? prioridadesVisiveis(leads, { tenantId: s.tenantId, empresaId: s.empresaId, agora }, ctx)
            : null,
          permitePedidos,
        };
      }),
    conferirEstoque: procedimentoComPermissao("imobiliaria.imovel.gravar")
      .input(
        entradaSite.extend({
          id: z.string().uuid(),
          assinatura: z.string().regex(/^[a-f0-9]{64}$/),
          fonte: fontesConferencia,
          conferido: z.literal(true),
        }),
      )
      .mutation(async ({ ctx, input }) => {
        const s = await d.siteDoTenant(input.site, ctx.tenantId),
          i = await d.repo.obterImovel(s.tenantId, input.id);
        if (!i || i.empresaId !== s.empresaId)
          throw new TRPCError({ code: "NOT_FOUND", message: "Imóvel não encontrado." });
        if (!["publicado", "reservado"].includes(i.status))
          throw new TRPCError({
            code: "PRECONDITION_FAILED",
            message: "Confira o estado atual do imóvel antes de registrar disponibilidade.",
          });
        if (assinaturaImovel(i) !== input.assinatura)
          throw new TRPCError({ code: "CONFLICT", message: "O imóvel mudou. Atualize a leitura e confira novamente." });
        const em = d.agora();
        await d.repo.registrarAuditoria({
          id: d.gerarId(),
          tenantId: s.tenantId,
          empresaId: s.empresaId,
          acao: "estoque.conferido",
          alvo: i.id,
          detalhe: JSON.stringify({ assinatura: input.assinatura, fonte: input.fonte }),
          usuario: ctx.usuarioId ?? "equipe",
          criadoEm: em,
        });
        return { codigo: i.codigo, conferidoEm: em };
      }),
    reconciliarEstoque: procedimentoComPermissao("imobiliaria.imovel.gravar")
      .input(entradaSite.extend({ arquivo: z.string().min(1).max(300000) }))
      .mutation(async ({ ctx, input }) => {
        const s = await d.siteDoTenant(input.site, ctx.tenantId);
        const imoveis = await d.repo.listarImoveis(s.tenantId, s.empresaId);
        try {
          return reconciliarEstoque({ site: s, imoveis, linhas: lerArquivoEstoque(input.arquivo) });
        } catch (e) {
          if (e instanceof TRPCError) throw e;
          throw new TRPCError({ code: "BAD_REQUEST", message: e instanceof Error ? e.message : "Confira o arquivo." });
        }
      }),

    demanda: procedimentoComPermissao("imobiliaria.ler")
      .input(
        entradaSite.extend({
          dias: z.number().int().min(7).max(90).default(30),
          cidade: z.enum(CIDADES_RADAR).optional(),
        }),
      )
      .query(async ({ ctx, input }) => {
        const s = await d.siteDoTenant(input.site, ctx.tenantId);
        const agora = d.agora();
        const permitePedidos = ctx.permissoes.has("*") || ctx.permissoes.has("imobiliaria.lead.ler");
        const [buscas, imoveis, leads] = await Promise.all([
          d.repo.listarBuscas(s.tenantId, s.empresaId, new Date(+agora - input.dias * 2 * DIA)),
          d.repo.listarImoveis(s.tenantId, s.empresaId),
          permitePedidos ? d.repo.listarLeads(s.tenantId, s.empresaId) : Promise.resolve([]),
        ]);
        return {
          ...radarDemanda({
            site: s,
            agora,
            dias: input.dias,
            cidade: input.cidade,
            buscas,
            imoveis,
            leads,
          }),
          permitePedidos,
        };
      }),

    grafo: procedimentoComPermissao("imobiliaria.ler")
      .input(entradaSite.extend({ minimoItem: z.number().int().min(1).max(500).default(25) }))
      .query(async ({ ctx, input }) => {
        const s = await d.siteDoTenant(input.site, ctx.tenantId);
        const agora = d.agora();
        return montarGrafo({
          site: s,
          imoveis: await d.repo.listarImoveis(s.tenantId, s.empresaId),
          leads: await d.repo.listarLeads(s.tenantId, s.empresaId),
          buscas: await d.repo.listarBuscas(s.tenantId, s.empresaId, new Date(agora.getTime() - 90 * DIA)),
          sugestoes: await d.repo.listarSugestoes(s.tenantId, s.empresaId, { status: ["pendente"] }),
          agora,
          minimoItem: input.minimoItem,
          outrasEmpresas: [
            {
              id: "otica",
              nome: "Óticas (4 lojas)",
              detalhe: "Próxima fase. A receita fica isolada na ótica (dado de saúde).",
            },
            {
              id: "construtora",
              nome: "Construtora",
              detalhe: "Próxima fase: obras, orçamento SINAPI e vendas na planta.",
            },
          ],
        });
      }),

    /** Direitos do titular (LGPD art. 18): confirmar, acessar, exportar e eliminar. */
    titular: router({
      consultar: procedimentoComPermissao("imobiliaria.lead.ler")
        .input(entradaSite.extend({ telefone: z.string().max(30).optional(), email: z.string().max(120).optional() }))
        .mutation(async ({ ctx, input }) => {
          const s = await d.siteDoTenant(input.site, ctx.tenantId);
          const telefone = input.telefone?.trim() ? normalizarTelefoneBR(input.telefone) : null;
          const email = input.email?.trim() ? normalizarEmail(input.email) : null;
          if (!telefone && !email)
            throw new TRPCError({ code: "BAD_REQUEST", message: "Informe o telefone com DDD ou o e-mail do titular." });
          const agora = d.agora();
          const pedidos = pedidosDoTitular(await d.repo.listarLeads(s.tenantId, s.empresaId), { telefone, email });
          await auditar(
            s,
            "titular.consulta",
            pseudonimo(telefone ?? email!),
            `${pedidos.length} ${pedidos.length === 1 ? "pedido encontrado" : "pedidos encontrados"}`,
            ctx.usuarioId ?? "equipe",
          );
          return {
            encontrados: pedidos.length,
            pedidos: pedidos.map((l) => ({ ...l, guardaLegal: motivoGuardaLegal(l, agora) })),
            outrasBases:
              "Buscas do site não guardam dado pessoal. Cadastros de outras empresas do grupo são consultados no módulo Pessoas.",
          };
        }),

      exportar: procedimentoComPermissao("imobiliaria.lead.ler")
        .input(entradaSite.extend({ telefone: z.string().max(30).optional(), email: z.string().max(120).optional() }))
        .mutation(async ({ ctx, input }) => {
          const s = await d.siteDoTenant(input.site, ctx.tenantId);
          const telefone = input.telefone?.trim() ? normalizarTelefoneBR(input.telefone) : null;
          const email = input.email?.trim() ? normalizarEmail(input.email) : null;
          if (!telefone && !email)
            throw new TRPCError({ code: "BAD_REQUEST", message: "Informe o telefone com DDD ou o e-mail do titular." });
          const pedidos = pedidosDoTitular(await d.repo.listarLeads(s.tenantId, s.empresaId), { telefone, email });
          await auditar(
            s,
            "titular.exportacao",
            pseudonimo(telefone ?? email!),
            `${pedidos.length} ${pedidos.length === 1 ? "pedido exportado" : "pedidos exportados"}`,
            ctx.usuarioId ?? "equipe",
          );
          return exportacaoTitular(pedidos, s.marca.nome, d.agora());
        }),

      anonimizar: procedimentoComPermissao("imobiliaria.lead.gravar")
        .input(
          entradaSite.extend({
            telefone: z.string().max(30).optional(),
            email: z.string().max(120).optional(),
            confirmacao: z.literal("ELIMINAR"),
          }),
        )
        .mutation(async ({ ctx, input }) => {
          const s = await d.siteDoTenant(input.site, ctx.tenantId);
          const telefone = input.telefone?.trim() ? normalizarTelefoneBR(input.telefone) : null;
          const email = input.email?.trim() ? normalizarEmail(input.email) : null;
          if (!telefone && !email)
            throw new TRPCError({ code: "BAD_REQUEST", message: "Informe o telefone com DDD ou o e-mail do titular." });
          const agora = d.agora();
          const pedidos = pedidosDoTitular(await d.repo.listarLeads(s.tenantId, s.empresaId), { telefone, email });
          let eliminados = 0;
          const mantidos: { protocolo: string; motivo: string }[] = [];
          for (const l of pedidos) {
            const motivo = motivoGuardaLegal(l, agora);
            if (motivo) mantidos.push({ protocolo: l.protocolo, motivo });
            else {
              await d.repo.salvarLead(anonimizarPedido(l, agora));
              eliminados++;
            }
          }
          await auditar(
            s,
            "titular.anonimizacao",
            pseudonimo(telefone ?? email!),
            `${eliminados} pedidos anonimizados, ${mantidos.length} mantidos por guarda legal`,
            ctx.usuarioId ?? "equipe",
          );
          return { eliminados, mantidos };
        }),
    }),

    auditoria: procedimentoComPermissao("imobiliaria.lead.ler")
      .input(entradaSite.extend({ limite: z.number().int().min(1).max(500).default(100) }))
      .query(async ({ ctx, input }) => {
        const s = await d.siteDoTenant(input.site, ctx.tenantId);
        return d.repo.listarAuditoria(s.tenantId, s.empresaId, input.limite);
      }),
  });

  /** Rodada agendada (Cloud Scheduler): roda os agentes ligados, com a autonomia configurada. */
  async function executarAgendado(s: SiteImobiliaria) {
    const execucoes = await executar(s);
    return {
      agentes: execucoes.length,
      novas: execucoes.reduce((a, e) => a + e.novas, 0),
      erros: execucoes.filter((e) => e.erro).length,
    };
  }

  return { router: rotas, executarAgendado };
}
