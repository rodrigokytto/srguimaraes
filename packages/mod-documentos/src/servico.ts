import { createHash, randomUUID } from "node:crypto";
import type { RepositorioRegistros, TransacaoRegistros } from "@plataforma/db";
import { type ColetaDocumento, validarColetaDocumento } from "@plataforma/modulo-sdk";
import type { Antivirus, ArmazenamentoDocumentos, CampoBruto, ExtratorDocumentos } from "./adaptadores.ts";
import { validarArquivoColetado } from "./qualidade-arquivo.ts";
import {
  DEFINICAO_TIPO,
  LIMITE_BYTES,
  MENSAGEM_SAUDE,
  type Mime,
  mimePeloConteudo,
  TERMOS_SAUDE,
  type TipoDocumento,
  type TipoProcesso,
} from "./tipos.ts";
import { CONFIANCA_MINIMA, problemaCampo } from "./validacao.ts";

/** Erro de regra: a mensagem é segura para a tela (sem dado pessoal). */
export class ErroDocumentos extends Error {
  readonly codigo: "regra" | "negado" | "conflito" | "nao_encontrado";
  constructor(mensagem: string, codigo: "regra" | "negado" | "conflito" | "nao_encontrado" = "regra") {
    super(mensagem);
    this.codigo = codigo;
    this.name = "ErroDocumentos";
  }
}

export const ESTADOS_DOCUMENTO = ["recebido", "verificado", "extraido", "aprovado", "rejeitado", "descartado"] as const;
export type EstadoDocumento = (typeof ESTADOS_DOCUMENTO)[number];
const EM_REVISAO: EstadoDocumento[] = ["recebido", "verificado", "extraido"];

export interface SituacaoAntivirus {
  situacao: "nao_verificado" | "limpo" | "infectado" | "erro";
  motor: string | null;
  em: string | null;
  assinatura?: string;
}
export interface VersaoArquivo {
  coleta?: ColetaDocumento;
  verificacaoTecnica?: Awaited<ReturnType<typeof validarArquivoColetado>>;
  numero: number;
  sha256: string;
  tamanhoBytes: number;
  mime: Mime;
  nomeArquivo: string;
  /** Chave no armazenamento privado; null depois do descarte ou quando o arquivo foi recusado. */
  chave: string | null;
  /** Objeto retido após detecção, inacessível pelos caminhos de abertura. */
  chaveQuarentena?: string;
  recebidoEm: string;
  enviadoPor: string;
  antivirus: SituacaoAntivirus;
}
export interface CampoExtraido extends CampoBruto {
  origem: "extracao" | "manual";
  baixaConfianca: boolean;
  problema: string | null;
}
export interface CampoRevisado {
  nome: string;
  valor: string;
  valorExtraido: string | null;
  alterado: boolean;
}
export interface Revisao {
  decisao: "aprovado" | "rejeitado";
  motivo: string | null;
  por: string;
  em: string;
  versaoArquivo: number;
  campos: CampoRevisado[];
}
export interface PedidoAssinatura {
  id: string;
  modalidade: "avancada" | "qualificada_icp";
  signatarios: { papel: string; pessoaId: string }[];
  /** Sem provedor ligado nesta versão: o pedido fica aguardando (ver docs/DOCUMENTOS.md). */
  estado: "aguardando_provedor" | "cancelado";
  solicitadoPor: string;
  em: string;
  motivoCancelamento?: string;
}
export interface EventoTrilha {
  em: string;
  autor: string;
  acao: string;
  detalhe?: string;
}
export interface Documento {
  id: string;
  empresaId: string | null;
  pessoaId: string;
  tipo: TipoDocumento;
  descricao: string | null;
  processo: { tipo: TipoProcesso; id: string } | null;
  estado: EstadoDocumento;
  motivoEstado: string | null;
  versoes: VersaoArquivo[];
  extracao: {
    extrator: string;
    em: string;
    versaoArquivo: number;
    campos: CampoExtraido[];
    tipoDetectado?: TipoDocumento | null;
  } | null;
  revisao: Revisao | null;
  retencao: { anos: number; descartarEm: string; suspensa: boolean; motivoSuspensao: string | null };
  assinaturas: PedidoAssinatura[];
  trilha: EventoTrilha[];
  /** Controle de concorrência da revisão: muda a cada alteração. */
  versaoRegistro: number;
  exemplo?: boolean;
  criadoEm: string;
  atualizadoEm: string;
}
export interface AcessoDocumento {
  id: string;
  documentoId: string;
  acao: "detalhar" | "baixar";
  permitido: boolean;
  motivo: string | null;
  autor: string;
  em: string;
}

