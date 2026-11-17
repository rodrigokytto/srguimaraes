import { RegistrosMemoria } from "@plataforma/db";
import { BarramentoMemoria } from "@plataforma/modulo-sdk";
import { beforeEach, describe, expect, it } from "vitest";
import { ServicoControleChaves } from "./controle-chaves.ts";

describe("Controle de Chaves e Claviculário - Onda 1/2 Imobiliária", () => {
  const tenantId = "a0000000-0000-0000-0000-000000000001";
  let repo: RegistrosMemoria;
  let barramento: BarramentoMemoria;

  beforeEach(() => {
    repo = new RegistrosMemoria();
    barramento = new BarramentoMemoria();
    ServicoControleChaves.configurar(repo, barramento);
  });

  it("deve cadastrar uma chave com código de claviculário único", async () => {
    const chave = await ServicoControleChaves.cadastrarChave(tenantId, {
      imovelId: "IMO-TARUMA-301",
      imovelCodigo: "AP-301",
      imovelEndereco: "Rua Tarumã, 120 - Centro",
      codigoClaviculario: "CLAV-105",
      quantidadeCopias: 2,
      observacoes: "Chave tetra e portão eletrônico",
    });

    expect(chave.id).toBeDefined();
    expect(chave.codigoClaviculario).toBe("CLAV-105");
    expect(chave.status).toBe("disponivel");
    expect(chave.quantidadeCopias).toBe(2);
  });

  it("deve retirar chave gerando termo com hash SHA-256 e atualizar status para retirada", async () => {
    const chave = await ServicoControleChaves.cadastrarChave(tenantId, {
      imovelId: "IMO-TARUMA-302",
      imovelCodigo: "AP-302",
      imovelEndereco: "Rua Tarumã, 120",
      codigoClaviculario: "CLAV-106",
      quantidadeCopias: 1,
    });

    const { chave: atualizada, movimentacao } = await ServicoControleChaves.retirarChave(tenantId, {
      chaveId: chave.id,
      finalidade: "visita",
      retiradoPor: {
        nome: "João Corretor",
        tipo: "corretor",
        telefone: "(65) 99999-1122",
      },
      entreguePorNome: "Recepcionista Imobiliária",
      previsaoDevolucao: "2026-11-16T18:00:00Z",
      assinarTermo: true,
    });

    expect(atualizada.status).toBe("retirada");
    expect(movimentacao.tipo).toBe("retirada");
    expect(movimentacao.termoAssinado).toBeDefined();
    expect(movimentacao.termoAssinado?.hashSha256.length).toBe(64);
  });

  it("deve devolver chave ao claviculário e restabelecer status disponível", async () => {
    const chave = await ServicoControleChaves.cadastrarChave(tenantId, {
      imovelId: "IMO-TARUMA-303",
      imovelCodigo: "AP-303",
      imovelEndereco: "Rua Tarumã, 120",
      codigoClaviculario: "CLAV-107",
      quantidadeCopias: 1,
    });

    await ServicoControleChaves.retirarChave(tenantId, {
      chaveId: chave.id,
      finalidade: "visita",
      retiradoPor: { nome: "Maria Corretora", tipo: "corretor" },
      entreguePorNome: "Recepcionista",
      previsaoDevolucao: "2026-11-16T17:00:00Z",
    });

    const { chave: devolvida } = await ServicoControleChaves.devolverChave(tenantId, {
      chaveId: chave.id,
      recebidoPorNome: "Recepcionista",
      observacoes: "Devolvida no prazo",
    });

    expect(devolvida.status).toBe("disponivel");
  });

  it("deve detectar e listar chaves em atraso com minutos calculados", async () => {
    const chave = await ServicoControleChaves.cadastrarChave(tenantId, {
      imovelId: "IMO-ATRASO-01",
      imovelCodigo: "CASA-99",
      imovelEndereco: "Av. Brasil, 100",
      codigoClaviculario: "CLAV-099",
      quantidadeCopias: 1,
    });

    await ServicoControleChaves.retirarChave(tenantId, {
      chaveId: chave.id,
      finalidade: "fotografia",
      retiradoPor: { nome: "Fotógrafo Parceiro", tipo: "prestador_servico" },
      entreguePorNome: "Recepcionista",
      previsaoDevolucao: "2026-11-16T14:00:00Z",
    });

    // Referência: 16:00 (2h de atraso = 120 minutos)
    const atrasadas = await ServicoControleChaves.relatorioChavesAtrasadas(tenantId, "2026-11-16T16:00:00Z");
    expect(atrasadas.length).toBeGreaterThanOrEqual(1);
    const item = atrasadas.find((a) => a.chave.id === chave.id);
    expect(item).toBeDefined();
    expect(item?.atrasadaPorMinutos).toBe(120);
  });
});
