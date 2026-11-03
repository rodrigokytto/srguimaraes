import { randomUUID } from "node:crypto";
import type { RepositorioRegistros, TransacaoRegistros } from "@plataforma/db";
import { type ColetaDocumento, type OrigemCaptacaoDossie, validarColetaDocumento } from "@plataforma/modulo-sdk";
import { analisarAutenticidade } from "./autenticidade.ts";
import {
  avaliarDossie,
  CHECKLIST,
  type ConferenciaRegistrada,
  type DecisaoDossie,
  type Dossie,
  type EstadoDossie,
  type Ficha,
  fichaVazia,
  type Jornada,
  minutaAutorizacao,
  type Parecer,
  type Parte,
  sugerirClassificacao,
} from "./dossie.ts";
import { aplicarSugestoes, sugestoesPreenchimento } from "./preenchimento.ts";
import { type Documento, ErroDocumentos, hojeCuiaba, type ServicoDocumentos } from "./servico.ts";
import type { Mime, TipoDocumento } from "./tipos.ts";

const FECHADOS: EstadoDossie[] = ["aprovado", "aprovado_ressalvas", "reprovado"];

export interface EntradaDossie {
  jornada: Jornada;
  titulo: string;
  empresaId?: string | null;
  imovelId?: string | null;
  negocioId?: string | null;
}

/** Edição da ficha: o que vier substitui o bloco inteiro (partes, imóvel, condições ou bancário). */
export interface AlteracaoFicha {
  titulo?: string;
  imovelId?: string | null;
  negocioId?: string | null;
  partes?: Parte[];
  imovel?: Partial<Ficha["imovel"]>;
  condicoes?: Partial<Ficha["condicoes"]>;
  bancario?: Partial<Ficha["bancario"]>;
}

/** Lista os caminhos que mudaram entre dois objetos (sem os valores, que podem ser dado pessoal). */
function camposAlterados(antes: unknown, depois: unknown, caminho = ""): string[] {
  if (Object.is(antes, depois)) return [];
  const obj = (v: unknown): v is Record<string, unknown> => typeof v === "object" && v !== null && !Array.isArray(v);
  if (obj(antes) && obj(depois)) {
    const chaves = new Set([...Object.keys(antes), ...Object.keys(depois)]);
    return [...chaves].flatMap((k) => camposAlterados(antes[k], depois[k], caminho ? `${caminho}.${k}` : k));
  }
  return JSON.stringify(antes) === JSON.stringify(depois) ? [] : [caminho || "(raiz)"];
}

export function resumirDossie(d: Dossie, parecer: Parecer) {
  return {
    id: d.id,
    numero: d.numero ?? null,
    jornada: d.jornada,
    titulo: d.titulo,
    estado: d.estado,
    imovelId: d.imovelId,
    negocioId: d.negocioId,
    partes: d.ficha.partes.map((p) => ({ papel: p.papel, nome: p.nome })),
    documentos: d.documentos.length,
    semaforo: parecer.semaforo,
    contagem: parecer.contagem,
    exemplo: !!d.exemplo,
    criadoEm: d.criadoEm,
    atualizadoEm: d.atualizadoEm,
  };
}
export type ResumoDossie = ReturnType<typeof resumirDossie>;

/**
 * Dossiês da imobiliária e da construtora. Guarda na mesma base da central de documentos (registro "dossie"),
 * com controle de concorrência (`versaoRegistro`) em toda gravação: quem salvou por último sem recarregar
 * recebe conflito, nunca sobrescreve o trabalho do colega.
 */
export class ServicoDossies {
  private readonly repo: RepositorioRegistros;
  private readonly documentos: ServicoDocumentos;
  private readonly agora: () => Date;
  constructor(deps: { repositorio: RepositorioRegistros; documentos: ServicoDocumentos; agora?: () => Date }) {
    this.repo = deps.repositorio;
    this.documentos = deps.documentos;
    this.agora = deps.agora ?? (() => new Date());
  }
  private agoraIso() {
    return this.agora().toISOString();
  }
  hoje() {
    return hojeCuiaba(this.agora());
  }

