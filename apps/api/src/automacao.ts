import type { RepositorioRegistros } from "@plataforma/db";
import {
  type ContextoExecucao,
  criarModuloAutomacao,
  type FerramentaOperacional,
  type PrioridadeOperacional,
} from "@plataforma/mod-automacao";
import type { criarModuloDados } from "@plataforma/mod-dados";
import type { criarModuloFiscal } from "@plataforma/mod-fiscal";
import type { criarModuloImobiliaria } from "@plataforma/mod-imobiliaria";
import type { criarModuloIntegracoes } from "@plataforma/mod-integracoes";
import { BarramentoMemoria, RegistroServicos } from "@plataforma/modulo-sdk";
import { z } from "zod";
import { type AreaEspecialista, type FonteEspecialista, montarEspecialistas } from "./especialistas.ts";
import { priorizarEvidencias } from "./prioridades.ts";
/** Adaptadores no aplicativo: módulos recebem ferramentas, não consultam tabelas de outros domínios. */
export function montarAutomacao(config: {
  repositorio: RepositorioRegistros;
  fontesEspecialistas?: Partial<Record<AreaEspecialista, FonteEspecialista>>;
  analista?: (
    tenant: string,
    prompt: string,
    empresa?: string,
  ) => Promise<{ texto: string; modeloId: string; provedorId: string }>;
  /** Experimentos de avaliação de IA pendentes (tela Cérebro e IA → Avaliações). */
  avaliacoesIA?: (tenant: string) => Promise<{ processados: number }>;
  resolverEmpresa: (tenant: string, site: string) => Promise<{ id: string; nome: string } | null>;
  dados: ReturnType<typeof criarModuloDados>;
  fiscal: ReturnType<typeof criarModuloFiscal>;
  integracoes: ReturnType<typeof criarModuloIntegracoes>;
  imobiliaria: ReturnType<typeof criarModuloImobiliaria>;
}) {
  const contexto = (ctx: ContextoExecucao) => ({
    tenantId: ctx.tenantId,
    usuarioId: ctx.ator,
    permissoes: new Set(ctx.permissoes),
    db: null,
    eventos: new BarramentoMemoria(),
    servicos: new RegistroServicos(),
  });
  const sintetizar: FerramentaOperacional = {
    id: "sintetizar_diretoria",
    permissao: "ia.usar",
    risco: "leitura",
    idempotente: false,
    executar: async (ctx, { resultados }) => {
      if (!config.analista) throw Error("Modelo do analista ainda não configurado.");
      const fontes = {
        grafo: resultados.baseline,
        integracoes: resultados.conexoes,
        documentos: resultados.conferencia,
      };
      const resposta = await config.analista(
        ctx.tenantId,
        `Produza um resumo gerencial em português, baseado somente nos números e estados deste JSON. Cite grafo, integrações ou documentos em cada conclusão. Diferencie fatos, hipóteses e informações ausentes. Não invente vendas, previsões, confiança, dados pessoais ou conexões. Sugira no máximo três ações internas; não execute ações, não emita notas e não decida crédito. Dados: ${JSON.stringify(fontes)}`,
        ctx.empresaId,
      );
      return {
        texto: resposta.texto.slice(0, 12000),
        modelo: resposta.modeloId,
        provedor: resposta.provedorId,
        fontes: ["grafo", "integracoes", "documentos"],
        analisadoEm: new Date().toISOString(),
        efeitosExecutados: false,
      };
    },
  };
  const avaliarIA: FerramentaOperacional = {
    id: "processar_avaliacoes_ia",
    permissao: "ia.avaliar",
    risco: "interna",
    // Só pega experimentos "pendente"; repetir não refaz o que já rodou.
    idempotente: true,
    executar: async (ctx) => {
      if (!config.avaliacoesIA) throw Error("Módulo de IA não ligado.");
      return { ...(await config.avaliacoesIA(ctx.tenantId)), observadoEm: new Date().toISOString() };
    },
  };
  const ferramentas: FerramentaOperacional[] = [
    sintetizar,
    avaliarIA,
    {
      id: "diagnosticar_integracoes",
      permissao: "integracoes.ler",
      risco: "leitura",
      idempotente: true,
      executar: (ctx) => config.integracoes.diagnosticar(ctx.tenantId, ctx.site),
    },
    {
      id: "projetar_acervo",
      permissao: "dados.importar",
      risco: "interna",
      idempotente: true,
      executar: async (ctx) => {
        const g = await config.dados.router.createCaller(contexto(ctx)).sincronizarImobiliaria({ site: ctx.site });
        return {
          entidades: g.totalNos,
          relacoes: g.totalArestas,
          qualidade: g.qualidade,
          fonte: "imobiliaria",
          observadoEm: new Date().toISOString(),
        };
      },
    },
    {
      id: "avaliar_qualidade",
      permissao: "dados.ler",
      risco: "leitura",
      idempotente: true,
      executar: async (ctx, { resultados }) => {
        const g = await config.dados.cerebro.consultar(ctx.tenantId, ctx.empresaId);
        const antes = z.object({ entidades: z.number(), relacoes: z.number() }).safeParse(resultados.baseline);
        return {
          variacao: antes.success
            ? { entidades: g.totalNos - antes.data.entidades, relacoes: g.totalArestas - antes.data.relacoes }
            : null,
          qualidade: g.qualidade,
          entidades: g.totalNos,
          relacoes: g.totalArestas,
          fonte: "dados",
          observadoEm: new Date().toISOString(),
        };
      },
    },
    {
      id: "verificar_integracoes",
      permissao: "integracoes.verificar",
      risco: "leitura",
      idempotente: true,
      executar: async (ctx) => {
        await config.integracoes.coletas.executarAdicionais(ctx.tenantId, ctx.empresaId, ["ibge", "bcb"]);
        return (await config.integracoes.listar(ctx.tenantId, ctx.site)).map((i) => ({
          id: i.id,
          estado: i.estado,
          verificadaEm: i.verificadaEm,
          pendencias: i.pendencias,
        }));
      },
    },
    {
      id: "conferir_documentos",
      permissao: "fiscal.ler",
      risco: "leitura",
      idempotente: true,
      executar: async (ctx) => {
        const r = await config.fiscal.router.createCaller(contexto(ctx)).resumo({ site: ctx.site });
        return {
          recibos: r.recibos.length,
          rascunhos: r.recibos.filter((x) => x.estado === "rascunho").length,
          notas: r.notas.length,
          pendenciasNfse: r.pendenciasNfse,
          ambiente: r.ambienteFiscal,
          acao: "Conferência somente leitura; não transmite nem confirma documentos.",
          observadoEm: new Date().toISOString(),
        };
      },
    },
    {
      id: "rodada_imobiliaria",
      permissao: "imobiliaria.imovel.gravar",
      risco: "externa",
      idempotente: false,
      executar: async (ctx) => {
        const s = await config.imobiliaria.repositorio.resolverSite(ctx.site);
        if (!s || s.tenantId !== ctx.tenantId || s.empresaId !== ctx.empresaId) throw Error("Empresa não autorizada.");
        return config.imobiliaria.http.rodarAgentes(ctx.site);
      },
    },
  ];
  const especialistas = montarEspecialistas({ fontes: config.fontesEspecialistas ?? {}, analista: config.analista });
  return criarModuloAutomacao({
    ...config,
    consultarPrioridades: async (ctx) => {
      const areas = ["mercado", "financeiro", "otica", "obras"] as const;
      const itens = await Promise.all(
        areas.map(async (area): Promise<PrioridadeOperacional | null> => {
          const ferramenta = especialistas.ferramentas.find((f) => f.id === `evidencias_${area}`)!;
          if (!ctx.permissoes.includes("*") && !ctx.permissoes.includes(ferramenta.permissao)) return null;
          try {
            const dados = await ferramenta.executar(ctx, {
              resultados: {},
              signal: AbortSignal.timeout(15000),
              chaveIdempotencia: "prioridades-leitura",
            });
            return priorizarEvidencias(area, dados);
          } catch {
            return {
              area,
              titulo: especialistas.fluxos.find((f) => f.id === `especialista_${area}`)!.nome,
              estado: "indisponivel",
              ordem: 90,
              motivos: [
                "Não foi possível consultar esta área. Confira a fonte antes de decidir; nenhum indicador foi substituído por zero.",
              ],
            };
          }
        }),
      );
      return itens
        .filter((i): i is PrioridadeOperacional => i !== null)
        .sort((a, b) => b.ordem - a.ordem || a.area.localeCompare(b.area));
    },
    ferramentas: [...ferramentas, ...especialistas.ferramentas],
    fluxos: [
      ...especialistas.fluxos,
      {
        id: "analista_diretoria",
        versao: 2,
        nome: "Analista da diretoria",
        descricao:
          "Consulta indicadores e evidências salvas de grafo, integrações e documentos e pede ao modelo configurado uma análise com fontes. Não testa conexões nem executa recomendações.",
        ...(!config.analista
          ? { pendencia: "Configurar e validar o modelo de IA do grupo para habilitar a análise." }
          : {}),
        passos: [
          { id: "baseline", ferramenta: "avaliar_qualidade" },
          { id: "conexoes", ferramenta: "diagnosticar_integracoes" },
          { id: "conferencia", ferramenta: "conferir_documentos" },
          { id: "sintese", ferramenta: "sintetizar_diretoria" },
        ],
      },
      {
        id: "avaliacoes_ia",
        versao: 1,
        nome: "Avaliações de IA",
        descricao:
          "Roda os experimentos de avaliação pendentes da tela Cérebro e IA (até dois por etapa), sem reserva e sem gravar aprendizado.",
        passos: [{ id: "avaliacoes", ferramenta: "processar_avaliacoes_ia" }],
      },
      {
        id: "sentinela_dados",
        versao: 2,
        nome: "Sentinela dos dados",
        descricao: "Atualiza o acervo no grafo e confere origem, relações e qualidade.",
        passos: [
          { id: "baseline", ferramenta: "avaliar_qualidade" },
          { id: "projecao", ferramenta: "projetar_acervo" },
          { id: "qualidade", ferramenta: "avaliar_qualidade" },
        ],
      },
      {
        id: "sentinela_integracoes",
        versao: 1,
        nome: "Sentinela das integrações",
        descricao: "Confere fontes públicas e mostra dependências ausentes.",
        passos: [{ id: "conexoes", ferramenta: "verificar_integracoes" }],
      },
      {
        id: "auditor_documentos",
        versao: 1,
        nome: "Auditor dos documentos",
        descricao: "Confere documentos e preparação fiscal sem emitir notas ou declarar pagamentos.",
        passos: [{ id: "conferencia", ferramenta: "conferir_documentos" }],
      },
      {
        id: "operacao_imobiliaria",
        versao: 2,
        nome: "Coordenador da imobiliária",
        descricao:
          "Executa os seis agentes existentes e depois verifica o grafo. A rodada respeita as configurações de autonomia da imobiliária e exige aprovação por poder alterar anúncios.",
        passos: [
          { id: "baseline", ferramenta: "avaliar_qualidade" },
          { id: "agentes", ferramenta: "rodada_imobiliaria" },
          { id: "projecao", ferramenta: "projetar_acervo" },
          { id: "qualidade", ferramenta: "avaliar_qualidade" },
        ],
      },
    ],
  });
}