const versaoAtual = (d: Documento) => d.versoes[d.versoes.length - 1] as VersaoArquivo;
const pendenteAntivirus = (v: VersaoArquivo) =>
  v.antivirus.situacao === "nao_verificado" || v.antivirus.situacao === "erro";

/** Só documento aprovado por pessoa, com arquivo verificado pelo antivírus, serve para decisão (crédito, contrato). */
export function aptoUsoDecisivo(d: Documento): boolean {
  return d.estado === "aprovado" && versaoAtual(d).antivirus.situacao === "limpo" && d.revisao?.decisao === "aprovado";
}

/** Permissão para abrir arquivo e campos: renda e extrato exigem também revisão ou análise de crédito. */
export function podeAbrir(
  permissoes: ReadonlySet<string>,
  tipo: TipoDocumento,
): { ok: boolean; motivo: string | null } {
  const tem = (p: string) => permissoes.has(p) || permissoes.has("*");
  if (!tem("documentos.ler")) return { ok: false, motivo: "sem documentos.ler" };
  if (DEFINICAO_TIPO[tipo].categoria === "financeiro" && !tem("documentos.revisar") && !tem("credito.analisar"))
    return { ok: false, motivo: "documento financeiro exige documentos.revisar ou credito.analisar" };
  return { ok: true, motivo: null };
}

export function hojeCuiaba(agora: Date): string {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "America/Cuiaba",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(agora);
}
const somarAnos = (data: string, anos: number) => {
  const [a, m, d] = data.split("-").map(Number) as [number, number, number];
  const ultimo = new Date(Date.UTC(a + anos, m, 0)).getUTCDate();
  return new Date(Date.UTC(a + anos, m - 1, Math.min(d, ultimo))).toISOString().slice(0, 10);
};

export interface EntradaEnvio {
  coleta?: ColetaDocumento;
  pessoaId: string;
  empresaId?: string | null;
  tipo: TipoDocumento;
  descricao?: string;
  processo?: { tipo: TipoProcesso; id: string } | null;
  nomeArquivo: string;
  mime: Mime;
  /** Nova versão de um documento existente, com o mesmo escopo. */
  substitui?: string;
}

/** O conteúdo só é duplicado dentro do mesmo cadastro, empresa, processo e tipo. */
function hashDoEscopo(escopo: Pick<EntradaEnvio, "pessoaId" | "empresaId" | "processo" | "tipo">, sha256: string) {
  return createHash("sha256")
    .update(
      JSON.stringify([
        escopo.pessoaId,
        escopo.empresaId ?? null,
        escopo.processo?.tipo ?? null,
        escopo.processo?.id ?? null,
        escopo.tipo,
        sha256,
      ]),
    )
    .digest("hex");
}

/** Item resumido (lista e serviço para outros módulos): sem valores de campos. */
export function resumir(d: Documento) {
  const v = versaoAtual(d);
  return {
    id: d.id,
    pessoaId: d.pessoaId,
    empresaId: d.empresaId,
    tipo: d.tipo,
    descricao: d.descricao,
    processo: d.processo,
    estado: d.estado,
    motivoEstado: d.motivoEstado,
    versao: v.numero,
    nomeArquivo: v.nomeArquivo,
    coletaRegistrada: !!v.coleta,
    verificacaoTecnica: v.verificacaoTecnica ?? null,
    autenticidade: "nao_verificada" as const,
    tamanhoBytes: v.tamanhoBytes,
    mime: v.mime,
    antivirus: v.antivirus.situacao,
    aptoUsoDecisivo: aptoUsoDecisivo(d),
    camposBaixaConfianca: d.extracao?.campos.filter((c) => c.baixaConfianca || c.problema).length ?? 0,
    retencao: d.retencao,
    assinaturasPendentes: d.assinaturas.filter((a) => a.estado === "aguardando_provedor").length,
    exemplo: !!d.exemplo,
    criadoEm: d.criadoEm,
    atualizadoEm: d.atualizadoEm,
  };
}
export type ResumoDocumento = ReturnType<typeof resumir>;

export interface DependenciasDocumentos {
  repositorio: RepositorioRegistros;
  armazenamento: ArmazenamentoDocumentos;
  antivirus?: Antivirus;
  extrator?: ExtratorDocumentos;
  agora?: () => Date;
}

