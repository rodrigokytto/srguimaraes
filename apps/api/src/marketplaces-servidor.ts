/**
 * Liga o hub de marketplaces no servidor a partir do ambiente.
 *
 * Variáveis (todas opcionais; sem as duas primeiras o hub responde 503 e nada fala com o Mercado Livre):
 * - MERCADO_LIVRE_VENDEDOR_CLIENT_ID e MERCADO_LIVRE_VENDEDOR_CLIENT_SECRET: aplicação de vendedor. Pode ser a
 *   mesma aplicação de compras (MERCADO_LIVRE_CLIENT_ID), desde que o retorno abaixo esteja cadastrado nela.
 * - MERCADO_LIVRE_VENDEDOR_REDIRECT_URI: retorno do OAuth (padrão: casanova.kytto.com.br/.../vendedor/callback).
 * - MERCADO_LIVRE_NOTIFICACOES_SEGREDO: vai na URL de notificações; sem ele, notificações respondem 503.
 * - MERCADO_LIVRE_VENDEDOR_SITES: sites (empresas) que podem conectar conta de vendedor (padrão: o site padrão).
 */
import type { RepositorioRegistros } from "@plataforma/db";
import type { BarramentoEventos } from "@plataforma/modulo-sdk";
import type { FastifyInstance } from "fastify";
import type { Sessao } from "./acesso.ts";
import { ServicoCatalogoErp } from "./erp-catalogo-servico.ts";
import { enderecoHttpsPublico } from "./https-publico.ts";
import {
  consumidorRazaoMarketplace,
  criarMarketplaceMercadoLivre,
  EVENTO_VENDA_MARKETPLACE,
  PREFIXO_ML_VENDEDOR,
  type RazaoMarketplace,
} from "./marketplaces-mercadolivre.ts";
import { registrarMarketplacesRotas } from "./marketplaces-rotas.ts";
import { criarOAuthMercadoLivre } from "./mercadolivre-oauth.ts";

export const RETORNO_VENDEDOR_PADRAO = "https://casanova.kytto.com.br/integracoes/mercadolivre/vendedor/callback";

export interface DepsMarketplacesServidor {
  env: Record<string, string | undefined>;
  integracoes: RepositorioRegistros;
  catalogo: RepositorioRegistros;
  eventos: Pick<BarramentoEventos, "publicar" | "assinar">;
  razao: RazaoMarketplace;
  sessao: (cabecalho?: string) => Promise<Sessao | null>;
  resolverSite: (chave: string) => Promise<{ tenantId: string; empresaId: string } | null>;
  /** Administrador ativo do site (mesma regra da conexão de compras). */
  administrador: (tenant: string, site: string, usuario: string) => Promise<boolean>;
  segredoCofre?: string;
}

export async function ligarMarketplaces(app: FastifyInstance, d: DepsMarketplacesServidor) {
  const retorno = d.env.MERCADO_LIVRE_VENDEDOR_REDIRECT_URI || RETORNO_VENDEDOR_PADRAO;
  const retornoValido = enderecoHttpsPublico(retorno);
  const sites = (d.env.MERCADO_LIVRE_VENDEDOR_SITES || d.env.IMOB_SITE_PADRAO || "casanova")
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);
  const empresas = async () => {
    const lista: { tenantId: string; empresaId: string; site: string }[] = [];
    for (const site of sites) {
      const r = await d.resolverSite(site).catch(() => null);
      if (r) lista.push({ ...r, site });
    }
    return lista;
  };
  const clientId = retornoValido ? d.env.MERCADO_LIVRE_VENDEDOR_CLIENT_ID : undefined;
  const oauth = criarOAuthMercadoLivre({
    repo: d.integracoes,
    prefixo: PREFIXO_ML_VENDEDOR,
    retorno,
    segredo: d.segredoCofre,
    clientId,
    clientSecret: d.env.MERCADO_LIVRE_VENDEDOR_CLIENT_SECRET,
    empresa: async (tenant, sugerida) => {
      const e = (await empresas()).find((x) => x.tenantId === tenant && x.empresaId === sugerida);
      if (!e) throw Error("Empresa sem permissão para conectar conta de vendedor.");
      return { id: e.empresaId };
    },
    validarAtor: async (tenant, ator) => {
      for (const e of await empresas())
        if (e.tenantId === tenant && (await d.administrador(tenant, e.site, ator))) return true;
      return false;
    },
  });
  const catalogo = new ServicoCatalogoErp(d.catalogo);
  const servico = criarMarketplaceMercadoLivre({
    repo: d.integracoes,
    oauth,
    eventos: d.eventos,
    catalogo: async (tenantId, empresaId) =>
      (await catalogo.listar({ tenantId, empresaId, empresaNome: "", ator: "mercadolivre" })).map((i) => ({
        id: i.id,
        sku: i.sku,
        preco: i.preco,
        estoqueAtual: i.estoqueAtual,
        controlarEstoque: i.controlarEstoque,
        status: i.status,
      })),
    empresas,
    aplicacaoId: clientId,
  });
  d.eventos.assinar(EVENTO_VENDA_MARKETPLACE, consumidorRazaoMarketplace(d.razao), "erp.razao.marketplace");
  await registrarMarketplacesRotas(app, {
    servico,
    oauth,
    sessao: d.sessao,
    resolverSite: d.resolverSite,
    segredoNotificacoes: d.env.MERCADO_LIVRE_NOTIFICACOES_SEGREDO,
  });
  return { configurado: oauth.configurado };
}
