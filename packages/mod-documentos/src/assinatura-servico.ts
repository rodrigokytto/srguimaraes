import { randomUUID } from "node:crypto";
import type { RepositorioRegistros, TransacaoRegistros } from "@plataforma/db";
import type { OrigemAssinaturaCaptacao } from "@plataforma/modulo-sdk";
import type { ArmazenamentoDocumentos } from "./adaptadores.ts";
import {
  type CanalCodigo,
  CODIGO_ENVIOS,
  CODIGO_TENTATIVAS,
  CODIGO_VALIDADE_MS,
  CONSENTIMENTO_LEGADO,
  codigoConfere,
  conferirAberto,
  ErroAssinatura,
  type EstadoEnvelope,
  type EstadoSignatario,
  type EventoAssinatura,
  emailValido,
  estadoDoEnvelope,
  formatarCodigo,
  gerarCodigoEnvelope,
  gerarCodigoUnico,
  gerarToken,
  hashCodigo,
  hashCpf,
  hashEvidencia,
  hashToken,
  MAX_SIGNATARIOS,
  mascararCpf,
  mascararEmail,
  mascararNome,
  normalizarCodigo,
  novoEvento,
  PRAZO_PADRAO_DIAS,
  podeAssinarAgora,
  sha256,
  TEXTO_CONSENTIMENTO,
  tokenValido,
  VERSAO_CONSENTIMENTO,
  verificarCadeia,
} from "./assinatura.ts";
import { contarPaginas, gerarPdfTexto, montarPdfFinal } from "./assinatura-pdf.ts";
import { logoCasaNovaPng } from "./marca-casanova.ts";
import type { CertificadoCarregado } from "./selo-icp.ts";
import { selarPdf } from "./selo-icp.ts";
import { aptoUsoDecisivo, type Documento, ErroDocumentos, type ServicoDocumentos } from "./servico.ts";
import { DEFINICAO_TIPO } from "./tipos.ts";
import { cpfValido } from "./validacao.ts";

export interface Signatario {
  id: string;
  nome: string;
  cpfHash: string;
  cpfMascarado: string;
  papel: string;
  canal: CanalCodigo;
  /** E-mail para o código (só quando o canal é e-mail). */
  email: string | null;
  telefoneWhatsapp?: string | null;
  ordem: number;
  estado: EstadoSignatario;
  tokenHash: string;
  codigo: { hash: string; expiraEm: string; tentativas: number } | null;
  enviosCodigo: number;
  codigoVerificadoEm: string | null;
  assinadoEm: string | null;
  ip: string | null;
  navegador: string | null;
  evidencia: string | null;
  motivoRecusa: string | null;
}
interface CarimboPdfFinal {
  hashSha256Documento: string;
  politicaCarimboOid: string;
  dataHoraUtc: string;
  tokenCarimboTempoDerBase64: string;
}

export interface Envelope {
  origemCaptacao?: OrigemAssinaturaCaptacao;
  origemCampo?: { empresaId: string; fichaId: string };
  sigilosoFinanceiro?: boolean;
  /** Ausente somente em envelopes anteriores à separação da chave. */
  chaveId?: string;
  consentimento?: { versao: string; texto: string };
  id: string;
  codigo: string;
  empresaId: string | null;
  titulo: string;
  dossieId: string | null;
  documentoId: string | null;
  estado: EstadoEnvelope;
  ordem: "paralela" | "sequencial";
  expiraEm: string;
  original: { chave: string; sha256: string; paginas: number; nomeArquivo: string; pdfBase64?: string };
  final: {
    chave: string;
    sha256: string;
    seloIcp: { titular: string; emissor: string; validoAte: string; icpBrasilValidada?: boolean } | null;
    pdfBase64?: string;
    carimboTempo?: CarimboPdfFinal;
  } | null;
  signatarios: Signatario[];
  eventos: EventoAssinatura[];
  criadoPor: string;
  motivoCancelamento: string | null;
  versaoRegistro: number;
  criadoEm: string;
  atualizadoEm: string;
}

export interface EntradaEnvelope {
  empresaNome?: string;
  origemCaptacao?: OrigemAssinaturaCaptacao;
  /** PDF oficial produzido por uma rota interna a partir da ficha confirmada. */
  fichaCampo?: { id: string; pdf: Uint8Array };
  /** Classificação interna da minuta; o navegador não escolhe esta permissão. */
  sigilosoFinanceiro?: boolean;
  titulo: string;
  dossieId?: string | null;
  /** Documento da central (PDF aprovado) ou texto da minuta gerada pelo dossiê. */
  documentoId?: string | null;
  texto?: string | null;
  ordem?: "paralela" | "sequencial";
  prazoDias?: number;
  signatarios: {
    nome: string;
    cpf: string;
    papel: string;
    canal: CanalCodigo;
    email?: string | null;
    telefoneWhatsapp?: string | null;
  }[];
}

export interface DependenciasAssinatura {
  repositorio: RepositorioRegistros;
  armazenamento: ArmazenamentoDocumentos;
  documentos: ServicoDocumentos;
  /** Pimenta dos hashes de CPF e código (segredo do serviço). */
  pimenta: string;
  chaveId?: string;
  pimentaLegada?: string;
  pimentasAnteriores?: Readonly<Record<string, string>>;
  permitirNovos?: boolean;
  /** Endereço público do site (para os links e o QR code). */
  urlPublica: (tenant: string) => Promise<string>;
  /** Certificado ICP-Brasil da empresa para o selo final; null quando não configurado. */
  certificado?: (tenant: string) => CertificadoCarregado | null | Promise<CertificadoCarregado | null>;
  /** Envio do código por e-mail (SMTP da empresa). Sem ele, só o canal presencial funciona. */
  enviarEmail?: (
    tenant: string,
    para: string,
    assunto: string,
    texto: string,
    empresa?: string | null,
  ) => Promise<void>;
  /** Se o envio de e-mail está configurado para a empresa (SMTP). Sem isto, vale a presença de enviarEmail. */
  emailDisponivel?: (tenant: string, empresa?: string | null) => Promise<boolean>;
  enviarWhatsapp?: (tenant: string, empresa: string | null, telefone: string, mensagem: string) => Promise<void>;
  whatsappDisponivel?: (tenant: string, empresa: string | null) => Promise<boolean>;
  carimbarPdfFinal?: (tenant: string, hash: string) => Promise<CarimboPdfFinal | null>;
  emissor?: (tenant: string) => Promise<string>;
  agora?: () => Date;
}