export class ServicoDocumentos {
  private readonly repo: RepositorioRegistros;
  readonly armazenamento: ArmazenamentoDocumentos;
  readonly antivirus: Antivirus | null;
  readonly extrator: ExtratorDocumentos | null;
  private readonly agora: () => Date;
  constructor(deps: DependenciasDocumentos) {
    this.repo = deps.repositorio;
    this.armazenamento = deps.armazenamento;
    this.antivirus = deps.antivirus ?? null;
    this.extrator = deps.extrator ?? null;
    this.agora = deps.agora ?? (() => new Date());
  }
  hoje() {
    return hojeCuiaba(this.agora());
  }
  private agoraIso() {
    return this.agora().toISOString();
  }

  private async obterTx(tx: TransacaoRegistros, id: string) {
    const d = await tx.obter<Documento>("documento", id);
    if (!d) throw new ErroDocumentos("Documento não encontrado.", "nao_encontrado");
    return d;
  }
  private async gravarTx(tx: TransacaoRegistros, d: Documento) {
    d.atualizadoEm = this.agoraIso();
    d.versaoRegistro += 1;
    await tx.salvar("documento", d.id, d.empresaId, d);
  }

  async obter(tenant: string, id: string): Promise<Documento> {
    return this.repo.transacao(tenant, (tx) => this.obterTx(tx, id));
  }

  async listar(
    tenant: string,
    filtro: { pessoaId?: string; estado?: EstadoDocumento; processoId?: string; revisao?: boolean } = {},
  ) {
    const todos = await this.repo.transacao(tenant, (tx) => tx.listar<Documento>("documento"));
    return todos
      .filter(
        (d) =>
          (!filtro.pessoaId || d.pessoaId === filtro.pessoaId) &&
          (!filtro.estado || d.estado === filtro.estado) &&
          (!filtro.processoId || d.processo?.id === filtro.processoId) &&
          (!filtro.revisao || EM_REVISAO.includes(d.estado)),
      )
      .sort((a, b) => b.atualizadoEm.localeCompare(a.atualizadoEm))
      .map(resumir);
  }

  private async verificarArquivo(conteudo: Uint8Array): Promise<SituacaoAntivirus> {
    if (!this.antivirus) return { situacao: "nao_verificado", motor: null, em: null };
    try {
      const resultado = await this.antivirus.verificar(conteudo);
      return { ...resultado, em: this.agoraIso() };
    } catch {
      return { situacao: "erro", motor: this.antivirus.nome, em: this.agoraIso() };
    }
  }

  /** Verifica a versão guardada, mantendo revisão humana e retenção do original. */
  async reverificar(tenant: string, autor: string, id: string, versaoRegistro: number) {
    if (!this.antivirus) throw new ErroDocumentos("Antivírus não configurado.");
    const documento = await this.obter(tenant, id);
    const versao = versaoAtual(documento);
    if (documento.versaoRegistro !== versaoRegistro)
      throw new ErroDocumentos("O documento mudou. Atualize antes de reverificar.", "conflito");
    if (!EM_REVISAO.includes(documento.estado) || !versao.chave || !pendenteAntivirus(versao))
      throw new ErroDocumentos("A versão atual não está pendente de verificação antivírus.");

    const conteudo = await this.armazenamento.ler(versao.chave);
    if (
      !conteudo ||
      conteudo.length !== versao.tamanhoBytes ||
      conteudo.length > LIMITE_BYTES ||
      createHash("sha256").update(conteudo).digest("hex") !== versao.sha256
    )
      throw new ErroDocumentos("O arquivo guardado não confere com esta versão. Solicite uma nova versão.");
    const resultado = await this.verificarArquivo(conteudo);

    return this.repo.transacao(tenant, async (tx) => {
      const atual = await this.obterTx(tx, id);
      const arquivo = versaoAtual(atual);
      if (
        atual.versaoRegistro !== versaoRegistro ||
        arquivo.numero !== versao.numero ||
        arquivo.sha256 !== versao.sha256 ||
        arquivo.chave !== versao.chave
      )
        throw new ErroDocumentos("O documento mudou durante a verificação. Atualize e tente novamente.", "conflito");
      arquivo.antivirus = resultado;
      if (resultado.situacao === "limpo") {
        if (atual.estado === "recebido") atual.estado = "verificado";
        atual.motivoEstado = null;
      } else if (resultado.situacao === "infectado") {
        arquivo.chaveQuarentena = versao.chave!;
        arquivo.chave = null;
        atual.estado = "rejeitado";
        atual.motivoEstado = "Antivírus detectou uma ameaça. O arquivo está em quarentena.";
        atual.extracao = null;
        atual.revisao = null;
      } else {
        atual.motivoEstado = "Verificação indisponível. Tente novamente antes de usar o documento.";
      }
      atual.trilha.push({
        em: this.agoraIso(),
        autor,
        acao: "antivirus",
        detalhe: `reverificação da versão ${arquivo.numero}: ${resultado.situacao}`,
      });
      await this.gravarTx(tx, atual);
      return atual;
    });
  }

