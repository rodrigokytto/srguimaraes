import type { RepositorioRegistros, TransacaoRegistros } from "@plataforma/db";
import type { ResumoDocumento } from "@plataforma/mod-documentos";
import { analisarImobiliaria } from "./analise-imobiliaria.ts";
import {
  type AdaptadorBanco,
  ESTADOS_FINAIS_BANCO,
  ESTADOS_PEDIDO_BANCO,
  type EstadoPedidoBanco,
  FINALIDADE_CONSULTA,
  type FonteConsulta,
  type RespostaBanco,
  type TipoConsulta,
} from "./bancos.ts";
import {
  calcularIndicadores,
  type Indicadores,
  type Operacao,
  ROTULO_OPERACAO,
  VAI_AO_BANCO,
  type ValoresDossie,
} from "./calculos.ts";
import { checklistCompleto, type ItemChecklist, montarChecklist, type Papel } from "./checklist.ts";
import { avaliarRegras, REGRAS_PADRAO, type Regra, type ResultadoRegras } from "./regras.ts";
import { gerarUuid as randomUUID } from "./sha256.ts";

/** Erro de regra: mensagem segura para a tela (sem dado pessoal). */
export class ErroCredito extends Error {
  readonly codigo: "regra" | "negado" | "conflito" | "nao_encontrado";
  constructor(mensagem: string, codigo: "regra" | "negado" | "conflito" | "nao_encontrado" = "regra") {
    super(mensagem);
    this.codigo = codigo;
    this.name = "ErroCredito";
  }
}

export const ETAPAS = ["documentos", "analise", "decisao", "banco", "encerrado"] as const;
export type Etapa = (typeof ETAPAS)[number];

export interface Participante {
  pessoaId: string;
  papel: Papel;
  /** Renda bruta mensal informada pelo cliente; a comprovação vem pelos documentos revisados. */
  rendaMensalCentavos: number;
  tipoRenda: "formal" | "autonomo" | "aposentadoria" | "informal";
}
export interface Consulta {
  id: string;
  tipo: TipoConsulta;
  pessoaId: string;
  situacao: "bloqueada_sem_consentimento" | "bloqueada_fonte_desconectada" | "realizada" | "erro";
  fonte: string | null;
  resumo: Record<string, string | number | boolean> | null;
  por: string;
  em: string;
}
export interface Parecer {
  texto: string;
  /** Sempre preliminar e sempre sujeito a aprovação humana: não muda etapa nem decisão. */
  preliminar: true;
  exigeAprovacao: true;
  origem: "ia:parecer_credito";
  solicitadoPor: string;
  em: string;
}
export type ResultadoDecisao = "aprovar" | "recusar" | "devolver";
export interface Voto {
  por: string;
  resultado: ResultadoDecisao;
  motivo: string;
  em: string;
}
export interface Decisao {
  resultado: ResultadoDecisao;
  motivo: string;
  decisores: string[];
  alcada: "simples" | "dupla";
  indicadores: Indicadores;
  regras: ResultadoRegras;
  em: string;
}
export interface RespostaRegistrada extends RespostaBanco {
  /** Atribuição da resposta: sempre o adaptador do banco que respondeu. */
  origem: string;
  em: string;
}
export interface PedidoBanco {
  id: string;
  banco: string;
  protocolo: string;
  estado: EstadoPedidoBanco;
  respostas: RespostaRegistrada[];
  falhas: { em: string; mensagem: string }[];
  enviadoPor: string;
  em: string;
}
export interface Dossie {
  id: string;
  numero: string;
  operacao: Operacao;
  empresaId: string | null;
  titularId: string;
  participantes: Participante[];
  valores: ValoresDossie;
  etapa: Etapa;
  votos: Voto[];
  decisao: Decisao | null;
  consultas: Consulta[];
  parecer: Parecer | null;
  pedidosBanco: PedidoBanco[];
  cancelamento: { motivo: string; por: string; em: string } | null;
  trilha: { em: string; autor: string; acao: string; detalhe?: string }[];
  versaoRegistro: number;
  exemplo?: boolean;
  criadoEm: string;
  atualizadoEm: string;
}

