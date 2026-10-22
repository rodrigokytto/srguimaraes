/** Casos de uso do Cliente 360 sobre o repositório (memória ou Postgres). */
import { createHash, randomUUID } from "node:crypto";
import { normalizarDocumento } from "@plataforma/mod-pessoas";
import { z } from "zod";
import {
  CANAIS,
  type Consentimento,
  ErroC360,
  type EventoLinhaDoTempo,
  type EventoUnificacao,
  FINALIDADES,
  garantirSemReceita,
  type Identidade,
  type JulgamentoPar,
  PAPEIS,
  type Pessoa,
  type RegistroFonte,
  TIPOS_FONTE,
  type TIPOS_RELACIONAMENTO,
} from "./dominio.ts";
import { calcularChaves, foneticaNome, normalizarEmailC360, normalizarTelefone } from "./normalizacao.ts";
import { exibir } from "./privacidade.ts";
import type { RepositorioC360, TransacaoC360 } from "./repositorio.ts";
import {
  calcularFatos,
  calcularRfm,
  type EmpresaGrupo,
  proximasAcoes,
  segmentosDaPessoa,
  situacaoConsentimentos,
  validarRegra,
} from "./scores.ts";
import {
  agrupar,
  type ConflitoUnificacao,
  chavePar,
  julgamentosEfetivos,
  julgarAutomaticamente,
  LIMIAR_REVISAR,
  pontuarPar,
} from "./unificacao.ts";

const uuid = z.string().uuid();
const dataIso = z.string().regex(/^\d{4}-\d{2}-\d{2}$/);
const texto = (max: number) => z.string().trim().max(max);

const reciboEntrada = z.object({
  versaoTexto: texto(40).min(1),
  /** Texto exibido ao titular: guardamos só o hash. */
  texto: texto(5000).min(10).optional(),
  hashTexto: z
    .string()
    .regex(/^[0-9a-f]{64}$/)
    .optional(),
  origem: texto(120).min(2),
  coletadoEm: z.string().datetime({ offset: true }).optional(),
});

export const consentimentoEntrada = z.object({
  finalidade: z.enum(FINALIDADES),
  canal: z.enum(CANAIS),
  status: z.enum(["concedido", "revogado"]),
  recibo: reciboEntrada,
});

export const registroEntrada = z.object({
  empresaId: uuid,
  sistema: texto(60).min(2),
  idExterno: texto(120).min(1),
  tipoFonte: z.enum(TIPOS_FONTE as [string, ...string[]]),
  nome: texto(200),
  documento: texto(30).nullish(),
  nascimento: dataIso.nullish(),
  emails: z.array(texto(200)).max(10).default([]),
  telefones: z.array(texto(30)).max(10).default([]),
  endereco: texto(300).nullish(),
  papel: z.enum(PAPEIS).optional(),
  consentimentos: z.array(consentimentoEntrada).max(20).default([]),
});
export type EntradaRegistro = z.input<typeof registroEntrada>;

const tracos = z
  .object({
    nome: texto(200).optional(),
    email: texto(200).optional(),
    telefone: texto(30).optional(),
    documento: texto(30).optional(),
    nascimento: dataIso.optional(),
    endereco: texto(300).optional(),
  })
  .strict();
const referencia = { empresaId: uuid, sistema: texto(60).min(2), idExterno: texto(120).min(1) };
export const eventoEntrada = z.discriminatedUnion("contrato", [
  z.object({
    contrato: z.literal("identify"),
    ...referencia,
    tipoFonte: z.enum(TIPOS_FONTE as [string, ...string[]]).default("lead_site"),
    tracos,
    em: z.string().datetime({ offset: true }).optional(),
  }),
  z.object({
    contrato: z.literal("track"),
    ...referencia,
    tipo: z.string().regex(/^[a-z][a-z0-9_.]{2,60}$/),
    titulo: texto(200).min(2),
    propriedades: z.record(z.string(), z.unknown()).default({}),
    valorCentavos: z.number().int().min(0).max(1_000_000_000_00).nullish(),
    em: z.string().datetime({ offset: true }).optional(),
  }),
  z.object({
    contrato: z.literal("alias"),
    empresaId: uuid,
    sistema: texto(60).min(2),
    /** Identificador anônimo do visitante (cookie do site). */
    anonimoId: texto(120).min(1),
    idExterno: texto(120).min(1),
    em: z.string().datetime({ offset: true }).optional(),
  }),
]);
export type EntradaEvento = z.input<typeof eventoEntrada>;

export interface ResumoUnificacao {
  registros: number;
  pessoasAtivas: number;
  julgamentosNovos: number;
  unioes: number;
  separacoes: number;
  reatribuicoes: number;
  conflitos: ConflitoUnificacao[];
  paraRevisar: number;
}

const FORCA_FONTE_VERIFICADA = new Set(["cadastro_verificado", "contrato"]);

