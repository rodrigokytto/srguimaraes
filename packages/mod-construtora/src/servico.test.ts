import { fakerPT_BR as faker } from "@faker-js/faker";
import { RegistrosMemoria } from "@plataforma/db";
import { describe, expect, it } from "vitest";
import type { ParcelaSimulada } from "./servico.ts";
import { ServicoConstrutora } from "./servico.ts";
import { SinapiMemoria } from "./sinapi.ts";
import { compraEntrada } from "./tipos.ts";

const T = "00000000-0000-4000-8000-000000000001";
const E = "00000000-0000-4000-8000-0000000000e1";
// 21/10/2026 em Cuiabá.
const agora = () => new Date("2026-10-21T15:00:00Z");
const ENG = "usuario-engenheiro";
const MESTRE = "usuario-mestre";
const FISCAL = "usuario-fiscal";

const endereco = {
  logradouro: "Rua Teste",
  numero: "10",
  bairro: "Centro",
  cidade: "Tangará da Serra",
  uf: "MT" as const,
};
const responsavelTecnico = { nome: "Responsável Teste", registro: "CREA-MT 000000" };

async function montar() {
  const s = new ServicoConstrutora(new RegistrosMemoria(), new SinapiMemoria(), agora);
  const obra = await s.salvarObra(T, E, ENG, {
    codigo: "OB-T1",
    nome: "Obra de teste",
    tipo: "encomenda",
    endereco,
    clientePessoaId: faker.string.uuid(),
    inicioPrevisto: "2026-09-01",
    fimPrevisto: "2027-01-31",
    responsavelTecnico,
  });
  return { s, obra };
}

/** Orçamento aprovado com duas etapas: Fundação R$ 10.000 e Estrutura R$ 20.000. */
async function orcamentoAprovado(s: ServicoConstrutora, obraId: string) {
  const v = (await s.novaVersaoOrcamento(T, E, ENG, obraId)).orcamento;
  const cot = { tipo: "cotacao" as const, fornecedor: "Fornecedor Teste", data: "2026-08-20" };
  const salvo = await s.salvarRascunho(T, E, ENG, {
    orcamentoId: v.id,
    bdi: { administracao: 5, seguro: 1, garantia: 0.5, risco: 1, despesasFinanceiras: 1, tributos: 6, lucro: 8 },
    etapas: [
      {
        nome: "Fundação",
        itens: [
          {
            tipo: "insumo",
            descricao: "Sapatas",
            unidade: "M3",
            quantidade: 10,
            precoUnitarioCentavos: 100_000,
            origem: cot,
          },
        ],
      },
      {
        nome: "Estrutura",
        itens: [
          {
            tipo: "insumo",
            descricao: "Pilares e vigas",
            unidade: "VB",
            quantidade: 1,
            precoUnitarioCentavos: 2_000_000,
            origem: cot,
          },
        ],
      },
    ],
  });
  const { orcamento } = await s.aprovarOrcamento(T, E, ENG, salvo.id);
  const [fund, estr] = orcamento.etapas;
  return { orcamento, fund: fund!, estr: estr!, itemFund: fund!.itens[0]!.id, itemEstr: estr!.itens[0]!.id };
}

describe("obras", () => {
  it("código único, obra por encomenda exige cliente e mudança de prazo exige motivo com histórico", async () => {
    const { s, obra } = await montar();
    const { id, codigo, nome, tipo, clientePessoaId, inicioPrevisto } = obra;
    const base = { id, codigo, nome, tipo, endereco, clientePessoaId, inicioPrevisto, responsavelTecnico };
    await expect(
      s.salvarObra(T, E, ENG, { ...base, id: undefined, codigo: "ob-t1", fimPrevisto: "2027-01-31" }),
    ).rejects.toThrow("Já existe uma obra com este código");
    await expect(
      s.salvarObra(T, E, ENG, {
        ...base,
        id: undefined,
        codigo: "OB-T2",
        clientePessoaId: null,
        fimPrevisto: "2027-01-31",
      }),
    ).rejects.toThrow("precisa do cliente");
    await expect(s.salvarObra(T, E, ENG, { ...base, fimPrevisto: "2027-02-28" })).rejects.toThrow("exige motivo");
    await s.salvarObra(T, E, ENG, { ...base, fimPrevisto: "2027-02-28", motivoPrazo: "Aditivo de escopo assinado" });
    const c = await s.cronograma(T, E, obra.id);
    expect(c.historico).toHaveLength(1);
    expect(c.historico[0]).toMatchObject({
      tipo: "obra",
      autor: ENG,
      motivo: "Aditivo de escopo assinado",
      fimAntes: "2027-01-31",
      fimDepois: "2027-02-28",
    });
  });

  it("status segue as transições e paralisação exige motivo", async () => {
    const { s, obra } = await montar();
    await expect(s.alterarStatusObra(T, E, ENG, obra.id, "concluida")).rejects.toThrow("Não é possível");
    const r = await s.alterarStatusObra(T, E, ENG, obra.id, "em_andamento");
    expect(r.obra.inicioReal).toBe("2026-10-21");
    expect((await s.alterarStatusObra(T, E, ENG, obra.id, "em_andamento")).mudou).toBe(false);
    await expect(s.alterarStatusObra(T, E, ENG, obra.id, "paralisada")).rejects.toThrow("exige motivo");
    const p = await s.alterarStatusObra(T, E, ENG, obra.id, "paralisada", "Falta de material");
    expect(p.obra.historicoStatus.map((h) => h.para)).toEqual(["em_andamento", "paralisada"]);
  });
});

