import type { RepositorioRegistros } from "@plataforma/db";
import type { FastifyInstance, FastifyRequest } from "fastify";
import { z } from "zod";
import type { Sessao } from "./acesso.ts";
import {
  type ContextoCatalogo,
  corpoAtualizarCatalogoSchema,
  corpoCriarCatalogoSchema,
  corpoExcluirCatalogoSchema,
  ErroCatalogo,
  ServicoCatalogoErp,
} from "./erp-catalogo-servico.ts";

const queryEmpresaSchema = z.object({ empresa: z.string().trim().min(1).max(160).optional() }).strict();
const querySiteSchema = z.object({ site: z.string().trim().min(1).max(250) }).strict();
const idSchema = z.string().uuid("Identificador de item inválido.");

type SiteResolvido = { tenantId: string; empresaId: string; marca: { nome: string } };

export interface ConfigErpCatalogoRotas {
  repositorio: RepositorioRegistros;
  sessao: (autorizacao: string | undefined) => Promise<Sessao | null>;
  resolverSite: (chaveOuHost: string) => Promise<SiteResolvido | null>;
  agora?: () => Date;
}

function temLeitura(s: Sessao): boolean {
  return ["fiscal.ler", "construtora.ler", "imobiliaria.ler"].some((permissao) => s.permissoes.includes(permissao));
}
function temEscrita(s: Sessao): boolean {
  return s.permissoes.includes("acesso.gerenciar") || s.permissoes.includes("erp.catalogo.gravar");
}
function query(req: FastifyRequest): Record<string, unknown> {
  return (req.query ?? {}) as Record<string, unknown>;
}

export async function registrarErpCatalogo(app: FastifyInstance, config: ConfigErpCatalogoRotas) {
  const servico = new ServicoCatalogoErp(config.repositorio, config.agora);

  await app.register(async (r) => {
    r.setErrorHandler((erro, _req, reply) => {
      if (erro instanceof ErroCatalogo) {
        const corpo: Record<string, unknown> = { erro: erro.message, codigo: erro.codigo };
        if (erro.detalhes !== undefined && typeof erro.detalhes === "object" && erro.detalhes !== null)
          Object.assign(corpo, erro.detalhes);
        return reply.code(erro.status).send(corpo);
      }
      if (erro instanceof z.ZodError)
        return reply
          .code(400)
          .send({ erro: erro.issues[0]?.message ?? "Confira os dados enviados.", codigo: "dados_invalidos" });
      app.log.error(
        { codigo: "erp.catalogo.falhou", nome: erro instanceof Error ? erro.name : "erro" },
        "Falha no catálogo ERP",
      );
      return reply.code(500).send({ erro: "Não foi possível concluir a operação do catálogo." });
    });

    const sessao = async (req: FastifyRequest, escrita = false): Promise<Sessao> => {
      const atual = await config.sessao(req.headers.authorization);
      if (!atual) throw new ErroCatalogo("Entre no painel da equipe.", 401, "sessao_ausente");
      if (!escrita && !temLeitura(atual))
        throw new ErroCatalogo("Você não possui permissão para consultar o catálogo.", 403, "sem_permissao");
      if (escrita && !temEscrita(atual))
        throw new ErroCatalogo(
          "Somente administração, operação ou construtora autorizada pode gravar o catálogo.",
          403,
          "sem_permissao",
        );
      return atual;
    };

    const contexto = async (
      req: FastifyRequest,
      escrita = false,
    ): Promise<{ sessao: Sessao; contexto: ContextoCatalogo }> => {
      const atual = await sessao(req, escrita);
      const entrada = queryEmpresaSchema.parse(query(req));
      const solicitado = entrada.empresa?.toLocaleLowerCase("pt-BR");
      const siteAutenticado = await config.resolverSite(atual.site);
      if (!siteAutenticado || siteAutenticado.tenantId !== atual.tenantId)
        throw new ErroCatalogo(
          "O site autenticado não está vinculado a um contexto válido.",
          403,
          "contexto_nao_autorizado",
        );
      if (
        solicitado &&
        solicitado !== "todas" &&
        solicitado !== "resolve" &&
        solicitado !== atual.site.toLocaleLowerCase("pt-BR")
      )
        throw new ErroCatalogo(
          "A empresa solicitada não pertence à sessão autenticada.",
          403,
          "empresa_nao_autorizada",
        );
      if (escrita && solicitado === "todas")
        throw new ErroCatalogo(
          "O alias todas é somente de contexto e não grava um consolidado.",
          400,
          "contexto_somente_leitura",
        );
      return {
        sessao: atual,
        contexto: {
          tenantId: atual.tenantId,
          empresaId: siteAutenticado.empresaId,
          empresaNome: siteAutenticado.marca.nome,
          ator: atual.usuarioId,
        },
      };
    };

    const contextoPublico = async (req: FastifyRequest) => {
      const entrada = querySiteSchema.parse(query(req));
      const site = await config.resolverSite(entrada.site);
      if (!site) throw new ErroCatalogo("Loja não encontrada.", 404, "site_nao_encontrado");
      return site;
    };

    r.get("/api/erp/loja/catalogo", async (req) => {
      const { sessao: atual, contexto: c } = await contexto(req);
      const itens = await servico.listar(c);
      return {
        empresaId: c.empresaId,
        empresaNome: c.empresaNome,
        podeEditar: temEscrita(atual),
        modo: servico.modo,
        itens,
      };
    });

    r.get("/api/erp/loja/catalogo/pdv", async (req) => {
      const { sessao: atual, contexto: c } = await contexto(req);
      const itens = await servico.pdv(c);
      return {
        empresaId: c.empresaId,
        empresaNome: c.empresaNome,
        podeEditar: temEscrita(atual),
        modo: servico.modo,
        itens,
      };
    });

    r.post("/api/erp/loja/catalogo", async (req, reply) => {
      const { contexto: c } = await contexto(req, true);
      const entrada = corpoCriarCatalogoSchema.parse(req.body);
      const item = await servico.criar(c, entrada.dados, entrada.duplicadoDe);
      return reply.code(201).send({ item });
    });

    r.post<{ Params: { id: string } }>("/api/erp/loja/catalogo/:id/duplicar", async (req) => {
      const { contexto: c } = await contexto(req, true);
      const id = idSchema.parse(req.params.id);
      const item = await servico.duplicar(c, id);
      return { item };
    });

    r.put<{ Params: { id: string } }>("/api/erp/loja/catalogo/:id", async (req) => {
      const { contexto: c } = await contexto(req, true);
      const id = idSchema.parse(req.params.id);
      const entrada = corpoAtualizarCatalogoSchema.parse(req.body);
      const item = await servico.atualizar(c, id, entrada.dados, entrada.versao);
      return { item };
    });

    r.delete<{ Params: { id: string } }>("/api/erp/loja/catalogo/:id", async (req) => {
      const { contexto: c } = await contexto(req, true);
      const id = idSchema.parse(req.params.id);
      const entrada = corpoExcluirCatalogoSchema.parse(req.body);
      await servico.excluir(c, id, entrada.versao);
      return { ok: true };
    });

    r.get<{ Params: { id: string } }>("/api/erp/loja/catalogo/:id/fiscal", async (req) => {
      const { contexto: c } = await contexto(req);
      const id = idSchema.parse(req.params.id);
      return servico.fiscal(c, id);
    });

    r.get("/api/loja-resolve/catalogo", async (req, reply) => {
      const site = await contextoPublico(req);
      const itens = await servico.listarPublico(site.tenantId, site.empresaId);
      reply.header("cache-control", "no-store");
      return { itens };
    });
  });
}
