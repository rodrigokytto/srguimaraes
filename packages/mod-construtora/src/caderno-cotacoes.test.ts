import { RegistrosMemoria } from "@plataforma/db";
import { expect, it } from "vitest";
import { criarCadernoCotacoes, lerPropostas } from "./caderno-cotacoes.ts";

const T = "00000000-0000-4000-8000-000000000001",
  O = "00000000-0000-4000-8000-000000000002";
const demanda = {
  referenciaTecnica: "CIMENTO-CP-II",
  marca: "Marca fictícia",
  modelo: "CP II",
  unidade: "kg",
  quantidade: 100,
  destinoCep: "78300000",
  necessariaEm: "2026-11-10",
  condicaoPagamento: "avista",
};
const cotacao = {
  id: "local",
  fornecedor: "Fornecedor fictício",
  cidadeOrigem: "Tangará da Serra",
  referenciaTecnica: demanda.referenciaTecnica,
  marca: demanda.marca,
  modelo: demanda.modelo,
  unidade: "kg",
  conteudoEmbalagem: 50,
  minimoEmbalagens: 1,
  precoEmbalagemCentavos: 4000,
  freteCentavos: 1000,
  descargaCentavos: 0,
  adicionaisCentavos: 0,
  descontoCentavos: 0,
  custosConfirmados: true,
  estoqueEmbalagens: 5,
  entregaEm: "2026-11-01",
  prazoConfirmado: true,
  cotadaEm: "2026-10-26",
  validaAte: "2026-10-30",
  destinoCep: demanda.destinoCep,
  condicaoPagamento: "avista",
  evidencia: "Proposta fictícia 001",
  natureza: "cotacao_fornecedor",
};
const conteudo = JSON.stringify({ versao: 1, rotulo: "Cimento da obra fictícia", demanda, cotacoes: [cotacao] });
const servico = (repo = new RegistrosMemoria()) =>
  criarCadernoCotacoes(
    repo,
    async (t) => ({ id: t }),
    () => new Date("2026-10-26T12:00:00Z"),
  );
it("importa uma vez, não confia em confirmações do arquivo e só compara após revisão humana", async () => {
  const s = servico();
  const a = await s.importar(T, conteudo, "json", "equipe");
  expect((await s.importar(T, conteudo, "json", "equipe")).id).toBe(a.id);
  expect(await s.listar(T)).toHaveLength(1);
  expect((await s.comparar(T, a.id)).elegiveis).toHaveLength(0);
  const b = await s.revisar(
    T,
    {
      id: a.id,
      versao: a.versao,
      cotacaoId: "local",
      custos: true,
      prazo: true,
      estoque: true,
      evidencia: "Conferência com fornecedor fictício",
      confirmado: true,
    },
    "equipe",
  );
  expect((await s.comparar(T, b.id)).elegiveis[0]?.totalEntregueCentavos).toBe(9000);
  await expect(
    s.revisar(
      T,
      {
        id: a.id,
        versao: a.versao,
        cotacaoId: "local",
        custos: false,
        prazo: false,
        estoque: false,
        evidencia: "Revisão antiga fictícia",
        confirmado: true,
      },
      "equipe",
    ),
  ).rejects.toThrow(/versão/i);
  await expect(s.obter(O, a.id)).rejects.toThrow(/encontrad/i);
  expect(await s.listar(O)).toEqual([]);
});
it("não confirma estoque, logística ou custos ausentes e não usa lote arquivado", async () => {
  const s = servico();
  const a = await s.importar(
    T,
    JSON.stringify({ versao: 1, rotulo: "Incompleta", demanda, cotacoes: [{ ...cotacao, freteCentavos: null }] }),
    "json",
    "equipe",
  );
  await expect(
    s.revisar(
      T,
      {
        id: a.id,
        versao: 1,
        cotacaoId: "local",
        custos: true,
        prazo: true,
        estoque: true,
        evidencia: "Tentativa sem frete confirmado",
        confirmado: true,
      },
      "equipe",
    ),
  ).rejects.toThrow();
  await s.arquivar(T, a.id, 1, "equipe");
  await expect(s.comparar(T, a.id)).rejects.toThrow(/arquivad/i);
});
it("valida arquivo estrito e CSV com aspas, sem coercionar ausência para zero", () => {
  expect(() => lerPropostas(`${conteudo}x`, "json")).toThrow();
  expect(() => lerPropostas(JSON.stringify({ ...JSON.parse(conteudo), tenantId: T }), "json")).toThrow();
  expect(() => lerPropostas("x".repeat(150001), "json")).toThrow();
  const obj = {
    ...Object.fromEntries(Object.entries(demanda).map(([k, v]) => [`demanda.${k}`, String(v)])),
    ...Object.fromEntries(
      Object.entries({ ...cotacao, fornecedor: "Loja; fictícia", freteCentavos: null }).map(([k, v]) => [
        `cotacao.${k}`,
        v === null ? "" : String(v),
      ]),
    ),
  };
  const csv =
    Object.keys(obj).join(";") +
    "\n" +
    Object.values(obj)
      .map((v) => `"${v.replaceAll('"', '""')}"`)
      .join(";");
  const a = lerPropostas(csv, "csv");
  expect(a.cotacoes[0]?.freteCentavos).toBeNull();
  expect(a.cotacoes[0]?.fornecedor).toBe("Loja; fictícia");
  expect(() => lerPropostas(`${csv}\n${csv.split("\n")[1]}`, "csv")).toThrow();
});

