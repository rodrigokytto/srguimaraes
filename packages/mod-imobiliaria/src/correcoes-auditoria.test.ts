import { BarramentoMemoria, RegistroServicos } from "@plataforma/modulo-sdk";
import { describe, expect, it } from "vitest";
import { DEMO_TENANT, imoveisDemonstracao, siteCasaNova } from "./demo.ts";
import { criarModuloImobiliaria } from "./index.ts";
import { RepositorioMemoria } from "./repositorio.ts";

const agora = new Date("2026-10-22T14:00:00Z");
function montar() {
  const repo = new RepositorioMemoria({ sites: [siteCasaNova()], imoveis: imoveisDemonstracao(agora) });
  const modulo = criarModuloImobiliaria({ repositorio: repo, agora: () => agora });
  const caller = (p: string[]) =>
    modulo.router.createCaller({
      tenantId: DEMO_TENANT,
      usuarioId: "teste",
      permissoes: new Set(p),
      db: null,
      eventos: new BarramentoMemoria(),
      servicos: new RegistroServicos(),
    });
  return { repo, equipe: caller(["*"]), leitor: caller(["imobiliaria.ler"]) };
}
describe("regressões da auditoria", () => {
  it("abrir Hoje e Agentes não executa nem grava sugestões", async () => {
    const { repo, leitor } = montar();
    await leitor.admin.plataforma.hoje({ site: "casanova" });
    await leitor.admin.plataforma.agentes.listar({ site: "casanova" });
    expect(repo.execucoes).toHaveLength(0);
    expect(repo.sugestoes.size).toBe(0);
  });
  it("aprovar rascunho de resposta não declara envio nem muda o pedido", async () => {
    const { repo, equipe } = montar();
    const recebido = await equipe.publico.enviarPedido({
      site: "casanova",
      tipo: "contato",
      nome: "Cliente Teste",
      telefone: "(65) 99999-0000",
      consentimentoContato: true,
    });
    await equipe.admin.plataforma.agentes.executar({ site: "casanova", agente: "atendente" });
    const sugestao = [...repo.sugestoes.values()].find((s) => s.tipo === "responder");
    if (!sugestao) throw Error("Sugestão ausente");
    await equipe.admin.plataforma.sugestoes.decidir({ site: "casanova", id: sugestao.id, decisao: "aprovar" });
    const pedido = [...repo.leads.values()].find((p) => p.protocolo === recebido.protocolo);
    expect(pedido?.status).toBe("novo");
    expect(pedido?.observacoesInternas ?? "").not.toContain("enviada");
  });
});

it("cadastro manual é idempotente e mantém origem, consentimento e próxima ação", async () => {
  const { repo, equipe, leitor } = montar();
  const entrada = {
    site: "casanova",
    chave: crypto.randomUUID(),
    tipo: "contato" as const,
    nome: "Cliente Teste Manual",
    telefone: "(65) 99999-0000",
    consentimentoContato: true as const,
    origem: "painel" as const,
    responsavelId: "corretor-teste",
    proximaAcao: { descricao: "Confirmar preferências com o cliente", prazo: "2026-10-23T14:00:00Z" },
  };
  const a = await equipe.admin.pedidos.criar(entrada);
  const b = await equipe.admin.pedidos.criar(entrada);
  expect(a.id).toBe(b.id);
  expect(repo.leads.size).toBe(1);
  const lead = [...repo.leads.values()][0]!;
  expect(lead.origem).toBe("painel");
  expect(lead.responsavelId).toBe("corretor-teste");
  expect(lead.proximaAcao?.prazo).toBeInstanceOf(Date);
  await expect(leitor.admin.pedidos.criar(entrada)).rejects.toThrow();
});
