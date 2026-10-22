import { describe, expect, it } from "vitest";
import { baseLegalAceita, possuiBaseVigente, type RegistroConsentimento } from "./consentimentos.ts";

const agora = new Date("2026-10-21T12:00:00Z");
const ontem = new Date("2026-10-20T12:00:00Z");

describe("consentimentos", () => {
  it("compartilhamento no grupo e Open Finance só aceitam consentimento", () => {
    expect(baseLegalAceita("compartilhamento_grupo", "legitimo_interesse")).toBe(false);
    expect(baseLegalAceita("open_finance", "consentimento")).toBe(true);
    expect(baseLegalAceita("marketing_proprio", "legitimo_interesse")).toBe(true);
    // Lembrete de revisão da receita usa dado de saúde: nunca por legítimo interesse.
    expect(baseLegalAceita("lembrete_saude_visual", "legitimo_interesse")).toBe(false);
    expect(baseLegalAceita("lembrete_saude_visual", "consentimento")).toBe(true);
  });

  it("considera revogação", () => {
    const registros: RegistroConsentimento[] = [
      {
        pessoaId: "p1",
        finalidade: "compartilhamento_grupo",
        baseLegal: "consentimento",
        concedidoEm: ontem,
        revogadoEm: null,
      },
      {
        pessoaId: "p2",
        finalidade: "compartilhamento_grupo",
        baseLegal: "consentimento",
        concedidoEm: ontem,
        revogadoEm: agora,
      },
    ];
    expect(possuiBaseVigente(registros, "p1", "compartilhamento_grupo", agora)).toBe(true);
    expect(possuiBaseVigente(registros, "p2", "compartilhamento_grupo", agora)).toBe(false);
    expect(possuiBaseVigente(registros, "p1", "open_finance", agora)).toBe(false);
  });

  it("ignora registro com base legal inválida para a finalidade", () => {
    const registros: RegistroConsentimento[] = [
      {
        pessoaId: "p1",
        finalidade: "compartilhamento_grupo",
        baseLegal: "legitimo_interesse",
        concedidoEm: ontem,
        revogadoEm: null,
      },
    ];
    expect(possuiBaseVigente(registros, "p1", "compartilhamento_grupo", agora)).toBe(false);
  });
});