describe("orçamento", () => {
  it("item SINAPI usa o preço do catálogo; BDI e totais; nova aprovação substitui a anterior", async () => {
    const { s, obra } = await montar();
    await s.importarSinapi(T, "codigo;descricao;unidade;preco\n94965;CONCRETO FCK 25;M3;512,40", {
      uf: "MT",
      mes: "2026-09",
      desoneracao: "nao_desonerado",
      tipoPadrao: "composicao",
    });
    const v1 = (await s.novaVersaoOrcamento(T, E, ENG, obra.id)).orcamento;
    expect(v1.etapas.map((e) => e.nome)).toContain("Fundação");
    expect((await s.novaVersaoOrcamento(T, E, ENG, obra.id)).nova).toBe(false);
    const origem = {
      tipo: "sinapi" as const,
      uf: "MT" as const,
      mes: "2026-09",
      desoneracao: "nao_desonerado" as const,
      codigo: "94965",
    };
    const salvo = await s.salvarRascunho(T, E, ENG, {
      orcamentoId: v1.id,
      bdi: { administracao: 5, seguro: 1, garantia: 0.5, risco: 1, despesasFinanceiras: 1, tributos: 6, lucro: 8 },
      etapas: [
        {
          nome: "Fundação",
          itens: [
            { tipo: "insumo", descricao: "Concreto", unidade: "UN", quantidade: 10, precoUnitarioCentavos: 1, origem },
          ],
        },
      ],
    });
    const item = salvo.etapas[0]?.itens[0];
    expect(item).toMatchObject({
      precoUnitarioCentavos: 51_240,
      unidade: "M3",
      tipo: "composicao",
      totalCentavos: 512_400,
    });
    expect(salvo.bdiPercentual).toBe(24.7457);
    expect(salvo.precoVendaCentavos).toBe(Math.round(512_400 * 1.247457));
    await expect(
      s.salvarRascunho(T, E, ENG, {
        orcamentoId: v1.id,
        bdi: salvo.bdi,
        etapas: [
          {
            nome: "Fundação",
            itens: [
              {
                tipo: "insumo",
                descricao: "Concreto",
                unidade: "M3",
                quantidade: 1,
                precoUnitarioCentavos: 1,
                origem: { ...origem, codigo: "99999" },
              },
            ],
          },
        ],
      }),
    ).rejects.toThrow("não está no catálogo");
    const a1 = await s.aprovarOrcamento(T, E, ENG, v1.id);
    await expect(
      s.salvarRascunho(T, E, ENG, { orcamentoId: v1.id, bdi: salvo.bdi, etapas: [{ nome: "Xis", itens: [] }] }),
    ).rejects.toThrow("rascunho");
    const v2 = (await s.novaVersaoOrcamento(T, E, ENG, obra.id)).orcamento;
    expect(v2.versao).toBe(2);
    expect(v2.etapas[0]?.itens[0]?.id).toBe(item?.id); // ids preservados entre versões
    await s.aprovarOrcamento(T, E, ENG, v2.id);
    const versoes = await s.orcamentos(T, E, obra.id);
    expect(versoes.map((o) => [o.versao, o.status])).toEqual([
      [2, "aprovado"],
      [1, "substituido"],
    ]);
    expect(a1.mudou).toBe(true);
  });
});

