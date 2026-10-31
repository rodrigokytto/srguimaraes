import { type CnpjPublico, ErroCnpjPublico } from "@plataforma/mod-integracoes";
import { ArmazemPessoasMemoria, ServicoCliente360 } from "@plataforma/mod-pessoas";
import { describe, expect, it } from "vitest";
import { enriquecerCnpjs } from "./enriquecimento-cnpj.ts";

const T = "00000000-0000-4000-8000-0000000000a1";
const LOJA = { empresaId: "00000000-0000-4000-8360-00000000a001", empresaTipo: "outra", empresaNome: "Loja" } as const;
const CNPJ_A = "11222333000181";
const CNPJ_B = "11444777000161";

async function montar() {
  const pessoas = new ServicoCliente360({ armazem: new ArmazemPessoasMemoria() });
  const a = await pessoas.identificar(
    T,
    { ...LOJA, sistema: "pdv", idExterno: "1", tipo: "PJ", documento: CNPJ_A, nome: "Exemplo" },
    "teste",
  );
  await pessoas.identificar(
    T,
    { ...LOJA, sistema: "pdv", idExterno: "2", tipo: "PJ", documento: CNPJ_B, nome: "Outra" },
    "teste",
  );
  return { pessoas, pessoaA: a.pessoaId };
}

const publico = (cnpj: string): CnpjPublico => ({
  cnpj,
  razaoSocial: "EMPRESA EXEMPLO DE TESTE LTDA",
  situacao: "ATIVA",
  endereco: { cidade: "TANGARA DA SERRA", uf: "MT", cep: "78300000" },
  telefones: ["6533330000"],
  emails: ["contato@exemplo.com.br"],
});

describe("enriquecerCnpjs", () => {
  it("grava os dados públicos como cadastro próprio, unido à mesma empresa pelo CNPJ", async () => {
    const { pessoas, pessoaA } = await montar();
    const r = await enriquecerCnpjs({
      pessoas,
      tenantId: T,
      modo: "gravar",
      consultar: async (cnpj) => {
        if (cnpj === CNPJ_B) throw new ErroCnpjPublico("nao_encontrado");
        return publico(cnpj);
      },
    });
    expect(r).toEqual({ cnpjs: 2, gravados: 1, falhas: { nao_encontrado: 1 } });
    const perfil = await pessoas.perfil(T, pessoaA, { completo: true, autor: "teste" });
    expect(perfil.cadastros.map((c) => c.sistema).sort()).toEqual(["cnpj_publico", "pdv"]);
  });

  it("simular consulta, mas não grava; e repetir não duplica", async () => {
    const { pessoas, pessoaA } = await montar();
    const consultar = async (cnpj: string) => publico(cnpj);
    const s = await enriquecerCnpjs({ pessoas, tenantId: T, modo: "simular", consultar });
    expect(s.gravados).toBe(2);
    let perfil = await pessoas.perfil(T, pessoaA, { completo: true, autor: "teste" });
    expect(perfil.cadastros).toHaveLength(1);
    await enriquecerCnpjs({ pessoas, tenantId: T, modo: "gravar", consultar });
    await enriquecerCnpjs({ pessoas, tenantId: T, modo: "gravar", consultar });
    perfil = await pessoas.perfil(T, pessoaA, { completo: true, autor: "teste" });
    expect(perfil.cadastros).toHaveLength(2);
  });
});
