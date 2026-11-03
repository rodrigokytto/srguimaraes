import { createHash, randomUUID } from "node:crypto";
import type { RepositorioRegistros } from "@plataforma/db";
import { z } from "zod";

export class ErroNegocio extends Error {}
export const FRENTES_NEGOCIO = {
  parceria_mercado: "Parcerias e ofertas do mercado",
  recuperar_carteira: "Recuperar interessados",
  captar_demanda: "Captar para procura existente",
  retomar_negociacao: "Retomar visitas e propostas",
  vender_unidade: "Vender estoque próprio",
  administrar_locacao: "Ampliar administração de locações",
  atender_empresa: "Atender empresas",
  obra_privada: "Obras, reformas e ampliações",
  licitacao: "Licitações compatíveis",
  planejamento_publico: "Antecipar contratações",
  servico_complementar: "Serviços complementares",
  terreno_permuta: "Terrenos e permutas",
  margem_obra: "Proteger margem das obras",
} as const;
export type FrenteNegocio = keyof typeof FRENTES_NEGOCIO;
export const frenteSchema = z.enum(Object.keys(FRENTES_NEGOCIO) as [FrenteNegocio, ...FrenteNegocio[]]);
export const CRITERIOS_NEGOCIO = {
  autorizacao: "Autorização de parceria",
  interesse: "Interesse confirmado",
  disponibilidade: "Oferta disponível",
  demanda: "Demanda comprovada",
  documentacao: "Documentação conferida",
  escopo: "Escopo confirmado",
  tecnica: "Capacidade técnica",
  financeira: "Capacidade financeira",
  titularidade: "Titularidade conferida",
  urbanismo: "Parâmetros urbanísticos",
  ambiente: "Condições ambientais",
  orcamento: "Orçamento e viabilidade",
  custos: "Custos e documentos conferidos",
} as const;
export type CriterioNegocio = keyof typeof CRITERIOS_NEGOCIO;
export const CRITERIOS_FRENTE: Record<FrenteNegocio, CriterioNegocio[]> = {
  parceria_mercado: ["interesse", "disponibilidade", "documentacao", "autorizacao"],
  recuperar_carteira: ["interesse", "disponibilidade"],
  captar_demanda: ["demanda"],
  retomar_negociacao: ["interesse"],
  vender_unidade: ["interesse", "disponibilidade"],
  administrar_locacao: ["interesse", "documentacao"],
  atender_empresa: ["interesse", "escopo"],
  obra_privada: ["escopo", "tecnica", "orcamento"],
  licitacao: ["documentacao", "tecnica", "financeira"],
  planejamento_publico: ["demanda", "documentacao"],
  servico_complementar: ["interesse", "tecnica"],
  terreno_permuta: ["titularidade", "urbanismo", "ambiente", "orcamento", "demanda"],
  margem_obra: ["orcamento", "custos"],
};
const dinheiro = z.number().int().nonnegative().max(1_000_000_000_000);
const texto = (min = 3, max = 500) => z.string().trim().min(min).max(max);
const data = z.string().date();
const uuid = z.string().uuid();
export const escopoNegocio = z.object({ tenantId: uuid, empresaId: uuid });
export type EscopoNegocio = z.infer<typeof escopoNegocio>;
export const linkNegocio = z
  .string()
  .max(1000)
  .refine((v) => {
    if (/^\/plataforma(?:\/[a-zA-Z0-9_/?=&.%-]*)?$/.test(v)) return !v.includes("//") && !v.includes("\\");
    try {
      const u = new URL(v);
      const consultaSegura =
        u.hostname.endsWith(".gov.br") &&
        [...u.searchParams].every(
          ([k, v]) => ["id_projeto_investimento", "id", "ano", "sequencial"].includes(k) && /^[0-9.-]{1,60}$/.test(v),
        );
      return u.protocol === "https:" && !u.username && !u.password && !u.hash && (!u.search || consultaSegura);
    } catch {
      return false;
    }
  }, "Use referência interna ou endereço HTTPS sem dados privados.");