function identidadesDe(r: RegistroFonte): Identidade[] {
  const verificada = FORCA_FONTE_VERIFICADA.has(r.tipoFonte);
  const lista: Identidade[] = [];
  if (r.chaves.documento)
    lista.push({ registroId: r.id, tipo: "documento", valor: r.chaves.documento, forca: "forte", verificada });
  for (const e of r.chaves.emails)
    lista.push({ registroId: r.id, tipo: "email", valor: e, forca: "forte", verificada });
  for (const e of r.chaves.emailsDescartaveis)
    lista.push({ registroId: r.id, tipo: "email", valor: e, forca: "fraca", verificada: false });
  for (const t of r.chaves.telefones)
    lista.push({
      registroId: r.id,
      tipo: "telefone",
      valor: t,
      forca: r.chaves.celulares.includes(t) ? "media" : "fraca",
      verificada,
    });
  return lista;
}

export interface ConfigServicoC360 {
  repositorio: RepositorioC360;
  empresas: (tenantId: string) => Promise<EmpresaGrupo[]>;
  agora?: () => Date;
  gerarId?: () => string;
}

export class ServicoC360 {
  readonly repo: RepositorioC360;
  private readonly agora: () => Date;
  private readonly gerarId: () => string;
  private readonly empresas: (tenantId: string) => Promise<EmpresaGrupo[]>;

  constructor(config: ConfigServicoC360) {
    this.repo = config.repositorio;
    this.agora = config.agora ?? (() => new Date());
    this.gerarId = config.gerarId ?? randomUUID;
    this.empresas = config.empresas;
  }

  private agoraIso() {
    return this.agora().toISOString();
  }

  private async gravarRegistro(tx: TransacaoC360, e: z.output<typeof registroEntrada>, autor: string, em: string) {
    garantirSemReceita("registro", e);
    const existente = await tx.registroPorChaveExterna(e.empresaId, e.sistema, e.idExterno);
    const id = existente?.id ?? this.gerarId();
    const base = {
      nome: e.nome,
      documento: e.documento ?? null,
      nascimento: e.nascimento ?? null,
      emails: e.emails,
      telefones: e.telefones,
      endereco: e.endereco ?? null,
    };
    const r: RegistroFonte = {
      id,
      empresaId: e.empresaId,
      sistema: e.sistema,
      idExterno: e.idExterno,
      tipoFonte: e.tipoFonte as RegistroFonte["tipoFonte"],
      ...base,
      chaves: calcularChaves(base),
      pessoaId: existente?.pessoaId ?? null,
      recebidoEm: existente?.recebidoEm ?? em,
      atualizadoEm: em,
    };
    await tx.salvarRegistro(r, identidadesDe(r));
    if (e.papel) await tx.salvarVinculo({ registroId: id, empresaId: e.empresaId, papel: e.papel, desde: em });
    for (const c of e.consentimentos) await tx.adicionarConsentimento(this.montarConsentimento(r, c, autor, em));
    return { registro: r, novo: !existente };
  }

  private montarConsentimento(
    r: RegistroFonte,
    c: z.output<typeof consentimentoEntrada>,
    autor: string,
    em: string,
  ): Consentimento {
    const hash = c.recibo.texto ? createHash("sha256").update(c.recibo.texto).digest("hex") : c.recibo.hashTexto;
    if (!hash) throw new ErroC360("O recibo precisa do texto apresentado ou do hash dele.");
    return {
      id: this.gerarId(),
      registroId: r.id,
      empresaId: r.empresaId,
      finalidade: c.finalidade,
      canal: c.canal,
      status: c.status,
      recibo: {
        versaoTexto: c.recibo.versaoTexto,
        hashTexto: hash,
        origem: c.recibo.origem,
        coletadoEm: c.recibo.coletadoEm ?? em,
        coletadoPor: autor,
      },
      em,
    };
  }

  private async validarEmpresas(tenantId: string, ids: string[]) {
    const permitidas = new Set((await this.empresas(tenantId)).map((e) => e.id));
    if (ids.some((id) => !permitidas.has(id))) throw new ErroC360("Empresa não disponível para este tenant.");
  }

  /** Importa cadastros brutos (upsert pela chave externa). Não unifica: rode `unificar` em seguida. */
  async importar(tenantId: string, autor: string, entradas: EntradaRegistro[]) {
    const lista = entradas.map((e) => registroEntrada.parse(e));
    await this.validarEmpresas(
      tenantId,
      lista.map((e) => e.empresaId),
    );
    const em = this.agoraIso();
    return this.repo.transacao(tenantId, async (tx) => {
      let novos = 0;
      const ids: string[] = [];
      for (const e of lista) {
        const r = await this.gravarRegistro(tx, e, autor, em);
        if (r.novo) novos++;
        ids.push(r.registro.id);
      }
      return { novos, atualizados: lista.length - novos, ids };
    });
  }

