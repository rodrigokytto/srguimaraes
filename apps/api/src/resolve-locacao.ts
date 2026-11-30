/**
 * Vistoria da locação vira ordem gravada da Resolve (item 19 da auditoria v37).
 *
 * Antes, `/api/erp/resolve/imobiliaria/chamados-locacao` devolvia um "chamado" montado na hora, com preço fixo por
 * categoria e códigos "SINAPI-" de exemplo, sem gravar nada. Agora cada vistoria abre uma ordem de verdade
 * (protocolo sequencial, preço só do catálogo; o resto fica "a orçar"), com o vínculo ao contrato só por
 * identificadores e o cliente ligado ao Cliente 360 pelo serviço declarado de Pessoas (ServicoResolve.abrirPedido).
 * A Resolve não lê tabelas da imobiliária: quem chama informa contrato, imóvel e contato.
 */
import type { FastifyInstance } from "fastify";
import { z } from "zod";
import { criarProtecao, type DepsProtecao } from "./ia-onda33.ts";
import { ErroHttp } from "./imobiliaria-operacao-tipos.ts";
import { ErroResolve, type ServicoResolve } from "./resolve-servidor.ts";
import { PERMISSOES_RESOLVE_EQUIPE } from "./resolve-sinapi.ts";

const PERMISSOES = [...PERMISSOES_RESOLVE_EQUIPE, "imobiliaria.lead.gravar", "erp.catalogo.gravar"];

const entrada = z.object({
  contratoLocacaoId: z.string().trim().min(1).max(80),
  imovelCodigo: z.string().trim().min(1).max(40),
  tipoVistoria: z.enum(["entrada", "saida", "periodica"]).default("saida"),
  /** Quem recebe o técnico (locatário ou proprietário), com o consentimento de atendimento colhido pela equipe. */
  contato: z.object({
    nome: z.string().trim().min(2).max(120),
    telefone: z.string().min(10).max(20),
  }),
  endereco: z.string().trim().min(5).max(200),
  bairro: z.string().trim().min(2).max(80),
  cidade: z.string().trim().min(2).max(80).default("Tangará da Serra"),
  consentimento: z.literal(true, { message: "Registre a autorização do contato para o atendimento." }),
  avarias: z
    .array(
      z.object({
        comodo: z.string().trim().min(1).max(60),
        item: z.string().trim().min(1).max(80),
        descricao: z.string().trim().min(2).max(300),
        responsavel: z.enum(["inquilino", "proprietario"]),
        /** Serviço do catálogo, quando a equipe já sabe qual é (o preço vem dele). */
        codigoCatalogo: z.string().trim().min(1).max(40).nullable().default(null),
      }),
    )
    .min(1)
    .max(20),
});

export function registrarLocacaoResolve(
  app: FastifyInstance,
  deps: DepsProtecao & { servico: ServicoResolve; siteResolve: string },
) {
  const rota = criarProtecao(deps);
  app.post(
    "/api/erp/resolve/imobiliaria/chamados-locacao",
    rota(PERMISSOES, async (e, req, reply) => {
      const d = entrada.parse(req.body ?? {});
      // A ordem nasce na loja da Resolve, que precisa ser do mesmo tenant da sessão.
      const loja = await deps.site(deps.siteResolve);
      if (!loja || loja.tenantId !== e.tenantId)
        throw new ErroHttp(403, "A Resolve não está disponível para esta empresa.");
      const responsaveis = new Set(d.avarias.map((a) => a.responsavel));
      try {
        const ordem = await deps.servico.abrirPedido(
          {
            site: deps.siteResolve,
            nome: d.contato.nome,
            telefone: d.contato.telefone,
            endereco: d.endereco,
            bairro: d.bairro,
            cidade: d.cidade,
            servicos: d.avarias.map((a) => ({
              codigo: a.codigoCatalogo,
              descricao: `${a.comodo} · ${a.item}: ${a.descricao}`.slice(0, 160),
              quantidade: 1,
            })),
            observacao:
              `Vistoria de ${d.tipoVistoria} do imóvel ${d.imovelCodigo} (contrato ${d.contratoLocacaoId}). ${d.avarias
                .map((a) => `${a.comodo}/${a.item}: ${a.responsavel === "inquilino" ? "inquilino" : "proprietário"}`)
                .join("; ")}.`.slice(0, 1000),
            consentimento: true,
          },
          "imobiliaria",
          e.usuarioId,
          {
            referencia: {
              tipo: "locacao",
              contratoId: d.contratoLocacaoId,
              imovelCodigo: d.imovelCodigo,
              responsavel: responsaveis.size === 1 ? [...responsaveis][0]! : "a_definir",
            },
          },
        );
        return reply.code(201).send({
          ok: true,
          ordem: {
            protocolo: ordem.protocolo,
            status: ordem.status,
            estimativaCentavos: ordem.estimativaCentavos,
            aOrcar: ordem.itens.some((i) => i.precoUnitarioCentavos === null),
            ligadaAoCliente360: !!ordem.pessoaId,
          },
        });
      } catch (err) {
        if (err instanceof ErroResolve) throw new ErroHttp(err.status, err.message);
        throw err;
      }
    }),
  );
}
