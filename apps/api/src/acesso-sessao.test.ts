import { describe, expect, it } from "vitest";
import { emitirToken, lerToken, precisaRenovar, renovarToken, type Sessao, senhaConfere } from "./acesso.ts";

describe("Autenticação e Sessão Estável (acesso.ts)", () => {
  const sessaoBase: Omit<Sessao, "expiraEm"> = {
    tenantId: "00000000-0000-4000-8000-000000000001",
    usuarioId: "usr-admin-1",
    permissoes: ["*"],
    site: "guimaraes",
    versaoUsuario: 1,
  };

  it("emite token com validade contínua de 30 dias (720 horas)", () => {
    const agora = 1_700_000_000_000;
    const { token, expiraEm } = emitirToken(sessaoBase, agora);
    expect(token).toBeDefined();
    expect(typeof token).toBe("string");
    expect(token.split(".")).toHaveLength(2);
    // 30 dias = 30 * 24 * 3600 * 1000 = 2_592_000_000 ms
    expect(expiraEm).toBe(agora + 30 * 24 * 3600 * 1000);
  });

  it("lê e decodifica o token com assinatura HMAC válida", () => {
    const agora = 1_700_000_000_000;
    const { token } = emitirToken(sessaoBase, agora);
    const lida = lerToken(`Bearer ${token}`, agora + 1000);
    expect(lida).not.toBeNull();
    expect(lida?.tenantId).toBe(sessaoBase.tenantId);
    expect(lida?.usuarioId).toBe(sessaoBase.usuarioId);
    expect(lida?.site).toBe("guimaraes");
    expect(lida?.versaoUsuario).toBe(1);
    expect(lida?.permissoes).toEqual(["*"]);
  });

  it("rejeita token adulterado ou com assinatura incorreta", () => {
    const agora = 1_700_000_000_000;
    const { token } = emitirToken(sessaoBase, agora);
    const [corpo] = token.split(".");
    const adulterado = `${corpo}.assinatura-invalida`;
    expect(lerToken(`Bearer ${adulterado}`, agora)).toBeNull();
  });

  it("rejeita token verdadeiramente expirado após 30 dias", () => {
    const agora = 1_700_000_000_000;
    const { token, expiraEm } = emitirToken(sessaoBase, agora);
    // 1ms após o prazo de 30 dias
    expect(lerToken(`Bearer ${token}`, expiraEm + 1)).toBeNull();
  });

  it("identifica necessidade de renovação por janela deslizante (sliding window)", () => {
    const agora = 1_700_000_000_000;
    const { token } = emitirToken(sessaoBase, agora);
    const sessaoRecemCriada = lerToken(`Bearer ${token}`, agora)!;
    expect(precisaRenovar(sessaoRecemCriada, agora)).toBe(false);

    // Após 10 dias de uso (mais de 30% do tempo transcorrido)
    const dezDiasDepois = agora + 10 * 24 * 3600 * 1000;
    expect(precisaRenovar(sessaoRecemCriada, dezDiasDepois)).toBe(true);
  });

  it("renova token estendendo o prazo sem deslogar", () => {
    const agora = 1_700_000_000_000;
    const { token } = emitirToken(sessaoBase, agora);
    const sessaoOriginal = lerToken(`Bearer ${token}`, agora)!;

    const dezDiasDepois = agora + 10 * 24 * 3600 * 1000;
    const renovado = renovarToken(sessaoOriginal, dezDiasDepois);
    expect(renovado.token).toBeDefined();
    expect(renovado.expiraEm).toBe(dezDiasDepois + 30 * 24 * 3600 * 1000);

    const sessaoRenovada = lerToken(`Bearer ${renovado.token}`, dezDiasDepois);
    expect(sessaoRenovada).not.toBeNull();
    expect(sessaoRenovada?.usuarioId).toBe(sessaoBase.usuarioId);
  });

  it("tolera token sem versaoUsuario definida para compatibilidade com versões anteriores", () => {
    const agora = 1_700_000_000_000;
    const sessaoSemVersao: Omit<Sessao, "expiraEm"> = {
      tenantId: "00000000-0000-4000-8000-000000000001",
      usuarioId: "usr-legado",
      permissoes: ["imoveis.ler"],
      site: "guimaraes",
    };
    const { token } = emitirToken(sessaoSemVersao, agora);
    const lida = lerToken(`Bearer ${token}`, agora);
    expect(lida).not.toBeNull();
    expect(lida?.usuarioId).toBe("usr-legado");
  });

  it("valida senha de forma segura com tempo constante (timingSafeEqual)", () => {
    expect(senhaConfere("senha-correta", "senha-correta")).toBe(true);
    expect(senhaConfere("senha-errada", "senha-correta")).toBe(false);
  });
});