  /**
   * Recebe o arquivo: confere tipo e tamanho, recusa dado de saúde, calcula SHA-256 (duplicado devolve o
   * documento existente sem gravar de novo), passa no antivírus quando há um ligado e guarda no armazenamento
   * privado. Sem antivírus o arquivo fica "não verificado" e não pode ser aprovado para uso decisivo.
   */
  async enviar(tenant: string, autor: string, e: EntradaEnvio, conteudo: Uint8Array, permissoes?: ReadonlySet<string>) {
    if (TERMOS_SAUDE.test(`${e.nomeArquivo} ${e.descricao ?? ""}`)) throw new ErroDocumentos(MENSAGEM_SAUDE);
    if (conteudo.length === 0) throw new ErroDocumentos("Arquivo vazio.");
    if (conteudo.length > LIMITE_BYTES)
      throw new ErroDocumentos(`Arquivo acima do limite de ${LIMITE_BYTES / 1024 / 1024} MB.`);
    const real = mimePeloConteudo(conteudo);
    if (!real) throw new ErroDocumentos("Tipo de arquivo não aceito. Envie PDF, JPG ou PNG.");
    if (real !== e.mime) throw new ErroDocumentos("O conteúdo do arquivo não corresponde ao tipo informado.");
    let coleta: ColetaDocumento | undefined;
    let verificacaoTecnica: Awaited<ReturnType<typeof validarArquivoColetado>> | undefined;
    if (e.coleta) {
      try {
        coleta = validarColetaDocumento(e.coleta, new Date(this.agoraIso()));
        verificacaoTecnica = await validarArquivoColetado(conteudo, real);
      } catch {
        throw new ErroDocumentos(
          "Coleta recusada. Confira localização recente, legibilidade e integridade do arquivo. PDFs precisam estar sem senha e ter até 100 páginas.",
        );
      }
    }
    const sha256 = createHash("sha256").update(conteudo).digest("hex");
    const alvo = e.substitui ? await this.obter(tenant, e.substitui) : null;
    if (alvo) {
      if (!permissoes || !podeAbrir(permissoes, alvo.tipo).ok)
        throw new ErroDocumentos("Acesso negado ao documento que seria substituído.", "negado");
      if (alvo.pessoaId !== e.pessoaId || alvo.tipo !== e.tipo)
        throw new ErroDocumentos("A nova versão precisa ser da mesma pessoa e do mesmo tipo.");
      if (
        (e.empresaId !== undefined && e.empresaId !== alvo.empresaId) ||
        (e.processo !== undefined && (e.processo?.tipo !== alvo.processo?.tipo || e.processo?.id !== alvo.processo?.id))
      )
        throw new ErroDocumentos("A nova versão precisa ser da mesma empresa e processo.");
      if (alvo.estado === "descartado") throw new ErroDocumentos("Documento descartado não recebe nova versão.");
    }
    const hashEscopo = hashDoEscopo(alvo ?? e, sha256);

    const duplicadoNoEscopo = async (tx: TransacaoRegistros) => {
      const indice = await tx.obter<{ documentoId: string }>("hash", hashEscopo);
      const documento = indice && (await tx.obter<Documento>("documento", indice.documentoId));
      // Índices históricos divergentes não autorizam devolver ou alterar outro documento.
      if (
        !documento ||
        documento.estado === "descartado" ||
        hashDoEscopo(documento, sha256) !== hashEscopo ||
        !documento.versoes.some((v) => v.sha256 === sha256)
      )
        return null;
      return documento;
    };
    const existente = await this.repo.transacao(tenant, duplicadoNoEscopo);
    if (existente && existente.estado !== "descartado") {
      const v = versaoAtual(existente);
      const documento =
        this.antivirus &&
        permissoes &&
        (permissoes.has("documentos.revisar") || permissoes.has("*")) &&
        podeAbrir(permissoes, existente.tipo).ok &&
        EM_REVISAO.includes(existente.estado) &&
        v.chave &&
        v.sha256 === sha256 &&
        pendenteAntivirus(v)
          ? await this.reverificar(tenant, autor, existente.id, existente.versaoRegistro)
          : existente;
      return { documento, duplicado: true };
    }

    const antivirus = await this.verificarArquivo(conteudo);
    const infectado = antivirus.situacao === "infectado";
    const chave = infectado ? null : `${tenant}/${randomUUID()}`;
    if (chave) await this.armazenamento.gravar(chave, conteudo, real);

    try {
      return await this.repo.transacao(tenant, async (tx) => {
        const alvoAtual = alvo && (await this.obterTx(tx, alvo.id));
        if (alvoAtual && (alvoAtual.estado === "descartado" || hashDoEscopo(alvoAtual, sha256) !== hashEscopo))
          throw new ErroDocumentos("O documento mudou antes de receber a nova versão.", "conflito");
        const outro = await duplicadoNoEscopo(tx);
        if (outro) {
          if (chave) await this.armazenamento.remover(chave);
          return { documento: outro, duplicado: true };
        }
        const agora = this.agoraIso();
        const versao: VersaoArquivo = {
          ...(coleta ? { coleta, verificacaoTecnica } : {}),
          numero: 1,
          sha256,
          tamanhoBytes: conteudo.length,
          mime: real,
          nomeArquivo: e.nomeArquivo,
          chave,
          recebidoEm: agora,
          enviadoPor: autor,
          antivirus,
        };
        const estado: EstadoDocumento = infectado
          ? "rejeitado"
          : antivirus.situacao === "limpo"
            ? "verificado"
            : "recebido";
        const motivoEstado = infectado
          ? "Arquivo recusado pelo antivírus; não foi guardado."
          : antivirus.situacao === "limpo"
            ? null
            : "Sem verificação antivírus: não pode ser aprovado para uso decisivo.";
        let d: Documento;
        if (alvoAtual) {
          d = alvoAtual;
          versao.numero = versaoAtual(d).numero + 1;
          d.versoes.push(versao);
          d.estado = estado;
          d.motivoEstado = motivoEstado;
          d.extracao = null;
          d.revisao = null;
          d.trilha.push({ em: agora, autor, acao: "nova_versao", detalhe: `versão ${versao.numero}` });
        } else {
          const hoje = this.hoje();
          const anos = DEFINICAO_TIPO[e.tipo].retencaoAnos;
          d = {
            id: randomUUID(),
            empresaId: e.empresaId ?? null,
            pessoaId: e.pessoaId,
            tipo: e.tipo,
            descricao: e.descricao?.trim() || null,
            processo: e.processo ?? null,
            estado,
            motivoEstado,
            versoes: [versao],
            extracao: null,
            revisao: null,
            retencao: { anos, descartarEm: somarAnos(hoje, anos), suspensa: false, motivoSuspensao: null },
            assinaturas: [],
            trilha: [{ em: agora, autor, acao: "recebido", detalhe: "versão 1" }],
            versaoRegistro: 0,
            criadoEm: agora,
            atualizadoEm: agora,
          };
        }
        d.trilha.push({
          em: agora,
          autor: "sistema",
          acao: "antivirus",
          detalhe: antivirus.situacao === "nao_verificado" ? "sem antivírus configurado" : antivirus.situacao,
        });
        await this.gravarTx(tx, d);
        await tx.salvar("hash", hashEscopo, d.empresaId, { documentoId: d.id });
        return { documento: d, duplicado: false };
      });
    } catch (erro) {
      if (chave) await this.armazenamento.remover(chave).catch(() => {});
      throw erro;
    }
  }