it("empresa diferente no mesmo tenant não lê nem revisa o caderno", async () => {
  const repo = new RegistrosMemoria();
  let empresa = T;
  const s = criarCadernoCotacoes(repo, async () => ({ id: empresa }));
  const a = await s.importar(T, conteudo, "json", "equipe");
  empresa = O;
  expect(await s.listar(T)).toEqual([]);
  await expect(s.obter(T, a.id)).rejects.toThrow();
  await expect(
    s.revisar(
      T,
      {
        id: a.id,
        versao: 1,
        cotacaoId: "local",
        custos: true,
        prazo: true,
        estoque: true,
        evidencia: "Empresa não autorizada",
        confirmado: true,
      },
      "equipe",
    ),
  ).rejects.toThrow();
});

it("complementar condições recebidas preserva auditoria e invalida conferência anterior", async () => {
  const s = servico();
  const a = await s.importar(T, conteudo, "json", "equipe");
  const b = await s.revisar(
    T,
    {
      id: a.id,
      versao: 1,
      cotacaoId: "local",
      custos: true,
      prazo: true,
      estoque: true,
      evidencia: "Conferência fictícia inicial",
      confirmado: true,
    },
    "equipe",
  );
  const c = await s.complementar(
    T,
    {
      id: b.id,
      versao: b.versao,
      cotacaoId: "local",
      freteCentavos: 2000,
      descargaCentavos: 0,
      adicionaisCentavos: 0,
      estoqueEmbalagens: 10,
      entregaEm: "2026-11-02",
      evidencia: "Condições corrigidas do fornecedor",
      confirmado: true,
    },
    "equipe",
  );
  expect(c.cotacoes[0]?.freteCentavos).toBe(2000);
  expect(c.revisoes.local).toBeUndefined();
  expect((await s.comparar(T, c.id)).elegiveis).toHaveLength(0);
  await expect(
    s.complementar(
      O,
      {
        id: c.id,
        versao: c.versao,
        cotacaoId: "local",
        freteCentavos: 0,
        descargaCentavos: 0,
        adicionaisCentavos: 0,
        estoqueEmbalagens: 10,
        entregaEm: "2026-11-02",
        evidencia: "Não autorizado em outra empresa",
        confirmado: true,
      },
      "equipe",
    ),
  ).rejects.toThrow();
});

it("histórico é consultável somente pela empresa proprietária", async () => {
  const s = servico();
  const a = await s.importar(T, conteudo, "json", "equipe");
  await s.arquivar(T, a.id, 1, "equipe");
  expect((await s.historico(T, a.id)).map((v) => v.acao)).toEqual(["arquivar", "importar"]);
  await expect(s.historico(O, a.id)).rejects.toThrow();
});
