import { RegistrosMemoria } from "@plataforma/db";
import { describe, expect, it } from "vitest";
import { ArmazenamentoMemoria } from "./adaptadores.ts";
import { ServicoDossies } from "./dossie-servico.ts";
import { ServicoDocumentos } from "./servico.ts";

const tenant = "00000000-0000-4000-8000-000000000001";
function preparar() {
  const repositorio = new RegistrosMemoria();
  const documentos = new ServicoDocumentos({ repositorio, armazenamento: new ArmazenamentoMemoria() });
  return { repositorio, servico: new ServicoDossies({ repositorio, documentos }) };
}
describe("numeração automática de dossiês", () => {
  it("continua o histórico informado, serializa criações concorrentes e nunca reutiliza número", async () => {
    const { servico } = preparar();
    await servico.continuarNumeracao(tenant, "admin", { ultimoNumero: 2615, referencia: "Livro histórico fictício" });
    const criados = await Promise.all(
      Array.from({ length: 12 }, (_, indice) =>
        servico.criar(tenant, "teste", {
          jornada: "captacao_venda",
          titulo: "Dossiê fictício",
          empresaId: indice % 2 ? "00000000-0000-4000-8000-0000000000c1" : null,
        }),
      ),
    );
    expect(criados.map((d) => d.numero).sort((a, b) => (a ?? 0) - (b ?? 0))).toEqual(
      Array.from({ length: 12 }, (_, i) => 2616 + i),
    );
    await expect(
      servico.continuarNumeracao(tenant, "admin", { ultimoNumero: 2, referencia: "Não pode retroceder" }),
    ).rejects.toThrow(/inferior/);
    expect((await servico.criar(tenant, "teste", { jornada: "compra", titulo: "Outro fictício" })).numero).toBe(2628);
  });
  it("preserva números existentes e compartilha a sequência entre empresas do grupo", async () => {
    const { repositorio, servico } = preparar();
    const antigo = await servico.criar(tenant, "teste", { jornada: "compra", titulo: "Histórico fictício" });
    await repositorio.transacao(tenant, (tx) => tx.salvar("dossie", antigo.id, null, { ...antigo, numero: 8900 }));
    expect((await servico.criar(tenant, "teste", { jornada: "compra", titulo: "Novo fictício" })).numero).toBe(8901);
    expect(
      (
        await servico.criar(tenant, "teste", {
          jornada: "compra",
          titulo: "Outra empresa",
          empresaId: "00000000-0000-4000-8000-000000000002",
        })
      ).numero,
    ).toBe(8902);
  });
  it("numera legados sem apagar o histórico e não consome números em transação abortada", async () => {
    const { repositorio, servico } = preparar();
    const antigo = await servico.criar(tenant, "teste", { jornada: "compra", titulo: "Legado fictício" });
    const { numero: _numero, ...legado } = antigo;
    await repositorio.transacao(tenant, (tx) => tx.salvar("dossie", antigo.id, null, legado));
    await servico.continuarNumeracao(tenant, "admin", { ultimoNumero: 500, referencia: "Arquivo histórico fictício" });
    expect(await servico.numeracao(tenant)).toEqual({ ultimoNumero: 500, proximoNumero: 502 });
    const novo = await servico.criar(tenant, "teste", { jornada: "compra", titulo: "Novo fictício" });
    expect((await servico.obter(tenant, antigo.id)).dossie).toMatchObject({ titulo: antigo.titulo, numero: 501 });
    expect(novo.numero).toBe(502);
    await expect(servico.criar(tenant, "teste", { jornada: "compra", titulo: "x" })).rejects.toThrow();
    expect((await servico.criar(tenant, "teste", { jornada: "compra", titulo: "Após falha" })).numero).toBe(503);
  });
  it("central e CRM continuam o mesmo piso, sem cruzar dados de outro tenant", async () => {
    const { servico } = preparar();
    await servico.continuarNumeracao(tenant, "admin", { ultimoNumero: 2680, referencia: "Piso fictício autorizado" });
    expect((await servico.criar(tenant, "teste", { jornada: "compra", titulo: "Central fictícia" })).numero).toBe(2681);
    const origem = {
      fichaId: "00000000-0000-4000-8000-000000000011",
      versao: 1,
      empresaId: "00000000-0000-4000-8000-0000000000c1",
      pessoaId: "00000000-0000-4000-8000-000000000012",
      jornada: "captacao_venda" as const,
      titulo: "CRM fictício",
      proprietario: { nome: "Pessoa fictícia", cpf: "", rg: "", profissao: "", telefone: "", endereco: "" },
      imovel: { codigoImovel: "", endereco: "", descricao: "", ucEnergia: "", ucAgua: "" },
    };
    const crm = await servico.abrirCaptacao(tenant, "teste", origem);
    expect((await servico.obter(tenant, crm.id)).dossie.numero).toBe(2682);
    expect((await servico.abrirCaptacao(tenant, "teste", origem)).id).toBe(crm.id);
    expect(await servico.numeracao(tenant)).toEqual({ ultimoNumero: 2682, proximoNumero: 2683 });
    expect(await servico.numeracao(tenant)).toEqual({ ultimoNumero: 2682, proximoNumero: 2683 });
    expect((await servico.criar(tenant, "teste", { jornada: "compra", titulo: "Central seguinte" })).numero).toBe(2683);
    expect(
      (
        await servico.criar("00000000-0000-4000-8000-000000000099", "teste", {
          jornada: "compra",
          titulo: "Outro ambiente",
        })
      ).numero,
    ).toBe(1);
  });
  it("respeita contadores legados e bloqueia duplicidades sem renumerar", async () => {
    const { repositorio, servico } = preparar();
    await repositorio.transacao(tenant, (tx) =>
      tx.salvar("dossie_numeracao", "empresa-antiga", null, { ultimoNumero: 9000 }),
    );
    const a = await servico.criar(tenant, "teste", { jornada: "compra", titulo: "Fictício A" });
    const b = await servico.criar(tenant, "teste", { jornada: "compra", titulo: "Fictício B" });
    expect(a.numero).toBe(9001);
    await repositorio.transacao(tenant, (tx) => tx.salvar("dossie", b.id, null, { ...b, numero: a.numero }));
    await expect(servico.criar(tenant, "teste", { jornada: "compra", titulo: "Não deve criar" })).rejects.toThrow(
      "duplicados",
    );
    expect((await servico.obter(tenant, b.id)).dossie.numero).toBe(a.numero);
  });
});
