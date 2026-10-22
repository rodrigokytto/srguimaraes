import { describe, expect, it } from "vitest";
import {
  baseLegalAceita,
  possuiBaseVigente,
  type RegistroConsentimento,
  resolverConsentimentos,
} from "./consentimentos.ts";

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

it("decisão unificada respeita revogação em qualquer origem e não herda marketing de outra empresa", () => {
  const agora = new Date("2026-10-22T12:00:00Z");
  const concedido = {
    pessoaId: "pessoa",
    finalidade: "marketing_proprio" as const,
    baseLegal: "consentimento" as const,
    concedidoEm: new Date("2026-10-21T12:00:00Z"),
    revogadoEm: null,
    empresaId: "empresa-a",
  };
  expect(resolverConsentimentos([concedido], [], "pessoa", "marketing_proprio", "empresa-a", agora).permitido).toBe(
    true,
  );
  expect(resolverConsentimentos([concedido], [], "pessoa", "marketing_proprio", "empresa-b", agora).permitido).toBe(
    false,
  );
  const revogado = {
    empresaId: "empresa-a",
    finalidade: "marketing_proprio",
    situacao: "revogado" as const,
    em: "2026-10-22T10:00:00Z",
    baseLegal: "consentimento",
  };
  expect(
    resolverConsentimentos([concedido], [revogado], "pessoa", "marketing_proprio", "empresa-a", agora).permitido,
  ).toBe(false);
  expect(
    resolverConsentimentos(
      [{ ...concedido, revogadoEm: new Date("2026-10-22T11:00:00Z") }],
      [{ ...revogado, situacao: "concedido" }],
      "pessoa",
      "marketing_proprio",
      "empresa-a",
      agora,
    ).permitido,
  ).toBe(false);
});