  /** Extrai campos da versão atual pelo extrator ligado (IA via CerebroIA). Resultado sempre vai para revisão. */
  async extrair(tenant: string, autor: string, id: string) {
    if (!this.extrator)
      throw new ErroDocumentos("Extração automática não configurada. Informe os campos manualmente na revisão.");
    const d = await this.obter(tenant, id);
    if (!EM_REVISAO.includes(d.estado)) throw new ErroDocumentos("Só documento aguardando revisão pode ser extraído.");
    const v = versaoAtual(d);
    if (v.antivirus.situacao === "infectado" || (this.antivirus && pendenteAntivirus(v)) || !v.chave)
      throw new ErroDocumentos("Arquivo indisponível para extração.");
    const conteudo = await this.armazenamento.ler(v.chave);
    if (!conteudo) throw new ErroDocumentos("Arquivo não encontrado no armazenamento.");
    const r = await this.extrator.extrair({
      tenantId: tenant,
      empresaId: d.empresaId ?? undefined,
      tipo: d.tipo,
      mime: v.mime,
      conteudo,
      camposEsperados: DEFINICAO_TIPO[d.tipo].campos,
    });
    if (r.classificacao === "saude") {
      await this.removerArquivos(d);
      return this.repo.transacao(tenant, async (tx) => {
        const atual = await this.obterTx(tx, id);
        this.limparChaves(atual);
        atual.estado = "rejeitado";
        atual.motivoEstado = MENSAGEM_SAUDE;
        atual.extracao = null;
        atual.trilha.push({ em: this.agoraIso(), autor, acao: "recusado_saude", detalhe: "arquivo descartado" });
        await this.gravarTx(tx, atual);
        return atual;
      });
    }
    const hoje = this.hoje();
    const campos: CampoExtraido[] = r.campos.map((c) => ({
      ...c,
      origem: "extracao",
      baixaConfianca: c.confianca < CONFIANCA_MINIMA,
      problema: problemaCampo(c.nome, c.valor, hoje),
    }));
    return this.repo.transacao(tenant, async (tx) => {
      const atual = await this.obterTx(tx, id);
      if (versaoAtual(atual).numero !== v.numero)
        throw new ErroDocumentos("Chegou nova versão; extraia de novo.", "conflito");
      const detectado = r.tipoDetectado ?? null;
      if (detectado && detectado !== atual.tipo) {
        if (atual.tipo === "outros" && detectado !== "outros") {
          // Arquivo enviado sem tipo: passa a ter o tipo reconhecido (e o prazo de guarda dele).
          atual.trilha.push({ em: this.agoraIso(), autor, acao: "reclassificado", detalhe: `outros → ${detectado}` });
          atual.tipo = detectado;
          const anos = DEFINICAO_TIPO[detectado].retencaoAnos;
          atual.retencao.anos = anos;
          atual.retencao.descartarEm = somarAnos(atual.criadoEm.slice(0, 10), anos);
        } else
          atual.trilha.push({ em: this.agoraIso(), autor, acao: "tipo_divergente", detalhe: `lido como ${detectado}` });
      }
      atual.extracao = {
        extrator: this.extrator?.nome ?? "",
        em: this.agoraIso(),
        versaoArquivo: v.numero,
        campos,
        tipoDetectado: detectado,
      };
      atual.estado = "extraido";
      atual.trilha.push({
        em: this.agoraIso(),
        autor,
        acao: "extraido",
        detalhe: `${campos.length} campos, ${campos.filter((c) => c.baixaConfianca || c.problema).length} para conferir`,
      });
      await this.gravarTx(tx, atual);
      return atual;
    });
  }

