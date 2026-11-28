import { RegistrosMemoria } from "@plataforma/db";
import { BarramentoMemoria, type ContextoPlataforma, RegistroServicos } from "@plataforma/modulo-sdk";
import { describe, expect, it } from "vitest";
import { criarModuloConstrutora, SinapiMemoria } from "./index.ts";

describe("Novas Rotas Competitivas da Construtora Casa Nova", () => {
  const eventos = new BarramentoMemoria();
  const servicos = new RegistroServicos();
  const repositorio = new RegistrosMemoria();

  const mod = criarModuloConstrutora({
    repositorio,
    sinapi: new SinapiMemoria(),
    resolverEmpresa: async () => ({ id: "00000000-0000-4000-8000-0000000000e1", nome: "Construtora Casa Nova" }),
    exemplo: true,
  });

  const ctx: ContextoPlataforma = {
    tenantId: "00000000-0000-4000-8000-000000000001",
    usuarioId: "USR-ENG-01",
    permissoes: new Set(["construtora.ler", "construtora.orcar", "construtora.vender"]),
    db: null,
    eventos,
    servicos,
  };

  const caller = mod.router.createCaller(ctx);

  it("deve calcular a Linha de Balanço para obras repetitivas MCMV em Tangará da Serra MT", async () => {
    const res = await caller.linhaBalanco.obterExemploMcmv();
    expect(res).toBeDefined();
    expect(res.totalUnidades).toBe(30);
    expect(res.atividades.length).toBe(5);
    expect(res.dataFimObraPrevista).toBeDefined();
  });

  it("deve consultar o Kardex e calcular saldo e alertas de ressuprimento no almoxarifado de obra", async () => {
    const res = await caller.estoqueObra.obterExemploKardex();
    expect(res).toBeDefined();
    expect(res.itens.length).toBeGreaterThanOrEqual(2);
    expect(res.itens[0].descricao).toContain("Cimento Portland");
    expect(res.itens[0].custoMedioCentavos).toBe(3890);
    expect(res.itens[0].kardex.length).toBe(2);
  });

  it("deve carregar tabela De-Para BIM/IFC para SINAPI-MT", async () => {
    const depara = await caller.bimIfc.obterTabelaDepara();
    expect(depara).toBeDefined();
    expect(depara.IfcWall).toBeDefined();
    expect(depara.IfcSlab).toBeDefined();
  });

  it("DIFAL só com a alíquota interna gravada; CND só com certidão enviada", async () => {
    const semAliquota = await caller.tributarioMt.calcularDifalAjustado({
      ufOrigem: "SP",
      valorOperacaoCentavos: 1000000,
    });
    expect(semAliquota.disponivel).toBe(false);

    await mod.fiscalMt.registrarAliquota(ctx.tenantId as string, "00000000-0000-4000-8000-0000000000e1", {
      uf: "MT",
      aliquotaPct: 17,
      vigenteDesde: "2020-01-01",
      norma: "Norma informada pela equipe (teste)",
      registradoPor: "USR-ENG-01",
    });
    const difalSp = await caller.tributarioMt.calcularDifalAjustado({ ufOrigem: "SP", valorOperacaoCentavos: 1000000 });
    expect(difalSp).toMatchObject({ disponivel: true, aliquotaInterestadualPct: 7, difalPct: 10 });
    const difalGo = await caller.tributarioMt.calcularDifalAjustado({ ufOrigem: "GO", valorOperacaoCentavos: 1000000 });
    expect(difalGo).toMatchObject({ disponivel: true, aliquotaInterestadualPct: 12, valorDifalCentavos: 50000 });

    const cnd = await caller.tributarioMt.consultarCndEstadualMt({ cnpj: "11.222.333/0001-81" });
    expect(cnd.situacao).toBe("nao_registrada");
  });

  it("índices vêm só do que foi gravado: sem carga, nenhum valor; reajuste sem leitura não calcula", async () => {
    const indices = await caller.indicesMercado.obterIndicesOficiais();
    expect(indices.indices.every((i) => i.situacao === "sem_carga" && i.ultima === null)).toBe(true);
    const reajuste = await caller.indicesMercado.calcularReajusteParcela({
      valorParcelaOriginalCentavos: 100_000,
      mesBase: "2026-01",
      mesReajuste: "2026-03",
      indice: "INCC",
    });
    expect(reajuste).toMatchObject({ calculado: false, mesesFaltando: ["2026-02", "2026-03"] });

    await mod.indices.registrarCarga(ctx.tenantId as string, "00000000-0000-4000-8000-0000000000e1", {
      indice: "CUB-MT",
      referencia: "2026-10",
      valor: 2000,
      fonte: "Sinduscon-MT",
      fonteUrl: "https://www.sinduscon-mt.com.br/cub",
      registradoPor: "USR-ENG-01",
    });
    const depois = await caller.indicesMercado.obterIndicesOficiais();
    expect(depois.indices.find((i) => i.indice === "CUB-MT")?.ultima?.valor).toBe(2000);
  });
});