  /** Contrato identify/track/alias (mesmo formato do analytics dos sites). */
  async registrarEvento(tenantId: string, autor: string, entrada: EntradaEvento) {
    const e = eventoEntrada.parse(entrada);
    await this.validarEmpresas(tenantId, [e.empresaId]);
    const em = e.em ? new Date(e.em).toISOString() : this.agoraIso();
    return this.repo.transacao(tenantId, async (tx) => {
      const garantirVisitante = async (idExterno: string) => {
        const r = await tx.registroPorChaveExterna(e.empresaId, e.sistema, idExterno);
        if (r) return r;
        return (
          await this.gravarRegistro(
            tx,
            registroEntrada.parse({
              empresaId: e.empresaId,
              sistema: e.sistema,
              idExterno,
              tipoFonte: "visitante",
              nome: "",
            }),
            autor,
            em,
          )
        ).registro;
      };
      if (e.contrato === "identify") {
        garantirSemReceita("identify", e.tracos);
        const atual = await tx.registroPorChaveExterna(e.empresaId, e.sistema, e.idExterno);
        const t = e.tracos;
        const { registro } = await this.gravarRegistro(
          tx,
          registroEntrada.parse({
            empresaId: e.empresaId,
            sistema: e.sistema,
            idExterno: e.idExterno,
            tipoFonte: atual && atual.tipoFonte !== "visitante" ? atual.tipoFonte : e.tipoFonte,
            nome: t.nome ?? atual?.nome ?? "",
            documento: t.documento ?? atual?.documento,
            nascimento: t.nascimento ?? atual?.nascimento,
            emails: [...new Set([...(atual?.emails ?? []), ...(t.email ? [t.email] : [])])],
            telefones: [...new Set([...(atual?.telefones ?? []), ...(t.telefone ? [t.telefone] : [])])],
            endereco: t.endereco ?? atual?.endereco,
          }),
          autor,
          em,
        );
        const ev = this.evento(
          registro,
          "identify",
          `${e.sistema}.identificado`,
          `Cadastro atualizado em ${e.sistema}`,
          {},
          null,
          em,
        );
        await tx.adicionarEvento(ev);
        return { registroId: registro.id, eventoId: ev.id };
      }
      if (e.contrato === "track") {
        garantirSemReceita(e.tipo, e.propriedades);
        const r = await garantirVisitante(e.idExterno);
        const ev = this.evento(r, "track", e.tipo, e.titulo, e.propriedades, e.valorCentavos ?? null, em);
        await tx.adicionarEvento(ev);
        return { registroId: r.id, eventoId: ev.id };
      }
      // alias: o visitante anônimo passa a ser a mesma pessoa do cadastro identificado.
      const anonimo = await garantirVisitante(e.anonimoId);
      const conhecido = await tx.registroPorChaveExterna(e.empresaId, e.sistema, e.idExterno);
      if (!conhecido) throw new ErroC360("Cadastro identificado não encontrado para o alias.");
      if (anonimo.id === conhecido.id) throw new ErroC360("Alias aponta para o próprio registro.");
      const [a, b] = anonimo.id < conhecido.id ? [anonimo.id, conhecido.id] : [conhecido.id, anonimo.id];
      await tx.adicionarJulgamentos([
        {
          id: this.gerarId(),
          registroA: a,
          registroB: b,
          decisao: "mesma",
          origem: "regra",
          probabilidade: null,
          motivo: "Visitante do site identificado (alias)",
          autor,
          em,
        },
      ]);
      const ev = this.evento(anonimo, "alias", `${e.sistema}.alias`, "Visitante identificado no site", {}, null, em);
      await tx.adicionarEvento(ev);
      return { registroId: anonimo.id, eventoId: ev.id };
    });
  }

  private evento(
    r: RegistroFonte,
    contrato: EventoLinhaDoTempo["contrato"],
    tipo: string,
    titulo: string,
    propriedades: Record<string, unknown>,
    valorCentavos: number | null,
    em: string,
  ): EventoLinhaDoTempo {
    return {
      id: this.gerarId(),
      registroId: r.id,
      empresaId: r.empresaId,
      contrato,
      tipo,
      titulo,
      propriedades,
      valorCentavos,
      em,
    };
  }

  /** Julga os pares, agrupa e grava pessoas, atribuições e eventos de unificação. */
  async unificar(tenantId: string, autor: string, motivo?: string): Promise<ResumoUnificacao> {
    return this.repo.transacao(tenantId, (tx) => this.unificarEm(tx, autor, motivo));
  }

  private async unificarEm(tx: TransacaoC360, autor: string, motivo?: string): Promise<ResumoUnificacao> {
    const agora = this.agoraIso();
    const registros = await tx.listarRegistros();
    const existentes = await tx.listarJulgamentos();
    const novos = julgarAutomaticamente(registros, existentes, this.gerarId, agora);
    if (novos.length) await tx.adicionarJulgamentos(novos);
    const julgamentos = [...existentes, ...novos];
    const pessoas = await tx.listarPessoas();
    const r = agrupar({ registros, julgamentos, pessoas, gerarId: this.gerarId, agora, autor, motivo });
    // Ativas antes das atribuições (chave estrangeira), unificadas/aposentadas depois.
    for (const p of r.pessoas.filter((x) => x.status === "ativa")) await tx.salvarPessoa(p);
    for (const reg of registros) {
      const destino = r.atribuicoes.get(reg.id);
      if (destino && destino !== reg.pessoaId) await tx.atribuirPessoa(reg.id, destino);
    }
    for (const p of r.pessoas.filter((x) => x.status !== "ativa")) await tx.salvarPessoa(p);
    if (r.eventos.length) await tx.adicionarEventosUnificacao(r.eventos);
    const ativas = new Set(r.atribuicoes.values());
    return {
      registros: registros.length,
      pessoasAtivas: ativas.size,
      julgamentosNovos: novos.length,
      unioes: r.eventos.filter((e) => e.tipo === "unir").length,
      separacoes: r.eventos.filter((e) => e.tipo === "separar").length,
      reatribuicoes: r.eventos.filter((e) => e.tipo === "reatribuir").length,
      conflitos: r.conflitos,
      paraRevisar: this.paresIncertos(julgamentos, r.atribuicoes).length,
    };
  }

