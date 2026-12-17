import { type Banco, comTenant } from "@plataforma/db";
import type { EventoDominio } from "@plataforma/modulo-sdk";
import { and, desc, eq, getTableColumns, gte, inArray, or, sql } from "drizzle-orm";
import { conflitoDeAgenda, visitaAgendada } from "./agenda.ts";
import type { AgenteId, ConfigAgentes, ExecucaoAgente, SugestaoAgente } from "./agentes.ts";
import { type AlteracaoSugestao, prepararDecisao } from "./decisao-atomica.ts";
import type { RegistroBusca } from "./inteligencia.ts";
import {
  type EventoPedido,
  type FiltroSugestoes,
  MAX_TENTATIVAS_EVENTO,
  podeAtribuirVisita,
  type RepositorioImobiliaria,
} from "./repositorio.ts";
import {
  auditoria,
  buscas,
  colunasImovelBase,
  configAgentes,
  execucoesAgente,
  imobiliaria,
  imoveis,
  leads,
  sequenciais,
  sites,
  sugestoes,
} from "./schema.ts";
import type {
  AgendamentoVisita,
  FiltrosBusca,
  Imovel,
  Lead,
  SiteImobiliaria,
  StatusImovel,
  StatusLead,
  TipoLead,
} from "./tipos.ts";
import type { RegistroAuditoria } from "./titular.ts";

/**
 * Colunas da migração 0007 (fotos com IA e busca por vetor, que depende do pgvector). Se o banco ainda não recebeu
 * essa migração, o site não pode cair: as consultas deixam essas colunas de fora até elas existirem.
 */
const COLUNAS_IA = {
  analiseFotos: "analise_fotos",
  embedding: "embedding",
  embeddingVersao: "embedding_versao",
} as const;
type ChaveColunaIa = keyof typeof COLUNAS_IA;
/** A mesma tabela sem as colunas de IA: o insert do Drizzle lista todas as colunas da tabela. */
const imoveisSemIa = imobiliaria.table("imovel", colunasImovelBase());
/** Sem as colunas, confere de novo a cada 5 minutos: aplicada a migração, o servidor volta a usá-las sem reiniciar. */
const RECHECAR_COLUNAS_MS = 5 * 60_000;

type LinhaImovel = typeof imoveis.$inferSelect;
type LinhaLead = typeof leads.$inferSelect;

const num = (v: string | null): number | undefined => (v === null ? undefined : Number(v));
const txt = (v: number | undefined): string | null => (v === undefined ? null : v.toFixed(2));
const opc = <T>(v: T | null): T | undefined => (v === null ? undefined : v);

function imovelDeLinha(l: LinhaImovel): Imovel {
  return {
    id: l.id,
    tenantId: l.tenantId,
    empresaId: l.empresaId,
    codigo: l.codigo,
    slug: l.slug,
    status: l.status as StatusImovel,
    tipo: l.tipo as Imovel["tipo"],
    finalidades: l.finalidades as Imovel["finalidades"],
    titulo: l.titulo,
    descricao: l.descricao,
    bairro: l.bairro,
    cidade: l.cidade,
    uf: l.uf,
    nomeCondominio: opc(l.nomeCondominio),
    enderecoPrivado: opc(l.enderecoPrivado),
    latitude: opc(l.latitude),
    longitude: opc(l.longitude),
    precoVenda: num(l.precoVenda),
    precoAluguel: num(l.precoAluguel),
    valorCondominio: num(l.valorCondominio),
    iptuAnual: num(l.iptuAnual),
    quartos: l.quartos,
    suites: l.suites,
    banheiros: l.banheiros,
    vagas: l.vagas,
    areaConstruida: opc(l.areaConstruida),
    areaTerreno: opc(l.areaTerreno),
    caracteristicas: l.caracteristicas,
    fotos: l.fotos as Imovel["fotos"],
    videoUrl: opc(l.videoUrl),
    videos: l.videos as Imovel["videos"],
    fichaDetalhada: opc(l.fichaDetalhada) as Imovel["fichaDetalhada"],
    tourUrl: opc(l.tourUrl),
    destaque: l.destaque,
    aceitaFinanciamento: l.aceitaFinanciamento,
    aceitaPermuta: l.aceitaPermuta,
    mcmv: l.mcmv,
    proprietarioPessoaId: opc(l.proprietarioPessoaId),
    corretorId: opc(l.corretorId),
    visualizacoes: l.visualizacoes,
    analiseFotos: opc(l.analiseFotos) as Imovel["analiseFotos"],
    embedding: opc(l.embedding) as Imovel["embedding"],
    embeddingVersao: opc(l.embeddingVersao),
    criadoEm: l.criadoEm,
    atualizadoEm: l.atualizadoEm,
    publicadoEm: l.publicadoEm,
  };
}

