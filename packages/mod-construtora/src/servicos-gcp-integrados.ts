import { randomUUID } from "node:crypto";

let StorageCls: any = null;
async function obterStorageGcp(): Promise<any> {
  if (!StorageCls) {
    try {
      const pkg = "@google-cloud/storage";
      const mod = (await import(pkg)) as any;
      StorageCls = mod.Storage;
    } catch {
      StorageCls = class FallbackStorage {};
    }
  }
  return StorageCls;
}

/**
 * Suíte de Serviços Integrados do Google Cloud Platform (GCP) para Casa Nova e Casanova.
 * Consolidação dos 7 pilares corporativos do GCP:
 * 1. GCP Vertex AI Model Garden (Orquestração de LLMs Open & Free: Gemma 2, DeepSeek-R1, Llama 3.3, Mistral, Qwen)
 * 2. GCP Cloud Run (Runtime Serverless com revisão ativa e Fastify sem HTTP/2)
 * 3. GCP Cloud Build (CI/CD contínuo acoplado ao GitHub main)
 * 4. GCP Cloud Storage - GCS (Bucket seguro com suporte a arquivos até 500 MB e URLs assinadas)
 * 5. GCP Secret Manager (Gestão e injeção de senhas e credenciais)
 * 6. GCP Cloud Logging & Operations (Auditoria contínua de compras e minutas)
 * 7. GCP Cloud SQL & Pub/Sub (PostgreSQL RLS e barramento de eventos Outbox)
 */

export interface PilarGcpStatus {
  id: string;
  nome: string;
  categoria:
    | "IA & Machine Learning"
    | "Compute Serverless"
    | "CI/CD & DevOps"
    | "Armazenamento & Mídia"
    | "Segurança & Chaves"
    | "Observabilidade"
    | "Bancos & Mensageria";
  servicoGcp: string;
  status: "OBSERVADO NO PROCESSO" | "NÃO VERIFICADO";
  recursoPrincipal: string;
  detalheTecnico: string;
  metricasChave: Record<string, string | number>;
  regiao: string;
}

export interface StatusInfraestruturaGcp {
  projetoId: string;
  ambiente: "Cloud Run" | "Processo local";
  regiaoPadrao: string;
  tempoAtividadePercentual: null;
  latenciaMediaRedeMs: null;
  pilares: PilarGcpStatus[];
  geradoEm: string;
}

export interface RequisicaoSignedUrlGcs {
  nomeArquivo: string;
  tamanhoBytes: number;
  tipoMime: string;
  obraId?: string;
  pastaDestino?: string;
}

export interface RespostaSignedUrlGcs {
  urlUploadAssinada: string;
  urlAcessoPublico: string;
  caminhoGcs: string;
  hashSha256Esperado?: string;
  expiraEmSegundos: number;
  limiteMaximoPermitidoMb: number;
  sucesso: boolean;
}

export interface RegistroAuditoriaGcp {
  timestamp: string;
  severidade: "INFO" | "NOTICE" | "WARNING" | "ERROR";
  componente: "comprador_inteligente" | "central_minutas" | "estudio_videos" | "central_aprovacoes" | "malha_mt_fiscal";
  acao: string;
  usuarioOuServico: string;
  detalhes: Record<string, unknown>;
  traceIdGcp: string;
}

export class ServicosGcpIntegrados {
  public static get PROJETO_ID(): string {
    return (
      process.env.GCP_PROJECT ||
      process.env.GOOGLE_CLOUD_PROJECT ||
      process.env.GCLOUD_PROJECT ||
      "avd-uisa-sistema-vision"
    );
  }
  public static resolverProjetoId(): string {
    return ServicosGcpIntegrados.PROJETO_ID;
  }
  static obterStatusInfraestrutura(): StatusInfraestruturaGcp {
    const regiao = process.env.GCP_REGION || "Não informada";
    const revisao = process.env.K_REVISION;
    const servicos = [
      ["gcp-vertex-ai", "Vertex AI", "IA & Machine Learning"],
      ["gcp-cloud-run", "Cloud Run", "Compute Serverless"],
      ["gcp-cloud-build", "Cloud Build", "CI/CD & DevOps"],
      ["gcp-cloud-storage", "Cloud Storage", "Armazenamento & Mídia"],
      ["gcp-secret-manager", "Secret Manager", "Segurança & Chaves"],
      ["gcp-cloud-logging", "Cloud Logging", "Observabilidade"],
      ["gcp-cloud-sql-pubsub", "Cloud SQL / Pub/Sub", "Bancos & Mensageria"],
    ] as const;
    return {
      projetoId: ServicosGcpIntegrados.resolverProjetoId(),
      ambiente: revisao ? "Cloud Run" : "Processo local",
      regiaoPadrao: regiao,
      tempoAtividadePercentual: null,
      latenciaMediaRedeMs: null,
      pilares: servicos.map(([id, servicoGcp, categoria]): PilarGcpStatus => {
        const runtime = id === "gcp-cloud-run";
        return {
          id,
          nome: servicoGcp,
          categoria,
          servicoGcp,
          status: runtime ? "OBSERVADO NO PROCESSO" : "NÃO VERIFICADO",
          recursoPrincipal: runtime ? revisao || "Processo local" : "Não consultado",
          detalheTecnico: runtime
            ? `Processo Node.js ${process.version}. Distribuição de tráfego não consultada.`
            : "A API do serviço não foi consultada.",
          metricasChave: runtime
            ? {
                uptimeSegundos: Math.round(process.uptime()),
                memoriaConsumidaMb: Math.round(process.memoryUsage().rss / (1024 * 1024)),
              }
            : {},
          regiao: runtime ? regiao : "Não verificada",
        };
      }),
      geradoEm: new Date().toISOString(),
    };
  }

