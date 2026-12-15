import { RegistrosMemoria } from "@plataforma/db";
import { describe, expect, it } from "vitest";
import {
  ErroAutomacao,
  idDeterministico,
  MotorAutomacoesObra,
  type OpcoesMotorAutomacoes,
  ROTINAS,
} from "./automacoes-obra.ts";

const TENANT = "00000000-0000-4000-8000-0000000000a1";
const OUTRO = "00000000-0000-4000-8000-0000000000a2";
const EMPRESA = "00000000-0000-4000-8000-0000000000b1";
const OUTRA = "00000000-0000-4000-8000-0000000000b2";

function relogio(inicio = "2026-12-15T12:00:00Z") {
  let t = Date.parse(inicio);
  return {
    agora: () => new Date(t),
    avancar: (min: number) => {
      t += min * 60_000;
    },
    definir: (iso: string) => {
      t = Date.parse(iso);
    },
  };
}

async function montar(opcoes: OpcoesMotorAutomacoes = {}) {
  const repo = new RegistrosMemoria();
  const clock = relogio();
  const motor = new MotorAutomacoesObra(repo, { agora: clock.agora, ...opcoes });
  const salvar = (tipo: string, id: string, valor: unknown, empresa = EMPRESA, tenant = TENANT) =>
    repo.transacao(tenant, (tx) => tx.salvar(tipo, id, empresa, valor));
  const criarObra = async (id: string, extra: Record<string, unknown> = {}, empresa = EMPRESA, tenant = TENANT) => {
    await salvar(
      "obra",
      id,
      {
        id,
        empresaId: empresa,
        codigo: id,
        nome: `Obra ${id}`,
        tipo: "casa_venda",
        status: "em_andamento",
        inicioPrevisto: "2026-11-01",
        fimPrevisto: "2027-08-01",
        inicioReal: "2026-11-01",
        fimReal: null,
        responsavelTecnico: { nome: "Eng. Teste", registro: "CREA-MT 12345" },
        historicoStatus: [],
        atualizadaEm: "2026-11-01T12:00:00Z",
        ...extra,
      },
      empresa,
      tenant,
    );
  };
  const pendentes = (rotinaId: string) => motor.pendencias(TENANT, EMPRESA, { rotinaId });
  return { repo, clock, motor, salvar, criarObra, pendentes };
}

describe("catálogo de rotinas", () => {
  it("cobre os 19 cenários com ids, áreas, permissões e intervalos válidos", () => {
    expect(ROTINAS).toHaveLength(19);
    const ids = new Set(ROTINAS.map((r) => r.id));
    expect(ids.size).toBe(19);
    for (const r of ROTINAS) {
      expect(r.id).toMatch(/^[a-z_]{4,60}$/);
      expect(r.permissao).toMatch(/^construtora\.(ler|orcar|planejar|diario|medir|aprovar_medicao|vender)$/);
      expect(r.intervaloMin).toBeGreaterThanOrEqual(r.intervaloMinimoMin);
      expect(["leitura", "escrita"]).toContain(r.risco);
    }
    expect([...ids]).toEqual(
      expect.arrayContaining([
        "diario_obra_pendente",
        "medicao_aguardando_aprovacao",
        "obra_prazo_vencido",
        "estoque_minimo_abaixo",
        "recebimento_sem_conferencia",
        "sincronizacao_canteiro_erro",
        "art_cno_em_dia",
        "indices_mensais_construcao",
        "boletim_executivo_semanal",
      ]),
    );
  });

  it("id determinístico não duplica e muda com a chave", () => {
    expect(idDeterministico("a", "b")).toBe(idDeterministico("a", "b"));
    expect(idDeterministico("a", "b")).not.toBe(idDeterministico("a", "c"));
    expect(idDeterministico("a", "b")).toMatch(/^[0-9a-f]{8}-[0-9a-f]{4}-5[0-9a-f]{3}-a[0-9a-f]{3}-[0-9a-f]{12}$/);
  });
});

