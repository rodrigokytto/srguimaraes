import type { RepositorioRegistros } from "@plataforma/db";
import type { FonteCadastrosFiscal } from "@plataforma/mod-pessoas";
import { definirModulo, procedimentoComPermissao, router } from "@plataforma/modulo-sdk";
import { TRPCError } from "@trpc/server";
import { z } from "zod";
import { ServicoBancoCentralIndices } from "./banco-central-indices.ts";
import { MotorCertidoesRegularidadeFiscal } from "./certidoes-regularidade-fiscal.ts";
import {
  type ConfigNfse,
  nfseEntrada,
  origemDocumento,
  reciboEntrada,
  ServicoNfse,
  ServicoRecibos,
} from "./documentos.ts";
import { ServicoEsteiraCreditoHabitacional } from "./esteira-credito-habitacional.ts";
import { EventosEmailFiscal } from "./eventos-email.ts";
import {
  documentoAdicionalSchema,
  type FontePagamentosFiscal,
  OperacaoFiscal,
  perfilFiscalSchema,
} from "./operacao.ts";
import { gerarPdfRecibo } from "./pdf.ts";
import { ServicoPrecificacaoAvm } from "./precificacao-avm.ts";
import { ServicoConsultaCnpjReceitaFederal } from "./receita-cnpj-cadastral.ts";
import { CalculadoraRtcOficialRFB, PARAMETROS_OFICIAIS_RFB_2026 } from "./receita-federal-rtc.ts";
import { CaixaSaida, enfileirarDocumento, type TransporteEmailFiscal } from "./saida.ts";
import { MotorSplitPaymentAberto } from "./split-payment-aberto.ts";
import { ServicoTabelaFipePermuta } from "./tabela-fipe-permuta.ts";
import { ServicoVistoriaVisaoComputacional } from "./vistoria-visao-computacional.ts";
import { ServicoZoneamentoTangaraSerra } from "./zoneamento-tangara-serra.ts";

export * from "./banco-central-indices.ts";
export * from "./certidoes-regularidade-fiscal.ts";
export * from "./classificacao-ncm.ts";
export * from "./cofre-certificado-a1.ts";
export * from "./documentos.ts";
export * from "./email.ts";
export * from "./emissao-focus.ts";
export * from "./esteira-credito-habitacional.ts";
export * from "./eventos-email.ts";
export * from "./fiscal-construcao-civil-mt.ts";
export * from "./focus.ts";
export * from "./matriz-tributaria-mt.ts";
export * from "./operacao.ts";
export * from "./pdf.ts";
export * from "./precificacao-avm.ts";
export * from "./receita-cnpj-cadastral.ts";
export * from "./receita-federal-rtc.ts";
export * from "./saida.ts";
export * from "./sped.ts";
export * from "./split-payment-aberto.ts";
export * from "./tabela-fipe-permuta.ts";
export * from "./vistoria-visao-computacional.ts";
export * from "./zoneamento-tangara-serra.ts";

