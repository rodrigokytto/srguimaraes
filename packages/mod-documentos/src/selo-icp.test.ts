import { execFileSync } from "node:child_process";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { PDFDocument } from "pdf-lib";
import { describe, expect, it } from "vitest";
import { carregarCertificado, gerarCertificadoTeste, selarPdf } from "./selo-icp.ts";

describe("selo criptográfico independente do node-forge", () => {
  it("gera CAdES verificável e detecta alteração nos bytes cobertos", async () => {
    const agora = new Date("2026-10-29T15:00:00Z"),
      senha = "senha-ficticia-local";
    const cert = carregarCertificado(gerarCertificadoTeste("Empresa fictícia", senha, agora), senha, agora);
    const doc = await PDFDocument.create();
    doc.addPage();
    const pdf = Buffer.from(
      await selarPdf(await doc.save(), cert, {
        motivo: "Homologação fictícia",
        local: "Teste local",
        contato: "teste@example.invalid",
        quando: agora,
      }),
    );
    const faixa = /\/ByteRange\s*\[\s*0\s+(\d+)\s+(\d+)\s+(\d+)\s*\]/.exec(pdf.toString("latin1"));
    expect(faixa).toBeTruthy();
    const fim1 = Number(faixa![1]),
      inicio2 = Number(faixa![2]),
      tamanho2 = Number(faixa![3]);
    expect(inicio2 + tamanho2).toBe(pdf.length);
    const conteudo = Buffer.concat([pdf.subarray(0, fim1), pdf.subarray(inicio2)]);
    const cms = Buffer.from(
      pdf
        .subarray(fim1, inicio2)
        .toString("ascii")
        .replace(/[<>\s]/g, ""),
      "hex",
    );
    const dir = mkdtempSync(join(tmpdir(), "cms-ficticio-"));
    try {
      const assinatura = join(dir, "assinatura.der"),
        arquivo = join(dir, "conteudo.bin");
      writeFileSync(assinatura, cms, { mode: 0o600 });
      writeFileSync(arquivo, conteudo, { mode: 0o600 });
      const args = ["cms", "-verify", "-binary", "-inform", "DER", "-in", assinatura, "-content", arquivo, "-noverify"];
      const verificado = execFileSync("openssl", args, { stdio: ["pipe", "pipe", "pipe"], maxBuffer: 1024 * 1024 });
      expect(verificado.equals(conteudo)).toBe(true);
      const estrutura = execFileSync("openssl", ["cms", "-cmsout", "-print", "-inform", "DER", "-in", assinatura], {
        encoding: "utf8",
        stdio: ["pipe", "pipe", "pipe"],
      });
      expect(estrutura).toContain("id-smime-aa-signingCertificateV2");
      const adulterado = Buffer.from(conteudo);
      adulterado[10] = adulterado[10]! ^ 1;
      writeFileSync(arquivo, adulterado, { mode: 0o600 });
      expect(() => execFileSync("openssl", args, { stdio: ["pipe", "pipe", "pipe"] })).toThrow();
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });
});
