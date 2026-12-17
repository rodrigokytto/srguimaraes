import { RegistrosMemoria } from "@plataforma/db";
import { BarramentoMemoria } from "@plataforma/modulo-sdk";
import { beforeEach, describe, expect, it } from "vitest";
import { ServicoSincronizacaoEventosInternos } from "./sincronizacao-eventos-internos.ts";

describe("Integrações Cross-Business e Sincronização por Evento Interno (Diretório Interno × Ultra × Construtora)", () => {
  const tenantId = "a0000000-0000-0000-0000-000000000001";
  let repo: RegistrosMemoria;
  let barramento: BarramentoMemoria;

  beforeEach(() => {
    repo = new RegistrosMemoria();
    barramento = new BarramentoMemoria();
    ServicoSincronizacaoEventosInternos.configurar(repo, barramento);
  });

  it("deve despachar evento de alocação de equipe técnica de canteiro pelo RH (Diretório Interno)", async () => {
    const evento = await ServicoSincronizacaoEventosInternos.despacharEvento(tenantId, {
      tipo: "nossagente.colaborador.alocacao_canteiro",
      origem: "nossagente_rh",
      destino: "nossaguimaraes_construtora",
      aggregateId: "EQ-TARUMA-01",
      payload: {
        obra: "Residencial Tarumã Casa 12",
        pedreiros: 3,
        serventes: 4,
        sinapi: ["88309", "88316"],
        asoValido: true,
      },
    });

    expect(evento.id).toBeDefined();
    expect(evento.tipo).toBe("nossagente.colaborador.alocacao_canteiro");
    expect(evento.sha256Payload).toHaveLength(64);
    expect(evento.estado).toBe("entregue");
  });

  it("deve despachar evento de transferência de estoque de insumos no canteiro (Ultra)", async () => {
    const evento = await ServicoSincronizacaoEventosInternos.despacharEvento(tenantId, {
      tipo: "ultra.estoque.transferencia_solicitada",
      origem: "nossaguimaraes_construtora",
      destino: "ultra_operacoes",
      aggregateId: "SKU-ACO-CA50-10",
      payload: {
        material: "Aço Gerdau CA-50 10mm",
        quantidadeKg: 4200,
        origem: "Almoxarifado Central Tangará",
        destino: "Residencial Tarumã",
      },
    });

    expect(evento.id).toBeDefined();
    expect(evento.tipo).toBe("ultra.estoque.transferencia_solicitada");
    expect(evento.origem).toBe("nossaguimaraes_construtora");
    expect(evento.destino).toBe("ultra_operacoes");
  });

  it("deve registrar Boletim Diário de Obra (BDO) georreferenciado e laudo ABNT", async () => {
    const bdo = await ServicoSincronizacaoEventosInternos.despacharEvento(tenantId, {
      tipo: "construtora.bdo.diario_obra_registrado",
      origem: "nossaguimaraes_construtora",
      destino: "todos",
      aggregateId: "BDO-TARUMA-20261113",
      payload: {
        etapa: "Concretagem vigas baldrame",
        fck: "25 MPa",
        temperaturaC: 31,
        fotosCofre: 4,
      },
    });

    expect(bdo.estado).toBe("entregue");
    expect(bdo.sha256Payload).toBeDefined();

    const laudo = await ServicoSincronizacaoEventosInternos.despacharEvento(tenantId, {
      tipo: "construtora.qualidade.laudo_rompimento_emitido",
      origem: "nossaguimaraes_construtora",
      destino: "todos",
      aggregateId: "LAUDO-NBR5739-01",
      payload: {
        norma: "ABNT NBR 5739",
        fckAlvo: "25 MPa",
        fckObtido: "27.8 MPa",
        aprovado: true,
      },
    });

    expect(laudo.tipo).toBe("construtora.qualidade.laudo_rompimento_emitido");
    expect(laudo.sha256Payload).toBeDefined();
  });
});
