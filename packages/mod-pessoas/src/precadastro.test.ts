import { randomUUID } from "node:crypto";
import { describe, expect, it } from "vitest";
import { ArmazemPessoasMemoria } from "./armazem.ts";
import { ServicoCliente360 } from "./cliente360.ts";

describe("Pré-cadastro de fontes próprias", () => {
  it("não volta a apresentar cadastros anonimizados", async () => {
    const s = new ServicoCliente360({ armazem: new ArmazemPessoasMemoria() });
    const t = randomUUID(),
      e = randomUUID();
    const criado = await s.identificar(
      t,
      {
        empresaId: e,
        empresaTipo: "imobiliaria",
        empresaNome: "Empresa fictícia",
        sistema: "crm_guimaraes",
        idExterno: randomUUID(),
        nome: "Pessoa fictícia",
      },
      "teste",
    );
    expect((await s.preCadastrosEmpresa(t, e)).itens).toHaveLength(1);
    await s.anonimizar(t, criado.pessoaId, "dpo", "Pedido fictício do titular");
    expect((await s.preCadastrosEmpresa(t, e)).itens).toEqual([]);
  });
  it("pagina cadastros próprios por empresa sem expor contatos nem trazer fontes não autorizadas", async () => {
    const s = new ServicoCliente360({ armazem: new ArmazemPessoasMemoria() });
    const t = randomUUID(),
      e = randomUUID(),
      outra = randomUUID();
    for (const [sistema, empresa] of [
      ["imobiliaria", e],
      ["crm_guimaraes", e],
      ["lista_publica", e],
      ["imobiliaria", outra],
    ])
      await s.identificar(
        t,
        {
          empresaId: empresa!,
          empresaTipo: "imobiliaria",
          empresaNome: "Empresa fictícia",
          sistema: sistema!,
          idExterno: randomUUID(),
          nome: `Cliente fictício ${randomUUID()}`,
        },
        "teste",
      );
    const p = await s.preCadastrosEmpresa(t, e, undefined, 1);
    expect(p.itens).toHaveLength(1);
    expect(p.proximoCursor).toBeTruthy();
    const segunda = await s.preCadastrosEmpresa(t, e, p.proximoCursor!, 1);
    expect(segunda.itens).toHaveLength(1);
    expect(segunda.proximoCursor).toBeNull();
    expect(segunda.itens[0]?.pessoaId).not.toBe(p.itens[0]?.pessoaId);
    expect(p.itens[0]).not.toHaveProperty("documento");
    expect(p.itens[0]).not.toHaveProperty("telefone");
    expect(p.itens[0]?.atendimentoAutorizado).toBe(false);
    expect((await s.preCadastrosEmpresa(randomUUID(), e)).itens).toEqual([]);
    expect((await s.preCadastrosEmpresa(t, randomUUID())).itens).toEqual([]);
  });
  it("respeita a autorização atual sem inferir capacidade de compra", async () => {
    const s = new ServicoCliente360({ armazem: new ArmazemPessoasMemoria() });
    const t = randomUUID(),
      e = randomUUID();
    const registro = { empresaId: e, sistema: "crm_guimaraes", idExterno: "cliente-ficticio" };
    await s.identificar(
      t,
      {
        ...registro,
        empresaTipo: "imobiliaria",
        empresaNome: "Empresa fictícia",
        nome: "Cliente fictício",
        consentimentos: [
          { finalidade: "atendimento", situacao: "concedido", baseLegal: "consentimento", canal: "teste" },
        ],
      },
      "teste",
    );
    expect((await s.preCadastrosEmpresa(t, e)).itens[0]?.atendimentoAutorizado).toBe(true);
    await s.registrarConsentimento(
      t,
      registro,
      { finalidade: "atendimento", situacao: "revogado", baseLegal: "consentimento", canal: "teste" },
      "teste",
    );
    const r = (await s.preCadastrosEmpresa(t, e)).itens[0]!;
    expect(r.atendimentoAutorizado).toBe(false);
    expect(r).not.toHaveProperty("score");
    expect(r).not.toHaveProperty("familia");
  });
});
