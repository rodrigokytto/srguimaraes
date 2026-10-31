import { RegistrosMemoria } from "@plataforma/db";
import { describe, expect, it } from "vitest";
import { AcoesComerciais } from "./acoes-comerciais.ts";

const tenant = "00000000-0000-4000-8000-000000000001";
const empresa = "00000000-0000-4000-8000-000000000011";
const outra = "00000000-0000-4000-8000-000000000012";
const ator = "00000000-0000-4000-8000-000000000021";
const base = {
  origem: "imobiliaria" as const,
  referenciaId: "lead-001",
  classe: "primeiro_contato" as const,
  responsavelId: ator,
  pessoaId: null,
  criadaEm: "2026-10-22T12:00:00.000Z",
  versaoOrigem: "v1",
};
function montar() {
  let data = new Date("2026-10-22T12:06:00Z");
  return {
    motor: new AcoesComerciais(new RegistrosMemoria(), () => data),
    avancar: (d: string) => {
      data = new Date(d);
    },
  };
}
describe("Ações comerciais da onda A", () => {
  it("prioriza por regra verificável, limita a dez por vendedor e preserva idempotência", async () => {
    const { motor } = montar();
    const entradas = Array.from({ length: 12 }, (_, i) => ({ ...base, referenciaId: `lead-${i}` }));
    await motor.sincronizar(tenant, empresa, "imobiliaria", entradas);
    await motor.sincronizar(tenant, empresa, "imobiliaria", entradas);
    const r = await motor.painel(tenant, empresa, { responsavelId: ator });
    expect(r.totalElegiveis).toBe(12);
    expect(r.acoes).toHaveLength(10);
    expect(r.acoes[0]?.motivos).toHaveLength(3);
    expect(r.acoes[0]?.atrasada).toBe(true);
    expect(r.acoes[0]?.versao).toBe(1);
    expect(r.modelo).toBe("regras-comerciais-v1");
    expect(r.enviosAutomaticos).toBe(false);
  });
  it("isola tenant/empresa e invalida somente o snapshot da origem consultada", async () => {
    const { motor } = montar();
    await motor.sincronizar(tenant, empresa, "imobiliaria", [base]);
    await motor.sincronizar(tenant, outra, "imobiliaria", [base]);
    await motor.sincronizar(tenant, empresa, "otica", [
      { ...base, origem: "otica", referenciaId: "compra-1", classe: "recompra" },
    ]);
    await motor.sincronizar(tenant, empresa, "imobiliaria", []);
    expect((await motor.painel(tenant, empresa)).acoes.map((a) => a.origem)).toEqual(["otica"]);
    expect((await motor.painel(tenant, outra)).totalElegiveis).toBe(1);
    expect((await motor.painel(outra, empresa)).totalElegiveis).toBe(0);
  });
  it("comandos são auditados, idempotentes e não concluem ação desatualizada", async () => {
    const { motor, avancar } = montar();
    await motor.sincronizar(tenant, empresa, "imobiliaria", [base]);
    const a = (await motor.painel(tenant, empresa)).acoes[0]!;
    const cmd = {
      id: a.id,
      versao: a.versao,
      chave: "comando-001",
      acao: "adiar" as const,
      ate: "2026-10-23T12:00:00Z",
    };
    const adiada = await motor.comandar(tenant, empresa, ator, cmd);
    expect(adiada.versao).toBe(2);
    expect(await motor.comandar(tenant, empresa, ator, cmd)).toEqual(adiada);
    expect((await motor.painel(tenant, empresa)).acoes).toHaveLength(0);
    avancar("2026-10-23T12:01:00Z");
    expect((await motor.painel(tenant, empresa)).acoes).toHaveLength(1);
    await expect(
      motor.comandar(tenant, empresa, ator, { ...cmd, chave: "comando-002", acao: "concluir", versao: 1 }),
    ).rejects.toThrow("atualizada");
    await motor.comandar(tenant, empresa, ator, { id: a.id, versao: 2, chave: "comando-003", acao: "concluir" });
    await motor.sincronizar(tenant, empresa, "imobiliaria", [base]);
    expect((await motor.painel(tenant, empresa)).acoes).toHaveLength(0);
    expect((await motor.painel(tenant, empresa)).metricas.concluidas).toBe(1);
  });
  it("impede decisão de outro vendedor e permite gestão explícita da equipe", async () => {
    const { motor } = montar();
    await motor.sincronizar(tenant, empresa, "imobiliaria", [base]);
    const a = (await motor.painel(tenant, empresa)).acoes[0]!;
    const cmd = { id: a.id, versao: 1, chave: "gestao-001", acao: "concluir" as const };
    await expect(motor.comandar(tenant, empresa, outra, cmd)).rejects.toThrow("outro responsável");
    const resultado = await motor.comandar(tenant, empresa, outra, cmd, { gerenciarEquipe: true });
    expect(resultado.estado).toBe("concluida");
    await expect(
      motor.comandar(tenant, empresa, outra, { ...cmd, acao: "descartar" }, { gerenciarEquipe: true }),
    ).rejects.toThrow("Chave já usada");
  });
  it("permite pausar por empresa sem perder histórico nem afetar outra empresa", async () => {
    const { motor } = montar();
    await motor.sincronizar(tenant, empresa, "imobiliaria", [base]);
    await motor.sincronizar(tenant, outra, "imobiliaria", [base]);
    await motor.configurar(tenant, empresa, ator, false);
    expect((await motor.painel(tenant, empresa)).ativa).toBe(false);
    expect((await motor.painel(tenant, empresa)).acoes).toEqual([]);
    expect((await motor.painel(tenant, outra)).acoes).toHaveLength(1);
    await motor.sincronizar(tenant, empresa, "imobiliaria", []);
    await motor.configurar(tenant, empresa, ator, true);
    expect((await motor.painel(tenant, empresa)).acoes).toHaveLength(1);
    expect((await motor.painel(tenant, empresa)).metricas.total).toBe(1);
  });

  it("não aceita contatos, receita ou texto clínico no contrato de origem", async () => {
    const { motor } = montar();
    await expect(
      motor.sincronizar(tenant, empresa, "imobiliaria", [{ ...base, telefone: "contato-invalido" } as typeof base]),
    ).rejects.toThrow();
    await expect(
      motor.sincronizar(tenant, empresa, "otica", [
        { ...base, origem: "otica", classe: "recompra", validadeReceita: "2026-10-22" } as unknown as typeof base,
      ]),
    ).rejects.toThrow();
    expect((await motor.painel(tenant, empresa)).totalElegiveis).toBe(0);
  });
});