describe("status e saúde", () => {
  it("status inicial: todas habilitadas, nunca executadas, sem pendências", async () => {
    const { motor } = await montar();
    const s = await motor.status(TENANT, EMPRESA);
    expect(s.resumo).toMatchObject({ total: 19, habilitadas: 19, simuladas: 0, execucoes24h: 0, erros24h: 0 });
    expect(s.resumo.taxaSucesso24h).toBeNull();
    expect(s.rotinas.every((r) => r.saude === "nunca_executada")).toBe(true);
    expect(s.resumo.pendencias.total).toBe(0);
  });

  it("isolamento entre empresas e tenants", async () => {
    const { motor, criarObra, pendentes } = await montar();
    await criarObra("OB-A", { fimPrevisto: "2026-12-01" });
    await motor.executar(TENANT, EMPRESA, "obra_prazo_vencido");
    expect(await pendentes("obra_prazo_vencido")).toHaveLength(1);
    expect(await motor.pendencias(TENANT, OUTRA)).toHaveLength(0);
    expect(await motor.pendencias(OUTRO, EMPRESA)).toHaveLength(0);
  });
});

describe("rotinas reais", () => {
  it("obra com prazo vencido vira pendência crítica", async () => {
    const { motor, criarObra, pendentes } = await montar();
    await criarObra("OB-1", { fimPrevisto: "2026-12-01" });
    await criarObra("OB-2", { fimPrevisto: "2027-06-01" });
    const r = await motor.executar(TENANT, EMPRESA, "obra_prazo_vencido");
    expect(r.status).toBe("ok");
    expect(r.pendencias).toBe(1);
    expect(r.criticas).toBe(1);
    const p = (await pendentes("obra_prazo_vencido"))[0];
    expect(p).toMatchObject({
      obraId: "OB-1",
      severidade: "critica",
      status: "aberta",
      vezes: 1,
      titulo: "Prazo vencido: Obra OB-1",
    });
    expect(p?.detalhe).toContain("14 dia(s) em atraso");
  });

  it("diário: sem RDO > 3 dias é crítico; RDO recente não gera pendência", async () => {
    const { motor, criarObra, salvar, pendentes } = await montar();
    await criarObra("OB-A");
    await criarObra("OB-B");
    await salvar("construtora_diario_obra", "D1", { id: "D1", obraId: "OB-B", data: "2026-12-14" });
    await motor.executar(TENANT, EMPRESA, "diario_obra_pendente");
    const p = await pendentes("diario_obra_pendente");
    expect(p).toHaveLength(1);
    expect(p[0]).toMatchObject({ obraId: "OB-A", severidade: "critica" });
  });

  it("medição enviada há mais de 15 dias é crítica; 8 dias é atenção", async () => {
    const { motor, criarObra, salvar, pendentes } = await montar();
    await criarObra("OB-A");
    const base = {
      obraId: "OB-A",
      orcamentoId: "O",
      itens: [],
      valorCentavos: 100,
      valorComBdiCentavos: 120,
      status: "enviada",
      medidoPor: "x",
      devolucoes: [],
    };
    await salvar("medicao", "M1", {
      ...base,
      id: "M1",
      numero: 1,
      criadaEm: "2026-11-20T12:00:00Z",
      enviadaEm: "2026-11-20T12:00:00Z",
    });
    await salvar("medicao", "M2", {
      ...base,
      id: "M2",
      numero: 2,
      criadaEm: "2026-12-07T12:00:00Z",
      enviadaEm: "2026-12-07T12:00:00Z",
    });
    await salvar("medicao", "M3", {
      ...base,
      id: "M3",
      numero: 3,
      status: "aprovada",
      criadaEm: "2026-01-01",
      enviadaEm: "2026-01-01",
    });
    await motor.executar(TENANT, EMPRESA, "medicao_aguardando_aprovacao");
    const p = await pendentes("medicao_aguardando_aprovacao");
    expect(p.map((x) => [x.chave, x.severidade]).sort()).toEqual([
      ["M1", "critica"],
      ["M2", "atencao"],
    ]);
    expect(p.find((x) => x.chave === "M1")?.valorCentavos).toBe(120);
  });

  it("orçamento rascunho em obra ativa é crítico; obra sem orçamento aprovado e sem linha de base", async () => {
    const { motor, criarObra, salvar, pendentes } = await montar();
    await criarObra("OB-A");
    await salvar("orcamento", "O1", {
      id: "O1",
      obraId: "OB-A",
      versao: 1,
      status: "rascunho",
      custoDiretoCentavos: 1_000_00,
      precoVendaCentavos: 1_500_00,
      criadoEm: "2026-11-01T12:00:00Z",
      atualizadoEm: "2026-11-01T12:00:00Z",
      bdi: {},
      etapas: [],
    });
    await motor.executar(TENANT, EMPRESA, "orcamento_sem_aprovacao");
    await motor.executar(TENANT, EMPRESA, "obra_sem_orcamento_aprovado");
    await motor.executar(TENANT, EMPRESA, "obra_sem_linha_base");
    expect((await pendentes("orcamento_sem_aprovacao"))[0]).toMatchObject({ severidade: "critica" });
    expect(await pendentes("obra_sem_orcamento_aprovado")).toHaveLength(1);
    expect(await pendentes("obra_sem_linha_base")).toHaveLength(1);
    await salvar("cronograma", "OB-A", {
      obraId: "OB-A",
      tarefas: [{ id: "T1" }],
      linhaBase: { definidaEm: "2026-11-02" },
      historico: [],
    });
    await salvar("orcamento", "O2", {
      id: "O2",
      obraId: "OB-A",
      versao: 2,
      status: "aprovado",
      custoDiretoCentavos: 0,
      precoVendaCentavos: 0,
      criadoEm: "x",
      atualizadoEm: "x",
      bdi: {},
      etapas: [],
    });
    await motor.executar(TENANT, EMPRESA, "obra_sem_linha_base", { manual: true });
    await motor.executar(TENANT, EMPRESA, "obra_sem_orcamento_aprovado", { manual: true });
    expect(await pendentes("obra_sem_linha_base")).toHaveLength(0);
    expect(await pendentes("obra_sem_orcamento_aprovado")).toHaveLength(0);
  });

  it("almoxarifado: estoque zerado é crítico, no mínimo é atenção, acima do mínimo não alerta", async () => {
    const { motor, criarObra, salvar, pendentes } = await montar();
    await criarObra("OB-A");
    const s = (codigo: string, saldo: number, minimo: number | null, custo = 100) => ({
      obraId: "OB-A",
      materialCodigo: codigo,
      descricao: codigo,
      unidade: "un",
      saldo,
      custoMedioCentavos: custo,
      valorTotalCentavos: saldo * custo,
      estoqueMinimo: minimo,
      sequencia: 1,
      atualizadoEm: "2026-12-10",
    });
    await salvar("almox_saldo", "a", s("CIM", 0, 10));
    await salvar("almox_saldo", "b", s("AREIA", 5, 5));
    await salvar("almox_saldo", "c", s("TIJOLO", 500, 100));
    await salvar("almox_saldo", "d", s("BRITA", 1, null));
    await motor.executar(TENANT, EMPRESA, "estoque_minimo_abaixo");
    const p = await pendentes("estoque_minimo_abaixo");
    expect(p.map((x) => [x.entidade, x.severidade]).sort()).toEqual([
      ["AREIA", "atencao"],
      ["CIM", "critica"],
    ]);
    expect(p.find((x) => x.entidade === "CIM")?.valorCentavos).toBe(1000);
  });

  it("recebimento sem conferência 3 vias, pedido vencido, cotação expirada e recebível vencido", async () => {
    const { motor, criarObra, salvar, pendentes } = await montar();
    await criarObra("OB-A");
    await salvar("almox_recebimento", "R1", {
      id: "R1",
      numero: 1,
      obraId: "OB-A",
      pedidoCompraId: "P1",
      pedidoNumero: "1",
      notaFiscal: "NF 9",
      responsavel: "x",
      data: "2026-12-10",
      itens: [],
      autor: "x",
      em: "2026-12-10T12:00:00Z",
    });
    await salvar("almox_recebimento", "R2", {
      id: "R2",
      numero: 2,
      obraId: "OB-A",
      pedidoCompraId: "P2",
      pedidoNumero: "2",
      notaFiscal: null,
      responsavel: "x",
      data: "2026-12-10",
      itens: [],
      autor: "x",
      em: "2026-12-10T12:00:00Z",
    });
    await salvar("compras_conferencia_3vias", "C2", { id: "C2", recebimentoId: "R2" });
    await salvar("almox_recebimento", "R3", {
      id: "R3",
      numero: 3,
      obraId: "OB-A",
      pedidoCompraId: null,
      notaFiscal: null,
      responsavel: "x",
      data: "2026-12-01",
      itens: [],
      autor: "x",
      em: "2026-12-01T12:00:00Z",
    });
    await salvar("compras_pedido", "P9", {
      id: "P9",
      numero: 9,
      obraId: "OB-A",
      status: "aprovado",
      entregaPrevista: "2026-12-12",
      totalCentavos: 5000,
    });
    await salvar("compras_pedido", "P8", { id: "P8", numero: 8, status: "recebido", entregaPrevista: "2026-12-01" });
    await salvar("compras_convite", "Q1", { id: "Q1", titulo: "Cimento", status: "aberta", validade: "2026-12-10" });
    await salvar("compras_convite", "Q2", { id: "Q2", status: "encerrada", validade: "2026-12-10" });
    await salvar("recebivel", "B1", {
      id: "B1",
      obraId: "OB-A",
      tipo: "parcela",
      numero: 3,
      vencimento: "2026-12-05",
      valorBaseCentavos: 90000,
      status: "aberto",
    });
    await salvar("recebivel", "B2", {
      id: "B2",
      obraId: "OB-A",
      tipo: "parcela",
      numero: 4,
      vencimento: "2027-01-05",
      valorBaseCentavos: 90000,
      status: "aberto",
    });
    await motor.executar(TENANT, EMPRESA, "recebimento_sem_conferencia");
    await motor.executar(TENANT, EMPRESA, "pedido_compra_vencido");
    await motor.executar(TENANT, EMPRESA, "cotacao_expirada");
    await motor.executar(TENANT, EMPRESA, "recebivel_vencido");
    expect((await pendentes("recebimento_sem_conferencia")).map((x) => x.chave)).toEqual(["R1"]);
    expect((await pendentes("pedido_compra_vencido")).map((x) => x.chave)).toEqual(["P9"]);
    expect((await pendentes("cotacao_expirada")).map((x) => x.chave)).toEqual(["Q1"]);
    const rec = await pendentes("recebivel_vencido");
    expect(rec.map((x) => [x.chave, x.severidade])).toEqual([["B1", "critica"]]);
  });

  it("certidão vencendo/vencida, sincronização com erro, ART/CNO e índices mensais", async () => {
    const { motor, criarObra, salvar, pendentes } = await montar();
    await criarObra("OB-A", { inicioReal: "2026-10-01", responsavelTecnico: { nome: "X", registro: "12" } });
    await salvar("compras_habilitacao", "H1", {
      id: "H1",
      fornecedorNome: "Cimento SA",
      documento: "CRF-FGTS",
      validade: "2027-01-05",
    });
    await salvar("compras_habilitacao", "H2", {
      id: "H2",
      fornecedorNome: "Areia Ltda",
      documento: "CNDT",
      validade: "2026-12-01",
    });
    await salvar("compras_habilitacao", "H3", {
      id: "H3",
      fornecedorNome: "Longe",
      documento: "CND",
      validade: "2028-12-01",
    });
    await salvar("sincronizacao_evento", "S1", {
      id: "S1",
      origem: "Ultra",
      status: "erro",
      tentativas: 4,
      mensagemErro: "HTTP 502",
    });
    await salvar("sincronizacao_evento", "S2", { id: "S2", origem: "Ultra", status: "sincronizado" });
    await motor.executar(TENANT, EMPRESA, "certidao_fornecedor");
    await motor.executar(TENANT, EMPRESA, "sincronizacao_canteiro_erro");
    await motor.executar(TENANT, EMPRESA, "art_cno_em_dia");
    await motor.executar(TENANT, EMPRESA, "indices_mensais_construcao");
    expect((await pendentes("certidao_fornecedor")).map((x) => [x.chave, x.severidade]).sort()).toEqual([
      ["H1", "atencao"],
      ["H2", "critica"],
    ]);
    expect((await pendentes("sincronizacao_canteiro_erro"))[0]).toMatchObject({ chave: "S1", severidade: "critica" });
    const ac = await pendentes("art_cno_em_dia");
    expect(ac.map((x) => x.chave).sort()).toEqual(["OB-A:art", "OB-A:cno"]);
    // Dia 15: apenas CUB (dia 10) e IPCA (dia 15) vencidos; SINAPI/INCC/IGP-M só depois.
    const ind = await pendentes("indices_mensais_construcao");
    expect(ind.map((x) => x.entidade).sort()).toEqual(["cub_mt", "ipca"]);
  });

  it("boletim executivo grava resumo semanal com contadores e valor exposto", async () => {
    const { motor, criarObra, salvar } = await montar();
    await criarObra("OB-A", { fimPrevisto: "2026-12-01" });
    await salvar("medicao", "M1", {
      id: "M1",
      obraId: "OB-A",
      numero: 1,
      orcamentoId: "O",
      itens: [],
      valorCentavos: 100,
      valorComBdiCentavos: 250,
      status: "enviada",
      criadoEm: "2026-12-01",
      enviadaEm: "2026-12-01",
      medidoPor: "x",
      devolucoes: [],
    });
    await motor.executar(TENANT, EMPRESA, "obra_prazo_vencido");
    const r = await motor.executar(TENANT, EMPRESA, "boletim_executivo_semanal");
    expect(r.status).toBe("ok");
    const b = (await motor.boletins(TENANT, EMPRESA))[0];
    expect(b).toMatchObject({
      obras: 1,
      obrasPrazoVencido: 1,
      medicoesAguardando: 1,
      valorMedicoesAguardandoCentavos: 250,
    });
    expect((b?.pendencias as Record<string, number>)?.critica).toBe(1);
  });
});

