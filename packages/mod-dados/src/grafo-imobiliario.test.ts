import { expect, it } from "vitest";
import { montarGrafoImobiliario } from "./grafo-imobiliario.ts";

const imovel = {
  id: "imovel-ficticio",
  titulo: "Imóvel fictício",
  codigo: "FIC-01",
  cidade: "Tangará da Serra",
  uf: "MT",
  bairro: "Bairro fictício",
  tipo: "casa",
  status: "vendido",
  atualizadoEm: new Date("2026-10-01T12:00:00Z"),
  precoVenda: 300000,
  areaConstruida: 100,
};
const negocio = {
  contratoId: "contrato-ficticio",
  imovelId: imovel.id,
  confirmadoEm: "2026-10-02",
  valorNegocioCentavos: 28000000,
};

it("grafo separa anúncio de contrato confirmado, não infere comprador de status vendido e não expõe nomes", () => {
  const vazio = montarGrafoImobiliario("tenant", "empresa", [imovel], { itens: [], semVinculo: 1 }, false);
  expect(vazio.imoveis[0]?.contratos).toEqual([]);
  expect(vazio.imoveis[0]?.precoAnunciadoCentavos).toBe(30000000);
  expect(vazio.imoveis[0]?.precoAnunciadoM2).toBe(3000);
  const comDadosExtras = { ...negocio, nome: "DADO QUE NÃO DEVE SAIR", pessoaId: "pessoa-privada" };
  const p = montarGrafoImobiliario("tenant", "empresa", [imovel], { itens: [comDadosExtras], semVinculo: 1 }, false);
  expect(p.nos.map((n) => n.tipo)).toEqual(expect.arrayContaining(["municipio", "bairro", "imovel", "contrato"]));
  expect(JSON.stringify(p)).not.toContain("DADO QUE NÃO DEVE SAIR");
  expect(JSON.stringify(p)).not.toContain("pessoa-privada");
  expect(p.imoveis[0]?.contratos[0]?.valorNegocioCentavos).toBeNull();
  expect(
    montarGrafoImobiliario("tenant", "empresa", [imovel], { itens: [negocio], semVinculo: 0 }, true).imoveis[0]
      ?.contratos[0]?.valorNegocioCentavos,
  ).toBe(28000000);
});

it("mantém escopo TGA e distingue fonte pendente de zero contratos confirmados", () => {
  expect(
    montarGrafoImobiliario("tenant", "empresa", [{ ...imovel, precoVenda: 0 }], null, false).imoveis[0]
      ?.precoAnunciadoCentavos,
  ).toBeNull();
  expect(
    montarGrafoImobiliario("tenant", "empresa", [{ ...imovel, cidade: "Outra cidade" }], null, false).imoveis,
  ).toEqual([]);
  expect(montarGrafoImobiliario("tenant", "empresa", [imovel], null, false).fonteContratos).toBe("pendente");
  const r = montarGrafoImobiliario(
    "tenant",
    "empresa",
    [imovel],
    { itens: [{ ...negocio, imovelId: "sem-imovel" }], semVinculo: 2 },
    false,
  );
  expect(r.fonteContratos).toBe("configurada");
  expect(r.contratosSemImovelNoRecorte).toBe(1);
  expect(r.imoveis[0]?.contratos).toEqual([]);
  expect(r.contratosSemVinculo).toBe(2);
});