  private paresIncertos(julgamentos: JulgamentoPar[], atribuicoes: Map<string, string>) {
    return [...julgamentosEfetivos(julgamentos).values()]
      .filter((j) => j.decisao === "incerto" && (j.origem !== "modelo" || (j.probabilidade ?? 0) >= LIMIAR_REVISAR))
      .filter((j) => {
        const a = atribuicoes.get(j.registroA);
        const b = atribuicoes.get(j.registroB);
        return a && b && a !== b;
      })
      .sort(
        (a, b) =>
          Number(a.origem === "humano") - Number(b.origem === "humano") ||
          (b.probabilidade ?? 0) - (a.probabilidade ?? 0),
      );
  }

  /** Decisão humana sobre um par: "mesma", "nao_e" ou "pular" (adiado, vai para o fim da fila). */
  async julgar(
    tenantId: string,
    autor: string,
    entrada: { registroA: string; registroB: string; decisao: "mesma" | "nao_e" | "pular"; motivo: string },
  ) {
    if (entrada.registroA === entrada.registroB) throw new ErroC360("Escolha dois registros diferentes.");
    return this.repo.transacao(tenantId, async (tx) => {
      const [a, b] = await Promise.all([tx.obterRegistro(entrada.registroA), tx.obterRegistro(entrada.registroB)]);
      if (!a || !b) throw new ErroC360("Registro não encontrado.");
      const [ra, rb] = a.id < b.id ? [a.id, b.id] : [b.id, a.id];
      const decisao = entrada.decisao === "pular" ? "incerto" : entrada.decisao;
      await tx.adicionarJulgamentos([
        {
          id: this.gerarId(),
          registroA: ra,
          registroB: rb,
          decisao,
          origem: "humano",
          probabilidade: null,
          motivo: entrada.decisao === "pular" ? `Adiado: ${entrada.motivo}` : entrada.motivo,
          autor,
          em: this.agoraIso(),
        },
      ]);
      return this.unificarEm(tx, autor, `Revisão humana: ${entrada.motivo}`);
    });
  }

  /** Julgamentos vindos do job do splink (fora deste serviço), já com a probabilidade do par. */
  async importarSplink(
    tenantId: string,
    autor: string,
    pares: Array<{ registroA: string; registroB: string; probabilidade: number }>,
  ) {
    const em = this.agoraIso();
    return this.repo.transacao(tenantId, async (tx) => {
      const julgamentos: JulgamentoPar[] = [];
      for (const p of pares) {
        if (p.registroA === p.registroB) continue;
        const [a, b] = p.registroA < p.registroB ? [p.registroA, p.registroB] : [p.registroB, p.registroA];
        if (!(await tx.obterRegistro(a)) || !(await tx.obterRegistro(b))) continue;
        julgamentos.push({
          id: this.gerarId(),
          registroA: a,
          registroB: b,
          decisao: p.probabilidade >= LIMIAR_REVISAR ? "incerto" : "nao_e",
          origem: "splink",
          probabilidade: Math.round(p.probabilidade * 1000) / 1000,
          motivo: "Modelo probabilístico (splink)",
          autor,
          em,
        });
      }
      await tx.adicionarJulgamentos(julgamentos);
      return { importados: julgamentos.length, resumo: await this.unificarEm(tx, autor, "Julgamentos do splink") };
    });
  }

  /**
   * Desfaz uma união/reatribuição: os pares "mesma" que ligam os dois lados viram "não é" humano
   * (o primeiro é o causador registrado no evento) e a unificação roda de novo. Linha do tempo,
   * vínculos, consentimentos e relacionamentos seguem os registros.
   */
  async desfazer(tenantId: string, autor: string, eventoId: string, motivo: string) {
    return this.repo.transacao(tenantId, async (tx) => {
      const ev = await tx.obterEventoUnificacao(eventoId);
      if (!ev) throw new ErroC360("Evento de unificação não encontrado.");
      if (ev.tipo === "separar")
        throw new ErroC360("Separação não se desfaz por aqui: julgue o par como a mesma pessoa.");
      const ladoA = new Set(ev.registros);
      const atuais = await tx.registrosDaPessoa(ev.pessoaId);
      const ainda = atuais.filter((r) => ladoA.has(r.id));
      if (!ainda.length) throw new ErroC360("Esta união já foi desfeita ou os registros mudaram de pessoa.");
      const ladoB = atuais.filter((r) => !ladoA.has(r.id)).map((r) => r.id);
      const efetivos = julgamentosEfetivos(await tx.listarJulgamentos());
      const cruzando = [...efetivos.values()].filter(
        (j) =>
          j.decisao === "mesma" &&
          ((ladoA.has(j.registroA) && ladoB.includes(j.registroB)) ||
            (ladoA.has(j.registroB) && ladoB.includes(j.registroA))),
      );
      const causador = ev.julgamentos.map((id) => [...efetivos.values()].find((j) => j.id === id)).find(Boolean);
      const pares = new Map<string, [string, string]>();
      if (causador)
        pares.set(chavePar(causador.registroA, causador.registroB), [causador.registroA, causador.registroB]);
      for (const j of cruzando) pares.set(chavePar(j.registroA, j.registroB), [j.registroA, j.registroB]);
      if (!pares.size) {
        const a = ainda[0] as RegistroFonte;
        const b = ladoB[0];
        if (!b) throw new ErroC360("Não há outro lado para separar.");
        pares.set(chavePar(a.id, b), a.id < b ? [a.id, b] : [b, a.id]);
      }
      const em = this.agoraIso();
      await tx.adicionarJulgamentos(
        [...pares.values()].map(([a, b]) => ({
          id: this.gerarId(),
          registroA: a,
          registroB: b,
          decisao: "nao_e" as const,
          origem: "humano" as const,
          probabilidade: null,
          motivo: `Desfeito: ${motivo}`,
          autor,
          em,
        })),
      );
      return this.unificarEm(tx, autor, `Desfeito: ${motivo}`);
    });
  }