function linhaDeImovel(i: Imovel): typeof imoveis.$inferInsert {
  return {
    id: i.id,
    tenantId: i.tenantId,
    empresaId: i.empresaId,
    codigo: i.codigo,
    slug: i.slug,
    status: i.status,
    tipo: i.tipo,
    finalidades: i.finalidades,
    titulo: i.titulo,
    descricao: i.descricao,
    bairro: i.bairro,
    cidade: i.cidade,
    uf: i.uf,
    nomeCondominio: i.nomeCondominio ?? null,
    enderecoPrivado: i.enderecoPrivado ?? null,
    latitude: i.latitude ?? null,
    longitude: i.longitude ?? null,
    precoVenda: txt(i.precoVenda),
    precoAluguel: txt(i.precoAluguel),
    valorCondominio: txt(i.valorCondominio),
    iptuAnual: txt(i.iptuAnual),
    quartos: i.quartos,
    suites: i.suites,
    banheiros: i.banheiros,
    vagas: i.vagas,
    areaConstruida: i.areaConstruida ?? null,
    areaTerreno: i.areaTerreno ?? null,
    caracteristicas: i.caracteristicas,
    fotos: i.fotos,
    videoUrl: i.videoUrl ?? null,
    videos: i.videos ?? [],
    fichaDetalhada: i.fichaDetalhada ?? null,
    tourUrl: i.tourUrl ?? null,
    destaque: i.destaque,
    aceitaFinanciamento: i.aceitaFinanciamento,
    aceitaPermuta: i.aceitaPermuta,
    mcmv: i.mcmv,
    proprietarioPessoaId: i.proprietarioPessoaId ?? null,
    corretorId: i.corretorId ?? null,
    visualizacoes: i.visualizacoes,
    analiseFotos: i.analiseFotos ?? null,
    embedding: i.embedding ?? null,
    embeddingVersao: i.embeddingVersao ?? null,
    criadoEm: i.criadoEm,
    atualizadoEm: i.atualizadoEm,
    publicadoEm: i.publicadoEm,
  };
}

function leadDeLinha(l: LinhaLead): Lead {
  return {
    ...l,
    proximaAcao: l.proximaAcao
      ? (() => {
          const a = l.proximaAcao as NonNullable<Lead["proximaAcao"]>;
          return { ...a, prazo: new Date(a.prazo), concluidaEm: a.concluidaEm ? new Date(a.concluidaEm) : null };
        })()
      : null,
    tipo: l.tipo as TipoLead,
    status: l.status as StatusLead,
    visita: l.visita as Lead["visita"],
    proposta: l.proposta as Lead["proposta"],
    encomenda: l.encomenda as Lead["encomenda"],
    anuncio: l.anuncio as Lead["anuncio"],
    utm: l.utm as Lead["utm"],
    consentimentoContato: true,
    origem: l.origem as Lead["origem"],
  };
}

/** Implementação em Postgres. Imóveis e pedidos rodam com RLS por tenant (comTenant). */
export class RepositorioPostgres implements RepositorioImobiliaria {
  private readonly banco: Banco;
  private colunasIa: { ausentes: Set<ChaveColunaIa>; em: number } | null = null;
  constructor(banco: Banco) {
    this.banco = banco;
  }

