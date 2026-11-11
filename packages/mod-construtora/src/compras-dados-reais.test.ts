import { afterEach, expect, it, vi } from "vitest";
import { AgenteCompradorAutonomo } from "./agente-comprador-autonomo.ts";
import { AnalisadorPropostasIa } from "./analisador-propostas-ia.ts";
import { AvaliadorFornecedores } from "./avaliador-fornecedores.ts";
import { RepositorioCotacoesRfq } from "./integracao-marketplaces-regionais.ts";
import { RepositorioPedidosCompra } from "./pedidos-compra.ts";
import { RepositorioRequisicoesCompra } from "./requisicoes-compra.ts";

afterEach(() => vi.unstubAllEnvs());
it("produção não fabrica pedidos, requisições, fornecedores ou propostas ao consultar", async () => {
  vi.stubEnv("NODE_ENV", "production");
  const tenant = "auditoria-sem-dados";
  expect(await RepositorioPedidosCompra.listar(tenant)).toEqual([]);
  expect(await RepositorioRequisicoesCompra.listar(tenant)).toEqual([]);
  expect(AvaliadorFornecedores.listarFornecedoresHomologados(tenant)).toEqual([]);
  expect(await AvaliadorFornecedores.listarFornecedoresHomologadosAsync(tenant)).toEqual([]);
  expect(await RepositorioCotacoesRfq.listar(tenant)).toEqual([]);
  expect(await AnalisadorPropostasIa.listar(tenant)).toEqual([]);
});
it("produção recusa simulação antes de gerar pedido ou evento", async () => {
  vi.stubEnv("NODE_ENV", "production");
  const publicar = vi.fn();
  await expect(
    AgenteCompradorAutonomo.executarCotacao(
      "sem-simulacao",
      "empresa",
      {
        obraId: "obra",
        obraNome: "Obra de teste",
        cepDestino: "00000000",
        itens: [{ termo: "Material de teste", quantidade: 1, unidade: "un", categoria: "geral" }],
        limiteAlcadaAutoAprovacaoCentavos: 10000,
        priorizar: "tco",
      },
      publicar,
    ),
  ).rejects.toThrow(/simulad/i);
  expect(publicar).not.toHaveBeenCalled();
  expect(await RepositorioPedidosCompra.listar("sem-simulacao")).toEqual([]);
});
