import { imoveisDemonstracao } from "@plataforma/mod-imobiliaria";
import { describe, expect, it } from "vitest";
import { criarAcervoParaPessoas } from "./acervo-pessoas.ts";

const T = "00000000-0000-4000-8000-0000000000aa";

describe("acervo publicado para o perfil de busca do Cliente 360", () => {
  const todos = imoveisDemonstracao(new Date());
  const publicados = todos.filter((i) => i.status === "publicado");
  const acervo = criarAcervoParaPessoas(async () => publicados);

  it("devolve só o que o site mostra, ordenado pela aderência", async () => {
    const alvo = publicados.find((i) => i.finalidades.includes("venda") && i.quartos >= 2)!;
    const r = await acervo.compativeis(
      T,
      {
        finalidade: "venda",
        bairros: [alvo.bairro],
        quartosMin: alvo.quartos,
        precoMax: (alvo.precoVenda ?? 0) * 1.05,
      },
      5,
    );
    expect(r.length).toBeGreaterThan(0);
    expect(r[0]!.pontos).toBe(100);
    expect(r.map((x) => x.pontos)).toEqual([...r.map((x) => x.pontos)].sort((a, b) => b - a));
    for (const x of r) {
      expect(x.url).toMatch(/^\/imovel\//);
      expect(Object.keys(x)).not.toEqual(
        expect.arrayContaining(["enderecoPrivado", "proprietarioPessoaId", "corretorId"]),
      );
    }
  });

  it("cruza imóveis publicados recentemente com os perfis de busca", async () => {
    // Dois anúncios publicados ontem; o resto fica com a data de publicação do acervo de demonstração.
    const ontem = new Date(Date.now() - 86_400_000);
    const lista = publicados.map((i, n) => (n < 2 ? { ...i, finalidades: ["venda" as const], publicadoEm: ontem } : i));
    const recente = lista.filter(
      (i) => i.publicadoEm && Date.now() - new Date(i.publicadoEm).getTime() < 15 * 86_400_000,
    );
    expect(recente.length).toBeGreaterThanOrEqual(2);
    const r = await criarAcervoParaPessoas(async () => lista).novosParaPerfis(
      T,
      15,
      [
        { pessoaId: "a", criterios: { finalidade: "venda" } },
        { pessoaId: "b", criterios: { finalidade: "venda", cidade: "Cuiabá" } },
      ],
      60,
    );
    const vendaRecente = recente.filter((i) => i.finalidades.includes("venda"));
    expect(r).toHaveLength(vendaRecente.length);
    for (const x of r) expect(x.clientes.map((c) => c.pessoaId)).toEqual(["a"]);
  });

  it("mostra o valor do aluguel quando os clientes compatíveis querem alugar", async () => {
    const ontem = new Date(Date.now() - 86_400_000);
    const base = publicados[0]!;
    const imovel = {
      ...base,
      finalidades: ["venda" as const, "aluguel" as const],
      precoVenda: 400_000,
      precoAluguel: 2_000,
      publicadoEm: ontem,
    };
    const r = await criarAcervoParaPessoas(async () => [imovel]).novosParaPerfis(
      T,
      15,
      [{ pessoaId: "inquilino", criterios: { finalidade: "aluguel" } }],
      60,
    );
    expect(r[0]?.imovel.preco).toBe(2_000);
  });
});
