import { describe, expect, it } from "vitest";
import { diagnosticarGcp, instanciaCloudSql, LIMITE_ERROS_HORA, nomeBucket } from "./diagnostico-gcp.ts";

const TOKEN = "ya29.token-de-teste-nao-pode-vazar";
const ambienteCloudRun = {
  K_SERVICE: "guimaraes-teste",
  K_REVISION: "guimaraes-teste-00500-abc",
  IA_MODELO_VERTEX: "gemini-2.5-flash",
  IA_VERTEX_REGIAO: "us-central1",
  DOCUMENTOS_GCS: "gs://guimaraes-documentos/arquivos",
  DATABASE_URL: "postgresql://usuario:senha-secreta@/banco?host=/cloudsql/projeto-x:us-central1:guimaraes-pg",
};

type Rota = (url: string, init?: RequestInit) => { status: number; json?: unknown; texto?: string } | undefined;

function falso(rotas: Rota[], chamadas: { url: string; auth?: string }[] = []) {
  return async (url: string, init?: RequestInit) => {
    const h = (init?.headers ?? {}) as Record<string, string>;
    chamadas.push({ url, auth: h.Authorization });
    for (const r of rotas) {
      const res = r(url, init);
      if (res)
        return new Response(res.texto ?? JSON.stringify(res.json ?? {}), {
          status: res.status,
          headers: { "content-type": res.texto !== undefined ? "text/plain" : "application/json" },
        });
    }
    return new Response("{}", { status: 500, headers: { "content-type": "application/json" } });
  };
}

const metadados: Rota = (url) => {
  if (url.endsWith("/token")) return { status: 200, json: { access_token: TOKEN, expires_in: 3599 } };
  if (url.endsWith("/project/project-id")) return { status: 200, texto: "projeto-x" };
  if (url.endsWith("/instance/region")) return { status: 200, texto: "projects/123/regions/us-central1" };
  return undefined;
};

const tudoCerto: Rota = (url) => {
  if (url.includes(":countTokens")) return { status: 200, json: { totalTokens: 5 } };
  if (url.includes("run.googleapis.com"))
    return {
      status: 200,
      json: {
        terminalCondition: { state: "CONDITION_SUCCEEDED" },
        trafficStatuses: [{ revision: "guimaraes-teste-00500-abc", percent: 100 }],
        latestReadyRevision:
          "projects/projeto-x/locations/us-central1/services/guimaraes-teste/revisions/guimaraes-teste-00500-abc",
        template: { scaling: { maxInstanceCount: 10 } },
      },
    };
  if (url.includes("cloudbuild"))
    return {
      status: 200,
      json: { builds: [{ id: "abcdef123456", status: "SUCCESS", createTime: "2026-11-16T10:00:00Z" }] },
    };
  if (url.includes("storage.googleapis.com"))
    return {
      status: 200,
      json: {
        name: "guimaraes-documentos",
        location: "US-CENTRAL1",
        storageClass: "STANDARD",
        versioning: { enabled: true },
        iamConfiguration: { uniformBucketLevelAccess: { enabled: true }, publicAccessPrevention: "enforced" },
      },
    };
  if (url.includes("secretmanager")) return { status: 200, json: { secrets: [{ name: "a" }, { name: "b" }] } };
  if (url.includes("logging.googleapis.com")) return { status: 200, json: { entries: [] } };
  if (url.includes("sqladmin"))
    return {
      status: 200,
      json: {
        state: "RUNNABLE",
        databaseVersion: "POSTGRES_16",
        settings: { tier: "db-custom-2-7680", availabilityType: "ZONAL", backupConfiguration: { enabled: true } },
      },
    };
  if (url.includes("pubsub")) return { status: 200, json: { topics: [{ name: "t1" }] } };
  return undefined;
};

let passo = 0;
const relogio = () => (passo += 7);

