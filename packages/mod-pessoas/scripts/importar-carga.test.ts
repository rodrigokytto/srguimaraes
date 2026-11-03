import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, describe, expect, it, vi } from "vitest";
import { ArmazemPessoasMemoria } from "../src/armazem.ts";
import { ServicoCliente360 } from "../src/cliente360.ts";
import { cpfFicticio } from "../src/exemplo.ts";
import { importarCargaCSV, prepararCargaCSV } from "./importar-carga.ts";

const T = "00000000-0000-4000-8000-0000000000a1",
  T2 = "00000000-0000-4000-8000-0000000000a2",
  E = "00000000-0000-4000-8000-00000000e002";
const pastas: string[] = [];
function arquivo(texto: string) {
  const p = mkdtempSync(join(tmpdir(), "carga-ficticia-"));
  pastas.push(p);
  const f = join(p, "exemplo.csv");
  writeFileSync(f, texto);
  return f;
}
afterEach(() => {
  for (const p of pastas.splice(0)) rmSync(p, { recursive: true, force: true });
});
describe("carga CSV autorizada e idempotente", () => {
  it("lê BOM, delimitador brasileiro, aspas e quebras de linha sem trocar campos", () => {
    const p = prepararCargaCSV(
      '\uFEFFid_externo;nome;cidade;logradouro\r\norigem-1;"Pessoa, Exemplo";Tangará da Serra;"Rua de teste\ncom complemento"\r\n',
      T,
      E,
    );
    expect(p.erros).toEqual([]);
    expect(p.registros[0]?.dados).toMatchObject({
      nome: "Pessoa, Exemplo",
      endereco: { cidade: "Tangará da Serra", logradouro: "Rua de teste\ncom complemento" },
      consentimentos: [],
      verificados: [],
      vinculos: [],
    });
  });
  it("normaliza documento e data sem inventar confirmação ou consentimento", () => {
    const cpf = cpfFicticio("401203305"),
      texto = `nome,cpf,nascimento\nPessoa Exemplo,${cpf},02/01/1990\n`;
    const a = prepararCargaCSV(texto, T, E),
      b = prepararCargaCSV(texto, T, E);
    expect(a.registros[0]?.dados.idExterno).toBe(b.registros[0]?.dados.idExterno);
    expect(a.registros[0]?.dados.idExterno).not.toContain(cpf);
    expect(a.registros[0]?.dados).toMatchObject({
      nascimento: "1990-01-02",
      documento: cpf,
      consentimentos: [],
      verificados: [],
    });
  });
  it("pré-valida o lote todo e não grava uma parte quando há erro", async () => {
    const servico = new ServicoCliente360({ armazem: new ArmazemPessoasMemoria() }),
      gravar = vi.spyOn(servico, "identificar");
    const r = await importarCargaCSV(
      arquivo("id_externo,nome,cpf\n1,Pessoa Exemplo,\n2,Outra Pessoa,11111111111\n"),
      T,
      E,
      servico,
    );
    expect(r.estado).toBe("rejeitada");
    expect(r.erros).toEqual([{ linha: 3, codigo: "documento" }]);
    expect(gravar).not.toHaveBeenCalled();
  });
  it("repetir a carga preserva cadastro, contatos e histórico existentes", async () => {
    const servico = new ServicoCliente360({ armazem: new ArmazemPessoasMemoria() });
    const primeira = await importarCargaCSV(
      arquivo("id_externo,nome,email\n1,Pessoa Exemplo,pessoa@example.com\n"),
      T,
      E,
      servico,
    );
    const antes = await servico.listar(T, "");
    const repetida = await importarCargaCSV(arquivo("id_externo,nome,email\n1,Nome alterado,\n"), T, E, servico);
    const depois = await servico.listar(T, "");
    expect(primeira).toMatchObject({ novos: 1, falhas: 0 });
    expect(repetida).toMatchObject({ novos: 0, existentes: 1, falhas: 0 });
    expect(depois).toEqual(antes);
  });
  it("o contexto é fornecido pelo chamador e tenants continuam isolados", async () => {
    const servico = new ServicoCliente360({ armazem: new ArmazemPessoasMemoria() }),
      f = arquivo("id_externo,nome\n1,Pessoa Exemplo\n");
    await importarCargaCSV(f, T, E, servico);
    await importarCargaCSV(f, T2, E, servico);
    const a = await servico.listar(T, ""),
      b = await servico.listar(T2, "");
    expect(a).toHaveLength(1);
    expect(b).toHaveLength(1);
    expect(a[0]?.id).not.toBe(b[0]?.id);
    expect(() => prepararCargaCSV("id_externo,nome,tenant_id\n1,Pessoa Exemplo,x\n", T, E)).toThrow(/Cabeçalho/);
  });
  it("recusa nome numérico, identidade ausente, duplicata, contato e data inválidos", () => {
    const p = prepararCargaCSV(
      "id_externo,nome,email,nascimento\n1,0885304,,\n,Pessoa Exemplo,,\n2,Outra Pessoa,inválido,\n3,Pessoa de Teste,,31/02/2000\n4,Nome de Teste,,\n4,Outro Nome,,\n",
      T,
      E,
    );
    expect(p.erros.map((e) => e.codigo)).toEqual(["nome", "identidade", "contato", "data", "duplicado"]);
    expect(JSON.stringify(p.erros)).not.toMatch(/0885304|Pessoa|inválido/);
  });
  it("recusa colunas fora do contrato, aspas inválidas e IDs repetidos antes de importar", () => {
    expect(() => prepararCargaCSV("nome,saude\nPessoa Exemplo,qualquer\n", T, E)).toThrow(/Cabeçalho/);
    expect(() => prepararCargaCSV('id,nome\n1,"Pessoa sem fechamento\n', T, E)).toThrow(/aspas/);
    expect(() => prepararCargaCSV("id,id_externo,nome\n1,1,Pessoa Exemplo\n", T, E)).toThrow(/Cabeçalho/);
  });
  it("falhas do serviço não expõem erro, documento ou linha bruta", async () => {
    const servico = new ServicoCliente360({ armazem: new ArmazemPessoasMemoria() });
    vi.spyOn(servico, "identificar").mockRejectedValue(Error("conteúdo privado fictício"));
    const r = await importarCargaCSV(arquivo("id_externo,nome\n1,Pessoa Exemplo\n"), T, E, servico);
    expect(r).toMatchObject({ estado: "parcial", falhas: 1, erros: [{ linha: 2, codigo: "gravacao" }] });
    expect(JSON.stringify(r)).not.toContain("privado");
  });
});