describe("cronograma", () => {
  it("datas pelo CPM, ciclo recusado e histórico de mudança de prazo depois da linha de base", async () => {
    const { s, obra } = await montar();
    const a = await s.salvarTarefa(T, E, ENG, { obraId: obra.id, nome: "Fundação", duracaoDias: 10 });
    const idA = a.tarefas[0]!.id;
    const b = await s.salvarTarefa(T, E, ENG, {
      obraId: obra.id,
      nome: "Estrutura",
      duracaoDias: 20,
      predecessoras: [idA],
    });
    const idB = b.tarefas.find((t) => t.nome === "Estrutura")!.id;
    const c = await s.salvarTarefa(T, E, ENG, { obraId: obra.id, nome: "Muro", duracaoDias: 5, predecessoras: [idA] });
    expect(c.inicio).toBe("2026-09-01");
    expect(c.fim).toBe("2026-09-30"); // 30 dias corridos: 01/09 a 30/09
    const muro = c.tarefas.find((t) => t.nome === "Muro")!;
    expect(muro).toMatchObject({ inicio: "2026-09-11", fim: "2026-09-15", folgaTotal: 15, critica: false });
    expect(c.caminhoCritico).toEqual([idA, idB]);
    // Ciclo: Fundação passa a depender de Estrutura.
    await expect(
      s.salvarTarefa(T, E, ENG, { obraId: obra.id, id: idA, nome: "Fundação", duracaoDias: 10, predecessoras: [idB] }),
    ).rejects.toThrow("Dependência circular");

    await s.definirLinhaBase(T, E, ENG, obra.id);
    await expect(
      s.salvarTarefa(T, E, ENG, { obraId: obra.id, id: idB, nome: "Estrutura", duracaoDias: 25, predecessoras: [idA] }),
    ).rejects.toThrow("exige motivo");
    // Renomear não mexe no prazo: dispensa motivo.
    await s.salvarTarefa(T, E, ENG, {
      obraId: obra.id,
      id: idB,
      nome: "Estrutura de concreto",
      duracaoDias: 20,
      predecessoras: [idA],
    });
    const r = await s.salvarTarefa(T, E, ENG, {
      obraId: obra.id,
      id: idB,
      nome: "Estrutura de concreto",
      duracaoDias: 25,
      predecessoras: [idA],
      motivo: "Chuva acima da média",
    });
    expect(r.fim).toBe("2026-10-05");
    expect(r.linhaBase?.fim).toBe("2026-09-30");
    expect(r.desvioFimDias).toBe(5);
    expect(r.tarefas.find((t) => t.id === idB)).toMatchObject({ desvioDias: 5, base: { fim: "2026-09-30" } });
    expect(r.historico[0]).toMatchObject({
      tipo: "tarefa",
      autor: ENG,
      motivo: "Chuva acima da média",
      descricao: "Duração de Estrutura de concreto: 20 → 25 dias",
      fimAntes: "2026-09-30",
      fimDepois: "2026-10-05",
    });
    // Hoje (21/10) passou do fim replanejado e a tarefa não terminou: atrasada.
    expect(r.tarefas.find((t) => t.id === idB)?.situacao).toBe("atrasada");
    const atrasadas = await s.tarefasAtrasadas(T, E, { diasAFrente: 7 });
    expect(atrasadas.map((t) => [t.tarefa, t.situacao, t.diasAtraso])).toContainEqual([
      "Estrutura de concreto",
      "atrasada",
      16,
    ]);

    await expect(s.removerTarefa(T, E, ENG, obra.id, idA)).rejects.toThrow("Outras tarefas dependem");
    await expect(s.removerTarefa(T, E, ENG, obra.id, muro.id)).rejects.toThrow("exige motivo");
    await s.removerTarefa(T, E, ENG, obra.id, muro.id, "Muro saiu do escopo");
    await expect(s.definirLinhaBase(T, E, ENG, obra.id)).rejects.toThrow("exige motivo");
    const nova = await s.definirLinhaBase(T, E, ENG, obra.id, "Replanejamento aprovado com o cliente");
    expect(nova.linhaBase?.fim).toBe("2026-10-05");
    expect(nova.historico.map((h) => h.tipo)).toEqual(["linha_base", "remocao", "tarefa"]);
  });
});