  /** Colunas de IA que ainda não existem no banco (migração 0007 pendente). */
  private async colunasIaAusentes(): Promise<Set<ChaveColunaIa>> {
    const c = this.colunasIa;
    if (c && (c.ausentes.size === 0 || Date.now() - c.em < RECHECAR_COLUNAS_MS)) return c.ausentes;
    const r = await this.banco.execute(
      sql`select column_name from information_schema.columns
          where table_schema = 'imobiliaria' and table_name = 'imovel'
            and column_name in ('analise_fotos', 'embedding', 'embedding_versao')`,
    );
    const linhas = ((r as { rows?: unknown[] }).rows ?? (r as unknown as unknown[])) as { column_name: string }[];
    const existentes = new Set(linhas.map((l) => l.column_name));
    const ausentes = new Set(
      (Object.keys(COLUNAS_IA) as ChaveColunaIa[]).filter((k) => !existentes.has(COLUNAS_IA[k])),
    );
    this.colunasIa = { ausentes, em: Date.now() };
    return ausentes;
  }

  /** Projeção do imóvel só com as colunas que existem no banco. */
  private async projecaoImovel() {
    const ausentes = await this.colunasIaAusentes();
    const colunas: Partial<ReturnType<typeof getTableColumns<typeof imoveis>>> = { ...getTableColumns(imoveis) };
    for (const k of ausentes) delete colunas[k];
    return colunas as ReturnType<typeof getTableColumns<typeof imoveis>>;
  }

  async resolverSite(chaveOuHost: string) {
    const alvo = chaveOuHost.toLowerCase().replace(/^www\./, "");
    const [linha] = await this.banco
      .select()
      .from(sites)
      .where(or(eq(sites.chave, alvo), sql`${alvo} = any(${sites.hosts})`))
      .limit(1);
    if (!linha) {
      if (alvo.includes("gama") || alvo.includes("domus")) {
        const [fallback] = await this.banco.select().from(sites).where(eq(sites.chave, "domus")).limit(1);
        if (fallback) {
          return {
            ...(fallback.config as Omit<SiteImobiliaria, "chave" | "tenantId" | "empresaId" | "hosts">),
            chave: fallback.chave,
            tenantId: fallback.tenantId,
            empresaId: fallback.empresaId,
            hosts: fallback.hosts,
          };
        }
      }
      if (
        alvo.includes("guimaraes") ||
        alvo.includes("srguimaraes") ||
        alvo.includes("nossaguimaraes") ||
        alvo.includes("guimaraes") ||
        alvo.includes("kytto")
      ) {
        let [fallback] = await this.banco.select().from(sites).where(eq(sites.chave, "guimaraes")).limit(1);
        if (!fallback) {
          [fallback] = await this.banco.select().from(sites).where(eq(sites.chave, "guimaraes")).limit(1);
        }
        if (fallback) {
          return {
            ...(fallback.config as Omit<SiteImobiliaria, "chave" | "tenantId" | "empresaId" | "hosts">),
            chave: fallback.chave,
            tenantId: fallback.tenantId,
            empresaId: fallback.empresaId,
            hosts: fallback.hosts,
          };
        }
      }
      return null;
    }
    return {
      ...(linha.config as Omit<SiteImobiliaria, "chave" | "tenantId" | "empresaId" | "hosts">),
      chave: linha.chave,
      tenantId: linha.tenantId,
      empresaId: linha.empresaId,
      hosts: linha.hosts,
    };
  }

  async salvarSite(site: SiteImobiliaria) {
    const { chave, tenantId, empresaId, hosts, ...config } = site;
    const valores = {
      chave,
      tenantId,
      empresaId,
      hosts: hosts.map((h) => h.toLowerCase().replace(/^www\./, "")),
      config,
    };
    await this.banco
      .insert(sites)
      .values(valores)
      .onConflictDoUpdate({ target: sites.chave, set: { ...valores, atualizadoEm: new Date() } });
  }

