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
      Array.from({ length: 12 }, () =>
        servico.criar(tenant, "teste", {
          jornada: "captacao_venda",
          titulo: "Dossiê fictício",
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
  it("preserva números existentes e isola a sequência por empresa", async () => {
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
    ).toBe(1);
  });
  it("numera legados sem apagar o histórico e não consome números em transação abortada", async () => {
    const { repositorio, servico } = preparar();
    const antigo = await servico.criar(tenant, "teste", { jornada: "compra", titulo: "Legado fictício" });
    const { numero: _numero, ...legado } = antigo;
    await repositorio.transacao(tenant, (tx) => tx.salvar("dossie", antigo.id, null, legado));
    await servico.continuarNumeracao(tenant, "admin", { ultimoNumero: 500, referencia: "Arquivo histórico fictício" });
    const novo = await servico.criar(tenant, "teste", { jornada: "compra", titulo: "Novo fictício" });
    expect((await servico.obter(tenant, antigo.id)).dossie).toMatchObject({ titulo: antigo.titulo, numero: 501 });
    expect(novo.numero).toBe(502);
    await expect(servico.criar(tenant, "teste", { jornada: "compra", titulo: "x" })).rejects.toThrow();
    expect((await servico.criar(tenant, "teste", { jornada: "compra", titulo: "Após falha" })).numero).toBe(503);
  });
});