  private async obterTx(tx: TransacaoRegistros, id: string) {
    const d = await tx.obter<Dossie>("dossie", id);
    if (!d) throw new ErroDocumentos("Dossiê não encontrado.", "nao_encontrado");
    return d;
  }
  private async limiteNumeracao(tx: TransacaoRegistros) {
    // Central e CRM compartilham uma sequência por tenant, preservando a propriedade dos dossiês por empresa.
    const chave = "grupo";
    let ultimoNumero = 0;
    for (const c of await tx.listar<{ ultimoNumero: number }>("dossie_numeracao")) {
      if (!Number.isSafeInteger(c.ultimoNumero) || c.ultimoNumero < 0)
        throw new ErroDocumentos("Contador histórico inválido; confira o cadastro.");
      ultimoNumero = Math.max(ultimoNumero, c.ultimoNumero);
    }
    const usados = new Set<number>();
    let legadosPendentes = 0;
    for (const d of await tx.listar<Dossie>("dossie")) {
      if (d.numero === undefined) legadosPendentes++;
      if (d.numero !== undefined) {
        if (!Number.isSafeInteger(d.numero) || d.numero < 1)
          throw new ErroDocumentos("Numeração histórica inválida; confira o cadastro antes de continuar.");
        if (usados.has(d.numero))
          throw new ErroDocumentos(
            "Há números de dossiê duplicados no histórico. Confira-os antes de continuar; nenhum código foi alterado.",
          );
        usados.add(d.numero);
        ultimoNumero = Math.max(ultimoNumero, d.numero);
      }
    }
    return { chave, ultimoNumero, legadosPendentes };
  }

  /** Consulta sem reservar ou consumir número; a criação confirma sob a mesma trava transacional. */
  async numeracao(tenant: string) {
    return this.repo.transacao(tenant, async (tx) => {
      const { ultimoNumero, legadosPendentes } = await this.limiteNumeracao(tx);
      return {
        ultimoNumero,
        proximoNumero:
          legadosPendentes < Number.MAX_SAFE_INTEGER - ultimoNumero ? ultimoNumero + legadosPendentes + 1 : null,
      };
    });
  }

  private atribuirNumero(d: Dossie, numero: number) {
    d.numero = numero;
    d.historico.push({ em: this.agoraIso(), autor: "sistema", acao: "numero_atribuido", detalhe: String(numero) });
  }

  private async numerarLegados(tx: TransacaoRegistros) {
    const legados = (await tx.listar<Dossie>("dossie"))
      .filter((d) => d.numero === undefined)
      .sort((a, b) => a.criadoEm.localeCompare(b.criadoEm) || a.id.localeCompare(b.id));
    if (!legados.length) return;
    const limite = await this.limiteNumeracao(tx);
    if (legados.length > Number.MAX_SAFE_INTEGER - limite.ultimoNumero)
      throw new ErroDocumentos("Limite da numeração atingido.");
    // Reserva o lote em uma só passagem, sem reler todos os arquivos para cada legado.
    for (const d of legados) {
      this.atribuirNumero(d, ++limite.ultimoNumero);
      await this.gravarTx(tx, d);
    }
    await tx.salvar("dossie_numeracao", limite.chave, null, { ultimoNumero: limite.ultimoNumero });
  }

  /** Reserva o histórico sem criar dossiês fictícios nem interpretar códigos de imóveis como dossiês. */
  async continuarNumeracao(
    tenant: string,
    autor: string,
    entrada: { ultimoNumero: number; referencia: string; empresaId?: string | null },
  ) {
    if (
      !Number.isSafeInteger(entrada.ultimoNumero) ||
      entrada.ultimoNumero < 0 ||
      entrada.ultimoNumero >= Number.MAX_SAFE_INTEGER
    )
      throw new ErroDocumentos("Informe um último número inteiro válido.");
    const referencia = entrada.referencia.trim();
    if (referencia.length < 5 || referencia.length > 240)
      throw new ErroDocumentos("Informe a referência do livro ou sistema histórico (5 a 240 caracteres).");
    return this.repo.transacao(tenant, async (tx) => {
      const empresaId = entrada.empresaId ?? null;
      const limite = await this.limiteNumeracao(tx);
      if (entrada.ultimoNumero < limite.ultimoNumero)
        throw new ErroDocumentos(
          "O número informado é inferior ao último já utilizado. A sequência não pode retroceder.",
        );
      const registro = { ultimoNumero: entrada.ultimoNumero, referencia, autor, em: this.agoraIso() };
      await tx.salvar("dossie_numeracao_historico", randomUUID(), empresaId, registro);
      await tx.salvar("dossie_numeracao", limite.chave, null, registro);
      return { ultimoNumero: entrada.ultimoNumero, proximoNumero: entrada.ultimoNumero + 1 };
    });
  }

  private async gravarTx(tx: TransacaoRegistros, d: Dossie) {
    if (d.numero === undefined) {
      const limite = await this.limiteNumeracao(tx);
      if (limite.ultimoNumero >= Number.MAX_SAFE_INTEGER) throw new ErroDocumentos("Limite da numeração atingido.");
      this.atribuirNumero(d, limite.ultimoNumero + 1);
      await tx.salvar("dossie_numeracao", limite.chave, null, { ultimoNumero: d.numero });
    }
    d.atualizadoEm = this.agoraIso();
    d.versaoRegistro += 1;
    await tx.salvar("dossie", d.id, d.empresaId, d);
  }
  /** Abre para alteração conferindo a versão que a tela tinha. */
  private async paraAlterar(tx: TransacaoRegistros, id: string, versaoRegistro: number | null) {
    const d = await this.obterTx(tx, id);
    if (versaoRegistro !== null && d.versaoRegistro !== versaoRegistro)
      throw new ErroDocumentos("O dossiê foi alterado por outra pessoa. Recarregue antes de salvar.", "conflito");
    if (d.estado === "arquivado") throw new ErroDocumentos("Dossiê arquivado: reabra para alterar.");
    return d;
  }
  /** Mudança depois da decisão reabre a análise: a decisão anterior fica só no histórico. */
  private reabrirSeDecidido(d: Dossie, autor: string) {
    if (FECHADOS.includes(d.estado)) {
      d.historico.push({ em: this.agoraIso(), autor, acao: "decisao_desfeita", detalhe: `era ${d.estado}` });
      d.estado = "em_analise";
      d.decisao = null;
    } else if (d.estado === "rascunho") d.estado = "em_analise";
  }

