import { createHash } from "node:crypto";
import type { RepositorioRegistros } from "@plataforma/db";
import { MultiDirectedGraph } from "graphology";
import { z } from "zod";

export const tiposEntidade = [
  "analise_mercado",
  "empresa",
  "pessoa",
  "imovel",
  "oportunidade",
  "contrato",
  "obra",
  "etapa",
  "compra",
  "medicao",
  "venda",
  "produto",
  "ordem",
  "documento",
] as const;
export const entidadeEntrada = z
  .object({
    tipo: z.enum(tiposEntidade),
    rotulo: z.string().trim().min(1).max(160),
    fonte: z.object({
      sistema: z.string().regex(/^[a-z][a-z0-9_-]{1,59}$/),
      registroId: z.string().min(1).max(160),
      versao: z.string().max(40).default("1"),
      observadoEm: z.string().datetime(),
      confianca: z.number().min(0).max(1),
    }),
    propriedades: z
      .object({
        evidenciaMercado: z
          .object({
            fonte: z.string().regex(/^[a-z][a-z0-9_-]{1,40}$/),
            referencia: z.string().min(1).max(120),
            observadoEm: z.string().datetime(),
            url: z
              .string()
              .url()
              .max(1000)
              .refine((s) => {
                const u = new URL(s);
                const caixa =
                  u.hostname === "venda-imoveis.caixa.gov.br" &&
                  !u.port &&
                  u.pathname === "/sistema/detalhe-imovel.asp" &&
                  /^\?hdnimovel=\d{1,30}$/.test(u.search);
                return u.protocol === "https:" && !u.username && !u.password && !u.hash && (!u.search || caixa);
              }, "Use URL pública sem credenciais ou rastreamento."),
          })
          .strict()
          .optional(),
        alertaMercado: z
          .object({
            nivel: z.enum(["vermelho", "amarelo", "nenhum"]),
            motivo: z.string().max(600),
            avaliadoEm: z.string().datetime(),
            validoAte: z.string().datetime(),
            versao: z.literal("prioridade_regional_v1"),
          })
          .strict()
          .optional(),
        mercado: z
          .object({
            cidade: z.string().max(100),
            bairro: z.string().max(100),
            operacao: z.enum(["venda", "locacao", "leilao"]),
            tipo: z.string().max(30),
            baseArea: z.enum(["construida", "privativa", "terreno"]).nullable(),
            area: z.number().positive().nullable(),
            precoM2: z.number().nonnegative().nullable(),
            medianaM2: z.number().nonnegative().nullable(),
            amostra: z.number().int().nonnegative(),
            diferencaPct: z.number().finite().nullable(),
            metodo: z.enum(["mediana_acervo_v1", "mediana_acervo_v2"]),
          })
          .strict()
          .optional(),
        empresaPublica: z
          .object({
            municipioIbge: z.literal(5107958),
            bairro: z.string().max(200),
            cnae: z.number().int().positive(),
            atividade: z.string().max(200),
            dataBase: z.string().date(),
            natureza: z.literal("cadastro_publico_sem_interesse_confirmado"),
          })
          .strict()
          .optional(),
        codigo: z.string().max(80).optional(),
        situacao: z.string().max(50).optional(),
        valorCentavos: z.number().int().nonnegative().max(Number.MAX_SAFE_INTEGER).optional(),
        data: z.string().date().optional(),
        quantidade: z.number().finite().optional(),
      })
      .strict()
      .default({}),
  })
  .strict();