export interface EntradaDossie {
  operacao: Operacao;
  empresaId?: string | null;
  participantes: Participante[];
  valores: ValoresDossie;
}

export type DocumentosDaPessoa = ((pessoaId: string) => Promise<ResumoDocumento[]>) | null;

/** Mensagens ao cliente por etapa: nunca prometem aprovação nem revelam análise interna. */
export const MENSAGEM_CLIENTE: Record<Etapa, string> = {
  documentos: "Estamos aguardando documentos para continuar a análise.",
  analise: "Seu cadastro está em análise pela nossa equipe.",
  decisao: "Seu cadastro está em análise pela nossa equipe.",
  banco: "A proposta foi encaminhada ao banco e aguarda a análise dele. Prazo e resultado dependem do banco.",
  encerrado: "A análise foi concluída. Uma pessoa da nossa equipe vai falar com você.",
};
export const AVISO_CLIENTE =
  "Não há aprovação garantida: a decisão é da equipe de crédito e, no financiamento, do banco.";

export function validarParticipantes(operacao: Operacao, participantes: Participante[]) {
  const titulares = participantes.filter((p) => p.papel === "titular");
  if (titulares.length !== 1) throw new ErroCredito("Informe exatamente um titular.");
  const ids = participantes.map((p) => p.pessoaId);
  if (new Set(ids).size !== ids.length) throw new ErroCredito("A mesma pessoa aparece duas vezes no dossiê.");
  if (operacao !== "locacao_fiador" && participantes.some((p) => p.papel === "fiador"))
    throw new ErroCredito("Fiador só se aplica à locação.");
}

export class ServicoCredito {
  private readonly repo: RepositorioRegistros;
  private readonly agora: () => Date;
  constructor(repo: RepositorioRegistros, agora: () => Date = () => new Date()) {
    this.repo = repo;
    this.agora = agora;
  }
  private iso() {
    return this.agora().toISOString();
  }
  private async obterTx(tx: TransacaoRegistros, id: string) {
    const d = await tx.obter<Dossie>("dossie", id);
    if (!d) throw new ErroCredito("Dossiê não encontrado.", "nao_encontrado");
    return d;
  }
  private async gravarTx(tx: TransacaoRegistros, d: Dossie) {
    d.versaoRegistro += 1;
    d.atualizadoEm = this.iso();
    await tx.salvar("dossie", d.id, d.empresaId, d);
  }
  private alterar(tenant: string, id: string, f: (d: Dossie, tx: TransacaoRegistros) => Promise<void> | void) {
    return this.repo.transacao(tenant, async (tx) => {
      const d = await this.obterTx(tx, id);
      await f(d, tx);
      await this.gravarTx(tx, d);
      return d;
    });
  }