  private async documentosDo(tenant: string, d: Dossie) {
    const mapa = new Map<string, Documento>();
    for (const v of d.documentos) {
      if (mapa.has(v.documentoId)) continue;
      const doc = await this.documentos.obter(tenant, v.documentoId).catch(() => null);
      if (doc) mapa.set(doc.id, doc);
    }
    return mapa;
  }

  async parecer(tenant: string, d: Dossie): Promise<Parecer> {
    return avaliarDossie(d, await this.documentosDo(tenant, d), this.hoje());
  }

  async obter(tenant: string, id: string) {
    const d = await this.repo.transacao(tenant, (tx) => this.obterTx(tx, id));
    const docs = await this.documentosDo(tenant, d);
    return { dossie: d, parecer: avaliarDossie(d, docs, this.hoje()), documentos: [...docs.values()] };
  }

  async listar(tenant: string, filtro: { jornada?: Jornada; estado?: EstadoDossie; incluirArquivados?: boolean } = {}) {
    const todos = await this.repo.transacao(tenant, (tx) => tx.listar<Dossie>("dossie"));
    const filtrados = todos.filter(
      (d) =>
        (!filtro.jornada || d.jornada === filtro.jornada) &&
        (!filtro.estado || d.estado === filtro.estado) &&
        (filtro.incluirArquivados || filtro.estado === "arquivado" || d.estado !== "arquivado"),
    );
    const lista = [];
    for (const d of filtrados) lista.push(resumirDossie(d, await this.parecer(tenant, d)));
    return lista.sort((a, b) => b.atualizadoEm.localeCompare(a.atualizadoEm));
  }

  /** Resumo para Hoje: sem partes, título livre ou conteúdo documental. Leitura limitada e explícita. */
  async pendenciasHoje(tenant: string) {
    const todos = await this.repo.transacao(tenant, (tx) => tx.listar<Dossie>("dossie"));
    const abertos = todos
      .filter((d) => d.estado !== "arquivado" && !FECHADOS.includes(d.estado))
      .sort((a, b) => a.atualizadoEm.localeCompare(b.atualizadoEm) || a.id.localeCompare(b.id));
    const itens = [];
    for (const d of abertos.slice(0, 100)) {
      const parecer = await this.parecer(tenant, d);
      if (parecer.contagem.pendentes || parecer.contagem.bloqueio || parecer.contagem.atencao)
        itens.push({
          id: d.id,
          numero: d.numero ?? null,
          jornada: d.jornada,
          pendentes: parecer.contagem.pendentes,
          bloqueios: parecer.contagem.bloqueio,
          alertas: parecer.contagem.atencao,
          atualizadoEm: d.atualizadoEm,
        });
    }
    return { itens, examinados: Math.min(abertos.length, 100), totalDossies: abertos.length, limite: 100 };
  }

  private prepararNovo(autor: string, e: EntradaDossie) {
    const titulo = e.titulo.trim();
    if (titulo.length < 3) throw new ErroDocumentos("Dê um título ao dossiê (ex.: código do imóvel e proprietário).");
    const agora = this.agoraIso();
    const d: Dossie = {
      id: randomUUID(),
      empresaId: e.empresaId ?? null,
      jornada: e.jornada,
      titulo,
      imovelId: e.imovelId ?? null,
      negocioId: e.negocioId ?? null,
      estado: "rascunho",
      ficha: fichaVazia(),
      documentos: [],
      autenticidade: [],
      conferencias: [],
      decisao: null,
      motivoArquivamento: null,
      historico: [{ em: agora, autor, acao: "criado", detalhe: e.jornada }],
      versaoRegistro: 0,
      criadoEm: agora,
      atualizadoEm: agora,
    };
    return d;
  }

  async criar(tenant: string, autor: string, e: EntradaDossie) {
    const d = this.prepararNovo(autor, e);
    await this.repo.transacao(tenant, async (tx) => {
      await this.numerarLegados(tx);
      await this.gravarTx(tx, d);
    });
    return d;
  }

