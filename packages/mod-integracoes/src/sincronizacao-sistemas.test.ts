import { RegistrosMemoria } from "@plataforma/db";
import { BarramentoMemoria } from "@plataforma/modulo-sdk";
import { describe, expect, it } from "vitest";
import { EVENTOS_SISTEMAS, ServicoSincronizacaoInterna } from "./sincronizacao-sistemas.ts";

describe("Serviço de Sincronização Interna por Eventos (Barramento de Eventos do Grupo)", () => {
  const tenantId = "00000000-0000-4000-8000-000000000001";
  const empresaId = "empresa-teste-456";

  it("sincroniza colaborador do Diretório Interno emitindo evento com proveniência e armazenando cópia segura", async () => {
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

  it("sincroniza beneficiário do Diretório Interno com qualificação de crédito habitacional", async () => {
    const db = new RegistrosMemoria();
    const barramento = new BarramentoMemoria();
    const servico = new ServicoSincronizacaoInterna(db, barramento);

    const evento = await servico.sincronizarNossaGenteBeneficiario(
      tenantId,
      empresaId,
      {
        beneficiarioId: "ben-demo-099",
        nome: "Rodrigo Fictício Teste",
        cpf: "000.000.001-91",
        cargo: "Especialista em Gestão e TI Agroindustrial",
        departamento: "diretoria",
        empresaVinculo: "Unidade Agroindustrial Demonstração",
        rendaMensalComprovada: 22000,
        potencialCreditoHabitacional: 750000,
        elegivelMcmvOuSbpe: "SBPE_SAC",
        cidadeLotacao: "Tangará da Serra - MT",
        sincronizadoEm: "2026-11-14T19:30:00Z",
      },
      "sistema-dpo",
    );

    expect(evento.tipo).toBe(EVENTOS_SISTEMAS.nossaGenteBeneficiario);
    expect(evento.proveniencia?.sistema).toBe("nossa_gente");
    const status = await servico.obterStatus(tenantId, empresaId);
    expect(status.metricasPorSistema.nossaGente.beneficiariosCredito).toBe(1);
  });

  it("sincroniza comprador de terreno do Ultra com potencial de obra e orçamento", async () => {
    const db = new RegistrosMemoria();
    const barramento = new BarramentoMemoria();
    const servico = new ServicoSincronizacaoInterna(db, barramento);

    const evento = await servico.sincronizarUltraCompradorTerreno(
      tenantId,
      empresaId,
      {
        compradorId: "comp-tga-304",
        nome: "Cauã Fictício Teste",
        cpf: "000.000.005-15",
        telefone: "(65) 9938-2801",
        empreendimentoNome: "Loteamento Jardim Tarumã",
        identificacaoLote: "Quadra 14 - Lote 08",
        areaLoteM2: 250,
        valorAquisicaoLote: 125000,
        dataAquisicao: "2026-03-15",
        perfilDemanda: "construir_casa_propria",
        potencialOrcamentoConstrucao: 320000,
        sincronizadoEm: "2026-11-14T19:30:00Z",
      },
      "sistema-crm",
    );

    expect(evento.tipo).toBe(EVENTOS_SISTEMAS.ultraCompradorTerreno);
    expect(evento.proveniencia?.sistema).toBe("ultra");
    const status = await servico.obterStatus(tenantId, empresaId);
    expect(status.metricasPorSistema.ultra.compradoresTerrenos).toBe(1);
  });
});
