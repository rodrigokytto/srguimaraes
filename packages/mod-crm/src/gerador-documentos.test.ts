import { RegistrosMemoria } from "@plataforma/db";
import { beforeEach, describe, expect, it } from "vitest";
import { ServicoGeradorDocumentosCrm } from "./gerador-documentos.ts";

describe("Gerador de Documentos e Propostas Comerciais do CRM - Onda 1 CRM", () => {
  const tenantId = "a0000000-0000-0000-0000-000000000001";
  const empresaId = "b0000000-0000-0000-0000-000000000002";
  const oportunidadeId = "c0000000-0000-0000-0000-000000000003";
  const pessoaId = "d0000000-0000-0000-0000-000000000004";

  beforeEach(() => {
    ServicoGeradorDocumentosCrm.configurar(new RegistrosMemoria());
  });

  it("deve cadastrar modelo e gerar documento preenchido com hash SHA-256", async () => {
    const template =
      "PROPOSTA COMERCIAL\nCliente: {{cliente.nome}}\nImóvel: {{imovel.titulo}}\nValor: R$ {{negocio.valor}}\nEntrada: R$ {{negocio.entrada}}\nCondições: {{negocio.condicoes}}";

    const modelo = await ServicoGeradorDocumentosCrm.cadastrarModelo(tenantId, {
      empresaId,
      codigo: "PROP-IMOVEL-PADRAO",
      titulo: "Proposta Formal de Compra e Venda",
      conteudoTemplate: template,
      ativo: true,
    });

    expect(modelo.id).toBeDefined();

    const doc = await ServicoGeradorDocumentosCrm.gerarDocumento(tenantId, {
      modeloId: modelo.id,
      oportunidadeId,
      pessoaId,
      empresaId,
      geradoPorNome: "Corretor Atendimento",
      variaveis: {
        "cliente.nome": "Marcos Vinicius",
        "imovel.titulo": "Apartamento Edifício Tarumã 301",
        "negocio.valor": "450.000,00",
        "negocio.entrada": "90.000,00",
        "negocio.condicoes": "Financiamento bancário Caixa Econômica",
      },
    });

    expect(doc.id).toBeDefined();
    expect(doc.status).toBe("gerado");
    expect(doc.hashSha256.length).toBe(64);
    expect(doc.conteudoRenderizado).toContain("Cliente: Marcos Vinicius");
    expect(doc.conteudoRenderizado).toContain("Valor: R$ 450.000,00");
    expect(doc.conteudoRenderizado).toContain("Condições: Financiamento bancário Caixa Econômica");

    const lista = await ServicoGeradorDocumentosCrm.listarPorOportunidade(tenantId, oportunidadeId);
    expect(lista.length).toBe(1);
    expect(lista[0]?.id).toBe(doc.id);
  });
});
