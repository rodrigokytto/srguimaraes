import { describe, expect, it } from "vitest";
import { auditarMinutaContratual } from "./auditoria-juridica-minutas.ts";

describe("Módulo de Auditoria Jurídica Automatizada de Minutas Contratuais", () => {
  it("deve aprovar minuta com guardrails 100% em conformidade com a Lei do Distrato", () => {
    const textoValido = `
INSTRUMENTO PARTICULAR DE PROMESSA DE COMPRA E VENDA
CLÁUSULA DÉCIMA - DO PRAZO DE ENTREGA E DA TOLERÂNCIA
A conclusão da obra e expedição do Habite-se ocorrerá em 24 meses, admitida uma tolerância de até 180 dias corridos.
CLÁUSULA DÉCIMA PRIMEIRA - DO DESFAZIMENTO CONTRATUAL
Em caso de distrato por iniciativa do adquirente, em se tratando de empreendimento sob patrimônio de afetação, fica estipulada a retenção de 50% dos valores pagos.
CLÁUSULA DÉCIMA SEGUNDA - DA FRUIÇÃO
Caso o adquirente já esteja na posse do imóvel, responderá por taxa de fruição de 0,5% ao mês.
CLÁUSULA DÉCIMA TERCEIRA - DA GARANTIA
A construtora responde pela garantia quinquenal de solidez e segurança prevista no Artigo 618 do Código Civil.
`;

    const resultado = auditarMinutaContratual({
      minutaId: "minuta-taruma-01",
      tituloContrato: "Promessa de Compra e Venda - Casa 12 Tarumã",
      textoMinuta: textoValido,
      temPatrimonioAfetacao: true,
      prazoToleranciaDiasInformado: 180,
      percentualRetencaoDistratoInformado: 50,
      taxaFruicaoMensalInformada: 0.5,
    });

    expect(resultado.statusAprovacao).toBe("aprovado_para_assinatura");
    expect(resultado.scoreConformidadeJuridica).toBe(100);
    expect(resultado.clausulasCriticasDetectadas.length).toBe(0);
    expect(resultado.itensAuditados.length).toBeGreaterThanOrEqual(4);
  });

  it("deve bloquear minuta que contenha cláusula penal ilegal ou tolerância acima de 180 dias", () => {
    const textoAbusivo = `
CONTRATO DE ADESÃO
CLÁUSULA 5: Fica convencionada tolerância de 360 dias para atraso na entrega da obra.
CLÁUSULA 8: O comprador que desistir perderá retenção de 70% de todas as quantias já pagas.
CLÁUSULA 12: O comprador declara renúncia à garantia legal contra vícios da construção.
`;

    const resultado = auditarMinutaContratual({
      minutaId: "minuta-abusiva-02",
      tituloContrato: "Contrato Irregular",
      textoMinuta: textoAbusivo,
      temPatrimonioAfetacao: false, // Limite legal sem afetação é 25%
      prazoToleranciaDiasInformado: 360,
      percentualRetencaoDistratoInformado: 70,
    });

    expect(resultado.statusAprovacao).toBe("bloqueado_clausula_abusiva");
    expect(resultado.clausulasCriticasDetectadas.length).toBeGreaterThanOrEqual(2);
    expect(resultado.scoreConformidadeJuridica).toBeLessThan(60);
  });
});
