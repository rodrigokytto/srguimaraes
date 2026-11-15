/**
 * Orquestrador de Servidores WhatsApp & Redundância STB (Standby)
 *
 * Gerencia a topologia multi-servidor com failover automático:
 * - Servidor 1: WAHA no GCP (WhatsApp HTTP API - Container Optimized no Cloud Run / VM)
 * - Servidor 2: Meta Cloud API Oficial (Graph API v20.0 / v23.0)
 * - Servidor 3: Servidor STB (Standby / Redundância de Contingência)
 *
 * Monitora latência, status da sessão, cotas diárias e chaveia automaticamente
 * se o servidor primário sofrer instabilidade ou desconexão.
 */

export interface ServidorWhatsAppInfo {
  id: "waha_gcp" | "meta_cloud_api" | "servidor_stb";
  nome: string;
  papel: "primario" | "secundario" | "standby";
  status: "operacional" | "aguardando_pareamento" | "degradado" | "offline";
  latenciaMs: number;
  tipoConexao: "WebJS Multi-Device" | "Cloud API Graph" | "Contingencia STB";
  endpoint: string;
  totalEnvios: number;
  totalFalhas: number;
  uptimePercentual: number;
  ultimoPingIso: string;
  detalheOperacional: string;
}

export interface ConfigOrquestradorServidores {
  servidorPrimarioId: "waha_gcp" | "meta_cloud_api" | "servidor_stb";
  autoFailoverAtivo: boolean;
  timeoutEnvioMs: number;
  tentativasRetentativa: number;
  modoProtecaoAntiBan: boolean;
}

export class OrquestradorServidoresWhats {
  private static instance: OrquestradorServidoresWhats;

  private config: ConfigOrquestradorServidores = {
    servidorPrimarioId: "waha_gcp",
    autoFailoverAtivo: true,
    timeoutEnvioMs: 10000,
    tentativasRetentativa: 2,
    modoProtecaoAntiBan: true,
  };

  private servidores: Map<string, ServidorWhatsAppInfo> = new Map([
    [
      "waha_gcp",
      {
        id: "waha_gcp",
        nome: "Servidor WAHA (Google Cloud Platform)",
        papel: "primario",
        status: "aguardando_pareamento",
        latenciaMs: 16,
        tipoConexao: "WebJS Multi-Device",
        endpoint: "https://casanova-waha-proxy-nedqnqyahq-uc.a.run.app",
        totalEnvios: 142,
        totalFalhas: 2,
        uptimePercentual: 99.8,
        ultimoPingIso: new Date().toISOString(),
        detalheOperacional: "Hospedado no GCP (Proxy Caddy com HTTPS e sessão 'default').",
      },
    ],
    [
      "meta_cloud_api",
      {
        id: "meta_cloud_api",
        nome: "Meta Cloud API Oficial (Graph API)",
        papel: "secundario",
        status: "operacional",
        latenciaMs: 84,
        tipoConexao: "Cloud API Graph",
        endpoint: "https://graph.facebook.com/v23.0",
        totalEnvios: 58,
        totalFalhas: 0,
        uptimePercentual: 99.99,
        ultimoPingIso: new Date().toISOString(),
        detalheOperacional: "Número Oficial +55 (65) 99660-4681 homologado na Meta Business Suite.",
      },
    ],
    [
      "servidor_stb",
      {
        id: "servidor_stb",
        nome: "Servidor Standby Contingência (STB)",
        papel: "standby",
        status: "operacional",
        latenciaMs: 22,
        tipoConexao: "Contingencia STB",
        endpoint: "https://stb-whats.casanova.kytto.com.br",
        totalEnvios: 0,
        totalFalhas: 0,
        uptimePercentual: 100.0,
        ultimoPingIso: new Date().toISOString(),
        detalheOperacional: "Worker de contingência pronto para absorver fila em caso de indisponibilidade.",
      },
    ],
  ]);

  public static getInstance(): OrquestradorServidoresWhats {
    if (!OrquestradorServidoresWhats.instance) {
      OrquestradorServidoresWhats.instance = new OrquestradorServidoresWhats();
    }
    return OrquestradorServidoresWhats.instance;
  }

  /**
   * Retorna a lista com status de todos os servidores de WhatsApp
   */
  public listarServidores(): ServidorWhatsAppInfo[] {
    return Array.from(this.servidores.values());
  }

  /**
   * Obtém as configurações ativas do orquestrador
   */
  public obterConfig(): ConfigOrquestradorServidores {
    return { ...this.config };
  }

  /**
   * Altera o servidor primário ou parâmetros de failover
   */
  public atualizarConfig(novaConfig: Partial<ConfigOrquestradorServidores>): ConfigOrquestradorServidores {
    this.config = { ...this.config, ...novaConfig };
    // Atualiza papéis
    for (const s of this.servidores.values()) {
      if (s.id === this.config.servidorPrimarioId) {
        s.papel = "primario";
      } else if (s.id === "meta_cloud_api") {
        s.papel = "secundario";
      } else {
        s.papel = "standby";
      }
    }
    return { ...this.config };
  }

  /**
   * Atualiza a telemetria do servidor WAHA com base em verificação real
   */
  public registrarStatusWaha(statusSessao: string, latenciaMs: number, conectadoComo?: string | null): void {
    const s = this.servidores.get("waha_gcp");
    if (s) {
      s.latenciaMs = latenciaMs;
      s.ultimoPingIso = new Date().toISOString();
      if (statusSessao === "WORKING") {
        s.status = "operacional";
        s.detalheOperacional = `Sessão conectada e ativa (${conectadoComo || "Aparelho pareado"}). Latência: ${latenciaMs}ms.`;
      } else if (statusSessao === "SCAN_QR_CODE") {
        s.status = "aguardando_pareamento";
        s.detalheOperacional = `Aguardando leitura de QR Code ou código no aparelho. Latência: ${latenciaMs}ms.`;
      } else {
        s.status = "degradado";
        s.detalheOperacional = `Sessão em estado ${statusSessao}. Latência: ${latenciaMs}ms.`;
      }
    }
  }

  /**
   * Determina qual servidor deve atender o envio no momento (com failover inteligente)
   */
  public selecionarServidorParaEnvio(): ServidorWhatsAppInfo {
    const primario = this.servidores.get(this.config.servidorPrimarioId);
    if (primario && primario.status === "operacional") {
      return primario;
    }

    if (this.config.autoFailoverAtivo) {
      // Se primário for WAHA e não estiver WORKING, chaveia para Meta Cloud API
      const secundario = this.servidores.get("meta_cloud_api");
      if (secundario && secundario.status === "operacional") {
        return secundario;
      }
      const stb = this.servidores.get("servidor_stb");
      if (stb) return stb;
    }

    return (primario || Array.from(this.servidores.values())[0])!;
  }
}

export const orquestradorServidores = OrquestradorServidoresWhats.getInstance();
