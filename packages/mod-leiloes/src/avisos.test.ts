import { describe, expect, it } from "vitest";
import { enderecoInterno, entradaAvisos, regrasAlertasEquipe } from "./avisos.ts";

const base = { emails: [], whatsapp: [], smtp: null, waha: null };
const waha = (url: string) => entradaAvisos.safeParse({ ...base, waha: { url, sessao: "default" } }).success;

describe("avisos à equipe: destino nunca é a rede interna", () => {
  it("aceita servidor WAHA público em HTTPS", () => {
    expect(waha("https://waha.exemplo.com.br")).toBe(true);
    expect(waha("https://8.8.8.8")).toBe(true);
  });

  it.each([
    "https://localhost:3000",
    "https://127.0.0.1",
    "https://127.1",
    "https://2130706433",
    "https://10.1.2.3",
    "https://172.20.0.1",
    "https://192.168.0.10",
    "https://169.254.169.254",
    "https://100.70.0.1",
    "https://[::1]",
    "https://[fd00::1]",
    "https://[::ffff:127.0.0.1]",
    "https://metadata.google.internal",
    "https://servidor.local",
  ])("recusa WAHA em %s", (url) => {
    expect(waha(url)).toBe(false);
  });

  it("recusa SMTP interno, inclusive em forma abreviada, e aceita SMTP público", () => {
    const smtp = (host: string) =>
      entradaAvisos.safeParse({
        ...base,
        smtp: { host, porta: 465, usuario: "avisos", remetente: "avisos@exemplo.com.br" },
      }).success;
    expect(smtp("smtp.exemplo.com.br")).toBe(true);
    expect(smtp("localhost")).toBe(false);
    expect(smtp("10.0.0.5")).toBe(false);
    expect(smtp("127.1")).toBe(false);
    expect(smtp("2130706433")).toBe(false);
  });

  it("classifica nomes e endereços", () => {
    expect(enderecoInterno("waha.exemplo.com.br")).toBe(false);
    expect(enderecoInterno("LOCALHOST.")).toBe(true);
    expect(enderecoInterno("172.32.0.1")).toBe(false);
    expect(enderecoInterno("0x7f.1")).toBe(true);
  });

  it("aceita regras de alertas operacionais tipadas e recusa número ou texto livres", () => {
    const valido = regrasAlertasEquipe.safeParse({
      certificadoA1: { ativo: true, diasAntecedencia: 25 },
      indicesConstrucao: { ativo: true, limiarVariacaoPct: 0.8 },
      pedidosLgpd: { ativo: true, diasPrazoAlerta: 10 },
    });
    expect(valido.success).toBe(true);

    const comNumeroLivre = regrasAlertasEquipe.safeParse({
      certificadoA1: { ativo: true, diasAntecedencia: 25 },
      telefoneDestino: "5565999990000",
    });
    expect(comNumeroLivre.success).toBe(false);

    const comTextoLivre = regrasAlertasEquipe.safeParse({
      pedidosLgpd: { ativo: true, diasPrazoAlerta: 10 },
      mensagemLivre: "Texto arbitrário",
    });
    expect(comTextoLivre.success).toBe(false);
  });
});
