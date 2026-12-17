import type { RepositorioRegistros } from "@plataforma/db";
import type { FastifyInstance, FastifyRequest } from "fastify";
import { z } from "zod";
import type { Sessao } from "./acesso.ts";
import type { ContextoOperacaoLoja } from "./erp-loja-operacao-servico.ts";
import {
  corpoAtualizarCupomLojaSchema,
  corpoAtualizarFreteLojaSchema,
  corpoCriarCupomLojaSchema,
  corpoCriarFreteLojaSchema,
  corpoExcluirCupomLojaSchema,
  corpoExcluirFreteLojaSchema,
  ErroOperacaoLoja,
  ServicoErpLojaOperacao,
} from "./erp-loja-operacao-servico.ts";

const queryEmpresaSchema = z
  .object({
    empresa: z.string().trim().min(1).max(160).optional(),
    empresaId: z.string().trim().min(1).max(160).optional(),
  })
  .strict()
  .superRefine((entrada, ctx) => {
    if (
      entrada.empresa &&
      entrada.empresaId &&
      entrada.empresa.toLocaleLowerCase("pt-BR") !== entrada.empresaId.toLocaleLowerCase("pt-BR")
    ) {
      ctx.addIssue({
        code: "custom",
        path: ["empresaId"],
        message: "empresa e empresaId devem apontar para o mesmo contexto.",
      });
    }
  });
const querySiteSchema = z.object({ site: z.string().trim().min(1).max(250) }).strict();
const idSchema = z.string().uuid("Identificador inválido.");

type SiteResolvido = { tenantId: string; empresaId: string; marca: { nome: string } };

// Alias comercial histórico da Guimarães; não é um alias genérico para a empresa da sessão.
const SITE_ALIAS_RESOLVE = "resolve";
const SITE_CANONICO_RESOLVE = "guimaraes";

export interface ConfigErpLojaOperacaoRotas {
  repositorio: RepositorioRegistros;
  sessao: (autorizacao: string | undefined) => Promise<Sessao | null>;
  resolverSite: (chaveOuHost: string) => Promise<SiteResolvido | null>;
  agora?: () => Date;
}

function temLeitura(sessao: Sessao): boolean {
  return ["fiscal.ler", "construtora.ler", "imobiliaria.ler"].some((permissao) =>
    sessao.permissoes.includes(permissao),
  );
}
function temEscrita(sessao: Sessao): boolean {
  return sessao.permissoes.includes("acesso.gerenciar") || sessao.permissoes.includes("erp.catalogo.gravar");
}
function query(req: FastifyRequest): Record<string, unknown> {
  return (req.query ?? {}) as Record<string, unknown>;
}

function normalizarSelecaoEmpresa(valor: string): string {
  return valor.normalize("NFKC").trim().toLocaleLowerCase("pt-BR");
}

function mesmoContexto(a: SiteResolvido, b: SiteResolvido): boolean {
  return a.tenantId === b.tenantId && a.empresaId === b.empresaId;
}