describe("execução, idempotência e ciclo de vida", () => {
  it("mesma janela não reexecuta; depois do intervalo reexecuta e não duplica pendência", async () => {
    const { motor, criarObra, clock, pendentes } = await montar();
    await criarObra("OB-A", { fimPrevisto: "2026-12-01" });
    const a = await motor.executar(TENANT, EMPRESA, "obra_prazo_vencido");
    expect(a.executada).toBe(true);
    const b = await motor.executar(TENANT, EMPRESA, "obra_prazo_vencido");
    expect(b).toMatchObject({ executada: false, status: "ignorada", motivo: "Já executada nesta janela." });
    clock.avancar(12 * 60);
    const c = await motor.executar(TENANT, EMPRESA, "obra_prazo_vencido");
    expect(c.status).toBe("ok");
    expect(c.registro.pendenciasAbertas).toBe(0);
    const p = await pendentes("obra_prazo_vencido");
    expect(p).toHaveLength(1);
    expect(p[0]?.vezes).toBe(2);
  });

  it("pendência some quando resolvida e fica registrada como resolvida", async () => {
    const { motor, criarObra, salvar, clock, pendentes } = await montar();
    await criarObra("OB-A", { fimPrevisto: "2026-12-01" });
    await motor.executar(TENANT, EMPRESA, "obra_prazo_vencido");
    await salvar("obra", "OB-A", {
      id: "OB-A",
      empresaId: EMPRESA,
      nome: "Obra OB-A",
      codigo: "OB-A",
      status: "em_andamento",
      inicioPrevisto: "2026-11-01",
      fimPrevisto: "2027-03-01",
      responsavelTecnico: { nome: "x", registro: "123456" },
      historicoStatus: [],
      atualizadaEm: "x",
    });
    clock.avancar(13 * 60);
    const r = await motor.executar(TENANT, EMPRESA, "obra_prazo_vencido");
    expect(r.registro.pendenciasResolvidas).toBe(1);
    expect(await pendentes("obra_prazo_vencido")).toHaveLength(0);
    const resolvidas = await motor.pendencias(TENANT, EMPRESA, { rotinaId: "obra_prazo_vencido", status: "resolvida" });
    expect(resolvidas).toHaveLength(1);
    expect(resolvidas[0]?.resolvidaEm).toBeTruthy();
  });

  it("desabilitada é ignorada; manual força; configuração valida intervalo mínimo", async () => {
    const { motor, criarObra } = await montar();
    await criarObra("OB-A", { fimPrevisto: "2026-12-01" });
    await motor.configurar(TENANT, EMPRESA, "obra_prazo_vencido", { habilitada: false }, "u1");
    expect(await motor.executar(TENANT, EMPRESA, "obra_prazo_vencido")).toMatchObject({
      status: "ignorada",
      motivo: "Rotina desabilitada para a empresa.",
    });
    const m = await motor.executar(TENANT, EMPRESA, "obra_prazo_vencido", { manual: true, ator: "u1" });
    expect(m.status).toBe("ok");
    await expect(motor.configurar(TENANT, EMPRESA, "obra_prazo_vencido", { intervaloMin: 1 }, "u1")).rejects.toThrow(
      ErroAutomacao,
    );
    await expect(motor.configurar(TENANT, EMPRESA, "nao_existe", {}, "u1")).rejects.toThrow("Rotina não encontrada.");
    await expect(motor.executar(TENANT, EMPRESA, "nao_existe")).rejects.toThrow("Rotina não encontrada.");
  });

  it("modo simulado calcula sem gravar pendências nem histórico de efeitos", async () => {
    const { motor, criarObra, pendentes } = await montar();
    await criarObra("OB-A", { fimPrevisto: "2026-12-01" });
    await motor.configurar(TENANT, EMPRESA, "obra_prazo_vencido", { modo: "simulado" }, "u1");
    const r = await motor.executar(TENANT, EMPRESA, "obra_prazo_vencido");
    expect(r).toMatchObject({ status: "simulado", pendencias: 1 });
    expect(r.registro.resumo).toContain("simulação, nada foi gravado");
    expect(await pendentes("obra_prazo_vencido")).toHaveLength(0);
    const sim = await motor.executar(TENANT, EMPRESA, "boletim_executivo_semanal", { manual: true, modo: "simulado" });
    expect(sim.status).toBe("simulado");
    expect(await motor.boletins(TENANT, EMPRESA)).toHaveLength(0);
  });
});

