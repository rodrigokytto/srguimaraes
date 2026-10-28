import { randomUUID } from "node:crypto";
import { RegistrosMemoria } from "@plataforma/db";
import { BarramentoMemoria, type ContextoPlataforma, RegistroServicos } from "@plataforma/modulo-sdk";
import { describe, expect, it } from "vitest";
import { criarRotasFichaCliente } from "./ficha-cliente-router.ts";

const T = "00000000-0000-4000-8000-000000000101",
  E = "00000000-0000-4000-8000-000000000102",
  P = "00000000-0000-4000-8000-000000000103",
  U = "00000000-0000-4000-8000-000000000104";
const em = "2026-10-28T15:00:00Z";
const dados = () => ({
  objetivo: "locar" as const,
  responsavelId: U,
  proximaAcao: "Conferir documentos",
  prazoAcao: em,
  consentimentoContato: true,
  captacao: {
    proprietarioNome: "Proprietário fictício",
    proprietarioTelefone: "Telefone fictício",
    enderecoPrivado: "Endereço fictício privado",
    energiaUc: "UC-FICTICIA-ENERGIA",
    samaeUc: "UC-FICTICIA-SAMAE",
  },
});
function montar() {
  const servicos = new RegistroServicos(),
    eventos = new BarramentoMemoria(),
    repo = new RegistrosMemoria();
  const r = criarRotasFichaCliente(
    repo,
    {
      acesso: {
        empresas: async () => [{ id: E, nome: "Empresa fictícia", origem: "imobiliaria" }],
        responsaveis: async () => [{ id: U, nome: "Equipe fictícia" }],
        pessoaValida: async (ctx, _e, p) => ctx.tenantId === T && p === P,
        fontes: async () => [],
      },
      ofertas: async () => [],
    },
    () => new Date(em),
  );
  const chamar = (permissoes = ["*"], tenantId: string | null = T, usuarioId = U) =>
    r.createCaller({
      tenantId,
      usuarioId,
      permissoes: new Set(permissoes),
      servicos,
      eventos,
      db: null,
    } as ContextoPlataforma);
  return { chamar, servicos, eventos, repo };
}
describe("ficha 360 autorizada e histórico de atendimento", () => {
  it("dados privados exigem equipe com permissões e vínculo de pessoa e empresa", async () => {
    const { chamar } = montar();
    const entrada = { empresaId: E, pessoaId: P, chave: randomUUID(), versao: 0, dados: dados() };
    await chamar().salvar(entrada);
    for (const permissoes of [[], ["crm.comercial.ler"], ["crm.comercial.ler", "pessoas.ler"]])
      await expect(chamar(permissoes).painel({ empresaId: E, pessoaId: P })).rejects.toMatchObject({
        code: "FORBIDDEN",
      });
    await expect(chamar(["*"], null).painel({ empresaId: E, pessoaId: P })).rejects.toThrow();
    await expect(chamar(["*"], P).painel({ empresaId: E, pessoaId: P })).rejects.toThrow("Cliente não disponível");
    await expect(chamar().painel({ empresaId: P, pessoaId: P })).rejects.toThrow();
    await expect(
      chamar().salvar({ ...entrada, chave: randomUUID(), dados: { ...dados(), responsavelId: P } }),
    ).rejects.toThrow("responsável ativo");
    const p = await chamar().painel({ empresaId: E, pessoaId: P });
    expect(p.fichas[0]?.dados.captacao?.energiaUc).toBe("UC-FICTICIA-ENERGIA");
    expect(p.enviosExecutados).toBe(false);
  });
  it("ligações e conversas ficam append-only e repetição de chave não duplica", async () => {
    const { chamar } = montar();
    const c = chamar();
    const i = {
      empresaId: E,
      pessoaId: P,
      dados: {
        chave: randomUUID(),
        tipo: "ligacao" as const,
        direcao: "recebido" as const,
        resumo: "Cliente fictício confirmou interesse",
        ocorridoEm: em,
      },
    };
    await c.registrarInteracao(i);
    await c.registrarInteracao(i);
    expect((await c.painel({ empresaId: E, pessoaId: P })).interacoes).toHaveLength(1);
    await expect(
      c.registrarInteracao({ ...i, dados: { ...i.dados, resumo: "Tentativa de sobrescrever" } }),
    ).rejects.toThrow();
    await expect(
      c.registrarInteracao({ ...i, dados: { ...i.dados, chave: randomUUID(), ocorridoEm: "2027-01-01T00:00:00Z" } }),
    ).rejects.toThrow();
  });
  it("não libera abordagem por checkbox sem base de contato e limite do grupo", async () => {
    const { chamar, servicos } = montar();
    const c = chamar();
    await c.salvar({ empresaId: E, pessoaId: P, chave: randomUUID(), versao: 0, dados: dados() });
    expect((await c.painel({ empresaId: E, pessoaId: P })).fichas[0]?.podePrepararContato).toBe(false);
    let base = true;
    servicos.registrar("core.consentimentos", { possuiBase: async () => base });
    servicos.registrar("crm.contatos", { consultar: async () => ({ permitido: true }) });
    expect((await c.painel({ empresaId: E, pessoaId: P })).fichas[0]?.podePrepararContato).toBe(true);
    base = false;
    expect((await c.painel({ empresaId: E, pessoaId: P })).fichas[0]?.podePrepararContato).toBe(false);
  });
  it("respeita momento combinado e lista esteira por empresa sem campos privados", async () => {
    const { chamar, servicos } = montar();
    const c = chamar();
    servicos.registrar("core.consentimentos", { possuiBase: async () => true });
    servicos.registrar("crm.contatos", { consultar: async () => ({ permitido: true }) });
    await c.salvar({
      empresaId: E,
      pessoaId: P,
      chave: randomUUID(),
      versao: 0,
      dados: { ...dados(), naoContatarAntes: "2026-10-30T15:00:00Z" },
    });
    const painel = await c.painel({ empresaId: E, pessoaId: P });
    expect(painel.fichas[0]?.podePrepararContato).toBe(false);
    expect(painel.fichas[0]?.momentoContato).toContain("Aguardar");
    const fila = await c.fila({ empresaId: E });
    expect(fila.itens).toHaveLength(1);
    expect(JSON.stringify(fila)).not.toContain("UC-FICTICIA");
    await expect(c.fila({ empresaId: P })).rejects.toMatchObject({ code: "FORBIDDEN" });
  });
});