describe("medições", () => {
  it("aprovação só por pessoa diferente de quem mediu, uma única vez; acumulado não regride", async () => {
    const { s, obra } = await montar();
    await expect(
      s.salvarMedicao(T, E, MESTRE, {
        obraId: obra.id,
        periodoInicio: "2026-09-01",
        periodoFim: "2026-09-30",
        itens: [{ itemId: faker.string.uuid(), percentualAcumulado: 10 }],
      }),
    ).rejects.toThrow("Aprove o orçamento");
    const { itemFund, itemEstr } = await orcamentoAprovado(s, obra.id);
    const m1 = await s.salvarMedicao(T, E, MESTRE, {
      obraId: obra.id,
      periodoInicio: "2026-09-01",
      periodoFim: "2026-09-30",
      itens: [
        { itemId: itemFund, percentualAcumulado: 100 },
        { itemId: itemEstr, percentualAcumulado: 25 },
      ],
    });
    expect(m1).toMatchObject({
      numero: 1,
      valorCentavos: 1_500_000,
      valorComBdiCentavos: Math.round(1_500_000 * 1.247457),
    });
    await expect(
      s.salvarMedicao(T, E, MESTRE, {
        obraId: obra.id,
        periodoInicio: "2026-10-01",
        periodoFim: "2026-10-10",
        itens: [{ itemId: itemEstr, percentualAcumulado: 40 }],
      }),
    ).rejects.toThrow("ainda está em aberto");
    await expect(s.aprovarMedicao(T, E, FISCAL, m1.id)).rejects.toThrow("Envie a medição");
    await expect(s.enviarMedicao(T, E, FISCAL, m1.id)).rejects.toThrow("Só quem mediu");
    await s.enviarMedicao(T, E, MESTRE, m1.id);
    await expect(s.aprovarMedicao(T, E, MESTRE, m1.id)).rejects.toThrow("Quem mediu não pode aprovar");
    await expect(s.aprovarMedicao(T, E, null, m1.id)).rejects.toThrow("usuário identificado");
    const aprovada = await s.aprovarMedicao(T, E, FISCAL, m1.id);
    expect(aprovada).toMatchObject({ status: "aprovada", aprovadaPor: FISCAL, medidoPor: MESTRE });
    await expect(s.aprovarMedicao(T, E, FISCAL, m1.id)).rejects.toThrow("já aprovada");
    await expect(s.aprovarMedicao(T, E, "outra-pessoa", m1.id)).rejects.toThrow("já aprovada");

    // Segunda medição: período depois da anterior, acumulado não volta e só o avanço é pago.
    await expect(
      s.salvarMedicao(T, E, MESTRE, {
        obraId: obra.id,
        periodoInicio: "2026-09-30",
        periodoFim: "2026-10-10",
        itens: [{ itemId: itemEstr, percentualAcumulado: 40 }],
      }),
    ).rejects.toThrow("depois de 2026-09-30");
    await expect(
      s.salvarMedicao(T, E, MESTRE, {
        obraId: obra.id,
        periodoInicio: "2026-10-01",
        periodoFim: "2026-10-10",
        itens: [{ itemId: itemEstr, percentualAcumulado: 20 }],
      }),
    ).rejects.toThrow("não pode ser menor que o já medido (25%)");
    await expect(
      s.salvarMedicao(T, E, MESTRE, {
        obraId: obra.id,
        periodoInicio: "2026-10-01",
        periodoFim: "2026-10-30",
        itens: [{ itemId: itemEstr, percentualAcumulado: 40 }],
      }),
    ).rejects.toThrow("futuro");
    const m2 = await s.salvarMedicao(T, E, MESTRE, {
      obraId: obra.id,
      periodoInicio: "2026-10-01",
      periodoFim: "2026-10-20",
      itens: [
        { itemId: itemFund, percentualAcumulado: 100 },
        { itemId: itemEstr, percentualAcumulado: 40 },
      ],
    });
    expect(m2.itens).toHaveLength(1);
    expect(m2.itens[0]).toMatchObject({ percentualAnterior: 25, percentualPeriodo: 15, valorCentavos: 300_000 });
    await s.enviarMedicao(T, E, MESTRE, m2.id);
    await expect(s.devolverMedicao(T, E, MESTRE, m2.id, "Rever quantidades")).rejects.toThrow("própria");
    const devolvida = await s.devolverMedicao(T, E, FISCAL, m2.id, "Rever quantidades");
    expect(devolvida.status).toBe("rascunho");
    expect(devolvida.devolucoes[0]?.motivo).toBe("Rever quantidades");

    await expect(s.pagarMedicao(T, E, FISCAL, m2.id, "TED 1")).rejects.toThrow("Só medição aprovada");
    expect((await s.pagarMedicao(T, E, FISCAL, m1.id, "TED 1")).mudou).toBe(true);
    expect((await s.pagarMedicao(T, E, FISCAL, m1.id, "TED 1")).mudou).toBe(false);
  });
});

