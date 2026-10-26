import { createHash, randomUUID } from "node:crypto";
import type { RepositorioRegistros, TransacaoRegistros } from "@plataforma/db";
import { cnpjValido, normalizarDocumento } from "@plataforma/mod-pessoas";
import { z } from "zod";
import { type AnexoFiscal, destinatarioSchema, enfileirarDocumento } from "./saida.ts";

export const emitenteSchema = z
  .object({
    nome: z.string().trim().min(2).max(160),
    cnpj: z
      .string()
      .transform((v) => v.replace(/\D/g, ""))
      .refine(cnpjValido, "CNPJ inválido."),
  })
  .strict();
export const origemDocumento = z.object({ tipo: z.literal("pedido"), id: z.string().uuid() }).strict();
export const reciboEntrada = z
  .object({
    chave: z.string().regex(/^[a-zA-Z0-9_-]{8,100}$/),
    emitente: emitenteSchema,
    pagador: z
      .object({
        nome: z.string().trim().min(2).max(160),
        documento: z.string().refine((v) => !!normalizarDocumento(v), "CPF/CNPJ do pagador inválido."),
      })
      .strict(),
    valorCentavos: z.number().int().positive().max(1_000_000_000_000),
    referente: z.string().trim().min(5).max(3000),
    competencia: z.string().regex(/^\d{4}-(0[1-9]|1[0-2])$/),
    categoria: z.enum(["comissao", "administracao", "aluguel", "caucao", "outro"]),
    direcao: z.enum(["recebimento", "pagamento"]).optional(),
    destinatario: destinatarioSchema.optional(),
    origem: z.union([z.string().min(3).max(200), origemDocumento]).optional(),
  })
  .strict();
