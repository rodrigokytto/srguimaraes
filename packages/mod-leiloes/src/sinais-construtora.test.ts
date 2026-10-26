import { RegistrosMemoria } from "@plataforma/db";
import { expect, it, vi } from "vitest";
import { lerPaginaPncp, lerPopulacao, MUNICIPIOS, SinaisConstrutora } from "./sinais-construtora.ts";

const agora = () => new Date("2026-10-26T12:00:00Z");
const tenant = "00000000-0000-4000-8000-000000000001";
const populacao = [{}, ...Object.keys(MUNICIPIOS).map((D1C) => ({ D1C, D2C: "93", D3C: "2022", V: "12345" }))];
const edital = {
  numeroControlePNCP: "00000000000000-1-000001/2026",
  objetoCompra: "Construção de escola fictícia",
  unidadeOrgao: { codigoIbge: "5107958", ufSigla: "MT" },
  orgaoEntidade: { razaoSocial: "Órgão fictício" },
  dataEncerramentoProposta: "2026-11-01T10:00:00",
  dataPublicacaoPncp: "2026-10-20T12:00:00",
  situacaoCompraId: 1,
  valorTotalEstimado: 100000,
  modalidadeNome: "Concorrência",
};
it("Censo exige os oito códigos, referência e valores válidos, sem estimar ausências", () => {
  expect(lerPopulacao(populacao)).toHaveLength(8);
  expect(() => lerPopulacao(populacao.slice(0, 4))).toThrow();
  expect(() => lerPopulacao([{}, ...populacao.slice(1).map((x) => ({ ...x, V: "-" }))])).toThrow();
});
it("PNCP filtra município, objeto, prazo e situação; remove campos não autorizados", () => {
  const r = lerPaginaPncp(
    {
      data: [
        edital,
        { ...edital, objetoCompra: "Compra de café" },
        { ...edital, dataEncerramentoProposta: "2026-02-30T10:00:00" },
        { ...edital, situacaoCompraId: 2 },
        { ...edital, unidadeOrgao: { codigoIbge: "9999999", ufSigla: "MT" } },
      ],
      totalPaginas: 1,
      numeroPagina: 1,
    },
    "5107958",
    agora(),
  );
  expect(r.itens).toHaveLength(1);
  expect(r.itens[0]?.url).toBe("https://pncp.gov.br/app/editais/00000000000000/2026/1");
  expect(r.itens[0]).not.toHaveProperty("orgaoEntidade");
  expect(() => lerPaginaPncp({}, "5107958", agora())).toThrow();
});
it("preserva último sucesso após falha e separa empresas e tenants, sem rede na leitura", async () => {
  const baixar = vi.fn(async (url: string): Promise<unknown> => {
    if (url.includes("4714")) return populacao;
    throw Error("detalhe interno");
  });
  const repo = new RegistrosMemoria();
  const s = new SinaisConstrutora(repo, baixar, agora);
  await s.atualizar(tenant, "empresa-a", "ibge");
  baixar.mockRejectedValue(Error("segredo interno"));
  await s.atualizar(tenant, "empresa-a", "ibge");
  const salvo = await new SinaisConstrutora(repo, baixar, agora).consultar(tenant, "empresa-a");
  expect(salvo?.fontes.ibge.dados).toHaveLength(8);
  expect(salvo?.fontes.ibge.estado).toBe("falha");
  expect(salvo?.fontes.ibge.historico).toHaveLength(2);
  expect(JSON.stringify(salvo)).not.toContain("interno");
  expect(await s.consultar(tenant, "empresa-b")).toBeNull();
  expect(await s.consultar("00000000-0000-4000-8000-000000000002", "empresa-a")).toBeNull();
  expect(baixar).toHaveBeenCalledTimes(2);
});
it("paginação PNCP é limitada e duplicatas não ampliam oportunidades", async () => {
  const baixar = vi.fn(async (url: string) => {
    const u = new URL(url);
    const codigo = u.searchParams.get("codigoMunicipioIbge");
    return {
      data: codigo === "5107958" ? [edital, edital] : [],
      totalPaginas: 10,
      numeroPagina: Number(u.searchParams.get("pagina")),
    };
  });
  const s = new SinaisConstrutora(new RegistrosMemoria(), baixar, agora);
  const r = await s.atualizar(tenant, "empresa", "pncp");
  expect(r.fontes.pncp.dados).toHaveLength(1);
  expect(r.fontes.pncp.parcial).toBe(true);
  expect(baixar).toHaveBeenCalledTimes(24);
});
it("fontes novas preservam snapshots anteriores e não alteram o Censo", async () => {
  const repo = new RegistrosMemoria();
  const baixar = vi.fn(
    async (url: string): Promise<unknown> =>
      url.includes("4714") ? populacao : { data: [], total_pages: 1, page_number: 1 },
  );
  const s = new SinaisConstrutora(repo, baixar, agora);
  await s.atualizar(tenant, "empresa", "ibge");
  const r = await s.atualizar(tenant, "empresa", "transferegov");
  expect(r.fontes.transferegov?.estado).toBe("sucesso");
  expect(r.fontes.transferegov?.dados).toEqual([]);
  baixar.mockRejectedValue(Error("falha"));
  const falha = await s.atualizar(tenant, "empresa", "transferegov");
  expect(falha.fontes.transferegov?.estado).toBe("falha");
  expect(falha.fontes.transferegov?.coletadoEm).toBe(agora().toISOString());
  expect(falha.fontes.ibge.dados).toHaveLength(8);
  expect(await s.consultar(tenant, "outra")).toBeNull();
});
it("persistência retoma PCA e preserva o progresso em falha sem consultar outras empresas", async () => {
  const baixar = vi.fn(
    async (url: string): Promise<unknown> => ({
      data: [],
      numeroPagina: Number(new URL(url).searchParams.get("pagina")),
      totalPaginas: 4,
    }),
  );
  const s = new SinaisConstrutora(new RegistrosMemoria(), baixar, agora);
  const primeira = await s.atualizar(tenant, "empresa", "pca");
  expect(primeira.fontes.pca?.progresso?.pendentes).toBe(8);
  baixar.mockRejectedValueOnce(Error("falha interna"));
  const falha = await s.atualizar(tenant, "empresa", "pca", true);
  expect(falha.fontes.pca?.progresso).toEqual(primeira.fontes.pca?.progresso);
  expect(falha.fontes.pca?.estado).toBe("falha");
  const final = await s.atualizar(tenant, "empresa", "pca", true);
  expect(final.fontes.pca?.progresso?.pendentes).toBe(0);
  expect(final.fontes.pca?.parcial).toBe(false);
  await expect(s.atualizar(tenant, "outra", "pca", true)).rejects.toThrow();
});
it("continuação lenta não apaga novo ciclo mesmo com relógio igual", async () => {
  const repo = new RegistrosMemoria();
  let soltar!: () => void;
  let iniciou!: () => void;
  const bloqueio = new Promise<void>((r) => {
    soltar = r;
  });
  const sinal = new Promise<void>((r) => {
    iniciou = r;
  });
  const baixarInicial = async (url: string): Promise<unknown> => ({
    data: [],
    numeroPagina: Number(new URL(url).searchParams.get("pagina")),
    totalPaginas: 4,
  });
  await new SinaisConstrutora(repo, baixarInicial, agora).atualizar(tenant, "empresa", "pca");
  const lento = new SinaisConstrutora(
    repo,
    async (url) => {
      iniciou();
      await bloqueio;
      return baixarInicial(url);
    },
    agora,
  );
  const retomada = lento.atualizar(tenant, "empresa", "pca", true);
  await sinal;
  const recente = await new SinaisConstrutora(
    repo,
    async (url) => ({ data: [], numeroPagina: Number(new URL(url).searchParams.get("pagina")), totalPaginas: 1 }),
    agora,
  ).atualizar(tenant, "empresa", "pca");
  soltar();
  expect((await retomada).fontes.pca).toEqual(recente.fontes.pca);
  expect((await lento.consultar(tenant, "empresa"))?.fontes.pca?.progresso?.concluidos).toBe(8);
});
