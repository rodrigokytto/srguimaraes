/**
 * Marketplaces do ERP: Mercado Livre como vendedor, por empresa.
 *
 * - Conexão: OAuth 2.0 com PKCE da aplicação de vendedor (`criarOAuthMercadoLivre` com prefixo `ml_vendedor`).
 * - Pedidos: leitura paginada (orders/search) e por notificação; cada pedido é gravado uma vez por situação.
 *   Pedido pago vira venda do ERP pelo evento `erp.venda.marketplace.atualizada` (outbox do modulo-sdk), e o
 *   consumidor do razão lança a receita e a comissão. Cancelamento cancela o que ainda estiver pendente.
 * - Anúncios e estoque: leitura dos anúncios e atualização de estoque/preço a partir do catálogo do ERP (por SKU).
 * - Notificações (`orders_v2`, `items`, `questions`): a origem é conferida (segredo da URL, aplicação e conta
 *   conectada) e o conteúdo é sempre relido no Mercado Livre com o token da empresa; o corpo nunca é confiado.
 * - Estado do hub vem só do que foi gravado: sem conexão, sem número.
 */
import { createHash } from "node:crypto";
import type { RepositorioRegistros } from "@plataforma/db";
import type { BarramentoEventos, EventoDominio } from "@plataforma/modulo-sdk";
import { z } from "zod";
import type { LancamentoAutomatico, LancamentoErp } from "./erp-razao.ts";
import {
  type AnuncioMl,
  criarClienteVendedorMl,
  ErroApiMercadoLivre,
  type PedidoMl,
  type SituacaoPedidoMl,
} from "./mercadolivre-vendedor-cliente.ts";

export const EVENTO_VENDA_MARKETPLACE = "erp.venda.marketplace.atualizada";
export const PREFIXO_ML_VENDEDOR = "ml_vendedor";

const TIPO = {
  pedido: "ml_vendedor_venda",
  anuncio: "ml_vendedor_anuncio",
  pergunta: "ml_vendedor_pergunta",
  notificacao: "ml_vendedor_notificacao",
  sincronismo: "ml_vendedor_sincronismo",
  auditoria: "ml_vendedor_auditoria",
};

export interface DadosVendaMarketplace {
  canal: "mercadolivre";
  empresaId: string;
  pedidoExterno: string;
  situacao: SituacaoPedidoMl;
  situacaoAnterior: SituacaoPedidoMl | null;
  data: string;
  totalCentavos: number;
  taxaCentavos: number;
  itens: { anuncioId: string; sku: string | null; titulo: string; quantidade: number; precoUnitarioCentavos: number }[];
}

/** Venda gravada no ERP a partir do pedido do Mercado Livre (sem dado pessoal do comprador). */
export interface VendaMarketplace extends PedidoMl {
  canal: "mercadolivre";
  empresaId: string;
  importadoEm: string;
  atualizadoNoErpEm: string;
}

export interface ItemEstoqueErp {
  id: string;
  sku: string;
  preco: number;
  estoqueAtual: number;
  controlarEstoque: boolean;
  status: string;
}

interface OAuthVendedorMl {
  configurado: boolean;
  estado(
    tenant: string,
    empresa: string,
  ): Promise<{ conectado: boolean; reconectar: boolean; conectadoEm: string | null; expiraEm: string | null }>;
  conta(tenant: string, empresa: string): Promise<string | null>;
  credencial(tenant: string, empresa: string): Promise<string>;
}

export interface DepsMarketplaceMl {
  repo: RepositorioRegistros;
  oauth: OAuthVendedorMl;
  eventos: Pick<BarramentoEventos, "publicar">;
  /** Itens do catálogo do ERP da empresa (fonte de estoque e preço). */
  catalogo: (tenant: string, empresa: string) => Promise<ItemEstoqueErp[]>;
  /** Empresas que podem receber notificação (para achar a dona da conta do Mercado Livre). */
  empresas: () => Promise<{ tenantId: string; empresaId: string }[]>;
  /** Client ID da aplicação: notificação de outra aplicação é recusada. */
  aplicacaoId?: string;
  requisitar?: typeof fetch;
  agora?: () => Date;
}

