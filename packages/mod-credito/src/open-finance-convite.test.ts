import { RegistrosMemoria } from "@plataforma/db";
import { describe, expect, it } from "vitest";
import { ServicoConexoesOpenFinance } from "./open-finance.ts";
import { ServicoConvitesOpenFinance } from "./open-finance-convite.ts";

const T = "00000000-0000-4000-8000-000000000001";
const P = "00000000-0000-4000-8000-000000000021";
const CHAVE = "k".repeat(40);

function montar(agora = new Date("2026-11-25T12:00:00Z")) {
  const repo = new RegistrosMemoria();
  const conexoes = new ServicoConexoesOpenFinance(repo);
  const donos = new Map<string, string>();
  const relogio = { agora };
  const s = new ServicoConvitesOpenFinance({
    repo,
    conexoes,
    chave: CHAVE,
    tokenConexao: async (clientUserId) => ({ token: `tk-${clientUserId}`, expiraEm: null }),
    donoDoItem: async (itemId) => donos.get(itemId) ?? null,
    agora: () => relogio.agora,
  });
  return { s, conexoes, donos, relogio };
}

describe("convite de Open Finance", () => {
  it("o código não leva a pessoa e só conclui com item criado pelo próprio convite", async () => {
    const { s, conexoes, donos } = montar();
    const { codigo } = await s.criar(T, "analista", { pessoaId: P });
    expect(codigo).not.toContain(P);
    const { token } = await s.token(codigo);
    const conviteId = token.slice(3);
    donos.set("item-de-outro-convite", "outro");
    await expect(s.concluir(codigo, "item-de-outro-convite")).rejects.toThrow("Não reconhecemos");
    donos.set("item-certo-123", conviteId);
    expect(await s.concluir(codigo, "item-certo-123")).toEqual({ conexoes: 1 });
    expect(await conexoes.ativos(T, P)).toEqual(["item-certo-123"]);
    expect(await s.situacao(codigo)).toMatchObject({ concluido: true });
    await expect(s.token(codigo)).rejects.toThrow("já foi usado");
  });
  it("recusa código adulterado e vencido", async () => {
    const { s, relogio } = montar();
    const { codigo } = await s.criar(T, "analista", { pessoaId: P });
    const adulterado = `${codigo.slice(0, -2)}xx`;
    await expect(s.situacao(adulterado)).rejects.toThrow("Link inválido");
    relogio.agora = new Date("2026-11-29T12:00:00Z");
    await expect(s.situacao(codigo)).rejects.toThrow("Link inválido");
  });
});