  async registrarConsentimento(
    tenantId: string,
    autor: string,
    registroId: string,
    entrada: z.input<typeof consentimentoEntrada>,
  ) {
    const c = consentimentoEntrada.parse(entrada);
    return this.repo.transacao(tenantId, async (tx) => {
      const r = await tx.obterRegistro(registroId);
      if (!r) throw new ErroC360("Registro não encontrado.");
      const novo = this.montarConsentimento(r, c, autor, this.agoraIso());
      await tx.adicionarConsentimento(novo);
      return novo;
    });
  }

  /** Revoga em todos os registros da pessoa naquela empresa/finalidade/canal (nunca nas outras empresas). */
  async revogarConsentimento(
    tenantId: string,
    autor: string,
    entrada: {
      pessoaId: string;
      empresaId: string;
      finalidade: Consentimento["finalidade"];
      canal: Consentimento["canal"];
      origem: string;
    },
  ) {
    return this.repo.transacao(tenantId, async (tx) => {
      const regs = (await tx.registrosDaPessoa(entrada.pessoaId)).filter((r) => r.empresaId === entrada.empresaId);
      if (!regs.length) throw new ErroC360("A pessoa não tem cadastro nessa empresa.");
      const em = this.agoraIso();
      for (const r of regs)
        await tx.adicionarConsentimento(
          this.montarConsentimento(
            r,
            {
              finalidade: entrada.finalidade,
              canal: entrada.canal,
              status: "revogado",
              recibo: {
                versaoTexto: "revogacao",
                hashTexto: createHash("sha256").update("revogacao").digest("hex"),
                origem: entrada.origem,
              },
            },
            autor,
            em,
          ),
        );
      return { revogados: regs.length };
    });
  }

  async registrarRelacionamento(
    tenantId: string,
    entrada: {
      registroOrigem: string;
      registroDestino: string;
      tipo: (typeof TIPOS_RELACIONAMENTO)[number];
      fonte: string;
    },
  ) {
    return this.repo.transacao(tenantId, async (tx) => {
      if (entrada.registroOrigem === entrada.registroDestino)
        throw new ErroC360("Relacionamento precisa de duas pessoas.");
      if (!(await tx.obterRegistro(entrada.registroOrigem)) || !(await tx.obterRegistro(entrada.registroDestino)))
        throw new ErroC360("Registro não encontrado.");
      const r = { id: this.gerarId(), ...entrada, em: this.agoraIso() };
      await tx.salvarRelacionamento(r);
      return r;
    });
  }

  async salvarSegmento(
    tenantId: string,
    autor: string,
    entrada: { id?: string; nome: string; descricao: string; regra: unknown },
  ) {
    const erro = validarRegra(entrada.regra);
    if (erro) throw new ErroC360(erro);
    return this.repo.transacao(tenantId, async (tx) => {
      const s = {
        id: entrada.id ?? this.gerarId(),
        nome: entrada.nome,
        descricao: entrada.descricao,
        regra: entrada.regra,
        autor,
        atualizadoEm: this.agoraIso(),
      };
      await tx.salvarSegmento(s);
      return s;
    });
  }

  listarSegmentos(tenantId: string) {
    return this.repo.transacao(tenantId, (tx) => tx.listarSegmentos());
  }

  private async contexto(tx: TransacaoC360, tenantId: string, p: Pessoa) {
    const registros = await tx.registrosDaPessoa(p.id);
    const ids = registros.map((r) => r.id);
    const [vinculos, consentimentos, eventos, empresas] = await Promise.all([
      tx.vinculosDosRegistros(ids),
      tx.consentimentosDosRegistros(ids),
      tx.linhaDoTempo(p.id, null, 1000),
      this.empresas(tenantId),
    ]);
    const situacao = situacaoConsentimentos(consentimentos);
    const fatos = calcularFatos({
      vinculos,
      eventos,
      consentimentos: situacao,
      qualidade: p.qualidade,
      temDocumento: !!p.consolidado.documento,
      temEmail: p.consolidado.emails.length > 0,
      temTelefone: p.consolidado.telefones.length > 0,
      empresas,
      agora: this.agora(),
    });
    // Empresa com cadastro também conta, mesmo sem vínculo ou evento.
    for (const r of registros) if (!fatos.empresas.includes(r.empresaId)) fatos.empresas.push(r.empresaId);
    return { registros, vinculos, consentimentos, situacao, eventos, empresas, fatos };
  }

