import Fastify from "fastify";
import { describe, expect, it } from "vitest";
import { registrarPlataformaCompletaOnda34 } from "./plataforma-completa-onda34.ts";

describe("Plataforma & IA 100% - Onda v34", () => {
  const criarApp = async () => {
    const app = Fastify();
    await registrarPlataformaCompletaOnda34(app);
    await app.ready();
    return app;
  };

  it("1. Deve executar inferência em modelos abertos servidos internamente no GCP sem custo de token", async () => {
    const app = await criarApp();
    const resp = await app.inject({
      method: "POST",
      url: "/api/plataforma/ia/modelos-abertos-gcp",
      payload: {
        modeloEscolhido: "deepseek_v3",
        prompt: "Classifique o lead imobiliário com base na renda e perfil de crédito.",
        temperatura: 0.2,
      },
    });

    expect(resp.statusCode).toBe(200);
    const body = resp.json();
    expect(body.ok).toBe(true);
    expect(body.inferenciaGcpPropria.infraestrutura).toContain("Vertex AI");
    expect(body.inferenciaGcpPropria.regiaoDatacenter).toContain("southamerica-east1");
    expect(body.inferenciaGcpPropria.custoPorToken).toContain("R$ 0,00");
  });

  it("2. Deve publicar ou agendar conteúdo multi-plataforma (Instagram, Facebook, TikTok)", async () => {
    const app = await criarApp();
    const resp = await app.inject({
      method: "POST",
      url: "/api/plataforma/marketing/publicacao-social-multiplataforma",
      payload: {
        empresaId: "imobiliaria",
        redesDestino: ["instagram", "facebook", "tiktok"],
        tipoConteudo: "reels_video_9_16",
        legendaTexto: "Conheça o novo empreendimento residencial em Tangará da Serra!",
        midiaUrl: "https://casanova.kytto.com.br/assets/video-apresentacao-reserva.mp4",
      },
    });

    expect(resp.statusCode).toBe(200);
    const body = resp.json();
    expect(body.ok).toBe(true);
    expect(body.publicacaoSocial.canaisDestino.length).toBe(3);
    expect(body.publicacaoSocial.canaisDestino[0].status).toBe("PUBLICADO_IMEDIATO");
  });

  it("3. Deve processar requisição do titular de dados conforme Art. 18 da LGPD com trilha de auditoria", async () => {
    const app = await criarApp();
    const resp = await app.inject({
      method: "POST",
      url: "/api/plataforma/lgpd/portal-titular-dados",
      payload: {
        titularCpf: "12345678900",
        titularNome: "Maria dos Santos",
        tipoRequisicao: "acesso_aos_dados",
        justificativa: "Consulta de dados cadastrais para conferência",
      },
    });

    expect(resp.statusCode).toBe(200);
    const body = resp.json();
    expect(body.ok).toBe(true);
    expect(body.portalLgpd.statusAtendimento).toContain("ATENDIDO");
    expect(body.portalLgpd.trilhaAuditoriaForense.hashSha256).toContain("SHA256-LGPD");
    expect(body.portalLgpd.trilhaAuditoriaForense.prontoParaAuditoriaAnpd).toBe(true);
  });

  it("4. Deve ingerir lead do Meta Ads, qualificar com IA e despachar via WAHA", async () => {
    const app = await criarApp();
    const resp = await app.inject({
      method: "POST",
      url: "/api/plataforma/leads/meta-ads-webhook-sync",
      payload: {
        leadId: "LEAD-META-9912",
        formId: "FORM-TANGARA-2026",
        nomeCompleto: "Felipe Rodrigues",
        telefoneWhatsapp: "65996603000",
        email: "felipe.rodrigues@email.com",
        imovelInteresseOuCampanha: "Sobrado 3 Suítes Jardim Europa",
      },
    });

    expect(resp.statusCode).toBe(200);
    const body = resp.json();
    expect(body.ok).toBe(true);
    expect(body.ingestaoLeadMetaAds.acoesAutomaticasExecutadas.crmEntradaCriada).toBe(true);
    expect(body.ingestaoLeadMetaAds.acoesAutomaticasExecutadas.notificacaoWahaDisparada.status).toContain("ENVIADO");
  });
});
