import { createHash, randomUUID } from "node:crypto";
import type { RepositorioRegistros, TransacaoRegistros } from "@plataforma/db";
import { z } from "zod";
import { alertasSentinela } from "./alertas-sentinela.ts";
import { type AnuncioMercado, anuncioMercado } from "./anuncio-mercado.ts";
import { VALIDADE_CAPTURA_DIAS } from "./captura.ts";
import { indiceDoDia, type LinhaIndice } from "./comparativo.ts";
import { sinaisOferta } from "./sinais-oferta.ts";

export { type AnuncioMercado, anuncioMercado } from "./anuncio-mercado.ts";

export const CIDADES_RADAR = [
  "Tangará da Serra",
  "Barra do Bugres",
  "Nova Olímpia",
  "Denise",
  "Campo Novo do Parecis",
  "Sapezal",
  "Diamantino",
  "Arenápolis",
  "Nortelândia",
  "Santo Afonso",
  "Nova Marilândia",
  "Brasnorte",
];
const normalizar = (s: string) =>
  s
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .toLowerCase()
    .trim()
    .replace(/\s+/g, " ");
export type RegistroAnuncio = AnuncioMercado & {
  historico: ({ em: string; preco: number } & Partial<
    Pick<AnuncioMercado, "operacao" | "tipo" | "area" | "baseArea">
  >)[];
  primeiraVezEm: string;
  ultimaColetaEm: string;
};
export type AnaliseMercado = {
  anuncio: AnuncioMercado;
  precoM2: number | null;
  amostra: number;
  medianaM2: number | null;
  diferencaPct: number | null;
  comparaveis: string[];
  versaoComparaveis: string;
  alerta: {
    nivel: "vermelho" | "amarelo" | "nenhum";
    motivo: string;
    avaliadoEm: string;
    validoAte: string;
    versao: "prioridade_regional_v1";
  };
  oportunidade: boolean;
  motivo: string;
  possiveisDuplicados: string[];
};
export class ErroFonteMercado extends Error {
  readonly motivo: "acesso_negado" | "robots" | "limite" | "contrato";
  constructor(motivo: "acesso_negado" | "robots" | "limite" | "contrato") {
    super("Falha normalizada da fonte pública.");
    this.motivo = motivo;
  }
}
export interface CoberturaColetaMercado {
  estado: "percorrida" | "parcial";
  paginas: number;
  descobertos: number;
  lidos: number;
  semDados: number;
  falhas: number;
  limite: number;
}
export interface FonteMercado {
  id: string;
  nome: string;
  coletar: (tenant: string, empresa: string) => Promise<AnuncioMercado[]>;
  coletarDetalhado?: (
    tenant: string,
    empresa: string,
  ) => Promise<{ anuncios: AnuncioMercado[]; cobertura: CoberturaColetaMercado }>;
}
type Execucao = {
  id: string;
  fonte: string;
  dia: string;
  estado: "executando" | "concluida" | "falha";
  iniciadaEm: string;
  concluidaEm?: string;
  recebidos?: number;
  detalhe?: string;
  cobertura?: CoberturaColetaMercado;
  posse: string;
};
const chaveAnuncio = (a: AnuncioMercado) => `${a.fonte}:${a.referencia}`;
const hash = (s: string) => createHash("sha256").update(s).digest("hex");
export function analisarAnuncios(entradas: AnuncioMercado[], agora: Date): AnaliseMercado[] {
  const unicos = [...new Map(entradas.map((a) => [chaveAnuncio(a), a])).values()];
  const instante = agora.getTime();
  const preparados = unicos.map((anuncio) => {
    const cidade = normalizar(anuncio.cidade),
      bairro = normalizar(anuncio.bairro),
      observadoMs = Date.parse(anuncio.observadoEm),
      idade = instante - observadoMs;
    return {
      anuncio,
      chave: chaveAnuncio(anuncio),
      bairro,
      observadoMs,
      recente: idade >= 0 && idade <= 30 * 86_400_000,
      grupoComparaveis: JSON.stringify([anuncio.operacao, anuncio.tipo, anuncio.uf, cidade, bairro, anuncio.baseArea]),
      // A regra publicada de duplicidade não inclui UF; preservá-la também na indexação.
      grupoDuplicados: JSON.stringify([
        anuncio.baseArea,
        anuncio.tipo,
        anuncio.operacao,
        cidade,
        bairro,
        anuncio.area,
        anuncio.preco,
      ]),
    };
  });
  const porComparaveis = new Map<string, typeof preparados>(),
    porDuplicados = new Map<string, typeof preparados>();
  for (const p of preparados) {
    if (p.anuncio.fonte === "acervo" && p.recente && p.anuncio.area && p.anuncio.baseArea !== null && p.bairro) {
      const grupo = porComparaveis.get(p.grupoComparaveis) ?? [];
      grupo.push(p);
      porComparaveis.set(p.grupoComparaveis, grupo);
    }
    if (p.anuncio.area !== null && p.bairro) {
      const grupo = porDuplicados.get(p.grupoDuplicados) ?? [];
      grupo.push(p);
      porDuplicados.set(p.grupoDuplicados, grupo);
    }
  }
  return preparados.map((p) => {
    const a = p.anuncio;
    const candidatos =
      a.operacao !== "leilao" && a.area && a.baseArea !== null && p.bairro
        ? (porComparaveis.get(p.grupoComparaveis) ?? []).filter(
            (b) =>
              b.chave !== p.chave &&
              b.anuncio.url !== a.url &&
              b.anuncio.area! >= a.area! * 0.7 &&
              b.anuncio.area! <= a.area! * 1.3,
          )
        : [];
    const paginas = [
      ...new Map(
        [...candidatos].sort((a, b) => a.observadoMs - b.observadoMs).map(({ anuncio: b }) => [b.url, b]),
      ).values(),
    ];
    const pares = [...new Map(paginas.map((b) => [`${b.preco}|${b.area}`, b])).values()];
    const valores = pares.map((b) => b.preco / b.area!).sort((a, b) => a - b);
    const meio = Math.floor(valores.length / 2);
    const medianaM2 =
      valores.length >= 3 ? (valores.length % 2 ? valores[meio]! : (valores[meio - 1]! + valores[meio]!) / 2) : null;
    const precoM2 = a.area && a.baseArea ? a.preco / a.area : null;
    const diferencaReal = medianaM2 && precoM2 ? (precoM2 / medianaM2 - 1) * 100 : null;
    const diferencaPct = diferencaReal === null ? null : Math.round(diferencaReal * 10) / 10;
    const possiveisDuplicados = (porDuplicados.get(p.grupoDuplicados) ?? [])
      .filter((b) => b.chave !== p.chave)
      .map((b) => b.chave);
    const oportunidade =
      p.recente &&
      a.fonte !== "acervo" &&
      a.operacao !== "leilao" &&
      diferencaReal !== null &&
      diferencaReal <= -15 &&
      possiveisDuplicados.length === 0;
    const datas = [a, ...pares].map((p) => Date.parse(p.observadoEm));
    const limiteRecencia = Math.min(...datas) + 7 * 86_400_000;
    const vermelho =
      oportunidade &&
      a.operacao === "venda" &&
      pares.length >= 5 &&
      diferencaReal !== null &&
      diferencaReal <= -25 &&
      diferencaReal >= -60 &&
      limiteRecencia > agora.getTime() &&
      valores[valores.length - 1]! / valores[0]! <= 1.5;
    const alerta: AnaliseMercado["alerta"] = {
      nivel: vermelho ? "vermelho" : oportunidade ? "amarelo" : "nenhum",
      motivo: vermelho
        ? "Prioridade de revisão: 25% a 60% abaixo da mediana anunciada, cinco ou mais comparáveis recentes e consistentes. Conferir existência, estado, documentação e custos antes de negociar."
        : oportunidade
          ? "Sinal para revisão; não atende à evidência adicional do alerta vermelho. Preços extremos exigem verificação."
          : "Sem sinal de prioridade suficiente neste recorte.",
      avaliadoEm: agora.toISOString(),
      validoAte: new Date(
        vermelho ? Math.min(agora.getTime() + 86_400_000, limiteRecencia) : agora.getTime() + 86_400_000,
      ).toISOString(),
      versao: "prioridade_regional_v1",
    };
    return {
      alerta,
      anuncio: a,
      precoM2: precoM2 === null ? null : Math.round(precoM2 * 100) / 100,
      amostra: pares.length,
      medianaM2: medianaM2 === null ? null : Math.round(medianaM2 * 100) / 100,
      diferencaPct,
      comparaveis: pares.map(chaveAnuncio),
      versaoComparaveis: hash(
        JSON.stringify(pares.map((p) => [chaveAnuncio(p), p.preco, p.area, p.baseArea, p.observadoEm])),
      ),
      oportunidade,
      possiveisDuplicados,
      motivo: !p.recente
        ? "Referência com mais de 30 dias ou data futura; não sinaliza oportunidade."
        : possiveisDuplicados.length
          ? "Possível republicação ou unidade com a mesma assinatura de preço e área; revisar antes de considerar oportunidade."
          : a.operacao === "leilao"
            ? "Leilão exige análise própria; não misturar com venda convencional."
            : pares.length < 3
              ? "Amostra insuficiente: exige três anúncios comparáveis do acervo, mesmo bairro, operação, tipo e base de área (±30%)."
              : oportunidade
                ? "Preço por m² pelo menos 15% abaixo da mediana anunciada do acervo. Revisar documentação, estado e duplicidade antes de agir."
                : "Comparação com preços anunciados do acervo; não comprova valor de venda efetivada.",
    };
  });
}
export class RadarMercado {
  private config;
  constructor(config: {
    repositorio: RepositorioRegistros;
    fontes: FonteMercado[];
    habilitado?: (tenant: string, empresa: string, id: string) => Promise<boolean>;
    habilitados?: (tenant: string, empresa: string) => Promise<ReadonlyMap<string, boolean>>;
    agora?: () => Date;
    identidadeAnalise?: (tenant: string, empresa: string, analise: AnaliseMercado) => string;
    projetar?: (tenant: string, empresa: string, analises: AnaliseMercado[]) => Promise<void>;
  }) {
    this.config = config;
  }
  private agora() {
    return (this.config.agora ?? (() => new Date()))();
  }
  private validar(entradas: unknown[], fonte: string) {
    const itens = z.array(anuncioMercado).max(5000).parse(entradas);
    const ids = new Set<string>();
    for (const a of itens) {
      if (a.fonte !== fonte || Date.parse(a.observadoEm) > this.agora().getTime() + 60_000)
        throw Error("Origem ou data inválida.");
      if (ids.has(chaveAnuncio(a))) throw Error("Referência repetida no lote.");
      ids.add(chaveAnuncio(a));
    }
    return itens.filter((a) => CIDADES_RADAR.some((c) => normalizar(c) === normalizar(a.cidade)));
  }
  private async gravarTx(tx: TransacaoRegistros, empresa: string, itens: AnuncioMercado[]) {
    for (const a of itens) {
      const id = `${empresa}:${hash(chaveAnuncio(a))}`;
      const anterior = await tx.obter<RegistroAnuncio>("radar_anuncio", id);
      if (anterior && Date.parse(anterior.observadoEm) > Date.parse(a.observadoEm)) continue;
      const historico = anterior?.historico ?? [];
      const contexto = { preco: a.preco, operacao: a.operacao, tipo: a.tipo, area: a.area, baseArea: a.baseArea };
      const ultimo = historico.at(-1);
      if (!ultimo || Object.entries(contexto).some(([k, v]) => ultimo[k as keyof typeof contexto] !== v))
        historico.push({ em: this.agora().toISOString(), ...contexto });
      await tx.salvar("radar_anuncio", id, empresa, {
        ...a,
        historico,
        primeiraVezEm: anterior?.primeiraVezEm ?? this.agora().toISOString(),
        ultimaColetaEm: this.agora().toISOString(),
      } satisfies RegistroAnuncio);
    }
  }
  private async gravar(tenant: string, empresa: string, itens: AnuncioMercado[]) {
    return this.config.repositorio.transacao(tenant, (tx) => this.gravarTx(tx, empresa, itens));
  }
  async importar(
    tenant: string,
    empresa: string,
    fonte: "parceiro" | "facebook" | "captura",
    entradas: unknown[],
    ator: string,
  ) {
    const itens = this.validar(entradas, fonte);
    await this.gravar(tenant, empresa, itens);
    await this.config.repositorio.transacao(tenant, (tx) =>
      tx.salvar("radar_importacao", `${empresa}:${hash(JSON.stringify(itens))}`, empresa, {
        fonte,
        recebidos: entradas.length,
        aceitos: itens.length,
        ator,
        em: this.agora().toISOString(),
      }),
    );
    return {
      aceitos: itens.length,
      foraRegiao: entradas.length - itens.length,
      ...(await this.projetar(tenant, empresa)),
    };
  }
  /** Somente catálogo e duas evidências por fonte; não lê anúncios nem executa coletas. */
  async saude(tenant: string, empresa: string) {
    const salvo = await this.config.repositorio.transacao(tenant, async (tx) => ({
      execucoes: await tx.listar<Execucao>("radar_execucao", empresa),
      importacoes: await tx.listar<{ fonte: string; em: string; aceitos: number }>("radar_importacao", empresa),
    }));
    const catalogo = [
      ...this.config.fontes.map((f) => ({ id: f.id, nome: f.nome, modo: "coleta_diaria" })),
      { id: "parceiro", nome: "Feeds parceiros", modo: "importacao_autorizada" },
      { id: "facebook", nome: "Facebook Marketplace · importação autorizada", modo: "importacao_autorizada" },
      { id: "captura", nome: "Captura assistida", modo: "importacao_autorizada" },
    ];
    const evidencia = (e: Execucao | undefined) =>
      e
        ? {
            estado: e.estado,
            iniciadaEm: e.iniciadaEm,
            concluidaEm: e.concluidaEm,
            recebidos: e.recebidos,
            detalhe: e.detalhe,
          }
        : undefined;
    const habilitados = await this.config.habilitados?.(tenant, empresa);
    const fontes = await Promise.all(
      catalogo.map(async (f) => {
        const registros = salvo.execucoes
          .filter((e) => e.fonte === f.id)
          .sort((a, b) => b.iniciadaEm.localeCompare(a.iniciadaEm));
        const importacao = salvo.importacoes
          .filter((i) => i.fonte === f.id)
          .sort((a, b) => b.em.localeCompare(a.em))[0];
        const manual = importacao
          ? {
              estado: "concluida" as const,
              iniciadaEm: importacao.em,
              concluidaEm: importacao.em,
              recebidos: importacao.aceitos,
            }
          : undefined;
        return {
          ...f,
          habilitado:
            f.modo === "coleta_diaria"
              ? habilitados
                ? (habilitados.get(f.id) ?? false)
                : this.config.habilitado
                  ? await this.config.habilitado(tenant, empresa, f.id)
                  : true
              : true,
          ultima: manual ?? evidencia(registros[0]),
          sucesso: manual ?? evidencia(registros.find((e) => e.estado === "concluida")),
        };
      }),
    );
    return { fontes, consultadoEm: this.agora().toISOString() };
  }
  async referencias(tenant: string, empresa: string) {
    const salvo = await this.config.repositorio.transacao(tenant, async (tx) => ({
      anuncios: await tx.listar<RegistroAnuncio>("radar_anuncio", empresa),
      execucoes: await tx.listar<Execucao>("radar_execucao", empresa),
      grafo: await tx.obter<{ estado: string; em: string }>("radar_grafo", empresa),
    }));
    // Captura assistida não tem coleta diária: vale por VALIDADE_CAPTURA_DIAS desde a última captura.
    const limiteCaptura = this.agora().getTime() - VALIDADE_CAPTURA_DIAS * 86_400_000;
    const ultimas = new Map<string, Execucao>();
    for (const e of salvo.execucoes)
      if (e.estado === "concluida" && (!ultimas.has(e.fonte) || e.iniciadaEm > ultimas.get(e.fonte)!.iniciadaEm))
        ultimas.set(e.fonte, e);
    const ativos = salvo.anuncios.filter((a) => {
      if (a.fonte === "captura") return Date.parse(a.observadoEm) >= limiteCaptura;
      const ultima = ultimas.get(a.fonte);
      return !ultima || ultima.cobertura?.estado === "parcial" || a.ultimaColetaEm >= ultima.iniciadaEm;
    });
    return {
      ...salvo,
      ativos,
      naoReobservados: salvo.anuncios.filter((a) =>
        a.fonte === "captura"
          ? Date.parse(a.observadoEm) < limiteCaptura
          : !!ultimas.get(a.fonte) && a.ultimaColetaEm < ultimas.get(a.fonte)!.iniciadaEm,
      ).length,
    };
  }
  private catalogoFontes() {
    return [
      ...this.config.fontes.map((f) => ({ id: f.id, nome: f.nome, modo: "coleta_diaria" as const })),
      { id: "parceiro", nome: "Feeds parceiros", modo: "importacao_autorizada" as const },
      { id: "facebook", nome: "Facebook Marketplace", modo: "aguardando_acesso_autorizado" as const },
    ];
  }
  /** Metadados completos, inclusive cobertura, sem carregar anúncios ou calcular comparáveis. */
  async registrosExecucoes(tenant: string, empresa: string) {
    return this.config.repositorio.transacao(tenant, (tx) => tx.listar<Execucao>("radar_execucao", empresa));
  }
  async consultar(tenant: string, empresa: string) {
    const { ativos, ...salvo } = await this.referencias(tenant, empresa);
    // Preserva a primeira ocorrência usada anteriormente por Array.find.
    const registrosPorChave = new Map<string, RegistroAnuncio>();
    for (const registro of salvo.anuncios) {
      const chave = chaveAnuncio(registro);
      if (!registrosPorChave.has(chave)) registrosPorChave.set(chave, registro);
    }
    return {
      ...salvo,
      analises: analisarAnuncios(ativos, this.agora()).map((a) => ({
        ...a,
        grafoId: this.config.identidadeAnalise?.(tenant, empresa, a) ?? null,
        quedaPrecoPct: (() => {
          const registro = registrosPorChave.get(chaveAnuncio(a.anuncio));
          const mudanca = registro ? sinaisOferta(registro, this.agora()).mudanca : null;
          return mudanca && mudanca.variacaoPct < 0 ? mudanca.variacaoPct : null;
        })(),
      })),
      cidades: CIDADES_RADAR,
      fontes: this.catalogoFontes(),
      consultadoEm: this.agora().toISOString(),
    };
  }
  async sentinela(
    tenant: string,
    empresa: string,
    filtro: { dias: number; pagina: number; fonte?: string; tipo?: "novo" | "queda" | "alta" },
  ) {
    const [dados, saude, importacoes] = await Promise.all([
      this.referencias(tenant, empresa),
      this.saude(tenant, empresa),
      this.config.repositorio.transacao(tenant, (tx) =>
        tx.listar<{ fonte: string; em: string }>("radar_importacao", empresa),
      ),
    ]);
    const bases = new Map<string, string>();
    for (const p of [
      ...dados.execucoes
        .filter((e) => e.estado === "concluida" && e.concluidaEm)
        .map((e) => ({ fonte: e.fonte, em: e.concluidaEm! })),
      ...importacoes,
    ]) {
      if (
        Number.isFinite(Date.parse(p.em)) &&
        (!bases.has(p.fonte) || Date.parse(p.em) < Date.parse(bases.get(p.fonte)!))
      )
        bases.set(p.fonte, p.em);
    }
    const agora = this.agora();
    const alertas = alertasSentinela(dados.anuncios, bases, agora, filtro.dias).filter(
      (a) => (!filtro.fonte || a.fonte === filtro.fonte) && (!filtro.tipo || a.tipo === filtro.tipo),
    );
    return {
      alertas: alertas.slice(filtro.pagina * 25, (filtro.pagina + 1) * 25),
      total: alertas.length,
      pagina: filtro.pagina,
      tamanhoPagina: 25,
      consultadoEm: agora.toISOString(),
      fontes: saude.fontes,
    };
  }
  async projetar(tenant: string, empresa: string) {
    if (!this.config.projetar) return { grafo: "nao_configurado" };
    try {
      const r = await this.consultar(tenant, empresa);
      await this.config.projetar(tenant, empresa, r.analises);
      await this.config.repositorio.transacao(tenant, (tx) =>
        tx.salvar("radar_grafo", empresa, empresa, { estado: "sincronizado", em: this.agora().toISOString() }),
      );
      return { grafo: "sincronizado" };
    } catch {
      await this.config.repositorio.transacao(tenant, (tx) =>
        tx.salvar("radar_grafo", empresa, empresa, { estado: "falha_reparavel", em: this.agora().toISOString() }),
      );
      return { grafo: "falha_reparavel" };
    }
  }
  /** Ids das fontes de coleta automática (para disparar uma tarefa por fonte). */
  fontesIds() {
    return this.config.fontes.map((f) => f.id);
  }
  /** Fecha o dia: índice do m² e projeção no grafo (a rotina chama depois que todas as fontes rodaram). */
  async fecharDia(tenant: string, empresa: string) {
    await this.gravarIndice(tenant, empresa, this.diaLocal());
    return this.projetar(tenant, empresa);
  }
  /** Histórico de execuções de coleta (todas as fontes), do mais antigo ao mais recente. */
  async execucoes(tenant: string, empresa: string) {
    const lista = await this.registrosExecucoes(tenant, empresa);
    return lista
      .sort((a, b) => a.iniciadaEm.localeCompare(b.iniciadaEm))
      .map((e) => ({
        fonte: e.fonte,
        dia: e.dia,
        estado: e.estado,
        recebidos: e.recebidos ?? null,
        detalhe: e.detalhe ?? null,
        concluidaEm: e.concluidaEm ?? null,
        iniciadaEm: e.iniciadaEm,
      }));
  }
  diaLocal() {
    return new Intl.DateTimeFormat("en-CA", {
      timeZone: "America/Cuiaba",
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
    }).format(this.agora());
  }
  /**
   * Coleta do dia. Com `fontes`, roda só essas (uma tarefa por fonte no Cloud Tasks) e não fecha o dia:
   * o índice e o grafo ficam para `fecharDia`, chamado depois de todas.
   */
  async coletar(tenant: string, empresa: string, opcoes?: { fontes?: string[] }) {
    const dia = new Intl.DateTimeFormat("en-CA", {
      timeZone: "America/Cuiaba",
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
    }).format(this.agora());
    for (const fonte of this.config.fontes.filter((f) => !opcoes?.fontes || opcoes.fontes.includes(f.id))) {
      if (this.config.habilitado && !(await this.config.habilitado(tenant, empresa, fonte.id))) continue;
      const id = `${empresa}:${dia}:${fonte.id}`,
        posse = randomUUID();
      const liberada = await this.config.repositorio.transacao(tenant, async (tx) => {
        if ((await tx.obter<{ habilitado: boolean }>("coletor_config", `${empresa}:${fonte.id}`))?.habilitado === false)
          return false;
        const atual = await tx.obter<Execucao>("radar_execucao", id);
        if (
          atual?.estado === "concluida" ||
          (atual?.estado === "executando" && this.agora().getTime() - Date.parse(atual.iniciadaEm) < 1_200_000)
        )
          return false;
        await tx.salvar("radar_execucao", id, empresa, {
          id,
          fonte: fonte.id,
          dia,
          estado: "executando",
          iniciadaEm: this.agora().toISOString(),
          posse,
        } satisfies Execucao);
        return true;
      });
      if (!liberada) continue;
      let itens: AnuncioMercado[] = [];
      let cobertura: CoberturaColetaMercado | undefined;
      let falha = false;
      let motivo = "Fonte indisponível ou contrato inválido; dados anteriores preservados.";
      try {
        if (fonte.coletarDetalhado) {
          const resultado = await fonte.coletarDetalhado(tenant, empresa);
          itens = this.validar(resultado.anuncios, fonte.id);
          cobertura = z
            .object({
              estado: z.enum(["percorrida", "parcial"]),
              paginas: z.number().int().nonnegative().max(100),
              descobertos: z.number().int().nonnegative().max(5000),
              lidos: z.number().int().nonnegative().max(5000),
              semDados: z.number().int().nonnegative().max(5000),
              falhas: z.number().int().nonnegative().max(5000),
              limite: z.number().int().positive().max(5000),
            })
            .parse(resultado.cobertura);
        } else itens = this.validar(await fonte.coletar(tenant, empresa), fonte.id);
      } catch (e) {
        falha = true;
        if (e instanceof ErroFonteMercado)
          motivo =
            (
              {
                acesso_negado: "Fonte respondeu HTTP 401/403; coleta interrompida sem contorno.",
                robots: "Robots impede esta coleta; conexão aguarda acesso permitido.",
                limite: "Fonte excedeu o limite de cobertura; não foi aceita uma lista parcial.",
                contrato: "Estrutura pública mudou; coletor aguarda revisão.",
              } as const
            )[e.motivo] + " Dados anteriores preservados.";
      }
      await this.config.repositorio.transacao(tenant, async (tx) => {
        const atual = await tx.obter<Execucao>("radar_execucao", id);
        if (atual?.posse !== posse) return;
        if (!falha) await this.gravarTx(tx, empresa, itens);
        await tx.salvar("radar_execucao", id, empresa, {
          ...atual,
          estado: falha ? "falha" : "concluida",
          concluidaEm: this.agora().toISOString(),
          recebidos: falha ? 0 : itens.length,
          detalhe: falha
            ? motivo
            : cobertura?.estado === "parcial"
              ? "Cobertura parcial: há páginas ou anúncios pendentes; não representa todo o catálogo."
              : undefined,
          cobertura: falha ? undefined : cobertura,
        });
      });
    }
    if (!opcoes?.fontes) {
      await this.gravarIndice(tenant, empresa, dia);
      await this.projetar(tenant, empresa);
    }
    return this.consultar(tenant, empresa);
  }
  /** Índice do dia (m² anunciado por cidade e bairro) só com anúncios de terceiros reobservados na coleta. */
  private async gravarIndice(tenant: string, empresa: string, dia: string) {
    const r = await this.consultar(tenant, empresa);
    const itens = indiceDoDia(
      r.analises.map((a) => a.anuncio).filter((a) => a.fonte !== "acervo"),
      this.agora(),
    );
    await this.config.repositorio.transacao(tenant, (tx) =>
      tx.salvar("radar_indice", `${empresa}:${dia}`, empresa, {
        dia,
        itens,
        gravadoEm: this.agora().toISOString(),
      } satisfies IndiceDiario),
    );
  }
  /** Índices diários dos últimos `dias` (padrão 120), do mais antigo ao mais recente. */
  async indices(tenant: string, empresa: string, dias = 120): Promise<IndiceDiario[]> {
    const desde = new Date(this.agora().getTime() - dias * 86_400_000).toISOString().slice(0, 10);
    const todos = await this.config.repositorio.transacao(tenant, (tx) =>
      tx.listar<IndiceDiario>("radar_indice", empresa),
    );
    return todos.filter((i) => i.dia >= desde).sort((a, b) => a.dia.localeCompare(b.dia));
  }
  /** Anúncios ativos (reobservados na última coleta de cada fonte), com histórico e primeira vez no radar. */
  async ativos(tenant: string, empresa: string) {
    const r = await this.referencias(tenant, empresa);
    // Mesma deduplicação e ordem da análise, preservando o registro completo e o histórico.
    const anuncios = [...new Map(r.ativos.map((a) => [chaveAnuncio(a), a])).values()];
    const ultimas = [
      ...new Map(
        [...r.execucoes].sort((a, b) => a.iniciadaEm.localeCompare(b.iniciadaEm)).map((e) => [e.fonte, e]),
      ).values(),
    ];
    return {
      anuncios,
      execucoes: ultimas.map((e) => ({
        fonte: e.fonte,
        estado: e.estado,
        dia: e.dia,
        concluidaEm: e.concluidaEm ?? null,
        recebidos: e.recebidos ?? null,
      })),
      fontes: this.catalogoFontes(),
    };
  }
}
export interface IndiceDiario {
  dia: string;
  itens: LinhaIndice[];
  gravadoEm: string;
}
