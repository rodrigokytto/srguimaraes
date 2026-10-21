import { describe, expect, it } from "vitest";
import { exigeConsentimentoGrupo, respeitaLimiteContato, type ContatoAtivo } from "./regras.ts";

const agora = new Date("2026-10-21T12:00:00Z");
const diasAtras = (d: number) => new Date(agora.getTime() - d * 86_400_000);

describe("limite de contato do grupo", () => {
  it("permite quando não há histórico", () => {
    expect(respeitaLimiteContato([], "p1", agora).permitido).toBe(true);
  });

  it("bloqueia contato antes do intervalo mínimo, mesmo vindo de outra empresa", () => {
    const historico: ContatoAtivo[] = [{ pessoaId: "p1", empresaId: "otica", ocorridaEm: diasAtras(1) }];
    const r = respeitaLimiteContato(historico, "p1", agora);
    expect(r.permitido).toBe(false);
    expect(r.liberadoEm).toEqual(new Date(diasAtras(1).getTime() + 48 * 3_600_000));
  });

  it("bloqueia ao atingir o máximo no período", () => {
    const historico: ContatoAtivo[] = [3, 10, 17, 24].map((d, i) => ({
      pessoaId: "p1",
      empresaId: ["imobiliaria", "otica", "construtora", "otica"][i]!,
      ocorridaEm: diasAtras(d),
    }));
    const r = respeitaLimiteContato(historico, "p1", agora);
    expect(r.permitido).toBe(false);
    expect(r.liberadoEm).toEqual(new Date(diasAtras(24).getTime() + 30 * 86_400_000));
  });

  it("não mistura pessoas", () => {
    const historico: ContatoAtivo[] = [{ pessoaId: "p2", empresaId: "otica", ocorridaEm: diasAtras(0.5) }];
    expect(respeitaLimiteContato(historico, "p1", agora).permitido).toBe(true);
  });
});

describe("oferta cruzada", () => {
  it("exige consentimento só quando a empresa da oferta não tem vínculo com o cliente", () => {
    expect(exigeConsentimentoGrupo("imobiliaria", ["otica"])).toBe(true);
    expect(exigeConsentimentoGrupo("otica", ["otica"])).toBe(false);
  });
});
