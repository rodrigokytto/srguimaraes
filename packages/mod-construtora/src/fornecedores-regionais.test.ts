import { RegistrosMemoria } from "@plataforma/db";
import { expect, it } from "vitest";
import { criarFornecedoresRegionais } from "./fornecedores-regionais.ts";

it("persiste cadastro sem homologação automática, isola empresas e impede duplicação", async () => {
  const repo = new RegistrosMemoria();
  const criar = () => criarFornecedoresRegionais(repo, async (t) => ({ id: t }));
  const entrada = {
    nome: "Fornecedor fictício",
    documento: "12345678000195",
    cidade: "Cidade de teste",
    uf: "MT",
    categorias: ["Materiais"],
    email: "fornecedor@example.test",
    telefone: "",
    versao: 0,
  };
  await expect(
    criar().salvar("00000000-0000-4000-8000-000000000001", { ...entrada, documento: "00000000000000" }, "operador"),
  ).rejects.toThrow("CNPJ válido");
  const registro = await criar().salvar("00000000-0000-4000-8000-000000000001", entrada, "operador");
  expect(registro.status).toBe("pendente_verificacao");
  expect(await criar().listar("00000000-0000-4000-8000-000000000001")).toHaveLength(1);
  expect(await criar().listar("00000000-0000-4000-8000-000000000002")).toEqual([]);
  await expect(criar().salvar("00000000-0000-4000-8000-000000000001", entrada, "operador")).rejects.toThrow(
    /cadastrado|versão/,
  );
});