describe("compras, custos e indicadores", () => {
  it("entrega de materiais: previsão no pedido, reprogramação com motivo e painel de atrasos", async () => {
    const { s, obra } = await montar();
    const { fund, estr } = await orcamentoAprovado(s, obra.id);
    const hoje = s.hoje();
    const somar = (d: string, n: number) =>
      new Date(Date.parse(`${d}T00:00:00Z`) + n * 86_400_000).toISOString().slice(0, 10);
    const base = {
      obraId: obra.id,
      etapaId: fund.id,
      fornecedor: { nome: "Fornecedor Teste" },
      descricao: "Aço CA-50",
      data: hoje,
      valorCentavos: 10_000,
    };
    const atrasado = await s.registrarCompra(T, E, ENG, {
      ...base,
      chave: "entrega-0001",
      entregaPrevista: somar(hoje, -3),
    });
    const noPrazo = await s.registrarCompra(T, E, ENG, {
      ...base,
      chave: "entrega-0002",
      etapaId: estr.id,
      entregaPrevista: somar(hoje, 5),
    });
    await s.registrarCompra(T, E, ENG, { ...base, chave: "entrega-0003" });
    const recebida = await s.registrarCompra(T, E, ENG, {
      ...base,
      chave: "entrega-0004",
      entregaPrevista: somar(hoje, 2),
      recebida: true,
      documento: { tipo: "nf", numero: "77" },
    });
    expect(recebida.compra.entregaPrevista).toBeNull(); // compra já recebida não tem previsão

    let p = await s.entregasMateriais(T, E, obra.id);
    expect(p.resumo).toMatchObject({ pendentes: 3, atrasadas: 1, semPrevisao: 1, valorAtrasadoCentavos: 10_000 });
    expect(p.pendentes[0]?.id).toBe(atrasado.compra.id);
    expect(p.pendentes[0]?.diasAtraso).toBe(3);

    await expect(s.reprogramarEntrega(T, E, ENG, atrasado.compra.id, somar(hoje, 1), "x")).rejects.toThrow();
    const rep = await s.reprogramarEntrega(
      T,
      E,
      ENG,
      atrasado.compra.id,
      somar(hoje, 1),
      "Fornecedor sem caminhão até amanhã",
    );
    expect(rep.reprogramacoesEntrega).toEqual([
      expect.objectContaining({
        de: somar(hoje, -3),
        para: somar(hoje, 1),
        motivo: "Fornecedor sem caminhão até amanhã",
        autor: ENG,
      }),
    ]);
    p = await s.entregasMateriais(T, E, obra.id);
    expect(p.resumo.atrasadas).toBe(0);

    await s.receberCompra(T, E, noPrazo.compra.id, { tipo: "nf", numero: "88" });
    await expect(
      s.reprogramarEntrega(T, E, ENG, noPrazo.compra.id, somar(hoje, 9), "Mudou a data do pedido"),
    ).rejects.toThrow("Só pedido em aberto");
    p = await s.entregasMateriais(T, E, obra.id);
    expect(p.pontualidade).toEqual([
      { fornecedor: "Fornecedor Teste", entregas: 1, noPrazo: 1, pontualidadePct: 100, atrasoMedioDias: 0 },
    ]);
  });

  it("controle orçamentário: comprometido nos indicadores, alerta e bloqueio de estouro com justificativa", async () => {
    const { s, obra } = await montar();
    const { fund } = await orcamentoAprovado(s, obra.id);
    // liga o controle na obra: alerta a partir de 80% e bloqueio de estouro
    await s.salvarObra(T, E, ENG, {
      id: obra.id,
      codigo: obra.codigo,
      nome: obra.nome,
      tipo: obra.tipo,
      endereco: obra.endereco,
      clientePessoaId: obra.clientePessoaId,
      inicioPrevisto: obra.inicioPrevisto,
      fimPrevisto: obra.fimPrevisto,
      responsavelTecnico: obra.responsavelTecnico,
      controleOrcamento: { alertaPct: 80, bloquearEstouro: true },
    });
    const orcado =
      (await s.indicadores(T, E, obra.id, "2026-09-15")).porEtapa.find((l) => l.etapaId === fund.id)?.orcadoCentavos ??
      0;
    expect(orcado).toBeGreaterThan(0);
    const base = {
      obraId: obra.id,
      etapaId: fund.id,
      fornecedor: { nome: "Fornecedor Teste" },
      descricao: "Aço CA-50",
      data: "2026-09-05",
    };

    const pedido = await s.registrarCompra(T, E, ENG, {
      ...base,
      chave: "ctrl-orc-0001",
      valorCentavos: Math.round(orcado * 0.85),
    });
    expect(pedido.compra.orcamento).toMatchObject({ situacao: "alerta", consumoPct: 85, excedenteCentavos: 0 });
    let linha = (await s.indicadores(T, E, obra.id, "2026-09-15")).porEtapa.find((l) => l.etapaId === fund.id);
    expect(linha).toMatchObject({
      comprometidoCentavos: Math.round(orcado * 0.85),
      custoCentavos: 0,
      situacao: "alerta",
    });

    const estouro = { ...base, chave: "ctrl-orc-0002", valorCentavos: Math.round(orcado * 0.2) };
    await expect(s.registrarCompra(T, E, ENG, estouro)).rejects.toThrow("justificativa do estouro");
    const comJust = await s.registrarCompra(T, E, ENG, {
      ...estouro,
      justificativaEstouro: "Reforço estrutural pedido pelo calculista",
    });
    expect(comJust.compra.orcamento).toMatchObject({
      situacao: "estourado",
      justificativaEstouro: "Reforço estrutural pedido pelo calculista",
    });
    const ind = await s.indicadores(T, E, obra.id, "2026-09-15");
    linha = ind.porEtapa.find((l) => l.etapaId === fund.id);
    expect(linha?.situacao).toBe("estourado");
    expect(linha?.saldoCentavos).toBeLessThan(0);
    expect(ind.avisos.some((a) => a.includes("acima do orçado"))).toBe(true);

    // cancelar o pedido devolve o saldo
    await s.cancelarCompra(T, E, pedido.compra.id, "Pedido duplicado");
    linha = (await s.indicadores(T, E, obra.id, "2026-09-15")).porEtapa.find((l) => l.etapaId === fund.id);
    expect(linha).toMatchObject({ comprometidoCentavos: Math.round(orcado * 0.2), situacao: "ok" });
  });

  it("custo sempre tem obra, etapa e documento; chave evita duplicidade; EVM usa medições aprovadas e custos", async () => {
    const { s, obra } = await montar();
    const { fund, estr, itemFund, itemEstr } = await orcamentoAprovado(s, obra.id);
    const base = {
      chave: "compra-teste-0001",
      obraId: obra.id,
      etapaId: fund.id,
      fornecedor: { nome: "Concreteira Teste" },
      descricao: "Concreto usinado",
      valorCentavos: 1_100_000,
      data: "2026-09-05",
    };
    expect(compraEntrada.safeParse({ ...base, recebida: true }).success).toBe(false); // custo sem documento
    expect(compraEntrada.safeParse({ ...base, fornecedor: {} }).success).toBe(false);
    await expect(s.registrarCompra(T, E, ENG, { ...base, etapaId: faker.string.uuid() })).rejects.toThrow(
      "Etapa não está",
    );
    await expect(s.registrarCompra(T, E, ENG, { ...base, itemId: itemEstr })).rejects.toThrow(
      "não pertence a esta etapa",
    );
    const c1 = await s.registrarCompra(T, E, ENG, {
      ...base,
      itemId: itemFund,
      recebida: true,
      documento: { tipo: "nf", numero: "123" },
    });
    expect(c1).toMatchObject({ nova: true, compra: { numero: 1, status: "recebido" } });
    expect(
      (await s.registrarCompra(T, E, ENG, { ...base, recebida: true, documento: { tipo: "nf", numero: "123" } })).nova,
    ).toBe(false);
    const pedido = await s.registrarCompra(T, E, ENG, {
      ...base,
      chave: "compra-teste-0002",
      etapaId: estr.id,
      valorCentavos: 700_000,
      data: "2026-09-14",
    });
    expect(pedido.compra.status).toBe("pedido");
    let ind = await s.indicadores(T, E, obra.id, "2026-09-15");
    expect(ind.evm.crCentavos).toBe(1_100_000); // pedido sem nota não é custo
    const recebida = await s.receberCompra(T, E, pedido.compra.id, { tipo: "nf", numero: "456" });
    expect(recebida.mudou).toBe(true);
    await s.cancelarCompra(T, E, c1.compra.id, "Nota emitida errada");

    // Linha de base: Fundação 10 dias (01–10/09), Estrutura 10 dias (11–20/09).
    const a = await s.salvarTarefa(T, E, ENG, { obraId: obra.id, nome: "Fundação", etapaId: fund.id, duracaoDias: 10 });
    await s.salvarTarefa(T, E, ENG, {
      obraId: obra.id,
      nome: "Estrutura",
      etapaId: estr.id,
      duracaoDias: 10,
      predecessoras: [a.tarefas[0]!.id],
    });
    await s.definirLinhaBase(T, E, ENG, obra.id);
    const m = await s.salvarMedicao(T, E, MESTRE, {
      obraId: obra.id,
      periodoInicio: "2026-09-01",
      periodoFim: "2026-09-15",
      itens: [
        { itemId: itemFund, percentualAcumulado: 100 },
        { itemId: itemEstr, percentualAcumulado: 30 },
      ],
    });
    ind = await s.indicadores(T, E, obra.id, "2026-09-15");
    expect(ind.evm.vaCentavos).toBe(0); // medição ainda não aprovada não compõe o realizado
    await s.enviarMedicao(T, E, MESTRE, m.id);
    await s.aprovarMedicao(T, E, FISCAL, m.id);
    ind = await s.indicadores(T, E, obra.id, "2026-09-15");
    expect(ind.evm).toMatchObject({ vpCentavos: 2_000_000, vaCentavos: 1_600_000, crCentavos: 700_000, idp: 0.8 });
    expect(ind.porEtapa.find((e) => e.etapaId === estr.id)).toMatchObject({
      orcadoCentavos: 2_000_000,
      medidoCentavos: 600_000,
      custoCentavos: 700_000,
    });
    const painel = await s.painel(T, E);
    expect(painel[0]).toMatchObject({ semaforoPrazo: "vermelho", ontCentavos: 3_000_000 });
  });
});

