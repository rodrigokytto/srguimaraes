import { randomUUID } from "node:crypto";
import type { RepositorioRegistros, TransacaoRegistros } from "@plataforma/db";
import { z } from "zod";
import { ErroPortal } from "./erro.ts";
import type { EscopoPortal } from "./tipos-bancarios.ts";

const texto = z.string().trim().min(2).max(200);
const evidencia = z.string().trim().min(10).max(2000);
const valor = z.number().int().nonnegative().max(1_000_000_000_000);
const tiposDocumento = z.enum(["identificacao", "renda", "imovel", "autorizacao"]);
export const entradaDossie = z
  .object({
    clienteId: z.string().uuid(),
    propostaOrigemId: z.string().uuid().optional(),
    produto: z.enum([
      "imobiliario",
      "home_equity",
      "construcao",
      "credito_proprio",
      "emprestimo_pessoal",
      "capital_giro",
      "consignado",
    ]),
    referencia: texto,
    responsavel: texto,
    prazo: z.string().date(),
    valorBemCentavos: valor.positive(),
    entradaCentavos: valor,
    rendaCentavos: valor.positive(),
    compromissosCentavos: valor,
    limiteComprometimento: z.number().min(1).max(100),
  })
  .refine((d) => d.entradaCentavos < d.valorBemCentavos, "Entrada deve ser menor que o valor do bem.")
  .refine(
    (d) => !["emprestimo_pessoal", "capital_giro", "consignado"].includes(d.produto) || d.entradaCentavos === 0,
    "Empréstimo sem garantia exige entrada zero; informe o valor líquido solicitado.",
  );
function documentosDoProduto(produto: string): DossieCredito["documentos"] {
  const semGarantia = ["emprestimo_pessoal", "capital_giro", "consignado"].includes(produto);
  return tiposDocumento.options.map((tipo) =>
    tipo === "imovel" && semGarantia
      ? {
          tipo,
          situacao: "dispensado",
          evidencia: "Modalidade sem garantia de bem; dispensa automática apenas da documentação do imóvel.",
        }
      : { tipo, situacao: "pendente" },
  );
}
const base = { versao: z.number().int().positive(), evidencia };
export const comandoCredito = z.discriminatedUnion("acao", [
  z.object({
    ...base,
    acao: z.literal("documento"),
    item: tiposDocumento,
    situacao: z.enum(["pendente", "conferido", "dispensado"]),
    documentoId: z.string().uuid().optional(),
  }),
  z.object({ ...base, acao: z.literal("parecer") }),
  z.object({ ...base, acao: z.literal("revisar"), resultado: z.enum(["aprovar", "devolver", "recusar"]) }),
  z.object({ ...base, acao: z.literal("editar"), dados: entradaDossie }),
  z.object({ ...base, acao: z.literal("anotar") }),
  z.object({ ...base, acao: z.literal("cancelar") }),
  z.object({
    ...base,
    acao: z.literal("instituicao"),
    instituicao: texto,
    situacao: z.enum(["enviada", "pendente", "aprovada", "recusada", "contratada", "liberada", "cancelada"]),
    protocolo: z.string().trim().min(3).max(150),
    validade: z.string().date().optional(),
    taxaAnual: z.number().min(0).max(100).optional(),
    cetAnual: z.number().min(0).max(200).optional(),
    indexador: z.enum(["prefixado", "tr", "ipca", "cdi", "outro"]).optional(),
    amortizacao: z.enum(["sac", "price", "outra"]).optional(),
    parcelaCentavos: valor.positive().optional(),
    prazoMeses: z.number().int().min(1).max(600).optional(),
    valorAprovadoCentavos: valor.positive().optional(),
    entradaExigidaCentavos: valor.optional(),
    totalAPagarCentavos: valor.positive().optional(),
    seguroMensalCentavos: valor.optional(),
    tarifasCentavos: valor.optional(),
    exigenciasDocumentais: z.string().trim().min(1).max(500).optional(),
  }),
]);
type Retorno = z.infer<typeof comandoCredito> & { acao: "instituicao" };
export type DossieCredito = z.infer<typeof entradaDossie> & {
  id: string;
  empresa: string;
  criadoPor: string;
  criadoEm: string;
  atualizadoEm: string;
  versao: number;
  situacao: "documentacao" | "revisao" | "aprovada_internamente" | "recusada_internamente" | "cancelada";
  documentos: {
    tipo: z.infer<typeof tiposDocumento>;
    situacao: "pendente" | "conferido" | "dispensado";
    documentoId?: string;
    evidencia?: string;
  }[];
  parecer?: { ator: string; evidencia: string };
  instituicoes: (Omit<Retorno, "acao" | "versao"> & { registradoPor: string; registradoEm: string })[];
  historico: { ator: string; acao: string; evidencia: string; em: string; versao: number; detalhes?: unknown }[];
};
/** Projeção operacional: nunca contém renda, documentos, parecer ou decisão bancária. */
export type AndamentoCredito = {
  dossieId: string;
  empresaId: string;
  pessoaId: string;
  versao: number;
  ocorridoEm: string;
  etapa: "documentacao" | "revisao" | "acompanhamento" | "encerrado";
};
type PendenciaRelacionamento = { dossieId: string; versao: number; entregue: number };