  async listarImoveis(tenantId: string, empresaId: string, status?: readonly StatusImovel[]) {
    const projecao = await this.projecaoImovel();
    const linhas = await comTenant(this.banco, tenantId, (tx) =>
      tx
        .select(projecao)
        .from(imoveis)
        .where(
          and(
            eq(imoveis.tenantId, tenantId),
            eq(imoveis.empresaId, empresaId),
            status?.length ? inArray(imoveis.status, [...status]) : undefined,
          ),
        ),
    );
    return (linhas as LinhaImovel[]).map(imovelDeLinha);
  }

  async obterImovel(tenantId: string, id: string) {
    const alvo = id.trim();
    const cod = alvo.toUpperCase();
    const projecao = await this.projecaoImovel();
    const [l] = await comTenant(this.banco, tenantId, (tx) =>
      tx
        .select(projecao)
        .from(imoveis)
        .where(and(eq(imoveis.tenantId, tenantId), or(eq(imoveis.id, alvo), eq(imoveis.codigo, cod)))),
    );
    return l ? imovelDeLinha(l as LinhaImovel) : null;
  }

  async obterImovelPorChave(tenantId: string, empresaId: string, chave: string) {
    const alvo = chave.trim();
    const codExato = alvo.toUpperCase();
    const codMatch = alvo.match(/(?:^|[^a-zA-Z0-9])([a-zA-Z]{2}\d{2,6})(?:$|[^a-zA-Z0-9])/i);
    const codExtraido = codMatch?.[1]?.toUpperCase() ?? null;
    const clausulas = [eq(imoveis.slug, alvo), eq(imoveis.codigo, codExato)];
    if (codExtraido && codExtraido !== codExato) {
      clausulas.push(eq(imoveis.codigo, codExtraido));
    }
    const projecao = await this.projecaoImovel();
    const [l] = await comTenant(this.banco, tenantId, (tx) =>
      tx
        .select(projecao)
        .from(imoveis)
        .where(and(eq(imoveis.tenantId, tenantId), eq(imoveis.empresaId, empresaId), or(...clausulas))),
    );
    return l ? imovelDeLinha(l as LinhaImovel) : null;
  }

  async salvarImovel(imovel: Imovel) {
    const valores = linhaDeImovel(imovel);
    if ((await this.colunasIaAusentes()).size > 0) {
      const { analiseFotos: _a, embedding: _e, embeddingVersao: _v, ...base } = valores;
      await comTenant(this.banco, imovel.tenantId, (tx) =>
        tx.insert(imoveisSemIa).values(base).onConflictDoUpdate({ target: imoveisSemIa.id, set: base }),
      );
      return imovel;
    }
    await comTenant(this.banco, imovel.tenantId, (tx) =>
      tx.insert(imoveis).values(valores).onConflictDoUpdate({ target: imoveis.id, set: valores }),
    );
    return imovel;
  }

  async proximoSequencial(tenantId: string, empresaId: string) {
    return comTenant(this.banco, tenantId, async (tx) => {
      const [maior] = await tx
        .select({
          n: sql<number>`coalesce(max(nullif(regexp_replace(${imoveis.codigo}, '\\D', '', 'g'), '')::int), 0)`,
        })
        .from(imoveis)
        .where(and(eq(imoveis.tenantId, tenantId), eq(imoveis.empresaId, empresaId)));
      const [linha] = await tx
        .insert(sequenciais)
        .values({ tenantId, empresaId, valor: Number(maior?.n ?? 0) + 1 })
        .onConflictDoUpdate({
          target: [sequenciais.tenantId, sequenciais.empresaId],
          set: { valor: sql`greatest(${sequenciais.valor} + 1, excluded.valor)` },
        })
        .returning();
      return linha!.valor;
    });
  }

  async registrarVisualizacao(tenantId: string, imovelId: string) {
    await comTenant(this.banco, tenantId, (tx) =>
      tx
        .update(imoveis)
        .set({ visualizacoes: sql`${imoveis.visualizacoes} + 1` })
        .where(and(eq(imoveis.tenantId, tenantId), eq(imoveis.id, imovelId))),
    );
  }