const contatoMascarado = (s: Signatario) =>
  s.telefoneWhatsapp ? `•••• ${s.telefoneWhatsapp.slice(-4)}` : s.email ? mascararEmail(s.email) : null;

const chaveFichaCampo = (empresa: string | null, id: string) => sha256(JSON.stringify([empresa, id]));

const publico = (s: Signatario) => ({
  id: s.id,
  nome: s.nome,
  cpfMascarado: s.cpfMascarado,
  papel: s.papel,
  canal: s.canal,
  emailMascarado: s.email ? mascararEmail(s.email) : null,
  contatoMascarado: contatoMascarado(s),
  ordem: s.ordem,
  estado: s.estado,
  assinadoEm: s.assinadoEm,
  motivoRecusa: s.motivoRecusa,
});
export function resumirEnvelope(e: Envelope) {
  return {
    id: e.id,
    origemCaptacao: e.origemCaptacao,
    origemCampo: e.origemCampo,
    codigo: formatarCodigo(e.codigo),
    titulo: e.titulo,
    dossieId: e.dossieId,
    documentoId: e.documentoId,
    sigilosoFinanceiro: e.sigilosoFinanceiro,
    estado: e.estado,
    ordem: e.ordem,
    expiraEm: e.expiraEm,
    paginas: e.original.paginas,
    sha256Original: e.original.sha256,
    sha256Final: e.final?.sha256 ?? null,
    pdfPronto: !!e.final,
    finalizacaoPendente: e.estado === "concluido" && !e.final,
    seloIcp: e.final?.seloIcp ?? null,
    carimboTempoEm: e.final?.carimboTempo?.dataHoraUtc ?? null,
    signatarios: e.signatarios.map(publico),
    eventos: e.eventos.map(({ hash, hashAnterior, ...ev }) => ({ ...ev, hash: hash.slice(0, 12) })),
    criadoPor: e.criadoPor,
    criadoEm: e.criadoEm,
    atualizadoEm: e.atualizadoEm,
  };
}

/**
 * Atalhos gravados automaticamente por uma versão antiga do /health público, que apontavam para o envelope
 * assinado mais recente do tenant. Não são códigos corporativos registrados por alguém: ficam revogados.
 */
const CODIGOS_REVOGADOS = new Set(["VHSWGPTW2Y2Z"]);

export class ServicoAssinaturas {
  private readonly d: DependenciasAssinatura;
  private readonly agora: () => Date;
  constructor(d: DependenciasAssinatura) {
    this.d = d;
    this.agora = d.agora ?? (() => new Date());
  }
  get novosEnvelopesHabilitados() {
    return this.d.permitirNovos !== false;
  }
  private pimentaDo(e: Envelope): string {
    if (!e.chaveId) return this.d.pimentaLegada ?? this.d.pimenta;
    if (e.chaveId === (this.d.chaveId ?? "principal")) return this.d.pimenta;
    const chave = this.d.pimentasAnteriores?.[e.chaveId];
    if (!chave)
      throw new ErroAssinatura(
        "chave",
        "Chave histórica de assinatura indisponível. A equipe precisa conferir a configuração.",
      );
    return chave;
  }
  private iso() {
    return this.agora().toISOString();
  }
  async certificadoInfo(tenant: string) {
    try {
      return (await this.d.certificado?.(tenant))?.info ?? null;
    } catch {
      return null;
    }
  }
  async envioPorEmail(tenant: string, empresa?: string | null) {
    if (!this.d.enviarEmail) return false;
    return this.d.emailDisponivel ? this.d.emailDisponivel(tenant, empresa).catch(() => false) : true;
  }

  async envioPorWhatsapp(tenant: string, empresa: string | null) {
    if (!this.d.enviarWhatsapp || !this.d.whatsappDisponivel) return false;
    return this.d.whatsappDisponivel(tenant, empresa).catch(() => false);
  }

  async porFichaCampo(tenant: string, empresa: string, id: string) {
    return this.d.repositorio.transacao(tenant, async (tx) => {
      const chave = chaveFichaCampo(empresa, id);
      const vinculo = await tx.obter<{ envelopeId: string }>("assinatura_campo_origem", chave);
      if (!vinculo) return null;
      const e = await this.obterTx(tx, vinculo.envelopeId);
      if (e.empresaId !== empresa) return null;
      return resumirEnvelope(
        e.estado === "enviado" && Date.parse(e.expiraEm) <= this.agora().getTime() ? { ...e, estado: "expirado" } : e,
      );
    });
  }

  private async obterTx(tx: TransacaoRegistros, id: string) {
    const e = await tx.obter<Envelope>("envelope", id);
    if (!e) throw new ErroDocumentos("Envelope de assinatura não encontrado.", "nao_encontrado");
    return e;
  }
  private async gravarTx(tx: TransacaoRegistros, e: Envelope) {
    e.atualizadoEm = this.iso();
    e.versaoRegistro += 1;
    await tx.salvar("envelope", e.id, e.empresaId, e);
  }
  private evento(
    e: Envelope,
    tipo: string,
    ator: string,
    signatarioId: string | null,
    detalhes: Record<string, unknown> | null = null,
  ) {
    e.eventos.push(novoEvento(e.eventos, { tipo, ator, signatarioId, em: this.iso(), detalhes }));
  }
  private async link(tenant: string, token: string) {
    return `${(await this.d.urlPublica(tenant)).replace(/\/$/, "")}/assinar/${token}`;
  }
  /** Endereço público de conferência do envelope (o mesmo impresso no PDF final). */
  async enderecoVerificacao(tenant: string, codigo: string) {
    // Aceita o código cru ou já formatado (XXXX-XXXX-XXXX), sem formatar duas vezes.
    return this.urlVerificacao(tenant, normalizarCodigo(codigo) ?? codigo);
  }
  private async urlVerificacao(tenant: string, codigo: string) {
    return `${(await this.d.urlPublica(tenant)).replace(/\/$/, "")}/verificar-assinatura/${formatarCodigo(codigo)}`;
  }

