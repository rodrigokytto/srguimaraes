import Fastify from "fastify";
import { describe, expect, it } from "vitest";
import { registrarIntegracaoSeguraOnda36 } from "./integracao-segura-onda36.ts";

describe("Integração Segura e Event-Driven - Onda v36", () => {
  const criarApp = async () => {
    const app = Fastify();
    await registrarIntegracaoSeguraOnda36(app);
    await app.ready();
    return app;
  };

  it("1. Deve sincronizar dados por evento interno entre Nossa Gente e Ultra", async () => {
    const app = await criarApp();
    const resp = await app.inject({
      method: "POST",
      url: "/api/integracao/ultra-nossa-gente/sincronizar-evento-interno",
      payload: {
        tipoEvento: "COLABORADOR_ADMITIDO",
        origem: "nossa_gente",
        colaboradorMatricula: "CN-00485",
        payloadDados: {
          nome: "Guilherme Santos",
          cargo: "Mestre de Obras",
          empresa: "construtora",
        },
      },
    });

    expect(resp.statusCode).toBe(200);
    const body = resp.json();
    expect(body.ok).toBe(true);
    expect(body.sincronizacaoEventDriven.statusSincronizacao).toBe("SINCRONIZADO_TEMPO_REAL");
    expect(body.sincronizacaoEventDriven.destino).toBe("ultra");
  });

  it("2. Deve consultar status de conectividade do barramento de eventos internos", async () => {
    const app = await criarApp();
    const resp = await app.inject({
      method: "GET",
      url: "/api/integracao/ultra-nossa-gente/status-conectividade",
    });

    expect(resp.statusCode).toBe(200);
    const body = resp.json();
    expect(body.ok).toBe(true);
    expect(body.conectividadeSistemas.statusUltra).toBe("ONLINE_OPERACIONAL");
    expect(body.conectividadeSistemas.padraoArquitetura).toContain("Event-Driven");
  });

  it("3. Deve armazenar cópia segura de imagem/documento com hash SHA-256 (autorização expressa)", async () => {
    const app = await criarApp();
    const resp = await app.inject({
      method: "POST",
      url: "/api/armazenamento-seguro/salvar-copia-dados",
      payload: {
        categoria: "biometria_ponto",
        identificadorNegocio: "CN-00481",
        conteudoBase64OuUrl: "data:image/jpeg;base64,/9j/4AAQSkZJRgABAQEASABIAAD...",
        tipoMime: "image/jpeg",
        metadadosAdicionais: {
          livenessPassou: true,
          cidade: "Tangará da Serra",
        },
      },
    });

    expect(resp.statusCode).toBe(200);
    const body = resp.json();
    expect(body.ok).toBe(true);
    expect(body.guardaSegura.statusArmazenamento).toContain("GRAVADO_COM_SUCESSO");
    expect(body.guardaSegura.politicaSeguranca).toContain("Autorização Expressa");
  });

  it("4. Deve calcular apuração tributária da Reforma 2026 com Split Payment", async () => {
    const app = await criarApp();
    const resp = await app.inject({
      method: "POST",
      url: "/api/erp/fiscal/apuracao-tributaria-reforma-2026",
      payload: {
        empresaId: "imobiliaria",
        mesCompetencia: "2026-11",
        faturamentoBrutoCentavos: 10000000,
        creditosTributariosEntradaCentavos: 500000,
      },
    });

    expect(resp.statusCode).toBe(200);
    const body = resp.json();
    expect(body.ok).toBe(true);
    expect(body.apuracaoReformaTributaria2026.tributosUnificados.aliquotaNominalTotalPct).toBe(26.3);
    expect(body.apuracaoReformaTributaria2026.splitPaymentInteligente.riscoInadimplenciaFiscal).toContain("ZERO");
  });

  it("5. Deve registrar Diário de Obra seguro com fotos e boletim de medição Caixa", async () => {
    const app = await criarApp();
    const resp = await app.inject({
      method: "POST",
      url: "/api/construtora/diario-obras/registro-seguro",
      payload: {
        obraId: "OBRA-RES-TGA-01",
        obraNome: "Edifício Residencial Reserva Tangará",
        dataRegistro: "24/11/2026",
        condicoesClimaticas: "ensolarado",
        efetivoMaoDeObra: 42,
        atividadesExecutadas: [
          "Concretagem da laje do 4º pavimento",
          "Alvenaria de vedação dos apartamentos 201 e 202",
        ],
        fotosEvidencias: [
          {
            etapa: "Concretagem Laje 4º Pavimento",
            fotoUrl: "https://casanova.kytto.com.br/assets/obras/laje-4pav.jpg",
            legenda: "Ensaio de slump test conforme NBR 8953 aprovado",
          },
        ],
        medicaoFisicaPct: 34.5,
      },
    });

    expect(resp.statusCode).toBe(200);
    const body = resp.json();
    expect(body.ok).toBe(true);
    expect(body.registroDiarioObra.boletimMedicaoCaixa.percentualFisicoMedidoHojePct).toBe(34.5);
    expect(body.registroDiarioObra.segurancaJuridica.hashSha256).toBeDefined();
  });
});
