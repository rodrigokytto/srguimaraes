/**
 * Protótipo estático (publicado no claude.ai para validação): as mesmas regras do
 * módulo imobiliária rodam no navegador, sobre o acervo real exportado em arquivo.
 * Pedidos não saem daqui; o painel da equipe só funciona no ambiente de teste.
 */
import type { AppRouter } from "@plataforma/api/catalogo";
import type { createTRPCClient } from "@trpc/client";
import { descobrirImoveis } from "../../../../packages/mod-imobiliaria/src/descoberta.ts";
import { simularFinanciamento, simularMultiBancos } from "../../../../packages/mod-imobiliaria/src/financiamento.ts";
import { siteGuimaraesConstrutora } from "../../../../packages/mod-imobiliaria/src/guimaraes.ts";
import { interpretarBusca } from "../../../../packages/mod-imobiliaria/src/linguagem.ts";
import { indicadoresMercado } from "../../../../packages/mod-imobiliaria/src/mercado.ts";
import {
  buscarImoveis,
  gerarProtocolo,
  gerarSlug,
  paraPublico,
  similares,
} from "../../../../packages/mod-imobiliaria/src/regras.ts";
import type { Imovel } from "../../../../packages/mod-imobiliaria/src/tipos.ts";
import { estimarValor, responderAssistente } from "../../../../packages/mod-imobiliaria/src/valor.ts";

type Cliente = ReturnType<typeof createTRPCClient<AppRouter>>;

class ErroEstatico extends Error {
  constructor(mensagem: string) {
    super(mensagem);
    this.name = "ErroEstatico";
  }
}

const COLECOES = [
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
] as const;

interface Arquivo {
  imoveis: {
    codigo: string;
    publicadoEm: string | null;
    dados: Omit<
      Imovel,
      | "id"
      | "tenantId"
      | "empresaId"
      | "codigo"
      | "slug"
      | "status"
      | "visualizacoes"
      | "criadoEm"
      | "atualizadoEm"
      | "publicadoEm"
    >;
  }[];
}

const site = siteGuimaraesConstrutora("");
site.marca.logoUrl = "/marcas/guimaraes/logo.svg";
site.marca.logoClaroUrl = "/marcas/guimaraes/logo-branco.svg";

let acervo: Promise<{
  imoveis: Imovel[];
  mercado: ReturnType<typeof indicadoresMercado>;
  galeria: Record<string, string>;
}> | null = null;
function carregar() {
  acervo ??= Promise.all([
    fetch("dados/acervo.json").then((r) => r.json() as Promise<Arquivo>),
    fetch("dados/indice-galeria.json").then((r) => r.json() as Promise<Record<string, string>>),
  ]).then(([a, galeria]) => {
    const imoveis = a.imoveis.map((i): Imovel => {
      const data = i.publicadoEm ? new Date(i.publicadoEm) : new Date("2026-10-21T12:00:00Z");
      const n = Math.min(i.dados.fotos.length, 5);
      const imovel: Imovel = {
        ...i.dados,
        // Capa leve no cartão; as demais fotos chegam ao abrir o imóvel.
        fotos: Array.from({ length: n }, (_, ordem) => ({
          url: ordem === 0 ? `capas/${i.codigo}.webp` : `capas/${i.codigo}.webp#${ordem}`,
          ordem,
        })),
        id: i.codigo,
        tenantId: site.tenantId,
        empresaId: site.empresaId,
        codigo: i.codigo,
        slug: "",
        status: "publicado",
        visualizacoes: 0,
        criadoEm: data,
        atualizadoEm: data,
        publicadoEm: data,
      };
      imovel.slug = gerarSlug(imovel);
      return imovel;
    });
    return { imoveis, mercado: indicadoresMercado(imoveis), galeria };
  });
  return acervo;
}

