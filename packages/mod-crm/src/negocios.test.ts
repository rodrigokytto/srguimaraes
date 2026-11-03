import { randomUUID } from "node:crypto";
import { RegistrosMemoria } from "@plataforma/db";
import { describe, expect, it } from "vitest";
import { CentralNegocios, CRITERIOS_FRENTE } from "./negocios.ts";

const T = "00000000-0000-4000-8000-000000000001",
  E = "00000000-0000-4000-8000-000000000011",
  U = "00000000-0000-4000-8000-000000000021";
const escopo = { tenantId: T, empresaId: E };
const sinal = (chave = "pedido-1") => ({
  chave,
  frente: "recuperar_carteira" as const,
  titulo: "Revisar procura fictícia",
  descricao: "Pedido compatível com oferta disponível",
  cidade: "Tangará da Serra",
  referencia: "Pedido fictício",
  url: "/plataforma/pedidos",
  observadoEm: "2026-10-26T12:00:00Z",
  versao: "v1",
  natureza: "demanda_propria" as const,
  pendencias: [],
  valorReferenciaCentavos: 50_000_000,
});
function montar() {
  return new CentralNegocios(new RegistrosMemoria(), () => new Date("2026-10-26T15:00:00Z"));
}
async function qualificado(c: CentralNegocios) {
  await c.sincronizar(escopo, "carteira", [sinal()]);
  const n = (await c.listar(escopo))[0]!;
  return c.qualificar(escopo, n.id, U, {
    versao: n.versao,
    responsavelId: U,
    prazo: "2026-11-01",
    criterios: CRITERIOS_FRENTE[n.frente].map((chave) => ({ chave, evidencia: "Conferência fictícia documentada" })),
  });
}
async function contratado(c: CentralNegocios) {
  const q = await qualificado(c);
  const p = await c.propor(escopo, q.id, U, {
    versao: q.versao,
    referencia: "Proposta fictícia 001",
    evidencia: "Documento fictício conferido",
    receitaEstimadaCentavos: 100_000,
    custoEstimadoCentavos: 20_000,
    validade: "2026-11-10",
  });
  return c.contratar(escopo, p.id, U, {
    versao: p.versao,
    referencia: "Contrato fictício 001",
    evidencia: "Assinatura fictícia conferida",
    data: "2026-10-26",
    receitaCentavos: 100_000,
    naturezaReceita: "comissao",
    modo: "manual",
  });
}
describe("Central de oportunidades de negócios", () => {
  it("sincroniza sem duplicar, preserva decisão humana e não soma preço de imóvel como receita", async () => {
    const c = montar();
    await Promise.all([c.sincronizar(escopo, "carteira", [sinal()]), c.sincronizar(escopo, "carteira", [sinal()])]);
    expect(await c.listar(escopo)).toHaveLength(1);
    const q = await qualificado(c);
    await c.sincronizar(escopo, "carteira", [sinal()]);
    const n = (await c.listar(escopo))[0]!;
    expect(n.versao).toBe(q.versao);
    expect(n.etapa).toBe("qualificada");
    expect(c.indicadores([n]).receitaRecebidaCentavos).toBe(0);
  });
  it("isola empresa e tenant, rejeita duplicação contraditória e transição sem qualificação", async () => {
    const c = montar();
    await c.sincronizar(escopo, "carteira", [sinal()]);
    const n = (await c.listar(escopo))[0]!;
    expect(await c.listar({ ...escopo, empresaId: U })).toEqual([]);
    expect(await c.listar({ ...escopo, tenantId: E })).toEqual([]);
    await expect(
      c.qualificar({ ...escopo, empresaId: U }, n.id, U, {
        versao: n.versao,
        responsavelId: U,
        prazo: "2026-11-01",
        criterios: [],
      }),
    ).rejects.toThrow();
    await expect(
      c.sincronizar(escopo, "carteira", [sinal(), { ...sinal(), titulo: "Outro sinal conflitante" }]),
    ).rejects.toThrow();
    await expect(
      c.propor(escopo, n.id, U, {
        versao: 1,
        referencia: "Proposta",
        evidencia: "Conferência fictícia",
        receitaEstimadaCentavos: 100,
        custoEstimadoCentavos: 0,
        validade: "2026-11-01",
      }),
    ).rejects.toThrow();
  });
  it("exige critérios, prazo válido, evidência atual e revisão depois de mudança de fonte", async () => {
    const c = montar();
    const q = await qualificado(c);
    await c.sincronizar(escopo, "carteira", [{ ...sinal(), versao: "v2", descricao: "Condição comercial alterada" }]);
    const n = (await c.listar(escopo))[0]!;
    expect(n.revisaoPendente).toBe(true);
    await expect(
      c.propor(escopo, n.id, U, {
        versao: n.versao,
        referencia: "Proposta",
        evidencia: "Conferência fictícia",
        receitaEstimadaCentavos: 100,
        custoEstimadoCentavos: 0,
        validade: "2026-11-01",
      }),
    ).rejects.toThrow();
    expect(q.id).toBe(n.id);
    await c.sincronizar(escopo, "carteira", []);
    expect((await c.listar(escopo))[0]!.ativa).toBe(false);
    await expect(
      c.qualificar(escopo, n.id, U, { versao: n.versao, responsavelId: U, prazo: "2026-11-01", criterios: [] }),
    ).rejects.toThrow();
  });
  it("mantém livro financeiro idempotente, parcial e estornável sem apagar histórico", async () => {
    const c = montar();
    let n = await contratado(c);
    const chave = randomUUID();
    const entrada = {
      versao: n.versao,
      chave,
      tipo: "recebimento" as const,
      valorCentavos: 60_000,
      data: "2026-10-26",
      evidencia: "Comprovante fictício 001",
    };
    n = await c.movimentar(escopo, n.id, U, entrada);
    const repetido = await c.movimentar(escopo, n.id, U, entrada);
    expect(repetido.versao).toBe(n.versao);
    expect(n.etapa).toBe("contratada");
    n = await c.movimentar(escopo, n.id, U, {
      ...entrada,
      versao: n.versao,
      chave: randomUUID(),
      valorCentavos: 40_000,
    });
    expect(n.etapa).toBe("recebida");
    const original = n.movimentos[0]!;
    n = await c.movimentar(escopo, n.id, U, {
      ...entrada,
      versao: n.versao,
      chave: randomUUID(),
      tipo: "estorno",
      movimentoId: original.id,
      valorCentavos: 10_000,
    });
    expect(n.etapa).toBe("contratada");
    expect(c.indicadores([n]).receitaRecebidaCentavos).toBe(90_000);
    expect(n.movimentos).toHaveLength(3);
  });
  it("impede recebimento excedente, estorno indevido, conflito de versão e custo tratado como ganho", async () => {
    const c = montar();
    let n = await contratado(c);
    const entrada = {
      versao: n.versao,
      chave: randomUUID(),
      tipo: "recebimento" as const,
      valorCentavos: 100_001,
      data: "2026-10-26",
      evidencia: "Comprovante fictício 001",
    };
    await expect(c.movimentar(escopo, n.id, U, entrada)).rejects.toThrow();
    n = await c.movimentar(escopo, n.id, U, { ...entrada, tipo: "custo", valorCentavos: 20000 });
    expect(c.indicadores([n]).resultadoDeclaradoCentavos).toBe(-20000);
    await expect(c.movimentar(escopo, n.id, U, { ...entrada, chave: randomUUID(), versao: 1 })).rejects.toThrow();
    await expect(
      c.movimentar(escopo, n.id, U, {
        ...entrada,
        versao: n.versao,
        chave: randomUUID(),
        tipo: "estorno",
        movimentoId: randomUUID(),
        valorCentavos: 10,
      }),
    ).rejects.toThrow();
  });
  it("não qualifica referência vencida e exige diligências próprias para terreno", async () => {
    const c = montar();
    await c.sincronizar(escopo, "carteira", [{ ...sinal(), observadoEm: "2026-01-01T00:00:00Z" }]);
    const n = (await c.listar(escopo))[0]!;
    await expect(
      c.qualificar(escopo, n.id, U, {
        versao: n.versao,
        responsavelId: U,
        prazo: "2026-11-01",
        criterios: CRITERIOS_FRENTE[n.frente].map((chave) => ({
          chave,
          evidencia: "Conferência fictícia documentada",
        })),
      }),
    ).rejects.toThrow();
    expect(CRITERIOS_FRENTE.terreno_permuta).toEqual(
      expect.arrayContaining(["titularidade", "urbanismo", "ambiente", "orcamento", "demanda"]),
    );
  });
});
describe("Estudos e economia sem receita fictícia", () => {
  it("calcula viabilidade declarada e cenários sem transformar VGV em receita", async () => {
    const c = montar();
    const n = await c.criar(escopo, U, { ...sinal(randomUUID()), frente: "terreno_permuta", natureza: "manual" });
    const estudo = await c.estudar(escopo, n.id, U, {
      versao: n.versao,
      areaConstruivelM2: 100,
      custoM2Centavos: 100000,
      terrenoCentavos: 2000000,
      projetosCentavos: 100000,
      licencasCentavos: 100000,
      infraCentavos: 100000,
      tributosComercializacaoCentavos: 100000,
      reservaCentavos: 500000,
      receitaBrutaEstimadaCentavos: 15000000,
      evidencia: "Premissas fictícias documentadas",
    });
    expect(estudo.estudo?.custoTotalCentavos).toBe(12900000);
    expect(estudo.estudo?.resultadoEstimadoCentavos).toBe(2100000);
    expect(c.indicadores([estudo]).receitaRecebidaCentavos).toBe(0);
  });
  it("registra comparação de custo em campo próprio sem criar contrato ou faturamento", async () => {
    const c = montar();
    const n = await c.criar(escopo, U, { ...sinal(randomUUID()), frente: "margem_obra", natureza: "manual" });
    const q = await c.qualificar(escopo, n.id, U, {
      versao: n.versao,
      responsavelId: U,
      prazo: "2026-11-01",
      criterios: CRITERIOS_FRENTE.margem_obra.map((chave) => ({
        chave,
        evidencia: "Conferência fictícia documentada",
      })),
    });
    const m = await c.concluirMelhoria(escopo, q.id, U, {
      versao: q.versao,
      custoAnteriorCentavos: 100000,
      custoNovoCentavos: 90000,
      evidencia: "Mesma quantidade, escopo, prazo, frete e documentação conferidos",
      mesmoEscopo: true,
    });
    expect(m.etapa).toBe("melhoria_concluida");
    expect(c.indicadores([m]).economiaDeclaradaCentavos).toBe(10000);
    expect(c.indicadores([m]).receitaRecebidaCentavos).toBe(0);
  });
});
describe("Repetição de comandos e fontes parciais", () => {
  it("devolve o mesmo cadastro manual em duas requisições concorrentes", async () => {
    const c = montar();
    const s = { ...sinal(randomUUID()), natureza: "manual" as const };
    const r = await Promise.all([c.criar(escopo, U, s), c.criar(escopo, U, s)]);
    expect(r[0]!.id).toBe(r[1]!.id);
    expect(await c.listar(escopo)).toHaveLength(1);
  });
  it("preserva candidatos ausentes em página parcial e bloqueia avanço quando a fonte falha", async () => {
    const c = montar();
    await c.sincronizar(escopo, "carteira", [sinal("a"), sinal("b")]);
    await c.sincronizar(escopo, "carteira", [sinal("a")], true);
    expect((await c.listar(escopo)).filter((n) => n.ativa)).toHaveLength(2);
    await c.indisponivel(escopo, "carteira");
    const n = (await c.listar(escopo))[0]!;
    await expect(
      c.qualificar(escopo, n.id, U, {
        versao: n.versao,
        responsavelId: U,
        prazo: "2026-11-01",
        criterios: CRITERIOS_FRENTE[n.frente].map((chave) => ({
          chave,
          evidencia: "Conferência fictícia documentada",
        })),
      }),
    ).rejects.toThrow();
  });
});

it("mede coorte comercial pelo histórico, sem somar preço do imóvel como comissão e sem misturar empresas", async () => {
  const c = montar();
  const n = await contratado(c);
  const d = c.funil([n, { ...n, id: "outra", empresaId: U }], escopo, 30);
  expect(d.total).toBe(1);
  expect(d.qualificadas).toBe(1);
  expect(d.propostas).toBe(1);
  expect(d.contratos).toBe(1);
  expect(d.conversaoContratoPct).toBe(100);
  expect(d.medianaDiasAteContrato).toBe(0);
  const antigo = { ...n, id: "antigo", criadaEm: "2025-01-01T00:00:00Z" };
  expect(c.funil([antigo], escopo, 30).total).toBe(0);
  expect(c.funil([], escopo, 30).conversaoContratoPct).toBeNull();
});
