import { RegistrosMemoria } from "@plataforma/db";
import { expect, it } from "vitest";
import { entradaProjetoPrivado, ProjetosPrivados } from "./projetos-privados.ts";

const entrada = {
  nome: "Projeto fictício",
  cidade: "Tangará da Serra",
  empresaFonte: "Empresa fictícia",
  origem: "parceiro" as const,
  etapa: "Em estudo",
  fonteUrl: "https://example.com/projeto",
  referencia: "2026-10-26",
};
const montar = () => new ProjetosPrivados(new RegistrosMemoria(), () => new Date("2026-10-26T18:00:00Z"));
it("separa empresas e tenants e exige versão vigente ao alterar", async () => {
  const s = montar();
  const p = await s.salvar("00000000-0000-4000-8000-000000000001", "e", "autor", entrada);
  expect(await s.listar("00000000-0000-4000-8000-000000000001", "outra", true)).toEqual([]);
  expect(await s.listar("00000000-0000-4000-8000-000000000002", "e", true)).toEqual([]);
  await s.salvar("00000000-0000-4000-8000-000000000001", "e", "autor", {
    ...entrada,
    id: p.id,
    revisao: p.revisao,
    etapa: "Licenciado",
  });
  await expect(
    s.salvar("00000000-0000-4000-8000-000000000001", "e", "autor", { ...entrada, id: p.id, revisao: p.revisao }),
  ).rejects.toThrow(/atualizado/);
  await expect(
    s.salvar("00000000-0000-4000-8000-000000000001", "outra", "autor", { ...entrada, id: p.id, revisao: 1 }),
  ).rejects.toThrow();
  expect(() => entradaProjetoPrivado.parse({ ...entrada, fonteUrl: "javascript:alert(1)" })).toThrow();
  expect(() => entradaProjetoPrivado.parse({ ...entrada, referencia: "2026-02-30" })).toThrow();
});
it("confirma custo somente com evidência conferida do projeto e oculta finanças sem permissão", async () => {
  const s = montar();
  const p = await s.salvar("00000000-0000-4000-8000-000000000001", "e", "autor", entrada);
  const doc = {
    titulo: "Orçamento fictício",
    tipo: "orcamento" as const,
    url: "https://example.com/orcamento.pdf",
    versao: "1",
    referencia: "2026-10-26",
    conferido: false,
  };
  const d = await s.documento("00000000-0000-4000-8000-000000000001", "e", "autor", p.id, doc);
  const custo = {
    descricao: "Estrutura",
    natureza: "orcamento" as const,
    valorCentavos: 123456,
    referencia: "2026-10-26",
    documentoId: d.documentos[0]!.id,
    confirmado: true,
  };
  await expect(s.custo("00000000-0000-4000-8000-000000000001", "e", "autor", p.id, custo)).rejects.toThrow(/conferida/);
  const c = await s.documento("00000000-0000-4000-8000-000000000001", "e", "autor", p.id, {
    ...doc,
    versao: "2",
    conferido: true,
  });
  await s.custo("00000000-0000-4000-8000-000000000001", "e", "autor", p.id, {
    ...custo,
    documentoId: c.documentos[1]!.id,
  });
  const publico = (await s.listar("00000000-0000-4000-8000-000000000001", "e", false))[0]!;
  expect(publico.custos).toEqual([]);
  expect(publico.documentos).toEqual([]);
  const outro = await s.salvar("00000000-0000-4000-8000-000000000001", "e", "autor", {
    ...entrada,
    nome: "Outro projeto",
  });
  await expect(
    s.custo("00000000-0000-4000-8000-000000000001", "e", "autor", outro.id, {
      ...custo,
      documentoId: c.documentos[1]!.id,
    }),
  ).rejects.toThrow();
  expect(
    (await s.listar("00000000-0000-4000-8000-000000000001", "e", true)).find((x) => x.id === p.id)?.custos[0]
      ?.valorCentavos,
  ).toBe(123456);
});
it("importação verificada não duplica ou sobrescreve edições; não inventa custo", async () => {
  const s = montar();
  expect((await s.importarReferencias("00000000-0000-4000-8000-000000000001", "e", "autor")).adicionados).toBe(4);
  expect((await s.importarReferencias("00000000-0000-4000-8000-000000000001", "e", "autor")).adicionados).toBe(0);
  const ps = await s.listar("00000000-0000-4000-8000-000000000001", "e", true);
  expect(ps.every((p) => p.custos.length === 0)).toBe(true);
  expect(ps.some((p) => p.documentos.length)).toBe(true);
});

it("vincula terreno explicitamente com revisão, histórico e preservação nas edições", async () => {
  const s = montar(),
    tenant = "00000000-0000-4000-8000-000000000001";
  const p = await s.salvar(tenant, "e", "autor", entrada);
  const terreno = {
    id: "00000000-0000-4000-8000-000000000010",
    site: "guimaraes",
    codigo: "T10",
    titulo: "Terreno fictício",
    cidade: "Tangará da Serra",
    bairro: "Centro",
    slug: "terreno-ficticio",
    areaTerreno: 300,
    precoVenda: 150000,
    atualizadoEm: null,
  };
  const v = await s.vincularTerreno(
    tenant,
    "e",
    "planejador",
    { projetoId: p.id, revisao: p.revisao, justificativa: "Terreno escolhido para estudo documental" },
    terreno,
  );
  expect(v.terrenoVinculo).toMatchObject({
    terreno,
    autor: "planejador",
    justificativa: "Terreno escolhido para estudo documental",
    revisao: 2,
  });
  await expect(
    s.vincularTerreno(
      tenant,
      "e",
      "outro",
      { projetoId: p.id, revisao: 1, justificativa: "Tentativa desatualizada" },
      null,
    ),
  ).rejects.toThrow(/atualizado/);
  const editado = await s.salvar(tenant, "e", "autor", {
    ...entrada,
    id: p.id,
    revisao: v.revisao,
    nome: "Projeto revisto",
  });
  expect(editado.terrenoVinculo).toEqual(v.terrenoVinculo);
  const removido = await s.vincularTerreno(
    tenant,
    "e",
    "planejador",
    { projetoId: p.id, revisao: editado.revisao, justificativa: "Estudo encerrado sem aquisição" },
    null,
  );
  expect(removido.terrenoVinculo?.terreno).toBeNull();
  const h = await s.historicoTerreno(tenant, "e", p.id);
  expect(h).toHaveLength(2);
  expect(h[0]?.terreno).toBeNull();
  expect(h[1]?.terreno?.id).toBe(terreno.id);
  await expect(
    s.vincularTerreno(
      tenant,
      "outra",
      "intruso",
      { projetoId: p.id, revisao: removido.revisao, justificativa: "Acesso cruzado" },
      terreno,
    ),
  ).rejects.toThrow(/encontrado/);
  await expect(s.historicoTerreno("00000000-0000-4000-8000-000000000002", "e", p.id)).rejects.toThrow(/encontrado/);
});
