import { createHash, randomUUID } from "node:crypto";
import type { RepositorioRegistros } from "@plataforma/db";
import type { FonteCadastrosFiscal } from "@plataforma/mod-pessoas";
import { z } from "zod";
import { emitenteSchema, nfseEntrada, type ServicoNfse, type ServicoRecibos } from "./documentos.ts";
import { type DestinatarioFiscal, enfileirarDocumento } from "./saida.ts";

export const servicoFiscalSchema = nfseEntrada.pick({
  inscricaoMunicipal: true,
  codigoMunicipio: true,
  itemListaServico: true,
  codigoTributarioMunicipio: true,
  aliquotaIss: true,
  issRetido: true,
  optanteSimples: true,
  naturezaOperacao: true,
});
export const perfilFiscalSchema = z.object({
  emitente: emitenteSchema,
  servico: servicoFiscalSchema.optional(),
  recibosAutomaticos: z.boolean().default(false),
  nfseAutomatica: z.boolean().default(false),
  automatizarDesde: z
    .string()
    .date()
    .default(() => new Date().toLocaleDateString("en-CA", { timeZone: "America/Cuiaba" })),
});
export type PerfilFiscal = z.output<typeof perfilFiscalSchema> & { atualizadoPor: string; atualizadoEm: string };
export type MovimentoFiscal = {
  id: string;
  cobrancaId: string;
  clienteId: string;
  descricao: string;
  natureza: "receber" | "repasse";
  tipo: "liquidacao" | "estorno";
  valorCentavos: number;
  data: string;
  origem: "equipe" | "provedor";
};
export interface FontePagamentosFiscal {
  listar(
    tenant: string,
    empresa: string,
  ): Promise<{ clientes: { id: string; nome: string }[]; movimentos: MovimentoFiscal[] }>;
}
export type DocumentoAdicional = {
  id: string;
  empresaId: string;
  nome: string;
  assunto: string;
  descricao: string;
  categoria: "declaracao" | "cobranca" | "contrato" | "outro";
  base64: string;
  destinatario: DestinatarioFiscal;
  criadoEm: string;
  autor: string;
};
export const documentoAdicionalSchema = z.object({
  nome: z
    .string()
    .min(5)
    .max(100)
    .regex(/^[\p{L}\p{N}_. ()-]+\.pdf$/iu),
  assunto: z.string().trim().min(5).max(160),
  descricao: z.string().trim().min(5).max(2000),
  categoria: z.enum(["declaracao", "cobranca", "contrato", "outro"]),
  base64: z.string().min(12).max(2_800_000),
  pessoaId: z.string().uuid(),
  contatoId: z.string().uuid().optional(),
});

type ConfigOperacaoFiscal = {
  cadastros?: FonteCadastrosFiscal;
  pagamentos?: FontePagamentosFiscal;
  recibos: ServicoRecibos;
  notas: ServicoNfse;
  producao: boolean;
};

