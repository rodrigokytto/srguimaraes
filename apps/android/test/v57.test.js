import { describe, expect, it } from "vitest";
import {
  buscarImoveis,
  etapasVisita,
  linkRota,
  normalizarBusca,
  normalizarEndereco,
  validarDesfecho,
} from "../campo-tablet/www/logica.js";

// v5.7: busca na base, endereço comparável e fluxo da visita (dados fictícios).

const base = [
  { codigo: "CN-1001", titulo: "Casa com piscina", bairro: "Jardim Europa" },
  { codigo: "CN-1002", titulo: "Apartamento térreo", bairro: "Centro" },
  { codigo: "AP-0100", titulo: "Apartamento Vista Alegre", bairro: "Vila Alta" },
];

describe("busca de imóvel na base", () => {
  it("acha por código, título ou bairro, sem acento e sem caixa", () => {
    expect(buscarImoveis(base, "cn-1002").map((i) => i.codigo)).toEqual(["CN-1002"]);
    expect(buscarImoveis(base, "terreo").map((i) => i.codigo)).toEqual(["CN-1002"]);
    expect(buscarImoveis(base, "jardim europa").map((i) => i.codigo)).toEqual(["CN-1001"]);
    expect(buscarImoveis(base, "apartamento").map((i) => i.codigo)).toEqual(["AP-0100", "CN-1002"]);
  });
  it("código exato vem primeiro; termo curto não busca", () => {
    expect(buscarImoveis(base, "cn 1001")[0]?.codigo).toBe("CN-1001");
    expect(buscarImoveis(base, "c")).toEqual([]);
    expect(normalizarBusca("Ação Ç")).toBe("acao c");
  });
});

describe("endereço comparável (duplicidade)", () => {
  it("abreviação, número e pontuação não fazem diferença", () => {
    expect(normalizarEndereco("R. das Flores nº 120")).toBe(normalizarEndereco("Rua das Flores, 120"));
    expect(normalizarEndereco("Av. Brasil, 10")).toBe(normalizarEndereco("avenida brasil 10"));
    expect(normalizarEndereco("Rua das Flores, 121")).not.toBe(normalizarEndereco("Rua das Flores, 120"));
  });
});

describe("fluxo da visita", () => {
  it("reagendar exige a nova data; o resto exige o resultado", () => {
    expect(validarDesfecho({ resultado: "", referencia: "CN-1" })).toHaveLength(1);
    expect(validarDesfecho({ resultado: "reagendar", referencia: "CN-1", novaData: null })).toEqual([
      "Nova data da visita.",
    ]);
    expect(validarDesfecho({ resultado: "reagendar", referencia: "CN-1", novaData: "2026-12-10" })).toEqual([]);
    expect(validarDesfecho({ resultado: "realizada", referencia: "CN-1" })).toEqual([]);
  });
  it("rota pelo imóvel (título, bairro e cidade), nunca pelo cliente", () => {
    const url = linkRota({ imovelTitulo: "Casa", bairro: "Centro", cidade: "Cidade", clientePrimeiroNome: "Fulano" });
    expect(url).toBe("https://www.google.com/maps/search/?api=1&query=Casa%2C%20Centro%2C%20Cidade");
    expect(url).not.toContain("Fulano");
    expect(linkRota({})).toBeNull();
  });
  it("etapas da visita vêm dos registros com o mesmo visitaId", () => {
    const regs = [
      { tipo: "checkin", criadoEm: "2026-12-03T10:00:00Z", conteudo: { visitaId: "v1" } },
      { tipo: "checkin", criadoEm: "2026-12-03T11:00:00Z", conteudo: { visitaId: "v1" } },
      { tipo: "desfecho", criadoEm: "2026-12-03T12:00:00Z", conteudo: { visitaId: "v1", resultado: "proposta" } },
      { tipo: "vistoria", criadoEm: "2026-12-03T12:00:00Z", conteudo: { visitaId: "v2" } },
    ];
    const e = etapasVisita("v1", regs);
    expect(e.checkin?.criadoEm).toBe("2026-12-03T11:00:00Z");
    expect(e.vistoria).toBeNull();
    expect(e.desfecho?.conteudo.resultado).toBe("proposta");
  });
});