  /** Reutiliza a captação e os arquivos por referência; não executa outra leitura de IA. */
  async abrirCaptacao(tenant: string, autor: string, origem: OrigemCaptacaoDossie) {
    const existentes = await this.documentos.listar(tenant, { pessoaId: origem.pessoaId, processoId: origem.fichaId });
    const documentos = existentes.filter(
      (doc) => doc.empresaId === origem.empresaId && doc.estado !== "descartado" && doc.estado !== "rejeitado",
    );
    const chave = `${origem.empresaId}:${origem.pessoaId}:${origem.fichaId}`;
    return this.repo.transacao(tenant, async (tx) => {
      const ref = await tx.obter<{ id: string }>("dossie_origem_crm", chave);
      if (ref) {
        const d = await this.obterTx(tx, ref.id);
        return { id: d.id, criado: false, versaoOrigemDivergente: d.origemCrm?.versao !== origem.versao };
      }
      await this.numerarLegados(tx);
      const d = this.prepararNovo(autor, {
        jornada: origem.jornada,
        empresaId: origem.empresaId,
        titulo: origem.titulo,
      });
      d.origemCrm = {
        fichaId: origem.fichaId,
        versao: origem.versao,
        pessoaId: origem.pessoaId,
        empresaId: origem.empresaId,
      };
      d.ficha.partes.push({
        id: randomUUID(),
        papel: "proprietario",
        pessoaId: origem.pessoaId,
        ...origem.proprietario,
        email: "",
        estadoCivil: null,
        regimeBens: null,
        pep: null,
      });
      d.ficha.imovel = {
        ...d.ficha.imovel,
        ...origem.imovel,
        areaTerreno: origem.imovel.areaTerreno ?? null,
        areaConstruida: origem.imovel.areaConstruida ?? null,
      };
      const centavos = origem.valorPretendido === undefined ? null : Math.round(origem.valorPretendido * 100);
      d.ficha.condicoes = {
        ...d.ficha.condicoes,
        valor: origem.jornada === "captacao_venda" ? centavos : null,
        aluguel: origem.jornada === "captacao_locacao" ? centavos : null,
        comissaoPct: origem.comissaoPct ?? null,
        pctAdministracao: origem.administracaoPct ?? null,
        pctPrimeiroAluguel: origem.primeiroAluguelPct ?? null,
        pctRenovacao: origem.renovacaoPct ?? null,
      };
      for (const doc of documentos) {
        const sugestao = sugerirClassificacao(doc.nomeArquivo, origem.jornada);
        if (!sugestao) continue;
        const def = CHECKLIST[origem.jornada].find((i) => i.chave === sugestao.item);
        if (!def?.tipos.includes(doc.tipo) || !["proprietario", "imovel", "negocio"].includes(def.alvo)) continue;
        d.documentos.push({
          documentoId: doc.id,
          item: def.chave,
          parteId: def.alvo === "proprietario" ? d.ficha.partes[0]!.id : null,
          por: autor,
          em: this.agoraIso(),
        });
      }
      d.historico.push({
        em: this.agoraIso(),
        autor,
        acao: "origem_crm",
        detalhe:
          "Dados declarados da captação; revisão e conferências continuam pendentes. Sem cópia de dados bancários.",
      });
      await this.gravarTx(tx, d);
      await tx.salvar("dossie_origem_crm", chave, origem.empresaId, { id: d.id });
      return { id: d.id, criado: true, versaoOrigemDivergente: false };
    });
  }

  /** Salvar a edição da ficha (botão "Salvar"). Registra no histórico só os caminhos alterados. */
  async salvar(tenant: string, autor: string, id: string, versaoRegistro: number, a: AlteracaoFicha) {
    return this.repo.transacao(tenant, async (tx) => {
      const d = await this.paraAlterar(tx, id, versaoRegistro);
      const antes = structuredClone({ titulo: d.titulo, imovelId: d.imovelId, negocioId: d.negocioId, ficha: d.ficha });
      if (a.titulo !== undefined) {
        if (a.titulo.trim().length < 3) throw new ErroDocumentos("O título precisa de ao menos 3 letras.");
        d.titulo = a.titulo.trim();
      }
      if (a.imovelId !== undefined) d.imovelId = a.imovelId;
      if (a.negocioId !== undefined) d.negocioId = a.negocioId;
      if (a.partes) {
        const ids = new Set<string>();
        for (const p of a.partes) {
          if (ids.has(p.id)) throw new ErroDocumentos("Parte repetida na ficha.");
          ids.add(p.id);
        }
        for (const papel of ["proprietario", "comprador", "inquilino", "procurador"] as const)
          if (a.partes.filter((p) => p.papel === papel).length > 1 && papel !== "proprietario")
            throw new ErroDocumentos("Só uma parte por papel (exceto proprietários em condomínio).");
        // Parte sem cadastro no Cliente 360 recebe um identificador provisório (a unificação liga depois).
        d.ficha.partes = a.partes.map((p) => ({
          ...p,
          pessoaId: p.pessoaId ?? randomUUID(),
          nome: p.nome.trim(),
          cpf: p.cpf.trim(),
        }));
        // Documento ligado a parte removida perde o vínculo (o documento continua na central).
        d.documentos = d.documentos.filter((v) => !v.parteId || ids.has(v.parteId));
      }
      if (a.imovel) d.ficha.imovel = { ...d.ficha.imovel, ...a.imovel };
      if (a.condicoes) d.ficha.condicoes = { ...d.ficha.condicoes, ...a.condicoes };
      if (a.bancario) d.ficha.bancario = { ...d.ficha.bancario, ...a.bancario };
      const campos = camposAlterados(antes, {
        titulo: d.titulo,
        imovelId: d.imovelId,
        negocioId: d.negocioId,
        ficha: d.ficha,
      });
      if (campos.length === 0) return d;
      this.reabrirSeDecidido(d, autor);
      d.historico.push({ em: this.agoraIso(), autor, acao: "ficha_salva", campos: campos.slice(0, 60) });
      await this.gravarTx(tx, d);
      return d;
    });
  }