describe("vendas na planta", () => {
  it("unidade só em obra para venda; proposta reserva; aprovação gera recebíveis uma vez, corrigidos pelo INCC", async () => {
    const { s, obra } = await montar();
    const unidade = {
      codigo: "Casa 01",
      descricao: "Casa térrea",
      areaM2: 70,
      precoTabelaCentavos: 30_000_000,
      mesBaseIncc: "2026-07",
    };
    await expect(s.salvarUnidade(T, E, ENG, { obraId: obra.id, ...unidade })).rejects.toThrow(
      "casa própria para venda",
    );
    const venda = await s.salvarObra(T, E, ENG, {
      codigo: "OB-V1",
      nome: "Casas para venda",
      tipo: "casa_venda",
      endereco,
      inicioPrevisto: "2026-11-01",
      fimPrevisto: "2027-06-30",
      responsavelTecnico,
    });
    const u = await s.salvarUnidade(T, E, ENG, { obraId: venda.id, ...unidade });
    await expect(s.informarIncc(T, E, ENG, { mes: "2026-11", indice: 1 })).rejects.toThrow("mês futuro");
    for (const [mes, indice] of [
      ["2026-07", 1000],
      ["2026-08", 1005],
      ["2026-09", 1010],
    ] as const)
      await s.informarIncc(T, E, ENG, { mes, indice });
    const condicoes = {
      valorCentavos: 30_000_000,
      entradaCentavos: 3_000_000,
      entradaVencimento: "2026-08-10",
      parcelas: { quantidade: 3, valorCentavos: 1_000_000, primeiroVencimento: "2026-09-10" },
      vencimentoChaves: "2027-06-30",
      financiamento: { sistema: "price" as const, taxaAnualPercentual: 0, prazoMeses: 240 },
    };
    const sim = await s.simular(T, E, u.id, condicoes);
    expect(sim.saldoChavesCentavos).toBe(24_000_000);
    expect(
      sim.parcelas.map((p: ParcelaSimulada) => [p.tipo, p.vencimento, p.valorCorrigidoCentavos, p.provisorio]),
    ).toEqual([
      ["entrada", "2026-08-10", 3_000_000, false], // índice de julho = base
      ["parcela", "2026-09-10", 1_005_000, false], // agosto: 1005/1000
      ["parcela", "2026-10-10", 1_010_000, false], // setembro: 1010/1000
      ["parcela", "2026-11-10", 1_010_000, true], // outubro ainda não informado
      ["chaves", "2027-06-30", 24_240_000, true],
    ]);
    expect(sim.financiamento?.primeiraParcelaCentavos).toBe(101_000); // 242.400 / 240 sem juros
    await expect(s.simular(T, E, u.id, { ...condicoes, entradaCentavos: 28_000_000 })).rejects.toThrow("somam mais");

    const pessoaId = faker.string.uuid();
    const p = await s.criarProposta(T, E, ENG, { chave: "proposta-0001", unidadeId: u.id, pessoaId, condicoes });
    expect(
      (await s.criarProposta(T, E, ENG, { chave: "proposta-0001", unidadeId: u.id, pessoaId, condicoes })).nova,
    ).toBe(false);
    await expect(
      s.criarProposta(T, E, ENG, { chave: "proposta-0002", unidadeId: u.id, pessoaId, condicoes }),
    ).rejects.toThrow("não está disponível");
    await expect(
      s.salvarUnidade(T, E, ENG, { id: u.id, obraId: venda.id, ...unidade, precoTabelaCentavos: 1 }),
    ).rejects.toThrow("congelados");
    const a1 = await s.aprovarProposta(T, E, ENG, p.proposta.id);
    expect(a1.mudou).toBe(true);
    expect(a1.recebiveis.map((r) => r.tipo)).toEqual(["entrada", "parcela", "parcela", "parcela", "chaves"]);
    const a2 = await s.aprovarProposta(T, E, ENG, p.proposta.id);
    expect(a2.mudou).toBe(false);
    expect((await s.recebiveis(T, E)).length).toBe(5);
    expect((await s.unidades(T, E, venda.id))[0]?.status).toBe("vendida");
    await s.informarIncc(T, E, ENG, { mes: "2026-10", indice: 1020 });
    const recebiveis = await s.recebiveis(T, E, venda.id);
    expect(recebiveis.find((r) => r.vencimento === "2026-11-10")).toMatchObject({
      valorCorrigidoCentavos: 1_020_000,
      provisorio: false,
    });
    await expect(s.recusarProposta(T, E, ENG, p.proposta.id, "Desistência")).rejects.toThrow("aprovada");
    // Status para o comprador: sem valores.
    const status = await s.statusParaCliente(T, E, "ob-v1", pessoaId);
    expect(status).toMatchObject({ encontrada: true, codigo: "OB-V1", status: "planejada" });
    expect(JSON.stringify(status)).not.toMatch(/Centavos|valor|custo|idc/i);
    expect(await s.statusParaCliente(T, E, "OB-V1", faker.string.uuid())).toEqual({ encontrada: false });
  });
});