interface Sincronismo {
  pedidosEm: string | null;
  anunciosEm: string | null;
  estoqueEm: string | null;
  notificacaoEm: string | null;
  cursorPedidos: string | null;
  truncado: boolean;
  erros: { em: string; etapa: string; motivo: string }[];
}
const SINCRONISMO_VAZIO: Sincronismo = {
  pedidosEm: null,
  anunciosEm: null,
  estoqueEm: null,
  notificacaoEm: null,
  cursorPedidos: null,
  truncado: false,
  erros: [],
};

const notificacaoSchema = z.object({
  _id: z.string().max(80).optional(),
  resource: z.string().min(2).max(200),
  user_id: z.union([z.string().regex(/^\d{1,20}$/), z.number().int().positive()]).transform(String),
  topic: z.string().max(40),
  application_id: z.union([z.string().regex(/^\d{1,20}$/), z.number().int().positive()]).transform(String),
  attempts: z.number().int().optional(),
  sent: z.string().max(40).optional(),
  received: z.string().max(40).optional(),
});
const TOPICOS = {
  orders_v2: /^\/orders\/(\d{1,20})$/,
  items: /^\/items\/(MLB\d{1,15})$/,
  questions: /^\/questions\/(\d{1,20})$/,
} as const;

export class ErroMarketplace extends Error {
  readonly status: number;
  constructor(mensagem: string, status = 400) {
    super(mensagem);
    this.status = status;
  }
}

const motivoDe = (e: unknown) =>
  e instanceof ErroApiMercadoLivre ? e.motivo : e instanceof ErroMarketplace ? "regra" : "interna";
const normalizarSku = (s: string | null | undefined) => (s ?? "").trim().toUpperCase();