describe("resiliência", () => {
  it("erro transitório faz retry até sucesso (3 tentativas)", async () => {
    let n = 0;
    const { motor, criarObra } = await montar({
      antesDeRodar: (rotinaId) => {
        if (rotinaId === "obra_prazo_vencido" && n < 2) {
          n++;
          throw new ErroAutomacao("instável", 503, true);
        }
      },
    });
    await criarObra("OB-A", { fimPrevisto: "2026-12-01" });
    const r = await motor.executar(TENANT, EMPRESA, "obra_prazo_vencido");
    expect(r).toMatchObject({ status: "ok", pendencias: 1 });
    expect(r.registro.tentativas).toBe(3);
  });

  it("erro permanente não repete e registra histórico com erro", async () => {
    const { motor } = await montar({
      antesDeRodar: (rotinaId) => {
        if (rotinaId === "obra_prazo_vencido") throw new ErroAutomacao("dado corrompido");
      },
    });
    const r = await motor.executar(TENANT, EMPRESA, "obra_prazo_vencido");
    expect(r).toMatchObject({ status: "erro", motivo: "dado corrompido" });
    expect(r.registro.tentativas).toBe(1);
    const h = await motor.historico(TENANT, EMPRESA, { status: "erro" });
    expect(h).toHaveLength(1);
    expect(h[0]?.erro).toBe("dado corrompido");
  });

  it("circuit breaker abre após 3 falhas, bloqueia o agendador e aceita execução manual", async () => {
    const falha = { on: true };
    const { motor, clock, criarObra } = await montar({
      antesDeRodar: (rotinaId) => {
        if (falha.on && rotinaId === "obra_prazo_vencido") throw new ErroAutomacao("fora do ar", 503, false);
      },
    });
    await criarObra("OB-A", { fimPrevisto: "2026-12-01" });
    for (let i = 0; i < 3; i++) {
      await motor.executar(TENANT, EMPRESA, "obra_prazo_vencido", { manual: true });
      clock.avancar(1);
    }
    const est = await motor.estado(TENANT, EMPRESA, "obra_prazo_vencido");
    expect(est.falhasConsecutivas).toBe(3);
    expect(est.breakerAbertoAte).toBeTruthy();
    const bloqueada = await motor.executar(TENANT, EMPRESA, "obra_prazo_vencido");
    expect(bloqueada).toMatchObject({ status: "bloqueada", executada: false });
    const s = await motor.status(TENANT, EMPRESA);
    expect(s.rotinas.find((r) => r.id === "obra_prazo_vencido")?.saude).toBe("breaker");
    expect(s.resumo.breakersAbertos).toBe(1);
    falha.on = false;
    const manual = await motor.executar(TENANT, EMPRESA, "obra_prazo_vencido", { manual: true });
    expect(manual.status).toBe("ok");
    const depois = await motor.estado(TENANT, EMPRESA, "obra_prazo_vencido");
    expect(depois.breakerAbertoAte).toBeNull();
    expect(depois.falhasConsecutivas).toBe(0);
  });

  it("timeout da rotina vira erro transitório com 3 tentativas", async () => {
    const { motor } = await montar({
      timeoutMs: 5,
      antesDeRodar: (rotinaId) => (rotinaId === "obra_prazo_vencido" ? new Promise(() => undefined) : undefined),
    });
    const r = await motor.executar(TENANT, EMPRESA, "obra_prazo_vencido");
    expect(r.status).toBe("erro");
    expect(r.motivo).toContain("excedeu 5 ms");
    expect(r.registro.tentativas).toBe(3);
  });

  it("execução simultânea é bloqueada pela trava", async () => {
    let liberar!: () => void;
    const porta = new Promise<void>((r) => (liberar = r));
    const { motor } = await montar({
      antesDeRodar: (rotinaId) => (rotinaId === "obra_prazo_vencido" ? porta : undefined),
    });
    const primeira = motor.executar(TENANT, EMPRESA, "obra_prazo_vencido", { manual: true });
    await new Promise((r) => setTimeout(r, 20));
    const segunda = await motor.executar(TENANT, EMPRESA, "obra_prazo_vencido", { manual: true });
    expect(segunda).toMatchObject({ executada: false, motivo: "Execução anterior ainda em andamento." });
    liberar();
    expect((await primeira).status).toBe("ok");
    // Após terminar, a trava é liberada.
    expect((await motor.executar(TENANT, EMPRESA, "obra_prazo_vencido", { manual: true })).executada).toBe(true);
  });
});