  async criarLeadSeAusente(lead: Lead) {
    return comTenant(this.banco, lead.tenantId, async (tx) => {
      const [criado] = await tx.insert(leads).values(lead).onConflictDoNothing({ target: leads.id }).returning();
      if (criado) return { novo: true, lead: leadDeLinha(criado) };
      const [atual] = await tx
        .select()
        .from(leads)
        .where(and(eq(leads.tenantId, lead.tenantId), eq(leads.empresaId, lead.empresaId), eq(leads.id, lead.id)));
      if (!atual) throw Error("Chave não disponível.");
      return { novo: false, lead: leadDeLinha(atual) };
    });
  }

  async criarPedidoComEvento(lead: Lead, evento: EventoDominio) {
    if (evento.tenantId !== lead.tenantId || evento.aggregateId !== lead.id)
      throw new Error("Evento incompatível com pedido.");
    return comTenant(this.banco, lead.tenantId, async (tx) => {
      const [criado] = await tx.insert(leads).values(lead).onConflictDoNothing({ target: leads.id }).returning();
      if (!criado) {
        const [atual] = await tx
          .select()
          .from(leads)
          .where(and(eq(leads.id, lead.id), eq(leads.empresaId, lead.empresaId)));
        if (!atual || atual.nome !== lead.nome || atual.telefone !== lead.telefone || atual.tipo !== lead.tipo)
          throw new Error("Chave de pedido já utilizada com outros dados.");
        return { novo: false, lead: leadDeLinha(atual) };
      }
      await tx.execute(sql`insert into imobiliaria.evento_pedido(tenant_id,id,empresa_id,evento)
        values(${lead.tenantId},${evento.id},${lead.empresaId},${JSON.stringify(evento)}::jsonb)`);
      return { novo: true, lead: leadDeLinha(criado) };
    });
  }
  async reservarEventosPendentes(tenant: string, limite: number, prazoMs = 600_000): Promise<EventoPedido[]> {
    const quantos = Math.max(1, Math.min(500, limite));
    return comTenant(this.banco, tenant, async (tx) => {
      // SKIP LOCKED + prazo: dois reprocessadores (ou réplicas) nunca pegam o mesmo evento ao mesmo tempo.
      const resultado = await tx.execute(sql`update imobiliaria.evento_pedido e
        set proxima_tentativa_em = clock_timestamp() + make_interval(secs => ${prazoMs / 1000}),
            tentativas = e.tentativas + 1
        where (e.tenant_id, e.id) in (
          select tenant_id, id from imobiliaria.evento_pedido
          where not entregue and proxima_tentativa_em <= clock_timestamp() and tentativas < ${MAX_TENTATIVAS_EVENTO}
          order by criado_em, id
          limit ${quantos}
          for update skip locked)
        returning e.evento, e.empresa_id as "empresaId", e.entregue, e.criado_em as "criadoEm", e.id`);
      const linhas = resultado.rows as unknown as (EventoPedido & { criadoEm: Date | string; id: string })[];
      return linhas
        .sort((a, b) => new Date(a.criadoEm).getTime() - new Date(b.criadoEm).getTime() || a.id.localeCompare(b.id))
        .map(({ evento, empresaId, entregue }) => ({ evento, empresaId, entregue }));
    });
  }
  async confirmarEvento(tenant: string, id: string) {
    await comTenant(this.banco, tenant, async (tx) => {
      // Entregue o evento, o envelope guardado não precisa mais de nome, telefone e e-mail.
      await tx.execute(sql`update imobiliaria.evento_pedido
        set entregue = true, entregue_em = clock_timestamp(), ultimo_erro = null,
            evento = jsonb_set(evento, '{dados}', coalesce(evento->'dados', '{}'::jsonb) - 'nome' - 'telefone' - 'email')
        where id = ${id}`);
    });
  }
  async falharEvento(tenant: string, id: string, erro: string) {
    await comTenant(this.banco, tenant, async (tx) => {
      // Recuo exponencial até 1 h; após o limite de tentativas o evento fica parado para conciliação.
      await tx.execute(sql`update imobiliaria.evento_pedido
        set ultimo_erro = left(${erro}, 200),
            proxima_tentativa_em = clock_timestamp() + make_interval(secs => least(3600, power(2, tentativas) * 30))
        where id = ${id} and not entregue`);
    });
  }