  async vincular(
    tenant: string,
    autor: string,
    id: string,
    versaoRegistro: number | null,
    v: { documentoId: string; item: string; parteId: string | null },
  ) {
    const doc = await this.documentos.obter(tenant, v.documentoId);
    return this.repo.transacao(tenant, async (tx) => {
      const d = await this.paraAlterar(tx, id, versaoRegistro);
      const item = CHECKLIST[d.jornada].find((i) => i.chave === v.item);
      if (!item) throw new ErroDocumentos("Item do checklist não existe nesta jornada.");
      if (!item.tipos.includes(doc.tipo))
        throw new ErroDocumentos(`Este item aceita: ${item.tipos.join(", ")}. O documento é do tipo ${doc.tipo}.`);
      const parte = v.parteId ? d.ficha.partes.find((p) => p.id === v.parteId) : null;
      if (v.parteId && !parte) throw new ErroDocumentos("Parte não encontrada na ficha.");
      const paraParte = item.alvo !== "imovel" && item.alvo !== "negocio";
      if (paraParte && parte?.papel !== item.alvo)
        throw new ErroDocumentos("Escolha a parte a que este documento pertence.");
      if (!paraParte && v.parteId)
        throw new ErroDocumentos("Documento do imóvel ou do negócio não fica ligado a uma parte.");
      // Documento enviado por este dossiê pode ir para qualquer parte dele (a IA só sabe de quem é depois de ler).
      if (parte?.pessoaId && doc.pessoaId !== parte.pessoaId && doc.processo?.id !== d.id)
        throw new ErroDocumentos("O documento está cadastrado para outra pessoa na central de documentos.");
      if (d.documentos.some((x) => x.documentoId === v.documentoId && x.item === v.item && x.parteId === v.parteId))
        return d;
      d.documentos.push({ ...v, por: autor, em: this.agoraIso() });
      this.reabrirSeDecidido(d, autor);
      d.historico.push({ em: this.agoraIso(), autor, acao: "documento_vinculado", detalhe: `${v.item} · ${doc.tipo}` });
      await this.gravarTx(tx, d);
      return d;
    });
  }

  async desvincular(
    tenant: string,
    autor: string,
    id: string,
    versaoRegistro: number,
    documentoId: string,
    item: string,
  ) {
    return this.repo.transacao(tenant, async (tx) => {
      const d = await this.paraAlterar(tx, id, versaoRegistro);
      const antes = d.documentos.length;
      d.documentos = d.documentos.filter((v) => !(v.documentoId === documentoId && v.item === item));
      if (d.documentos.length === antes) throw new ErroDocumentos("Vínculo não encontrado.", "nao_encontrado");
      this.reabrirSeDecidido(d, autor);
      d.historico.push({ em: this.agoraIso(), autor, acao: "documento_desvinculado", detalhe: item });
      await this.gravarTx(tx, d);
      return d;
    });
  }