export type EntradaEntidade = z.input<typeof entidadeEntrada>;
export type Entidade = z.output<typeof entidadeEntrada> & { id: string; empresaId: string; registradoEm: string };
const regrasLigacao = {
  BASEIA_SE: { de: ["analise_mercado"], para: ["imovel"] },
  ANALISA: { de: ["analise_mercado"], para: ["imovel"] },
  PERTENCE_A: { de: tiposEntidade.filter((t) => t !== "empresa"), para: ["empresa"] },
  INTERESSADO_EM: { de: ["pessoa"], para: ["oportunidade", "imovel"] },
  REFERENTE_A: { de: ["oportunidade"], para: ["imovel", "produto", "obra"] },
  PARTICIPA_DE: { de: ["pessoa"], para: ["contrato", "venda"] },
  CONTRATA: { de: ["contrato"], para: ["imovel", "obra"] },
  DOCUMENTA: { de: ["documento"], para: ["contrato", "venda", "obra", "oportunidade"] },
  CONTEM: { de: ["venda"], para: ["produto"] },
  CONSTRUI_EM: { de: ["obra"], para: ["imovel"] },
} as const;
export const ligacaoEntrada = z
  .object({
    de: z.string().min(1).max(100),
    para: z.string().min(1).max(100),
    tipo: z.enum(Object.keys(regrasLigacao) as [keyof typeof regrasLigacao, ...Array<keyof typeof regrasLigacao>]),
    fonte: z.string().min(1).max(100),
    observadoEm: z.string().datetime(),
  })
  .strict();
export type Aresta = z.infer<typeof ligacaoEntrada> & { id: string; empresaId: string };
type ResultadoLote = {
  id: string;
  recebidos: number;
  aceitos: number;
  rejeitados: number;
  problemas: { indice: number; motivo: string }[];
  hash: string;
  registradoEm: string;
};
export const identidadeEntidade = (tenant: string, empresa: string, tipo: string, sistema: string, registro: string) =>
  createHash("sha256")
    .update(JSON.stringify([tenant, empresa, tipo, sistema, registro]))
    .digest("hex");