  private faltando(p: Pessoa): string[] {
    const f: string[] = [];
    if (!p.consolidado.documento) f.push("CPF/CNPJ");
    if (!p.consolidado.emails.length) f.push("e-mail");
    if (!p.consolidado.telefones.length) f.push("telefone");
    if (!p.consolidado.nascimento) f.push("data de nascimento");
    if (!p.consolidado.endereco) f.push("endereço");
    return f;
  }

  /** Recalcula RFM e próximas ações (de uma pessoa ou de todas as ativas). */
  async recalcularScores(tenantId: string, pessoaId?: string) {
    return this.repo.transacao(tenantId, async (tx) => {
      const alvo = pessoaId
        ? [await tx.obterPessoa(pessoaId)].filter((p): p is Pessoa => !!p && p.status === "ativa")
        : (await tx.listarPessoas()).filter((p) => p.status === "ativa");
      for (const p of alvo) {
        const c = await this.contexto(tx, tenantId, p);
        const agora = this.agora();
        await tx.substituirScores(p.id, [
          calcularRfm(p.id, c.eventos, c.empresas, agora),
          ...proximasAcoes({
            pessoaId: p.id,
            fatos: c.fatos,
            eventos: c.eventos,
            consentimentos: c.situacao,
            faltando: this.faltando(p),
            empresas: c.empresas,
            agora,
          }),
        ]);
      }
      return { recalculadas: alvo.length };
    });
  }

  /** Busca por CPF/CNPJ, telefone, e-mail ou nome (fonética). Devolve pessoas ativas. */
  async buscar(tenantId: string, termo: string, podeVer: boolean) {
    const t = termo.trim();
    return this.repo.transacao(tenantId, async (tx) => {
      const doc = normalizarDocumento(t);
      const email = t.includes("@") ? normalizarEmailC360(t)?.email : undefined;
      const tel = !doc && /\d{8,}/.test(t.replace(/\D/g, "")) ? normalizarTelefone(t)?.e164 : undefined;
      const fon = !doc && !email && !tel ? foneticaNome(t) : "";
      const limite = 40;
      const regs = t
        ? await tx.buscarRegistros({
            documento: doc?.documento,
            email,
            telefone: tel,
            fonetica: fon || undefined,
            nomeContem: fon ? t.toLowerCase() : undefined,
            limite,
          })
        : (await tx.listarRegistros()).slice(-limite);
      const ids = [...new Set(regs.map((r) => r.pessoaId).filter((x): x is string => !!x))];
      const empresas = await this.empresas(tenantId);
      const nomeEmpresa = (id: string) => empresas.find((e) => e.id === id)?.nome ?? `Empresa ${id.slice(0, 8)}`;
      const saida = [];
      for (const id of ids.slice(0, 20)) {
        const p = await tx.obterPessoa(id);
        if (p?.status !== "ativa") continue;
        const seus = await tx.registrosDaPessoa(id);
        saida.push({
          id: p.id,
          nome: p.consolidado.nome?.valor || "Visitante sem nome",
          documento: p.consolidado.documento ? exibir("documento", p.consolidado.documento.valor, podeVer) : null,
          empresas: [...new Set(seus.map((r) => r.empresaId))].map(nomeEmpresa),
          registros: seus.length,
          qualidade: p.qualidade,
          atualizadaEm: p.atualizadaEm,
        });
      }
      return saida.sort((a, b) => b.atualizadaEm.localeCompare(a.atualizadaEm));
    });
  }

  /** Fila de revisão: pares "incerto" entre pessoas diferentes, lado a lado. */
  async filaRevisao(tenantId: string, podeVer: boolean, limite = 20) {
    return this.repo.transacao(tenantId, async (tx) => {
      const registros = await tx.listarRegistros();
      const porId = new Map(registros.map((r) => [r.id, r]));
      const atrib = new Map(registros.filter((r) => r.pessoaId).map((r) => [r.id, r.pessoaId as string]));
      const empresas = await this.empresas(tenantId);
      // Um par por dupla de pessoas: decidir um já resolve os outros registros das mesmas duas pessoas.
      const vistos = new Set<string>();
      const pares = this.paresIncertos(await tx.listarJulgamentos(), atrib)
        .filter((j) => {
          const k = chavePar(atrib.get(j.registroA) as string, atrib.get(j.registroB) as string);
          if (vistos.has(k)) return false;
          vistos.add(k);
          return true;
        })
        .slice(0, limite);
      return pares.map((j) => {
        const a = porId.get(j.registroA) as RegistroFonte;
        const b = porId.get(j.registroB) as RegistroFonte;
        return {
          julgamentoId: j.id,
          probabilidade: j.probabilidade,
          origem: j.origem,
          adiado: j.origem === "humano",
          fatores: pontuarPar(a, b).fatores,
          motivo: j.motivo,
          lados: [a, b].map((r) => this.lado(r, empresas, podeVer)),
        };
      });
    });
  }