/** Orquestração interna. Não consulta bureau nem executa concessão ou transação bancária. */
export class MesaCredito {
  private repo: RepositorioRegistros;
  private producao: boolean;
  private agora: () => Date;
  constructor(repo: RepositorioRegistros, producao: boolean, agora = () => new Date()) {
    this.repo = repo;
    this.producao = producao;
    this.agora = agora;
  }
  private verificar() {
    if (this.producao && this.repo.modo !== "postgres")
      throw new ErroPortal("Mesa de crédito exige persistência em produção.", 503);
  }
  private async agendarRelacionamento(tx: TransacaoRegistros, d: DossieCredito) {
    const anterior = await tx.obter<PendenciaRelacionamento>("credito_relacionamento", d.id, d.empresa);
    await tx.salvar("credito_relacionamento", d.id, d.empresa, {
      dossieId: d.id,
      versao: d.versao,
      entregue: anterior?.entregue ?? 0,
    } satisfies PendenciaRelacionamento);
  }
  /** Reconcilia também dossiês anteriores à integração. Falha de destino mantém a entrega pendente. */
  async sincronizarRelacionamento(e: EscopoPortal, entregar: (d: AndamentoCredito) => Promise<void>) {
    this.verificar();
    const fila = await this.repo.transacao(e.tenant, async (tx) => {
      const saida: AndamentoCredito[] = [];
      let semVinculo = 0;
      for (const d of await tx.listar<DossieCredito>("credito_dossie", e.empresa)) {
        const anterior = await tx.obter<PendenciaRelacionamento>("credito_relacionamento", d.id, e.empresa);
        if (anterior && anterior.entregue >= d.versao) continue;
        if (!anterior) await this.agendarRelacionamento(tx, d);
        const cliente = await tx.obter<{ empresa: string; ativo: boolean; pessoaId?: string }>(
          "cliente",
          d.clienteId,
          e.empresa,
        );
        if (!cliente?.ativo || cliente.empresa !== e.empresa || !cliente.pessoaId) {
          semVinculo++;
          continue;
        }
        saida.push({
          dossieId: d.id,
          empresaId: e.empresa,
          pessoaId: cliente.pessoaId,
          versao: d.versao,
          ocorridoEm: d.atualizadoEm,
          etapa:
            d.situacao === "aprovada_internamente"
              ? "acompanhamento"
              : ["cancelada", "recusada_internamente"].includes(d.situacao)
                ? "encerrado"
                : (d.situacao as "documentacao" | "revisao"),
        });
      }
      return { saida, semVinculo };
    });
    let sincronizados = 0,
      falhas = 0;
    for (const item of fila.saida) {
      try {
        await entregar(item);
        await this.repo.transacao(e.tenant, async (tx) => {
          const registro = await tx.obter<PendenciaRelacionamento>("credito_relacionamento", item.dossieId, e.empresa);
          if (registro)
            await tx.salvar("credito_relacionamento", item.dossieId, e.empresa, {
              ...registro,
              entregue: Math.max(registro.entregue, item.versao),
            });
        });
        sincronizados++;
      } catch {
        falhas++;
      }
    }
    return { sincronizados, semVinculo: fila.semVinculo, falhas, pendente: fila.semVinculo + falhas > 0 };
  }
  async listar(e: EscopoPortal) {
    this.verificar();
    return this.repo.transacao(e.tenant, (tx) => tx.listar<DossieCredito>("credito_dossie", e.empresa));
  }
  async criar(e: EscopoPortal, entrada: z.input<typeof entradaDossie>) {
    this.verificar();
    const d = entradaDossie.parse(entrada);
    return this.repo.transacao(e.tenant, async (tx) => {
      const c = await tx.obter<{ empresa: string; ativo: boolean }>("cliente", d.clienteId);
      if (!c || c.empresa !== e.empresa || !c.ativo) throw new ErroPortal("Cliente não disponível.", 404);
      if (d.propostaOrigemId) {
        const origem = await tx.obter<{ empresa: string; clienteId: string }>("proposta", d.propostaOrigemId);
        if (!origem || origem.empresa !== e.empresa || origem.clienteId !== d.clienteId)
          throw new ErroPortal("Solicitação não disponível para este cliente.", 404);
        if (
          (await tx.listar<DossieCredito>("credito_dossie", e.empresa)).some(
            (x) => x.propostaOrigemId === d.propostaOrigemId,
          )
        )
          throw new ErroPortal("Esta solicitação já possui dossiê.", 409);
      }
      const em = this.agora().toISOString();
      const r: DossieCredito = {
        ...d,
        id: randomUUID(),
        empresa: e.empresa,
        criadoPor: e.ator,
        criadoEm: em,
        atualizadoEm: em,
        versao: 1,
        situacao: "documentacao",
        documentos: documentosDoProduto(d.produto),
        instituicoes: [],
        historico: [{ ator: e.ator, acao: "criar", evidencia: "Dossiê criado pela equipe financeira.", em, versao: 1 }],
      };
      await tx.salvar("credito_dossie", r.id, e.empresa, r);
      await this.agendarRelacionamento(tx, r);
      return r;
    });
  }
  async comandar(e: EscopoPortal, id: string, entrada: z.input<typeof comandoCredito>) {
    this.verificar();
    const c = comandoCredito.parse(entrada);
    return this.repo.transacao(e.tenant, async (tx) => {
      const d = await tx.obter<DossieCredito>("credito_dossie", id);
      if (!d || d.empresa !== e.empresa) throw new ErroPortal("Dossiê não disponível.", 404);
      if (d.versao !== c.versao)
        throw new ErroPortal("Este dossiê foi atualizado. Recarregue antes de continuar.", 409);
      if (["cancelada", "recusada_internamente"].includes(d.situacao)) throw new ErroPortal("Dossiê encerrado.");
      if (c.acao === "editar") {
        if (d.situacao !== "documentacao") throw new ErroPortal("Devolva para documentação antes de alterar os dados.");
        if (c.dados.clienteId !== d.clienteId) throw new ErroPortal("O cliente do dossiê não pode ser trocado.");
        if (c.dados.propostaOrigemId !== d.propostaOrigemId)
          throw new ErroPortal("A origem do dossiê não pode ser trocada.");
        Object.assign(d, c.dados);
        d.documentos = documentosDoProduto(c.dados.produto);
        delete d.parecer;
      } else if (c.acao === "documento") {
        if (d.situacao !== "documentacao")
          throw new ErroPortal("Devolva o dossiê para documentação antes de alterar documentos.");
        if (c.documentoId) {
          const doc = await tx.obter<{ empresa: string; clienteId: string }>("documento", c.documentoId);
          if (!doc || doc.empresa !== e.empresa || doc.clienteId !== d.clienteId)
            throw new ErroPortal("Documento não disponível para este cliente.", 404);
        }
        const item = d.documentos.find((i) => i.tipo === c.item)!;
        Object.assign(item, { situacao: c.situacao, evidencia: c.evidencia });
        delete item.documentoId;
        if (c.documentoId) item.documentoId = c.documentoId;
      } else if (c.acao === "parecer") {
        if (d.situacao !== "documentacao" || d.documentos.some((i) => i.situacao === "pendente"))
          throw new ErroPortal("Conclua a documentação antes do parecer.");
        d.parecer = { ator: e.ator, evidencia: c.evidencia };
        d.situacao = "revisao";
      } else if (c.acao === "revisar") {
        if (!["revisao", "aprovada_internamente"].includes(d.situacao) || !d.parecer)
          throw new ErroPortal("Registre um parecer antes da revisão.");
        if (d.parecer.ator === e.ator || d.criadoPor === e.ator)
          throw new ErroPortal("A revisão deve ser feita por outra pessoa.");
        if (d.situacao === "aprovada_internamente" && c.resultado !== "devolver")
          throw new ErroPortal("A revisão já foi concluída.");
        if (d.instituicoes.some((i) => !["recusada", "cancelada"].includes(i.situacao)))
          throw new ErroPortal("Encerre as propostas externas antes de devolver o dossiê.");
        d.situacao =
          c.resultado === "aprovar"
            ? "aprovada_internamente"
            : c.resultado === "recusar"
              ? "recusada_internamente"
              : "documentacao";
      } else if (c.acao === "cancelar") {
        if (d.instituicoes.some((i) => !["recusada", "cancelada"].includes(i.situacao)))
          throw new ErroPortal("Encerre as propostas externas antes de cancelar o dossiê.");
        d.situacao = "cancelada";
      } else if (c.acao === "instituicao") {
        if (d.situacao !== "aprovada_internamente")
          throw new ErroPortal("Aprovação interna necessária para registrar envio externo.");
        if (
          ["contratada", "liberada"].includes(c.situacao) &&
          d.instituicoes.some(
            (i) =>
              i.instituicao.toLocaleLowerCase("pt-BR") !== c.instituicao.toLocaleLowerCase("pt-BR") &&
              ["contratada", "liberada"].includes(i.situacao),
          )
        )
          throw new ErroPortal("Já existe contratação para este dossiê.");
        if (
          c.situacao !== "aprovada" &&
          [
            c.validade,
            c.valorAprovadoCentavos,
            c.parcelaCentavos,
            c.prazoMeses,
            c.taxaAnual,
            c.cetAnual,
            c.indexador,
            c.amortizacao,
            c.entradaExigidaCentavos,
            c.totalAPagarCentavos,
            c.seguroMensalCentavos,
            c.tarifasCentavos,
            c.exigenciasDocumentais,
          ].some((v) => v !== undefined)
        )
          throw new ErroPortal("As condições são registradas apenas no retorno de aprovação.");
        const chave = c.instituicao.toLocaleLowerCase("pt-BR");
        const anterior = d.instituicoes.find((i) => i.instituicao.toLocaleLowerCase("pt-BR") === chave);
        const transicoes: Record<string, string[]> = {
          enviada: ["pendente", "aprovada", "recusada", "cancelada"],
          pendente: ["enviada", "aprovada", "recusada", "cancelada"],
          aprovada: ["contratada", "cancelada"],
          contratada: ["liberada", "cancelada"],
          liberada: [],
          recusada: [],
          cancelada: [],
        };
        if (
          (!anterior && c.situacao !== "enviada") ||
          (anterior && !transicoes[anterior.situacao]!.includes(c.situacao))
        )
          throw new ErroPortal("Transição da instituição inválida. Registre primeiro o envio.");
        if (
          c.situacao === "aprovada" &&
          (!c.validade ||
            !c.valorAprovadoCentavos ||
            !c.parcelaCentavos ||
            !c.prazoMeses ||
            c.taxaAnual === undefined ||
            c.cetAnual === undefined)
        )
          throw new ErroPortal("Informe validade, valor aprovado, parcela, prazo, taxa e CET da instituição.");
        const hoje = this.agora().toLocaleDateString("en-CA", { timeZone: "America/Cuiaba" });
        if (c.validade && c.validade < hoje) throw new ErroPortal("Validade vencida.");
        if (c.situacao === "contratada" && anterior?.validade && anterior.validade < hoje)
          throw new ErroPortal("A aprovação da instituição venceu.");
        if (c.valorAprovadoCentavos && c.valorAprovadoCentavos > d.valorBemCentavos - d.entradaCentavos)
          throw new ErroPortal("Valor aprovado supera o valor solicitado.");
        const { acao: _, versao: __, ...condicao } = c;
        const retorno = { ...anterior, ...condicao, registradoPor: e.ator, registradoEm: this.agora().toISOString() };
        if (anterior) d.instituicoes[d.instituicoes.indexOf(anterior)] = retorno;
        else d.instituicoes.push(retorno);
      }
      d.versao++;
      d.atualizadoEm = this.agora().toISOString();
      d.historico.push({
        ator: e.ator,
        acao: c.acao,
        evidencia:
          c.acao === "instituicao"
            ? `${c.instituicao}: ${c.situacao}; protocolo ${c.protocolo}. ${c.evidencia}`
            : c.evidencia,
        em: d.atualizadoEm,
        versao: d.versao,
        detalhes: c,
      });
      await tx.salvar("credito_dossie", id, e.empresa, d);
      await this.agendarRelacionamento(tx, d);
      return d;
    });
  }
}