export const sinalNegocioSchema = z
  .object({
    chave: texto(1, 200),
    frente: frenteSchema,
    titulo: texto(4, 180),
    descricao: texto(5, 2000),
    cidade: texto(2, 100),
    referencia: texto(3, 200),
    url: linkNegocio,
    observadoEm: z.string().datetime({ offset: true }),
    versao: texto(1, 200),
    natureza: z.enum([
      "demanda_propria",
      "oferta_propria",
      "referencia_publica",
      "referencia_privada",
      "operacao_propria",
      "manual",
    ]),
    pendencias: z.array(texto(3, 300)).max(20).default([]),
    valorReferenciaCentavos: dinheiro.optional(),
    naturezaValor: z.enum(["preco_anunciado", "preco_tabela", "estimativa_publica", "orcamento"]).optional(),
    prazoFonte: data.optional(),
    prazoFonteEm: z.string().datetime({ offset: true }).optional(),
    pessoaId: uuid.optional(),
    clientesDistintos: z.number().int().positive().optional(),
  })
  .strict();
export type SinalNegocio = z.output<typeof sinalNegocioSchema>;
export type EtapaNegocio =
  | "sinal"
  | "qualificada"
  | "proposta"
  | "contratada"
  | "recebida"
  | "perdida"
  | "melhoria_concluida";
export const qualificarNegocioSchema = z
  .object({
    versao: z.number().int().positive(),
    responsavelId: uuid,
    prazo: data,
    proximaAcao: texto(5, 500).default("Conferir evidências e registrar a próxima ação comercial."),
    criterios: z
      .array(
        z
          .object({
            chave: z.enum(Object.keys(CRITERIOS_NEGOCIO) as [CriterioNegocio, ...CriterioNegocio[]]),
            evidencia: texto(10, 500),
          })
          .strict(),
      )
      .max(12),
  })
  .strict();
export const propostaNegocioSchema = z
  .object({
    versao: z.number().int().positive(),
    referencia: texto(3, 160),
    evidencia: texto(10, 500),
    receitaEstimadaCentavos: dinheiro,
    custoEstimadoCentavos: dinheiro,
    validade: data,
  })
  .strict();
export const contratoNegocioSchema = z
  .object({
    versao: z.number().int().positive(),
    referencia: texto(3, 160),
    evidencia: texto(10, 500),
    data,
    receitaCentavos: dinheiro.refine((v) => v > 0),
    naturezaReceita: z.enum(["comissao", "taxa_administracao", "servico_obra", "venda_propria"]),
    modo: z.enum(["manual", "portal"]),
    contratoPortalId: uuid.optional(),
  })
  .strict();
export const movimentoNegocioSchema = z
  .object({
    versao: z.number().int().positive(),
    chave: uuid,
    tipo: z.enum(["recebimento", "custo", "estorno"]),
    valorCentavos: dinheiro.refine((v) => v > 0),
    data,
    evidencia: texto(10, 500),
    movimentoId: uuid.optional(),
  })
  .strict();
export const estudoNegocioSchema = z
  .object({
    versao: z.number().int().positive(),
    areaConstruivelM2: z.number().positive().max(1_000_000),
    custoM2Centavos: dinheiro.refine((v) => v > 0),
    terrenoCentavos: dinheiro,
    projetosCentavos: dinheiro,
    licencasCentavos: dinheiro,
    infraCentavos: dinheiro,
    tributosComercializacaoCentavos: dinheiro,
    reservaCentavos: dinheiro,
    receitaBrutaEstimadaCentavos: dinheiro.refine((v) => v > 0),
    evidencia: texto(10, 1000),
  })
  .strict();
export const melhoriaNegocioSchema = z
  .object({
    versao: z.number().int().positive(),
    custoAnteriorCentavos: dinheiro.refine((v) => v > 0),
    custoNovoCentavos: dinheiro,
    mesmoEscopo: z.literal(true),
    evidencia: texto(20, 1000),
  })
  .strict();