  async listar(tenant: string, filtro: { dossieId?: string } = {}) {
    const todos = await this.d.repositorio.transacao(tenant, (tx) => tx.listar<Envelope>("envelope"));
    const agora = this.agora().getTime();
    return todos
      .filter((e) => !filtro.dossieId || e.dossieId === filtro.dossieId)
      .map((e) =>
        e.estado === "enviado" && Date.parse(e.expiraEm) < agora ? { ...e, estado: "expirado" as const } : e,
      )
      .sort((a, b) => b.criadoEm.localeCompare(a.criadoEm))
      .map(resumirEnvelope);
  }
  async detalhar(tenant: string, id: string) {
    return resumirEnvelope(await this.d.repositorio.transacao(tenant, (tx) => this.obterTx(tx, id)));
  }

  /** Cria o envelope com o PDF (documento da central ou minuta) e devolve os links de assinatura uma única vez. */
  async criar(tenant: string, autor: string, entrada: EntradaEnvelope, empresaId: string | null = null) {
    if (!this.novosEnvelopesHabilitados)
      throw new ErroDocumentos("Configure uma chave dedicada de assinatura antes de criar novos envios.");
    const titulo = entrada.titulo.trim();
    if (titulo.length < 3) throw new ErroDocumentos("Dê um título ao documento.");
    if (!entrada.signatarios.length) throw new ErroDocumentos("Inclua ao menos um signatário.");
    if (entrada.signatarios.length > MAX_SIGNATARIOS)
      throw new ErroDocumentos(`No máximo ${MAX_SIGNATARIOS} signatários.`);
    const cpfs = new Set<string>();
    for (const s of entrada.signatarios) {
      const cpf = s.cpf.replace(/\D/g, "");
      if (!s.nome.trim()) throw new ErroDocumentos("Informe o nome de cada signatário.");
      if (!cpfValido(cpf)) throw new ErroDocumentos(`CPF inválido para ${s.nome}.`);
      if (cpfs.has(cpf)) throw new ErroDocumentos("O mesmo CPF aparece duas vezes.");
      cpfs.add(cpf);
      if (s.canal === "email" && !emailValido(s.email ?? ""))
        throw new ErroDocumentos(`Informe um e-mail válido para ${s.nome} (o código de assinatura vai para ele).`);
      if (s.canal === "email" && !(await this.envioPorEmail(tenant, empresaId)))
        throw new ErroDocumentos(
          "Envio de e-mail (SMTP) não configurado em Integrações: use o código entregue pelo corretor (presencial).",
        );
      if (s.canal === "whatsapp" && !/^55\d{10,11}$/.test(s.telefoneWhatsapp ?? ""))
        throw new ErroDocumentos("Informe o DDD e o número do WhatsApp do signatário.");
      if (s.canal === "whatsapp" && !(await this.envioPorWhatsapp(tenant, empresaId)))
        throw new ErroDocumentos("WhatsApp de assinatura indisponível para esta empresa.");
    }
    let pdf: Uint8Array;
    let nomeArquivo: string;
    let sigilosoFinanceiro = entrada.sigilosoFinanceiro ?? false;
    if (entrada.fichaCampo) {
      if (!empresaId || entrada.origemCaptacao || entrada.documentoId || entrada.fichaCampo.pdf.byteLength > 20_000_000)
        throw new ErroDocumentos("A ficha deve pertencer à empresa e ter até 20 MB.");
      pdf = entrada.fichaCampo.pdf;
      nomeArquivo = `ficha-campo-${entrada.fichaCampo.id.slice(0, 8)}.pdf`;
    } else if (entrada.documentoId) {
      const doc: Documento = await this.d.documentos.obter(tenant, entrada.documentoId);
      sigilosoFinanceiro ||= DEFINICAO_TIPO[doc.tipo].categoria === "financeiro";
      if (!aptoUsoDecisivo(doc))
        throw new ErroDocumentos(
          "O PDF precisa estar aprovado na revisão e com antivírus limpo antes de ir para assinatura.",
        );
      const v = doc.versoes[doc.versoes.length - 1];
      if (!v?.chave || v.mime !== "application/pdf")
        throw new ErroDocumentos("Só um documento PDF disponível pode ir para assinatura.");
      const bytes = await this.d.armazenamento.ler(v.chave);
      if (!bytes) throw new ErroDocumentos("Arquivo não encontrado no armazenamento.");
      if (sha256(bytes) !== v.sha256) throw new ErroDocumentos("O PDF não confere com a versão revisada.");
      pdf = bytes;
      nomeArquivo = v.nomeArquivo;
    } else if (entrada.texto?.trim()) {
      const emissor = (await this.d.emissor?.(tenant)) ?? "Plataforma do grupo";
      const nomeMarca = entrada.empresaNome;
      const logoPng =
        nomeMarca
          ?.normalize("NFD")
          .replace(/\p{Diacritic}/gu, "")
          .toLowerCase() === "casa nova imoveis"
          ? logoCasaNovaPng
          : undefined;
      pdf = await gerarPdfTexto(
        titulo,
        entrada.texto,
        `${emissor} · documento para assinatura eletrônica`,
        nomeMarca ? { nome: nomeMarca, logoPng } : undefined,
      );
      nomeArquivo = `${titulo
        .replace(/[^\p{L}\d]+/gu, "-")
        .toLowerCase()
        .slice(0, 80)}.pdf`;
    } else throw new ErroDocumentos("Escolha o documento ou a minuta que será assinada.");
    const paginas = await contarPaginas(pdf).catch(() => {
      throw new ErroDocumentos("O PDF não pôde ser aberto.");
    });
    const id = randomUUID();
    const chave = `${tenant}/assinaturas/${id}/original.pdf`;
    await this.d.armazenamento.gravar(chave, pdf, "application/pdf");
    const agora = this.iso();
    const prazo = Math.min(90, Math.max(1, Math.round(entrada.prazoDias ?? PRAZO_PADRAO_DIAS)));
    const tokens: { signatarioId: string; nome: string; token: string }[] = [];
    const signatarios: Signatario[] = entrada.signatarios.map((s, i) => {
      const token = gerarToken();
      const sid = randomUUID();
      tokens.push({ signatarioId: sid, nome: s.nome.trim(), token });
      return {
        id: sid,
        nome: s.nome.trim(),
        cpfHash: hashCpf(this.d.pimenta, s.cpf),
        cpfMascarado: mascararCpf(s.cpf),
        papel: s.papel.trim() || "Signatário",
        canal: s.canal,
        email: s.canal === "email" ? (s.email ?? "").trim().toLowerCase() : null,
        telefoneWhatsapp: s.canal === "whatsapp" ? s.telefoneWhatsapp : undefined,
        ordem: i + 1,
        estado: "pendente",
        tokenHash: hashToken(token),
        codigo: null,
        enviosCodigo: 0,
        codigoVerificadoEm: null,
        assinadoEm: null,
        ip: null,
        navegador: null,
        evidencia: null,
        motivoRecusa: null,
      };
    });
    let codigo = gerarCodigoEnvelope();
    const env: Envelope = {
      origemCaptacao: entrada.origemCaptacao,
      origemCampo: entrada.fichaCampo && empresaId ? { empresaId, fichaId: entrada.fichaCampo.id } : undefined,
      sigilosoFinanceiro,
      chaveId: this.d.chaveId ?? "principal",
      consentimento: { versao: VERSAO_CONSENTIMENTO, texto: TEXTO_CONSENTIMENTO },
      id,
      codigo,
      empresaId,
      titulo,
      dossieId: entrada.dossieId ?? null,
      documentoId: entrada.documentoId ?? null,
      estado: "enviado",
      ordem: entrada.ordem ?? "paralela",
      expiraEm: new Date(this.agora().getTime() + prazo * 86_400_000).toISOString(),
      original: {
        chave,
        sha256: sha256(pdf),
        paginas,
        nomeArquivo,
        pdfBase64: pdf.byteLength <= 2_000_000 ? Buffer.from(pdf).toString("base64") : undefined,
      },
      final: null,
      signatarios,
      eventos: [],
      criadoPor: autor,
      motivoCancelamento: null,
      versaoRegistro: 0,
      criadoEm: agora,
      atualizadoEm: agora,
    };
    this.evento(env, "criado", autor, null, { sha256Original: env.original.sha256, signatarios: signatarios.length });
    const origem = entrada.origemCaptacao;
    const tipoOrigem = entrada.fichaCampo ? "assinatura_campo_origem" : "assinatura_captacao_origem";
    const chaveOrigem = entrada.fichaCampo
      ? chaveFichaCampo(empresaId, entrada.fichaCampo.id)
      : origem
        ? sha256(JSON.stringify([origem.empresaId, origem.fichaId, origem.versao]))
        : null;
    let duplicado = false;
    try {
      await this.d.repositorio.transacao(tenant, async (tx) => {
        if (chaveOrigem) {
          const vinculo = await tx.obter<{ envelopeId: string }>(tipoOrigem, chaveOrigem);
          const anterior = vinculo ? await tx.obter<Envelope>("envelope", vinculo.envelopeId) : null;
          if (
            anterior &&
            (anterior.estado === "concluido" ||
              (anterior.estado === "enviado" && !(Date.parse(anterior.expiraEm) <= this.agora().getTime())))
          ) {
            duplicado = true;
            throw new ErroAssinatura(
              "duplicado",
              "Já existe um pedido de assinatura para esta ficha e versão. Consulte o histórico; cancele o pedido aberto ou revise a ficha antes de preparar outro.",
            );
          }
        }
        while (await tx.obter("assinatura_codigo", codigo)) codigo = gerarCodigoEnvelope();
        env.codigo = codigo;
        await this.gravarTx(tx, env);
        await tx.salvar("assinatura_codigo", codigo, null, { envelopeId: id });
        for (const s of signatarios)
          await tx.salvar("assinatura_token", s.tokenHash, null, { envelopeId: id, signatarioId: s.id });
        if (chaveOrigem) await tx.salvar(tipoOrigem, chaveOrigem, empresaId, { envelopeId: id });
      });
    } catch (erro) {
      // Só apagar quando a transação comprovou a duplicidade antes de qualquer gravação.
      // Uma falha de conexão no commit pode ter persistido o envelope e não autoriza apagar seu PDF.
      if (duplicado) {
        try {
          await this.d.armazenamento.remover(chave);
        } catch {
          console.warn(JSON.stringify({ evento: "limpeza_pdf_duplicado_pendente", envelopeId: id }));
        }
      }
      throw erro;
    }
    return {
      envelope: resumirEnvelope(env),
      links: await Promise.all(
        tokens.map(async (t) => ({
          signatarioId: t.signatarioId,
          nome: t.nome,
          link: await this.link(tenant, t.token),
        })),
      ),
    };
  }