  private lado(r: RegistroFonte, empresas: EmpresaGrupo[], podeVer: boolean) {
    return {
      registroId: r.id,
      pessoaId: r.pessoaId,
      empresa: empresas.find((e) => e.id === r.empresaId)?.nome ?? `Empresa ${r.empresaId.slice(0, 8)}`,
      sistema: r.sistema,
      tipoFonte: r.tipoFonte,
      nome: r.nome || "Visitante sem nome",
      documento: r.chaves.documento ? exibir("documento", r.chaves.documento, podeVer) : null,
      nascimento: r.chaves.nascimento,
      emails: r.chaves.emails.map((e) => exibir("email", e, podeVer)),
      telefones: r.chaves.telefones.map((t) => exibir("telefone", t, podeVer)),
      endereco: r.endereco
        ? podeVer
          ? r.endereco
          : r.chaves.cep
            ? `CEP ${r.chaves.cep.slice(0, 5)}-•••`
            : "Endereço informado"
        : null,
      atualizadoEm: r.atualizadoEm,
    };
  }

  async perfil(
    tenantId: string,
    pessoaId: string,
    opcoes: { podeVer: boolean; antesDe?: string | null; limite?: number },
  ) {
    return this.repo.transacao(tenantId, async (tx) => {
      const p = await tx.obterPessoa(pessoaId);
      if (!p) return null;
      if (p.status !== "ativa") return { redirecionar: p.unificadaEm, status: p.status as "unificada" | "aposentada" };
      const c = await this.contexto(tx, tenantId, p);
      const ids = c.registros.map((r) => r.id);
      const nomeEmpresa = (id: string) => c.empresas.find((e) => e.id === id)?.nome ?? `Empresa ${id.slice(0, 8)}`;
      const limite = Math.min(opcoes.limite ?? 30, 100);
      const pagina = await tx.linhaDoTempo(p.id, opcoes.antesDe ?? null, limite + 1);
      const [identidades, relacionamentos, segmentos, scores, unificacoes, julgamentos] = await Promise.all([
        tx.identidadesDosRegistros(ids),
        tx.relacionamentosDosRegistros(ids),
        tx.listarSegmentos(),
        tx.scoresDaPessoa(p.id),
        tx.eventosUnificacaoDaPessoa(p.id),
        tx.listarJulgamentos(),
      ]);
      const registroPorId = new Map(c.registros.map((r) => [r.id, r]));
      const origem = (registroId: string) => {
        const r = registroPorId.get(registroId);
        return r ? { empresa: nomeEmpresa(r.empresaId), sistema: r.sistema, tipoFonte: r.tipoFonte } : null;
      };

      // Família: o outro lado de cada relacionamento, pela pessoa atual do registro.
      const outros = new Map<string, RegistroFonte | null>();
      for (const rel of relacionamentos) {
        for (const rid of [rel.registroOrigem, rel.registroDestino])
          if (!registroPorId.has(rid) && !outros.has(rid)) outros.set(rid, await tx.obterRegistro(rid));
      }
      const familia = [];
      for (const rel of relacionamentos) {
        const daqui = registroPorId.has(rel.registroOrigem);
        const outroId = daqui ? rel.registroDestino : rel.registroOrigem;
        const outro = outros.get(outroId) ?? null;
        if (!outro?.pessoaId || outro.pessoaId === p.id) continue;
        const pessoaOutra = await tx.obterPessoa(outro.pessoaId);
        familia.push({
          id: rel.id,
          tipo: rel.tipo,
          sentido: daqui ? "origem" : "destino",
          pessoaId: outro.pessoaId,
          nome: pessoaOutra?.consolidado.nome?.valor || outro.nome || "Sem nome",
          fonte: rel.fonte,
        });
      }

      // Conflitos: pares incertos ou bloqueados entre um registro daqui e outra pessoa.
      const efetivos = [...julgamentosEfetivos(julgamentos).values()];
      const conflitos = [];
      for (const j of efetivos) {
        const aqui = registroPorId.has(j.registroA) ? j.registroA : registroPorId.has(j.registroB) ? j.registroB : null;
        if (!aqui) continue;
        const outroId = aqui === j.registroA ? j.registroB : j.registroA;
        if (registroPorId.has(outroId)) continue;
        if (j.decisao === "nao_e") continue;
        const outro = await tx.obterRegistro(outroId);
        if (!outro) continue;
        const aquiReg = registroPorId.get(aqui) as RegistroFonte;
        conflitos.push({
          julgamentoId: j.id,
          situacao: j.decisao === "mesma" ? ("bloqueado" as const) : ("incerto" as const),
          probabilidade: j.probabilidade,
          motivo: j.motivo,
          lados: [this.lado(aquiReg, c.empresas, opcoes.podeVer), this.lado(outro, c.empresas, opcoes.podeVer)],
        });
      }

      const empresasIds = [...new Set(c.registros.map((r) => r.empresaId))];
      const doc = p.consolidado.documento;
      return {
        redirecionar: null,
        status: "ativa" as const,
        pessoa: {
          id: p.id,
          nome: p.consolidado.nome?.valor || "Visitante sem nome",
          nomeOrigem: p.consolidado.nome ? origem(p.consolidado.nome.origem.registroId) : null,
          tipoPessoa: p.consolidado.tipoPessoa,
          qualidade: p.qualidade,
          faltando: this.faltando(p),
          criadaEm: p.criadaEm,
          atualizadaEm: p.atualizadaEm,
          empresas: empresasIds.map((id) => ({ id, nome: nomeEmpresa(id) })),
          segmentos: segmentosDaPessoa(segmentos, c.fatos).map((s) => ({ id: s.id, nome: s.nome })),
        },
        identidades: [
          ...(doc
            ? [
                {
                  tipo: "documento" as const,
                  valor: exibir("documento", doc.valor, opcoes.podeVer),
                  origem: origem(doc.origem.registroId),
                },
              ]
            : []),
          ...p.consolidado.emails.map((e) => ({
            tipo: "email" as const,
            valor: exibir("email", e.valor, opcoes.podeVer),
            origem: origem(e.origem.registroId),
          })),
          ...p.consolidado.telefones.map((t) => ({
            tipo: "telefone" as const,
            valor: exibir("telefone", t.valor, opcoes.podeVer),
            origem: origem(t.origem.registroId),
          })),
        ].map((i) => ({
          ...i,
          forca:
            identidades.find((x) => x.tipo === i.tipo && exibir(i.tipo, x.valor, opcoes.podeVer) === i.valor)?.forca ??
            "media",
          verificada: identidades.some(
            (x) => x.tipo === i.tipo && x.verificada && exibir(i.tipo, x.valor, opcoes.podeVer) === i.valor,
          ),
        })),
        identidadeMascarada: !opcoes.podeVer,
        nascimento: p.consolidado.nascimento
          ? {
              valor: opcoes.podeVer ? p.consolidado.nascimento.valor : p.consolidado.nascimento.valor.slice(0, 4),
              origem: origem(p.consolidado.nascimento.origem.registroId),
            }
          : null,
        endereco: p.consolidado.endereco
          ? {
              valor: opcoes.podeVer ? p.consolidado.endereco.valor : "Endereço informado (oculto)",
              origem: origem(p.consolidado.endereco.origem.registroId),
            }
          : null,
        registros: c.registros.map((r) => ({
          id: r.id,
          empresa: nomeEmpresa(r.empresaId),
          sistema: r.sistema,
          tipoFonte: r.tipoFonte,
          nome: r.nome || "Visitante sem nome",
          atualizadoEm: r.atualizadoEm,
        })),
        vinculos: c.vinculos.map((v) => ({
          empresaId: v.empresaId,
          empresa: nomeEmpresa(v.empresaId),
          papel: v.papel,
          desde: v.desde,
          sistema: registroPorId.get(v.registroId)?.sistema ?? "",
        })),
        linhaDoTempo: {
          itens: pagina.slice(0, limite).map((e) => ({
            id: e.id,
            contrato: e.contrato,
            tipo: e.tipo,
            titulo: e.titulo,
            empresa: nomeEmpresa(e.empresaId),
            valorCentavos: e.valorCentavos,
            em: e.em,
          })),
          proximo: pagina.length > limite ? (pagina[limite - 1]?.em ?? null) : null,
        },
        consentimentos: c.situacao
          .map((s) => ({
            empresaId: s.empresaId,
            empresa: nomeEmpresa(s.empresaId),
            finalidade: s.finalidade,
            canal: s.canal,
            status: s.status,
            conflito: s.conflito,
            recibo: {
              versaoTexto: s.decisivo.recibo.versaoTexto,
              origem: s.decisivo.recibo.origem,
              coletadoEm: s.decisivo.recibo.coletadoEm,
            },
            em: s.decisivo.em,
          }))
          .sort((a, b) => a.empresa.localeCompare(b.empresa) || a.finalidade.localeCompare(b.finalidade)),
        scores: scores.filter((s) => s.tipo === "rfm"),
        proximasAcoes: scores.filter((s) => s.tipo.startsWith("acao:")).sort((a, b) => b.valor - a.valor),
        familia,
        conflitos,
        historico: unificacoes.map((u: EventoUnificacao) => ({
          id: u.id,
          tipo: u.tipo,
          pessoaId: u.pessoaId,
          pessoasAnteriores: u.pessoasAnteriores,
          registros: u.registros.length,
          motivo: u.motivo,
          autor: u.autor,
          em: u.em,
          podeDesfazer:
            u.tipo !== "separar" && u.pessoaId === p.id && u.registros.some((rid) => registroPorId.has(rid)),
        })),
      };
    });
  }