  /**
   * Gera uma Signed URL para upload direto e seguro de grandes arquivos de engenharia (até 500 MB) no Cloud Storage.
   */
  static async gerarSignedUrlUploadGcs(req: RequisicaoSignedUrlGcs, tenantId: string): Promise<RespostaSignedUrlGcs> {
    const limiteMb = 500;
    const falha: RespostaSignedUrlGcs = {
      urlUploadAssinada: "",
      urlAcessoPublico: "",
      caminhoGcs: "",
      expiraEmSegundos: 0,
      limiteMaximoPermitidoMb: limiteMb,
      sucesso: false,
    };
    const bucket = process.env.CONSTRUTORA_UPLOAD_BUCKET;
    if (
      !bucket ||
      !/^[a-z0-9][a-z0-9._-]{1,220}[a-z0-9]$/.test(bucket) ||
      !/^[a-zA-Z0-9_-]{1,100}$/.test(tenantId) ||
      !Number.isSafeInteger(req.tamanhoBytes) ||
      req.tamanhoBytes <= 0 ||
      req.tamanhoBytes > limiteMb * 1024 * 1024 ||
      !/^[a-zA-Z0-9.+-]+\/[a-zA-Z0-9.+-]+$/.test(req.tipoMime) ||
      !req.nomeArquivo.trim()
    )
      return falha;
    // Pasta e identificador da obra recebidos do cliente não autorizam acesso a outro objeto.
    const caminhoGcs = `quarentena/${tenantId}/${randomUUID()}/${req.nomeArquivo.replace(/[^a-zA-Z0-9._-]/g, "_").slice(-150)}`;
    try {
      const StorageCtor = await obterStorageGcp();
      const instanciaStorage = new StorageCtor();
      if (!instanciaStorage.bucket) throw new Error("Cloud Storage não disponível no ambiente atual");
      const [urlUploadAssinada] = await instanciaStorage
        .bucket(bucket)
        .file(caminhoGcs)
        .getSignedUrl({
          version: "v4",
          action: "write",
          expires: Date.now() + 15 * 60 * 1000,
          contentType: req.tipoMime,
          extensionHeaders: { "content-length": String(req.tamanhoBytes), "x-goog-if-generation-match": "0" },
        });
      return {
        ...falha,
        sucesso: true,
        urlUploadAssinada,
        caminhoGcs: `gs://${bucket}/${caminhoGcs}`,
        expiraEmSegundos: 900,
      };
    } catch {
      // Sem credencial/permissão de assinatura não existe URL utilizável nem sucesso fictício.
      return falha;
    }
  }

  /**
   * Registra um evento de auditoria no formato Cloud Logging estruturado.
   */
  static registrarLogAuditoria(
    componente: RegistroAuditoriaGcp["componente"],
    acao: string,
    usuarioOuServico: string,
    detalhes: Record<string, unknown>,
    severidade: RegistroAuditoriaGcp["severidade"] = "INFO",
  ): RegistroAuditoriaGcp {
    const traceId = `projects/${ServicosGcpIntegrados.PROJETO_ID}/traces/${randomUUID().replace(/-/g, "")}`;

    const registro: RegistroAuditoriaGcp = {
      timestamp: new Date().toISOString(),
      severidade,
      componente,
      acao,
      usuarioOuServico,
      detalhes,
      traceIdGcp: traceId,
    };

    return registro;
  }
}