  /** Gera link novo para um signatário (o anterior deixa de valer). */
  async novoLink(tenant: string, autor: string, id: string, signatarioId: string) {
    const token = gerarToken();
    await this.d.repositorio.transacao(tenant, async (tx) => {
      const e = await this.obterTx(tx, id);
      conferirAberto(e, this.agora());
      const s = e.signatarios.find((x) => x.id === signatarioId);
      if (!s) throw new ErroDocumentos("Signatário não encontrado.", "nao_encontrado");
      if (s.estado === "assinado") throw new ErroDocumentos("Este signatário já assinou.");
      await tx.salvar("assinatura_token", s.tokenHash, null, { revogado: true });
      s.tokenHash = hashToken(token);
      s.codigo = null;
      await tx.salvar("assinatura_token", s.tokenHash, null, { envelopeId: id, signatarioId: s.id });
      this.evento(e, "link_renovado", autor, s.id);
      await this.gravarTx(tx, e);
    });
    return { link: await this.link(tenant, token) };
  }

  /** Canal presencial: o corretor confere o documento com foto e entrega o código à pessoa. */
  async codigoPresencial(tenant: string, autor: string, id: string, signatarioId: string) {
    const codigo = gerarCodigoUnico();
    await this.d.repositorio.transacao(tenant, async (tx) => {
      const e = await this.obterTx(tx, id);
      conferirAberto(e, this.agora());
      const s = e.signatarios.find((x) => x.id === signatarioId);
      if (!s) throw new ErroDocumentos("Signatário não encontrado.", "nao_encontrado");
      if (s.canal !== "presencial") throw new ErroDocumentos("Este signatário recebe o código pelo canal cadastrado.");
      s.codigo = {
        hash: hashCodigo(this.pimentaDo(e), s.id, codigo),
        expiraEm: new Date(this.agora().getTime() + CODIGO_VALIDADE_MS).toISOString(),
        tentativas: 0,
      };
      this.evento(e, "codigo_presencial_gerado", autor, s.id);
      await this.gravarTx(tx, e);
    });
    return { codigo, validoPorMinutos: CODIGO_VALIDADE_MS / 60_000 };
  }