  /** Resumo para agentes: sem nome, documento, telefone, e-mail, endereço ou nascimento. */
  async resumoParaAgente(tenantId: string, pessoaId: string) {
    return this.repo.transacao(tenantId, async (tx) => {
      const p = await tx.obterPessoa(pessoaId);
      if (p?.status !== "ativa") return { encontrada: false };
      const c = await this.contexto(tx, tenantId, p);
      const nome = (id: string) => c.empresas.find((e) => e.id === id)?.nome ?? "empresa do grupo";
      const [segmentos, scores] = await Promise.all([tx.listarSegmentos(), tx.scoresDaPessoa(p.id)]);
      return {
        encontrada: true,
        empresas: c.fatos.empresas.map(nome),
        papeis: c.fatos.papeis,
        qualidadeCadastro: p.qualidade,
        segmentos: segmentosDaPessoa(segmentos, c.fatos).map((s) => s.nome),
        rfm: scores.find((s) => s.tipo === "rfm")?.rotulo ?? null,
        proximasAcoes: scores
          .filter((s) => s.tipo.startsWith("acao:"))
          .map((s) => ({ acao: s.rotulo, motivos: s.motivos })),
        consentimentos: c.situacao.map((s) => ({
          empresa: nome(s.empresaId),
          finalidade: s.finalidade,
          canal: s.canal,
          status: s.status,
        })),
      };
    });
  }
}
