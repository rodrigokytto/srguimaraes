import { procedimentoComPermissao, router } from "@plataforma/modulo-sdk";
import { TRPCError } from "@trpc/server";
import { z } from "zod";
import {
  AGENTES,
  BASE_TECNICA,
  CATALOGO_AGENTES,
  CONFIG_PADRAO,
  rodarAgente,
  type AgenteId,
  type ConfigAgentes,
  type ExecucaoAgente,
  type SugestaoAgente,
} from "./agentes.ts";
import { funilSite, problemasAcervo, procuraOferta, processosImobiliaria, resumoAcervo, situacaoPortais } from "./inteligencia.ts";
import { precoReferencia } from "./regras.ts";
import type { RepositorioImobiliaria } from "./repositorio.ts";
import { STATUS_VISIVEIS, type Imovel, type Lead, type SiteImobiliaria } from "./tipos.ts";

export interface DepsPlataforma {
  repo: RepositorioImobiliaria;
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

const PRIORIDADE: Record<SugestaoAgente["tipo"], number> = { responder: 0, encomenda: 1, descricao: 2, preco: 3, tarefa: 4 };

const NOMES: Record<AgenteId, string> = Object.fromEntries(CATALOGO_AGENTES.map((a) => [a.id, a.nome])) as Record<AgenteId, string>;

/** Telas "Hoje", "Site e portais" e "Agentes e processos" da plataforma, com dados reais da imobiliária. */
export function criarRouterPlataforma(d: DepsPlataforma) {
  const intervalo = d.intervaloAgentesMs ?? 6 * 3_600_000;
  const rodando = new Map<string, Promise<ExecucaoAgente[]>>();

  async function config(s: SiteImobiliaria): Promise<ConfigAgentes> {
    return { ...CONFIG_PADRAO, ...(await d.repo.obterConfigAgentes(s.tenantId, s.empresaId)) };
  }

  /** Roda os agentes (todos os ligados, ou só um). Uma rodada por empresa de cada vez. */
  async function executar(s: SiteImobiliaria, apenas?: AgenteId): Promise<ExecucaoAgente[]> {
    const chave = `${s.tenantId}:${s.empresaId}`;
    const emAndamento = rodando.get(chave);
    if (emAndamento) return emAndamento;
    const tarefa = (async () => {
      const cfg = await config(s);
      const alvos = apenas ? [apenas] : AGENTES.filter((a) => cfg[a]);
      const imoveis = await d.repo.listarImoveis(s.tenantId, s.empresaId);
      const leads = await d.repo.listarLeads(s.tenantId, s.empresaId);
      const jaSugeridas = await d.repo.chavesSugeridas(s.tenantId, s.empresaId);
      const execucoes: ExecucaoAgente[] = [];
      for (const agente of alvos) {
        const inicio = d.agora();
        let novas = 0;
        let erro: string | null = null;
        try {
          const rascunhos = await rodarAgente(agente, {
            site: s,
            imoveis,
            leads,
            agora: inicio,
            jaSugeridas,
            redigir: d.redigir ? (prompt) => d.redigir!(s.tenantId, prompt) : undefined,
          });
          for (const r of rascunhos) {
            await d.repo.salvarSugestao({
              ...r,
              id: d.gerarId(),
              tenantId: s.tenantId,
              empresaId: s.empresaId,
              status: "pendente",
              criadoEm: d.agora(),
              decididoEm: null,
              decididoPor: null,
            });
            for (const c of r.chave.split("|")) jaSugeridas.add(c);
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
          resumo: erro ? "Parou com erro" : novas ? `${novas} ${novas === 1 ? "sugestão nova" : "sugestões novas"}` : "Nada novo",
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

  /** Rodada automática quando a equipe abre a plataforma e a última tem mais de 6 horas. */
  async function rodarSePreciso(s: SiteImobiliaria) {
    const [ultima] = await d.repo.listarExecucoes(s.tenantId, s.empresaId, 1);
    if (!ultima || d.agora().getTime() - ultima.inicio.getTime() > intervalo) await executar(s);
  }

  async function aplicar(s: SiteImobiliaria, sug: SugestaoAgente, edicao: { descricao?: string; precoVenda?: number }, usuario: string) {
    const momento = d.agora();
    if (sug.tipo === "descricao" || sug.tipo === "preco") {
      const imovel = sug.imovelId ? await d.repo.obterImovel(s.tenantId, sug.imovelId) : null;
      if (!imovel || imovel.empresaId !== s.empresaId) throw new TRPCError({ code: "NOT_FOUND", message: "O imóvel desta sugestão não existe mais." });
      if (sug.tipo === "descricao") {
        const texto = (edicao.descricao ?? sug.proposta.descricao ?? "").trim();
        if (texto.length < 60) throw new TRPCError({ code: "BAD_REQUEST", message: "A descrição precisa de pelo menos 60 caracteres." });
        await d.gravarImovel(s, { ...imovel, descricao: texto.slice(0, 6000), atualizadoEm: momento });
      } else {
        const preco = edicao.precoVenda ?? sug.proposta.precoVenda;
        if (!preco || preco <= 0) throw new TRPCError({ code: "BAD_REQUEST", message: "Informe o novo preço." });
        if (precoReferencia(imovel, "venda") !== sug.proposta.precoAtual) {
          throw new TRPCError({ code: "CONFLICT", message: "O preço mudou depois da sugestão. Rode o avaliador de novo." });
        }
        await d.gravarImovel(s, { ...imovel, precoVenda: preco, atualizadoEm: momento });
      }
    }
    if ((sug.tipo === "responder" || sug.tipo === "encomenda") && sug.leadId) {
      const lead = await d.repo.obterLead(s.tenantId, sug.leadId);
      if (lead && lead.empresaId === s.empresaId) {
        const nota = `[${momento.toLocaleDateString("pt-BR")}] ${NOMES[sug.agente]}: ${sug.tipo === "encomenda" ? `opções enviadas (${sug.proposta.codigos?.join(", ")})` : "primeira resposta enviada"} — aprovado por ${usuario}.`;
        await d.repo.salvarLead({
          ...lead,
          status: lead.status === "novo" ? "em_atendimento" : lead.status,
          observacoesInternas: [lead.observacoesInternas, nota].filter(Boolean).join("\n"),
          atualizadoEm: momento,
        });
      }
    }
  }

  const resumoPedidos = (leads: Lead[], agora: Date) => {
    const novos = leads.filter((l) => l.status === "novo");
    return {
      novos: novos.length,
      esperandoMaisDe2h: novos.filter((l) => agora.getTime() - l.criadoEm.getTime() > 2 * 3_600_000).length,
      ultimos30Dias: leads.filter((l) => agora.getTime() - l.criadoEm.getTime() <= 30 * DIA).length,
      ganhos30Dias: leads.filter((l) => l.status === "ganho" && agora.getTime() - l.atualizadoEm.getTime() <= 30 * DIA).length,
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
        ligado: cfg[a.id],
        pendentes: minhas.filter((x) => x.status === "pendente").length,
        aprovadas: minhas.filter((x) => x.status === "aprovada").length,
        recusadas: minhas.filter((x) => x.status === "recusada").length,
        historico: execucoes.filter((e) => e.agente === a.id).slice(0, 6),
      };
    });
  };

  return router({
    hoje: procedimentoComPermissao("imobiliaria.ler")
      .input(entradaSite)
      .query(async ({ ctx, input }) => {
        const s = await d.siteDoTenant(input.site, ctx.tenantId);
        await rodarSePreciso(s);
        const agora = d.agora();
        const imoveis = await d.repo.listarImoveis(s.tenantId, s.empresaId);
        const leads = await d.repo.listarLeads(s.tenantId, s.empresaId);
        const pendentes = await d.repo.listarSugestoes(s.tenantId, s.empresaId, { status: ["pendente"] });
        const ontem = new Date(agora.getTime() - DIA);
        const buscas = await d.repo.listarBuscas(s.tenantId, s.empresaId, ontem);
        const execucoes = await d.repo.listarExecucoes(s.tenantId, s.empresaId, 20);
        const resumo = resumoAcervo(imoveis);
        const problemas = problemasAcervo(imoveis, agora);
        const procura = procuraOferta(await d.repo.listarBuscas(s.tenantId, s.empresaId, new Date(agora.getTime() - 30 * DIA)), imoveis, 30);

        const mudou: { quando: Date; texto: string; tipo: "imovel" | "pedido" | "agente" | "busca" }[] = [];
        for (const i of imoveis) {
          if (i.publicadoEm && i.publicadoEm >= ontem) mudou.push({ quando: i.publicadoEm, texto: `${i.codigo} publicado: ${i.titulo}`, tipo: "imovel" });
          else if (i.atualizadoEm >= ontem && i.atualizadoEm > i.criadoEm) mudou.push({ quando: i.atualizadoEm, texto: `${i.codigo} alterado (${i.status})`, tipo: "imovel" });
        }
        for (const l of leads) if (l.criadoEm >= ontem) mudou.push({ quando: l.criadoEm, texto: `Pedido de ${l.tipo} ${l.imovelCodigo ? `no ${l.imovelCodigo}` : ""} (${l.protocolo})`.replace("  ", " "), tipo: "pedido" });
        for (const e of execucoes) if (e.inicio >= ontem && e.novas) mudou.push({ quando: e.inicio, texto: `${NOMES[e.agente]}: ${e.resumo}`, tipo: "agente" });
        if (buscas.length) mudou.push({ quando: agora, texto: `${buscas.length} ${buscas.length === 1 ? "busca" : "buscas"} no site nas últimas 24 h (${buscas.filter((b) => b.total === 0).length} sem resultado)`, tipo: "busca" });

        const cfg = await config(s);
        return {
          empresa: s.marca.nome,
          acervo: { total: resumo.total, venda: resumo.venda, aluguel: resumo.aluguel, valorAnunciado: resumo.valorAnunciado, bairros: resumo.bairros, abaixoDoBairro: resumo.abaixoDoBairro },
          pedidos: resumoPedidos(leads, agora),
          agentes: { ligados: AGENTES.filter((a) => cfg[a]).length, total: AGENTES.length, pendentes: pendentes.length, ultimaRodada: execucoes[0]?.inicio ?? null },
          // Primeiro quem tem cliente esperando, depois o que muda o site.
          fila: [...pendentes].sort((a, b) => PRIORIDADE[a.tipo] - PRIORIDADE[b.tipo] || b.criadoEm.getTime() - a.criadoEm.getTime()).slice(0, 8),
          processos: processosImobiliaria(leads, agora),
          problemas: problemas.filter((p) => p.quantidade > 0).map(({ exemplos: _e, ...p }) => p),
          faltaOferta: procura.filter((p) => p.situacao !== "boa").slice(0, 4),
          mudou: mudou.sort((a, b) => b.quando.getTime() - a.quando.getTime()).slice(0, 12),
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
        const visualizacoes = imoveis.filter((i) => STATUS_VISIVEIS.includes(i.status)).reduce((a, i) => a + i.visualizacoes, 0);
        return {
          urlPublica: s.urlPublica,
          dias: input.dias,
          resumo: resumoAcervo(imoveis),
          problemas: problemasAcervo(imoveis, agora),
          procura: procuraOferta(buscas, imoveis),
          buscas: { total: buscas.length, semResultado: buscas.filter((b) => b.total === 0).length, escritas: buscas.filter((b) => b.texto).length },
          funil: funilSite(buscas, visualizacoes, leads),
          portais: { ...situacaoPortais(imoveis), feed: `${s.urlPublica.replace(/\/$/, "")}/imobiliaria/${s.chave}/vrsync.xml`, temToken: !!s.tokenFeed },
          maisVistos: imoveis
            .filter((i) => STATUS_VISIVEIS.includes(i.status) && i.visualizacoes > 0)
            .sort((a, b) => b.visualizacoes - a.visualizacoes)
            .slice(0, 8)
            .map((i) => ({ id: i.id, codigo: i.codigo, titulo: i.titulo, visualizacoes: i.visualizacoes, pedidos: leads.filter((l) => l.imovelId === i.id).length })),
        };
      }),

    agentes: router({
      listar: procedimentoComPermissao("imobiliaria.ler")
        .input(entradaSite)
        .query(async ({ ctx, input }) => {
          const s = await d.siteDoTenant(input.site, ctx.tenantId);
          await rodarSePreciso(s);
          return {
            agentes: await fichaAgentes(s),
            processos: processosImobiliaria(await d.repo.listarLeads(s.tenantId, s.empresaId), d.agora()),
            base: BASE_TECNICA,
            iaLigada: !!d.redigir,
          };
        }),

      alternar: procedimentoComPermissao("imobiliaria.imovel.gravar")
        .input(entradaSite.extend({ agente: agenteId, ligado: z.boolean() }))
        .mutation(async ({ ctx, input }) => {
          const s = await d.siteDoTenant(input.site, ctx.tenantId);
          const novo = { ...(await config(s)), [input.agente]: input.ligado };
          await d.repo.salvarConfigAgentes(s.tenantId, s.empresaId, novo);
          return novo;
        }),

      executar: procedimentoComPermissao("imobiliaria.imovel.gravar")
        .input(entradaSite.extend({ agente: agenteId.optional() }))
        .mutation(async ({ ctx, input }) => executar(await d.siteDoTenant(input.site, ctx.tenantId), input.agente)),
    }),

    sugestoes: router({
      listar: procedimentoComPermissao("imobiliaria.ler")
        .input(entradaSite.extend({ status: z.array(z.enum(["pendente", "aprovada", "recusada"])).optional(), agente: agenteId.optional() }))
        .query(async ({ ctx, input }) => {
          const s = await d.siteDoTenant(input.site, ctx.tenantId);
          return (await d.repo.listarSugestoes(s.tenantId, s.empresaId, { status: input.status, agente: input.agente ? [input.agente] : undefined })).slice(0, 200);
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
          if (!sug || sug.empresaId !== s.empresaId) throw new TRPCError({ code: "NOT_FOUND", message: "Sugestão não encontrada." });
          if (sug.status !== "pendente") throw new TRPCError({ code: "PRECONDITION_FAILED", message: "Esta sugestão já foi decidida." });
          const usuario = ctx.usuarioId ?? "equipe";
          if (input.decisao === "aprovar") await aplicar(s, sug, input, usuario);
          const decidida: SugestaoAgente = {
            ...sug,
            status: input.decisao === "aprovar" ? "aprovada" : "recusada",
            proposta: { ...sug.proposta, ...(input.descricao ? { descricao: input.descricao } : {}), ...(input.precoVenda ? { precoVenda: input.precoVenda } : {}) },
            decididoEm: d.agora(),
            decididoPor: usuario,
          };
          return d.repo.salvarSugestao(decidida);
        }),
    }),
  });
}