  async cancelar(tenant: string, autor: string, id: string, motivo: string) {
    if (motivo.trim().length < 5) throw new ErroDocumentos("Informe o motivo do cancelamento.");
    return this.d.repositorio.transacao(tenant, async (tx) => {
      const e = await this.obterTx(tx, id);
      if (e.estado !== "enviado") throw new ErroDocumentos("Só envelope em andamento pode ser cancelado.");
      e.estado = "cancelado";
      e.motivoCancelamento = motivo.trim();
      this.evento(e, "cancelado", autor, null, { motivo: motivo.trim() });
      await this.gravarTx(tx, e);
      return resumirEnvelope(e);
    });
  }

  async arquivoInterno(tenant: string, id: string, qual: "original" | "final") {
    const e = await this.d.repositorio.transacao(tenant, (tx) => this.obterTx(tx, id));
    const ref = qual === "final" ? e.final : e.original;
    if (!ref) throw new ErroDocumentos("O documento final ainda não existe (faltam assinaturas).");
    const bytes =
      (await this.d.armazenamento.ler(ref.chave)) ??
      (ref.pdfBase64 ? new Uint8Array(Buffer.from(ref.pdfBase64, "base64")) : null);
    if (!bytes) throw new ErroDocumentos("Arquivo não encontrado no armazenamento.");
    return {
      bytes,
      nomeArquivo:
        qual === "final" ? e.original.nomeArquivo.replace(/\.pdf$/i, "-assinado.pdf") : e.original.nomeArquivo,
    };
  }

  // ---------- Acesso público pelo link ----------

  private async porToken(tx: TransacaoRegistros, token: string) {
    if (!tokenValido(token)) throw new ErroAssinatura("link", "Link de assinatura inválido.");
    const ref = await tx.obter<{ envelopeId?: string; signatarioId?: string }>("assinatura_token", hashToken(token));
    if (!ref?.envelopeId) throw new ErroAssinatura("link", "Link de assinatura inválido ou substituído por um novo.");
    const e = await this.obterTx(tx, ref.envelopeId);
    const s = e.signatarios.find((x) => x.id === ref.signatarioId);
    if (!s) throw new ErroAssinatura("link", "Link de assinatura inválido.");
    return { e, s };
  }

  async abrir(tenant: string, token: string, rede: { ip: string | null; navegador: string | null }) {
    return this.d.repositorio.transacao(tenant, async (tx) => {
      const { e, s } = await this.porToken(tx, token);
      if (s.estado === "pendente" && e.estado === "enviado") {
        s.estado = "visualizado";
        this.evento(e, "visualizado", "signatario", s.id, { ip: rede.ip });
        await this.gravarTx(tx, e);
      }
      const expirado = e.estado === "enviado" && Date.parse(e.expiraEm) < this.agora().getTime();
      return {
        titulo: e.titulo,
        codigo: formatarCodigo(e.codigo),
        estado: expirado ? ("expirado" as const) : e.estado,
        paginas: e.original.paginas,
        sha256Original: e.original.sha256,
        voce: {
          nome: s.nome,
          papel: s.papel,
          canal: s.canal,
          emailMascarado: s.email ? mascararEmail(s.email) : null,
          contatoMascarado: contatoMascarado(s),
          estado: s.estado,
        },
        podeAssinar: !expirado && e.estado === "enviado" && podeAssinarAgora(e.ordem, s, e.signatarios),
        aguardando: e.signatarios.filter((x) => x.estado !== "assinado").map((x) => mascararNome(x.nome)),
        signatarios: e.signatarios.map((x) => ({ nome: mascararNome(x.nome), papel: x.papel, estado: x.estado })),
        consentimento: e.consentimento ?? CONSENTIMENTO_LEGADO,
        concluido: e.estado === "concluido",
        pdfPronto: !!e.final,
        finalizacaoPendente: e.estado === "concluido" && !e.final,
      };
    });
  }

  async pdfPublico(tenant: string, token: string) {
    const { e } = await this.d.repositorio.transacao(tenant, (tx) => this.porToken(tx, token));
    if (["cancelado", "recusado"].includes(e.estado))
      throw new ErroAssinatura("acesso", "Acesso ao arquivo encerrado: documento cancelado ou recusado.");
    if (e.estado === "enviado") conferirAberto(e, this.agora());
    if (e.estado === "concluido" && !e.final)
      throw new ErroAssinatura(
        "finalizacao",
        "O PDF assinado está em preparação. A equipe precisa concluir a finalização.",
      );
    const ref = e.final ?? e.original;
    const bytes =
      (await this.d.armazenamento.ler(ref.chave)) ??
      (ref.pdfBase64 ? new Uint8Array(Buffer.from(ref.pdfBase64, "base64")) : null);
    if (!bytes) throw new ErroAssinatura("arquivo", "Arquivo indisponível.");
    return {
      bytes,
      nomeArquivo: e.final ? e.original.nomeArquivo.replace(/\.pdf$/i, "-assinado.pdf") : e.original.nomeArquivo,
    };
  }