  obter(tenant: string, id: string) {
    return this.repo.transacao(tenant, (tx) => this.obterTx(tx, id));
  }
  /** Dossiês completos em que a pessoa participa (para a ficha de crédito 360). */
  async dossiesDaPessoa(tenant: string, pessoaId: string) {
    const todos = await this.repo.transacao(tenant, (tx) => tx.listar<Dossie>("dossie"));
    return todos.filter((d) => d.participantes.some((p) => p.pessoaId === pessoaId));
  }
  /** Consultas feitas em um mês (AAAA-MM), de todos os dossiês, para o painel de uso das fontes. */
  async consultasDoMes(tenant: string, mes: string) {
    const todos = await this.repo.transacao(tenant, (tx) => tx.listar<Dossie>("dossie"));
    return todos.flatMap((d) => (d.consultas ?? []).filter((c) => c.em.startsWith(mes)));
  }
  async porNumero(tenant: string, numero: string) {
    const todos = await this.repo.transacao(tenant, (tx) => tx.listar<Dossie>("dossie"));
    return todos.find((d) => d.numero === numero) ?? null;
  }
  async listar(tenant: string, filtro: { etapa?: Etapa; pessoaId?: string } = {}) {
    const todos = await this.repo.transacao(tenant, (tx) => tx.listar<Dossie>("dossie"));
    return todos
      .filter(
        (d) =>
          (!filtro.etapa || d.etapa === filtro.etapa) &&
          (!filtro.pessoaId || d.participantes.some((p) => p.pessoaId === filtro.pessoaId)),
      )
      .sort((a, b) => b.atualizadoEm.localeCompare(a.atualizadoEm))
      .map((d) => ({
        id: d.id,
        numero: d.numero,
        empresaId: d.empresaId,
        operacao: d.operacao,
        titularId: d.titularId,
        etapa: d.etapa,
        valorBemCentavos: d.valores.valorBemCentavos,
        aluguelCentavos: d.valores.aluguelCentavos,
        votos: d.votos.length,
        temParecer: !!d.parecer,
        pedidosBanco: d.pedidosBanco.map((p) => ({ banco: p.banco, estado: p.estado })),
        exemplo: !!d.exemplo,
        atualizadoEm: d.atualizadoEm,
      }));
  }

  async criar(tenant: string, autor: string, e: EntradaDossie, exemplo = false, chaveOrigem?: string) {
    validarParticipantes(e.operacao, e.participantes);
    return this.repo.transacao(tenant, async (tx) => {
      const origem = chaveOrigem ? `${e.empresaId}:${chaveOrigem}` : null;
      const anterior = origem ? await tx.obter<{ dossieId: string }>("vinculo_entrada_portal", origem) : null;
      if (anterior) return this.obterTx(tx, anterior.dossieId);

      const agora = this.iso();
      const ano = agora.slice(0, 4);
      const contador = (await tx.obter<{ ultimo: number }>("contador", ano))?.ultimo ?? 0;
      await tx.salvar("contador", ano, null, { ultimo: contador + 1 });
      const d: Dossie = {
        id: randomUUID(),
        numero: `CR-${ano}-${String(contador + 1).padStart(6, "0")}`,
        operacao: e.operacao,
        empresaId: e.empresaId ?? null,
        titularId: e.participantes.find((p) => p.papel === "titular")?.pessoaId ?? "",
        participantes: e.participantes,
        valores: e.valores,
        etapa: "documentos",
        votos: [],
        decisao: null,
        consultas: [],
        parecer: null,
        pedidosBanco: [],
        cancelamento: null,
        trilha: [{ em: agora, autor, acao: "criado", detalhe: ROTULO_OPERACAO[e.operacao] }],
        versaoRegistro: 0,
        ...(exemplo ? { exemplo: true } : {}),
        criadoEm: agora,
        atualizadoEm: agora,
      };
      await this.gravarTx(tx, d);
      if (origem) await tx.salvar("vinculo_entrada_portal", origem, e.empresaId ?? null, { dossieId: d.id });
      return d;
    });
  }

  /** Regras do tenant (ou as padrão). */
  async regras(tenant: string): Promise<{ regras: Regra[]; padrao: boolean }> {
    const r = await this.repo.transacao(tenant, (tx) => tx.obter<{ regras: Regra[] | null }>("config", "regras"));
    return r?.regras ? { regras: r.regras, padrao: false } : { regras: REGRAS_PADRAO, padrao: true };
  }
  async salvarRegras(tenant: string, autor: string, regras: Regra[] | null) {
    // null volta para as regras padrão.
    await this.repo.transacao(tenant, (tx) => tx.salvar("config", "regras", null, { regras, autor, em: this.iso() }));
    return this.regras(tenant);
  }

