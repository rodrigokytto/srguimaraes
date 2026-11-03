import { RegistrosMemoria } from "@plataforma/db";
import { PDFDocument } from "pdf-lib";
import { describe, expect, it } from "vitest";
import { ArmazenamentoMemoria } from "./adaptadores.ts";
import { resumir, ServicoDocumentos } from "./servico.ts";

const T = "00000000-0000-4000-8000-000000000001",
  P = "00000000-0000-4000-8000-000000000002";
const agora = new Date("2026-10-29T15:00:00Z");
const coleta = () => ({
  origem: "camera" as const,
  localizacao: { latitude: 0, longitude: 0, precisaoMetros: 20, obtidaEm: agora.toISOString() },
});
async function arquivo() {
  const p = await PDFDocument.create();
  p.addPage();
  return p.save();
}
describe("documento coletado", () => {
  it("mantém local e horário na versão privada, sem divulgar coordenadas no resumo", async () => {
    const s = new ServicoDocumentos({
      repositorio: new RegistrosMemoria(),
      armazenamento: new ArmazenamentoMemoria(),
      agora: () => agora,
    });
    const r = await s.enviar(
      T,
      "equipe",
      { pessoaId: P, tipo: "outros", nomeArquivo: "documento-ficticio.pdf", mime: "application/pdf", coleta: coleta() },
      await arquivo(),
    );
    expect(r.documento.versoes[0]?.coleta?.localizacao.latitude).toBe(0);
    expect(r.documento.versoes[0]?.verificacaoTecnica).toEqual({ tipo: "pdf", paginas: 1 });
    expect(r.documento.versoes[0]?.sha256).toMatch(/^[a-f0-9]{64}$/);
    const resumo = resumir(r.documento);
    expect(resumo.coletaRegistrada).toBe(true);
    expect(resumo).not.toHaveProperty("coleta");
    expect(resumo.autenticidade).toBe("nao_verificada");
    expect(resumo.aptoUsoDecisivo).toBe(false);
  });
  it("recusa arquivo danificado e GPS inválido antes de gravar", async () => {
    const a = new ArmazenamentoMemoria(),
      s = new ServicoDocumentos({ repositorio: new RegistrosMemoria(), armazenamento: a, agora: () => agora });
    const entrada = {
      pessoaId: P,
      tipo: "outros" as const,
      nomeArquivo: "ficticio.pdf",
      mime: "application/pdf" as const,
      coleta: coleta(),
    };
    await expect(s.enviar(T, "equipe", entrada, Buffer.from("%PDF-1.4\ninválido\n%%EOF"))).rejects.toThrow(
      "Coleta recusada",
    );
    await expect(
      s.enviar(
        T,
        "equipe",
        { ...entrada, coleta: { ...coleta(), localizacao: { ...coleta().localizacao, latitude: 91 } } },
        await arquivo(),
      ),
    ).rejects.toThrow("Coleta recusada");
    expect(a.quantidade).toBe(0);
  });
});