export function criarMarketplaceMercadoLivre(d: DepsMarketplaceMl) {
  const agora = () => d.agora?.() ?? new Date();
  const iso = () => agora().toISOString();
  const cliente = (tenant: string, empresa: string) =>
    criarClienteVendedorMl({ token: () => d.oauth.credencial(tenant, empresa), requisitar: d.requisitar });

  const lerSincronismo = (tenant: string, empresa: string) =>
    d.repo.transacao(tenant, async (tx) => ({
      ...SINCRONISMO_VAZIO,
      ...((await tx.obter<Sincronismo>(TIPO.sincronismo, empresa, empresa)) ?? {}),
    }));
  const anotar = (tenant: string, empresa: string, mudar: (s: Sincronismo) => void) =>
    d.repo.transacao(tenant, async (tx) => {
      const s = { ...SINCRONISMO_VAZIO, ...((await tx.obter<Sincronismo>(TIPO.sincronismo, empresa, empresa)) ?? {}) };
      mudar(s);
      s.erros = s.erros.slice(0, 20);
      await tx.salvar(TIPO.sincronismo, empresa, empresa, s);
    });
  const registrarErro = (tenant: string, empresa: string, etapa: string, erro: unknown) =>
    anotar(tenant, empresa, (s) => {
      s.erros.unshift({ em: iso(), etapa, motivo: motivoDe(erro) });
    });
  const exigirConexao = async (tenant: string, empresa: string) => {
    if (!d.oauth.configurado)
      throw new ErroMarketplace("Integração com o Mercado Livre indisponível: falta a aplicação de vendedor.", 503);
    const conta = await d.oauth.conta(tenant, empresa);
    if (!conta) throw new ErroMarketplace("Conecte a conta de vendedor do Mercado Livre desta empresa.", 409);
    return conta;
  };

  /** Grava o pedido; se a situação mudou para paga ou cancelada, publica a venda (id de evento determinístico). */
  async function importarPedido(tenant: string, empresa: string, p: PedidoMl) {
    const em = iso();
    const r = await d.repo.transacao(tenant, async (tx) => {
      const anterior = await tx.obter<VendaMarketplace>(TIPO.pedido, p.id, empresa);
      if (anterior && anterior.situacao === p.situacao && anterior.atualizadoEm === p.atualizadoEm)
        return { resultado: "repetido" as const, anterior };
      // Pedido pago não volta a pendente no ERP: só cancelamento muda uma venda paga.
      if (anterior?.situacao === "paga" && p.situacao === "pendente")
        return { resultado: "repetido" as const, anterior };
      if (anterior?.situacao === "cancelada") return { resultado: "repetido" as const, anterior };
      await tx.salvar(TIPO.pedido, p.id, empresa, {
        ...p,
        canal: "mercadolivre",
        empresaId: empresa,
        importadoEm: anterior?.importadoEm ?? em,
        atualizadoNoErpEm: em,
      } satisfies VendaMarketplace);
      return { resultado: anterior ? ("atualizado" as const) : ("novo" as const), anterior };
    });
    if (r.resultado === "repetido") return r.resultado;
    const situacaoAnterior = r.anterior?.situacao ?? null;
    const publicar = p.situacao === "paga" || (p.situacao === "cancelada" && situacaoAnterior === "paga");
    if (publicar && situacaoAnterior !== p.situacao) {
      const dados: DadosVendaMarketplace = {
        canal: "mercadolivre",
        empresaId: empresa,
        pedidoExterno: p.id,
        situacao: p.situacao,
        situacaoAnterior,
        data: (p.fechadoEm ?? p.criadoEm).slice(0, 10),
        totalCentavos: p.totalCentavos,
        taxaCentavos: p.taxaCentavos,
        itens: p.itens.map((i) => ({
          anuncioId: i.anuncioId,
          sku: i.sku,
          titulo: i.titulo,
          quantidade: i.quantidade,
          precoUnitarioCentavos: i.precoUnitarioCentavos,
        })),
      };
      await d.eventos.publicar(EVENTO_VENDA_MARKETPLACE, tenant, dados, {
        id: `mercadolivre:${empresa}:${p.id}:${p.situacao}`,
        aggregateId: `mercadolivre:${p.id}`,
        proveniencia: { sistema: "mercadolivre", registroId: p.id },
      });
    }
    return r.resultado;
  }

  async function salvarAnuncios(tenant: string, empresa: string, anuncios: AnuncioMl[]) {
    const em = iso();
    await d.repo.transacao(tenant, async (tx) => {
      for (const a of anuncios) await tx.salvar(TIPO.anuncio, a.id, empresa, { ...a, lidoEm: em });
    });
  }

  return {
    importarPedido,

    async estado(tenant: string, empresa: string) {
      const base = {
        canal: "mercadolivre" as const,
        nome: "Mercado Livre",
        configurado: d.oauth.configurado,
      };
      if (!d.oauth.configurado) return { ...base, estado: "nao_configurado" as const };
      const [conexao, conta, s, contagens] = await Promise.all([
        d.oauth.estado(tenant, empresa),
        d.oauth.conta(tenant, empresa).catch(() => null),
        lerSincronismo(tenant, empresa),
        d.repo.transacao(tenant, async (tx) => {
          const vendas = await tx.listar<VendaMarketplace>(TIPO.pedido, empresa);
          const anuncios = await tx.listar<AnuncioMl>(TIPO.anuncio, empresa);
          const perguntas = await tx.listar<{ status: string }>(TIPO.pergunta, empresa);
          return {
            pedidosImportados: vendas.length,
            pedidosPagos: vendas.filter((v) => v.situacao === "paga").length,
            pedidosCancelados: vendas.filter((v) => v.situacao === "cancelada").length,
            anunciosLidos: anuncios.length,
            anunciosComSku: anuncios.filter((a) => a.sku).length,
            perguntasSemResposta: perguntas.filter((p) => p.status === "UNANSWERED").length,
          };
        }),
      ]);
      return {
        ...base,
        estado: conexao.conectado
          ? ("conectado" as const)
          : conexao.reconectar
            ? ("reconectar" as const)
            : ("desconectado" as const),
        conta,
        conectadoEm: conexao.conectadoEm,
        ultimoSincronismo: {
          pedidos: s.pedidosEm,
          anuncios: s.anunciosEm,
          estoque: s.estoqueEm,
          notificacao: s.notificacaoEm,
        },
        pedidosTruncados: s.truncado,
        contagens: conexao.conectado || contagens.pedidosImportados ? contagens : null,
        erros: s.erros.slice(0, 10),
      };
    },

    async vendas(tenant: string, empresa: string) {
      const l = await d.repo.transacao(tenant, (tx) => tx.listar<VendaMarketplace>(TIPO.pedido, empresa));
      return l.sort((a, b) => b.criadoEm.localeCompare(a.criadoEm));
    },

    async sincronizarPedidos(tenant: string, empresa: string, opcoes: { completo?: boolean } = {}) {
      const conta = await exigirConexao(tenant, empresa);
      const s = await lerSincronismo(tenant, empresa);
      const inicio = iso();
      try {
        const r = await cliente(tenant, empresa).pedidos(conta, {
          desde: opcoes.completo ? undefined : (s.cursorPedidos ?? undefined),
        });
        const contagem = { lidos: r.pedidos.length, novos: 0, atualizados: 0, repetidos: 0, truncado: r.truncado };
        for (const p of r.pedidos) {
          const res = await importarPedido(tenant, empresa, p);
          if (res === "novo") contagem.novos++;
          else if (res === "atualizado") contagem.atualizados++;
          else contagem.repetidos++;
        }
        await anotar(tenant, empresa, (x) => {
          x.pedidosEm = iso();
          x.truncado = r.truncado;
          // Próxima leitura incremental: a partir do início desta, com folga de uma hora para atrasos do provedor.
          x.cursorPedidos = new Date(Date.parse(inicio) - 3600_000).toISOString();
        });
        return contagem;
      } catch (e) {
        await registrarErro(tenant, empresa, "pedidos", e);
        throw e;
      }
    },

    async sincronizarAnuncios(tenant: string, empresa: string) {
      const conta = await exigirConexao(tenant, empresa);
      try {
        const r = await cliente(tenant, empresa).anuncios(conta);
        await salvarAnuncios(tenant, empresa, r.anuncios);
        await anotar(tenant, empresa, (x) => {
          x.anunciosEm = iso();
        });
        return {
          lidos: r.anuncios.length,
          comSku: r.anuncios.filter((a) => a.sku).length,
          truncado: r.truncado,
        };
      } catch (e) {
        await registrarErro(tenant, empresa, "anuncios", e);
        throw e;
      }
    },

    /**
     * Compara anúncios lidos com o catálogo do ERP pelo SKU. Estoque do ERP é a fonte; preço só se pedido.
     * Anúncio com variações fica de fora (cada variação tem estoque próprio) e aparece como pendência.
     */
    async planejarEstoquePreco(tenant: string, empresa: string, opcoes: { preco?: boolean } = {}) {
      await exigirConexao(tenant, empresa);
      const [anuncios, itens] = await Promise.all([
        d.repo.transacao(tenant, (tx) => tx.listar<AnuncioMl>(TIPO.anuncio, empresa)),
        d.catalogo(tenant, empresa),
      ]);
      const porSku = new Map<string, ItemEstoqueErp>();
      for (const i of itens) if (normalizarSku(i.sku)) porSku.set(normalizarSku(i.sku), i);
      const mudancas: {
        anuncioId: string;
        sku: string;
        itemId: string;
        estoque?: { de: number | null; para: number };
        precoCentavos?: { de: number | null; para: number };
      }[] = [];
      const pendencias: { anuncioId: string; motivo: "sem_sku" | "sku_fora_do_catalogo" | "com_variacoes" }[] = [];
      for (const a of anuncios) {
        if (!a.sku) {
          pendencias.push({ anuncioId: a.id, motivo: "sem_sku" });
          continue;
        }
        const item = porSku.get(normalizarSku(a.sku));
        if (!item || item.status !== "ativo") {
          pendencias.push({ anuncioId: a.id, motivo: "sku_fora_do_catalogo" });
          continue;
        }
        if (a.temVariacoes) {
          pendencias.push({ anuncioId: a.id, motivo: "com_variacoes" });
          continue;
        }
        const m: (typeof mudancas)[number] = { anuncioId: a.id, sku: a.sku, itemId: item.id };
        const estoque = Math.max(0, Math.floor(item.estoqueAtual));
        if (item.controlarEstoque && estoque !== a.estoque) m.estoque = { de: a.estoque, para: estoque };
        const preco = Math.round(item.preco * 100);
        if (opcoes.preco && preco > 0 && preco !== a.precoCentavos)
          m.precoCentavos = { de: a.precoCentavos, para: preco };
        if (m.estoque || m.precoCentavos) mudancas.push(m);
      }
      return { mudancas, pendencias };
    },

    async aplicarEstoquePreco(tenant: string, empresa: string, ator: string, opcoes: { preco?: boolean } = {}) {
      const plano = await this.planejarEstoquePreco(tenant, empresa, opcoes);
      const c = cliente(tenant, empresa);
      const aplicadas: string[] = [];
      const falhas: { anuncioId: string; motivo: string }[] = [];
      for (const m of plano.mudancas) {
        try {
          await c.atualizarAnuncio(m.anuncioId, { estoque: m.estoque?.para, precoCentavos: m.precoCentavos?.para });
          aplicadas.push(m.anuncioId);
          await d.repo.transacao(tenant, async (tx) => {
            const a = await tx.obter<AnuncioMl>(TIPO.anuncio, m.anuncioId, empresa);
            if (a)
              await tx.salvar(TIPO.anuncio, m.anuncioId, empresa, {
                ...a,
                estoque: m.estoque?.para ?? a.estoque,
                precoCentavos: m.precoCentavos?.para ?? a.precoCentavos,
              });
          });
        } catch (e) {
          falhas.push({ anuncioId: m.anuncioId, motivo: motivoDe(e) });
          // Token recusado ou limite: as próximas falhariam igual; para aqui.
          if (e instanceof ErroApiMercadoLivre && ["token", "limite"].includes(e.motivo)) break;
        }
      }
      await d.repo.transacao(tenant, async (tx) => {
        await tx.salvar(TIPO.auditoria, `${iso()}:${ator}`, empresa, {
          acao: "estoque_preco",
          ator,
          em: iso(),
          aplicadas: aplicadas.length,
          falhas: falhas.length,
          preco: !!opcoes.preco,
        });
      });
      await anotar(tenant, empresa, (x) => {
        x.estoqueEm = iso();
        for (const f of falhas.slice(0, 5)) x.erros.unshift({ em: iso(), etapa: "estoque", motivo: f.motivo });
      });
      return { aplicadas, falhas, pendencias: plano.pendencias };
    },

    /**
     * Confere a notificação (aplicação e conta conectada) e devolve a tarefa de processamento, ou o motivo da
     * recusa. Quem chama responde 200 ao Mercado Livre logo e roda a tarefa depois.
     */
    async receberNotificacao(corpo: unknown) {
      const n = notificacaoSchema.safeParse(corpo);
      if (!n.success) return { aceita: false as const, motivo: "formato" };
      const topico = n.data.topic as keyof typeof TOPICOS;
      const padrao = TOPICOS[topico];
      if (!padrao) return { aceita: false as const, motivo: "topico" };
      const recurso = padrao.exec(n.data.resource)?.[1];
      if (!recurso) return { aceita: false as const, motivo: "recurso" };
      if (!d.oauth.configurado || !d.aplicacaoId || n.data.application_id !== d.aplicacaoId)
        return { aceita: false as const, motivo: "aplicacao" };
      let dona: { tenantId: string; empresaId: string } | null = null;
      for (const e of await d.empresas()) {
        if ((await d.oauth.conta(e.tenantId, e.empresaId).catch(() => null)) === n.data.user_id) {
          dona = e;
          break;
        }
      }
      if (!dona) return { aceita: false as const, motivo: "conta" };
      const { tenantId: tenant, empresaId: empresa } = dona;
      const chave = createHash("sha256")
        .update(`${n.data._id ?? ""}|${topico}|${n.data.resource}|${n.data.sent ?? ""}`)
        .digest("hex");
      const nova = await d.repo.transacao(tenant, async (tx) => {
        const anterior = await tx.obter<{ recebidaEm: string; processada: boolean }>(TIPO.notificacao, chave, empresa);
        // Em andamento há mais de 5 minutos (processo reiniciado no meio): a nova tentativa reprocessa.
        if (anterior && (anterior.processada || agora().getTime() - Date.parse(anterior.recebidaEm) < 300_000))
          return false;
        await tx.salvar(TIPO.notificacao, chave, empresa, { topico, recurso, recebidaEm: iso(), processada: false });
        return true;
      });
      if (!nova) return { aceita: true as const, repetida: true, processar: async () => undefined };
      const processar = async () => {
        try {
          const c = cliente(tenant, empresa);
          if (topico === "orders_v2") await importarPedido(tenant, empresa, await c.pedido(recurso));
          else if (topico === "items") await salvarAnuncios(tenant, empresa, [await c.anuncio(recurso)]);
          else {
            const q = await c.pergunta(recurso);
            await d.repo.transacao(tenant, (tx) => tx.salvar(TIPO.pergunta, q.id, empresa, q));
          }
          await d.repo.transacao(tenant, async (tx) => {
            await tx.salvar(TIPO.notificacao, chave, empresa, {
              topico,
              recurso,
              recebidaEm: iso(),
              processada: true,
            });
          });
          await anotar(tenant, empresa, (x) => {
            x.notificacaoEm = iso();
          });
        } catch (e) {
          await registrarErro(tenant, empresa, `notificacao:${topico}`, e);
          // Libera a chave para a nova tentativa do Mercado Livre reprocessar.
          await d.repo.transacao(tenant, (tx) => tx.remover(TIPO.notificacao, chave, empresa));
        }
      };
      return { aceita: true as const, repetida: false, processar };
    },
  };
}
export type MarketplaceMercadoLivre = ReturnType<typeof criarMarketplaceMercadoLivre>;