  async enviarCodigo(tenant: string, token: string) {
    const codigo = gerarCodigoUnico();
    const envio = await this.d.repositorio.transacao(tenant, async (tx) => {
      const { e, s } = await this.porToken(tx, token);
      conferirAberto(e, this.agora());
      const destino = s.canal === "email" ? s.email : s.telefoneWhatsapp;
      if (s.canal === "presencial" || !destino)
        throw new ErroAssinatura("canal", "Peça o código de assinatura ao corretor que acompanha o atendimento.");
      const disponivel =
        s.canal === "email"
          ? await this.envioPorEmail(tenant, e.empresaId)
          : await this.envioPorWhatsapp(tenant, e.empresaId);
      if (!disponivel)
        throw new ErroAssinatura("canal", "Envio de código indisponível. A equipe precisa conferir o canal.");
      if (s.enviosCodigo >= CODIGO_ENVIOS)
        throw new ErroAssinatura("limite", "Limite de envios do código atingido. Fale com o corretor.");
      s.codigo = {
        hash: hashCodigo(this.pimentaDo(e), s.id, codigo),
        expiraEm: new Date(this.agora().getTime() + CODIGO_VALIDADE_MS).toISOString(),
        tentativas: 0,
      };
      s.enviosCodigo += 1;
      this.evento(e, "codigo_preparado", "sistema", s.id, { canal: s.canal });
      await this.gravarTx(tx, e);
      return {
        empresa: e.empresaId,
        canal: s.canal,
        destino,
        id: e.id,
        signatarioId: s.id,
        hash: s.codigo.hash,
        contato: contatoMascarado(s),
      };
    });
    let enviado = false;
    try {
      const mensagem = `Seu código para assinar o documento é ${codigo}. Ele vale por ${CODIGO_VALIDADE_MS / 60_000} minutos. Se você não pediu, ignore esta mensagem.`;
      if (envio.canal === "email" && this.d.enviarEmail)
        await this.d.enviarEmail(tenant, envio.destino, "Código para assinar o documento", mensagem, envio.empresa);
      else if (envio.canal === "whatsapp" && this.d.enviarWhatsapp)
        await this.d.enviarWhatsapp(tenant, envio.empresa, envio.destino, mensagem);
      else throw new Error("canal desconectado");
      enviado = true;
    } catch {
      throw new ErroAssinatura("canal", "Não foi possível enviar o código. A equipe precisa conferir o canal.");
    } finally {
      await this.d.repositorio.transacao(tenant, async (tx) => {
        const e = await this.obterTx(tx, envio.id);
        const s = e.signatarios.find((x) => x.id === envio.signatarioId);
        if (!s || s.codigo?.hash !== envio.hash) return;
        if (!enviado) s.codigo = null;
        this.evento(e, enviado ? "codigo_enviado" : "codigo_falha_envio", "sistema", s.id, { canal: envio.canal });
        await this.gravarTx(tx, e);
      });
    }
    return { emailMascarado: envio.canal === "email" ? envio.contato : null, contatoMascarado: envio.contato };
  }

  async assinar(
    tenant: string,
    token: string,
    a: {
      cpf: string;
      codigo: string;
      aceite: boolean;
      posicao?: { latitude: number; longitude: number; precisaoMetros: number };
    },
    rede: { ip: string | null; navegador: string | null },
  ) {
    if (!a.aceite) throw new ErroAssinatura("aceite", "É preciso aceitar o termo para assinar.");
    const resultado = await this.d.repositorio.transacao(tenant, async (tx) => {
      const { e, s } = await this.porToken(tx, token);
      conferirAberto(e, this.agora());
      if (!podeAssinarAgora(e.ordem, s, e.signatarios))
        throw new ErroAssinatura(
          "ordem",
          s.estado === "assinado" ? "Você já assinou este documento." : "Ainda não é a sua vez de assinar.",
        );
      if (s.codigo && s.codigo.tentativas >= CODIGO_TENTATIVAS)
        return { erro: "Tentativas esgotadas. Peça um novo código." };
      if (hashCpf(this.pimentaDo(e), a.cpf) !== s.cpfHash) {
        if (s.codigo) s.codigo.tentativas += 1;
        this.evento(e, "cpf_nao_confere", "signatario", s.id, { ip: rede.ip });
        await this.gravarTx(tx, e);
        return { erro: "O CPF informado não é o do signatário deste link." };
      }
      if (!s.codigo || Date.parse(s.codigo.expiraEm) < this.agora().getTime())
        return { erro: "Código expirado ou não solicitado. Peça um novo código." };
      if (s.codigo.tentativas >= CODIGO_TENTATIVAS) return { erro: "Tentativas esgotadas. Peça um novo código." };
      if (!codigoConfere(this.pimentaDo(e), s.codigo.hash, s.id, a.codigo.trim())) {
        s.codigo.tentativas += 1;
        this.evento(e, "codigo_incorreto", "signatario", s.id, { tentativas: s.codigo.tentativas });
        await this.gravarTx(tx, e);
        return { erro: "Código incorreto." };
      }
      const agora = this.iso();
      s.codigo = null;
      s.codigoVerificadoEm = agora;
      s.estado = "assinado";
      s.assinadoEm = agora;
      s.ip = rede.ip;
      s.navegador = rede.navegador?.slice(0, 300) ?? null;
      s.evidencia = hashEvidencia({
        codigoEnvelope: e.codigo,
        sha256Original: e.original.sha256,
        signatarioId: s.id,
        cpfHash: s.cpfHash,
        assinadoEm: agora,
        ip: s.ip,
        navegador: s.navegador,
        codigoVerificadoEm: agora,
        canal: s.canal,
        ...(a.posicao ? { posicao: a.posicao } : {}),
      });
      this.evento(e, "assinado", "signatario", s.id, {
        evidencia: s.evidencia,
        ip: s.ip,
        consentimento: (e.consentimento ?? CONSENTIMENTO_LEGADO).versao,
        ...(a.posicao ? { posicao: a.posicao } : {}),
      });
      e.estado = estadoDoEnvelope(e.estado, e.signatarios);
      await this.gravarTx(tx, e);
      return { erro: null, concluido: e.estado === "concluido", id: e.id };
    });
    if (resultado.erro) throw new ErroAssinatura("validacao", resultado.erro);
    let pdfPronto = false;
    if (resultado.concluido) {
      try {
        pdfPronto = !!(await this.finalizar(tenant, resultado.id ?? "")).sha256Final;
      } catch {
        /* Consentimento permanece gravado; a equipe pode retomar somente a finalização. */
      }
    }
    return {
      assinado: true,
      concluido: !!resultado.concluido,
      pdfPronto,
      finalizacaoPendente: !!resultado.concluido && !pdfPronto,
    };
  }

