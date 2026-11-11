import { describe, expect, it } from "vitest";
import {
  extrairRequisicaoPorVozOuTextoIa,
  gerarDossieExecutivoHtml,
  gerarMensagemWhatsAppDossie,
  obterCurvaSObrasNossaCasa,
} from "./dossie-executivo-compras.ts";

describe("Dossiê Executivo de Compras, Extrator de Voz IA e Curva S", () => {
  it("extrai requisição estruturada a partir de mensagem de áudio/voz de canteiro", () => {
    const textoAudio =
      "Mestre Zé falando: precisamos de 80 sacos de cimento Votoran e 40 barras de ferro CA-50 para a concretagem do Tarumã com urgência máxima para amanhã";
    const res = extrairRequisicaoPorVozOuTextoIa({ textoOuTranscricao: textoAudio });

    expect(res.obraNome).toBe("Residencial Tarumã - Casa 12");
    expect(res.urgencia).toBe("critica");
    expect(res.itens.length).toBeGreaterThanOrEqual(2);

    const cimento = res.itens.find((i) => i.descricao.includes("Cimento"));
    expect(cimento).toBeDefined();
    expect(cimento?.quantidade).toBe(80);

    const aco = res.itens.find((i) => i.descricao.includes("Aço"));
    expect(aco).toBeDefined();
    expect(aco?.quantidade).toBe(40);

    expect(res.confiancaIa).toBeGreaterThan(90);
  });

  it("extrai requisição com fallback seguro quando texto for genérico", () => {
    const res = extrairRequisicaoPorVozOuTextoIa({
      textoOuTranscricao: "Comprar material para obra do São Paulo com entrega na próxima semana",
    });

    expect(res.obraNome).toBe("Jardim São Paulo - Lote 08");
    expect(res.itens.length).toBeGreaterThanOrEqual(1);
    expect(res.urgencia).toBe("media");
  });

  it("retorna dados da Curva S (EVM) para todas as obras de Tangará da Serra", () => {
    const obras = obterCurvaSObrasNossaCasa();
    expect(obras.length).toBe(3);

    const taruma = obras.find((o) => o.obraNome.includes("Tarumã"));
    expect(taruma).toBeDefined();
    expect(taruma?.avancoFisicoPct).toBeGreaterThan(60);
    expect(taruma?.spi).toBeGreaterThan(1.0);
    expect(taruma?.statusPrazo).toBe("no_prazo");
  });

  it("gera HTML completo e formatado do Dossiê Executivo de Compras & TCO", () => {
    const obras = obterCurvaSObrasNossaCasa();
    const html = gerarDossieExecutivoHtml({
      periodo: "Novembro / 2026",
      dataGeracao: "10/11/2026",
      responsavelEmissao: "Agente Comprador IA · NossaCasa",
      economiaTcoTotal: 24890.0,
      economiaTcoPercentual: 15.8,
      retencoesTecnicasTotal: 3650.0,
      pedidosFaturadosTotal: 5571.0,
      fornecedoresRegularesCnd: 12,
      fornecedoresTotal: 12,
      obras,
      pedidosRecentes: [
        {
          id: "ped-1",
          numeroPedido: "PED-2026-0041",
          fornecedorNome: "Distribuidora Regional Tangará",
          fornecedorCnpj: "09.432.111/0001-41",
          canal: "Regional MT",
          valorTotal: 6304.0,
          prazoEntregaDias: 1,
          statusLogistico: "Em Trânsito",
          codigoRastreio: "ROD-MT-99412",
        },
      ],
      medicoesRecentes: [
        {
          id: "med-1",
          numeroMedicao: "MED-2026-0042",
          obraNome: "Residencial Tarumã",
          etapa: "Concretagem de Laje",
          valorBruto: 45000.0,
          retencao5: 2250.0,
          valorLiquido: 40275.0,
          cndValida: true,
        },
      ],
    });

    expect(html).toContain("DOSSIÊ EXECUTIVO DE COMPRAS & TCO");
    expect(html).toContain("R$ 24.890,00");
    expect(html).toContain("15.8% vs Tabela Balcão");
    expect(html).toContain("Residencial Tarumã - Casa 12");
    expect(html).toContain("Distribuidora Regional Tangará");
    expect(html).toContain("MED-2026-0042");
    expect(html).toContain("Plataforma Casa Nova · Dossiê de Compras");
    expect(html).not.toContain("7f8a19c...b02c");
  });

  it("gera mensagem de WhatsApp formatada com indicadores executivos", () => {
    const obras = obterCurvaSObrasNossaCasa();
    const msg = gerarMensagemWhatsAppDossie({
      periodo: "Novembro / 2026",
      dataGeracao: "10/11/2026",
      responsavelEmissao: "Agente Comprador IA",
      economiaTcoTotal: 24890.0,
      economiaTcoPercentual: 15.8,
      retencoesTecnicasTotal: 3650.0,
      pedidosFaturadosTotal: 5571.0,
      fornecedoresRegularesCnd: 12,
      fornecedoresTotal: 12,
      obras,
      pedidosRecentes: [
        {
          id: "ped-1",
          numeroPedido: "PED-2026-0041",
          fornecedorNome: "Distribuidora Regional Tangará",
          fornecedorCnpj: "09.432.111/0001-41",
          canal: "Regional MT",
          valorTotal: 6304.0,
          prazoEntregaDias: 1,
          statusLogistico: "Em Trânsito",
        },
      ],
      medicoesRecentes: [],
    });

    expect(msg).toContain("DOSSIÊ EXECUTIVO DE COMPRAS & TCO");
    expect(msg).toContain("R$ 24.890,00");
    expect(msg).toContain("Residencial Tarumã");
    expect(msg).toContain("https://nossacasa.kytto.com.br");
  });
});