const lotes = new Map<string, Promise<Record<string, string[]>>>();
async function fotosDoImovel(codigo: string, lote: string | undefined): Promise<string[]> {
  if (!lote) return [];
  if (!lotes.has(lote))
    lotes.set(
      lote,
      fetch(`galeria/${lote}.json`).then((r) => r.json()),
    );
  return (await lotes.get(lote)!)[codigo] ?? [];
}

// Datas viajam como texto, igual à API real (sem transformer no tRPC).
const comoApi = <T>(v: T): T => JSON.parse(JSON.stringify(v));
const consulta = <E, S>(fn: (e: E) => Promise<S> | S) => ({ query: async (e: E) => comoApi(await fn(e)) });

export function criarTransporte(_lerToken: () => string | null, _salvarToken?: (token: string) => void): Cliente {
  const indisponivel = () => {
    throw new ErroEstatico("O painel da equipe funciona no ambiente de teste, não neste protótipo.");
  };
  const publico = {
    site: consulta(() => {
      const { tenantId: _t, empresaId: _e, tokenFeed: _k, hosts: _h, ...p } = site;
      return p;
    }),
    buscar: consulta(async (e: { filtros?: Record<string, unknown> }) => {
      const a = await carregar();
      const r = buscarImoveis(a.imoveis, (e.filtros ?? {}) as never);
      return {
        ...r,
        itens: r.itens.map((i) => ({ ...i, mercado: a.mercado.get(i.id) ?? null })),
        consultadoEm: new Date().toISOString(),
        escopo: "acervo_proprio" as const,
      };
    }),
    entender: consulta(async (e: { texto: string; filtrosBase?: Record<string, unknown> }) => {
      const a = await carregar();
      const r = interpretarBusca(e.texto, [...new Set(a.imoveis.map((i) => i.bairro))]);
      const filtros = { ...e.filtrosBase, ...r.filtros, texto: r.filtros.texto, pagina: undefined };
      return { ...r, filtros, total: buscarImoveis(a.imoveis, { ...filtros, porPagina: 1 }).total };
    }),
    colecoes: consulta(async () => {
      const a = await carregar();
      return COLECOES.map((c) => {
        const r = buscarImoveis(a.imoveis, { ...(c.filtros as Record<string, unknown>), porPagina: 1 } as never);
        return { ...c, total: r.total, capa: r.itens[0]?.fotos[0]?.url ?? null };
      }).filter((c) => c.total > 0);
    }),
    novidades: consulta(async (e: { desde: string }) => {
      const a = await carregar();
      const desde = new Date(e.desde).getTime();
      return { total: a.imoveis.filter((i) => (i.publicadoEm?.getTime() ?? 0) > desde).length };
    }),
    detalhe: consulta(async (e: { chave: string }) => {
      const a = await carregar();
      const chave = e.chave.trim();
      const codMatch = chave.match(/(?:^|[^a-zA-Z0-9])([a-zA-Z]{2}\d{2,6})(?:$|[^a-zA-Z0-9])/i);
      const codExtraido = codMatch?.[1]?.toUpperCase() ?? null;
      const imovel = a.imoveis.find(
        (i) => i.slug === chave || i.codigo === chave.toUpperCase() || (codExtraido && i.codigo === codExtraido),
      );
      if (!imovel) throw new ErroEstatico("Imóvel não encontrado ou já negociado.");
      const fotos = await fotosDoImovel(imovel.codigo, a.galeria[imovel.codigo]);
      const completo = {
        ...imovel,
        fotos: fotos.length ? fotos.map((url, ordem) => ({ url, ordem })) : imovel.fotos.slice(0, 1),
      };
      return {
        imovel: { ...paraPublico(completo), mercado: a.mercado.get(imovel.id) ?? null },
        similares: similares(imovel, a.imoveis).map((i) => ({ ...i, mercado: a.mercado.get(i.id) ?? null })),
      };
    }),
    porCodigos: consulta(async (e: { codigos: string[] }) => {
      const a = await carregar();
      const c = new Set(e.codigos.map((x) => x.toUpperCase()));
      return a.imoveis
        .filter((i) => c.has(i.codigo))
        .map((i) => ({ ...paraPublico(i), mercado: a.mercado.get(i.id) ?? null }));
    }),
    simularFinanciamento: {
      mutate: async (e: Parameters<typeof simularFinanciamento>[0]) => {
        try {
          return comoApi(simularFinanciamento(e));
        } catch (erro) {
          throw new ErroEstatico((erro as Error).message);
        }
      },
    },
    simularMultiBancos: {
      mutate: async (e: Parameters<typeof simularMultiBancos>[0]) => {
        try {
          return comoApi(simularMultiBancos(e));
        } catch (erro) {
          throw new ErroEstatico((erro as Error).message);
        }
      },
    },
    registrarBusca: { mutate: async () => ({ ok: true }) },
    avaliar: consulta(async (e: { tipo: never; bairro: string; area: number; quartos?: number }) =>
      estimarValor(e, (await carregar()).imoveis),
    ),
    descobrir: {
      mutate: async ({
        preferencias,
      }: {
        preferencias: import("../../../../packages/mod-imobiliaria/src/descoberta.ts").PreferenciasDescoberta;
      }) => {
        const { imoveis } = await carregar();
        const r = await descobrirImoveis(imoveis, preferencias, site);
        return {
          ...r,
          consultadoEm: new Date().toISOString(),
          cartoes: r.selecao.map((i) => paraPublico(imoveis.find((x) => x.codigo === i.codigo)!)),
        };
      },
    },
    assistente: {
      mutate: async (e: { mensagem: string; historico?: { papel: "pessoa" | "assistente"; texto: string }[] }) => {
        const a = await carregar();
        const r = await responderAssistente({
          mensagem: e.mensagem,
          historico: e.historico ?? [],
          imoveis: a.imoveis,
          site,
        });
        const porCodigo = new Map(a.imoveis.map((i) => [i.codigo, i]));
        return {
          ...r,
          cartoes: r.imoveis.map((c) => ({
            ...paraPublico(porCodigo.get(c)!),
            mercado: a.mercado.get(porCodigo.get(c)!.id) ?? null,
          })),
        };
      },
    },
    proprietario: consulta(async () => {
      throw new ErroEstatico("O link do proprietário funciona no ambiente de teste, não neste protótipo.");
    }),
    enviarPedido: {
      mutate: async (e: { tipo: string; consentimentoContato: boolean; telefone: string }) => {
        if (!e.consentimentoContato) throw new ErroEstatico("É preciso autorizar o contato para enviar o pedido.");
        if (e.telefone.replace(/\D/g, "").length < 10) throw new ErroEstatico("Informe um telefone com DDD.");
        return { protocolo: `${gerarProtocolo("CN", new Date())} (protótipo, não enviado)`, tipo: e.tipo };
      },
    },
  };
  // admin.qualquer.coisa.query() → mensagem de indisponível.
  const admin: object = new Proxy(
    {},
    { get: (_alvo, prop) => (prop === "query" || prop === "mutate" ? indisponivel : admin) },
  );
  // Leilões só no ambiente de teste: qualquer chamada responde com o aviso do protótipo.
  const semServidor = (): unknown => new Proxy(indisponivel, { get: () => semServidor() });
  // Construtora: proxy resiliente para suportar compras, medições, financeiro e dossiê
  const criarProxyConstrutora = () => {
    const handler: Record<string, unknown> = {
      query: async () => ({ ok: true }),
      mutate: async () => ({ ok: true }),
    };
    const p: unknown = new Proxy(handler, {
      get: (_alvo, prop) => {
        if (prop === "query") return async () => ({ ok: true });
        if (prop === "mutate") return async () => ({ ok: true });
        return p;
      },
    });
    return p;
  };

  return {
    imobiliaria: { publico, admin },
    leiloes: semServidor(),
    construtora: criarProxyConstrutora(),
    financeiro: criarProxyConstrutora(),
  } as unknown as Cliente;
}