  async recusar(tenant: string, token: string, motivo: string, rede: { ip: string | null }) {
    if (motivo.trim().length < 5)
      throw new ErroAssinatura("motivo", "Conte em poucas palavras por que está recusando.");
    return this.d.repositorio.transacao(tenant, async (tx) => {
      const { e, s } = await this.porToken(tx, token);
      conferirAberto(e, this.agora());
      if (s.estado === "assinado") throw new ErroAssinatura("assinado", "Você já assinou este documento.");
      s.estado = "recusado";
      s.motivoRecusa = motivo.trim().slice(0, 500);
      this.evento(e, "recusado", "signatario", s.id, { ip: rede.ip });
      e.estado = estadoDoEnvelope(e.estado, e.signatarios);
      await this.gravarTx(tx, e);
      return { recusado: true };
    });
  }

  /** Assina diretamente pela plataforma autenticada (um signatário ou todos os pendentes) e finaliza o PDF quando concluído. */
  async assinarDiretoInterno(
    tenant: string,
    autor: string,
    id: string,
    signatarioId?: string,
    rede: { ip: string | null; navegador: string | null } = { ip: "127.0.0.1", navegador: "Plataforma Interna" },
  ) {
    if (this.d.repositorio.modo === "postgres" || process.env.NODE_ENV === "production") {
      throw new ErroDocumentos("Cada signatário deve assinar pelo seu link individual e confirmar o código.");
    }
    const resultado = await this.d.repositorio.transacao(tenant, async (tx) => {
      const e = await this.obterTx(tx, id);
      if (e.estado === "concluido") {
        return { concluido: true, id: e.id };
      }
      conferirAberto(e, this.agora());
      const alvos = signatarioId
        ? e.signatarios.filter((x) => x.id === signatarioId && x.estado !== "assinado")
        : e.signatarios.filter((x) => x.estado !== "assinado");
      if (!alvos.length) throw new ErroDocumentos("Signatário não encontrado ou já assinou.");

      for (const s of alvos) {
        const agora = this.iso();
        s.codigo = null;
        s.codigoVerificadoEm = agora;
        s.estado = "assinado";
        s.assinadoEm = agora;
        s.ip = rede.ip;
        s.navegador = rede.navegador?.slice(0, 300) ?? "Plataforma Interna";
        s.evidencia = hashEvidencia({
          codigoEnvelope: e.codigo,
          sha256Original: e.original.sha256,
          signatarioId: s.id,
          cpfHash: s.cpfHash,
          assinadoEm: agora,
          ip: s.ip,
          navegador: s.navegador,
          codigoVerificadoEm: agora,
          canal: s.canal,
        });
        this.evento(e, "codigo_preparado", autor, s.id, { canal: "presencial" });
        this.evento(e, "assinado", "signatario", s.id, {
          evidencia: s.evidencia,
          ip: s.ip,
          consentimento: (e.consentimento ?? CONSENTIMENTO_LEGADO).versao,
          autorPlataforma: autor,
        });
      }
      e.estado = estadoDoEnvelope(e.estado, e.signatarios);
      await this.gravarTx(tx, e);
      return { concluido: e.estado === "concluido", id: e.id };
    });

    if (resultado.concluido) {
      await this.finalizar(tenant, resultado.id);
    }
    return this.detalhar(tenant, id);
  }

  /** Cria um envelope de assinatura eletrônica (PDF com manifesto) e assina diretamente todos os signatários na sessão autenticada. */
  async criarEAssinarDireto(
    tenant: string,
    autor: string,
    entrada: EntradaEnvelope,
    rede: { ip: string | null; navegador: string | null } = { ip: "127.0.0.1", navegador: "Plataforma Interna" },
    empresaId: string | null = null,
  ) {
    if (this.d.repositorio.modo === "postgres" || process.env.NODE_ENV === "production") {
      throw new ErroDocumentos("Cada signatário deve assinar pelo seu link individual e confirmar o código.");
    }
    const criado = await this.criar(tenant, autor, entrada, empresaId);
    const envelope = await this.assinarDiretoInterno(tenant, autor, criado.envelope.id, undefined, rede);
    const base = (await this.d.urlPublica(tenant)).replace(/\/$/, "");
    const urlVerificacao = `${base}/verificar-assinatura/${envelope.codigo}`;
    return {
      envelope,
      links: criado.links,
      urlVerificacao,
    };
  }

