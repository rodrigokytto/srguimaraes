import { RegistrosMemoria } from "@plataforma/db";
import { beforeEach, describe, expect, it } from "vitest";
import { ServicoTelefoniaCrm } from "./telefonia-ligacoes.ts";

describe("Telefonia e Registro de Ligações no CRM - Onda 2 CRM", () => {
  const tenantId = "a0000000-0000-0000-0000-000000000001";
  const empresaId = "b0000000-0000-0000-0000-000000000002";
  const pessoaId = "c0000000-0000-0000-0000-000000000003";
  const oportunidadeId = "d0000000-0000-0000-0000-000000000004";

  beforeEach(() => {
    ServicoTelefoniaCrm.configurar(new RegistrosMemoria());
  });

  it("deve registrar ligação outbound com gravação, transcrição e sentimento apurado", async () => {
    const ligacao = await ServicoTelefoniaCrm.registrar(tenantId, {
      empresaId,
      pessoaId,
      oportunidadeId,
      direcao: "outbound",
      telefoneOrigem: "(65) 3311-0000",
      telefoneDestino: "(65) 99999-8877",
      status: "atendida",
      duracaoSegundos: 185,
      gravacaoUrl: "https://storage.guimaraes.com.br/gravacoes/lig-001.mp3",
      resumoTranscricao: "Cliente confirmou interesse no Edifício Tarumã e solicitou simulação bancária.",
      sentimento: "positivo",
      responsavelNome: "Corretor Atendimento",
      iniciadaEm: "2026-11-16T15:30:00Z",
      finalizadaEm: "2026-11-16T15:33:05Z",
    });

    expect(ligacao.id).toBeDefined();
    expect(ligacao.hashGravacao).toBeDefined();
    expect(ligacao.hashGravacao?.length).toBe(64);
    expect(ligacao.duracaoSegundos).toBe(185);
    expect(ligacao.sentimento).toBe("positivo");

    const historicoPessoa = await ServicoTelefoniaCrm.listarPorPessoa(tenantId, pessoaId);
    expect(historicoPessoa.length).toBe(1);
    expect(historicoPessoa[0]?.id).toBe(ligacao.id);

    const historicoOportunidade = await ServicoTelefoniaCrm.listarPorOportunidade(tenantId, oportunidadeId);
    expect(historicoOportunidade.length).toBe(1);
  });
});
