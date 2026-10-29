import { randomUUID } from "node:crypto";
import { RegistrosMemoria } from "@plataforma/db";
import { BarramentoMemoria, type ContextoPlataforma, RegistroServicos } from "@plataforma/modulo-sdk";
import { describe, expect, it, vi } from "vitest";
import { type ConfigFichaCliente, criarRotasFichaCliente } from "./ficha-cliente-router.ts";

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
function montar(ordenar?: ConfigFichaCliente["ordenar"]) {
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
      ordenar,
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

describe("rotina interna do assistente", () => {
  it("só executa automaticamente após habilitação explícita e não duplica tarefas", async () => {
    const { chamar } = montar();
    const c = chamar(),
      entrada = { empresaId: E, pessoaId: P, chave: randomUUID(), versao: 0, dados: dados() };
    await c.salvar(entrada);
    expect((await c.painel({ empresaId: E, pessoaId: P })).assistente.tarefas).toHaveLength(0);
    await c.configurarAssistente({ empresaId: E, pessoaId: P, habilitado: true });
    await c.salvar({ ...entrada, versao: 1 });
    const p = await c.painel({ empresaId: E, pessoaId: P });
    expect(p.assistente.habilitado).toBe(true);
    expect(p.assistente.tarefas.length).toBeGreaterThan(0);
    await c.organizar({ empresaId: E, pessoaId: P });
    expect((await c.painel({ empresaId: E, pessoaId: P })).assistente.tarefas).toHaveLength(
      p.assistente.tarefas.length,
    );
    expect(p.enviosExecutados).toBe(false);
  });
  it("leitura não permite organizar nem configurar e outra empresa não enxerga tarefas", async () => {
    const { chamar } = montar();
    const leitor = chamar(["crm.comercial.ler", "pessoas.ler", "pessoas.ver_dados_completos"]);
    await expect(leitor.organizar({ empresaId: E, pessoaId: P })).rejects.toMatchObject({ code: "FORBIDDEN" });
    await expect(leitor.configurarAssistente({ empresaId: E, pessoaId: P, habilitado: true })).rejects.toMatchObject({
      code: "FORBIDDEN",
    });
    await expect(chamar().organizar({ empresaId: P, pessoaId: P })).rejects.toThrow();
  });
  it("só chama o Cérebro com permissão de IA e contexto mínimo", async () => {
    const modelo = vi.fn(
      async (_ctx: Parameters<NonNullable<ConfigFichaCliente["ordenar"]>>[0], _empresa: string, prompt: string) => {
        const contexto = JSON.parse(prompt.split("Contexto: ")[1]!);
        return { texto: JSON.stringify({ ordem: contexto.acoes }), bloqueado: false };
      },
    );
    const { chamar } = montar(modelo);
    const base = { empresaId: E, pessoaId: P };
    await chamar().salvar({ ...base, chave: randomUUID(), versao: 0, dados: dados() });
    const permissoes = ["crm.comercial.gravar", "pessoas.ler", "pessoas.ver_dados_completos"];
    await chamar(permissoes).organizar(base);
    expect(modelo).not.toHaveBeenCalled();
    const r = await chamar([...permissoes, "ia.usar"]).organizar(base);
    expect(r.resultados[0]?.origem).toBe("ia");
    expect(modelo).toHaveBeenCalledTimes(1);
    const contexto = modelo.mock.calls[0]![2];
    expect(contexto).not.toContain("Proprietário fictício");
    expect(contexto).not.toContain("UC-FICTICIA");
    expect(contexto).not.toContain(P);
  });
  it("minuta exige preenchimento, versão atual, vínculo e permissão", async () => {
    const { chamar } = montar();
    const c = chamar();
    const base = { empresaId: E, pessoaId: P };
    const f = await c.salvar({ ...base, chave: randomUUID(), versao: 0, dados: dados() });
    await expect(c.prepararAutorizacao({ ...base, id: f.id, versao: 1 })).rejects.toThrow("Complete");
    const dadosCompletos = {
      ...dados(),
      captacao: {
        ...dados().captacao,
        proprietarioCpf: "00000000000",
        proprietarioRg: "RG fictício",
        valorPretendido: 1000,
        comissaoInicial: 100,
        taxaAdministracao: 10,
        taxaRenovacao: 5,
        qualificacaoIntermediadora: "Empresa fictícia",
        textoPrivacidade: "Texto fictício revisado",
        autorizacaoModeloRevisado: true,
      },
    };
    const revisada = await c.salvar({ ...base, chave: f.id, versao: 1, dados: dadosCompletos });
    await expect(c.prepararAutorizacao({ ...base, id: f.id, versao: 1 })).rejects.toThrow("alterada");
    const minuta = await c.prepararAutorizacao({ ...base, id: f.id, versao: revisada.versao });
    expect(minuta.assinada).toBe(false);
    await expect(chamar(["crm.comercial.ler"]).prepararAutorizacao({ ...base, id: f.id, versao: 2 })).rejects.toThrow();
    await expect(c.prepararAutorizacao({ ...base, empresaId: P, id: f.id, versao: 2 })).rejects.toThrow();
  });
});