  /** Checklist (ao vivo, pela central de documentos), indicadores e regras de alçada. */
  async analise(tenant: string, d: Dossie, documentos: DocumentosDaPessoa) {
    const docs: ResumoDocumento[] = [];
    if (documentos) for (const p of d.participantes) docs.push(...(await documentos(p.pessoaId)));
    const checklist: ItemChecklist[] = montarChecklist(d.operacao, d.participantes, docs);
    const indicadores = calcularIndicadores(d.operacao, d.valores, d.participantes);
    const { regras } = await this.regras(tenant);
    const imobiliaria = analisarImobiliaria(d.operacao, d.valores, d.participantes, d.consultas ?? [], indicadores);
    const resultado = avaliarRegras(d.operacao, indicadores, regras);
    // Restrição cadastral, sanção vigente ou PEP: a decisão vai para dupla aprovação, qualquer que seja a nota.
    if (imobiliaria.restricoes.length || imobiliaria.pep) resultado.alcada = "dupla";
    return {
      documentosDisponiveis: !!documentos,
      checklist,
      checklistCompleto: !!documentos && checklistCompleto(checklist),
      indicadores,
      regras: resultado,
      imobiliaria,
    };
  }

  async atualizar(
    tenant: string,
    autor: string,
    a: { id: string; versaoRegistro: number; valores?: ValoresDossie; participantes?: Participante[] },
  ) {
    return this.alterar(tenant, a.id, (d) => {
      if (d.versaoRegistro !== a.versaoRegistro) throw new ErroCredito("O dossiê mudou. Recarregue.", "conflito");
      if (!["documentos", "analise", "decisao"].includes(d.etapa))
        throw new ErroCredito("Dossiê já decidido não pode ser alterado.");
      if (a.participantes) {
        validarParticipantes(d.operacao, a.participantes);
        if (!a.participantes.some((p) => p.papel === "titular" && p.pessoaId === d.titularId))
          throw new ErroCredito("O titular do dossiê não muda; abra outro dossiê.");
        d.participantes = a.participantes;
      }
      if (a.valores) d.valores = a.valores;
      // Mudou valor ou renda: votos anteriores não valem mais.
      if (d.votos.length) {
        d.votos = [];
        d.etapa = "analise";
      }
      d.parecer = null;
      d.trilha.push({ em: this.iso(), autor, acao: "atualizado" });
    });
  }

  async enviarParaAnalise(tenant: string, autor: string, id: string, documentos: DocumentosDaPessoa) {
    const d = await this.obter(tenant, id);
    if (d.etapa !== "documentos") throw new ErroCredito("O dossiê não está na etapa de documentos.");
    const a = await this.analise(tenant, d, documentos);
    if (!a.checklistCompleto)
      throw new ErroCredito("Faltam documentos obrigatórios aprovados na revisão para seguir para análise.");
    return this.alterar(tenant, id, (x) => {
      x.etapa = "analise";
      x.trilha.push({ em: this.iso(), autor, acao: "enviado_para_analise" });
    });
  }

  /**
   * Consulta SCR, birô ou Open Finance: só com consentimento vigente da pessoa consultada em core.consentimentos
   * (SCR e birô: `analise_credito`; Open Finance: `open_finance`). Sem consentimento, a fonte nem é chamada.
   */
  async consultar(
    tenant: string,
    autor: string,
    c: { id: string; tipo: TipoConsulta; pessoaId: string },
    possuiBase: ((pessoaId: string, finalidade: "analise_credito" | "open_finance") => Promise<boolean>) | null,
    fonte: FonteConsulta | null,
  ): Promise<Consulta> {
    const d = await this.obter(tenant, c.id);
    if (!d.participantes.some((p) => p.pessoaId === c.pessoaId))
      throw new ErroCredito("A pessoa consultada precisa estar no dossiê.");
    let consentiu = false;
    try {
      consentiu = possuiBase ? await possuiBase(c.pessoaId, FINALIDADE_CONSULTA[c.tipo]) : false;
    } catch {
      consentiu = false;
    }
    const base = { id: randomUUID(), tipo: c.tipo, pessoaId: c.pessoaId, por: autor, em: this.iso() };
    let consulta: Consulta;
    if (!consentiu) consulta = { ...base, situacao: "bloqueada_sem_consentimento", fonte: null, resumo: null };
    else if (!fonte) consulta = { ...base, situacao: "bloqueada_fonte_desconectada", fonte: null, resumo: null };
    else {
      try {
        const r = await fonte.consultar(tenant, c.pessoaId);
        consulta = { ...base, situacao: "realizada", fonte: fonte.nome, resumo: r.resumo };
      } catch (e) {
        // Erro de regra da fonte (CPF inválido, limite mensal) vai para a tela; erro técnico fica genérico.
        const motivo = e instanceof Error && /^Erro/.test(e.name) ? e.message.slice(0, 200) : null;
        consulta = { ...base, situacao: "erro", fonte: fonte.nome, resumo: motivo ? { motivo } : null };
      }
    }
    await this.alterar(tenant, c.id, (x) => {
      x.consultas.push(consulta);
      x.trilha.push({ em: consulta.em, autor, acao: `consulta_${c.tipo}`, detalhe: consulta.situacao });
    });
    return consulta;
  }

