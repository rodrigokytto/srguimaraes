import { execFileSync } from "node:child_process";
import { X509Certificate } from "node:crypto";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { RAIZES_ICP_DOCUMENTAIS } from "./raizes-icp.ts";
import { type CertificadoCarregado, certificadoPermiteAssinar } from "./selo-icp.ts";

const RAIZES_DOCUMENTOS = new Set<string>(RAIZES_ICP_DOCUMENTAIS.map((r) => r.sha256));
const ANCORAS = RAIZES_ICP_DOCUMENTAIS.map((r) => {
  const cert = new X509Certificate(r.pem);
  if (cert.fingerprint256.replaceAll(":", "") !== r.sha256) throw Error("Raiz pública ICP adulterada.");
  return cert;
});

/** Verifica assinaturas, prazo, restrições de CA e raiz fixada. Não consulta revogação. */
export function verificarCadeiaIcp(c: CertificadoCarregado, agora = new Date()): boolean {
  if (!certificadoPermiteAssinar(c.certificado)) return false;
  try {
    const certificados = [c.certificado, ...c.cadeia, ...ANCORAS];
    let atual = certificados[0]!;
    const visitados = new Set<string>();
    for (let nivel = 0; nivel < 10; nivel++) {
      const hash = atual.fingerprint256.replaceAll(":", "");
      if (visitados.has(hash)) return false;
      visitados.add(hash);
      if (agora.getTime() < Date.parse(atual.validFrom) || agora.getTime() > Date.parse(atual.validTo)) return false;
      if (RAIZES_DOCUMENTOS.has(hash))
        return (
          atual.ca &&
          atual.checkIssued(atual) &&
          atual.verify(atual.publicKey) &&
          conferirCadeiaCriptografica(c, atual, agora)
        );
      const emissor = certificados.find((cert) => cert.ca && atual.checkIssued(cert) && atual.verify(cert.publicKey));
      if (!emissor) return false;
      atual = emissor;
    }
    return false;
  } catch {
    return false;
  }
}

/** A raiz deve ter sido selecionada pela lista fixa; OpenSSL confere também restrições do caminho. */
export function conferirCadeiaCriptografica(c: CertificadoCarregado, raiz: X509Certificate, agora: Date): boolean {
  if (c.certificado.ca) return false;
  const dir = mkdtempSync(join(tmpdir(), "cadeia-publica-"));
  try {
    const leaf = join(dir, "titular.pem"),
      trust = join(dir, "raiz.pem"),
      cadeia = join(dir, "intermediarias.pem");
    writeFileSync(leaf, c.certificado.toString(), { mode: 0o600 });
    writeFileSync(trust, raiz.toString(), { mode: 0o600 });
    const args = [
      "verify",
      "-purpose",
      "any",
      "-auth_level",
      "2",
      "-attime",
      String(Math.floor(agora.getTime() / 1000)),
      "-CAfile",
      trust,
      "-no-CApath",
      "-no-CAstore",
    ];
    const intermediarias = c.cadeia.filter((cert) => !cert.raw.equals(raiz.raw));
    if (intermediarias.length) {
      writeFileSync(cadeia, intermediarias.map((cert) => cert.toString()).join("\n"), { mode: 0o600 });
      args.push("-untrusted", cadeia);
    }
    execFileSync("openssl", [...args, leaf], { stdio: ["pipe", "pipe", "pipe"], timeout: 5000, maxBuffer: 65536 });
    return true;
  } catch {
    return false;
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}