export type EventoDocumento = { acao: string; autor: string; em: string; motivo?: string };
export type Recibo = z.output<typeof reciboEntrada> & {
  id: string;
  empresaId: string;
  hashEntrada: string;
  estado: "rascunho" | "confirmado" | "cancelado";
  numero: string | null;
  pagoEm: string | null;
  comprovante: string | null;
  hash: string | null;
  historico: EventoDocumento[];
};
const hash = (d: unknown) => createHash("sha256").update(JSON.stringify(d)).digest("hex");
async function registrarIdempotente<T extends { id: string; hashEntrada: string }>(
  tx: TransacaoRegistros,
  empresa: string,
  tipo: string,
  chave: string,
  hashEntrada: string,
  criar: () => T,
) {
  const chaveId = `${empresa}:${tipo}:${chave}`;
  const existente = await tx.obter<{ id: string }>("idempotencia", chaveId);
  if (existente) {
    const registro = await tx.obter<T>(tipo, existente.id);
    if (!registro || registro.hashEntrada !== hashEntrada) throw new Error("Chave já utilizada com outro documento.");
    return registro;
  }
  const registro = criar();
  await tx.salvar(tipo, registro.id, empresa, registro);
  await tx.salvar("idempotencia", chaveId, empresa, { id: registro.id });
  return registro;
}
export class ServicoRecibos {
  readonly repo: RepositorioRegistros;
  private producao: boolean;
  private agora: () => Date;
  constructor(repo: RepositorioRegistros, producao: boolean, agora = () => new Date()) {
    this.repo = repo;
    this.producao = producao;
    this.agora = agora;
  }
  async criar(tenant: string, empresa: string, autor: string, dados: z.input<typeof reciboEntrada>) {
    const d = reciboEntrada.parse(dados);
    return this.repo.transacao(tenant, (tx) =>
      registrarIdempotente(
        tx,
        empresa,
        "recibo",
        d.chave,
        hash(d),
        () =>
          ({
            ...d,
            id: randomUUID(),
            empresaId: empresa,
            hashEntrada: hash(d),
            estado: "rascunho",
            numero: null,
            pagoEm: null,
            comprovante: null,
            hash: null,
            historico: [{ acao: "rascunho_criado", autor, em: this.agora().toISOString() }],
          }) satisfies Recibo,
      ),
    );
  }
  async confirmar(
    tenant: string,
    empresa: string,
    autor: string,
    id: string,
    pagamento: { pagoEm: string; comprovante: string },
  ) {
    const entrada = z
      .object({ pagoEm: z.string().date(), comprovante: z.string().trim().min(8).max(200) })
      .parse(pagamento);
    if (this.producao && this.repo.modo !== "postgres")
      throw new Error("Confirmação bloqueada: recibos exigem banco persistente no ambiente publicado.");
    const dataHoje = new Intl.DateTimeFormat("en-CA", {
      timeZone: "America/Cuiaba",
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
    }).format(this.agora());
    if (entrada.pagoEm > dataHoje) throw new Error("Pagamento não pode estar no futuro.");
    return this.repo.transacao(tenant, async (tx) => {
      const r = await tx.obter<Recibo>("recibo", id);
      if (!r || r.empresaId !== empresa) throw new Error("Recibo não encontrado.");
      if (r.estado === "confirmado") {
        if (r.pagoEm !== entrada.pagoEm || r.comprovante !== entrada.comprovante)
          throw new Error("Recibo já confirmado com outro pagamento.");
        return r;
      }
      if (r.estado !== "rascunho") throw new Error("Recibo cancelado não pode ser confirmado.");
      const ano = entrada.pagoEm.slice(0, 4);
      const seqId = `${empresa}:${ano}`;
      const seq = (await tx.obter<{ valor: number }>("sequencia_recibo", seqId))?.valor ?? 0;
      r.numero = `${ano}-${String(seq + 1).padStart(6, "0")}`;
      r.estado = "confirmado";
      r.pagoEm = entrada.pagoEm;
      r.comprovante = entrada.comprovante;
      r.historico.push({ acao: "pagamento_declarado_pela_equipe", autor, em: this.agora().toISOString() });
      r.hash = hash({
        id: r.id,
        empresaId: r.empresaId,
        emitente: r.emitente,
        pagador: r.pagador,
        valorCentavos: r.valorCentavos,
        referente: r.referente,
        competencia: r.competencia,
        categoria: r.categoria,
        numero: r.numero,
        pagoEm: r.pagoEm,
        comprovante: r.comprovante,
        ...(r.direcao ? { direcao: r.direcao } : {}),
        ...(r.destinatario ? { destinatario: r.destinatario } : {}),
      });
      await tx.salvar("sequencia_recibo", seqId, empresa, { valor: seq + 1 });
      await tx.salvar("recibo", id, empresa, r);
      await enfileirarDocumento(
        tx,
        { empresaId: empresa, tipo: "recibo", documentoId: id, destinatario: r.destinatario, autor },
        this.agora(),
      );
      return r;
    });
  }
  async cancelar(tenant: string, empresa: string, autor: string, id: string, motivo: string) {
    const texto = z.string().trim().min(10).max(500).parse(motivo);
    return this.repo.transacao(tenant, async (tx) => {
      const r = await tx.obter<Recibo>("recibo", id);
      if (!r || r.empresaId !== empresa) throw new Error("Recibo não encontrado.");
      if (r.estado === "cancelado") return r;
      r.estado = "cancelado";
      r.historico.push({ acao: "cancelado", autor, em: this.agora().toISOString(), motivo: texto });
      await tx.salvar("recibo", id, empresa, r);
      return r;
    });
  }
  listar(tenant: string, empresa: string) {
    return this.repo.transacao(tenant, (tx) => tx.listar<Recibo>("recibo", empresa));
  }
  obter(tenant: string, empresa: string, id: string) {
    return this.repo.transacao(tenant, async (tx) => {
      const r = await tx.obter<Recibo>("recibo", id);
      return r?.empresaId === empresa ? r : null;
    });
  }
}

export const nfseEntrada = z
  .object({
    chave: z.string().regex(/^[a-zA-Z0-9_-]{8,100}$/),
    emitente: emitenteSchema,
    inscricaoMunicipal: z.string().min(1).max(30),
    codigoMunicipio: z.string().regex(/^\d{7}$/),
    tomador: z
      .object({
        nome: z.string().trim().min(2).max(160),
        documento: z.string().refine((v) => !!normalizarDocumento(v)),
        email: z.string().email().optional(),
      })
      .strict(),
    discriminacao: z.string().trim().min(10).max(3000),
    valorCentavos: z.number().int().positive().max(1_000_000_000_000),
    itemListaServico: z.string().regex(/^\d{1,2}\.\d{2}$/),
    codigoTributarioMunicipio: z.string().min(1).max(30),
    aliquotaIss: z.number().min(0).max(5),
    issRetido: z.boolean(),
    optanteSimples: z.boolean(),
    naturezaOperacao: z.number().int().min(1).max(6),
    dataEmissao: z.string().datetime(),
    destinatario: destinatarioSchema.optional(),
    origem: z.union([z.string().min(3).max(200), origemDocumento]).optional(),
  })
  .strict();