  async salvarLead(lead: Lead) {
    await comTenant(this.banco, lead.tenantId, (tx) =>
      tx
        .insert(leads)
        .values(lead)
        .onConflictDoUpdate({ target: leads.id, set: { ...lead } }),
    );
    return lead;
  }

  async salvarProximaAcao(
    tenant: string,
    empresa: string,
    pedidoId: string,
    acao: NonNullable<Lead["proximaAcao"]>,
    agora: Date,
    substituirId?: string,
  ) {
    const condicao = substituirId
      ? sql`${leads.proximaAcao}->>'id' = ${substituirId} AND ${leads.proximaAcao}->>'concluidaEm' IS NULL`
      : sql`${leads.status} NOT IN ('ganho', 'perdido')`;
    const [linha] = await comTenant(this.banco, tenant, (tx) =>
      tx
        .update(leads)
        .set({ proximaAcao: acao, atualizadoEm: agora })
        .where(and(eq(leads.tenantId, tenant), eq(leads.empresaId, empresa), eq(leads.id, pedidoId), condicao))
        .returning(),
    );
    return linha ? leadDeLinha(linha) : null;
  }

  async agendarVisita(
    tenant: string,
    empresa: string,
    id: string,
    agenda: AgendamentoVisita,
    agora: Date,
    somentePropria = false,
  ) {
    return comTenant(this.banco, tenant, async (tx) => {
      await tx.execute(
        sql`select pg_advisory_xact_lock(hashtextextended(${`agenda:${tenant}:${empresa}:${agenda.responsavelId}`},0))`,
      );
      const [linha] = await tx
        .select()
        .from(leads)
        .where(and(eq(leads.tenantId, tenant), eq(leads.empresaId, empresa), eq(leads.id, id)))
        .for("update");
      if (!linha || ["ganho", "perdido"].includes(linha.status)) return null;
      const atual = leadDeLinha(linha);
      if (somentePropria && !podeAtribuirVisita(atual, agenda.responsavelId, agenda.responsavelId)) return null;
      const atuais = await tx
        .select()
        .from(leads)
        .where(and(eq(leads.tenantId, tenant), eq(leads.empresaId, empresa)));
      if (conflitoDeAgenda(atuais.map(leadDeLinha), atual, agenda)) return null;
      const [salvo] = await tx
        .update(leads)
        .set({
          visita: visitaAgendada(agenda),
          responsavelId: agenda.responsavelId,
          status: "visita_agendada",
          atualizadoEm: agora,
        })
        .where(and(eq(leads.tenantId, tenant), eq(leads.empresaId, empresa), eq(leads.id, id)))
        .returning();
      return salvo ? leadDeLinha(salvo) : null;
    });
  }
  async atualizarLead(
    tenant: string,
    empresa: string,
    id: string,
    campos: Partial<Pick<Lead, "status" | "observacoesInternas" | "responsavelId">>,
    agora: Date,
    usuarioAgenda?: string | null,
  ) {
    return comTenant(this.banco, tenant, async (tx) => {
      const [linha] = await tx
        .select()
        .from(leads)
        .where(and(eq(leads.tenantId, tenant), eq(leads.empresaId, empresa), eq(leads.id, id)))
        .for("update");
      if (!linha) return null;
      const atual = leadDeLinha(linha);
      if (atual.visita && !podeAtribuirVisita(atual, campos.responsavelId, usuarioAgenda)) return null;
      if (campos.status === "visita_agendada" && !atual.visita?.agendamento) return null;
      if (
        atual.visita?.agendamento &&
        campos.responsavelId !== undefined &&
        campos.responsavelId !== atual.responsavelId
      )
        return null;
      const [salvo] = await tx
        .update(leads)
        .set({ ...campos, atualizadoEm: agora })
        .where(and(eq(leads.tenantId, tenant), eq(leads.empresaId, empresa), eq(leads.id, id)))
        .returning();
      return salvo ? leadDeLinha(salvo) : null;
    });
  }

