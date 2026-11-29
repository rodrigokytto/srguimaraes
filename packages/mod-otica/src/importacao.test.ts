import { fakerPT_BR as faker } from "@faker-js/faker";
import { RegistrosMemoria } from "@plataforma/db";
import { describe, expect, it } from "vitest";
import { ServicoOtica } from "./dominio.ts";
import { importarOtica, lerCsv } from "./importacao.ts";

const T = "00000000-0000-4000-8000-000000000001";
const E = "00000000-0000-4000-8000-0000000000e1";
const EC = "00000000-0000-4000-8000-0000000000c1";

async function montar() {
  const servico = new ServicoOtica(new RegistrosMemoria(), () => new Date("2026-11-20T15:00:00Z"));
  // As lojas vêm do cadastro da ótica, não do arquivo.
  await servico.salvarLoja(T, E, "gestor", { codigo: "L01", nome: "Loja Centro", cidade: "Cuiabá" });
  await servico.salvarLoja(T, E, "gestor", { codigo: "L02", nome: "Loja Bairro", cidade: "Cuiabá" });
  return servico;
}

const produtos = [
  "codigo;descricao;marca;tipo;categoria;preco_venda;custo",
  'ARM-1;"Armação acetato; preta";Marca A;armacao;acetato;389,90;145',
  "LEN-1;Lente monofocal 1.56;Marca B;lente;monofocal;290;90",
  "ARM-1;Repetida;Marca A;armacao;;10;1",
  "X;Código curto demais;Marca;armacao;;10;1",
  "LEN-2;Lente;Marca;oculos;;10;1",
].join("\n");
const estoque = [
  "codigo_loja,codigo_produto,quantidade",
  "L01,ARM-1,12",
  "L02,ARM-1,3",
  "L01,LEN-1,20",
  "L09,ARM-1,5",
  "L01,NAO-EXISTE,1",
  "L01,LEN-1,-2",
].join("\n");

describe("importação da implantação da ótica (CSV por loja)", () => {
  it("lê CSV com aspas e separador ponto e vírgula ou vírgula", () => {
    const r = lerCsv(produtos);
    expect(r.cabecalho).toEqual(["codigo", "descricao", "marca", "tipo", "categoria", "preco_venda", "custo"]);
    expect(r.linhas[0]?.descricao).toBe("Armação acetato; preta");
    expect(lerCsv(estoque).linhas[0]).toEqual({ codigo_loja: "L01", codigo_produto: "ARM-1", quantidade: "12" });
  });

  it("simular valida e relata sem gravar; gravar aplica; reimportar não duplica o estoque", async () => {
    const servico = await montar();
    const nome = faker.person.fullName();
    const clientes = [
      "id_externo;codigo_loja;nome;documento;nascimento;email;telefone",
      `c-1;L01;${nome};;1980-02-03;;`,
      `c-2;L77;${faker.person.fullName()};;;;`,
      "c-3;L02;;;;;",
    ].join("\n");
    const base = {
      servico,
      tenantId: T,
      empresaId: E,
      autor: "importacao:teste",
      arquivos: { produtos, estoque, clientes },
    };

    const sim = await importarOtica({ ...base, modo: "simular", empresaCliente: { id: EC, nome: "Óticas" } });
    expect(sim.relatorio.produtos).toMatchObject({ linhas: 5, validas: 2, novos: 2, atualizados: 0 });
    expect(Object.keys(sim.relatorio.produtos.rejeitadas).sort()).toEqual([
      "campo_invalido:codigo",
      "campo_invalido:tipo",
      "codigo_repetido_no_arquivo",
    ]);
    expect(sim.relatorio.estoque).toMatchObject({ linhas: 6, validas: 3 });
    expect(sim.relatorio.estoque.rejeitadas.loja_fora_do_cadastro).toEqual({ quantidade: 1, linhas: [5] });
    expect(sim.relatorio.lojasDesconhecidas).toEqual(["L09", "L77"]);
    expect(sim.relatorio.clientes).toMatchObject({ linhas: 3, validas: 1 });
    // O relatório não repete valores das linhas.
    expect(JSON.stringify(sim.relatorio)).not.toContain(nome);
    expect(JSON.stringify(sim.relatorio)).not.toContain("Armação");
    expect(sim.clientes360).toEqual([
      expect.objectContaining({ empresaId: EC, sistema: "otica-l01", idExterno: "c-1", vinculos: ["cliente_otica"] }),
    ]);
    expect(await servico.listarProdutos(T, E)).toEqual([]);

    const gravado = await importarOtica({ ...base, modo: "gravar" });
    expect(gravado.relatorio.estoque).toMatchObject({ validas: 3, ajustes: 3 });
    // Sem empresa do Cliente 360, clientes não seguem.
    expect(gravado.relatorio.clientes.rejeitadas.empresa_do_cliente360_nao_informada?.quantidade).toBe(1);
    const lista = await servico.listarProdutos(T, E);
    expect(lista.map((p) => [p.codigo, p.precoVendaCentavos]).sort()).toEqual([
      ["ARM-1", 38990],
      ["LEN-1", 29000],
    ]);
    const saldos = await servico.saldosCrus(T, E);
    expect(saldos.map((s) => s.quantidade).sort((a, b) => a - b)).toEqual([3, 12, 20]);

    // Reimportar o mesmo arquivo: produtos atualizados, estoque sem mudança.
    const de_novo = await importarOtica({ ...base, modo: "gravar" });
    expect(de_novo.relatorio.produtos).toMatchObject({ novos: 0, atualizados: 2 });
    expect(de_novo.relatorio.estoque).toMatchObject({ ajustes: 0, semMudanca: 3 });
    expect((await servico.saldosCrus(T, E)).map((s) => s.quantidade).sort((a, b) => a - b)).toEqual([3, 12, 20]);

    // Contagem física menor: ajusta para baixo.
    await importarOtica({
      ...base,
      modo: "gravar",
      arquivos: { estoque: "codigo_loja;codigo_produto;quantidade\nL01;ARM-1;10" },
    });
    const arm = (await servico.listarProdutos(T, E)).find((p) => p.codigo === "ARM-1")!;
    const loja = (await servico.listarLojas(T, E)).find((l) => l.codigo === "L01")!;
    expect(
      (await servico.saldosCrus(T, E)).find((s) => s.lojaId === loja.id && s.produtoId === arm.id)?.quantidade,
    ).toBe(10);
  });
});
