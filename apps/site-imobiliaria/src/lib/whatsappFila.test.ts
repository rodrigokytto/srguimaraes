import { describe, expect, it } from "vitest";
import { gerarRotaAtendimentoResolve } from "./whatsappFila";

describe("gerarRotaAtendimentoResolve", () => {
  it("mantém a empresa Resolve e leva o identificador opaco da conversa", () => {
    expect(gerarRotaAtendimentoResolve("conv-resolve-7")).toBe(
      "/plataforma/whatsapp-fila?empresa=resolve&osId=conv-resolve-7",
    );
  });

  it("não coloca telefone na URL mesmo quando recebido por engano", () => {
    const rota = gerarRotaAtendimentoResolve("+55 (65) 99999-0000");

    expect(rota).toBe("/plataforma/whatsapp-fila?empresa=resolve");
    expect(rota).not.toContain("99999");
  });
});