  /**
   * Registra no dossiê uma fonte que a própria pessoa entrega (hoje: relatório SCR do Registrato, que só
   * instituição financeira consulta direto). Exige o mesmo consentimento da consulta e entra na trilha.
   */
  async registrarEntregue(
    tenant: string,
    autor: string,
    c: {
      id: string;
      tipo: TipoConsulta;
      pessoaId: string;
      fonte: string;
      resumo: Record<string, string | number | boolean>;
    },
    possuiBase: ((pessoaId: string, finalidade: "analise_credito" | "open_finance") => Promise<boolean>) | null,
  ): Promise<Consulta> {
    const d = await this.obter(tenant, c.id);
    if (!d.participantes.some((p) => p.pessoaId === c.pessoaId))
      throw new ErroCredito("A pessoa precisa estar no dossiê.");
    let consentiu = false;
    try {
      consentiu = possuiBase ? await possuiBase(c.pessoaId, FINALIDADE_CONSULTA[c.tipo]) : false;
    } catch {
      consentiu = false;
    }
    if (!consentiu) throw new ErroCredito("Sem consentimento de análise de crédito da pessoa: registre antes.");
    const consulta: Consulta = {
      id: randomUUID(),
      tipo: c.tipo,
      pessoaId: c.pessoaId,
      por: autor,
      em: this.iso(),
      situacao: "realizada",
      fonte: c.fonte,
      resumo: c.resumo,
    };
    await this.alterar(tenant, c.id, (x) => {
      x.consultas.push(consulta);
      x.trilha.push({ em: consulta.em, autor, acao: `registro_${c.tipo}`, detalhe: "entregue_pela_pessoa" });
    });
    return consulta;
  }

