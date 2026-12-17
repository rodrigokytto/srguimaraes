import { describe, expect, it } from "vitest";
import { prepararAtendimento } from "./atendimento-contextual.ts";
import { imoveisDemonstracao, siteGuimaraes } from "./demo.ts";
import type { Lead } from "./tipos.ts";

const agora = new Date("2026-10-21T15:00:00Z");
const site = siteGuimaraes();
const pedido: Lead = {
  id: "p",
  protocolo: "CN-TESTE",
  tenantId: site.tenantId,
  empresaId: site.empresaId,
  tipo: "contato",
  status: "novo",
  nome: "Cliente Teste",
  telefone: "+5565999990000",
  email: null,
  mensagem: null,
  visita: null,
  proposta: null,
  encomenda: null,
  anuncio: null,
  imovelId: null,
  imovelCodigo: null,
  consentimentoContato: true,
  consentimentoGrupo: false,
  origem: "site",
  utm: null,
  responsavelId: null,
  observacoesInternas: null,
  criadoEm: agora,
  atualizadoEm: agora,
};
const imoveis = imoveisDemonstracao(agora);
describe("preparação contextual do atendimento", () => {
  it("sem perfil não inventa recomendação ou orçamento", () => {
    const r = prepararAtendimento(pedido, [pedido], imoveis, agora);
    expect(r.opcoes).toHaveLength(0);
    expect(r.criterio).toContain("Informe");
    expect(r.rascunho).toContain("orçamento");
    expect(
      prepararAtendimento({ ...pedido, tipo: "encomenda", encomenda: {} }, [pedido], imoveis, agora).opcoes,
    ).toHaveLength(0);
  });
  it("encomenda respeita todos os filtros e exclui outras empresas e reservados", () => {
    const referencia = imoveis.find((i) => i.status === "publicado" && i.precoVenda)!;
    const outro = { ...referencia, id: "outra", empresaId: "outra" };
    const reservado = { ...referencia, id: "reservado", status: "reservado" as const };
    const p = {
      ...pedido,
      tipo: "encomenda" as const,
      encomenda: {
        tipos: [referencia.tipo],
        finalidade: "venda" as const,
        precoMax: referencia.precoVenda,
        bairros: [referencia.bairro],
      },
    };
    const r = prepararAtendimento(p, [p], [referencia, outro, reservado], agora);
    expect(r.totalCompativeis).toBe(1);
    expect(r.opcoes[0]?.id).toBe(referencia.id);
    expect(r.opcoes[0]?.motivos).toContain("Atende a todos os filtros cadastrados na encomenda.");
    expect(
      prepararAtendimento({ ...p, encomenda: { ...p.encomenda, precoMax: 1 } }, [p], [referencia], agora).opcoes,
    ).toHaveLength(0);
  });
  it("alternativas usam referência factual sem expor dados privados", () => {
    const referencia = imoveis.find((i) => i.status === "publicado")!;
    const alternativa = {
      ...referencia,
      id: "alternativa",
      codigo: "CA-TESTE",
      enderecoPrivado: "SEGREDO",
      proprietarioPessoaId: "PRIVADO",
    };
    const p = { ...pedido, imovelId: referencia.id };
    const r = prepararAtendimento(p, [p], [referencia, alternativa], agora);
    expect(r.opcoes.map((i) => i.id)).toEqual(["alternativa"]);
    expect(r.criterio).toContain("Orçamento não informado");
    expect(JSON.stringify(r)).not.toMatch(/SEGREDO|PRIVADO/);
  });
  it("histórico normaliza telefone, isola escopo e não usa email para unir pessoas", () => {
    const mesmo = { ...pedido, id: "segundo", telefone: "(65) 99999-0000" };
    const outro = { ...mesmo, id: "outro", tenantId: "outro" };
    const empresa = { ...mesmo, id: "empresa", empresaId: "outra" };
    const vazio = { ...mesmo, id: "vazio", telefone: "" };
    expect(prepararAtendimento(pedido, [pedido, mesmo, outro, empresa, vazio], [], agora).historico).toHaveLength(2);
    expect(prepararAtendimento({ ...pedido, telefone: "" }, [vazio], [], agora).historico).toHaveLength(0);
  });
  it("limita histórico e opções sem esconder os totais", () => {
    const r = prepararAtendimento(
      pedido,
      Array.from({ length: 25 }, (_, n) => ({ ...pedido, id: String(n) })),
      [],
      agora,
    );
    expect(r.totalHistorico).toBe(25);
    expect(r.historico).toHaveLength(20);
  });
});
