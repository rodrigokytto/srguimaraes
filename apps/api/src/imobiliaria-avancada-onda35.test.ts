import Fastify from "fastify";
import { describe, expect, it } from "vitest";
import { registrarImobiliariaAvancadaOnda35 } from "./imobiliaria-avancada-onda35.ts";

describe("Imobiliária Avançada - Onda v35", () => {
  const criarApp = async () => {
    const app = Fastify();
    await registrarImobiliariaAvancadaOnda35(app);
    await app.ready();
    return app;
  };

  it("1. Deve gerar itinerário viário real de Tangará da Serra com menor tempo e GeoJSON", async () => {
    const app = await criarApp();
    const resp = await app.inject({
      method: "POST",
      url: "/api/imobiliaria/roteiro-visitas/malha-viaria-tga",
      payload: {
        origem: {
          nome: "Sede Guimarães",
          lat: -14.6208,
          lng: -57.4905,
        },
        imoveisDestino: [
          {
            imovelCodigo: "AP-EUR-301",
            titulo: "Apartamento Luxo Jardim Europa",
            bairro: "Jardim Europa",
            lat: -14.6315,
            lng: -57.4975,
            tempoVisitaMinutos: 30,
          },
          {
            imovelCodigo: "CS-TAR-102",
            titulo: "Casa Térrea Jardim Tarumã",
            bairro: "Jardim Tarumã",
            lat: -14.6085,
            lng: -57.4725,
            tempoVisitaMinutos: 40,
          },
        ],
        horaSaida: "09:00",
      },
    });

    expect(resp.statusCode).toBe(200);
    const body = resp.json();
    expect(body.ok).toBe(true);
    expect(body.itinerarioViarioTangara.cidade).toContain("Tangará da Serra");
    expect(body.itinerarioViarioTangara.paradasOrdenadas.length).toBe(2);
    expect(body.itinerarioViarioTangara.linkGpsGoogleMaps).toContain("google.com/maps/dir");
    expect(body.itinerarioViarioTangara.geoJsonTrajeto.type).toBe("FeatureCollection");
  });

  it("2. Deve disparar notificação de visita no WhatsApp com link da fila", async () => {
    const app = await criarApp();
    const resp = await app.inject({
      method: "POST",
      url: "/api/imobiliaria/visitas/disparar-waha-fila",
      payload: {
        clienteNome: "Luciana Alencar",
        clienteWhatsapp: "65998765432",
        imovelCodigo: "AP-EUR-301",
        imovelTitulo: "Apartamento Luxo Jardim Europa",
        imovelEndereco: "Av. Itália, nº 450 - Jardim Europa, Tangará da Serra",
        dataAgendada: "25/11/2026",
        horarioAgendado: "10:30",
        corretorNome: "Carlos Mendes",
      },
    });

    expect(resp.statusCode).toBe(200);
    const body = resp.json();
    expect(body.ok).toBe(true);
    expect(body.agendamentoWaha.linkPainelAtendimento).toContain("whatsapp-fila?empresa=imobiliaria");
    expect(body.agendamentoWaha.statusDisparo).toBe("ENVIADO_FILA_WHATSAPP");
  });

  it("3. Deve analisar e emitir garantia locatícia digital instantânea", async () => {
    const app = await criarApp();
    const resp = await app.inject({
      method: "POST",
      url: "/api/imobiliaria/locacao/analise-garantia-digital",
      payload: {
        locatarioNome: "Renato Siqueira",
        locatarioCpf: "12345678900",
        rendaMensalComprovadaCentavos: 1200000,
        valorAluguelCentavos: 280000,
        tipoGarantiaPreferida: "fianca_propria_guimaraes",
      },
    });

    expect(resp.statusCode).toBe(200);
    const body = resp.json();
    expect(body.ok).toBe(true);
    expect(body.analiseGarantiaLocaticia.resultadoAnalise).toBe("APROVADO_IMEDIATO");
    expect(body.analiseGarantiaLocaticia.modalidadeGarantia.coberturaMesesInadimplencia).toBe(30);
  });

  it("4. Deve gerar laudo de vistoria com IA de visão e hash notarial", async () => {
    const app = await criarApp();
    const resp = await app.inject({
      method: "POST",
      url: "/api/imobiliaria/vistorias/laudo-ia-fotografico",
      payload: {
        imovelCodigo: "CS-TAR-102",
        tipoVistoria: "entrada",
        vistoriadorNome: "Perito Técnico Guimarães",
        fotosAmbientes: [
          {
            ambiente: "Sala de Estar Integrada",
            fotoUrl: "https://guimaraes.kytto.com.br/assets/vistoria-sala.jpg",
          },
          {
            ambiente: "Cozinha Americana e Bancada",
            fotoUrl: "https://guimaraes.kytto.com.br/assets/vistoria-cozinha.jpg",
          },
        ],
      },
    });

    expect(resp.statusCode).toBe(200);
    const body = resp.json();
    expect(body.ok).toBe(true);
    expect(body.laudoVistoriaIa.ambientes.length).toBe(2);
    expect(body.laudoVistoriaIa.integridadeJuridica.hashSha256).toContain("SHA256-LAUDO");
    expect(body.laudoVistoriaIa.integridadeJuridica.carimboTempoRFC3161).toBe(true);
  });
});