  /**
   * Parecer preliminar pela IA (rota `parecer_credito`, que exige aprovação). O prompt leva só operação,
   * indicadores, regras e situação do checklist — nenhum nome, CPF ou id. O parecer não muda etapa nem decisão.
   */
  async gerarParecer(
    tenant: string,
    autor: string,
    id: string,
    redigir: ((tenant: string, prompt: string) => Promise<string>) | null,
    documentos: DocumentosDaPessoa,
  ) {
    if (!redigir) throw new ErroCredito("IA de parecer não configurada nesta instalação.");
    const d = await this.obter(tenant, id);
    const a = await this.analise(tenant, d, documentos);
    const pct = (v: number | null) => (v === null ? "não calculado" : `${(v * 100).toFixed(1)}%`);
    const reais = (c: number) => `R$ ${(c / 100).toFixed(2)}`;
    const prompt = [
      `Operação: ${ROTULO_OPERACAO[d.operacao]}.`,
      `Renda composta: ${reais(a.indicadores.rendaCompostaCentavos)} (${d.participantes.length} participante(s)).`,
      `Valor financiado: ${reais(a.indicadores.valorFinanciadoCentavos)}; prazo ${a.indicadores.prazoMeses} meses; sistema ${d.valores.sistema}.`,
      `Parcela inicial: ${reais(a.indicadores.parcelaInicialCentavos)}; comprometimento de renda: ${pct(a.indicadores.comprometimentoRenda)}; LTV: ${pct(a.indicadores.ltv)}.`,
      `Regras disparadas: ${a.regras.disparadas.map((r) => r.descricao).join("; ") || "nenhuma"}.`,
      `Documentos: ${a.checklist.filter((i) => i.situacao === "aprovado").length} de ${a.checklist.length} itens aprovados na revisão.`,
      `Consultas: ${d.consultas.map((c) => `${c.tipo}=${c.situacao}`).join(", ") || "nenhuma"}.`,
      "Redija um parecer PRELIMINAR em português, com pontos de atenção e documentos que faltam. Não decida e não prometa aprovação.",
    ].join("\n");
    const texto = (await redigir(tenant, prompt)).trim().slice(0, 4000);
    return this.alterar(tenant, id, (x) => {
      x.parecer = {
        texto,
        preliminar: true,
        exigeAprovacao: true,
        origem: "ia:parecer_credito",
        solicitadoPor: autor,
        em: this.iso(),
      };
      x.trilha.push({ em: this.iso(), autor, acao: "parecer_ia_preliminar" });
    });
  }

  /**
   * Decisão humana, com motivo. Aprovar exige checklist completo, nenhum impedimento e, na alçada dupla,
   * dois votos de pessoas diferentes. Recusar ou devolver vale com um voto.
   */
  async decidir(
    tenant: string,
    autor: string,
    e: { id: string; versaoRegistro: number; resultado: ResultadoDecisao; motivo: string },
    documentos: DocumentosDaPessoa,
  ) {
    const atual = await this.obter(tenant, e.id);
    const a = await this.analise(tenant, atual, documentos);
    return this.alterar(tenant, e.id, (d) => {
      if (d.versaoRegistro !== e.versaoRegistro) throw new ErroCredito("O dossiê mudou. Recarregue.", "conflito");
      if (d.etapa !== "analise" && d.etapa !== "decisao")
        throw new ErroCredito("O dossiê não está aguardando decisão.");
      const motivo = e.motivo.trim();
      if (motivo.length < 10) throw new ErroCredito("Descreva o motivo da decisão (mínimo 10 caracteres).");
      const agora = this.iso();
      const fechar = (resultado: ResultadoDecisao, decisores: string[]) => {
        d.decisao = {
          resultado,
          motivo,
          decisores,
          alcada: a.regras.alcada,
          indicadores: a.indicadores,
          regras: a.regras,
          em: agora,
        };
        d.votos = [];
        d.etapa =
          resultado === "devolver"
            ? "documentos"
            : resultado === "aprovar" && VAI_AO_BANCO.has(d.operacao)
              ? "banco"
              : "encerrado";
        if (resultado === "devolver") d.decisao = null;
        d.trilha.push({ em: agora, autor, acao: `decisao_${resultado}`, detalhe: motivo });
      };
      if (e.resultado !== "aprovar") return fechar(e.resultado, [autor]);
      if (!a.checklistCompleto) throw new ErroCredito("Faltam documentos obrigatórios aprovados na revisão.");
      if (a.regras.impedimentos.length)
        throw new ErroCredito(`Aprovação impedida pela política: ${a.regras.impedimentos.join("; ")}.`);
      if (a.regras.alcada === "simples") return fechar("aprovar", [autor]);
      const anteriores = d.votos.filter((v) => v.resultado === "aprovar");
      if (anteriores.some((v) => v.por === autor))
        throw new ErroCredito("Alçada dupla: o segundo voto precisa ser de outra pessoa.");
      if (anteriores.length === 0) {
        d.votos.push({ por: autor, resultado: "aprovar", motivo, em: agora });
        d.etapa = "decisao";
        d.trilha.push({ em: agora, autor, acao: "voto_aprovar", detalhe: "aguardando segundo voto (alçada dupla)" });
        return;
      }
      fechar("aprovar", [...anteriores.map((v) => v.por), autor]);
    });
  }