  /**
   * Revisão humana: obrigatória antes de qualquer uso decisivo. Campos de baixa confiança ou com problema
   * precisam ser confirmados (ou corrigidos) explicitamente; aprovação exige antivírus limpo.
   */
  async revisar(
    tenant: string,
    autor: string,
    r: {
      id: string;
      versaoRegistro: number;
      decisao: "aprovado" | "rejeitado";
      motivo?: string;
      campos: { nome: string; valor: string }[];
    },
  ) {
    return this.repo.transacao(tenant, async (tx) => {
      const d = await this.obterTx(tx, r.id);
      if (d.versaoRegistro !== r.versaoRegistro)
        throw new ErroDocumentos("O documento mudou desde que você abriu. Recarregue antes de revisar.", "conflito");
      if (!EM_REVISAO.includes(d.estado)) throw new ErroDocumentos("Documento não está aguardando revisão.");
      const agora = this.agoraIso();
      const v = versaoAtual(d);
      const extraidos = new Map((d.extracao?.campos ?? []).map((c) => [c.nome, c]));
      if (r.decisao === "rejeitado") {
        if (!r.motivo || r.motivo.trim().length < 5) throw new ErroDocumentos("Informe o motivo da rejeição.");
        d.estado = "rejeitado";
        d.motivoEstado = r.motivo.trim();
        d.revisao = {
          decisao: "rejeitado",
          motivo: r.motivo.trim(),
          por: autor,
          em: agora,
          versaoArquivo: v.numero,
          campos: [],
        };
        d.trilha.push({ em: agora, autor, acao: "rejeitado", detalhe: r.motivo.trim() });
        await this.gravarTx(tx, d);
        return d;
      }
      if (v.antivirus.situacao !== "limpo")
        throw new ErroDocumentos(
          "Arquivo sem verificação antivírus não pode ser aprovado para uso decisivo. Use a opção de verificação antivírus.",
        );
      if (d.tipo !== "outros" && r.campos.length === 0)
        throw new ErroDocumentos("Confirme ao menos um campo do documento.");
      const informados = new Map(r.campos.map((c) => [c.nome, c.valor.trim()]));
      const faltando = [...extraidos.values()].filter(
        (c) => (c.baixaConfianca || c.problema) && !informados.has(c.nome),
      );
      if (faltando.length)
        throw new ErroDocumentos(
          `Confira os campos marcados antes de aprovar: ${faltando.map((c) => c.nome).join(", ")}.`,
        );
      const hoje = this.hoje();
      const campos: CampoRevisado[] = [];
      for (const [nome, valor] of informados) {
        const problema = problemaCampo(nome, valor, hoje);
        if (problema) throw new ErroDocumentos(`Campo ${nome}: ${problema}`);
        const extraido = extraidos.get(nome)?.valor ?? null;
        const alterado = extraido !== null && extraido.trim() !== valor;
        campos.push({ nome, valor, valorExtraido: extraido, alterado });
        if (alterado) d.trilha.push({ em: agora, autor, acao: "campo_corrigido", detalhe: nome });
        if (extraido === null) d.trilha.push({ em: agora, autor, acao: "campo_manual", detalhe: nome });
      }
      d.estado = "aprovado";
      d.motivoEstado = null;
      d.revisao = {
        decisao: "aprovado",
        motivo: r.motivo?.trim() || null,
        por: autor,
        em: agora,
        versaoArquivo: v.numero,
        campos,
      };
      d.trilha.push({ em: agora, autor, acao: "aprovado", detalhe: `versão ${v.numero}` });
      await this.gravarTx(tx, d);
      return d;
    });
  }

