import { readFileSync } from "node:fs";
import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, describe, expect, it, vi } from "vitest";
import { dispararEventoInternoUltra } from "./PainelBarramentoEventosUltra";
import PainelComprasEstoqueErpKytto from "./PainelComprasEstoqueErpKytto";
import PainelConferencia3WaySupplyChain from "./PainelConferencia3WaySupplyChain";
import PainelFechamentoDiarioErpKytto, { type CaixaPdv, totaisCaixas } from "./PainelFechamentoDiarioErpKytto";

const fonte = (arquivo: string) => readFileSync(new URL(arquivo, import.meta.url), "utf8");

const caixa = (extra: Partial<CaixaPdv>): CaixaPdv => ({
  id: "cx-a",
  lojaId: "loja-a",
  terminal: "t1",
  status: "fechado",
  operador: "u1",
  abertoEm: "2026-11-10T08:00:00.000Z",
  fundoCentavos: 10_000,
  vendasPorMeio: { dinheiro: 5_000, pix: 7_000, debito: 0, credito: 1_000, outro: 0 },
  quantidadeVendas: 3,
  sangriasCentavos: 2_000,
  suprimentosCentavos: 0,
  fechadoEm: "2026-11-10T18:00:00.000Z",
  contadoCentavos: 12_900,
  diferencaCentavos: -100,
  justificativa: "troco",
  ...extra,
});

describe("telas do ERP sobre a operação gravada no servidor", () => {
  it("consomem as rotas novas e não chamam as rotas desativadas (410)", () => {
    const fechamento = fonte("./PainelFechamentoDiarioErpKytto.tsx");
    expect(fechamento).toContain("/api/admin/erp/pdv/caixas");
    expect(fechamento).not.toContain("/api/admin/fechamento-diario");
    const barramento = fonte("./PainelBarramentoEventosUltra.tsx");
    expect(barramento).toContain("/api/admin/erp/eventos");
    expect(barramento).not.toContain("sincronizacao-eventos");
    expect(barramento).not.toContain("Math.random");
    const compras = fonte("./PainelComprasEstoqueErpKytto.tsx");
    expect(compras).toContain("/api/admin/erp/estoque");
    expect(fonte("./PainelConferencia3WaySupplyChain.tsx")).toContain("/api/admin/erp/compras/pedidos");
    for (const f of [fechamento, compras, fonte("./PainelConferencia3WaySupplyChain.tsx")]) {
      expect(f).not.toMatch(/Math\.random|_PADRAO\b|\/api\/erp\/compras\/(itens|estoque|ordens)|3way-conferencia/);
    }
  });

  it("sem dado do servidor, nenhuma tela mostra caixa, item ou pedido fixo", () => {
    const html = [
      renderToStaticMarkup(<PainelFechamentoDiarioErpKytto />),
      renderToStaticMarkup(<PainelComprasEstoqueErpKytto subAbaAtiva="almoxarifado" />),
      renderToStaticMarkup(<PainelComprasEstoqueErpKytto subAbaAtiva="compras_fornecedores" />),
      renderToStaticMarkup(<PainelComprasEstoqueErpKytto subAbaAtiva="fichas_tecnicas" />),
      renderToStaticMarkup(<PainelConferencia3WaySupplyChain />),
    ].join("\n");
    expect(html).toContain("Abrir caixa");
    expect(html).toContain("Nenhuma ficha técnica gravada no servidor");
    expect(html).not.toMatch(/Lucas Silveira|Votorantim|oc-2026|est-0\d|kit-0\d|R\$\s?5\.090/);
  });

  it("totais do fechamento vêm só dos caixas gravados", () => {
    const t = totaisCaixas([caixa({}), caixa({ id: "cx-b", status: "aberto", diferencaCentavos: undefined })]);
    expect(t.vendas).toBe(26_000);
    expect(t.porMeio.pix).toBe(14_000);
    expect(t.fechados).toBe(1);
    expect(t.abertos).toBe(1);
    expect(t.diferencas).toBe(-100);
    expect(totaisCaixas([]).vendas).toBe(0);
  });

  describe("despacho de evento interno", () => {
    afterEach(() => vi.unstubAllGlobals());
    it("leva só os campos permitidos (allowlist): dado pessoal novo não vaza por esquecimento", async () => {
      const corpos: Array<{ payload: Record<string, unknown> }> = [];
      vi.stubGlobal("fetch", async (_url: string, init: RequestInit) => {
        corpos.push(JSON.parse(String(init.body)));
        return new Response(JSON.stringify({ evento: { trackingId: "t-1", estado: "pendente" } }), {
          headers: { "content-type": "application/json" },
        });
      });
      await dispararEventoInternoUltra({
        topico: "EVIDENCIAS_SOCIAIS_IMPRENSA_CONSOLIDADAS",
        cpf: "000.000.001-91",
        nomeTitular: "PESSOA FICTÍCIA DE TESTE",
        email: "pessoa@exemplo.invalid",
        telefone: "65900000000",
        fonteId: "PainelTeste",
        totalPerfisSociais: 2,
        totalNoticiasImprensa: 1,
      });
      expect(corpos[0]?.payload).toEqual({ totalPerfisSociais: 2, totalNoticiasImprensa: 1 });
    });
  });
});
