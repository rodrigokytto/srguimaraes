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
  await expect(s.fecharLocacao(e, { contratoId: contrato.id, competencia: "2026-02" })).rejects.toThrow();
  await s.conciliar(e, c!.id, {
    referencia: "ficticio-recebido",
    valorCentavos: 10001,
    data: "2026-02-28",
    evidencia: "Comprovante fictício de teste.",
    tipo: "liquidacao",
  });
  const a = await s.fecharLocacao(e, { contratoId: contrato.id, competencia: "2026-02" });
  expect(a.resultado.liquidoCentavos).toBe(9001);
  expect((await s.fecharLocacao(e, { contratoId: contrato.id, competencia: "2026-02" })).id).toBe(a.id);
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
  await expect(s.fecharLocacao(e, { contratoId: contrato.id, competencia: "2026-02" })).rejects.toThrow();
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