  /** Registra a tentativa de acesso (permitida ou negada) numa transação própria: a trilha fica mesmo quando nega. */
  async registrarAcesso(tenant: string, a: Omit<AcessoDocumento, "id" | "em">) {
    const acesso: AcessoDocumento = { ...a, id: randomUUID(), em: this.agoraIso() };
    await this.repo.transacao(tenant, (tx) => tx.salvar("acesso", acesso.id, null, acesso));
    return acesso;
  }
  async acessos(tenant: string, documentoId?: string) {
    const todos = await this.repo.transacao(tenant, (tx) => tx.listar<AcessoDocumento>("acesso"));
    return todos.filter((a) => !documentoId || a.documentoId === documentoId).sort((a, b) => b.em.localeCompare(a.em));
  }

  /** Abre o documento para quem pode; quem não pode recebe negação, e as duas coisas ficam na trilha. */
  async abrir(tenant: string, autor: string, permissoes: ReadonlySet<string>, id: string, acao: "detalhar" | "baixar") {
    let d: Documento;
    try {
      d = await this.obter(tenant, id);
    } catch (e) {
      await this.registrarAcesso(tenant, { documentoId: id, acao, permitido: false, motivo: "não encontrado", autor });
      throw e;
    }
    const p = podeAbrir(permissoes, d.tipo);
    await this.registrarAcesso(tenant, { documentoId: id, acao, permitido: p.ok, motivo: p.motivo, autor });
    if (!p.ok) throw new ErroDocumentos("Acesso negado a este documento.", "negado");
    if (acao === "detalhar") return { documento: d, conteudo: null };
    const v = versaoAtual(d);
    if (!v.chave || v.antivirus.situacao === "infectado" || (this.antivirus && pendenteAntivirus(v)))
      throw new ErroDocumentos("Arquivo não disponível. Confira o resultado da verificação antivírus.");
    const conteudo = await this.armazenamento.ler(v.chave);
    if (!conteudo) throw new ErroDocumentos("Arquivo não encontrado no armazenamento.");
    return { documento: d, conteudo };
  }

  private async removerArquivos(d: Documento) {
    for (const versao of d.versoes) {
      if (versao.chave) await this.armazenamento.remover(versao.chave);
      if (versao.chaveQuarentena) await this.armazenamento.remover(versao.chaveQuarentena);
    }
  }

  private limparChaves(d: Documento) {
    for (const versao of d.versoes) {
      versao.chave = null;
      delete versao.chaveQuarentena;
    }
  }

  // ---------- Retenção ----------