describe("diagnóstico real do Google Cloud", () => {
  it("fora do Cloud Run não inventa nada: todos os pilares ficam não verificados", async () => {
    const chamadas: { url: string }[] = [];
    const d = await diagnosticarGcp({ ambiente: {}, buscar: falso([], chamadas) });
    expect(chamadas).toHaveLength(0);
    expect(d.pilares).toHaveLength(7);
    expect(d.pilares.every((p) => p.status === "NÃO VERIFICADO")).toBe(true);
    expect(d.latenciaMediaRedeMs).toBeNull();
    expect(d.ambiente).toBe("Fora do Cloud Run");
  });

  it("consulta as 7 APIs com o token do serviço e mede a latência de cada uma", async () => {
    const chamadas: { url: string; auth?: string }[] = [];
    const d = await diagnosticarGcp({
      ambiente: ambienteCloudRun,
      buscar: falso([metadados, tudoCerto], chamadas),
      relogio,
    });
    expect(d.resumo.OPERACIONAL).toBe(7);
    expect(d.projetoId).toBe("projeto-x");
    expect(d.regiaoPadrao).toBe("us-central1");
    for (const api of [
      "aiplatform",
      "run.googleapis",
      "cloudbuild",
      "storage.googleapis",
      "secretmanager",
      "logging",
      "sqladmin",
      "pubsub",
    ])
      expect(
        chamadas.some((c) => c.url.includes(api) && c.auth === `Bearer ${TOKEN}`),
        api,
      ).toBe(true);
    expect(d.pilares.every((p) => typeof p.latenciaMs === "number")).toBe(true);
    expect(d.latenciaMediaRedeMs).toEqual(expect.any(Number));
    const run = d.pilares.find((p) => p.servicoGcp === "Cloud Run")!;
    expect(run.metricasChave.revisaoAtiva).toBe("guimaraes-teste-00500-abc");
    expect(run.metricasChave.estaInstanciaEhARevisaoAtiva).toBe(true);
    const sql = d.pilares.find((p) => p.id === "gcp-cloud-sql-pubsub")!;
    expect(sql.recursoPrincipal).toBe("guimaraes-pg");
    expect(sql.metricasChave.topicosPubSub).toBe(1);
  });

  it("nunca devolve o token, a senha do banco nem valores de demonstração", async () => {
    const d = await diagnosticarGcp({ ambiente: ambienteCloudRun, buscar: falso([metadados, tudoCerto]), relogio });
    const texto = JSON.stringify(d);
    expect(texto).not.toContain(TOKEN);
    expect(texto).not.toContain("senha-secreta");
    for (const fixo of ["18 ms", "100% OPERACIONAL", "compras180c", "7d287829"]) expect(texto).not.toContain(fixo);
  });

  it("sem permissão e recurso inexistente aparecem como tais, sem derrubar os outros pilares", async () => {
    const negar: Rota = (url) => {
      if (url.includes("secretmanager")) return { status: 403, json: { error: { message: "negado" } } };
      if (url.includes("storage.googleapis.com")) return { status: 404, json: {} };
      return undefined;
    };
    const d = await diagnosticarGcp({
      ambiente: ambienteCloudRun,
      buscar: falso([metadados, negar, tudoCerto]),
      relogio,
    });
    expect(d.pilares.find((p) => p.servicoGcp === "Secret Manager")?.status).toBe("SEM PERMISSÃO");
    expect(d.pilares.find((p) => p.servicoGcp === "Cloud Storage")?.status).toBe("NÃO CONFIGURADO");
    expect(d.resumo.OPERACIONAL).toBe(5);
  });

  it("pede atenção com build quebrado, muitos erros no log ou banco sem backup", async () => {
    const ruim: Rota = (url) => {
      if (url.includes("cloudbuild")) return { status: 200, json: { builds: [{ id: "x", status: "FAILURE" }] } };
      if (url.includes("logging.googleapis.com"))
        return {
          status: 200,
          json: { entries: Array.from({ length: LIMITE_ERROS_HORA }, (_, i) => ({ timestamp: `t${i}` })) },
        };
      if (url.includes("sqladmin"))
        return { status: 200, json: { state: "RUNNABLE", settings: { backupConfiguration: { enabled: false } } } };
      return undefined;
    };
    const d = await diagnosticarGcp({
      ambiente: ambienteCloudRun,
      buscar: falso([metadados, ruim, tudoCerto]),
      relogio,
    });
    expect(d.pilares.find((p) => p.servicoGcp === "Cloud Build")?.status).toBe("ATENÇÃO");
    expect(d.pilares.find((p) => p.servicoGcp === "Cloud Logging")?.status).toBe("ATENÇÃO");
    expect(d.pilares.find((p) => p.id === "gcp-cloud-sql-pubsub")?.status).toBe("ATENÇÃO");
  });

  it("API que não responde vira falha, e sem metadados nada é consultado", async () => {
    const sem = await diagnosticarGcp({ ambiente: ambienteCloudRun, buscar: falso([]) });
    expect(sem.pilares.every((p) => p.status === "NÃO VERIFICADO")).toBe(true);
    const caiu = async (url: string, init?: RequestInit) => {
      if (url.includes("cloudbuild")) throw new Error("rede");
      return falso([metadados, tudoCerto])(url, init);
    };
    const d = await diagnosticarGcp({ ambiente: ambienteCloudRun, buscar: caiu, relogio });
    const build = d.pilares.find((p) => p.servicoGcp === "Cloud Build")!;
    expect(build.status).toBe("FALHA");
    expect(build.detalheTecnico).toContain("não respondeu");
  });

  it("lê bucket e instância sem expor a URL do banco", () => {
    expect(nomeBucket("gs://meu-bucket/pasta")).toBe("meu-bucket");
    expect(nomeBucket("../x")).toBeNull();
    expect(instanciaCloudSql({ DATABASE_URL: ambienteCloudRun.DATABASE_URL })).toBe(
      "projeto-x:us-central1:guimaraes-pg",
    );
    expect(instanciaCloudSql({ DATABASE_URL: "postgresql://localhost/banco" })).toBeNull();
  });
});