type Estudo = z.output<typeof estudoNegocioSchema> & {
  custoTotalCentavos: number;
  resultadoEstimadoCentavos: number;
  margemEstimadaPct: number;
  cenarios: { nome: string; resultadoEstimadoCentavos: number }[];
  autor: string;
  em: string;
};
type Melhoria = z.output<typeof melhoriaNegocioSchema> & { economiaCentavos: number; autor: string; em: string };
type Contrato = z.output<typeof contratoNegocioSchema> & {
  confirmadoPor: string;
  confirmadoEm: string;
  recebidoPortalCentavos: number;
  consultadoEm?: string;
};
type Movimento = z.output<typeof movimentoNegocioSchema> & { id: string; autor: string; registradoEm: string };
export type OportunidadeNegocio = Omit<SinalNegocio, "versao"> & {
  id: string;
  empresaId: string;
  fonteId: string;
  etapa: EtapaNegocio;
  ativa: boolean;
  fonteIndisponivel?: boolean;
  revisaoPendente: boolean;
  versao: number;
  versaoFonte: string;
  responsavelId: string | null;
  prazo: string | null;
  criadaEm: string;
  atualizadaEm: string;
  qualificacao: z.output<typeof qualificarNegocioSchema> | null;
  proposta: z.output<typeof propostaNegocioSchema> | null;
  contrato: Contrato | null;
  movimentos: Movimento[];
  estudo?: Estudo;
  melhoria?: Melhoria;
  historico: { id: string; acao: string; autor: string; em: string; evidencia?: string }[];
};
export interface ContratoPortalNegocio {
  contratoId: string;
  confirmado: boolean;
  pessoaId: string | null;
  receitaLiquidaCentavos: number;
}
const hash = (v: unknown) => createHash("sha256").update(JSON.stringify(v)).digest("hex");
const identidade = (v: string) => {
  const h = hash(v);
  return `${h.slice(0, 8)}-${h.slice(8, 12)}-4${h.slice(13, 16)}-8${h.slice(17, 20)}-${h.slice(20, 32)}`;
};
function falha(s: string): never {
  throw new ErroNegocio(s);
}
export class CentralNegocios {
  readonly repo: RepositorioRegistros;
  private agora: () => Date;
  private producao: boolean;
  constructor(repo: RepositorioRegistros, agora = () => new Date(), producao = false) {
    this.repo = repo;
    this.agora = agora;
    this.producao = producao;
  }
  private validar(e: EscopoNegocio) {
    escopoNegocio.parse(e);
    if (this.producao && this.repo.modo !== "postgres")
      falha("Oportunidades exigem armazenamento persistente em produção.");
  }
  private hoje() {
    return new Intl.DateTimeFormat("en-CA", {
      timeZone: "America/Cuiaba",
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
    }).format(this.agora());
  }
  private conferirAtual(n: OportunidadeNegocio) {
    if (!n.ativa || n.revisaoPendente || n.fonteIndisponivel)
      falha("Revise a fonte e a qualificação antes de avançar.");
    const dias = n.frente === "licitacao" ? 1 : 30;
    if (
      this.agora().getTime() - Date.parse(n.observadoEm) > dias * 86400000 ||
      (n.prazoFonte && n.prazoFonte < this.hoje()) ||
      (n.prazoFonteEm && Date.parse(n.prazoFonteEm) <= this.agora().getTime())
    )
      falha("A referência venceu. Atualize e confira a fonte.");
  }
  private historico(n: OportunidadeNegocio, acao: string, autor: string, evidencia?: string) {
    n.versao++;
    n.atualizadaEm = this.agora().toISOString();
    n.historico.push({ id: randomUUID(), acao, autor, em: n.atualizadaEm, ...(evidencia ? { evidencia } : {}) });
  }
  async sincronizar(
    e: EscopoNegocio,
    fonteId: string,
    entradas: z.input<typeof sinalNegocioSchema>[],
    parcial = false,
  ) {
    this.validar(e);
    texto(1, 80).parse(fonteId);
    if (entradas.length > 1000) falha("Limite de sinais por fonte excedido.");
    const sinais = entradas.map((v) => sinalNegocioSchema.parse(v));
    const unicos = new Map<string, SinalNegocio>();
    for (const s of sinais) {
      if (Date.parse(s.observadoEm) > this.agora().getTime() + 300000) falha("Data da fonte no futuro.");
      if (unicos.has(s.chave) && hash(unicos.get(s.chave)) !== hash(s))
        falha("Sinais contraditórios para a mesma referência.");
      unicos.set(s.chave, s);
    }
    return this.repo.transacao(e.tenantId, async (tx) => {
      const anteriores = (await tx.listar<OportunidadeNegocio>("negocio", e.empresaId)).filter(
        (n) => n.fonteId === fonteId,
      );
      let novas = 0,
        atualizadas = 0,
        retiradas = 0;
      for (const s of unicos.values()) {
        const id = identidade(`${e.tenantId}:${e.empresaId}:${fonteId}:${s.chave}`);
        const anterior = await tx.obter<OportunidadeNegocio>("negocio", id, e.empresaId);
        if (anterior) {
          const alterada = anterior.versaoFonte !== s.versao;
          if (
            !alterada &&
            anterior.ativa &&
            !anterior.fonteIndisponivel &&
            hash({ ...s, observadoEm: "" }) === hash({ ...this.sinal(anterior), observadoEm: "" })
          ) {
            if (anterior.observadoEm !== s.observadoEm)
              await tx.salvar("negocio", id, e.empresaId, { ...anterior, observadoEm: s.observadoEm });
            continue;
          }
          const mudou =
            alterada || hash({ ...this.sinal(anterior), observadoEm: "" }) !== hash({ ...s, observadoEm: "" });
          const n = {
            ...anterior,
            ...s,
            versao: anterior.versao,
            versaoFonte: s.versao,
            ativa: true,
            fonteIndisponivel: false,
            revisaoPendente:
              anterior.revisaoPendente || (mudou && ["qualificada", "proposta"].includes(anterior.etapa)),
          };
          this.historico(n, "fonte_atualizada", "sistema");
          await tx.salvar("negocio", id, e.empresaId, n);
          atualizadas++;
        } else {
          const em = this.agora().toISOString();
          const n: OportunidadeNegocio = {
            ...s,
            id,
            empresaId: e.empresaId,
            fonteId,
            versaoFonte: s.versao,
            etapa: "sinal",
            ativa: true,
            revisaoPendente: false,
            versao: 1,
            responsavelId: null,
            prazo: null,
            criadaEm: em,
            atualizadaEm: em,
            qualificacao: null,
            proposta: null,
            contrato: null,
            movimentos: [],
            historico: [{ id: randomUUID(), acao: "sinal_registrado", autor: "sistema", em }],
          };
          await tx.salvar("negocio", id, e.empresaId, n);
          novas++;
        }
      }
      for (const n of anteriores)
        if (!parcial && n.ativa && !unicos.has(n.chave)) {
          n.ativa = false;
          this.historico(n, "fonte_retirada", "sistema");
          await tx.salvar("negocio", n.id, e.empresaId, n);
          retiradas++;
        }
      await tx.salvar("negocio_fonte", `${e.empresaId}:${fonteId}`, e.empresaId, {
        fonteId,
        atualizadaEm: this.agora().toISOString(),
        quantidade: unicos.size,
      });
      return { novas, atualizadas, retiradas };
    });
  }
  private sinal(n: OportunidadeNegocio): SinalNegocio {
    return sinalNegocioSchema.parse(
      Object.fromEntries(
        Object.keys(sinalNegocioSchema.shape).map((k) => [
          k,
          k === "versao" ? n.versaoFonte : n[k as keyof OportunidadeNegocio],
        ]),
      ),
    );
  }
  async indisponivel(e: EscopoNegocio, fonteId: string) {
    this.validar(e);
    await this.repo.transacao(e.tenantId, async (tx) => {
      for (const n of await tx.listar<OportunidadeNegocio>("negocio", e.empresaId))
        if (n.fonteId === fonteId && !n.fonteIndisponivel) {
          n.fonteIndisponivel = true;
          this.historico(n, "fonte_indisponivel", "sistema");
          await tx.salvar("negocio", n.id, e.empresaId, n);
        }
      await tx.salvar("negocio_fonte", `${e.empresaId}:${fonteId}`, e.empresaId, {
        fonteId,
        estado: "indisponivel",
        tentativaEm: this.agora().toISOString(),
      });
    });
  }
  async reconferirManual(e: EscopoNegocio, id: string, autor: string, versao: number, evidencia: string) {
    texto(10, 500).parse(evidencia);
    return this.editar(e, id, versao, autor, "fonte_manual_reconferida", (n) => {
      if (n.natureza !== "manual" || n.contrato || n.etapa === "perdida")
        falha("Somente estudos manuais abertos podem ser reconferidos.");
      n.observadoEm = this.agora().toISOString();
      n.versaoFonte = randomUUID();
      n.revisaoPendente = !!n.qualificacao;
      n.historico.push({ id: randomUUID(), acao: "evidencia_reconferencia", autor, em: n.observadoEm, evidencia });
    });
  }
  async listar(e: EscopoNegocio) {
    this.validar(e);
    return this.repo.transacao(e.tenantId, (tx) => tx.listar<OportunidadeNegocio>("negocio", e.empresaId));
  }
  async criar(e: EscopoNegocio, autor: string, entrada: z.input<typeof sinalNegocioSchema>) {
    this.validar(e);
    const s = sinalNegocioSchema.parse(entrada);
    if (s.natureza !== "manual") falha("Cadastro manual exige natureza manual.");
    const id = identidade(`${e.tenantId}:${e.empresaId}:manual:${s.chave}:${s.chave}`);
    texto(1, 160).parse(autor);
    if (Date.parse(s.observadoEm) > this.agora().getTime() + 300000) falha("Data da fonte no futuro.");
    return this.repo.transacao(e.tenantId, async (tx) => {
      const antigo = await tx.obter<OportunidadeNegocio>("negocio", id, e.empresaId);
      if (antigo) {
        if (hash(this.sinal(antigo)) !== hash(s)) falha("Chave manual já usada com outros dados.");
        return antigo;
      }
      const em = this.agora().toISOString();
      const n: OportunidadeNegocio = {
        ...s,
        id,
        empresaId: e.empresaId,
        fonteId: `manual:${s.chave}`,
        versaoFonte: s.versao,
        versao: 1,
        etapa: "sinal",
        ativa: true,
        revisaoPendente: false,
        responsavelId: null,
        prazo: null,
        criadaEm: em,
        atualizadaEm: em,
        qualificacao: null,
        proposta: null,
        contrato: null,
        movimentos: [],
        historico: [{ id: randomUUID(), acao: "cadastro_manual", autor, em }],
      };
      await tx.salvar("negocio", id, e.empresaId, n);
      return n;
    });
  }

