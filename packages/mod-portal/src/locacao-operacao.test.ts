import { RegistrosMemoria } from "@plataforma/db";
import { expect, it } from "vitest";
import { ServicoPortal } from "./index.ts";
import { type ContratoLocacao, dadosLocacao } from "./locacao-cadastro.ts";

const e = {
  tenant: "00000000-0000-4000-8000-000000000001",
  empresa: "00000000-0000-4000-8000-000000000011",
  ator: "equipe-ficticia",
};
const pessoa = "00000000-0000-4000-8000-000000000021";
const origem: ContratoLocacao = {
  ...dadosLocacao.parse({
    referencia: "LOC-OPERACAO",
    imovelId: pessoa,
    inicio: "2026-01-01",
    fim: "2027-12-31",
    valorAluguelCentavos: 10001,
    diaVencimento: 31,
    indice: "FIXO",
    mesReajuste: 1,
    garantiaTipo: "sem_garantia",
    taxaAdmTipo: "percentual",
    taxaAdmValor: 1000,
    taxaPrimeiraLocacaoCentavos: 0,
    partes: [
      { pessoaId: pessoa, papel: "locatario" },
      { pessoaId: pessoa, papel: "locador", percentualRepasse: 10000 },
    ],
  }),
  id: pessoa,
  revisao: 1,
  estado: "rascunho",
  criadoPor: e.ator,
  criadoEm: "2026-01-01T12:00:00Z",
  atualizadoEm: "2026-01-01T12:00:00Z",
};
async function preparar() {
  const s = new ServicoPortal(new RegistrosMemoria(), false, () => new Date("2026-11-03T12:00:00Z"));
  const { cliente, codigo } = await s.convidar(e, {
    nome: "Locatário fictício",
    login: "locatario-ficticio",
    papel: "locatario",
    pessoaId: pessoa,
  });
  const entrada = {
    primeiraCompetencia: "2026-02",
    clienteId: cliente.id,
    titulo: "Locação fictícia",
    texto: "Condições fictícias revistas pela equipe.",
  };
  const contrato = await s.publicarLocacao(e, origem, entrada);
  return { s, entrada, contrato, codigo };
}
it("publica origem uma vez e recusa edição da cópia e troca de versão", async () => {
  const { s, entrada, contrato } = await preparar();
  expect((await s.publicarLocacao(e, origem, entrada)).id).toBe(contrato.id);
  await expect(s.publicarLocacao(e, { ...origem, revisao: 2 }, entrada)).rejects.toThrow();
  await expect(
    s.editarContrato(e, contrato.id, {
      revisao: 1,
      referencia: "TROCA",
      titulo: "Outro",
      texto: "Texto de teste alterado.",
      inicio: "2026-01-01",
    }),
  ).rejects.toThrow();
  await expect(
    s.publicarLocacao({ ...e, empresa: "00000000-0000-4000-8000-000000000012" }, origem, entrada),
  ).rejects.toThrow();
});
it("liga cobrança aos termos, fecha recebimento líquido e acusa estorno posterior", async () => {
  const { s, contrato } = await preparar();
  await s.confirmarContrato(e, contrato.id, {
    revisao: 1,
    data: "2026-01-01",
    evidencia: "Conferência fictícia de condições.",
  });
  const d = {
    contratoId: contrato.id,
    revisaoContrato: 1,
    competenciaInicial: "2026-02",
    quantidade: 1,
    diaVencimento: 31,
    valorCentavos: 10001,
  };
  await expect(s.gerarMensalidades(e, { ...d, valorCentavos: 20000 })).rejects.toThrow();
  const [c] = await s.gerarMensalidades(e, d);
  await expect(fechar(s, e, { contratoId: contrato.id, competencia: "2026-02" })).rejects.toThrow();
  await s.conciliar(e, c!.id, {
    referencia: "ficticio-recebido",
    valorCentavos: 10001,
    data: "2026-02-28",
    evidencia: "Comprovante fictício de teste.",
    tipo: "liquidacao",
  });

  const previa = await s.apurarLocacao(e, { contratoId: contrato.id, competencia: "2026-02" });
  await s.conciliar(e, c!.id, {
    referencia: "mudanca-estorno",
    valorCentavos: 1,
    data: "2026-03-01",
    evidencia: "Mudança fictícia depois da prévia.",
    tipo: "estorno",
  });
  await s.conciliar(e, c!.id, {
    referencia: "mudanca-recebido",
    valorCentavos: 1,
    data: "2026-03-01",
    evidencia: "Reposição fictícia depois da prévia.",
    tipo: "liquidacao",
  });
  await expect(
    s.fecharLocacao(e, { contratoId: contrato.id, competencia: "2026-02", impressaoEsperada: previa.impressao }),
  ).rejects.toThrow(/prévia/);
  const a = await fechar(s, e, { contratoId: contrato.id, competencia: "2026-02" });
  expect(a.resultado.liquidoCentavos).toBe(9001);
  expect((await fechar(s, e, { contratoId: contrato.id, competencia: "2026-02" })).id).toBe(a.id);
  await s.conciliar(e, c!.id, {
    referencia: "ficticio-estorno",
    valorCentavos: 1,
    data: "2026-03-01",
    evidencia: "Estorno fictício de teste.",
    tipo: "estorno",
  });
  expect((await s.apurarLocacao(e, { contratoId: contrato.id, competencia: "2026-02" })).fechamentoDesatualizado).toBe(
    true,
  );
  await expect(fechar(s, e, { contratoId: contrato.id, competencia: "2026-02" })).rejects.toThrow();
});