  /**
   * Importação em lote (pasta inteira ou vários arquivos): cada arquivo entra na central de documentos
   * (antivírus, SHA-256, recusa de dado de saúde), é classificado pelo nome quando a tela não informou o item,
   * vinculado ao checklist, analisado (autenticidade) e, com extrator ligado, lido pela IA. O resultado de cada
   * arquivo volta separado: um arquivo recusado não derruba os outros.
   */
  async importar(
    tenant: string,
    autor: string,
    id: string,
    arquivos: {
      nomeArquivo: string;
      mime: Mime;
      conteudo: Uint8Array;
      coleta: ColetaDocumento;
      item?: string;
      tipo?: TipoDocumento;
      parteId?: string | null;
    }[],
  ) {
    const resultados: {
      nomeArquivo: string;
      situacao: "importado" | "duplicado" | "sem_classificacao" | "recusado";
      documentoId: string | null;
      tipo: TipoDocumento | null;
      item: string | null;
      mensagem: string | null;
    }[] = [];
    for (const a of arquivos) {
      const { dossie } = await this.obter(tenant, id);
      if (dossie.estado === "arquivado") throw new ErroDocumentos("Dossiê arquivado: reabra para importar.");
      const sugestao = sugerirClassificacao(a.nomeArquivo, dossie.jornada);
      const item = a.item ?? sugestao?.item ?? null;
      let def = CHECKLIST[dossie.jornada].find((i) => i.chave === item);
      let tipo: TipoDocumento | null =
        a.tipo ?? (def && sugestao && def.tipos.includes(sugestao.tipo) ? sugestao.tipo : def?.tipos[0]) ?? null;
      // Sem pista pelo nome: com o leitor de IA ligado, o arquivo entra como "outros" e a IA diz o que é.
      const pelaIa = (!def || !tipo) && !!this.documentos.extrator;
      if ((!def || !tipo) && !pelaIa) {
        resultados.push({
          nomeArquivo: a.nomeArquivo,
          situacao: "sem_classificacao",
          documentoId: null,
          tipo: null,
          item: null,
          mensagem: "Escolha o item do checklist deste arquivo.",
        });
        continue;
      }
      const alvoParte = (d: typeof def) => !!d && d.alvo !== "imovel" && d.alvo !== "negocio";
      const parteDoItem = (d: typeof def) =>
        alvoParte(d)
          ? (dossie.ficha.partes.find((p) => p.id === a.parteId && p.papel === d?.alvo) ??
            dossie.ficha.partes.find((p) => p.papel === d?.alvo) ??
            null)
          : null;
      const escolhida = a.parteId ? dossie.ficha.partes.find((p) => p.id === a.parteId) : undefined;
      const dona =
        parteDoItem(def) ??
        escolhida ??
        dossie.ficha.partes.find((p) => ["proprietario", "comprador", "inquilino"].includes(p.papel)) ??
        dossie.ficha.partes[0];
      if (!dona?.pessoaId) {
        resultados.push({
          nomeArquivo: a.nomeArquivo,
          situacao: "recusado",
          documentoId: null,
          tipo,
          item,
          mensagem: "Cadastre na ficha a parte dona deste documento e salve antes de importar.",
        });
        continue;
      }
      try {
        const coleta = validarColetaDocumento(a.coleta, new Date(this.agoraIso()));
        const r = await this.documentos.enviar(
          tenant,
          autor,
          {
            pessoaId: dona.pessoaId,
            empresaId: dossie.empresaId,
            tipo: tipo ?? "outros",
            nomeArquivo: a.nomeArquivo,
            mime: a.mime,
            coleta,
            processo: { tipo: dossie.jornada.includes("locacao") ? "locacao" : "venda", id: dossie.id },
          },
          a.conteudo,
        );
        const rejeitado = r.documento.estado === "rejeitado";
        let lido = false;
        let falhaLeitura = false;
        if (!rejeitado && this.documentos.extrator && !r.duplicado) {
          const ext = await this.documentos.extrair(tenant, autor, r.documento.id).catch(() => {
            falhaLeitura = true;
            return null;
          });
          lido = !!ext;
          if (ext?.estado === "rejeitado") {
            resultados.push({
              nomeArquivo: a.nomeArquivo,
              situacao: "recusado",
              documentoId: r.documento.id,
              tipo: ext.tipo,
              item: null,
              mensagem: ext.motivoEstado,
            });
            continue;
          }
          if (pelaIa && ext) {
            tipo = ext.tipo === "outros" ? null : ext.tipo;
            const candidatos = CHECKLIST[dossie.jornada].filter((i) => tipo && i.tipos.includes(tipo));
            def =
              candidatos.find(
                (i) =>
                  alvoParte(i) &&
                  (escolhida ? i.alvo === escolhida.papel : dossie.ficha.partes.some((p) => p.papel === i.alvo)),
              ) ??
              candidatos.find((i) => !alvoParte(i)) ??
              candidatos[0];
          }
        }
        if (!def) {
          resultados.push({
            nomeArquivo: a.nomeArquivo,
            situacao: "sem_classificacao",
            documentoId: r.documento.id,
            tipo,
            item: null,
            mensagem: tipo
              ? `A IA leu como ${tipo}, mas esse tipo não está no checklist desta jornada. Vincule pelo item.`
              : "A IA não reconheceu o tipo. Use 'Vincular existente' no item certo.",
          });
          continue;
        }
        const parte = parteDoItem(def);
        await this.vincular(tenant, autor, id, null, {
          documentoId: r.documento.id,
          item: def.chave,
          parteId: alvoParte(def) ? (parte?.id ?? null) : null,
        });
        if (!rejeitado) await this.analisarAutenticidade(tenant, autor, id, r.documento.id).catch(() => null);
        const preenchidos = lido
          ? await this.aplicarPreenchimento(tenant, `${autor} (leitura automática)`, id, null, "vazios").catch(
              () => null,
            )
          : null;
        resultados.push({
          nomeArquivo: a.nomeArquivo,
          situacao: r.duplicado ? "duplicado" : rejeitado ? "recusado" : "importado",
          documentoId: r.documento.id,
          tipo,
          item: def.chave,
          mensagem: rejeitado
            ? r.documento.motivoEstado
            : r.duplicado
              ? "Arquivo já existia na central; foi só vinculado."
              : preenchidos?.aplicados.length
                ? `${preenchidos.aplicados.length} campo(s) da ficha preenchido(s) pela leitura.`
                : falhaLeitura
                  ? "Arquivo salvo. A leitura por IA não foi concluída; confira a rota, orçamento e serviço no Cérebro antes de tentar novamente."
                  : null,
        });
      } catch (e) {
        resultados.push({
          nomeArquivo: a.nomeArquivo,
          situacao: "recusado",
          documentoId: null,
          tipo,
          item,
          mensagem: e instanceof ErroDocumentos ? e.message : "Falha ao importar.",
        });
      }
    }
    return resultados;
  }

