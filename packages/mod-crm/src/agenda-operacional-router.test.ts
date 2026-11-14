import { RegistrosMemoria } from "@plataforma/db";
import { BarramentoMemoria, RegistroServicos } from "@plataforma/modulo-sdk";
import { describe, expect, it } from "vitest";
import { criarRotasAgenda } from "./agenda-operacional-router.ts";

const t = "00000000-0000-4000-8000-000000000001",
  e = "00000000-0000-4000-8000-000000000002",
  u = "00000000-0000-4000-8000-000000000003",
  outro = "00000000-0000-4000-8000-000000000004";
const compromisso = {
  id: "00000000-0000-4000-8000-000000000005",
  versao: 0,
  titulo: "Tarefa fictícia",
  tipo: "tarefa" as const,
  inicio: "2026-11-16T13:00:00Z",
  fim: "2026-11-16T14:00:00Z",
  responsavelId: u,
  pessoaId: null,
  status: "agendado" as const,
  local: "",
  observacoes: "",
  motivoCancelamento: "",
};
function montar(producao = false) {
  const rotas = criarRotasAgenda({
    repo: new RegistrosMemoria(),
    producao,
    empresas: async () => [{ id: e, nome: "Empresa fictícia" }],
    responsaveis: async () => [
      { id: u, nome: "Responsável fictício" },
      { id: outro, nome: "Outra pessoa fictícia" },
    ],
    pessoaValida: async () => false,
  });
  const ctx = {
    tenantId: t,
    usuarioId: u,
    db: null,
    eventos: new BarramentoMemoria(),
    servicos: new RegistroServicos(),
  };
  return {
    admin: rotas.createCaller({ ...ctx, permissoes: new Set(["*"]) }),
    operador: rotas.createCaller({ ...ctx, permissoes: new Set(["crm.ler", "crm.oportunidade.gravar"]) }),
    leitor: rotas.createCaller({ ...ctx, permissoes: new Set(["crm.ler"]) }),
  };
}
describe("rotas da agenda", () => {
  it("nega empresa alheia, cliente inválido, responsável inativo e gravação por leitor", async () => {
    const { admin, leitor } = montar();
    await expect(admin.listar({ empresaId: outro })).rejects.toMatchObject({ code: "FORBIDDEN" });
    await expect(leitor.salvar({ empresaId: e, compromisso })).rejects.toMatchObject({ code: "FORBIDDEN" });
    await expect(
      admin.salvar({ empresaId: e, compromisso: { ...compromisso, pessoaId: outro } }),
    ).rejects.toMatchObject({ code: "BAD_REQUEST" });
    await expect(
      admin.salvar({ empresaId: e, compromisso: { ...compromisso, responsavelId: e } }),
    ).rejects.toMatchObject({ code: "BAD_REQUEST" });
  });
  it("operador vê e edita somente seus compromissos", async () => {
    const { admin, operador } = montar();
    const salvo = await admin.salvar({ empresaId: e, compromisso: { ...compromisso, responsavelId: outro } });
    expect(await operador.listar({ empresaId: e })).toEqual([]);
    await expect(operador.salvar({ empresaId: e, compromisso: salvo })).rejects.toMatchObject({ code: "FORBIDDEN" });
    expect(await operador.responsaveis({ empresaId: e })).toHaveLength(1);
  });
  it("produção não aceita memória como armazenamento real", async () => {
    await expect(montar(true).admin.listar({ empresaId: e })).rejects.toMatchObject({ code: "PRECONDITION_FAILED" });
  });
});
