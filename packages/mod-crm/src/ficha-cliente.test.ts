import { RegistrosMemoria } from "@plataforma/db";
import { describe, expect, it } from "vitest";
import { analisarFicha, FichasCliente, fichaClienteSchema, type OfertaFicha } from "./ficha-cliente.ts";

const T = "00000000-0000-4000-8000-000000000101",
  E = "00000000-0000-4000-8000-000000000102",
  P = "00000000-0000-4000-8000-000000000103";
const agora = () => new Date("2026-10-28T14:00:00Z");
const dados = () =>
  fichaClienteSchema.parse({
    objetivo: "alugar",
    cidade: "Tangará da Serra",
    tipos: ["casa"],
    orcamentoMax: 2200,
    quartosMin: 2,
    vagasMin: 1,
    responsavelId: "operador",
    proximaAcao: "Conferir opções",
    prazoAcao: "2026-10-29T14:00:00Z",
  });
const oferta: OfertaFicha = {
  id: "i",
  codigo: "CA1",
  tipo: "casa",
  cidade: "Tangará da Serra",
  bairro: "Centro",
  finalidades: ["aluguel"],
  precoAluguel: 1800,
  valorCondominio: 250,
  iptuAnual: 1200,
  quartos: 2,
  vagas: 1,
  caracteristicas: [],
  atualizadoEm: agora().toISOString(),
};
describe("ficha e oportunidades do cliente", () => {
  it("preserva revisão e impede sobrescrita concorrente e acesso entre empresas/tenants", async () => {
    const repo = new RegistrosMemoria(),
      s = new FichasCliente(repo, agora);
    const f = await s.salvar(T, E, P, "operador", { chave: P, versao: 0, dados: dados() });
    expect(f.versao).toBe(1);
    const s2 = new FichasCliente(repo, agora);
    expect(await s2.listar(T, E, P)).toHaveLength(1);
    expect(await s2.listar(T, P, P)).toHaveLength(0);
    expect(await s2.listar(P, E, P)).toHaveLength(0);
    await expect(s.salvar(T, E, P, "operador", { chave: P, versao: 0, dados: dados() })).rejects.toThrow("alterada");
    const atual = await s.salvar(T, E, P, "operador", { chave: P, versao: 1, dados: { ...dados(), etapa: "visita" } });
    expect(atual.versao).toBe(2);
    expect(await s.historico(T, E, P, P)).toHaveLength(2);
    await expect(s.salvar(T, E, E, "operador", { chave: P, versao: 2, dados: dados() })).rejects.toThrow("outra ficha");
  });
  it("compara custo mensal total, não aceita encargo ou vaga desconhecido", () => {
    const d = dados();
    const r = analisarFicha(
      d,
      [
        oferta,
        { ...oferta, id: "caro", precoAluguel: 2000 },
        { ...oferta, id: "incerto", valorCondominio: undefined },
        { ...oferta, id: "vaga", vagas: undefined },
      ],
      agora(),
    );
    expect(r.opcoes.map((o) => o.id)).toEqual(["i"]);
    expect(r.opcoes[0]?.valorComparado).toBe(2150);
    expect(r.pendentes).toBe(2);
    expect(r.incompativeis).toBe(1);
  });
  it("não confunde finalidade, área de terreno com construída ou características ausentes", () => {
    const d = { ...dados(), areaMin: 100, caracteristicas: ["piscina"] };
    expect(
      analisarFicha(d, [{ ...oferta, areaTerreno: 200, caracteristicas: ["piscina"] }], agora()).opcoes,
    ).toHaveLength(0);
    expect(analisarFicha(d, [{ ...oferta, areaConstruida: 120, caracteristicas: [] }], agora()).opcoes).toHaveLength(0);
    expect(analisarFicha({ ...dados(), objetivo: "comprar" }, [oferta], agora()).opcoes).toHaveLength(0);
  });
  it("sem perfil mínimo ou com ficha suspensa/concluída não gera ofertas", () => {
    expect(analisarFicha({ ...dados(), orcamentoMax: undefined }, [oferta], agora()).perguntas.length).toBeGreaterThan(
      0,
    );
    for (const etapa of ["suspenso", "concluido"] as const)
      expect(analisarFicha({ ...dados(), etapa }, [oferta], agora()).opcoes).toHaveLength(0);
  });
  it("não usa oferta antiga, não presume disponibilidade, informa lacuna de captação", () => {
    const r = analisarFicha(dados(), [{ ...oferta, atualizadoEm: "2020-01-01T00:00:00Z" }], agora());
    expect(r.opcoes).toHaveLength(0);
    expect(r.proximaAcao).toContain("captar");
    expect(analisarFicha({ ...dados(), objetivo: "vender" }, [oferta], agora()).proximaAcao).toContain("captação");
  });
  it("recusa orçamento, intervalos e limites inválidos", () => {
    expect(fichaClienteSchema.safeParse({ ...dados(), orcamentoMax: -1 }).success).toBe(false);
    expect(fichaClienteSchema.safeParse({ ...dados(), orcamentoMin: 3000 }).success).toBe(false);
  });
});