  /** Envia ao banco pelo adaptador. O estado do pedido é o que o banco respondeu — nada é digitado. */
  async enviarAoBanco(tenant: string, autor: string, id: string, banco: AdaptadorBanco, rendaCompostaCentavos: number) {
    const d = await this.obter(tenant, id);
    if (d.etapa !== "banco" || d.decisao?.resultado !== "aprovar")
      throw new ErroCredito("Só dossiê aprovado na decisão interna e que vai ao banco pode ser enviado.");
    const s = banco.situacao();
    if (!s.conectado) throw new ErroCredito(`${banco.nome} desconectado: ${s.motivo ?? ""}`.trim());
    if (d.pedidosBanco.some((p) => p.banco === banco.codigo && !ESTADOS_FINAIS_BANCO.has(p.estado)))
      throw new ErroCredito("Já existe pedido em andamento neste banco.");
    const resposta = await banco.enviar({
      tenantId: tenant,
      dossieId: d.id,
      operacao: d.operacao,
      valores: d.valores,
      rendaCompostaCentavos,
    });
    if (!ESTADOS_PEDIDO_BANCO.includes(resposta.estado) || !resposta.protocolo)
      throw new ErroCredito("Resposta do banco fora do padrão; pedido não registrado.");
    return this.alterar(tenant, id, (x) => {
      const em = this.iso();
      x.pedidosBanco.push({
        id: randomUUID(),
        banco: banco.codigo,
        protocolo: resposta.protocolo,
        estado: resposta.estado,
        respostas: [{ ...resposta, origem: `adaptador:${banco.codigo}`, em }],
        falhas: [],
        enviadoPor: autor,
        em,
      });
      x.trilha.push({ em, autor, acao: "enviado_banco", detalhe: banco.codigo });
    });
  }

  async atualizarPedido(tenant: string, id: string, pedidoId: string, banco: AdaptadorBanco) {
    const d = await this.obter(tenant, id);
    const p = d.pedidosBanco.find((x) => x.id === pedidoId && x.banco === banco.codigo);
    if (!p) throw new ErroCredito("Pedido não encontrado.", "nao_encontrado");
    let resposta: RespostaBanco | null = null;
    let falha: string | null = null;
    try {
      resposta = await banco.consultar(p.protocolo);
      if (!ESTADOS_PEDIDO_BANCO.includes(resposta.estado) || resposta.protocolo !== p.protocolo)
        [resposta, falha] = [null, "Resposta do banco fora do padrão."];
    } catch (e) {
      falha = (e as Error).message.slice(0, 200);
    }
    return this.alterar(tenant, id, (x) => {
      const ped = x.pedidosBanco.find((y) => y.id === pedidoId) as PedidoBanco;
      const em = this.iso();
      if (!resposta) {
        // Falha de comunicação não muda o estado: o estado é sempre a última resposta do banco.
        ped.falhas.push({ em, mensagem: falha ?? "falha" });
        return;
      }
      ped.estado = resposta.estado;
      ped.respostas.push({ ...resposta, origem: `adaptador:${banco.codigo}`, em });
      if (x.pedidosBanco.every((y) => ESTADOS_FINAIS_BANCO.has(y.estado))) x.etapa = "encerrado";
      x.trilha.push({ em, autor: `banco:${banco.codigo}`, acao: "resposta_banco", detalhe: resposta.estado });
    });
  }

  async cancelar(tenant: string, autor: string, id: string, motivo: string) {
    return this.alterar(tenant, id, (d) => {
      if (d.etapa === "encerrado") throw new ErroCredito("Dossiê já encerrado.");
      d.cancelamento = { motivo: motivo.trim(), por: autor, em: this.iso() };
      d.etapa = "encerrado";
      d.trilha.push({ em: this.iso(), autor, acao: "cancelado", detalhe: motivo.trim() });
    });
  }
}
