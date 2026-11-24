import Fastify from "fastify";
import { describe, expect, it } from "vitest";
import { registrarNossaGenteOnda34 } from "./nossa-gente-onda34.ts";

describe("Nossa Gente - Suíte Completa de Gestão de Pessoas e RH - Onda v34", () => {
  const criarApp = async () => {
    const app = Fastify();
    await registrarNossaGenteOnda34(app);
    await app.ready();
    return app;
  };

  it("1. Deve consultar o perfil 360 do colaborador com prontuário digital unificado", async () => {
    const app = await criarApp();
    const resp = await app.inject({
      method: "GET",
      url: "/api/nossa-gente/colaboradores/perfil-360?busca=CN-00481",
    });

    expect(resp.statusCode).toBe(200);
    const body = resp.json();
    expect(body.ok).toBe(true);
    expect(body.colaborador360.identificacao.nome).toBe("Marcos Paulo Silveira");
    expect(body.colaborador360.contratual.cargo).toContain("Engenheiro Civil");
    expect(body.colaborador360.sincronizacaoSistemas.integradoComUltra).toBe(true);
  });

  it("2. Deve registrar ponto eletrônico móvel com geolocalização e Portaria 671 MTE", async () => {
    const app = await criarApp();
    const resp = await app.inject({
      method: "POST",
      url: "/api/nossa-gente/ponto-eletronico/registro-geolocalizado",
      payload: {
        matricula: "CN-00481",
        tipoBatida: "entrada",
        latitude: -14.6225,
        longitude: -57.4912,
        precisaoMetros: 12,
        biometriaFacialValidada: true,
      },
    });

    expect(resp.statusCode).toBe(200);
    const body = resp.json();
    expect(body.ok).toBe(true);
    expect(body.registroPonto.tipoRegistrador).toContain("REP-P");
    expect(body.registroPonto.geolocalizacao.validadoEmCercaVirtual).toBe(true);
    expect(body.registroPonto.reconhecimentoFacial.autenticado).toBe(true);
  });

  it("3. Deve emitir e processar eventos eSocial de SST e Trabalhistas (S-2200 a S-2299)", async () => {
    const app = await criarApp();
    const resp = await app.inject({
      method: "POST",
      url: "/api/nossa-gente/esocial/eventos-sst-trabalhistas",
      payload: {
        eventoTipo: "S-2220",
        colaboradorMatricula: "CN-00481",
        empresaCnpj: "34.567.890/0002-95",
        dadosEvento: {
          tipoExame: "PERIODICO_ANUAL",
          medicoCrm: "12345-MT",
          conclusao: "APTO_COM_RECOMENDACOES_ERGONOMICAS",
        },
      },
    });

    expect(resp.statusCode).toBe(200);
    const body = resp.json();
    expect(body.ok).toBe(true);
    expect(body.transmissaoEsocial.eventoTipo).toBe("S-2220");
    expect(body.transmissaoEsocial.statusLote).toBe("PROCESSADO_COM_SUCESSO");
    expect(body.transmissaoEsocial.codigoRespostaSefazGov).toContain("201");
  });

  it("4. Deve consultar painel de Desempenho 360, Matriz 9-Box e OKRs corporativos", async () => {
    const app = await criarApp();
    const resp = await app.inject({
      method: "GET",
      url: "/api/nossa-gente/desempenho/matriz-9box-okrs",
    });

    expect(resp.statusCode).toBe(200);
    const body = resp.json();
    expect(body.ok).toBe(true);
    expect(body.painelDesempenho.distribuicao9Box.altoPotencialAltoDesempenho_Estrela).toBeGreaterThan(0);
    expect(body.painelDesempenho.okrsCorporativos.length).toBeGreaterThanOrEqual(3);
  });

  it("5. Deve obter métricas de Clima Organizacional e eNPS corporativo", async () => {
    const app = await criarApp();
    const resp = await app.inject({
      method: "GET",
      url: "/api/nossa-gente/clima-e-cultura/enps-pesquisas",
    });

    expect(resp.statusCode).toBe(200);
    const body = resp.json();
    expect(body.ok).toBe(true);
    expect(body.climaOrganizacional.eNpsScore).toBe(84);
    expect(body.climaOrganizacional.taxaParticipacaoPct).toBeGreaterThan(90);
  });

  it("6. Deve consultar carteira de benefícios flexíveis integrada com a rede do grupo", async () => {
    const app = await criarApp();
    const resp = await app.inject({
      method: "GET",
      url: "/api/nossa-gente/beneficios/carteira-flexivel?matricula=CN-00481",
    });

    expect(resp.statusCode).toBe(200);
    const body = resp.json();
    expect(body.ok).toBe(true);
    expect(body.carteiraBeneficios.beneficiosAtivos.length).toBe(4);
    expect(
      body.carteiraBeneficios.beneficiosAtivos.some((b: { categoria: string }) =>
        b.categoria.includes("Ótica Casa Nova"),
      ),
    ).toBe(true);
  });

  it("7. Deve obter matriz de polivalência e conformidade de treinamentos normativos NRs", async () => {
    const app = await criarApp();
    const resp = await app.inject({
      method: "GET",
      url: "/api/nossa-gente/treinamento-sst/matriz-polivalencia",
    });

    expect(resp.statusCode).toBe(200);
    const body = resp.json();
    expect(body.ok).toBe(true);
    expect(body.matrizTreinamentos.taxaConformidadeGeralPct).toBeGreaterThan(95);
    expect(body.matrizTreinamentos.cursosNormativos.some((c: { codigo: string }) => c.codigo === "NR-18-OBRAS")).toBe(
      true,
    );
  });

  it("8. Deve realizar triagem curricular por IA e pipeline de recrutamento", async () => {
    const app = await criarApp();
    const resp = await app.inject({
      method: "POST",
      url: "/api/nossa-gente/recrutamento/vagas-triagem-ia",
      payload: {
        vagaId: "VAGA-ENG-2026",
        tituloVaga: "Engenheiro de Campo / Obras Verticais",
        candidatoNome: "Eduardo Fonseca",
        candidatoCpf: "89123049188",
        candidatoEmail: "eduardo.eng@gmail.com",
        experienciaResumo: "8 anos em execução de obras prediais de alvenaria estrutural em MT",
        cidadeResidencia: "Tangará da Serra",
      },
    });

    expect(resp.statusCode).toBe(200);
    const body = resp.json();
    expect(body.ok).toBe(true);
    expect(body.triagemIaCurriculo.analiseAlgoritmicaIa.scoreAderenciaVagaPct).toBeGreaterThan(90);
    expect(body.triagemIaCurriculo.etapaPipeline).toBe("ENTREVISTA_GESTOR_AGENDADA");
  });
});