  /** Sugestões de preenchimento da ficha a partir dos documentos lidos (com documento e trecho de origem). */
  async preenchimento(tenant: string, id: string) {
    const d = await this.repo.transacao(tenant, (tx) => this.obterTx(tx, id));
    return sugestoesPreenchimento(d, await this.documentosDo(tenant, d));
  }

  /**
   * Aplica sugestões: "vazios" preenche só campos em branco (o que a importação faz sozinha); uma lista de
   * caminhos aplica também os conflitos escolhidos na tela. O histórico guarda só os caminhos.
   */
  async aplicarPreenchimento(
    tenant: string,
    autor: string,
    id: string,
    versaoRegistro: number | null,
    escolha: "vazios" | string[],
  ) {
    const atual = await this.repo.transacao(tenant, (tx) => this.obterTx(tx, id));
    const sugestoes = sugestoesPreenchimento(atual, await this.documentosDo(tenant, atual));
    const alvo =
      escolha === "vazios"
        ? sugestoes.filter((s) => !s.conflito)
        : sugestoes.filter((s) => escolha.includes(s.caminho));
    if (!alvo.length) return { dossie: atual, aplicados: [] as string[] };
    return this.repo.transacao(tenant, async (tx) => {
      const d = await this.paraAlterar(tx, id, versaoRegistro);
      const { ficha, aplicados } = aplicarSugestoes(d.ficha, alvo);
      for (const p of ficha.partes) p.pessoaId ??= randomUUID();
      d.ficha = ficha;
      this.reabrirSeDecidido(d, autor);
      d.historico.push({
        em: this.agoraIso(),
        autor,
        acao: "ficha_preenchida_por_documento",
        campos: aplicados.slice(0, 60),
      });
      await this.gravarTx(tx, d);
      return { dossie: d, aplicados };
    });
  }

  /** Lê o arquivo (versão atual) e guarda os indícios de autenticidade no dossiê. */
  async analisarAutenticidade(tenant: string, autor: string, id: string, documentoId: string) {
    const { dossie } = await this.obter(tenant, id);
    if (!dossie.documentos.some((v) => v.documentoId === documentoId))
      throw new ErroDocumentos("O documento não está neste dossiê.");
    const permissoes = new Set(["*"]);
    const { documento, conteudo } = await this.documentos.abrir(
      tenant,
      `${autor} (dossiê)`,
      permissoes,
      documentoId,
      "baixar",
    );
    const versao = documento.versoes[documento.versoes.length - 1];
    if (!conteudo || !versao) throw new ErroDocumentos("Arquivo indisponível.");
    const analise = analisarAutenticidade(conteudo, versao.mime);
    return this.repo.transacao(tenant, async (tx) => {
      const d = await this.obterTx(tx, id);
      d.autenticidade = d.autenticidade.filter((a) => a.documentoId !== documentoId);
      d.autenticidade.push({ ...analise, documentoId, versaoArquivo: versao.numero, em: this.agoraIso() });
      d.historico.push({
        em: this.agoraIso(),
        autor,
        acao: "autenticidade_analisada",
        detalhe: `${documento.tipo}: ${analise.resultado}`,
      });
      await this.gravarTx(tx, d);
      return d;
    });
  }

