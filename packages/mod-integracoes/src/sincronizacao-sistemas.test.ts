import { RegistrosMemoria } from "@plataforma/db";
import { BarramentoMemoria } from "@plataforma/modulo-sdk";
import { describe, expect, it } from "vitest";
import { EVENTOS_SISTEMAS, ServicoSincronizacaoInterna } from "./sincronizacao-sistemas.ts";

describe("Serviço de Sincronização Interna por Eventos (Nossa Gente & Ultra)", () => {
  const tenantId = "00000000-0000-4000-8000-000000000001";
  const empresaId = "empresa-teste-456";

  it("sincroniza colaborador do Nossa Gente emitindo evento com proveniência e armazenando cópia segura", async () => {
    const db = new RegistrosMemoria();
    const barramento = new BarramentoMemoria();
    const servico = new ServicoSincronizacaoInterna(db, barramento);

    const evento = await servico.sincronizarNossaGenteColaborador(
      tenantId,
      empresaId,
      {
        colaboradorId: "colab-001",
        nome: "Carlos Eduardo Silva",
        cargo: "Engenheiro Residente",
        departamento: "engenharia",
        registroProfissional: "CREA-MT 12345/D",
        unidadeAlocada: "Residencial Tarumã - Tangará da Serra",
        ativo: true,
        atualizadoEm: "2026-11-10T00:00:00Z",
      },
      "usuario-admin",
    );

    expect(evento.tipo).toBe(EVENTOS_SISTEMAS.nossaGenteColaborador);
    expect(evento.proveniencia?.sistema).toBe("nossa_gente");
    expect(evento.proveniencia?.registroId).toBe("colab-001");
    expect(barramento.historico).toHaveLength(1);

    const status = await servico.obterStatus(tenantId, empresaId);
    expect(status.ativo).toBe(true);
    expect(status.totalCopiasArmazenadas).toBe(1);
    expect(status.metricasPorSistema.nossaGente.colaboradoresAtivos).toBe(1);
  });

  it("sincroniza operação e medição do Ultra com cálculo de avanço e integridade", async () => {
    const db = new RegistrosMemoria();
    const barramento = new BarramentoMemoria();
    const servico = new ServicoSincronizacaoInterna(db, barramento);

    const evento = await servico.sincronizarUltraOperacao(
      tenantId,
      empresaId,
      {
        operacaoId: "op-ultra-789",
        empreendimentoId: "emp-tga-01",
        nomeEmpreendimento: "Parque das Palmeiras Tangará",
        tipo: "loteamento",
        avancoFisicoPercentual: 68.5,
        medicaoFinanceiraReais: 450000,
        unidadesDisponiveis: 42,
        unidadesVendidas: 158,
        dataMedicao: "2026-11-09",
      },
      "usuario-eng",
    );

    expect(evento.tipo).toBe(EVENTOS_SISTEMAS.ultraOperacao);
    expect(evento.proveniencia?.sistema).toBe("ultra");
    expect(evento.proveniencia?.registroId).toBe("op-ultra-789");

    const status = await servico.obterStatus(tenantId, empresaId);
    expect(status.metricasPorSistema.ultra.operacoesSincronizadas).toBe(1);
    expect(status.ultimoEvento?.sistema).toBe("Ultra");
  });

  it("sincroniza entrega de suprimento do Ultra com itens, NCM e hash de comprovante", async () => {
    const db = new RegistrosMemoria();
    const barramento = new BarramentoMemoria();
    const servico = new ServicoSincronizacaoInterna(db, barramento);

    const evento = await servico.sincronizarUltraSuprimento(
      tenantId,
      empresaId,
      {
        suprimentoId: "sup-0012",
        pedidoId: "ped-compras-88",
        obraDestino: "Canteiro Central Tangará da Serra",
        fornecedorNome: "Votorantim Cimentos MT",
        cnpjFornecedor: "01.234.567/0001-89",
        itensEntregues: [
          {
            codigoItem: "SINAPI-00001379",
            descricao: "CIMENTO PORTLAND COMPOSTO CP II-E-32",
            ncm: "2523.29.10",
            quantidade: 200,
            unidade: "SC",
            conferido: true,
          },
        ],
        notaFiscal: "NF-e 004812",
        recebidoEm: "2026-11-09T16:30:00Z",
        conferenteId: "mestre-obra-joao",
        imagemComprovanteHash: "e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855",
      },
      "conferente-mestre",
    );

    expect(evento.tipo).toBe(EVENTOS_SISTEMAS.ultraSuprimento);
    expect(evento.proveniencia?.sistema).toBe("ultra");

    const status = await servico.obterStatus(tenantId, empresaId);
    expect(status.metricasPorSistema.ultra.suprimentosConferidos).toBe(1);
  });
});
