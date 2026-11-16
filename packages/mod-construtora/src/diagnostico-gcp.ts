/**
 * Diagnóstico real dos 7 pilares do Google Cloud usados pela plataforma.
 *
 * Cada pilar é uma chamada à API do serviço, feita com a identidade do próprio Cloud Run (servidor de
 * metadados). Nada é escrito à mão: estado, latência e métricas vêm da resposta. Quando a chamada falha, o
 * pilar diz por quê (sem permissão, não configurado, falha). Fora do Cloud Run não há identidade do GCP e
 * todos os pilares ficam "NÃO VERIFICADO".
 *
 * O resultado nunca carrega o token, a URL do banco nem conteúdo de segredos: só nomes de recursos,
 * contagens e estados.
 */

export type EstadoPilar = "OPERACIONAL" | "ATENÇÃO" | "FALHA" | "SEM PERMISSÃO" | "NÃO CONFIGURADO" | "NÃO VERIFICADO";

export type CategoriaPilar =
  | "IA & Machine Learning"
  | "Compute Serverless"
  | "CI/CD & DevOps"
  | "Armazenamento & Mídia"
  | "Segurança & Chaves"
  | "Observabilidade"
  | "Bancos & Mensageria";

export interface PilarDiagnosticado {
  id: string;
  nome: string;
  categoria: CategoriaPilar;
  servicoGcp: string;
  status: EstadoPilar;
  recursoPrincipal: string;
  detalheTecnico: string;
  metricasChave: Record<string, string | number | boolean>;
  regiao: string;
  /** Tempo da chamada à API, medido nesta consulta. */
  latenciaMs: number | null;
  /** API consultada (sem parâmetros sensíveis). */
  fonte: string;
  consultadoEm: string;
}

export interface DiagnosticoGcp {
  projetoId: string;
  ambiente: "Cloud Run" | "Fora do Cloud Run";
  regiaoPadrao: string;
  /** Média das latências das chamadas que responderam. */
  latenciaMediaRedeMs: number | null;
  /** Disponibilidade histórica não é medida aqui. */
  tempoAtividadePercentual: null;
  resumo: Record<EstadoPilar, number>;
  pilares: PilarDiagnosticado[];
  geradoEm: string;
}

type Buscar = (url: string, init?: RequestInit) => Promise<Response>;

export interface DependenciasDiagnostico {
  buscar?: Buscar;
  ambiente?: Record<string, string | undefined>;
  agora?: () => Date;
  relogio?: () => number;
  /** Limite de cada chamada. */
  limiteMs?: number;
}

const METADADOS = "http://metadata.google.internal/computeMetadata/v1";
/** Erros de aplicação por hora a partir dos quais o pilar de observabilidade pede atenção. */
export const LIMITE_ERROS_HORA = 10;

const DEFINICOES: { id: string; nome: string; categoria: CategoriaPilar }[] = [
  { id: "gcp-vertex-ai", nome: "Vertex AI", categoria: "IA & Machine Learning" },
  { id: "gcp-cloud-run", nome: "Cloud Run", categoria: "Compute Serverless" },
  { id: "gcp-cloud-build", nome: "Cloud Build", categoria: "CI/CD & DevOps" },
  { id: "gcp-cloud-storage", nome: "Cloud Storage", categoria: "Armazenamento & Mídia" },
  { id: "gcp-secret-manager", nome: "Secret Manager", categoria: "Segurança & Chaves" },
  { id: "gcp-cloud-logging", nome: "Cloud Logging", categoria: "Observabilidade" },
  { id: "gcp-cloud-sql-pubsub", nome: "Cloud SQL / Pub/Sub", categoria: "Bancos & Mensageria" },
];

interface Resposta {
  ok: boolean;
  status: number;
  json: unknown;
  ms: number;
}

class SemResposta extends Error {}
class ErroHttp extends Error {
  readonly resposta: Resposta;
  constructor(resposta: Resposta) {
    super(`HTTP ${resposta.status}`);
    this.resposta = resposta;
  }
}