it("distribuição configurada respeita prazo, pausa, carga e preserva atribuição na reconciliação", async () => {
  const { motor, avancar } = montar();
  const segundo = "00000000-0000-4000-8000-000000000099";
  await motor.sincronizar(tenant, empresa, "imobiliaria", [{ ...base, responsavelId: null }]);
  expect((await motor.distribuir(tenant, empresa, [ator, segundo], ["imobiliaria"])).atribuidas).toBe(0);
  await motor.configurarDistribuicao(tenant, empresa, ator, {
    ativa: true,
    participantes: [ator, segundo],
    minutos: 5,
  });
  expect((await motor.distribuir(tenant, empresa, [ator, segundo], ["imobiliaria"])).atribuidas).toBe(1);
  const a = (await motor.painel(tenant, empresa)).acoes[0]!;
  expect(a.responsavelId).toBeTruthy();
  await motor.sincronizar(tenant, empresa, "imobiliaria", [{ ...base, responsavelId: null }]);
  expect((await motor.painel(tenant, empresa)).acoes[0]?.responsavelId).toBe(a.responsavelId);
  expect((await motor.distribuir(tenant, empresa, [ator, segundo], ["imobiliaria"])).atribuidas).toBe(0);
  avancar("2026-10-22T12:20:00Z");
  expect((await motor.distribuir(tenant, empresa, [ator, segundo], ["imobiliaria"])).atribuidas).toBe(1);
  expect((await motor.painel(tenant, empresa)).acoes[0]?.responsavelId).not.toBe(a.responsavelId);
  await motor.configurar(tenant, empresa, ator, false);
  expect((await motor.distribuir(tenant, empresa, [ator, segundo], ["imobiliaria"])).atribuidas).toBe(0);
});

it("gestor atribui tarefa de qualidade com versão e chave idempotente sem a reconciliação desfazer", async () => {
  const { motor } = montar();
  const entrada = { ...base, classe: "revisar_cadastro" as const, responsavelId: null };
  await motor.sincronizar(tenant, empresa, "imobiliaria", [entrada]);
  const a = (await motor.painel(tenant, empresa)).acoes[0]!,
    chave = crypto.randomUUID();
  const r = await motor.atribuir(tenant, empresa, ator, a.id, a.versao, ator, chave);
  expect(r.responsavelId).toBe(ator);
  expect((await motor.atribuir(tenant, empresa, ator, a.id, a.versao, ator, chave)).versao).toBe(r.versao);
  await expect(motor.atribuir(tenant, empresa, ator, a.id, a.versao, ator, crypto.randomUUID())).rejects.toThrow();
  await motor.sincronizar(tenant, empresa, "imobiliaria", [entrada]);
  expect((await motor.painel(tenant, empresa)).acoes[0]?.responsavelId).toBe(ator);
});