it("reserva vence no prazo explícito, bloqueia aprovação e pode ser liberada sem criar recebíveis", async () => {
  let instante = Date.parse("2026-10-21T15:00:00Z");
  const s = new ServicoConstrutora(new RegistrosMemoria(), new SinapiMemoria(), () => new Date(instante));
  const obra = await s.salvarObra(T, E, ENG, {
    codigo: "PRAZO",
    nome: "Reserva com prazo",
    tipo: "casa_venda",
    endereco,
    inicioPrevisto: "2026-11-01",
    fimPrevisto: "2027-06-30",
    responsavelTecnico,
  });
  const u = await s.salvarUnidade(T, E, ENG, {
    obraId: obra.id,
    codigo: "U1",
    descricao: "Unidade teste",
    areaM2: 70,
    precoTabelaCentavos: 30000000,
    mesBaseIncc: "2026-07",
  });
  const p = await s.criarProposta(T, E, ENG, {
    chave: "reserva-prazo-1",
    unidadeId: u.id,
    pessoaId: faker.string.uuid(),
    reservaHoras: 1,
    condicoes: {
      valorCentavos: 30000000,
      entradaCentavos: 3000000,
      entradaVencimento: "2026-11-01",
      parcelas: { quantidade: 1, valorCentavos: 1000000, primeiroVencimento: "2026-12-01" },
      vencimentoChaves: "2027-06-30",
      financiamento: null,
    },
  });
  instante += 3600001;
  await expect(s.aprovarProposta(T, E, ENG, p.proposta.id)).rejects.toThrow(/expirad/);
  expect((await s.expirarReservas(T, E, ENG)).expiradas).toBe(1);
  expect((await s.expirarReservas(T, E, ENG)).expiradas).toBe(0);
  expect((await s.propostas(T, E))[0]?.status).toBe("expirada");
  expect((await s.unidades(T, E))[0]?.status).toBe("disponivel");
});