export type Nfse = z.output<typeof nfseEntrada> & {
  id: string;
  empresaId: string;
  hashEntrada: string;
  ambiente: "homologacao" | "producao";
  estado: "rascunho" | "enviando" | "processando" | "autorizada" | "rejeitada" | "incerta" | "cancelada";
  numero: string | null;
  verificacao: string | null;
  mensagem: string | null;
  historico: EventoDocumento[];
};
export interface ProvedorNfse {
  enviar(ref: string, documento: Nfse): Promise<RetornoNfse>;
  consultar(ref: string): Promise<RetornoNfse>;
  arquivos?(ref: string, cnpj?: string): Promise<AnexoFiscal[]>;
}
export type RetornoNfse = {
  estado: "processando" | "autorizada" | "rejeitada" | "incerta" | "cancelada";
  numero?: string;
  verificacao?: string;
  mensagem?: string;
};
export interface ConfigNfse {
  ambiente: "homologacao" | "producao";
  empresaId?: string;
  tenantId?: string;
  cnpj?: string;
  provedor?: ProvedorNfse;
  producaoLiberada: boolean;
  padraoMunicipalValidado: boolean;
}

export class ServicoNfse {
  readonly repo: RepositorioRegistros;
  readonly config: ConfigNfse;
  private agora: () => Date;
  constructor(repo: RepositorioRegistros, config: ConfigNfse, agora = () => new Date()) {
    this.repo = repo;
    this.config = config;
    this.agora = agora;
  }
  pendencias(tenant: string, empresa: string) {
    return [
      !this.config.provedor && "Configurar o provedor fiscal e o token no cofre.",
      (this.config.tenantId !== tenant || this.config.empresaId !== empresa) &&
        "Vincular a credencial ao tenant e à empresa emitente.",
      !this.config.cnpj && "Cadastrar CNPJ, inscrição municipal e certificado no provedor.",
      !this.config.padraoMunicipalValidado &&
        "Validar com o responsável fiscal o padrão da prefeitura e o cadastro do serviço.",
      this.repo.modo !== "postgres" && "Configurar banco persistente antes de transmitir documentos fiscais.",
      this.config.ambiente === "producao" &&
        !this.config.producaoLiberada &&
        "Homologar o fluxo antes de liberar produção.",
    ].filter((v): v is string => typeof v === "string");
  }
  async criar(tenant: string, empresa: string, autor: string, entrada: z.input<typeof nfseEntrada>) {
    const d = nfseEntrada.parse(entrada);
    if (Date.parse(d.dataEmissao) > this.agora().getTime() + 60_000) throw new Error("Data de emissão no futuro.");
    return this.repo.transacao(tenant, (tx) =>
      registrarIdempotente(
        tx,
        empresa,
        "nfse",
        d.chave,
        hash(d),
        () =>
          ({
            ...d,
            id: randomUUID(),
            empresaId: empresa,
            hashEntrada: hash(d),
            ambiente: this.config.ambiente,
            estado: "rascunho",
            numero: null,
            verificacao: null,
            mensagem: null,
            historico: [{ acao: "rascunho_criado", autor, em: this.agora().toISOString() }],
          }) satisfies Nfse,
      ),
    );
  }
  async enviar(tenant: string, empresa: string, autor: string, id: string) {
    const pendencias = this.pendencias(tenant, empresa);
    if (pendencias.length) throw new Error(pendencias.join(" "));
    const documento = await this.repo.transacao(tenant, async (tx) => {
      const d = await tx.obter<Nfse>("nfse", id);
      if (!d || d.empresaId !== empresa) throw new Error("NFS-e não encontrada.");
      if (d.estado !== "rascunho")
        throw new Error("Documento já enviado: consulte a referência antes de qualquer nova tentativa.");
      if (d.emitente.cnpj !== this.config.cnpj || d.ambiente !== this.config.ambiente)
        throw new Error("Emitente ou ambiente difere da credencial configurada.");
      d.estado = "enviando";
      d.historico.push({ acao: "envio_solicitado", autor, em: this.agora().toISOString() });
      await tx.salvar("nfse", id, empresa, d);
      return d;
    });
    let retorno: RetornoNfse;
    try {
      retorno = await this.config.provedor!.enviar(documento.id, documento);
    } catch {
      retorno = {
        estado: "incerta",
        mensagem: "Resultado de envio desconhecido. Consulte a mesma referência; não emita novamente.",
      };
    }
    return this.aplicarRetorno(tenant, empresa, id, retorno, autor);
  }
  async consultar(tenant: string, empresa: string, autor: string, id: string) {
    if (this.config.tenantId !== tenant || this.config.empresaId !== empresa || !this.config.provedor)
      throw new Error("Provedor não configurado para esta empresa.");
    const d = await this.repo.transacao(tenant, (tx) => tx.obter<Nfse>("nfse", id));
    if (!d || d.empresaId !== empresa) throw new Error("NFS-e não encontrada.");
    if (d.estado === "rascunho") throw new Error("Rascunho ainda não transmitido.");
    if (d.ambiente !== this.config.ambiente || d.emitente.cnpj !== this.config.cnpj)
      throw new Error("Ambiente ou emitente diferente do documento original.");
    const retorno = await this.config.provedor.consultar(id);
    return this.aplicarRetorno(tenant, empresa, id, retorno, autor);
  }
  private async aplicarRetorno(tenant: string, empresa: string, id: string, retorno: RetornoNfse, autor: string) {
    return this.repo.transacao(tenant, async (tx) => {
      const d = await tx.obter<Nfse>("nfse", id);
      if (!d || d.empresaId !== empresa) throw new Error("NFS-e não encontrada.");
      if (d.estado === "cancelada" || (d.estado === "autorizada" && retorno.estado !== "cancelada")) return d;
      if (retorno.estado === "autorizada" && !retorno.numero)
        retorno = { estado: "incerta", mensagem: "Resposta de autorização incompleta: falta o número da NFS-e." };
      d.estado = retorno.estado;
      d.numero = retorno.numero ?? d.numero;
      d.verificacao = retorno.verificacao ?? d.verificacao;
      d.mensagem = retorno.mensagem ?? null;
      d.historico.push({ acao: `provedor_${d.estado}`, autor, em: this.agora().toISOString() });
      await tx.salvar("nfse", id, empresa, d);
      if (d.estado === "autorizada")
        await enfileirarDocumento(
          tx,
          {
            empresaId: empresa,
            tipo: "nfse",
            documentoId: id,
            destinatario: d.destinatario ?? { nome: d.tomador.nome, email: d.tomador.email },
            autor,
          },
          this.agora(),
        );
      return d;
    });
  }
  listar(tenant: string, empresa: string) {
    return this.repo.transacao(tenant, (tx) => tx.listar<Nfse>("nfse", empresa));
  }
  obter(tenant: string, empresa: string, id: string) {
    return this.repo.transacao(tenant, async (tx) => {
      const d = await tx.obter<Nfse>("nfse", id);
      return d?.empresaId === empresa ? d : null;
    });
  }
  async arquivos(tenant: string, empresa: string, id: string) {
    const d = await this.obter(tenant, empresa, id);
    if (d?.estado !== "autorizada") throw new Error("Arquivos disponíveis somente para NFS-e autorizada.");
    if (
      this.config.tenantId !== tenant ||
      this.config.empresaId !== empresa ||
      d.ambiente !== this.config.ambiente ||
      d.emitente.cnpj !== this.config.cnpj
    )
      throw new Error("Credencial não corresponde ao documento.");
    if (!this.config.provedor?.arquivos) throw new Error("Provedor sem recuperação de arquivos oficiais.");
    return this.config.provedor.arquivos(id, d.emitente.cnpj);
  }
}