it("portal do locatário não expõe a cópia interna com identificadores das partes", async () => {
  const { s, codigo } = await preparar();
  const senha = "Senha-ficticia-teste-2026";
  await s.ativar(e.tenant, e.empresa, codigo, senha);
  const acesso = await s.entrar(e.tenant, e.empresa, "locatario-ficticio", senha);
  const sessao = await s.validar(acesso!.token);
  const painel = await s.painel(sessao!);
  expect(painel.contratos[0]).not.toHaveProperty("locacaoOrigem");
  expect((await s.resumo(e)).contratos[0]).toHaveProperty("locacaoOrigem");
});

it("despesas exigem outro aprovador e reabertura conserva versões", async () => {
  const { s, contrato } = await preparar();
  const alvo = { contratoId: contrato.id, competencia: "2026-02" };
  await s.confirmarContrato(e, contrato.id, { data: "2026-01-01", evidencia: "Conferência fictícia para teste." });
  const [c] = await s.gerarMensalidades(e, {
    contratoId: contrato.id,
    revisaoContrato: 1,
    competenciaInicial: "2026-02",
    quantidade: 1,
    diaVencimento: 31,
    valorCentavos: 10001,
  });
  await s.conciliar(e, c!.id, {
    referencia: "desp-recebimento",
    valorCentavos: 10001,
    data: "2026-02-28",
    evidencia: "Evidência fictícia de recebimento.",
    tipo: "liquidacao",
  });
  const primeira = await fechar(s, e, alvo);
  const d = {
    ...alvo,
    id: "00000000-0000-4000-8000-000000000041",
    descricao: "Reparo fictício",
    valorCentavos: 101,
    evidencia: "Autorização documental fictícia.",
  };
  const despesa = await s.registrarDespesaLocacao(e, d);
  expect((await s.registrarDespesaLocacao(e, d)).id).toBe(despesa.id);
  await expect(s.registrarDespesaLocacao(e, { ...d, valorCentavos: 102 })).rejects.toThrow();
  await expect(
    s.decidirDespesaLocacao(e, { id: d.id, revisao: 1, acao: "aprovar", motivo: "Conferência fictícia de despesa." }),
  ).rejects.toThrow();
  const outro = { ...e, ator: "aprovador-ficticio" };
  await s.decidirDespesaLocacao(outro, {
    id: d.id,
    revisao: 1,
    acao: "aprovar",
    motivo: "Conferência fictícia de despesa.",
  });
  await expect(
    s.decidirDespesaLocacao(outro, {
      id: d.id,
      revisao: 1,
      acao: "aprovar",
      motivo: "Conferência fictícia de despesa.",
    }),
  ).rejects.toThrow();
  expect((await s.apurarLocacao(e, alvo)).resultado?.liquidoCentavos).toBe(8900);
  await expect(fechar(s, e, alvo)).rejects.toThrow();
  await expect(
    reabrir(s, e, {
      ...alvo,
      impressaoAnterior: primeira.impressao,
      motivo: "Incluir despesa aprovada fictícia.",
    }),
  ).rejects.toThrow();
  await reabrir(s, outro, {
    ...alvo,
    impressaoAnterior: primeira.impressao,
    motivo: "Incluir despesa aprovada fictícia.",
  });

  const nova = { ...d, id: "00000000-0000-4000-8000-000000000042", descricao: "Despesa para conferência fictícia" };
  await s.registrarDespesaLocacao(e, nova);
  expect((await s.apurarLocacao(e, alvo)).reaberturaAutorizada).toBe(false);
  await expect(fechar(s, e, alvo)).rejects.toThrow();
  await reabrir(s, outro, {
    ...alvo,
    impressaoAnterior: primeira.impressao,
    motivo: "Conferência atualizada com nova despesa.",
  });
  await expect(fechar(s, e, alvo)).rejects.toThrow(/pendentes/);
  await s.decidirDespesaLocacao(outro, {
    id: nova.id,
    revisao: 1,
    acao: "rejeitar",
    motivo: "Despesa fictícia sem autorização.",
  });
  await reabrir(s, outro, {
    ...alvo,
    impressaoAnterior: primeira.impressao,
    motivo: "Conferência atualizada após rejeição.",
  });
  await expect(s.fecharLocacao(e, { ...alvo, impressaoEsperada: primeira.impressao })).rejects.toThrow(/prévia/);
  const segunda = await fechar(s, e, alvo);
  expect(segunda.revisao).toBe(2);
  expect((await s.historicoFechamentoLocacao(e, alvo)).map((v) => v.revisao)).toEqual([2, 1]);
  expect(segunda.resultado.despesasCentavos).toBe(101);
  await expect(s.apurarLocacao({ ...e, empresa: "00000000-0000-4000-8000-000000000012" }, alvo)).rejects.toThrow();
});

async function fechar(s: ServicoPortal, escopo: typeof e, alvo: { contratoId: string; competencia: string }) {
  const a = await s.apurarLocacao(escopo, alvo);
  return s.fecharLocacao(escopo, { ...alvo, impressaoEsperada: a.impressao });
}
async function reabrir(
  s: ServicoPortal,
  escopo: typeof e,
  entrada: { contratoId: string; competencia: string; impressaoAnterior: string; motivo: string },
) {
  const a = await s.apurarLocacao(escopo, { contratoId: entrada.contratoId, competencia: entrada.competencia });
  return s.reabrirLocacao(escopo, { ...entrada, impressaoEsperada: a.impressao });
}
