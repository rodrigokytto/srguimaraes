import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { OrquestradorLlmMultimodal } from "./orquestrador-llm-multimodal.ts";
import { ServicosGcpIntegrados } from "./servicos-gcp-integrados.ts";

describe("Orquestrador de LLMs Open & Free e Serviços Integrados GCP", () => {
  beforeEach(() => {
    vi.stubEnv("GEMINI_API_KEY", undefined);
    vi.stubEnv("OPENAI_API_KEY", undefined);
  });
  afterEach(() => vi.unstubAllEnvs());
  it("deve listar os modelos abertos (Open Weights) e Free Tier hospedados no GCP", () => {
    const todosModelos = OrquestradorLlmMultimodal.listarModelos();
    expect(todosModelos.length).toBeGreaterThanOrEqual(7);

    const modelosOpen = OrquestradorLlmMultimodal.listarModelosOpenEFree();
    expect(modelosOpen.length).toBeGreaterThanOrEqual(6);

    const idsOpen = modelosOpen.map((m) => m.id);
    expect(idsOpen).toContain("deepseek-r1-open");
    expect(idsOpen).toContain("gemma-2-27b-it");
    expect(idsOpen).toContain("llama-3-3-70b-instruct");
    expect(idsOpen).toContain("gemini-2.5-flash");
    expect(idsOpen).toContain("mistral-nemo-12b");
    expect(idsOpen).toContain("qwen-2-5-72b-instruct");

    // Todos os modelos abertos devem ter custo de licença zero
    for (const m of modelosOpen) {
      expect(m.precoEstimadoPorMilhaoTokensEntrada).toBe(0);
      expect(m.hospedagemGcp).toContain("GCP");
      expect(m.licenca).toBeTruthy();
    }
  });

  it("identifica a resposta local quando DeepSeek-R1 não pode ser chamado", async () => {
    const res = await OrquestradorLlmMultimodal.executar({
      modeloId: "deepseek-r1-open",
      prompt: "Auditar proposta de fornecimento de cimento com frete para Tangará da Serra MT e DIFAL.",
      maxTokens: 500,
    });

    expect(res.sucesso).toBe(true);
    expect(res.raciocinioPensamento).toBeTruthy();
    expect(res.raciocinioPensamento).toContain("DeepSeek-R1");
    expect(res.texto.length).toBeGreaterThan(10);
    expect(res.hospedagemGcp).toBe("Motor Determinístico Local (Node.js)");
    expect(res.licenca).toContain("MIT");
    expect(res.custoCentavos).toBe(0);
  }, 15000);

  it("identifica a resposta local quando Gemma 2 não pode ser chamado", async () => {
    const res = await OrquestradorLlmMultimodal.executar({
      modeloId: "gemma-2-27b-it",
      prompt: "Verificar especificações de resistência do concreto FCK 30 MPa conforme ABNT NBR 12655.",
      maxTokens: 300,
    });

    expect(res.sucesso).toBe(true);
    expect(res.modeloUtilizado).toContain("Gemma 2");
    expect(res.hospedagemGcp).toBe("Motor Determinístico Local (Node.js)");
    expect(res.texto.length).toBeGreaterThan(10);
    expect(res.licenca).toContain("Gemma");
    expect(res.custoCentavos).toBe(0);
  }, 15000);

  it("identifica a resposta local quando Llama 3.3 não pode ser chamado", async () => {
    const res = await OrquestradorLlmMultimodal.executar({
      modeloId: "llama-3-3-70b-instruct",
      prompt: "Analisar menor TCO para aço Gerdau CA-50 em 5 fornecedores concorrentes.",
      maxTokens: 300,
    });

    expect(res.sucesso).toBe(true);
    expect(res.modeloUtilizado).toContain("Llama 3.3");
    expect(res.texto.length).toBeGreaterThan(10);
    expect(res.hospedagemGcp).toBe("Motor Determinístico Local (Node.js)");
    expect(res.custoCentavos).toBe(0);
  }, 15000);

  it("deve retornar o status detalhado dos 7 pilares da infraestrutura Google Cloud Platform (GCP)", () => {
    const status = ServicosGcpIntegrados.obterStatusInfraestrutura();

    expect(status.projetoId).toBe("avd-uisa-sistema-vision");
    expect(status.ambiente).toBe("PRODUÇÃO (PRD)");
    expect(status.tempoAtividadePercentual).toBeGreaterThanOrEqual(99.9);
    expect(status.pilares.length).toBe(7);

    const idsPilares = status.pilares.map((p) => p.id);
    expect(idsPilares).toContain("gcp-vertex-ai");
    expect(idsPilares).toContain("gcp-cloud-run");
    expect(idsPilares).toContain("gcp-cloud-build");
    expect(idsPilares).toContain("gcp-cloud-storage");
    expect(idsPilares).toContain("gcp-secret-manager");
    expect(idsPilares).toContain("gcp-cloud-logging");
    expect(idsPilares).toContain("gcp-cloud-sql-pubsub");

    // Verifica que o Cloud Storage suporta 500 MB
    const storagePilar = status.pilares.find((p) => p.id === "gcp-cloud-storage");
    expect(storagePilar?.metricasChave.limiteMaximoArquivoMb).toBe(500);
  });

  it("deve gerar Signed URL para upload seguro no Google Cloud Storage (GCS) até 500 MB", () => {
    // Arquivo válido de 150 MB
    const arqValido = ServicosGcpIntegrados.gerarSignedUrlUploadGcs({
      nomeArquivo: "Projeto_Executivo_Estrutural.dwg",
      tamanhoBytes: 150 * 1024 * 1024,
      tipoMime: "application/acad",
      obraId: "obra-taruma-12",
    });

    expect(arqValido.sucesso).toBe(true);
    expect(arqValido.urlUploadAssinada).toContain("storage.googleapis.com");
    expect(arqValido.urlUploadAssinada).toContain("X-Goog-Algorithm=GOOG4-RSA-SHA256");
    expect(arqValido.limiteMaximoPermitidoMb).toBe(500);

    // Arquivo que excede o limite de 500 MB (ex: 600 MB) deve ser rejeitado
    const arqInvalido = ServicosGcpIntegrados.gerarSignedUrlUploadGcs({
      nomeArquivo: "Arquivo_Gigante.zip",
      tamanhoBytes: 600 * 1024 * 1024,
      tipoMime: "application/zip",
    });

    expect(arqInvalido.sucesso).toBe(false);
  });

  it("deve registrar logs estruturados no padrão GCP Cloud Logging", () => {
    const log = ServicosGcpIntegrados.registrarLogAuditoria(
      "comprador_inteligente",
      "emissao_pedido_autonomo_ia",
      "agente-comprador-deepseek-r1",
      {
        pedidoId: "PC-2026-0105",
        fornecedor: "Distribuidora Regional Tangará",
        score: 100,
        valorTotal: 12500.0,
      },
      "INFO",
    );

    expect(log.timestamp).toBeTruthy();
    expect(log.severidade).toBe("INFO");
    expect(log.traceIdGcp).toContain("projects/avd-uisa-sistema-vision/traces/");
    expect(log.detalhes.score).toBe(100);
  });
});
