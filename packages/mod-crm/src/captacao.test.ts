import { describe, expect, it } from "vitest";
import { checklistCaptacao, prepararMinuta } from "./captacao.ts";
import { fichaClienteSchema } from "./ficha-cliente.ts";

const dados = () =>
  fichaClienteSchema.parse({
    objetivo: "locar",
    responsavelId: "equipe",
    proximaAcao: "Conferir",
    prazoAcao: "2026-11-01T12:00:00Z",
    captacao: {},
  });
describe("modelos de captação", () => {
  it("aceita fichas antigas e mostra campos faltantes em vez de preenchê-los", () => {
    const d = dados();
    expect(checklistCaptacao(d).faltantes).toContain("CPF do proprietário");
    expect(() => prepararMinuta(d, "Casa Nova", 1)).toThrow("Complete");
  });
  it("prepara minuta da versão exata sem considerar assinatura ou guardar banco", () => {
    const d = dados();
    Object.assign(d.captacao!, {
      proprietarioNome: "Pessoa fictícia",
      proprietarioCpf: "00000000000",
      proprietarioRg: "RG fictício",
      enderecoPrivado: "Endereço fictício",
      valorPretendido: 1500,
      comissaoInicial: 100,
      taxaAdministracao: 10,
      taxaRenovacao: 5,
      qualificacaoIntermediadora: "Empresa fictícia",
      textoPrivacidade: "Texto fictício revisado",
      autorizacaoModeloRevisado: true,
    });
    const r = prepararMinuta(d, "Casa Nova", 3);
    expect(r.versao).toBe(3);
    expect(r.assinada).toBe(false);
    expect(r.paragrafos.join(" ")).toContain("1.500,00");
    expect(r.paragrafos.join(" ")).toContain("100%");
    expect(r.titulo).toContain("LOCAÇÃO");
  });
  it("distingue venda e locação, não aceita porcentagem fora do limite nem banco no CRM", () => {
    const d = dados();
    expect(fichaClienteSchema.safeParse({ ...d, captacao: { comissaoVenda: 101 } }).success).toBe(false);
    expect(fichaClienteSchema.safeParse({ ...d, captacao: { banco: "Não guardar aqui" } }).success).toBe(false);
    expect(checklistCaptacao({ ...d, objetivo: "vender" }).faltantes).not.toContain("Taxa mensal de administração");
  });
});