  async obterLead(tenantId: string, id: string) {
    const [l] = await comTenant(this.banco, tenantId, (tx) =>
      tx
        .select()
        .from(leads)
        .where(and(eq(leads.tenantId, tenantId), eq(leads.id, id))),
    );
    return l ? leadDeLinha(l) : null;
  }

  async listarLeads(
    tenantId: string,
    empresaId: string,
    filtro?: { status?: StatusLead[]; tipo?: TipoLead[]; desde?: Date },
  ) {
    const linhas = await comTenant(this.banco, tenantId, (tx) =>
      tx
        .select()
        .from(leads)
        .where(
          and(
            eq(leads.tenantId, tenantId),
            eq(leads.empresaId, empresaId),
            filtro?.status?.length ? inArray(leads.status, filtro.status) : undefined,
            filtro?.tipo?.length ? inArray(leads.tipo, filtro.tipo) : undefined,
            filtro?.desde ? gte(leads.criadoEm, filtro.desde) : undefined,
          ),
        )
        .orderBy(desc(leads.criadoEm)),
    );
    return linhas.map(leadDeLinha);
  }

  async registrarBusca(b: RegistroBusca) {
    await comTenant(this.banco, b.tenantId, (tx) =>
      tx
        .insert(buscas)
        .values({ ...b, texto: b.texto?.slice(0, 200) ?? null, filtros: b.filtros })
        .onConflictDoNothing({ target: buscas.id }),
    );
  }

  async listarBuscas(tenantId: string, empresaId: string, desde: Date) {
    const linhas = await comTenant(this.banco, tenantId, (tx) =>
      tx
        .select()
        .from(buscas)
        .where(and(eq(buscas.tenantId, tenantId), eq(buscas.empresaId, empresaId), gte(buscas.criadoEm, desde))),
    );
    return linhas.map((l) => ({ ...l, filtros: l.filtros as FiltrosBusca }));
  }

  async confirmarDecisao(nova: SugestaoAgente, esperado: SugestaoAgente["status"], mudanca?: AlteracaoSugestao) {
    const projecao = await this.projecaoImovel();
    return comTenant(this.banco, nova.tenantId, async (tx) => {
      const [atual] = await tx
        .select()
        .from(sugestoes)
        .where(
          and(
            eq(sugestoes.tenantId, nova.tenantId),
            eq(sugestoes.empresaId, nova.empresaId),
            eq(sugestoes.id, nova.id),
          ),
        )
        .for("update");
      if (!atual || atual.status !== esperado) return null;
      const [linha] = mudanca
        ? await tx
            .select(projecao)
            .from(imoveis)
            .where(
              and(
                eq(imoveis.tenantId, nova.tenantId),
                eq(imoveis.empresaId, nova.empresaId),
                eq(imoveis.id, mudanca.id),
              ),
            )
            .for("update")
        : [];
      const resultado = prepararDecisao(
        sugestaoDeLinha(atual),
        nova,
        esperado,
        linha ? imovelDeLinha(linha as LinhaImovel) : null,
        mudanca,
      );
      if (!resultado) return null;
      if (resultado.imovel) {
        await tx
          .update(imoveis)
          .set({
            descricao: resultado.imovel.descricao,
            precoVenda: txt(resultado.imovel.precoVenda),
            atualizadoEm: resultado.imovel.atualizadoEm,
          })
          .where(
            and(
              eq(imoveis.tenantId, nova.tenantId),
              eq(imoveis.empresaId, nova.empresaId),
              eq(imoveis.id, resultado.imovel.id),
            ),
          );
      }
      await tx
        .update(sugestoes)
        .set(resultado.sugestao)
        .where(
          and(
            eq(sugestoes.tenantId, nova.tenantId),
            eq(sugestoes.empresaId, nova.empresaId),
            eq(sugestoes.id, nova.id),
          ),
        );
      return resultado.sugestao;
    });
  }

  async salvarSugestao(s: SugestaoAgente) {
    await comTenant(this.banco, s.tenantId, (tx) =>
      tx
        .insert(sugestoes)
        .values(s)
        .onConflictDoUpdate({ target: sugestoes.id, set: { ...s } }),
    );
    return s;
  }