  /** Resultado da conferência na fonte oficial, feita por uma pessoa. */
  async registrarConferencia(
    tenant: string,
    autor: string,
    id: string,
    versaoRegistro: number,
    c: { chave: string; situacao: ConferenciaRegistrada["situacao"]; observacao?: string },
  ) {
    const obs = c.observacao?.trim() || null;
    if ((c.situacao === "divergente" || c.situacao === "dispensado") && (!obs || obs.length < 5))
      throw new ErroDocumentos("Descreva o que foi encontrado (ou por que a conferência foi dispensada).");
    return this.repo.transacao(tenant, async (tx) => {
      const d = await this.paraAlterar(tx, id, versaoRegistro);
      const em = this.agoraIso();
      d.conferencias = d.conferencias.filter((x) => x.chave !== c.chave);
      d.conferencias.push({ chave: c.chave, situacao: c.situacao, observacao: obs, por: autor, em });
      this.reabrirSeDecidido(d, autor);
      d.historico.push({
        em,
        autor,
        acao: "conferencia_registrada",
        detalhe: `${c.chave.split(":")[0]}: ${c.situacao}`,
      });
      await this.gravarTx(tx, d);
      return d;
    });
  }

  /** Decisão humana. Verde aprova; amarelo só com ressalvas justificadas; vermelho não aprova. */
  async decidir(
    tenant: string,
    autor: string,
    id: string,
    versaoRegistro: number,
    e: { decisao: DecisaoDossie["decisao"]; justificativa?: string },
  ) {
    const atual = await this.repo.transacao(tenant, (tx) => this.paraAlterar(tx, id, versaoRegistro));
    const parecer = await this.parecer(tenant, atual);
    const justificativa = e.justificativa?.trim() || null;
    if (e.decisao === "aprovado" && !parecer.podeAprovar)
      throw new ErroDocumentos("Só dossiê verde pode ser aprovado sem ressalvas.");
    if (e.decisao === "aprovado_ressalvas") {
      if (!parecer.podeAprovarComRessalvas)
        throw new ErroDocumentos("Dossiê vermelho não pode ser aprovado: resolva os bloqueios primeiro.");
      if (!justificativa || justificativa.length < 20)
        throw new ErroDocumentos("Explique as ressalvas (ao menos 20 caracteres).");
    }
    if (e.decisao === "reprovado" && (!justificativa || justificativa.length < 10))
      throw new ErroDocumentos("Informe o motivo da reprovação.");
    return this.repo.transacao(tenant, async (tx) => {
      const d = await this.paraAlterar(tx, id, versaoRegistro);
      const em = this.agoraIso();
      d.decisao = { decisao: e.decisao, justificativa, semaforoNaDecisao: parecer.semaforo, por: autor, em };
      d.estado = e.decisao;
      d.historico.push({ em, autor, acao: "decidido", detalhe: `${e.decisao} (semáforo ${parecer.semaforo})` });
      await this.gravarTx(tx, d);
      return d;
    });
  }

  /**
   * "Excluir" na tela: o dossiê é arquivado (sai das listas, fica a trilha e pode ser reaberto). Nada é apagado
   * aqui: o descarte de dados pessoais segue a política de retenção da central de documentos.
   */
  async arquivar(tenant: string, autor: string, id: string, versaoRegistro: number, motivo: string) {
    return this.repo.transacao(tenant, async (tx) => {
      const d = await this.paraAlterar(tx, id, versaoRegistro);
      if (motivo.trim().length < 5) throw new ErroDocumentos("Informe o motivo do arquivamento.");
      d.estado = "arquivado";
      d.motivoArquivamento = motivo.trim();
      d.historico.push({ em: this.agoraIso(), autor, acao: "arquivado", detalhe: motivo.trim() });
      await this.gravarTx(tx, d);
      return d;
    });
  }

  async reabrir(tenant: string, autor: string, id: string, versaoRegistro: number) {
    return this.repo.transacao(tenant, async (tx) => {
      const d = await this.obterTx(tx, id);
      if (d.versaoRegistro !== versaoRegistro)
        throw new ErroDocumentos("O dossiê foi alterado por outra pessoa. Recarregue.", "conflito");
      if (d.estado !== "arquivado") throw new ErroDocumentos("Só dossiê arquivado pode ser reaberto.");
      d.estado = "em_analise";
      d.motivoArquivamento = null;
      d.decisao = null;
      d.historico.push({ em: this.agoraIso(), autor, acao: "reaberto" });
      await this.gravarTx(tx, d);
      return d;
    });
  }

  /** Minuta da autorização com os dados da ficha; não sai com dossiê vermelho. */
  async minuta(tenant: string, id: string, imobiliaria: { nome: string; creci: string }) {
    const { dossie, parecer } = await this.obter(tenant, id);
    if (dossie.jornada !== "captacao_venda" && dossie.jornada !== "captacao_locacao")
      throw new ErroDocumentos("A minuta de autorização é das jornadas de captação.");
    if (parecer.semaforo === "vermelho")
      throw new ErroDocumentos("Resolva os bloqueios do dossiê antes de gerar a autorização.");
    return { texto: minutaAutorizacao(dossie, imobiliaria), semaforo: parecer.semaforo };
  }

  async gravarExemplo(tenant: string, d: Dossie) {
    await this.repo.transacao(tenant, (tx) => tx.salvar("dossie", d.id, d.empresaId, d));
  }
}