  async vencidos(tenant: string) {
    const hoje = this.hoje();
    const todos = await this.repo.transacao(tenant, (tx) => tx.listar<Documento>("documento"));
    return todos
      .filter((d) => d.estado !== "descartado" && !d.retencao.suspensa && d.retencao.descartarEm <= hoje)
      .map(resumir);
  }

  /** Descarta o arquivo e os valores extraídos de um documento vencido; fica o metadado mínimo e a trilha. */
  async descartar(tenant: string, autor: string, id: string) {
    const d = await this.obter(tenant, id);
    if (d.estado === "descartado") return d;
    if (d.retencao.suspensa) throw new ErroDocumentos("Descarte suspenso por retenção legal deste documento.");
    if (d.retencao.descartarEm > this.hoje() && d.estado !== "rejeitado")
      throw new ErroDocumentos(`Prazo de guarda vai até ${d.retencao.descartarEm}.`);
    await this.removerArquivos(d);
    return this.repo.transacao(tenant, async (tx) => {
      const atual = await this.obterTx(tx, id);
      this.limparChaves(atual);
      atual.extracao = null;
      if (atual.revisao) atual.revisao.campos = [];
      atual.estado = "descartado";
      atual.motivoEstado = "Prazo de retenção encerrado.";
      atual.trilha.push({ em: this.agoraIso(), autor, acao: "descartado" });
      await this.gravarTx(tx, atual);
      return atual;
    });
  }

  async suspenderDescarte(tenant: string, autor: string, id: string, suspensa: boolean, motivo: string) {
    return this.repo.transacao(tenant, async (tx) => {
      const d = await this.obterTx(tx, id);
      d.retencao.suspensa = suspensa;
      d.retencao.motivoSuspensao = suspensa ? motivo.trim() : null;
      d.trilha.push({
        em: this.agoraIso(),
        autor,
        acao: suspensa ? "descarte_suspenso" : "descarte_liberado",
        detalhe: motivo.trim(),
      });
      await this.gravarTx(tx, d);
      return d;
    });
  }

  // ---------- Assinatura ----------

  /**
   * Registra o pedido de assinatura. Matrícula e contrato que vão a registro exigem assinatura qualificada
   * ICP-Brasil (Lei 14.063/2020, art. 5º). Sem provedor ligado, o pedido fica "aguardando provedor".
   */
  async solicitarAssinatura(
    tenant: string,
    autor: string,
    s: {
      id: string;
      modalidade: "avancada" | "qualificada_icp";
      paraRegistro: boolean;
      signatarios: { papel: string; pessoaId: string }[];
    },
  ) {
    return this.repo.transacao(tenant, async (tx) => {
      const d = await this.obterTx(tx, s.id);
      if (!aptoUsoDecisivo(d)) throw new ErroDocumentos("Só documento aprovado na revisão pode ir para assinatura.");
      if (s.paraRegistro && s.modalidade !== "qualificada_icp")
        throw new ErroDocumentos("Documento que vai a registro de imóvel exige assinatura qualificada ICP-Brasil.");
      const pedido: PedidoAssinatura = {
        id: randomUUID(),
        modalidade: s.modalidade,
        signatarios: s.signatarios,
        estado: "aguardando_provedor",
        solicitadoPor: autor,
        em: this.agoraIso(),
      };
      d.assinaturas.push(pedido);
      d.trilha.push({ em: pedido.em, autor, acao: "assinatura_solicitada", detalhe: s.modalidade });
      await this.gravarTx(tx, d);
      return pedido;
    });
  }
  async cancelarAssinatura(tenant: string, autor: string, id: string, pedidoId: string, motivo: string) {
    return this.repo.transacao(tenant, async (tx) => {
      const d = await this.obterTx(tx, id);
      const p = d.assinaturas.find((a) => a.id === pedidoId);
      if (!p) throw new ErroDocumentos("Pedido de assinatura não encontrado.", "nao_encontrado");
      p.estado = "cancelado";
      p.motivoCancelamento = motivo.trim();
      d.trilha.push({ em: this.agoraIso(), autor, acao: "assinatura_cancelada", detalhe: motivo.trim() });
      await this.gravarTx(tx, d);
      return p;
    });
  }

  /** Grava documento pronto (dados de exemplo do modo em memória). */
  async gravarExemplo(tenant: string, d: Documento) {
    await this.repo.transacao(tenant, (tx) => tx.salvar("documento", d.id, d.empresaId, d));
  }
}