type ResolverEmpresa = (tenant: string, site: string) => Promise<{ id: string; nome: string } | null>;
export function criarModuloFiscal(config: {
  repositorio: RepositorioRegistros;
  resolverEmpresa: ResolverEmpresa;
  nfse: ConfigNfse;
  producao: boolean;
  cadastros?: FonteCadastrosFiscal;
  pagamentos?: FontePagamentosFiscal;
  transporteEmail?: TransporteEmailFiscal;
  validarPedido?: (tenant: string, empresa: string, id: string) => Promise<boolean>;
}) {
  const recibos = new ServicoRecibos(config.repositorio, config.producao);
  const eventosEmail = new EventosEmailFiscal(config.repositorio);
  const notas = new ServicoNfse(config.repositorio, config.nfse);
  const operacao = new OperacaoFiscal(config.repositorio, {
    cadastros: config.cadastros,
    pagamentos: config.pagamentos,
    recibos,
    notas,
    producao: config.producao,
  });
  const saida = new CaixaSaida(config.repositorio, {
    transporte: config.transporteEmail,
    async validar(tenant, entrega) {
      if (entrega.tipo === "recibo") {
        const r = await recibos.obter(tenant, entrega.empresaId, entrega.documentoId);
        return (
          r?.estado === "confirmado" &&
          (await operacao.pagamentoValido(
            tenant,
            entrega.empresaId,
            typeof r.origem === "string" ? r.origem : undefined,
          ))
        );
      }
      if (entrega.tipo === "nfse")
        return (
          (await notas.consultar(tenant, entrega.empresaId, "email-fiscal", entrega.documentoId)).estado ===
          "autorizada"
        );
      return !!(await operacao.documento(tenant, entrega.empresaId, entrega.documentoId));
    },
    async preparar(tenant, entrega) {
      if (entrega.tipo === "recibo") {
        const r = await recibos.obter(tenant, entrega.empresaId, entrega.documentoId);
        if (r?.estado !== "confirmado") throw new Error("Recibo indisponível.");
        return {
          assunto: `${r.direcao === "pagamento" ? "Comprovante de pagamento" : "Recibo"} ${r.numero} — ${r.emitente.nome}`,
          texto: `Olá, ${entrega.destinatario?.nome}.\nSegue o documento ${r.numero} referente a ${r.referente}.\n${r.emitente.nome}`,
          anexos: [
            {
              nome: `recibo-${r.numero}.pdf`,
              tipo: "application/pdf",
              base64: Buffer.from(await gerarPdfRecibo(r)).toString("base64"),
            },
          ],
        };
      }
      if (entrega.tipo === "nfse") {
        const n = await notas.obter(tenant, entrega.empresaId, entrega.documentoId);
        if (!n) throw new Error("Nota indisponível.");
        return {
          assunto: `${n.ambiente === "homologacao" ? "[HOMOLOGAÇÃO] " : ""}NFS-e ${n.numero} — ${n.emitente.nome}`,
          texto: `Olá, ${entrega.destinatario?.nome}.\nSeguem os arquivos da NFS-e ${n.numero}.\n${n.ambiente === "homologacao" ? "Documento de teste, sem validade fiscal." : n.discriminacao}`,
          anexos: await notas.arquivos(tenant, entrega.empresaId, n.id),
        };
      }
      const d = await operacao.documento(tenant, entrega.empresaId, entrega.documentoId);
      if (!d) throw new Error("Documento indisponível.");
      return {
        assunto: d.assunto,
        texto: d.descricao,
        anexos: [{ nome: d.nome, tipo: "application/pdf", base64: d.base64 }],
      };
    },
  });
  const rodar = async (tenant: string, empresa: string) => {
    if (config.producao && config.repositorio.modo !== "postgres")
      throw new Error("Automação exige banco persistente.");
    const resultado = await operacao.sincronizar(tenant, empresa).catch(() => ({
      recibos: 0,
      notas: 0,
      pendencias: ["Fonte financeira indisponível. Os documentos já registrados continuam na fila de entregas."],
    }));
    // Consultar também notas manuais já transmitidas, sem repetir a emissão.
    for (const n of (await notas.listar(tenant, empresa))
      .filter((n) => !n.origem && ["enviando", "incerta", "processando"].includes(n.estado))
      .slice(0, 10)) {
      try {
        await notas.consultar(tenant, empresa, "conciliacao-fiscal", n.id);
      } catch {
        resultado.pendencias.push("Uma nota aguarda consulta ao provedor.");
      }
    }
    let entregas = 0;
    for (let i = 0; i < 10; i++) {
      if (!(await saida.processarUma(tenant, empresa))) break;
      entregas++;
    }
    await eventosEmail.reconciliar(tenant, empresa);
    return { ...resultado, entregas };
  };
  const canonizar = async <T extends { destinatario?: { pessoaId?: string; contatoId?: string } }>(
    tenant: string,
    empresa: string,
    dados: T,
  ) => {
    if (!dados.destinatario?.pessoaId) return dados;
    const { pessoa, destinatario } = await operacao.destinatario(
      tenant,
      empresa,
      dados.destinatario.pessoaId,
      dados.destinatario.contatoId,
    );
    return {
      ...dados,
      destinatario,
      ...("pagador" in dados ? { pagador: { nome: pessoa.nome, documento: pessoa.documento! } } : {}),
      ...("tomador" in dados
        ? { tomador: { nome: pessoa.nome, documento: pessoa.documento!, email: destinatario.email } }
        : {}),
    };
  };
  const empresa = async (tenant: string, site: string) => {
    const e = await config.resolverEmpresa(tenant, site);
    if (!e) throw new TRPCError({ code: "NOT_FOUND", message: "Empresa não disponível para esta sessão." });
    return e;
  };
  async function conferirOrigem(tenant: string, empresa: string, origem?: { tipo: "pedido"; id: string }) {
    if (origem && !(await config.validarPedido?.(tenant, empresa, origem.id)))
      throw new TRPCError({ code: "NOT_FOUND", message: "Atendimento não encontrado nesta empresa." });
  }
  const entrada = z.object({ site: z.string().min(2).max(120) });
  const autorizarRegraProducao = (permissoes: ReadonlySet<string>) => {
    if (config.nfse.ambiente === "producao" && !permissoes.has("fiscal.nfse.producao") && !permissoes.has("*"))
      throw new TRPCError({
        code: "FORBIDDEN",
        message: "Alterar regras de emissão em produção exige permissão específica.",
      });
  };
  const fiscalRouter = router({
    resumo: procedimentoComPermissao("fiscal.ler")
      .input(entrada)
      .query(async ({ ctx, input }) => {
        const e = await empresa(ctx.tenantId, input.site);
        return {
          perfil: await operacao.perfil(ctx.tenantId, e.id),
          entregas: await saida.listar(ctx.tenantId, e.id),
          documentos: await operacao.documentos(ctx.tenantId, e.id),
          emailDisponivel: saida.disponivel(ctx.tenantId, e.id),
          cadastroDisponivel: !!config.cadastros,
          modo: config.repositorio.modo,
          ambienteFiscal: config.nfse.ambiente,
          empresa: e,
          recibos: await recibos.listar(ctx.tenantId, e.id),
          notas: await notas.listar(ctx.tenantId, e.id),
          pendenciasNfse: notas.pendencias(ctx.tenantId, e.id),
          confirmacaoReciboDisponivel: !config.producao || config.repositorio.modo === "postgres",
        };
      }),
    cadastros: router({
      buscar: procedimentoComPermissao("pessoas.ler")
        .input(entrada.extend({ termo: z.string().trim().min(2).max(160) }))
        .mutation(async ({ ctx, input }) => {
          const e = await empresa(ctx.tenantId, input.site);
          if (!config.cadastros) throw new Error("Cadastro único exige banco de pessoas configurado.");
          return config.cadastros.buscar(ctx.tenantId, e.id, input.termo);
        }),
      contatoPrincipal: procedimentoComPermissao("fiscal.configurar")
        .input(entrada.extend({ pessoaId: z.string().uuid(), contatoId: z.string().uuid() }))
        .mutation(async ({ ctx, input }) => {
          const e = await empresa(ctx.tenantId, input.site);
          return operacao.definirContato(
            ctx.tenantId,
            e.id,
            ctx.usuarioId ?? "equipe",
            input.pessoaId,
            input.contatoId,
          );
        }),
    }),
    configuracao: router({
      salvar: procedimentoComPermissao("fiscal.configurar")
        .input(entrada.extend({ dados: perfilFiscalSchema }))
        .mutation(async ({ ctx, input }) => {
          const e = await empresa(ctx.tenantId, input.site);
          if (
            input.dados.nfseAutomatica &&
            config.nfse.ambiente === "producao" &&
            !ctx.permissoes.has("fiscal.nfse.producao") &&
            !ctx.permissoes.has("*")
          )
            throw new TRPCError({
              code: "FORBIDDEN",
              message: "Automação de notas em produção exige permissão de emissão.",
            });
          return operacao.salvarPerfil(ctx.tenantId, e.id, ctx.usuarioId ?? "equipe", input.dados);
        }),
    }),
    automacao: router({
      classificarServico: procedimentoComPermissao("fiscal.configurar")
        .input(entrada.extend({ cobrancaId: z.string().uuid(), confirmado: z.boolean() }))
        .mutation(async ({ ctx, input }) => {
          const e = await empresa(ctx.tenantId, input.site);
          if (input.confirmado) autorizarRegraProducao(ctx.permissoes);
          return operacao.classificarServico(
            ctx.tenantId,
            e.id,
            ctx.usuarioId ?? "equipe",
            input.cobrancaId,
            input.confirmado,
          );
        }),
      origem: procedimentoComPermissao("fiscal.configurar")
        .input(entrada)
        .query(async ({ ctx, input }) => {
          const e = await empresa(ctx.tenantId, input.site);
          return operacao.origem(ctx.tenantId, e.id);
        }),
      vincular: procedimentoComPermissao("fiscal.configurar")
        .input(entrada.extend({ clienteId: z.string().uuid(), pessoaId: z.string().uuid() }))
        .mutation(async ({ ctx, input }) => {
          const e = await empresa(ctx.tenantId, input.site);
          if ((await operacao.perfil(ctx.tenantId, e.id))?.nfseAutomatica) autorizarRegraProducao(ctx.permissoes);
          return operacao.vincularPortal(
            ctx.tenantId,
            e.id,
            ctx.usuarioId ?? "equipe",
            input.clienteId,
            input.pessoaId,
          );
        }),
      processar: procedimentoComPermissao("fiscal.automacao.executar")
        .input(entrada)
        .mutation(async ({ ctx, input }) => {
          const e = await empresa(ctx.tenantId, input.site);
          return rodar(ctx.tenantId, e.id);
        }),
    }),
    entregas: router({
      preparar: procedimentoComPermissao("fiscal.email.enviar")
        .input(entrada.extend({ tipo: z.enum(["recibo", "nfse"]), id: z.string().uuid() }))
        .mutation(async ({ ctx, input }) => {
          const e = await empresa(ctx.tenantId, input.site);
          const d =
            input.tipo === "recibo"
              ? await recibos.obter(ctx.tenantId, e.id, input.id)
              : await notas.obter(ctx.tenantId, e.id, input.id);
          if (!d || !["confirmado", "autorizada"].includes(d.estado))
            throw new Error("Confirme ou autorize o documento antes do envio.");
          return config.repositorio.transacao(ctx.tenantId, (tx) =>
            enfileirarDocumento(tx, {
              tipo: input.tipo,
              documentoId: d.id,
              empresaId: e.id,
              autor: ctx.usuarioId ?? "equipe",
              destinatario:
                d.destinatario ?? ("tomador" in d ? { nome: d.tomador.nome, email: d.tomador.email } : undefined),
            }),
          );
        }),
      reenviar: procedimentoComPermissao("fiscal.email.enviar")
        .input(
          entrada.extend({
            id: z.string().min(1).max(250),
            motivo: z.string().trim().min(10).max(500),
            pessoaId: z.string().uuid().optional(),
            contatoId: z.string().uuid().optional(),
          }),
        )
        .mutation(async ({ ctx, input }) => {
          const e = await empresa(ctx.tenantId, input.site);
          const cadastro = input.pessoaId
            ? await operacao.destinatario(ctx.tenantId, e.id, input.pessoaId, input.contatoId)
            : undefined;
          if (cadastro) {
            const entrega = (await saida.listar(ctx.tenantId, e.id)).find((d) => d.id === input.id);
            const doc =
              entrega?.tipo === "recibo"
                ? await recibos.obter(ctx.tenantId, e.id, entrega.documentoId)
                : entrega?.tipo === "nfse"
                  ? await notas.obter(ctx.tenantId, e.id, entrega.documentoId)
                  : null;
            const documento = doc && ("pagador" in doc ? doc.pagador.documento : doc.tomador.documento);
            if (documento && documento.replace(/[^0-9A-Za-z]/g, "").toUpperCase() !== cadastro.pessoa.documento)
              throw new Error("Selecione o cadastro da pessoa identificada no documento.");
          }
          const destinatario = cadastro?.destinatario;
          return saida.reenviar(ctx.tenantId, e.id, input.id, ctx.usuarioId ?? "equipe", input.motivo, destinatario);
        }),
    }),
    documentos: router({
      anexar: procedimentoComPermissao("fiscal.email.enviar")
        .input(entrada.extend({ dados: documentoAdicionalSchema }))
        .mutation(async ({ ctx, input }) => {
          const e = await empresa(ctx.tenantId, input.site);
          return operacao.anexar(ctx.tenantId, e.id, ctx.usuarioId ?? "equipe", input.dados);
        }),
      baixar: procedimentoComPermissao("fiscal.ler")
        .input(entrada.extend({ id: z.string().uuid() }))
        .query(async ({ ctx, input }) => {
          const e = await empresa(ctx.tenantId, input.site);
          const d = await operacao.documento(ctx.tenantId, e.id, input.id);
          if (!d) throw new TRPCError({ code: "NOT_FOUND" });
          return { nome: d.nome, base64: d.base64 };
        }),
    }),
    recibos: router({
      criar: procedimentoComPermissao("fiscal.rascunho.gravar")
        .input(
          entrada.extend({
            dados: reciboEntrada.omit({ origem: true }).extend({ origem: origemDocumento.optional() }).strict(),
          }),
        )
        .mutation(async ({ ctx, input }) => {
          const e = await empresa(ctx.tenantId, input.site);
          await conferirOrigem(ctx.tenantId, e.id, input.dados.origem);
          return recibos.criar(
            ctx.tenantId,
            e.id,
            ctx.usuarioId ?? "equipe",
            await canonizar(ctx.tenantId, e.id, input.dados),
          );
        }),
      confirmar: procedimentoComPermissao("fiscal.recibo.confirmar")
        .input(
          entrada.extend({ id: z.string().uuid(), pagoEm: z.string().date(), comprovante: z.string().min(8).max(200) }),
        )
        .mutation(async ({ ctx, input }) => {
          const e = await empresa(ctx.tenantId, input.site);
          return recibos.confirmar(ctx.tenantId, e.id, ctx.usuarioId ?? "equipe", input.id, input);
        }),
      cancelar: procedimentoComPermissao("fiscal.recibo.cancelar")
        .input(entrada.extend({ id: z.string().uuid(), motivo: z.string().min(10).max(500) }))
        .mutation(async ({ ctx, input }) => {
          const e = await empresa(ctx.tenantId, input.site);
          return recibos.cancelar(ctx.tenantId, e.id, ctx.usuarioId ?? "equipe", input.id, input.motivo);
        }),
      pdf: procedimentoComPermissao("fiscal.ler")
        .input(entrada.extend({ id: z.string().uuid() }))
        .query(async ({ ctx, input }) => {
          const e = await empresa(ctx.tenantId, input.site);
          const r = await recibos.obter(ctx.tenantId, e.id, input.id);
          if (!r) throw new TRPCError({ code: "NOT_FOUND" });
          return {
            nome: `recibo-${r.numero ?? r.id}.pdf`,
            base64: Buffer.from(await gerarPdfRecibo(r)).toString("base64"),
          };
        }),
    }),
    nfse: router({
      arquivos: procedimentoComPermissao("fiscal.ler")
        .input(entrada.extend({ id: z.string().uuid() }))
        .query(async ({ ctx, input }) => {
          const e = await empresa(ctx.tenantId, input.site);
          return notas.arquivos(ctx.tenantId, e.id, input.id);
        }),
      criar: procedimentoComPermissao("fiscal.rascunho.gravar")
        .input(
          entrada.extend({
            dados: nfseEntrada.omit({ origem: true }).extend({ origem: origemDocumento.optional() }).strict(),
          }),
        )
        .mutation(async ({ ctx, input }) => {
          const e = await empresa(ctx.tenantId, input.site);
          await conferirOrigem(ctx.tenantId, e.id, input.dados.origem);
          return notas.criar(
            ctx.tenantId,
            e.id,
            ctx.usuarioId ?? "equipe",
            await canonizar(ctx.tenantId, e.id, input.dados),
          );
        }),
      enviar: procedimentoComPermissao("fiscal.nfse.homologacao")
        .input(entrada.extend({ id: z.string().uuid() }))
        .mutation(async ({ ctx, input }) => {
          if (
            config.nfse.ambiente === "producao" &&
            !ctx.permissoes.has("fiscal.nfse.producao") &&
            !ctx.permissoes.has("*")
          )
            throw new TRPCError({ code: "FORBIDDEN", message: "Emissão em produção exige permissão específica." });
          const e = await empresa(ctx.tenantId, input.site);
          return notas.enviar(ctx.tenantId, e.id, ctx.usuarioId ?? "equipe", input.id);
        }),
      consultar: procedimentoComPermissao("fiscal.ler")
        .input(entrada.extend({ id: z.string().uuid() }))
        .mutation(async ({ ctx, input }) => {
          const e = await empresa(ctx.tenantId, input.site);
          return notas.consultar(ctx.tenantId, e.id, ctx.usuarioId ?? "equipe", input.id);
        }),
    }),
    calculadoraRtc: router({
      parametrosOficiais: procedimentoComPermissao("fiscal.ler")
        .input(entrada.optional())
        .query(() => PARAMETROS_OFICIAIS_RFB_2026),
      calcularItem: procedimentoComPermissao("fiscal.ler")
        .input(
          z.object({
            item: z.any(),
            opcoes: z
              .object({
                ano: z.number().optional(),
                modoTeste2026: z.boolean().optional(),
                enteGovernamental: z
                  .enum(["nao_governamental", "uniao", "estado", "distrito_federal", "municipio"])
                  .optional(),
              })
              .optional(),
          }),
        )
        .mutation(({ input }) => CalculadoraRtcOficialRFB.calcularItem(input.item, input.opcoes)),
      calcularOperacaoImobiliaria: procedimentoComPermissao("fiscal.ler")
        .input(
          z.object({
            tipoOperacao: z.enum(["corretagem_venda", "incorporacao_ret", "locacao_residencial", "locacao_comercial"]),
            valorContratoOuReceita: z.number().positive(),
            percentualComissao: z.number().positive().optional(),
            enquadramentoRet: z.enum(["ret_geral_4pct", "ret_mcmv_1pct"]).optional(),
            modoTeste2026: z.boolean().optional(),
            ano: z.number().optional(),
          }),
        )
        .mutation(({ input }) => CalculadoraRtcOficialRFB.calcularOperacaoImobiliaria(input)),
      compararRegimes: procedimentoComPermissao("fiscal.ler")
        .input(
          z.object({
            tipoAtividade: z.enum(["corretagem_imobiliaria", "locacao_residencial", "incorporacao_imobiliaria"]),
            valorOperacao: z.number().positive(),
            aliquotaIssMunicipal: z.number().optional(),
            aliquotaEfetivaSimples: z.number().optional(),
          }),
        )
        .mutation(({ input }) => CalculadoraRtcOficialRFB.compararRegimesTributarios(input)),
      calcularCreditoConstrucao: procedimentoComPermissao("fiscal.ler")
        .input(
          z.object({
            valorReceitaVendaImovel: z.number().positive(),
            insumos: z.array(
              z.object({
                descricao: z.string(),
                ncm: z.string().optional(),
                valorAquisicao: z.number().nonnegative(),
                aliquotaCbs: z.number().nonnegative().optional(),
                aliquotaIbs: z.number().nonnegative().optional(),
              }),
            ),
          }),
        )
        .mutation(({ input }) => CalculadoraRtcOficialRFB.calcularCreditoConstrucaoCivil(input)),
      gerarEspelhoDanfse: procedimentoComPermissao("fiscal.ler")
        .input(
          z.object({
            numeroNfse: z.number(),
            prestador: z.any(),
            tomador: z.any(),
            servico: z.any(),
            regime: z.enum(["corretagem_imobiliaria", "locacao_bens_imoveis", "incorporacao_ret"]),
            ano: z.number().optional(),
            modoTeste2026: z.boolean().optional(),
          }),
        )
        .mutation(({ input }) => CalculadoraRtcOficialRFB.gerarEspelhoDanfseNacional(input)),
    }),
    splitPayment: router({
      liquidar: procedimentoComPermissao("fiscal.ler")
        .input(
          z.object({
            idTransacao: z.string().min(1),
            valorBruto: z.number().positive(),
            tipoTransacao: z.enum([
              "venda_imovel",
              "corretagem_imobiliaria",
              "locacao_residencial",
              "locacao_comercial",
              "prestacao_servicos",
            ]),
            metodoPagamento: z.enum(["pix_dinamico", "ted_judicial", "cartao_credito", "boleto_hibrido"]),
            chaveDanfseOuNfse: z.string().optional(),
            anoReferencia: z.number().optional(),
            modoTeste2026: z.boolean().optional(),
            dadosPartes: z.object({
              pagador: z.object({ documento: z.string(), nome: z.string() }),
              recebedorPrincipal: z.object({
                documento: z.string(),
                nome: z.string(),
                banco: z.string(),
                agencia: z.string(),
                conta: z.string(),
                chavePix: z.string().optional(),
              }),
              corretorImobiliario: z
                .object({
                  documento: z.string(),
                  nome: z.string(),
                  creci: z.string(),
                  percentualComissao: z.number().nonnegative(),
                  banco: z.string(),
                  conta: z.string(),
                })
                .optional(),
            }),
          }),
        )
        .mutation(({ input }) => MotorSplitPaymentAberto.liquidar(input)),
    }),
    cnpj: router({
      consultar: procedimentoComPermissao("fiscal.ler")
        .input(z.object({ cnpj: z.string().min(14) }))
        .query(({ input }) => ServicoConsultaCnpjReceitaFederal.consultarCnpj(input.cnpj)),
    }),
    certidoes: router({
      emitirDossie: procedimentoComPermissao("fiscal.ler")
        .input(
          z.object({
            documento: z.string().min(11),
            nomeOuRazaoSocial: z.string().min(2),
            finalidade: z
              .enum([
                "compra_venda_imovel",
                "locacao_residencial",
                "incorporacao_patrimonio_afetacao",
                "financiamento_caixa",
              ])
              .optional(),
          }),
        )
        .mutation(({ input }) => MotorCertidoesRegularidadeFiscal.emitirDossie(input)),
    }),
    indicadoresBacen: router({
      obterQuadro: procedimentoComPermissao("fiscal.ler").query(() =>
        ServicoBancoCentralIndices.obterQuadroMacroeconomico(),
      ),
      calcularReajuste: procedimentoComPermissao("fiscal.ler")
        .input(
          z.object({
            valorAtual: z.number().positive(),
            indice: z.enum(["IPCA", "IGP-M", "TR"]),
            mesesPeriodo: z.number().optional(),
          }),
        )
        .mutation(({ input }) => ServicoBancoCentralIndices.calcularReajusteContrato(input)),
    }),
    tabelaFipe: router({
      listarVeiculos: procedimentoComPermissao("fiscal.ler").query(() =>
        ServicoTabelaFipePermuta.listarVeiculosReferencia(),
      ),
      consultar: procedimentoComPermissao("fiscal.ler")
        .input(z.object({ termo: z.string().min(1) }))
        .query(({ input }) => ServicoTabelaFipePermuta.consultarVeiculo(input.termo)),
      emitirLaudoPermuta: procedimentoComPermissao("fiscal.ler")
        .input(
          z.object({
            veiculoDescricaoOuCodigo: z.string().min(1),
            valorImovel: z.number().positive(),
            percentualDesagio: z.number().min(0).max(50).optional(),
            tituloImovel: z.string().optional(),
          }),
        )
        .mutation(({ input }) => ServicoTabelaFipePermuta.emitirLaudoPermuta(input)),
    }),
    esteiraCredito: router({
      simular: procedimentoComPermissao("fiscal.ler")
        .input(
          z.object({
            valorImovel: z.number().positive(),
            valorEntrada: z.number().nonnegative(),
            saldoFgts: z.number().nonnegative().optional(),
            rendaFamiliarBruta: z.number().positive(),
            prazoMeses: z.number().min(12).max(420),
            sistemaAmortizacao: z.enum(["SAC", "PRICE"]),
            taxaJurosAnualNominal: z.number().positive().optional(),
            dataNascimentoProponenteMaisVelho: z.string().optional(),
            possuiMaisDeUmComprador: z.boolean().optional(),
          }),
        )
        .mutation(({ input }) => ServicoEsteiraCreditoHabitacional.simularCredito(input)),
    }),
    zoneamentoUrbano: router({
      listarBairros: procedimentoComPermissao("fiscal.ler").query(() => ServicoZoneamentoTangaraSerra.listarBairros()),
      avaliarViabilidade: procedimentoComPermissao("fiscal.ler")
        .input(
          z.object({
            nomeBairroOuLoteamento: z.string().min(1),
            areaTerrenoMetros2: z.number().positive(),
            testadaFrontalMetros: z.number().positive().optional(),
            usoPretendido: z.enum([
              "RESIDENCIAL_UNIFAMILIAR",
              "RESIDENCIAL_MULTIFAMILIAR",
              "COMERCIAL_SERVICOS",
              "MISTO",
            ]),
          }),
        )
        .mutation(({ input }) => ServicoZoneamentoTangaraSerra.avaliarViabilidadeTerreno(input)),
    }),
    precificacaoAvm: router({
      avaliar: procedimentoComPermissao("fiscal.ler")
        .input(
          z.object({
            bairro: z.string().min(1),
            tipoImovel: z.enum(["CASA_TERREA", "SOBRADO", "APARTAMENTO", "TERRENO_LOTE", "COMERCIAL"]),
            areaUtilMetros2: z.number().positive(),
            quartos: z.number().nonnegative(),
            suites: z.number().nonnegative(),
            vagasGaragem: z.number().nonnegative(),
            padraoAcabamento: z.enum(["POPULAR_SIMPLES", "MEDIO", "ALTO_PADRAO", "LUXO"]),
            estadoConservacao: z.enum(["NOVO_PRIMEIRA_LOCACAO", "OTIMO", "BOM_HABITAVEL", "REFORMA_NECESSARIA"]),
            anoConstrucao: z.number().optional(),
          }),
        )
        .mutation(({ input }) => ServicoPrecificacaoAvm.avaliarImovel(input)),
    }),
    vistoriaIa: router({
      emitirLaudo: procedimentoComPermissao("fiscal.ler")
        .input(
          z.object({
            tipoVistoria: z.enum(["ENTRADA_CHECKIN", "SAIDA_CHECKOUT", "PERIODICA"]),
            codigoImovel: z.string().min(1),
            enderecoImovel: z.string().min(1),
            locatarioOuProprietario: z.string().min(1),
          }),
        )
        .mutation(({ input }) => ServicoVistoriaVisaoComputacional.emitirLaudoVistoriaCompleto(input)),
    }),
  });
  return {
    modulo: definirModulo({
      nome: "fiscal",
      versao: "0.1.0",
      descricao: "Recibos auditáveis e fluxo de NFS-e com conciliação por referência",
      dependeDe: ["core", "imobiliaria", "pessoas"],
      permissoes: [
        "fiscal.ler",
        "fiscal.configurar",
        "fiscal.email.enviar",
        "fiscal.automacao.executar",
        "fiscal.rascunho.gravar",
        "fiscal.recibo.confirmar",
        "fiscal.recibo.cancelar",
        "fiscal.nfse.homologacao",
        "fiscal.nfse.producao",
      ],
      eventosPublicados: [],
      router: fiscalRouter,
    }),
    router: fiscalRouter,
    recibos,
    notas,
    operacao,
    saida,
    eventosEmail,
    rodar,
  };
}

export * from "./split-payment-aberto.ts";