  async finalizar(tenant: string, id: string) {
    const e = await this.d.repositorio.transacao(tenant, (tx) => this.obterTx(tx, id));
    if (e.estado !== "concluido" || e.final) return resumirEnvelope(e);
    const original =
      (await this.d.armazenamento.ler(e.original.chave)) ??
      (e.original.pdfBase64 ? new Uint8Array(Buffer.from(e.original.pdfBase64, "base64")) : null);
    if (!original) throw new ErroDocumentos("Original não encontrado no armazenamento.");
    let cert: CertificadoCarregado | null = null;
    try {
      cert = (await this.d.certificado?.(tenant)) ?? null;
    } catch {
      cert = null;
    }
    const seloIcp = cert
      ? {
          titular: cert.info.titular,
          emissor: cert.info.emissor,
          validoAte: cert.info.validoAte,
          icpBrasilValidada: false,
        }
      : null;
    const concluidoEm = this.iso();
    let pdf = await montarPdfFinal(original, {
      codigo: e.codigo,
      titulo: e.titulo,
      urlVerificacao: await this.urlVerificacao(tenant, e.codigo),
      sha256Original: e.original.sha256,
      emitidoPor: (await this.d.emissor?.(tenant)) ?? "Plataforma do grupo",
      concluidoEm,
      signatarios: e.signatarios.map((s) => ({
        nome: s.nome,
        cpfMascarado: s.cpfMascarado,
        papel: s.papel,
        assinadoEm: s.assinadoEm ?? concluidoEm,
        canal: s.canal,
        contatoMascarado: contatoMascarado(s) ?? "presencial",
        ip: s.ip,
        evidencia: s.evidencia ?? "",
      })),
      seloIcp,
    });
    if (cert)
      pdf = await selarPdf(pdf, cert, {
        motivo: `Selo das assinaturas eletrônicas do documento ${formatarCodigo(e.codigo)}`,
        local: "Brasil",
        contato: await this.urlVerificacao(tenant, e.codigo),
      });
    const chave = `${tenant}/assinaturas/${id}/final-${randomUUID()}.pdf`;
    await this.d.armazenamento.gravar(chave, pdf, "application/pdf");
    let usado = false;
    try {
      return await this.d.repositorio.transacao(tenant, async (tx) => {
        const atual = await this.obterTx(tx, id);
        if (atual.final) return resumirEnvelope(atual);
        if (atual.estado !== "concluido") throw new ErroDocumentos("O envio mudou durante a finalização.");
        atual.final = {
          chave,
          sha256: sha256(pdf),
          seloIcp,
          pdfBase64: pdf.byteLength <= 2_000_000 ? Buffer.from(pdf).toString("base64") : undefined,
        };
        this.evento(atual, "finalizado", "sistema", null, { sha256Final: atual.final.sha256, seloIcp: !!seloIcp });
        await this.gravarTx(tx, atual);
        usado = true;
        return resumirEnvelope(atual);
      });
    } finally {
      if (!usado) await this.d.armazenamento.remover(chave).catch(() => undefined);
    }
  }

  get carimboTempoConfigurado() {
    return !!this.d.carimbarPdfFinal;
  }

  async carimbarPdfFinal(tenant: string, ator: string, id: string) {
    return this.d.repositorio.transacao(tenant, async (tx) => {
      const e = await this.obterTx(tx, id);
      if (e.estado !== "concluido" || !e.final)
        throw new ErroDocumentos("Gere o PDF final antes de solicitar o carimbo.");
      if (e.final.carimboTempo) return resumirEnvelope(e);
      let carimbo: CarimboPdfFinal | null;
      try {
        carimbo = (await this.d.carimbarPdfFinal?.(tenant, e.final.sha256)) ?? null;
      } catch {
        throw new ErroDocumentos("A autoridade de carimbo não retornou evidência verificável. Tente novamente.");
      }
      if (!carimbo) throw new ErroDocumentos("Autoridade de carimbo indisponível para este documento.");
      if (carimbo.hashSha256Documento !== e.final.sha256)
        throw new ErroDocumentos("O carimbo não corresponde ao PDF final.");
      e.final.carimboTempo = carimbo;
      this.evento(e, "carimbo_tempo_emitido", ator, null, {
        sha256Final: e.final.sha256,
        politicaOid: carimbo.politicaCarimboOid,
        dataHoraUtc: carimbo.dataHoraUtc,
        sha256Token: sha256(Buffer.from(carimbo.tokenCarimboTempoDerBase64, "base64")),
      });
      await this.gravarTx(tx, e);
      return resumirEnvelope(e);
    });
  }

  /** Verificação pública pelo código impresso no documento (sem login). */
  async verificar(tenant: string, codigoTexto: string, arquivo?: Uint8Array) {
    const codigo = normalizarCodigo(codigoTexto);
    if (!codigo) throw new ErroAssinatura("codigo", "Código inválido.");
    const e = await this.d.repositorio.transacao(tenant, async (tx) => {
      const ref = await tx.obter<{ envelopeId: string }>("assinatura_codigo", codigo);
      return ref ? tx.obter<Envelope>("envelope", ref.envelopeId) : null;
    });
    if (!e || CODIGOS_REVOGADOS.has(codigo)) throw new ErroAssinatura("codigo", "Nenhum documento com este código.");
    const cadeia = verificarCadeia(e.eventos);
    const porTerceiro = new Set(
      e.eventos
        .filter((evento) => evento.tipo === "assinado" && "autorPlataforma" in (evento.detalhes ?? {}))
        .map((evento) => evento.signatarioId),
    );
    const hashArquivo = arquivo ? sha256(arquivo) : null;
    return {
      codigo: formatarCodigo(e.codigo),
      titulo: e.titulo,
      estado: e.estado,
      criadoEm: e.criadoEm,
      sha256Original: e.original.sha256,
      sha256Final: e.final?.sha256 ?? null,
      pdfPronto: !!e.final,
      finalizacaoPendente: e.estado === "concluido" && !e.final,
      seloIcp: e.final?.seloIcp ?? null,
      carimboTempo: e.final?.carimboTempo ?? null,
      cadeiaIntegra: cadeia.valida,
      assinaturasRegistradasPorTerceiro: porTerceiro.size,
      alerta: porTerceiro.size
        ? "Há assinaturas registradas por um usuário da plataforma em nome dos signatários, sem confirmação deles. Elas não comprovam que essas pessoas assinaram."
        : null,
      signatarios: e.signatarios.map((s) => ({
        nome: mascararNome(s.nome),
        cpf: s.cpfMascarado,
        papel: s.papel,
        estado: porTerceiro.has(s.id) ? ("registrado_por_terceiro" as const) : s.estado,
        assinadoEm: porTerceiro.has(s.id) ? null : s.assinadoEm,
      })),
      arquivo: hashArquivo
        ? {
            sha256: hashArquivo,
            confere:
              hashArquivo === e.final?.sha256
                ? "final"
                : hashArquivo === e.original.sha256
                  ? "original"
                  : "nao_confere",
          }
        : null,
    };
  }
}