function estadoPorHttp(status: number): EstadoPilar {
  if (status === 401 || status === 403) return "SEM PERMISSÃO";
  if (status === 404) return "NÃO CONFIGURADO";
  return "FALHA";
}

function textoHttp(status: number): string {
  if (status === 401 || status === 403) return `A conta do serviço não tem permissão nesta API (HTTP ${status}).`;
  if (status === 404) return "O recurso configurado não existe no projeto (HTTP 404).";
  return `A API respondeu com erro (HTTP ${status}).`;
}

const obj = (v: unknown): Record<string, unknown> => (v && typeof v === "object" ? (v as Record<string, unknown>) : {});
const lista = (v: unknown): unknown[] => (Array.isArray(v) ? v : []);
const str = (v: unknown, padrao = ""): string => (typeof v === "string" ? v : padrao);

/** Nome do bucket a partir de "gs://bucket/pasta" ou "bucket". */
export function nomeBucket(valor: string | undefined): string | null {
  const nome = valor
    ?.trim()
    .replace(/^gs:\/\//, "")
    .split("/")[0];
  return nome && /^[a-z0-9][a-z0-9._-]{1,220}[a-z0-9]$/.test(nome) ? nome : null;
}

/** Instância do Cloud SQL a partir do soquete /cloudsql/projeto:regiao:instancia da URL do banco. */
export function instanciaCloudSql(ambiente: Record<string, string | undefined>): string | null {
  const direta = ambiente.CLOUD_SQL_INSTANCIA?.trim();
  if (direta && /^[a-z0-9-]+:[a-z0-9-]+:[a-z0-9-]+$/.test(direta)) return direta;
  const m = /\/cloudsql\/([a-z0-9-]+:[a-z0-9-]+:[a-z0-9-]+)/.exec(ambiente.DATABASE_URL ?? "");
  return m?.[1] ?? null;
}

let cache: { ate: number; valor: DiagnosticoGcp } | null = null;
/** Só para testes. */
export function limparCacheDiagnostico() {
  cache = null;
}

export async function diagnosticarGcp(dep: DependenciasDiagnostico = {}): Promise<DiagnosticoGcp> {
  const ambiente = dep.ambiente ?? process.env;
  const agora = dep.agora ?? (() => new Date());
  const relogio = dep.relogio ?? (() => performance.now());
  const buscar: Buscar = dep.buscar ?? ((u, i) => fetch(u, i));
  const limiteMs = dep.limiteMs ?? 5000;
  const usarCache = !dep.buscar;
  if (usarCache && cache && cache.ate > Date.now()) return cache.valor;

  const geradoEm = agora().toISOString();
  const servico = ambiente.K_SERVICE;
  const projetoAmbiente =
    ambiente.GOOGLE_CLOUD_PROJECT || ambiente.GCP_PROJECT || ambiente.GCLOUD_PROJECT || "Não informado";

  const naoVerificado = (motivo: string, projetoId = projetoAmbiente, regiao = "Não verificada"): DiagnosticoGcp =>
    montar(
      projetoId,
      "Fora do Cloud Run",
      regiao,
      DEFINICOES.map((d) => ({
        ...d,
        servicoGcp: d.nome,
        status: "NÃO VERIFICADO",
        recursoPrincipal: "Não consultado",
        detalheTecnico: motivo,
        metricasChave: {},
        regiao,
        latenciaMs: null,
        fonte: "—",
        consultadoEm: geradoEm,
      })),
      geradoEm,
    );

  if (!servico) return naoVerificado("Processo fora do Cloud Run: não há identidade do GCP para consultar as APIs.");

  const pedir = async (url: string, init: RequestInit = {}, token?: string): Promise<Resposta> => {
    const inicio = relogio();
    let r: Response;
    try {
      r = await buscar(url, {
        ...init,
        redirect: "error",
        signal: AbortSignal.timeout(limiteMs),
        headers: {
          ...(init.headers as Record<string, string> | undefined),
          ...(token ? { Authorization: `Bearer ${token}` } : { "Metadata-Flavor": "Google" }),
        },
      });
    } catch {
      throw new SemResposta("sem resposta");
    }
    const ms = Math.max(0, Math.round(relogio() - inicio));
    let json: unknown = null;
    try {
      json = r.headers.get("content-type")?.includes("json") ? await r.json() : await r.text();
    } catch {
      json = null;
    }
    return { ok: r.ok, status: r.status, json, ms };
  };

  let token: string;
  let projetoId: string;
  let regiao: string;
  try {
    const [t, p, rg] = await Promise.all([
      pedir(`${METADADOS}/instance/service-accounts/default/token`),
      pedir(`${METADADOS}/project/project-id`),
      pedir(`${METADADOS}/instance/region`),
    ]);
    token = str(obj(t.json).access_token);
    projetoId = typeof p.json === "string" && p.json.trim() ? p.json.trim() : projetoAmbiente;
    regiao = typeof rg.json === "string" && rg.json.trim() ? (rg.json.trim().split("/").pop() ?? "") : "";
    if (!t.ok || !token) throw new Error();
  } catch {
    return naoVerificado("O servidor de metadados do Cloud Run não entregou a identidade do serviço.");
  }
  regiao ||= ambiente.GCP_REGION || "us-central1";

  type Parcial = Omit<PilarDiagnosticado, "id" | "nome" | "categoria" | "servicoGcp" | "consultadoEm">;
  const comErro =
    (fonte: string, regiaoPilar: string, recurso: string) =>
    (e: unknown, r?: Resposta): Parcial => ({
      status: r ? estadoPorHttp(r.status) : "FALHA",
      recursoPrincipal: recurso,
      detalheTecnico: r
        ? textoHttp(r.status)
        : e instanceof SemResposta
          ? "A API não respondeu no prazo."
          : "Erro ao ler a resposta.",
      metricasChave: {},
      regiao: regiaoPilar,
      latenciaMs: r?.ms ?? null,
      fonte,
    });
  const executar = async (
    fonte: string,
    regiaoPilar: string,
    recurso: string,
    fn: () => Promise<Parcial>,
  ): Promise<Parcial> => {
    try {
      return await fn();
    } catch (e) {
      if (e instanceof ErroHttp) return comErro(fonte, regiaoPilar, recurso)(e, e.resposta);
      return comErro(fonte, regiaoPilar, recurso)(e);
    }
  };
  const api = async (url: string, init: RequestInit = {}) => {
    const r = await pedir(url, init, token);
    if (!r.ok) throw new ErroHttp(r);
    return r;
  };

  // 1. Vertex AI: o modelo configurado responde (countTokens não gera texto nem custo de geração).
  const vertex = async (): Promise<Parcial> => {
    const modelo = ambiente.IA_MODELO_VERTEX?.trim();
    const regiaoV = ambiente.IA_VERTEX_REGIAO?.trim() || regiao;
    const projetoV = ambiente.IA_VERTEX_PROJETO?.trim() || projetoId;
    const fonte = "aiplatform.googleapis.com · countTokens";
    if (!modelo || !/^[a-zA-Z0-9._@-]{2,80}$/.test(modelo) || !/^[a-z0-9-]{2,40}$/.test(regiaoV))
      return {
        status: "NÃO CONFIGURADO",
        recursoPrincipal: "Modelo não informado",
        detalheTecnico: "IA_MODELO_VERTEX não está definido no serviço.",
        metricasChave: {},
        regiao: regiaoV,
        latenciaMs: null,
        fonte,
      };
    return executar(fonte, regiaoV, modelo, async () => {
      const host = regiaoV === "global" ? "aiplatform.googleapis.com" : `${regiaoV}-aiplatform.googleapis.com`;
      const r = await api(
        `https://${host}/v1/projects/${projetoV}/locations/${regiaoV}/publishers/google/models/${modelo}:countTokens`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ contents: [{ role: "user", parts: [{ text: "diagnóstico da plataforma" }] }] }),
        },
      );
      const tokens = Number(obj(r.json).totalTokens ?? 0);
      return {
        status: "OPERACIONAL",
        recursoPrincipal: modelo,
        detalheTecnico: `O modelo ${modelo} respondeu à contagem de tokens no projeto ${projetoV}.`,
        metricasChave: { modelo, tokensDoTeste: tokens, projeto: projetoV },
        regiao: regiaoV,
        latenciaMs: r.ms,
        fonte,
      };
    });
  };

  // 2. Cloud Run: o serviço, a revisão com tráfego e se esta instância é a revisão ativa.
  const cloudRun = (): Promise<Parcial> =>
    executar("run.googleapis.com · services.get", regiao, servico, async () => {
      const r = await api(
        `https://run.googleapis.com/v2/projects/${projetoId}/locations/${regiao}/services/${servico}`,
      );
      const s = obj(r.json);
      const trafego = lista(s.trafficStatuses).map(obj);
      const ativa = trafego.find((t) => Number(t.percent ?? 0) === 100) ?? trafego[0] ?? {};
      const revisaoAtiva = str(ativa.revision).split("/").pop() || "não informada";
      const condicao = obj(s.terminalCondition);
      const pronto = str(condicao.state) === "CONDITION_SUCCEEDED";
      const estaInstancia = ambiente.K_REVISION ?? "";
      const escala = obj(obj(s.template).scaling);
      return {
        status: pronto ? "OPERACIONAL" : "ATENÇÃO",
        recursoPrincipal: revisaoAtiva,
        detalheTecnico: pronto
          ? `Serviço ${servico} pronto; ${Number(ativa.percent ?? 0)}% do tráfego na revisão ${revisaoAtiva}.`
          : `Serviço ${servico} não está pronto: ${str(condicao.message, "sem mensagem")}.`,
        metricasChave: {
          revisaoAtiva,
          trafegoPercentual: Number(ativa.percent ?? 0),
          estaInstanciaEhARevisaoAtiva: !!estaInstancia && estaInstancia === revisaoAtiva,
          ultimaRevisaoPronta: str(s.latestReadyRevision).split("/").pop() || "não informada",
          maxInstancias: Number(escala.maxInstanceCount ?? 0) || "padrão",
          processoEmExecucaoSegundos: Math.round(process.uptime()),
        },
        regiao,
        latenciaMs: r.ms,
        fonte: "run.googleapis.com · services.get",
      };
    });

  // 3. Cloud Build: os últimos builds do projeto.
  const cloudBuild = (): Promise<Parcial> =>
    executar("cloudbuild.googleapis.com · builds.list", "global", "builds do projeto", async () => {
      const r = await api(`https://cloudbuild.googleapis.com/v1/projects/${projetoId}/builds?pageSize=10`);
      const builds = lista(obj(r.json).builds).map(obj);
      const ultimo = builds[0] ?? {};
      const falhas = builds.filter((b) => ["FAILURE", "INTERNAL_ERROR", "TIMEOUT"].includes(str(b.status))).length;
      const statusUltimo = str(ultimo.status, "nenhum");
      return {
        status: !builds.length
          ? "ATENÇÃO"
          : ["SUCCESS", "WORKING", "QUEUED"].includes(statusUltimo)
            ? "OPERACIONAL"
            : "ATENÇÃO",
        recursoPrincipal: str(ultimo.id).slice(0, 8) || "sem builds",
        detalheTecnico: builds.length
          ? `Último build ${statusUltimo} em ${str(ultimo.createTime, "data desconhecida")}; ${falhas} falha(s) nos últimos ${builds.length}.`
          : "Nenhum build encontrado no projeto.",
        metricasChave: {
          ultimoBuild: statusUltimo,
          ultimoBuildEm: str(ultimo.createTime, "—"),
          falhasNosUltimos: falhas,
          buildsConsultados: builds.length,
        },
        regiao: "global",
        latenciaMs: r.ms,
        fonte: "cloudbuild.googleapis.com · builds.list",
      };
    });

  // 4. Cloud Storage: o bucket de documentos configurado.
  const storage = (): Promise<Parcial> => {
    const bucket = nomeBucket(ambiente.DOCUMENTOS_GCS) ?? nomeBucket(ambiente.CONSTRUTORA_UPLOAD_BUCKET);
    const fonte = "storage.googleapis.com · buckets.get";
    if (!bucket)
      return Promise.resolve({
        status: "NÃO CONFIGURADO",
        recursoPrincipal: "Bucket não informado",
        detalheTecnico: "DOCUMENTOS_GCS não está definido no serviço.",
        metricasChave: {},
        regiao: "—",
        latenciaMs: null,
        fonte,
      });
    return executar(fonte, "—", bucket, async () => {
      const r = await api(
        `https://storage.googleapis.com/storage/v1/b/${bucket}?fields=name,location,storageClass,versioning,iamConfiguration`,
      );
      const b = obj(r.json);
      const iam = obj(b.iamConfiguration);
      const publico = str(iam.publicAccessPrevention) !== "enforced";
      return {
        status: publico ? "ATENÇÃO" : "OPERACIONAL",
        recursoPrincipal: bucket,
        detalheTecnico: publico
          ? `Bucket ${bucket} acessível, mas sem bloqueio de acesso público imposto.`
          : `Bucket ${bucket} acessível, com acesso público bloqueado.`,
        metricasChave: {
          localizacao: str(b.location, "—"),
          classe: str(b.storageClass, "—"),
          versionamento: !!obj(b.versioning).enabled,
          acessoUniforme: !!obj(iam.uniformBucketLevelAccess).enabled,
          bloqueioAcessoPublico: str(iam.publicAccessPrevention, "não informado"),
        },
        regiao: str(b.location, "—").toLowerCase(),
        latenciaMs: r.ms,
        fonte,
      };
    });
  };

  // 5. Secret Manager: só metadados (quantidade), nunca o conteúdo.
  const segredos = (): Promise<Parcial> =>
    executar("secretmanager.googleapis.com · secrets.list", "global", "segredos do projeto", async () => {
      let total = 0;
      let pagina = "";
      let ms = 0;
      for (let i = 0; i < 5; i++) {
        const r = await api(
          `https://secretmanager.googleapis.com/v1/projects/${projetoId}/secrets?pageSize=250${pagina ? `&pageToken=${encodeURIComponent(pagina)}` : ""}`,
        );
        ms += r.ms;
        total += lista(obj(r.json).secrets).length;
        pagina = str(obj(r.json).nextPageToken);
        if (!pagina) break;
      }
      return {
        status: "OPERACIONAL",
        recursoPrincipal: `${total} segredos`,
        detalheTecnico: `A conta do serviço lista os segredos do projeto (${total}). O conteúdo não é lido.`,
        metricasChave: { segredosNoProjeto: total },
        regiao: "global",
        latenciaMs: ms,
        fonte: "secretmanager.googleapis.com · secrets.list",
      };
    });

  // 6. Cloud Logging: erros deste serviço na última hora.
  const logging = (): Promise<Parcial> =>
    executar("logging.googleapis.com · entries.list", regiao, servico, async () => {
      const desde = new Date(agora().getTime() - 3_600_000).toISOString();
      const r = await api("https://logging.googleapis.com/v2/entries:list", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          resourceNames: [`projects/${projetoId}`],
          filter: `resource.type="cloud_run_revision" AND resource.labels.service_name="${servico}" AND severity>=ERROR AND timestamp>="${desde}"`,
          orderBy: "timestamp desc",
          pageSize: 100,
        }),
      });
      const entradas = lista(obj(r.json).entries).map(obj);
      const erros = entradas.length;
      const mais = !!str(obj(r.json).nextPageToken);
      return {
        status: erros >= LIMITE_ERROS_HORA ? "ATENÇÃO" : "OPERACIONAL",
        recursoPrincipal: servico,
        detalheTecnico: `${mais ? "100 ou mais" : erros} registro(s) de erro do serviço na última hora.`,
        metricasChave: {
          errosUltimaHora: mais ? "100+" : erros,
          ultimoErroEm: str(entradas[0]?.timestamp, "—"),
        },
        regiao,
        latenciaMs: r.ms,
        fonte: "logging.googleapis.com · entries.list",
      };
    });

  // 7. Cloud SQL (instância do banco) e Pub/Sub (tópicos do projeto).
  const banco = async (): Promise<Parcial> => {
    const instancia = instanciaCloudSql(ambiente);
    const fonte = "sqladmin.googleapis.com · instances.get + pubsub.googleapis.com · topics.list";
    if (!instancia)
      return {
        status: "NÃO CONFIGURADO",
        recursoPrincipal: "Instância não informada",
        detalheTecnico: "A URL do banco não usa o soquete do Cloud SQL e CLOUD_SQL_INSTANCIA não está definido.",
        metricasChave: {},
        regiao,
        latenciaMs: null,
        fonte,
      };
    const [projetoSql, regiaoSql, nome] = instancia.split(":") as [string, string, string];
    return executar(fonte, regiaoSql, nome, async () => {
      const sql = await api(`https://sqladmin.googleapis.com/v1/projects/${projetoSql}/instances/${nome}`);
      const i = obj(sql.json);
      const cfg = obj(i.settings);
      const estado = str(i.state, "desconhecido");
      let topicos: number | string = "sem permissão";
      let msPubsub = 0;
      try {
        const ps = await api(`https://pubsub.googleapis.com/v1/projects/${projetoId}/topics?pageSize=100`);
        topicos = lista(obj(ps.json).topics).length;
        msPubsub = ps.ms;
      } catch (e) {
        topicos = e instanceof ErroHttp ? `HTTP ${e.resposta.status}` : "sem resposta";
      }
      const backup = !!obj(cfg.backupConfiguration).enabled;
      return {
        status: estado === "RUNNABLE" && backup ? "OPERACIONAL" : estado === "RUNNABLE" ? "ATENÇÃO" : "FALHA",
        recursoPrincipal: nome,
        detalheTecnico:
          estado === "RUNNABLE"
            ? `Instância ${nome} em execução${backup ? ", com backup automático" : ", SEM backup automático"}.`
            : `Instância ${nome} no estado ${estado}.`,
        metricasChave: {
          estado,
          versao: str(i.databaseVersion, "—"),
          maquina: str(cfg.tier, "—"),
          altaDisponibilidade: str(cfg.availabilityType) === "REGIONAL",
          backupAutomatico: backup,
          topicosPubSub: topicos,
        },
        regiao: regiaoSql,
        latenciaMs: sql.ms + msPubsub,
        fonte,
      };
    });
  };

  const partes = await Promise.all([vertex(), cloudRun(), cloudBuild(), storage(), segredos(), logging(), banco()]);
  const consultadoEm = agora().toISOString();
  const pilares = DEFINICOES.map((d, i) => ({ ...d, servicoGcp: d.nome, consultadoEm, ...partes[i]! }));
  const valor = montar(projetoId, "Cloud Run", regiao, pilares, geradoEm);
  if (usarCache) cache = { ate: Date.now() + 30_000, valor };
  return valor;
}

function montar(
  projetoId: string,
  ambiente: DiagnosticoGcp["ambiente"],
  regiaoPadrao: string,
  pilares: PilarDiagnosticado[],
  geradoEm: string,
): DiagnosticoGcp {
  const resumo: Record<EstadoPilar, number> = {
    OPERACIONAL: 0,
    ATENÇÃO: 0,
    FALHA: 0,
    "SEM PERMISSÃO": 0,
    "NÃO CONFIGURADO": 0,
    "NÃO VERIFICADO": 0,
  };
  for (const p of pilares) resumo[p.status]++;
  const medidas = pilares
    .filter((p) => p.latenciaMs !== null && ["OPERACIONAL", "ATENÇÃO"].includes(p.status))
    .map((p) => p.latenciaMs as number);
  return {
    projetoId,
    ambiente,
    regiaoPadrao,
    latenciaMediaRedeMs: medidas.length ? Math.round(medidas.reduce((a, b) => a + b, 0) / medidas.length) : null,
    tempoAtividadePercentual: null,
    resumo,
    pilares,
    geradoEm,
  };
}