export class CerebroDados {
  readonly repo: RepositorioRegistros;
  private agora: () => Date;
  constructor(repo: RepositorioRegistros, agora = () => new Date()) {
    this.repo = repo;
    this.agora = agora;
  }
  async importar(tenant: string, empresa: string, chave: string, entradas: unknown[]) {
    const hash = createHash("sha256").update(JSON.stringify(entradas)).digest("hex");
    return this.repo.transacao(tenant, async (tx) => {
      const loteId = `${empresa}:${chave}`;
      const anterior = await tx.obter<ResultadoLote>("lote", loteId);
      if (anterior) {
        if (anterior.hash !== hash) throw new Error("Chave de importação já usada com outro conteúdo.");
        return anterior;
      }
      const agora = this.agora().toISOString();
      const resultado: ResultadoLote = {
        id: loteId,
        recebidos: entradas.length,
        aceitos: 0,
        rejeitados: 0,
        problemas: [],
        hash,
        registradoEm: agora,
      };
      for (const [indice, entrada] of entradas.entries()) {
        const parsed = entidadeEntrada.safeParse(entrada);
        let motivo = !parsed.success ? "Entidade fora do padrão: tipo, origem ou propriedades não permitidos." : "";
        if (parsed.success && Date.parse(parsed.data.fonte.observadoEm) > this.agora().getTime() + 60_000)
          motivo = "A data da origem está no futuro.";
        if (!motivo && parsed.success) {
          const d = parsed.data;
          const id = identidadeEntidade(tenant, empresa, d.tipo, d.fonte.sistema, d.fonte.registroId);
          const atual = await tx.obter<Entidade>("entidade", id);
          if (atual && Date.parse(atual.fonte.observadoEm) > Date.parse(d.fonte.observadoEm))
            motivo = "Versão mais antiga que a entidade já registrada.";
          else {
            await tx.salvar("entidade", id, empresa, {
              ...d,
              id,
              empresaId: empresa,
              registradoEm: agora,
            } satisfies Entidade);
            resultado.aceitos++;
          }
        }
        if (motivo) {
          resultado.rejeitados++;
          resultado.problemas.push({ indice, motivo });
        }
      }
      await tx.salvar("lote", loteId, empresa, resultado);
      return resultado;
    });
  }
  async ligar(tenant: string, empresa: string, entrada: z.input<typeof ligacaoEntrada>) {
    const dados = ligacaoEntrada.parse(entrada);
    return this.repo.transacao(tenant, async (tx) => {
      const de = await tx.obter<Entidade>("entidade", dados.de);
      const para = await tx.obter<Entidade>("entidade", dados.para);
      if (!de || !para || de.empresaId !== empresa || para.empresaId !== empresa)
        throw new Error("Nós inexistentes ou fora da empresa autorizada.");
      const regra = regrasLigacao[dados.tipo];
      if (!(regra.de as readonly string[]).includes(de.tipo) || !(regra.para as readonly string[]).includes(para.tipo))
        throw new Error("Relação incompatível com os tipos de entidade.");
      if (dados.de === dados.para) throw new Error("Autorrelação não permitida.");
      if (Date.parse(dados.observadoEm) > this.agora().getTime() + 60_000)
        throw new Error("A data da relação está no futuro.");
      const id = createHash("sha256")
        .update(JSON.stringify([empresa, dados.de, dados.tipo, dados.para]))
        .digest("hex");
      const atual = await tx.obter<Aresta>("aresta", id);
      if (atual && Date.parse(atual.observadoEm) > Date.parse(dados.observadoEm))
        throw new Error("Relação mais antiga que a registrada.");
      const aresta: Aresta = { ...dados, id, empresaId: empresa };
      await tx.salvar("aresta", id, empresa, aresta);
      return aresta;
    });
  }
  async consultar(tenant: string, empresa: string, raiz?: string, profundidade = 1) {
    const dados = await this.repo.transacao(tenant, async (tx) => ({
      nos: await tx.listar<Entidade>("entidade", empresa),
      arestas: await tx.listar<Aresta>("aresta", empresa),
      lotes: await tx.listar<ResultadoLote>("lote", empresa),
    }));
    const grafo = new MultiDirectedGraph();
    for (const no of dados.nos) grafo.addNode(no.id, { tipo: no.tipo });
    let orfas = 0;
    for (const a of dados.arestas) {
      if (!grafo.hasNode(a.de) || !grafo.hasNode(a.para)) {
        orfas++;
        continue;
      }
      grafo.addDirectedEdgeWithKey(a.id, a.de, a.para, { tipo: a.tipo });
    }
    const isolados = dados.nos.filter((n) => grafo.degree(n.id) === 0).length;
    const selecionados = new Set<string>();
    if (raiz && grafo.hasNode(raiz)) {
      selecionados.add(raiz);
      let fronteira = [raiz];
      for (let p = 0; p < Math.max(0, Math.min(3, profundidade)); p++) {
        const proximos: string[] = [];
        for (const id of fronteira)
          for (const vizinho of grafo.neighbors(id))
            if (!selecionados.has(vizinho) && selecionados.size < 1000) {
              selecionados.add(vizinho);
              proximos.push(vizinho);
            }
        fronteira = proximos;
      }
    } else if (!raiz) for (const n of dados.nos.slice(0, 1000)) selecionados.add(n.id);
    const nos = dados.nos.filter((n) => selecionados.has(n.id));
    return {
      nos,
      arestas: dados.arestas.filter((a) => selecionados.has(a.de) && selecionados.has(a.para)),
      truncado: !raiz && dados.nos.length > 1000,
      totalNos: dados.nos.length,
      totalArestas: dados.arestas.length,
      qualidade: {
        isolados,
        orfas,
        baixaConfianca: dados.nos.filter((n) => n.fonte.confianca < 0.8).length,
        rejeitados: dados.lotes.reduce((s, l) => s + l.rejeitados, 0),
        origemCompleta: dados.nos.every((n) => !!n.fonte.sistema && !!n.fonte.registroId),
      },
      tipos: tiposEntidade.map((tipo) => ({ tipo, total: dados.nos.filter((n) => n.tipo === tipo).length })),
      modo: this.repo.modo,
      ontologia: "grupo-v1",
      atualizadoEm:
        [
          ...dados.nos.map((n) => n.registradoEm),
          ...dados.lotes.map((l) => l.registradoEm),
          ...dados.arestas.map((a) => a.observadoEm),
        ]
          .sort()
          .at(-1) ?? null,
      consultadoEm: this.agora().toISOString(),
    };
  }
}