export class OperacaoFiscal {
  readonly repo: RepositorioRegistros;
  private config: ConfigOperacaoFiscal;
  constructor(repo: RepositorioRegistros, config: ConfigOperacaoFiscal) {
    this.repo = repo;
    this.config = config;
  }
  perfil(tenant: string, empresa: string) {
    return this.repo.transacao(tenant, (tx) => tx.obter<PerfilFiscal>("perfil", empresa));
  }
  async salvarPerfil(tenant: string, empresa: string, autor: string, entrada: z.input<typeof perfilFiscalSchema>) {
    const d = perfilFiscalSchema.parse(entrada);
    if (this.config.producao && this.repo.modo !== "postgres")
      throw new Error("Configuração fiscal exige banco persistente em produção.");
    if (d.nfseAutomatica && !d.servico) throw new Error("Configure o serviço fiscal antes de automatizar notas.");
    const perfil = { ...d, atualizadoPor: autor, atualizadoEm: new Date().toISOString() };
    await this.repo.transacao(tenant, async (tx) => {
      await tx.salvar("perfil", empresa, empresa, perfil);
      await tx.salvar("auditoria_config", randomUUID(), empresa, {
        autor,
        em: perfil.atualizadoEm,
        acao: "perfil_fiscal_atualizado",
      });
    });
    return perfil;
  }
  async destinatario(tenant: string, empresa: string, pessoaId: string, contatoId?: string) {
    const p = await this.config.cadastros?.obter(tenant, empresa, pessoaId);
    if (!p) throw new Error("Pessoa não vinculada à empresa ou cadastro indisponível.");
    if (!p.documento) throw new Error("Cadastre o CPF/CNPJ da pessoa antes de emitir.");
    const principal = await this.repo.transacao(tenant, (tx) =>
      tx.obter<{ contatoId: string }>("contato_fiscal", `${empresa}:${pessoaId}`),
    );
    const escolhido = contatoId ?? principal?.contatoId;
    const email = escolhido
      ? p.emails.find((c) => c.id === escolhido)
      : p.emails.length === 1
        ? p.emails[0]
        : undefined;
    if (contatoId && !email) throw new Error("E-mail não pertence ao cadastro selecionado.");
    return {
      pessoa: p,
      destinatario: {
        pessoaId: p.id,
        nome: p.nome,
        ...(email ? { email: email.valor, contatoId: email.id } : {}),
      } satisfies DestinatarioFiscal,
    };
  }
  async definirContato(tenant: string, empresa: string, autor: string, pessoaId: string, contatoId: string) {
    await this.destinatario(tenant, empresa, pessoaId, contatoId);
    await this.repo.transacao(tenant, (tx) =>
      tx.salvar("contato_fiscal", `${empresa}:${pessoaId}`, empresa, {
        pessoaId,
        contatoId,
        autor,
        em: new Date().toISOString(),
      }),
    );
  }
  async vincularPortal(tenant: string, empresa: string, autor: string, clienteId: string, pessoaId: string) {
    const fonte = await this.config.pagamentos?.listar(tenant, empresa);
    if (!fonte?.clientes.some((c) => c.id === clienteId))
      throw new Error("Cliente não disponível no portal desta empresa.");
    await this.destinatario(tenant, empresa, pessoaId);
    await this.repo.transacao(tenant, (tx) =>
      tx.salvar("vinculo_portal", `${empresa}:${clienteId}`, empresa, { clienteId, pessoaId, autor }),
    );
  }
  async origem(tenant: string, empresa: string) {
    const fonte = await this.config.pagamentos?.listar(tenant, empresa);
    const vinculos = await this.repo.transacao(tenant, (tx) =>
      tx.listar<{ clienteId: string; pessoaId: string }>("vinculo_portal", empresa),
    );
    const servicos = await this.repo.transacao(tenant, (tx) =>
      tx.listar<{ cobrancaId: string; confirmado: boolean }>("servico_confirmado", empresa),
    );
    return {
      clientes: (fonte?.clientes ?? []).map((c) => ({
        ...c,
        pessoaId: vinculos.find((v) => v.clienteId === c.id)?.pessoaId ?? null,
      })),
      cobrancas: [
        ...new Map(
          (fonte?.movimentos ?? [])
            .filter((m) => m.natureza === "receber")
            .map((m) => [
              m.cobrancaId,
              {
                id: m.cobrancaId,
                descricao: m.descricao,
                servicoConfirmado: servicos.some((s) => s.cobrancaId === m.cobrancaId && s.confirmado),
              },
            ]),
        ).values(),
      ],
      movimentos: fonte?.movimentos.length ?? 0,
      disponivel: !!this.config.pagamentos,
    };
  }
  async classificarServico(tenant: string, empresa: string, autor: string, cobrancaId: string, confirmado: boolean) {
    const fonte = await this.config.pagamentos?.listar(tenant, empresa);
    if (!fonte?.movimentos.some((m) => m.cobrancaId === cobrancaId && m.natureza === "receber"))
      throw new Error("Cobrança de recebimento não disponível.");
    await this.repo.transacao(tenant, (tx) =>
      tx.salvar("servico_confirmado", `${empresa}:${cobrancaId}`, empresa, {
        cobrancaId,
        confirmado,
        autor,
        em: new Date().toISOString(),
      }),
    );
  }
  async sincronizar(tenant: string, empresa: string) {
    const perfil = await this.perfil(tenant, empresa);
    if (!perfil || (!perfil.recibosAutomaticos && !perfil.nfseAutomatica))
      return { recibos: 0, notas: 0, pendencias: [] as string[] };
    const fonte = await this.config.pagamentos?.listar(tenant, empresa);
    if (!fonte) return { recibos: 0, notas: 0, pendencias: ["Fonte de pagamentos do portal indisponível."] };
    const vinculos = await this.repo.transacao(tenant, (tx) =>
      tx.listar<{ clienteId: string; pessoaId: string }>("vinculo_portal", empresa),
    );
    const estornadas = new Set(fonte.movimentos.filter((m) => m.tipo === "estorno").map((m) => m.cobrancaId));
    const servicos = await this.repo.transacao(tenant, (tx) =>
      tx.listar<{ cobrancaId: string; confirmado: boolean }>("servico_confirmado", empresa),
    );
    const pendencias = new Set<string>();
    let recibos = 0,
      notas = 0;
    let processados = 0;
    for (const m of fonte.movimentos.filter((m) => m.tipo === "liquidacao" && m.data >= perfil.automatizarDesde)) {
      if (processados >= 30) {
        pendencias.add("Há pagamentos adicionais para a próxima rodada de automação.");
        break;
      }
      if (estornadas.has(m.cobrancaId)) {
        pendencias.add("Há cobrança com estorno: revise os documentos emitidos antes de qualquer novo envio.");
        continue;
      }
      const vinculo = vinculos.find((v) => v.clienteId === m.clienteId);
      if (!vinculo) {
        pendencias.add("Vincule os clientes do portal ao cadastro único para automatizar documentos.");
        continue;
      }
      try {
        const { pessoa, destinatario } = await this.destinatario(tenant, empresa, vinculo.pessoaId);
        const origem = `portal:${m.id}`;
        const chave = createHash("sha256").update(`${empresa}:${origem}`).digest("hex");
        // Marcadores são recuperáveis: criação idempotente e checkpoint após cada documento.
        const feito =
          (await this.repo.transacao(tenant, (tx) =>
            tx.obter<{ reciboId?: string; notaId?: string }>("origem_processada", chave),
          )) ?? {};
        if (perfil.recibosAutomaticos && !feito.reciboId) {
          processados++;
          const r = await this.config.recibos.criar(tenant, empresa, "automacao-portal", {
            chave,
            emitente: perfil.emitente,
            pagador: { nome: pessoa.nome, documento: pessoa.documento! },
            destinatario,
            origem,
            direcao: m.natureza === "repasse" ? "pagamento" : "recebimento",
            valorCentavos: m.valorCentavos,
            referente: m.descricao,
            competencia: m.data.slice(0, 7),
            categoria: "outro",
          });
          await this.config.recibos.confirmar(tenant, empresa, "automacao-portal", r.id, {
            pagoEm: m.data,
            comprovante: `PORTAL-${m.id}`,
          });
          feito.reciboId = r.id;
          recibos++;
          await this.repo.transacao(tenant, (tx) => tx.salvar("origem_processada", chave, empresa, feito));
        }
        if (
          perfil.nfseAutomatica &&
          perfil.servico &&
          m.natureza === "receber" &&
          !feito.notaId &&
          servicos.some((s) => s.cobrancaId === m.cobrancaId && s.confirmado)
        ) {
          processados++;
          const n = await this.config.notas.criar(tenant, empresa, "automacao-portal", {
            ...perfil.servico,
            chave,
            emitente: perfil.emitente,
            tomador: { nome: pessoa.nome, documento: pessoa.documento!, email: destinatario.email },
            destinatario,
            origem,
            discriminacao: `Prestação vinculada: ${m.descricao}`,
            valorCentavos: m.valorCentavos,
            dataEmissao: `${m.data}T04:00:00.000Z`,
          });
          // Persistir a referência antes de transmitir; consulta é a única recuperação de envio incerto.
          feito.notaId = n.id;
          await this.repo.transacao(tenant, (tx) => tx.salvar("origem_processada", chave, empresa, feito));
          notas++;
        }
      } catch {
        pendencias.add(
          "Um pagamento exige revisão do cadastro, contato ou perfil fiscal. Confira os vínculos e dados obrigatórios.",
        );
      }
    }
    // Rascunhos automáticos podem aguardar configuração do provedor, sem perder a referência.
    const lista = await this.config.notas.listar(tenant, empresa);
    for (const n of lista
      .filter(
        (n) =>
          typeof n.origem === "string" &&
          n.origem.startsWith("portal:") &&
          ["rascunho", "enviando", "incerta", "processando"].includes(n.estado),
      )
      .slice(0, 10)) {
      const movimento = fonte.movimentos.find((m) => `portal:${m.id}` === n.origem);
      if (!movimento || estornadas.has(movimento.cobrancaId)) continue;
      try {
        if (
          n.estado === "rascunho" &&
          perfil.nfseAutomatica &&
          servicos.some((s) => s.cobrancaId === movimento.cobrancaId && s.confirmado)
        )
          await this.config.notas.enviar(tenant, empresa, "automacao-portal", n.id);
        else if (["enviando", "incerta", "processando"].includes(n.estado))
          await this.config.notas.consultar(tenant, empresa, "automacao-portal", n.id);
      } catch {
        pendencias.add("Existem notas aguardando configuração ou retorno do provedor fiscal.");
      }
    }
    return { recibos, notas, pendencias: [...pendencias] };
  }
  async pagamentoValido(tenant: string, empresa: string, origem?: string) {
    if (!origem?.startsWith("portal:")) return true;
    const fonte = await this.config.pagamentos?.listar(tenant, empresa);
    const m = fonte?.movimentos.find((m) => `portal:${m.id}` === origem);
    return !!m && !fonte!.movimentos.some((v) => v.cobrancaId === m.cobrancaId && v.tipo === "estorno");
  }
  async anexar(tenant: string, empresa: string, autor: string, entrada: z.input<typeof documentoAdicionalSchema>) {
    if (this.config.producao && this.repo.modo !== "postgres")
      throw new Error("Documentos exigem banco persistente em produção.");
    const d = documentoAdicionalSchema.parse(entrada);
    const bytes = Buffer.from(d.base64, "base64");
    if (
      bytes.length > 2_000_000 ||
      !bytes.subarray(0, 5).equals(Buffer.from("%PDF-")) ||
      bytes.toString("base64") !== d.base64
    )
      throw new Error("Envie um PDF válido de até 2 MB.");
    const { destinatario } = await this.destinatario(tenant, empresa, d.pessoaId, d.contatoId);
    const { pessoaId, contatoId, ...campos } = d;
    const doc: DocumentoAdicional = {
      ...campos,
      id: randomUUID(),
      empresaId: empresa,
      destinatario,
      autor,
      criadoEm: new Date().toISOString(),
    };
    await this.repo.transacao(tenant, async (tx) => {
      await tx.salvar("documento", doc.id, empresa, doc);
      await enfileirarDocumento(tx, {
        empresaId: empresa,
        tipo: "documento",
        documentoId: doc.id,
        destinatario,
        autor,
      });
    });
    return doc.id;
  }
  documento(tenant: string, empresa: string, id: string) {
    return this.repo.transacao(tenant, async (tx) => {
      const d = await tx.obter<DocumentoAdicional>("documento", id);
      return d?.empresaId === empresa ? d : null;
    });
  }
  async documentos(tenant: string, empresa: string) {
    return (await this.repo.transacao(tenant, (tx) => tx.listar<DocumentoAdicional>("documento", empresa))).map(
      ({ base64, ...meta }) => meta,
    );
  }
}
