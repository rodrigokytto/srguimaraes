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
} from "../lib/crmMetadados";

describe("CRM & Funil Guimarães Construtora - Melhorias Executivas", () => {
  it("deve mapear os motivos estruturados de perda e recuperar o rótulo legível", () => {
    expect(MOTIVOS_PERDA.length).toBeGreaterThanOrEqual(8);
    expect(obterLabelMotivoPerda("preco_alto")).toContain("Preço fora do orçamento");
    expect(obterLabelMotivoPerda("outro_corretor")).toContain("outro corretor");
    expect(obterLabelMotivoPerda("imovel_indisponivel")).toContain("já vendido ou alugado");
    expect(obterLabelMotivoPerda("sem_contato")).toContain("Sem resposta");
    expect(obterLabelMotivoPerda(null)).toBe("Não informado");
  });

  it("deve bloquear a passagem para 'Negócio fechado' sem imóvel e sem valor", () => {
    // 1. Sem imóvel e sem valor
    const r1 = validarPassagemEtapa({ imovelId: null, imovelCodigo: null, proposta: null }, "ganho");
    expect(r1.valido).toBe(false);
    expect(r1.precisaModalFechamento).toBe(true);

    // 2. Com imóvel mas sem valor
    const r2 = validarPassagemEtapa({ imovelId: "imv-10", imovelCodigo: "CN-102", proposta: null }, "ganho");
    expect(r2.valido).toBe(false);
    expect(r2.precisaModalFechamento).toBe(true);

    // 3. Com valor mas sem imóvel
    const r3 = validarPassagemEtapa({ imovelId: null, imovelCodigo: null, proposta: { valor: 450000 } }, "ganho");
    expect(r3.valido).toBe(false);
    expect(r3.precisaModalFechamento).toBe(true);

    // 4. Com imóvel e valor informados no complemento do fechamento
    const r4 = validarPassagemEtapa({ imovelId: null, imovelCodigo: null, proposta: null }, "ganho", {
      imovelCodigo: "CN-900",
      valorFechamento: 520000,
    });
    expect(r4.valido).toBe(true);
  });

  it("deve exigir motivo de perda ao mover para 'Encerrado'", () => {
    const semMotivo = validarPassagemEtapa({}, "perdido");
    expect(semMotivo.valido).toBe(false);
    expect(semMotivo.precisaModalPerda).toBe(true);

    const comMotivo = validarPassagemEtapa({}, "perdido", { motivoPerda: "desistencia" });
    expect(comMotivo.valido).toBe(true);
  });

  it("deve registrar o histórico completo de quem moveu o cartão e quando", () => {
    const obs = "Atendimento iniciado na recepção.";
    const mov1 = {
      id: "m-1",
      de: "novo",
      para: "em_atendimento",
      usuario: "corretor-01",
      usuarioNome: "Rodrigo Gonçalves",
      data: "2026-11-18T14:30:00.000Z",
    };
    const mov2 = {
      id: "m-2",
      de: "em_atendimento",
      para: "ganho",
      usuario: "corretor-01",
      usuarioNome: "Rodrigo Gonçalves",
      data: "2026-11-18T16:00:00.000Z",
      imovelCodigo: "CN-102",
      valorFechamento: 380000,
    };

    const textoComMov1 = gravarMetadadosCrm(obs, {}, mov1);
    const textoComMov2 = gravarMetadadosCrm(textoComMov1, { valorFechamento: 380000 }, mov2);

    const meta = extrairMetadadosCrm(textoComMov2);
    expect(meta.historico).toHaveLength(2);
    expect(meta.historico[0]?.de).toBe("novo");
    expect(meta.historico[0]?.para).toBe("em_atendimento");
    expect(meta.historico[0]?.usuarioNome).toBe("Rodrigo Gonçalves");
    expect(meta.historico[1]?.para).toBe("ganho");
    expect(meta.historico[1]?.valorFechamento).toBe(380000);

    // O texto livre original permanece limpo
    expect(limparTextoObservacoes(textoComMov2)).toBe(obs);
  });

  it("deve calcular SLAs visíveis para atendimento de leads e prazos de ações", () => {
    const agora = new Date("2026-11-18T18:00:00.000Z");

    // Lead novo há 10 minutos (SLA OK)
    const slaVerde = calcularSlaAtendimento({ status: "novo", criadoEm: "2026-11-18T17:50:00.000Z" }, agora);
    expect(slaVerde.status).toBe("dentro_prazo");
    expect(slaVerde.badgeTexto).toContain("SLA OK");

    // Lead novo há 3 horas (SLA Estourado)
    const slaVermelho = calcularSlaAtendimento({ status: "novo", criadoEm: "2026-11-18T15:00:00.000Z" }, agora);
    expect(slaVermelho.status).toBe("atrasado");
    expect(slaVermelho.badgeTexto).toContain("SLA Estourado");
  });

  it("deve paginar listas de pedidos corretamente", () => {
    const pedidosTeste = Array.from({ length: 65 }, (_, i) => ({ id: `p-${i + 1}` }));

    const pag1 = paginarColecao(pedidosTeste, 1, 15);
    expect(pag1.itens).toHaveLength(15);
    expect(pag1.totalPaginas).toBe(5);
    expect(pag1.de).toBe(1);
    expect(pag1.ate).toBe(15);

    const pag5 = paginarColecao(pedidosTeste, 5, 15);
    expect(pag5.itens).toHaveLength(5);
    expect(pag5.de).toBe(61);
    expect(pag5.ate).toBe(65);
  });
});