  async obterSugestao(tenantId: string, id: string) {
    const [l] = await comTenant(this.banco, tenantId, (tx) =>
      tx
        .select()
        .from(sugestoes)
        .where(and(eq(sugestoes.tenantId, tenantId), eq(sugestoes.id, id))),
    );
    return l ? sugestaoDeLinha(l) : null;
  }

  async listarSugestoes(tenantId: string, empresaId: string, filtro?: FiltroSugestoes) {
    const linhas = await comTenant(this.banco, tenantId, (tx) =>
      tx
        .select()
        .from(sugestoes)
        .where(
          and(
            eq(sugestoes.tenantId, tenantId),
            eq(sugestoes.empresaId, empresaId),
            filtro?.status?.length ? inArray(sugestoes.status, filtro.status) : undefined,
            filtro?.agente?.length ? inArray(sugestoes.agente, filtro.agente) : undefined,
            filtro?.desde ? gte(sugestoes.criadoEm, filtro.desde) : undefined,
          ),
        )
        .orderBy(desc(sugestoes.criadoEm)),
    );
    return linhas.map(sugestaoDeLinha);
  }

  async chavesSugeridas(tenantId: string, empresaId: string) {
    const linhas = await comTenant(this.banco, tenantId, (tx) =>
      tx
        .select({ chave: sugestoes.chave })
        .from(sugestoes)
        .where(and(eq(sugestoes.tenantId, tenantId), eq(sugestoes.empresaId, empresaId))),
    );
    return new Set(linhas.flatMap((l) => l.chave.split("|")));
  }

  async salvarExecucao(e: ExecucaoAgente) {
    await comTenant(this.banco, e.tenantId, (tx) => tx.insert(execucoesAgente).values(e));
  }

  async listarExecucoes(tenantId: string, empresaId: string, limite: number) {
    const linhas = await comTenant(this.banco, tenantId, (tx) =>
      tx
        .select()
        .from(execucoesAgente)
        .where(and(eq(execucoesAgente.tenantId, tenantId), eq(execucoesAgente.empresaId, empresaId)))
        .orderBy(desc(execucoesAgente.inicio))
        .limit(limite),
    );
    return linhas.map((l) => ({ ...l, agente: l.agente as AgenteId }));
  }

  async obterConfigAgentes(tenantId: string, empresaId: string) {
    const [l] = await comTenant(this.banco, tenantId, (tx) =>
      tx
        .select()
        .from(configAgentes)
        .where(and(eq(configAgentes.tenantId, tenantId), eq(configAgentes.empresaId, empresaId))),
    );
    return (l?.config ?? {}) as Partial<ConfigAgentes>;
  }

  async salvarConfigAgentes(tenantId: string, empresaId: string, config: ConfigAgentes) {
    await comTenant(this.banco, tenantId, (tx) =>
      tx
        .insert(configAgentes)
        .values({ tenantId, empresaId, config })
        .onConflictDoUpdate({
          target: [configAgentes.tenantId, configAgentes.empresaId],
          set: { config, atualizadoEm: new Date() },
        }),
    );
  }

  async registrarAuditoria(r: RegistroAuditoria) {
    await comTenant(this.banco, r.tenantId, (tx) => tx.insert(auditoria).values(r));
  }

  async listarAuditoria(tenantId: string, empresaId: string, limite: number) {
    return comTenant(this.banco, tenantId, (tx) =>
      tx
        .select()
        .from(auditoria)
        .where(and(eq(auditoria.tenantId, tenantId), eq(auditoria.empresaId, empresaId)))
        .orderBy(desc(auditoria.criadoEm))
        .limit(limite),
    );
  }
}

function sugestaoDeLinha(l: typeof sugestoes.$inferSelect): SugestaoAgente {
  return {
    ...l,
    agente: l.agente as SugestaoAgente["agente"],
    tipo: l.tipo as SugestaoAgente["tipo"],
    proposta: l.proposta as SugestaoAgente["proposta"],
    origem: l.origem as SugestaoAgente["origem"],
    status: l.status as SugestaoAgente["status"],
  };
}