export async function registrarErpLojaOperacao(app: FastifyInstance, config: ConfigErpLojaOperacaoRotas) {
  const servico = new ServicoErpLojaOperacao(config.repositorio, config.agora);

  await app.register(async (r) => {
    r.setErrorHandler((erro, _req, reply) => {
      if (erro instanceof ErroOperacaoLoja) {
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
        { codigo: "erp.loja.operacao.falhou", nome: erro instanceof Error ? erro.name : "erro" },
        "Falha na operação da loja ERP",
      );
      return reply.code(500).send({ erro: "Não foi possível concluir a operação da loja." });
    });

    const autenticar = async (req: FastifyRequest, escrita = false): Promise<Sessao> => {
      const atual = await config.sessao(req.headers.authorization);
      if (!atual) throw new ErroOperacaoLoja("Entre no painel da equipe.", 401, "sessao_ausente");
      if (!escrita && !temLeitura(atual))
        throw new ErroOperacaoLoja(
          "Você não possui permissão para consultar a operação da loja.",
          403,
          "sem_permissao",
        );
      if (escrita && !temEscrita(atual))
        throw new ErroOperacaoLoja(
          "Somente administração ou operação autorizada pode gravar a loja.",
          403,
          "sem_permissao",
        );
      return atual;
    };

    const contexto = async (
      req: FastifyRequest,
      escrita = false,
    ): Promise<{ sessao: Sessao; contexto: ContextoOperacaoLoja }> => {
      const atual = await autenticar(req, escrita);
      const entrada = queryEmpresaSchema.parse(query(req));
      const valorSolicitado = entrada.empresa ?? entrada.empresaId;
      const solicitado = valorSolicitado ? normalizarSelecaoEmpresa(valorSolicitado) : undefined;
      const siteAutenticado = await config.resolverSite(atual.site);
      if (!siteAutenticado || siteAutenticado.tenantId !== atual.tenantId)
        throw new ErroOperacaoLoja(
          "O site autenticado não está vinculado a um contexto válido.",
          403,
          "contexto_nao_autorizado",
        );
      if (escrita && !solicitado)
        throw new ErroOperacaoLoja(
          "Informe a empresa da mutação; o contexto implícito da sessão não pode gravar a operação.",
          400,
          "empresa_obrigatoria",
        );
      if (solicitado === "todas")
        throw new ErroOperacaoLoja(
          "Selecione uma empresa específica; o consolidado não é um contexto de operação.",
          400,
          "contexto_somente_leitura",
        );
      let siteSelecionado = siteAutenticado;
      if (solicitado && normalizarSelecaoEmpresa(siteAutenticado.empresaId) !== solicitado) {
        // `resolve` só é aceito quando o resolvedor comprova que é a Guimarães autenticada.
        const chaveResolucao = solicitado === SITE_ALIAS_RESOLVE ? SITE_CANONICO_RESOLVE : solicitado;
        const resolvido = await config.resolverSite(chaveResolucao);
        if (!resolvido || !mesmoContexto(resolvido, siteAutenticado))
          throw new ErroOperacaoLoja(
            "A empresa solicitada não pertence à sessão autenticada.",
            403,
            "empresa_nao_autorizada",
          );
        siteSelecionado = resolvido;
      }
      return {
        sessao: atual,
        contexto: {
          tenantId: siteSelecionado.tenantId,
          empresaId: siteSelecionado.empresaId,
          empresaNome: siteSelecionado.marca.nome,
          ator: atual.usuarioId,
        },
      };
    };

    const contextoPublico = async (req: FastifyRequest) => {
      const entrada = querySiteSchema.parse(query(req));
      const site = await config.resolverSite(entrada.site);
      if (!site) throw new ErroOperacaoLoja("Loja não encontrada.", 404, "site_nao_encontrado");
      return site;
    };

    r.get("/api/erp/loja/cupons", async (req) => {
      const { sessao, contexto: c } = await contexto(req);
      const cupons = await servico.listarCupons(c);
      return {
        empresaId: c.empresaId,
        empresaNome: c.empresaNome,
        podeEditar: temEscrita(sessao),
        modo: servico.modo,
        cupons,
      };
    });
    r.post("/api/erp/loja/cupons", async (req, reply) => {
      const { contexto: c } = await contexto(req, true);
      const entrada = corpoCriarCupomLojaSchema.parse(req.body);
      const cupom = await servico.criarCupom(c, entrada.dados, entrada.duplicadoDe);
      return reply.code(201).send({ cupom });
    });
    r.post<{ Params: { id: string } }>("/api/erp/loja/cupons/:id/duplicar", async (req) => {
      const { contexto: c } = await contexto(req, true);
      const cupom = await servico.duplicarCupom(c, idSchema.parse(req.params.id));
      return { cupom };
    });
    r.put<{ Params: { id: string } }>("/api/erp/loja/cupons/:id", async (req) => {
      const { contexto: c } = await contexto(req, true);
      const entrada = corpoAtualizarCupomLojaSchema.parse(req.body);
      const cupom = await servico.atualizarCupom(c, idSchema.parse(req.params.id), entrada.dados, entrada.versao);
      return { cupom };
    });
    r.delete<{ Params: { id: string } }>("/api/erp/loja/cupons/:id", async (req) => {
      const { contexto: c } = await contexto(req, true);
      const entrada = corpoExcluirCupomLojaSchema.parse(req.body);
      await servico.excluirCupom(c, idSchema.parse(req.params.id), entrada.versao);
      return { ok: true };
    });

    r.get("/api/erp/loja/fretes", async (req) => {
      const { sessao, contexto: c } = await contexto(req);
      const fretes = await servico.listarFretes(c);
      return {
        empresaId: c.empresaId,
        empresaNome: c.empresaNome,
        podeEditar: temEscrita(sessao),
        modo: servico.modo,
        fretes,
      };
    });
    r.post("/api/erp/loja/fretes", async (req, reply) => {
      const { contexto: c } = await contexto(req, true);
      const entrada = corpoCriarFreteLojaSchema.parse(req.body);
      const frete = await servico.criarFrete(c, entrada.dados, entrada.duplicadoDe);
      return reply.code(201).send({ frete });
    });
    r.post<{ Params: { id: string } }>("/api/erp/loja/fretes/:id/duplicar", async (req) => {
      const { contexto: c } = await contexto(req, true);
      const frete = await servico.duplicarFrete(c, idSchema.parse(req.params.id));
      return { frete };
    });
    r.put<{ Params: { id: string } }>("/api/erp/loja/fretes/:id", async (req) => {
      const { contexto: c } = await contexto(req, true);
      const entrada = corpoAtualizarFreteLojaSchema.parse(req.body);
      const frete = await servico.atualizarFrete(c, idSchema.parse(req.params.id), entrada.dados, entrada.versao);
      return { frete };
    });
    r.delete<{ Params: { id: string } }>("/api/erp/loja/fretes/:id", async (req) => {
      const { contexto: c } = await contexto(req, true);
      const entrada = corpoExcluirFreteLojaSchema.parse(req.body);
      await servico.excluirFrete(c, idSchema.parse(req.params.id), entrada.versao);
      return { ok: true };
    });

    r.post("/api/loja-resolve/cupons/simular", async (req) => {
      const site = await contextoPublico(req);
      const resultado = await servico.simularCupom(site.tenantId, site.empresaId, req.body);
      return resultado;
    });
    r.get("/api/loja-resolve/fretes", async (req) => {
      const site = await contextoPublico(req);
      const fretes = await servico.listarFretesPublicos(site.tenantId, site.empresaId);
      return { fretes };
    });
    r.post("/api/loja-resolve/fretes/simular", async (req) => {
      const site = await contextoPublico(req);
      return servico.simularFrete(site.tenantId, site.empresaId, req.body);
    });
  });
}