  private async editar(
    e: EscopoNegocio,
    id: string,
    versao: number,
    autor: string,
    acao: string,
    fn: (n: OportunidadeNegocio) => void | Promise<void>,
  ) {
    this.validar(e);
    uuid.parse(id);
    texto(1, 160).parse(autor);
    return this.repo.transacao(e.tenantId, async (tx) => {
      const n = await tx.obter<OportunidadeNegocio>("negocio", id, e.empresaId);
      if (!n) falha("Oportunidade não encontrada nesta empresa.");
      if (n.versao !== versao) falha("Oportunidade alterada. Atualize antes de continuar.");
      await fn(n);
      this.historico(n, acao, autor);
      await tx.salvar("negocio", id, e.empresaId, n);
      return n;
    });
  }
  async qualificar(e: EscopoNegocio, id: string, autor: string, entrada: z.input<typeof qualificarNegocioSchema>) {
    const d = qualificarNegocioSchema.parse(entrada);
    return this.editar(e, id, d.versao, autor, "qualificacao_conferida", (n) => {
      if (!["sinal", "qualificada", "proposta"].includes(n.etapa)) falha("Etapa não permite nova qualificação.");
      const revisao = n.revisaoPendente;
      n.revisaoPendente = false;
      try {
        this.conferirAtual(n);
      } catch (err) {
        n.revisaoPendente = revisao;
        throw err;
      }
      if (n.prazoFonte && d.prazo > n.prazoFonte)
        falha("A próxima ação deve ocorrer até o prazo informado pela fonte.");
      if (d.prazo < this.hoje()) falha("Prazo não pode estar vencido.");
      if (!CRITERIOS_FRENTE[n.frente].every((c) => d.criterios.some((v) => v.chave === c)))
        falha("Confira todos os critérios desta frente.");
      n.qualificacao = d;
      n.responsavelId = d.responsavelId;
      n.prazo = d.prazo;
      n.etapa = "qualificada";
      n.proposta = null;
    });
  }
  async propor(e: EscopoNegocio, id: string, autor: string, entrada: z.input<typeof propostaNegocioSchema>) {
    const d = propostaNegocioSchema.parse(entrada);
    return this.editar(e, id, d.versao, autor, "proposta_registrada", (n) => {
      this.conferirAtual(n);
      if (n.frente === "margem_obra")
        falha("Melhoria de custo exige conferência de economia, sem proposta de receita.");
      if (!n.qualificacao || !["qualificada", "proposta"].includes(n.etapa))
        falha("Qualifique a oportunidade antes da proposta.");
      if (d.validade < this.hoje()) falha("Proposta vencida.");
      n.proposta = d;
      n.etapa = "proposta";
    });
  }
  async contratar(
    e: EscopoNegocio,
    id: string,
    autor: string,
    entrada: z.input<typeof contratoNegocioSchema>,
    portal?: ContratoPortalNegocio,
  ) {
    const d = contratoNegocioSchema.parse(entrada);
    this.validar(e);
    if (d.data > this.hoje()) falha("Confirmação de contrato não pode estar no futuro.");
    return this.repo.transacao(e.tenantId, async (tx) => {
      const n = await tx.obter<OportunidadeNegocio>("negocio", id, e.empresaId);
      if (!n || n.versao !== d.versao) falha("Oportunidade não encontrada ou alterada.");
      this.conferirAtual(n);
      if (n.frente === "margem_obra")
        falha("Economia de custo deve ser registrada como melhoria, sem contrato de receita.");
      if (n.etapa !== "proposta" || !n.proposta || n.proposta.validade < this.hoje())
        falha("Registre uma proposta válida antes do contrato.");
      if (
        d.modo === "portal" &&
        (!portal?.confirmado ||
          portal.contratoId !== d.contratoPortalId ||
          !n.pessoaId ||
          portal.pessoaId !== n.pessoaId)
      )
        falha("Contrato do portal exige confirmação e vínculo com a mesma pessoa.");
      const ref =
        d.modo === "portal" ? `portal:${d.contratoPortalId}` : `manual:${d.referencia.normalize("NFKC").toLowerCase()}`;
      const key = `${e.empresaId}:${hash(ref)}`;
      const vinculo = await tx.obter<{ id: string }>("negocio_contrato", key, e.empresaId);
      if (vinculo && vinculo.id !== n.id) falha("Contrato já vinculado a outra oportunidade.");
      n.contrato = {
        ...d,
        confirmadoPor: autor,
        confirmadoEm: this.agora().toISOString(),
        recebidoPortalCentavos: portal?.receitaLiquidaCentavos ?? 0,
        ...(portal ? { consultadoEm: this.agora().toISOString() } : {}),
      };
      n.etapa = (portal?.receitaLiquidaCentavos ?? 0) >= d.receitaCentavos ? "recebida" : "contratada";
      this.historico(n, "contrato_confirmado", autor);
      await tx.salvar("negocio_contrato", key, e.empresaId, { id: n.id });
      await tx.salvar("negocio", n.id, e.empresaId, n);
      return n;
    });
  }
  async movimentar(e: EscopoNegocio, id: string, autor: string, entrada: z.input<typeof movimentoNegocioSchema>) {
    this.validar(e);
    const d = movimentoNegocioSchema.parse(entrada);
    if (d.data > this.hoje()) falha("Movimento não pode estar no futuro.");
    const assinatura = hash({ id, ...d, versao: undefined });
    return this.repo.transacao(e.tenantId, async (tx) => {
      const key = `${e.empresaId}:${d.chave}`;
      const existente = await tx.obter<{ id: string; assinatura: string }>("negocio_movimento_chave", key, e.empresaId);
      if (existente) {
        if (existente.assinatura !== assinatura) falha("Chave de movimento já usada com outros dados.");
        const atual = await tx.obter<OportunidadeNegocio>("negocio", id, e.empresaId);
        if (!atual) falha("Oportunidade não encontrada.");
        return atual;
      }
      const n = await tx.obter<OportunidadeNegocio>("negocio", id, e.empresaId);
      if (!n || n.versao !== d.versao) falha("Oportunidade não encontrada ou alterada.");
      if (n.contrato?.modo !== "manual")
        falha("Movimentos manuais exigem contrato manual; portal é conciliado na origem.");
      if (n.movimentos.length >= 2000) falha("Limite de movimentos deste contrato atingido.");
      if (d.data < n.contrato.data) falha("Movimento anterior ao contrato.");
      if (d.tipo === "estorno") {
        const original = n.movimentos.find((m) => m.id === d.movimentoId && m.tipo !== "estorno");
        if (!original) falha("Movimento de origem não encontrado.");
        const estornado = n.movimentos
          .filter((m) => m.tipo === "estorno" && m.movimentoId === original.id)
          .reduce((v, m) => v + m.valorCentavos, 0);
        if (d.valorCentavos > original.valorCentavos - estornado) falha("Estorno excede o saldo do movimento.");
      } else if (d.movimentoId) falha("Origem de estorno só é aceita para estorno.");
      const movimento: Movimento = { ...d, id: randomUUID(), autor, registradoEm: this.agora().toISOString() };
      n.movimentos.push(movimento);
      const total = this.financeiro(n);
      if (total.custoCentavos > 1_000_000_000_000) falha("Custos acumulados excedem o limite por contrato.");
      if (total.recebidoCentavos > n.contrato.receitaCentavos)
        falha("Recebimento excede a receita contratada. Confira o contrato.");
      n.etapa = total.recebidoCentavos >= n.contrato.receitaCentavos ? "recebida" : "contratada";
      this.historico(n, `financeiro_${d.tipo}`, autor);
      await tx.salvar("negocio_movimento_chave", key, e.empresaId, { id: movimento.id, assinatura });
      await tx.salvar("negocio", id, e.empresaId, n);
      return n;
    });
  }
  async atualizarPortal(e: EscopoNegocio, id: string, autor: string, versao: number, portal: ContratoPortalNegocio) {
    return this.editar(e, id, versao, autor, "portal_conciliado", (n) => {
      if (
        n.contrato?.modo !== "portal" ||
        n.contrato.contratoPortalId !== portal.contratoId ||
        !portal.confirmado ||
        portal.pessoaId !== n.pessoaId
      )
        falha("Contrato do portal não corresponde à oportunidade.");
      n.contrato.recebidoPortalCentavos = dinheiro.parse(portal.receitaLiquidaCentavos);
      n.contrato.consultadoEm = this.agora().toISOString();
      n.etapa = portal.receitaLiquidaCentavos >= n.contrato.receitaCentavos ? "recebida" : "contratada";
    });
  }
  async perder(e: EscopoNegocio, id: string, autor: string, versao: number, motivo: string) {
    texto(10, 500).parse(motivo);
    return this.editar(e, id, versao, autor, "oportunidade_perdida", (n) => {
      if (n.contrato) falha("Contrato confirmado deve ser tratado no financeiro, preservando seu histórico.");
      n.etapa = "perdida";
      n.historico.push({
        id: randomUUID(),
        acao: "motivo_perda",
        autor,
        em: this.agora().toISOString(),
        evidencia: motivo,
      });
    });
  }
  async estudar(e: EscopoNegocio, id: string, autor: string, entrada: z.input<typeof estudoNegocioSchema>) {
    const d = estudoNegocioSchema.parse(entrada);
    return this.editar(e, id, d.versao, autor, "estudo_registrado", (n) => {
      if (n.contrato || n.etapa === "perdida") falha("O estudo exige oportunidade aberta.");
      const custoTotalCentavos =
        Math.round(d.areaConstruivelM2 * d.custoM2Centavos) +
        d.terrenoCentavos +
        d.projetosCentavos +
        d.licencasCentavos +
        d.infraCentavos +
        d.tributosComercializacaoCentavos +
        d.reservaCentavos;
      dinheiro.parse(custoTotalCentavos);
      const resultadoEstimadoCentavos = d.receitaBrutaEstimadaCentavos - custoTotalCentavos;
      n.estudo = {
        ...d,
        custoTotalCentavos,
        resultadoEstimadoCentavos,
        margemEstimadaPct: Math.round((resultadoEstimadoCentavos / d.receitaBrutaEstimadaCentavos) * 10000) / 100,
        cenarios: [
          { nome: "Premissas declaradas", resultadoEstimadoCentavos },
          {
            nome: "Custo total 10% maior",
            resultadoEstimadoCentavos: d.receitaBrutaEstimadaCentavos - Math.round(custoTotalCentavos * 1.1),
          },
          {
            nome: "Receita bruta 10% menor",
            resultadoEstimadoCentavos: Math.round(d.receitaBrutaEstimadaCentavos * 0.9) - custoTotalCentavos,
          },
        ],
        autor,
        em: this.agora().toISOString(),
      };
      if (n.qualificacao) n.revisaoPendente = true;
    });
  }
  async concluirMelhoria(e: EscopoNegocio, id: string, autor: string, entrada: z.input<typeof melhoriaNegocioSchema>) {
    const d = melhoriaNegocioSchema.parse(entrada);
    return this.editar(e, id, d.versao, autor, "melhoria_conferida", (n) => {
      this.conferirAtual(n);
      if (n.frente !== "margem_obra" || n.etapa !== "qualificada")
        falha("Qualifique uma melhoria de margem antes de concluir.");
      if (d.custoNovoCentavos >= d.custoAnteriorCentavos) falha("A comparação não comprova redução de custo.");
      n.melhoria = {
        ...d,
        economiaCentavos: d.custoAnteriorCentavos - d.custoNovoCentavos,
        autor,
        em: this.agora().toISOString(),
      };
      n.etapa = "melhoria_concluida";
    });
  }
  financeiro(n: OportunidadeNegocio) {
    let recebidoCentavos = n.contrato?.modo === "portal" ? n.contrato.recebidoPortalCentavos : 0,
      custoCentavos = 0;
    for (const m of n.movimentos) {
      const origem = m.tipo === "estorno" ? n.movimentos.find((o) => o.id === m.movimentoId) : m;
      const valor = m.tipo === "estorno" ? -m.valorCentavos : m.valorCentavos;
      if (origem?.tipo === "recebimento") recebidoCentavos += valor;
      if (origem?.tipo === "custo") custoCentavos += valor;
    }
    return { recebidoCentavos, custoCentavos, resultadoDeclaradoCentavos: recebidoCentavos - custoCentavos };
  }
  /** Coorte de criação, com eventos comerciais conferidos; preço de referência não integra conversão ou receita. */
  funil(lista: OportunidadeNegocio[], escopo: EscopoNegocio, dias: number) {
    const agora = this.agora().getTime(),
      desde = agora - dias * 86400000;
    const vistos = new Set<string>();
    const coorte = lista.filter((n) => {
      const em = Date.parse(n.criadaEm);
      if (
        n.empresaId !== escopo.empresaId ||
        n.frente === "margem_obra" ||
        vistos.has(n.id) ||
        !Number.isFinite(em) ||
        em < desde ||
        em > agora
      )
        return false;
      vistos.add(n.id);
      return true;
    });
    const evento = (n: OportunidadeNegocio, acao: string) =>
      n.historico
        .filter((h) => h.acao === acao && Date.parse(h.em) >= Date.parse(n.criadaEm) && Date.parse(h.em) <= agora)
        .sort((a, b) => a.em.localeCompare(b.em))[0];
    const tempos = coorte
      .flatMap((n) => {
        const h = evento(n, "contrato_confirmado");
        return h ? [(Date.parse(h.em) - Date.parse(n.criadaEm)) / 86400000] : [];
      })
      .sort((a, b) => a - b);
    const contratos = coorte.filter((n) => !!evento(n, "contrato_confirmado")).length;
    return {
      dias,
      desde: new Date(desde).toISOString(),
      ate: new Date(agora).toISOString(),
      total: coorte.length,
      qualificadas: coorte.filter((n) => !!evento(n, "qualificacao_conferida")).length,
      propostas: coorte.filter((n) => !!evento(n, "proposta_registrada")).length,
      contratos,
      conversaoContratoPct: coorte.length ? Math.round((contratos / coorte.length) * 10000) / 100 : null,
      medianaDiasAteContrato: tempos.length
        ? Math.round(
            ((tempos[Math.floor((tempos.length - 1) / 2)]! + tempos[Math.floor(tempos.length / 2)]!) / 2) * 100,
          ) / 100
        : null,
      limite:
        "Oportunidades criadas no período; cada etapa conta a primeira evidência histórica. Tempo até registro da confirmação do contrato, não até assinatura ou pagamento. Coortes recentes ainda podem converter. Melhorias de custo não entram no funil de receita.",
    };
  }
  indicadores(lista: OportunidadeNegocio[]) {
    const f = lista.map((n) => this.financeiro(n));
    return {
      melhorias: lista.filter((n) => !!n.melhoria).length,
      economiaDeclaradaCentavos: lista.reduce((v, n) => v + (n.melhoria?.economiaCentavos ?? 0), 0),
      sinais: lista.filter((n) => n.etapa === "sinal" && n.ativa).length,
      qualificadas: lista.filter((n) => n.etapa === "qualificada").length,
      propostas: lista.filter((n) => n.etapa === "proposta").length,
      contratos: lista.filter((n) => !!n.contrato).length,
      perdidas: lista.filter((n) => n.etapa === "perdida").length,
      semResponsavel: lista.filter((n) => !n.responsavelId && n.etapa !== "perdida" && n.ativa).length,
      receitaEstimadaCentavos: lista
        .filter((n) => n.etapa === "proposta" && n.ativa && !n.revisaoPendente)
        .reduce((v, n) => v + (n.proposta?.receitaEstimadaCentavos ?? 0), 0),
      receitaContratadaCentavos: lista.reduce((v, n) => v + (n.contrato?.receitaCentavos ?? 0), 0),
      receitaRecebidaCentavos: f.reduce((v, n) => v + n.recebidoCentavos, 0),
      custoRegistradoCentavos: f.reduce((v, n) => v + n.custoCentavos, 0),
      resultadoDeclaradoCentavos: f.reduce((v, n) => v + n.resultadoDeclaradoCentavos, 0),
    };
  }
}
