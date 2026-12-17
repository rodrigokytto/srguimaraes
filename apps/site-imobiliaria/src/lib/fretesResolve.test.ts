import { describe, expect, it, vi } from "vitest";
import { cotarFreteResolve, type FretePublicoResolve, selecionarFreteResolve } from "./fretesResolve";

const frete: FretePublicoResolve = {
  id: "frete-ficticio",
  versao: 1,
  nome: "Centro",
  bairros: ["Centro"],
  localidades: [],
  faixasCep: [],
  modalidade: "ambos",
  prioridade: 0,
};
describe("fretes comerciais da loja", () => {
  it("seleciona cobertura exata normalizada sem achar por substring ou CEP genérico", () => {
    expect(selecionarFreteResolve([frete], " centro ", "")).toBe(frete);
    expect(selecionarFreteResolve([frete], "Centro ampliado", "78300000")).toBeNull();
    expect(selecionarFreteResolve([{ ...frete, bairros: ["Jardim Goiás"] }], "Jardim Goias", "")).toBeTruthy();
  });
  it("não escolhe arbitrariamente duas faixas de mesma prioridade", () => {
    expect(selecionarFreteResolve([frete, { ...frete, id: "segunda" }], "Centro", "")).toBeNull();
    expect(selecionarFreteResolve([frete, { ...frete, id: "prioritaria", prioridade: 1 }], "Centro", "")?.id).toBe(
      "prioritaria",
    );
  });
  it("não considera entrega de material elegível para deslocamento técnico", () => {
    expect(selecionarFreteResolve([{ ...frete, modalidade: "entrega_material" }], "Centro", "")).toBeNull();
  });
  it("sem faixa não assume frete gratuito nem busca geolocalização fictícia", async () => {
    const fetcher = vi.fn<typeof fetch>().mockResolvedValue(new Response(JSON.stringify({ fretes: [] })));
    await expect(cotarFreteResolve("guimaraes", "Centro", "", 10000, undefined, fetcher)).resolves.toMatchObject({
      disponivel: false,
      valorFreteCentavos: null,
      simulacao: true,
    });
    expect(fetcher).toHaveBeenCalledTimes(1);
  });
  it("consulta a simulação por id sem fabricar distância e aceita zero aprovado", async () => {
    const fetcher = vi
      .fn<typeof fetch>()
      .mockResolvedValueOnce(new Response(JSON.stringify({ fretes: [frete] })))
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({ disponivel: true, valorFreteCentavos: 0, simulacao: true, freteId: frete.id, versao: 1 }),
        ),
      );
    await expect(cotarFreteResolve("guimaraes", "Centro", "", 10000, undefined, fetcher)).resolves.toMatchObject({
      valorFreteCentavos: 0,
    });
    expect(JSON.parse(String(fetcher.mock.calls[1]![1]?.body))).toEqual({
      freteId: frete.id,
      bairro: "Centro",
      modalidade: "deslocamento_tecnico",
      valorPedidoCentavos: 10000,
    });
  });
  it("envia CEP com oito dígitos e aceita bairro ou faixa de CEP como alternativas", async () => {
    const faixa = { ...frete, faixasCep: [{ inicio: "78300000", fim: "78300999" }] };
    expect(selecionarFreteResolve([faixa], "Centro", "")).toBe(faixa);
    expect(selecionarFreteResolve([faixa], "Outro bairro", "78300-060")).toBe(faixa);
    const fetcher = vi
      .fn<typeof fetch>()
      .mockResolvedValueOnce(new Response(JSON.stringify({ fretes: [faixa] })))
      .mockResolvedValueOnce(
        new Response(JSON.stringify({ disponivel: true, valorFreteCentavos: 1200, simulacao: true })),
      );
    await cotarFreteResolve("guimaraes", "Outro bairro", "78300-060", 10000, undefined, fetcher);
    expect(JSON.parse(String(fetcher.mock.calls[1]![1]?.body)).cep).toBe("78300060");
  });
});
