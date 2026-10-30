import { fakerPT_BR as faker } from "@faker-js/faker";
import { ArmazemPessoasMemoria, ServicoCliente360 } from "@plataforma/mod-pessoas";
import { describe, expect, it } from "vitest";
import { importarLote, lerLinhaImportacao } from "./importacao-cliente360.ts";

const TENANT = "00000000-0000-4000-8000-0000000000a1";
const EMPRESA = "00000000-0000-4000-8360-00000000a001";

function cadastro(idExterno: string, extra: Record<string, unknown> = {}) {
  return {
    empresaId: EMPRESA,
    empresaTipo: "outra",
    empresaNome: "Origem de teste",
    sistema: "teste-lote",
    idExterno,
    nome: faker.person.fullName(),
    emails: [],
    telefones: [],
    vinculos: ["cliente"],
    consentimentos: [
      { finalidade: "atendimento", situacao: "concedido", baseLegal: "legitimo_interesse", canal: "importacao" },
    ],
    ...extra,
  };
}

/** CPF com dígitos verificadores válidos, gerado ao acaso: nunca um documento real. */
function cpfFicticio(): string {
  const base = faker.string.numeric(9);
  const dig = (s: string, p: number) => {
    let soma = 0;
    for (let i = 0; i < s.length; i++) soma += Number(s[i]) * (p - i);
    const r = (soma * 10) % 11;
    return r === 10 ? 0 : r;
  };
  const d1 = dig(base, 10);
  return `${base}${d1}${dig(`${base}${d1}`, 11)}`;
}

const linha = (v: unknown) => JSON.stringify(v);
const servico = () => new ServicoCliente360({ armazem: new ArmazemPessoasMemoria() });

describe("lerLinhaImportacao", () => {
  it("aceita um cadastro válido", () => {
    const r = lerLinhaImportacao(linha(cadastro("1")));
    expect(r.ok).toBe(true);
  });

  it("recusa JSON inválido sem repetir o conteúdo da linha", () => {
    const r = lerLinhaImportacao("{nome: 'Maria'");
    expect(r).toEqual({ ok: false, motivo: "json_invalido" });
  });

  it("recusa campo fora do contrato e informa só o caminho do campo", () => {
    const cpf = cpfFicticio();
    const r = lerLinhaImportacao(linha({ ...cadastro("1"), cpf }));
    expect(r.ok).toBe(false);
    if (!r.ok) {
      expect(r.motivo).toMatch(/^campo_invalido:/);
      expect(r.motivo).not.toContain(cpf);
    }
  });

  it("recusa nome curto demais", () => {
    const r = lerLinhaImportacao(linha(cadastro("1", { nome: "A" })));
    expect(r).toEqual({ ok: false, motivo: "campo_invalido:nome" });
  });

  it("não transforma matrícula ou código numérico em uma pessoa", () => {
    for (const nome of ["0123456", "9876543", "123.456", "---"])
      expect(lerLinhaImportacao(linha(cadastro("codigo-ficticio", { nome })))).toEqual({
        ok: false,
        motivo: "nome_sem_identificacao",
      });
    expect(lerLinhaImportacao(linha(cadastro("nome-ficticio", { nome: "José da Silva" }))).ok).toBe(true);
    expect(lerLinhaImportacao(linha(cadastro("empresa-ficticia", { nome: "3M Materiais", tipo: "PJ" }))).ok).toBe(true);
  });
});

describe("importarLote", () => {
  it("grava os cadastros, conta por sistema e ignora linhas em branco", async () => {
    const svc = servico();
    const resumo = await importarLote(
      svc,
      TENANT,
      [linha(cadastro("1")), "", linha(cadastro("2"))],
      "importacao:teste",
    );
    expect(resumo.linhas).toBe(2);
    expect(resumo.gravados).toBe(2);
    expect(resumo.novosCadastros).toBe(2);
    expect(resumo.porSistema["teste-lote"]).toEqual({ lidos: 2, gravados: 2, rejeitados: 0 });
    expect(resumo.rejeitados).toEqual({});
  });

  it("unifica dois cadastros com o mesmo CPF em uma pessoa", async () => {
    const svc = servico();
    const documento = cpfFicticio();
    const nome = faker.person.fullName();
    const resumo = await importarLote(
      svc,
      TENANT,
      [linha(cadastro("1", { nome, documento })), linha(cadastro("2", { nome, documento, sistema: "outro" }))],
      "importacao:teste",
    );
    expect(resumo.gravados).toBe(2);
    expect(resumo.pessoasRetornadas).toBe(1);
  });

  it("é idempotente: reimportar o mesmo arquivo atualiza em vez de duplicar", async () => {
    const svc = servico();
    const linhas = [linha(cadastro("1")), linha(cadastro("2"))];
    await importarLote(svc, TENANT, linhas, "importacao:teste");
    const segunda = await importarLote(svc, TENANT, linhas, "importacao:teste");
    expect(segunda.novosCadastros).toBe(0);
    expect(segunda.atualizados).toBe(2);
  });

  it("rejeita a linha inválida, guarda o número dela e segue com as outras", async () => {
    const svc = servico();
    const resumo = await importarLote(
      svc,
      TENANT,
      [linha(cadastro("1")), "não é json", linha(cadastro("3", { nome: "A" }))],
      "importacao:teste",
    );
    expect(resumo.gravados).toBe(1);
    expect(resumo.rejeitados).toEqual({
      json_invalido: { quantidade: 1, linhas: [2] },
      "campo_invalido:nome": { quantidade: 1, linhas: [3] },
    });
    expect(resumo.porSistema["teste-lote"]).toEqual({ lidos: 2, gravados: 1, rejeitados: 1 });
  });

  it("recusa dado de saúde como regra do Cliente 360, sem interromper o lote", async () => {
    const svc = servico();
    const resumo = await importarLote(
      svc,
      TENANT,
      [linha(cadastro("1", { nome: "Receita oftalmologica grau" })), linha(cadastro("2"))],
      "importacao:teste",
    );
    expect(resumo.gravados).toBe(1);
    expect(Object.keys(resumo.rejeitados)).toEqual(["regra:ErroDadoSaude"]);
  });

  it("guarda no máximo 20 números de linha por motivo", async () => {
    const svc = servico();
    const linhas = Array.from({ length: 25 }, () => "x");
    const resumo = await importarLote(svc, TENANT, linhas, "importacao:teste");
    expect(resumo.rejeitados.json_invalido?.quantidade).toBe(25);
    expect(resumo.rejeitados.json_invalido?.linhas).toHaveLength(20);
  });

  it("aceita leitura assíncrona (arquivo grande lido em fluxo)", async () => {
    const svc = servico();
    async function* fluxo() {
      yield linha(cadastro("1"));
      yield linha(cadastro("2"));
    }
    const resumo = await importarLote(svc, TENANT, fluxo(), "importacao:teste");
    expect(resumo.gravados).toBe(2);
  });
});
