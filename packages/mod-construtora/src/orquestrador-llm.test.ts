import { describe, expect, it } from "vitest";
import { OrquestradorLlmMultimodal } from "./orquestrador-llm-multimodal.ts";
import { PipelineVideosEngenharia } from "./pipeline-videos-engenharia.ts";

describe("Orquestrador de LLMs Multimodais e Pipeline de Vídeos de Engenharia", () => {
  it("deve listar os modelos cadastrados no catálogo com OpenAI, Gemini e Claude", () => {
    const modelos = OrquestradorLlmMultimodal.listarModelos();
    expect(modelos.length).toBeGreaterThanOrEqual(4);

    const ids = modelos.map((m) => m.id);
    expect(ids).toContain("gpt-6-luna");
    expect(ids).toContain("gpt-6-sol");
    expect(ids).toContain("gemini-2.5-flash");
    expect(ids).toContain("claude-3-7-sonnet");

    const luna = modelos.find((m) => m.id === "gpt-6-luna");
    expect(luna?.suportaVisao).toBe(true);
    expect(luna?.suportaJsonSchema).toBe(true);
  });

  it("deve executar prompt com o orquestrador e retornar tokens e tempo de resposta", async () => {
    const res = await OrquestradorLlmMultimodal.executar({
      prompt: "Analise o prazo de entrega de cimento para a obra em Tangará da Serra MT.",
      sistema: "Você é o assistente técnico da Guimarães Construtora & Engenharia.",
      maxTokens: 100,
    });

    expect(res.sucesso).toBe(true);
    expect(res.texto).toBeTruthy();
    expect(res.tempoRespostaMs).toBeGreaterThanOrEqual(0);
    expect(res.tokensEntrada).toBeGreaterThan(0);
    expect(res.tokensSaida).toBeGreaterThan(0);
  }, 20000);

  it("deve gerar roteiro cinematográfico para vídeo de obra estruturado em 4 cenas", async () => {
    const roteiro = await OrquestradorLlmMultimodal.gerarRoteiroVideoObra(
      "Residencial Tarumã - Casa 12",
      "Concretagem da Laje",
      ["Cimento Votoran CP II", "Aço Gerdau CA-50"],
      "16:9_landscape",
    );

    expect(roteiro.id).toBeTruthy();
    expect(roteiro.titulo).toContain("Tarumã");
    expect(roteiro.cenas.length).toBe(4);
    expect(roteiro.duracaoTotalSegundos).toBe(20);
    expect(roteiro.cenas[0]?.promptVisualIa).toContain("drone");
    expect(roteiro.cenas[1]?.locucaoVozIa).toContain("engenharia");
  }, 20000);

  it("deve gerenciar projetos de vídeo de engenharia com suporte a arquivos de 500 MB", async () => {
    const tenantId = "a0000000-0000-0000-0000-000000000001";
    const lista = await PipelineVideosEngenharia.listar(tenantId);
    expect(lista.length).toBeGreaterThanOrEqual(1);

    const projeto = lista[0];
    expect(projeto?.tamanhoMaximoPermitidoMb).toBe(500);
    expect(projeto?.arquivosAnexados.length).toBeGreaterThan(0);

    // Cria um novo projeto
    const novo = await PipelineVideosEngenharia.criarProjeto(tenantId, "empresa-guimaraes-01", {
      obraId: "obra-manaca-03",
      obraNome: "Residencial Manacá - Casa 03",
      tituloVideo: "Fachada e Acabamento em Porcelanato 84x84",
      descricao: "Vídeo para clientes e investidores",
      estagioObra: "Acabamentos Finais",
      formato: "16:9_landscape",
      resolucao: "1080p_fullhd",
      modeloIaVideo: "seedance-2-5",
      insumosDestaque: ["Porcelanato 84x84", "Argamassa AC-III"],
    });

    expect(novo.id).toBeTruthy();
    expect(novo.status).toBe("roteirizado");
    expect(novo.roteiro?.cenas.length).toBe(4);

    // Dispara a renderização
    const renderizado = await PipelineVideosEngenharia.renderizarVideo(tenantId, novo.id);
    expect(renderizado.status).toBe("renderizado_sucesso");
    expect(renderizado.progressoPercentual).toBe(100);
    expect(renderizado.urlVideoFinalMp4).toBeTruthy();
  }, 20000);
});
