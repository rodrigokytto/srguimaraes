import { describe, expect, it } from "vitest";
import {
  calcularSlaAtendimento,
  extrairMetadadosCrm,
  gravarMetadadosCrm,
  limparTextoObservacoes,
  MOTIVOS_PERDA,
  obterLabelMotivoPerda,
  paginarColecao,
  validarPassagemEtapa,
} from "./crm-metadados.js";

describe("CRM & Funil Metadados, Regras de Passagem e SLAs", () => {
  it("deve serializar e desserializar metadados de CRM em observações internas", () => {
    const obsInicial = "Cliente solicitou visita no fim de semana.";
    const novoMovimento = {
      id: "mov-1",
      de: "novo",
      para: "em_atendimento",
      usuario: "corretor-1",
      usuarioNome: "João Silva",
      data: "2026-11-18T10:00:00.000Z",
    };

    const comMetadados = gravarMetadadosCrm(obsInicial, { motivoPerda: null, valorFechamento: null }, novoMovimento);

    expect(comMetadados).toContain(obsInicial);
    expect(comMetadados).toContain("<!--METADADOS_CRM:");

    const extraidos = extrairMetadadosCrm(comMetadados);
    expect(extraidos.historico).toHaveLength(1);
    expect(extraidos.historico[0]?.de).toBe("novo");
    expect(extraidos.historico[0]?.para).toBe("em_atendimento");
    expect(extraidos.historico[0]?.usuarioNome).toBe("João Silva");

    const textoLimpo = limparTextoObservacoes(comMetadados);
    expect(textoLimpo).toBe(obsInicial);
  });

  it("deve validar regras de passagem de etapa para 'ganho' (exige imóvel e valor)", () => {
    // Caso 1: Sem imóvel e sem valor -> Erro
    const res1 = validarPassagemEtapa({ imovelId: null, imovelCodigo: null, proposta: null }, "ganho");
    expect(res1.valido).toBe(false);
    expect(res1.mensagem).toContain("obrigatório vincular um imóvel e informar o valor");

    // Caso 2: Tem imóvel mas não tem valor -> Erro
    const res2 = validarPassagemEtapa({ imovelId: "imv-1", imovelCodigo: "CN-101", proposta: null }, "ganho");
    expect(res2.valido).toBe(false);
    expect(res2.mensagem).toContain("obrigatório informar o valor");

    // Caso 3: Tem valor mas não tem imóvel -> Erro
    const res3 = validarPassagemEtapa({ imovelId: null, imovelCodigo: null, proposta: { valor: 350000 } }, "ganho");
    expect(res3.valido).toBe(false);
    expect(res3.mensagem).toContain("obrigatório vincular o imóvel");

    // Caso 4: Tem imóvel e valor no lead -> Válido!
    const res4 = validarPassagemEtapa(
      { imovelId: "imv-1", imovelCodigo: "CN-101", proposta: { valor: 350000 } },
      "ganho",
    );
    expect(res4.valido).toBe(true);

    // Caso 5: Passando dados complementares no fechamento -> Válido!
    const res5 = validarPassagemEtapa({ imovelId: null, imovelCodigo: null, proposta: null }, "ganho", {
      imovelCodigo: "CN-555",
      valorFechamento: 450000,
    });
    expect(res5.valido).toBe(true);
  });

  it("deve validar regra de passagem para 'perdido' (exige motivo da perda)", () => {
    const resSemMotivo = validarPassagemEtapa({}, "perdido");
    expect(resSemMotivo.valido).toBe(false);
    expect(resSemMotivo.mensagem).toContain("motivo de perda");

    const resComMotivo = validarPassagemEtapa({}, "perdido", { motivoPerda: "preco_alto" });
    expect(resComMotivo.valido).toBe(true);
  });

  it("deve mapear os motivos de perda estruturados", () => {
    expect(MOTIVOS_PERDA.length).toBeGreaterThanOrEqual(8);
    expect(obterLabelMotivoPerda("preco_alto")).toContain("Preço fora do orçamento");
    expect(obterLabelMotivoPerda("outro_corretor")).toContain("outro corretor");
  });

  it("deve calcular SLAs de atendimento para leads novos e em atendimento", () => {
    const agora = new Date("2026-11-18T12:00:00.000Z");

    // Lead novo com 10 minutos -> dentro do prazo
    const sla1 = calcularSlaAtendimento({ status: "novo", criadoEm: "2026-11-18T11:50:00.000Z" }, agora);
    expect(sla1.status).toBe("dentro_prazo");
    expect(sla1.badgeTexto).toContain("SLA OK");

    // Lead novo com 4 horas -> estourado
    const sla2 = calcularSlaAtendimento({ status: "novo", criadoEm: "2026-11-18T08:00:00.000Z" }, agora);
    expect(sla2.status).toBe("atrasado");
    expect(sla2.badgeTexto).toContain("SLA Estourado");

    // Lead com próxima ação atrasada
    const sla3 = calcularSlaAtendimento(
      {
        status: "em_atendimento",
        criadoEm: "2026-11-17T10:00:00.000Z",
        proximaAcao: {
          prazo: "2026-11-18T10:00:00.000Z",
          concluidaEm: null,
          descricao: "Ligar para cliente",
        },
      },
      agora,
    );
    expect(sla3.status).toBe("atrasado");
    expect(sla3.proximaAcaoInfo?.atrasada).toBe(true);
  });

  it("deve paginar coleções de pedidos com cálculo exato de páginas e índices", () => {
    const itens = Array.from({ length: 48 }, (_, i) => ({ id: `p-${i + 1}` }));

    // Página 1 de 20
    const pag1 = paginarColecao(itens, 1, 20);
    expect(pag1.itens).toHaveLength(20);
    expect(pag1.total).toBe(48);
    expect(pag1.totalPaginas).toBe(3);
    expect(pag1.de).toBe(1);
    expect(pag1.ate).toBe(20);

    // Página 3 de 20
    const pag3 = paginarColecao(itens, 3, 20);
    expect(pag3.itens).toHaveLength(8);
    expect(pag3.de).toBe(41);
    expect(pag3.ate).toBe(48);
  });
});