describe("agendador (tick)", () => {
  it("primeiro tick roda as rotinas vencidas; imediatamente depois nada vence; após 60 min só as de 60 min", async () => {
    const { motor, criarObra, clock } = await montar();
    await criarObra("OB-A");
    const t1 = await motor.tick(TENANT, EMPRESA);
    expect(t1.length).toBe(19);
    expect(t1.every((r) => r.executada)).toBe(true);
    const t2 = await motor.tick(TENANT, EMPRESA);
    expect(t2).toHaveLength(0);
    clock.avancar(61);
    const t3 = await motor.tick(TENANT, EMPRESA);
    expect(t3.map((r) => r.rotinaId).sort()).toEqual(["sincronizacao_canteiro_erro"]);
    clock.avancar(6 * 60);
    const t4 = await motor.tick(TENANT, EMPRESA);
    expect(t4.map((r) => r.rotinaId)).toContain("estoque_minimo_abaixo");
  });

  it("tick respeita desabilitada, filtro de rotinas e limite de tempo", async () => {
    const { motor, clock } = await montar({ historicoMaximo: 10 });
    await motor.configurar(TENANT, EMPRESA, "obra_prazo_vencido", { habilitada: false }, "u1");
    const so = await motor.tick(TENANT, EMPRESA, { rotinas: ["obra_prazo_vencido", "diario_obra_pendente"] });
    expect(so.map((r) => r.rotinaId)).toEqual(["diario_obra_pendente"]);
    clock.avancar(20000);
    const todos = await motor.tick(TENANT, EMPRESA, { limiteMs: 0 });
    expect(todos).toHaveLength(0);
  });

  it("histórico é podado para no máximo 10 por empresa", async () => {
    const { motor, clock } = await montar({ historicoMaximo: 10 });
    for (let i = 0; i < 14; i++) {
      await motor.executar(TENANT, EMPRESA, "obra_prazo_vencido", { manual: true });
      clock.avancar(1);
    }
    expect((await motor.historico(TENANT, EMPRESA, { limite: 100 })).length).toBe(10);
  });

  it("status reflete saúde e taxa de sucesso de 24h", async () => {
    const { motor, clock } = await montar();
    await motor.executar(TENANT, EMPRESA, "obra_prazo_vencido", { manual: true });
    clock.avancar(2);
    await motor.executar(TENANT, EMPRESA, "diario_obra_pendente", { manual: true });
    const s = await motor.status(TENANT, EMPRESA);
    expect(s.resumo).toMatchObject({ execucoes24h: 2, ok24h: 2, erros24h: 0, taxaSucesso24h: 100 });
    expect(s.rotinas.filter((r) => r.saude === "ok").length).toBe(2);
    expect(s.proximas.length).toBeGreaterThan(0);
  });
});
