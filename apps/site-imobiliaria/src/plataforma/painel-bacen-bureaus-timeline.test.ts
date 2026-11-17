import { describe, expect, it } from "vitest";
import { dispararEventoInternoUltra } from "./PainelBarramentoEventosUltra";

describe("PainelBacenRegistratoBureaus, Diários Oficiais e Linha do Tempo", () => {
  it("deve validar contratos do Registrato BACEN (SCR, CCS, DICT) e Bureaus", async () => {
    const evento = await dispararEventoInternoUltra({
      topico: "credito.registrato_scr.sincronizado",
      cpf: "117.879.987-54",
      nomeTitular: "RODRIGO RIBEIRO GONÇALVES",
      scoreSerasa: 892,
      ratingBacen: "AA",
      saldoDevedorTotal: 34200,
      vencidoBacen: 0,
      protestosCenprot: 0,
    });

    expect(evento.sucesso).toBe(true);
    expect(evento.statusSincronizacao).toBe("ENTREGUE");
    expect(evento.topico).toBe("credito.registrato_scr.sincronizado");
    expect(evento.trackingId).toMatch(/^EVT-ULTRA-[A-Z0-9]+-\d+/);
    expect(evento.assinaturaHmac).toBeDefined();
  });

  it("deve validar contratos de Diários Oficiais (DOU, DOE-MT, DOM-TGA) e Marcas INPI", async () => {
    const evento = await dispararEventoInternoUltra({
      topico: "patrimonio.diarios_inpi_especial.sincronizado",
      cpf: "117.879.987-54",
      nomeTitular: "RODRIGO RIBEIRO GONÇALVES",
      marcasInpiTotal: 2,
      droneTopografiaSisant: 1,
      embarcacaoMarinha: 1,
      passaportePfStatus: "REGULAR",
    });

    expect(evento.sucesso).toBe(true);
    expect(evento.statusSincronizacao).toBe("ENTREGUE");
    expect(evento.topico).toBe("patrimonio.diarios_inpi_especial.sincronizado");
  });

  it("deve validar a linha do tempo patrimonial e profissional (2004-2026)", async () => {
    const evento = await dispararEventoInternoUltra({
      topico: "patrimonio.linha_tempo.sincronizada",
      cpf: "117.879.987-54",
      nomeTitular: "RODRIGO RIBEIRO GONÇALVES",
      totalMarcos: 9,
      anoPrimeiroMarco: 2004,
      anoUltimoMarco: 2026,
      patrimonioAcumuladoEstimado: 1475000,
    });

    expect(evento.sucesso).toBe(true);
    expect(evento.statusSincronizacao).toBe("ENTREGUE");
    expect(evento.topico).toBe("patrimonio.linha_tempo.sincronizada");
  });
});