/** Razão do ERP como o consumidor precisa (o `ServicoRazao` atende). */
export interface RazaoMarketplace {
  lancar(tenant: string, empresa: string, l: LancamentoAutomatico): Promise<LancamentoErp>;
  lancamentos(tenant: string, empresa: string): Promise<LancamentoErp[]>;
  mudarStatus(tenant: string, empresa: string, autor: string, id: string, corpo: unknown): Promise<unknown>;
}

/**
 * Consumidor do evento de venda: pedido pago entra no razão como receita a receber do Mercado Pago (baixa na
 * conciliação do extrato) e comissão a pagar; cancelado cancela o que ainda estiver pendente. Chaves únicas.
 */
export function consumidorRazaoMarketplace(razao: RazaoMarketplace) {
  return async (evento: EventoDominio<DadosVendaMarketplace>) => {
    const v = evento.dados;
    const chaveReceita = `mercadolivre:pedido:${v.pedidoExterno}:receita`;
    const chaveTarifa = `mercadolivre:pedido:${v.pedidoExterno}:tarifa`;
    if (v.situacao === "paga") {
      const titulos = v.itens.map((i) => i.titulo).join(", ");
      await razao.lancar(evento.tenantId, v.empresaId, {
        chave: chaveReceita,
        tipo: "receita",
        categoria: "Venda de mercadorias",
        descricao: `Mercado Livre pedido ${v.pedidoExterno} · ${titulos}`.slice(0, 300),
        valor: v.totalCentavos / 100,
        vencimento: v.data,
        status: "pendente",
        contraparteNome: "Mercado Livre (Mercado Pago)",
        documentoRef: `ML-${v.pedidoExterno}`,
        origem: "mercadolivre",
        origemId: v.pedidoExterno,
      });
      if (v.taxaCentavos > 0)
        await razao.lancar(evento.tenantId, v.empresaId, {
          chave: chaveTarifa,
          tipo: "despesa",
          categoria: "Comissões de marketplace",
          descricao: `Comissão do Mercado Livre · pedido ${v.pedidoExterno}`,
          valor: v.taxaCentavos / 100,
          vencimento: v.data,
          status: "pendente",
          contraparteNome: "Mercado Livre",
          documentoRef: `ML-${v.pedidoExterno}`,
          origem: "mercadolivre",
          origemId: v.pedidoExterno,
        });
      return;
    }
    if (v.situacao === "cancelada") {
      const lancs = (await razao.lancamentos(evento.tenantId, v.empresaId)).filter(
        (l) => (l.chave === chaveReceita || l.chave === chaveTarifa) && l.status === "pendente",
      );
      for (const l of lancs)
        await razao.mudarStatus(evento.tenantId, v.empresaId, "mercadolivre", l.id, {
          status: "cancelado",
          observacao: "Pedido cancelado no Mercado Livre.",
        });
    }
  };
}
