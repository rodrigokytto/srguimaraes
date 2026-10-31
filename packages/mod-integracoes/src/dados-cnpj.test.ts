import { describe, expect, it } from "vitest";
import { consultarCnpjPublico, ErroCnpjPublico } from "./dados-cnpj.ts";

const CNPJ = "11222333000181";

const resposta = {
  cnpj: CNPJ,
  razao_social: "EMPRESA EXEMPLO DE TESTE LTDA",
  nome_fantasia: "EXEMPLO",
  descricao_situacao_cadastral: "ATIVA",
  cnae_fiscal: 4711302,
  cnae_fiscal_descricao: "Comércio varejista de mercadorias em geral",
  logradouro: "RUA DAS FLORES",
  numero: "100",
  complemento: "SALA 2",
  bairro: "CENTRO",
  municipio: "TANGARA DA SERRA",
  uf: "MT",
  cep: "78300000",
  ddd_telefone_1: "6533330000",
  email: "contato@exemplo.com.br",
  qsa: [{ nome_socio: "SOCIO PESSOA FISICA", cnpj_cpf_do_socio: "***123456**" }],
};

const http = (status: number, corpo: unknown) => {
  const chamadas: string[] = [];
  const requisitar = (async (url: string) => {
    chamadas.push(url);
    return new Response(JSON.stringify(corpo), { status });
  }) as unknown as typeof fetch;
  return { requisitar, chamadas };
};

describe("consultarCnpjPublico", () => {
  it("devolve o cadastro público da empresa, sem os sócios", async () => {
    const { requisitar, chamadas } = http(200, resposta);
    const r = await consultarCnpjPublico("11.222.333/0001-81", requisitar);
    expect(chamadas).toEqual([`https://brasilapi.com.br/api/cnpj/v1/${CNPJ}`]);
    expect(r).toEqual({
      cnpj: CNPJ,
      razaoSocial: "EMPRESA EXEMPLO DE TESTE LTDA",
      nomeFantasia: "EXEMPLO",
      situacao: "ATIVA",
      atividade: "Comércio varejista de mercadorias em geral",
      endereco: {
        logradouro: "RUA DAS FLORES",
        numero: "100",
        complemento: "SALA 2",
        bairro: "CENTRO",
        cidade: "TANGARA DA SERRA",
        uf: "MT",
        cep: "78300000",
      },
      telefones: ["6533330000"],
      emails: ["contato@exemplo.com.br"],
    });
    expect(JSON.stringify(r)).not.toContain("SOCIO");
  });

  it("não consulta documento que não é CNPJ válido", async () => {
    const { requisitar, chamadas } = http(200, resposta);
    await expect(consultarCnpjPublico("12345678901", requisitar)).rejects.toBeInstanceOf(ErroCnpjPublico);
    expect(chamadas).toHaveLength(0);
  });

  it("CNPJ inexistente e fonte fora do ar viram erros distintos", async () => {
    await expect(consultarCnpjPublico(CNPJ, http(404, {}).requisitar)).rejects.toMatchObject({
      motivo: "nao_encontrado",
    });
    await expect(consultarCnpjPublico(CNPJ, http(503, {}).requisitar)).rejects.toMatchObject({
      motivo: "indisponivel",
    });
  });
});
