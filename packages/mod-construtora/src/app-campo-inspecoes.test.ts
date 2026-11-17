import { describe, expect, it } from "vitest";
import {
  avaliarConformidadeFvs,
  calcularAvancoGlobalMedicao,
  type ItemInspecaoFvs,
  type PacoteSincronizacaoOffline,
  processarSincronizacaoAppCampo,
} from "./app-campo-inspecoes.ts";

describe("Módulo de App de Campo e Inspeções PBQP-H", () => {
  it("deve avaliar FVS como aprovado quando todos os itens forem conformes", () => {
    const itens: ItemInspecaoFvs[] = [
      { id: "1", descricao: "Nivelamento", criterioAceitacao: "< 3mm", resultado: "conforme" },
      { id: "2", descricao: "Prumo", criterioAceitacao: "< 2mm", resultado: "conforme" },
      { id: "3", descricao: "Junta de argamassa", criterioAceitacao: "10-15mm", resultado: "conforme" },
    ];
    expect(avaliarConformidadeFvs(itens)).toBe("aprovado");
  });

  it("deve avaliar FVS com ressalvas ou reprovado crítico conforme quantidade de não conformidades", () => {
    const comRessalva: ItemInspecaoFvs[] = [
      { id: "1", descricao: "Nivelamento", criterioAceitacao: "< 3mm", resultado: "conforme" },
      { id: "2", descricao: "Prumo", criterioAceitacao: "< 2mm", resultado: "nao_conforme" },
    ];
    expect(avaliarConformidadeFvs(comRessalva)).toBe("reprovado_com_ressalvas");

    const critico: ItemInspecaoFvs[] = [
      { id: "1", descricao: "Item 1", criterioAceitacao: "crit", resultado: "nao_conforme" },
      { id: "2", descricao: "Item 2", criterioAceitacao: "crit", resultado: "nao_conforme" },
      { id: "3", descricao: "Item 3", criterioAceitacao: "crit", resultado: "nao_conforme" },
    ];
    expect(avaliarConformidadeFvs(critico)).toBe("reprovado_critico");
  });

  it("deve calcular avanço físico ponderado de medição de campo", () => {
    const avanco = calcularAvancoGlobalMedicao(
      [
        {
          etapaId: "fundacao",
          etapaDescricao: "Fundação",
          unidadeMedida: "m³",
          quantidadePrevistaTotal: 100,
          quantidadeMedidaAnterior: 50,
          quantidadeMedidaPeriodo: 50,
          quantidadeAcumulada: 100, // 100%
          percentualFisicoEtapa: 100,
          fotosComprovacao: ["foto1.jpg"],
        },
        {
          etapaId: "alvenaria",
          etapaDescricao: "Alvenaria",
          unidadeMedida: "m²",
          quantidadePrevistaTotal: 200,
          quantidadeMedidaAnterior: 0,
          quantidadeMedidaPeriodo: 100,
          quantidadeAcumulada: 100, // 50%
          percentualFisicoEtapa: 50,
          fotosComprovacao: ["foto2.jpg"],
        },
      ],
      { fundacao: 0.3, alvenaria: 0.7 },
    );

    // 100% * 0.3 + 50% * 0.7 = 30 + 35 = 65%
    expect(avanco).toBe(65);
  });

  it("deve processar pacote de sincronização offline com sucesso", () => {
    const pacote: PacoteSincronizacaoOffline = {
      idDispositivo: "tablet-campo-01",
      timestampEnvio: new Date().toISOString(),
      fvsCriadas: [
        {
          id: "fvs-1",
          codigo: "FVS-ALV-001",
          obraId: "obra-taruma",
          unidadeOuLocal: "Casa 05",
          etapaEap: "03.01 - Alvenaria",
          dataHora: "2026-11-17T10:00:00Z",
          inspetorNome: "Eng. Marcos Almeida",
          inspetorRegistro: "CREA-MT 48.912/D",
          geolocalizacao: { latitude: -14.622, longitude: -57.491, precisaoMetros: 3.5 },
          itens: [{ id: "i1", descricao: "Prumo", criterioAceitacao: "< 2mm", resultado: "conforme" }],
          statusFinal: "aprovado",
          assinaturaDigitalHash: "sha256-mock-hash",
          sincronizadoServidor: false,
        },
      ],
      medicoesCriadas: [
        {
          id: "med-1",
          numeroMedicao: 3,
          obraId: "obra-taruma",
          periodoInicio: "2026-11-01",
          periodoFim: "2026-11-15",
          engenheiroFiscalNome: "Eng. Marcos Almeida",
          engenheiroFiscalCrea: "CREA-MT 48.912/D",
          itens: [],
          percentualFisicoGlobalCalculado: 42.5,
          status: "enviado_para_aprovacao",
          dataHoraEnvio: "2026-11-17T11:00:00Z",
        },
      ],
      ocorrenciasCriadas: [
        {
          id: "oc-1",
          obraId: "obra-taruma",
          titulo: "Falta de EPI - Encarregado de armação",
          gravidade: "media",
          tipo: "seguranca_nr18",
          localizacao: "Canteiro Central",
          descricao: "Operário sem óculos de proteção durante corte de vergalhão.",
          responsavelResolucao: "Téc. Segurança Silva",
          prazoResolucao: "2026-11-17",
          fotos: [],
          status: "aberta",
          dataAbertura: "2026-11-17T09:00:00Z",
        },
      ],
    };

    const res = processarSincronizacaoAppCampo(pacote);
    expect(res.sucesso).toBe(true);
    expect(res.totalFvsProcessadas).toBe(1);
    expect(res.totalMedicoesProcessadas).toBe(1);
    expect(res.totalOcorrenciasProcessadas).toBe(1);
  });
});
