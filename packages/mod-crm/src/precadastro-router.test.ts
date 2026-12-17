import { randomUUID } from "node:crypto";
import { RegistrosMemoria } from "@plataforma/db";
import { BarramentoMemoria, RegistroServicos } from "@plataforma/modulo-sdk";
import { describe, expect, it, vi } from "vitest";
import { FichasCliente, fichaClienteSchema } from "./ficha-cliente.ts";
import { criarRotasPreCadastro } from "./precadastro-router.ts";

describe("Pré-cadastro e ficha comercial", () => {
  it("barra leitores sem autorização e empresas externas antes de consultar a fonte", async () => {
    const empresaId = randomUUID(),
      fonte = vi.fn(async () => ({ itens: [], proximoCursor: null }));
    const router = criarRotasPreCadastro(
      new RegistrosMemoria(),
      { fonte },
      {
        empresas: async () => [{ id: empresaId, nome: "Empresa fictícia", origem: "imobiliaria" }],
        fontes: async () => [],
        responsaveis: async () => [],
      },
    );
    const ctx = {
      tenantId: randomUUID(),
      usuarioId: randomUUID(),
      permissoes: new Set(["crm.comercial.ler"]),
      db: null,
      eventos: new BarramentoMemoria(),
      servicos: new RegistroServicos(),
    };
    await expect(router.createCaller(ctx).listar({ empresaId })).rejects.toMatchObject({ code: "FORBIDDEN" });
    await expect(
      router.createCaller({ ...ctx, permissoes: new Set(["*"]) }).listar({ empresaId: randomUUID() }),
    ).rejects.toMatchObject({ code: "FORBIDDEN" });
    expect(fonte).not.toHaveBeenCalled();
  });

  it("mostra somente interesse declarado da mesma pessoa e empresa, sem notas e captação privadas", async () => {
    const tenant = randomUUID(),
      empresaId = randomUUID(),
      pessoaId = randomUUID(),
      repo = new RegistrosMemoria();
    const fichas = new FichasCliente(repo);
    const dados = fichaClienteSchema.parse({
      objetivo: "comprar",
      cidade: "Tangará da Serra",
      orcamentoMax: 300000,
      responsavelId: randomUUID(),
      proximaAcao: "Conferir interesse",
      prazoAcao: "2026-11-01T12:00:00Z",
      observacoes: "NOTA PRIVADA",
    });
    await fichas.salvar(tenant, empresaId, pessoaId, "operador", { chave: randomUUID(), versao: 0, dados });
    await fichas.salvar(tenant, empresaId, randomUUID(), "operador", { chave: randomUUID(), versao: 0, dados });
    const router = criarRotasPreCadastro(
      repo,
      {
        fonte: async () => ({
          itens: [
            {
              pessoaId,
              nome: "Cliente fictício",
              fontes: ["crm_guimaraes"],
              atualizadoEm: "2026-10-30T12:00:00Z",
              contatos: { emails: [], telefones: [] },
              atendimentoAutorizado: false,
            },
          ],
          proximoCursor: null,
        }),
      },
      {
        empresas: async () => [{ id: empresaId, nome: "Empresa fictícia", origem: "imobiliaria" }],
        fontes: async () => [],
        responsaveis: async () => [],
      },
    );
    const ctx = {
      tenantId: tenant,
      usuarioId: randomUUID(),
      permissoes: new Set(["*"]),
      db: null,
      eventos: new BarramentoMemoria(),
      servicos: new RegistroServicos(),
    };
    const r = await router.createCaller(ctx).listar({ empresaId });
    expect(r.itens[0]?.interesses).toHaveLength(1);
    expect(r.itens[0]?.interesses[0]?.orcamentoMax).toBe(300000);
    expect(JSON.stringify(r)).not.toContain("NOTA PRIVADA");
    expect(r.itens[0]?.interesses[0]).not.toHaveProperty("captacao");
    expect(await fichas.listar(tenant, empresaId, pessoaId)).toHaveLength(1);
  });
});
