import { execFileSync } from "node:child_process";
import type { X509Certificate } from "node:crypto";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import type { CertificadoCarregado } from "./selo-icp.ts";

// Impressões SHA-256 publicadas pelo ITI no relatório WebTrust 2023, anexo A.
// https://www.gov.br/iti/pt-br/assuntos/comite-gestor/extratos-de-auditoria/iti-2023-webtrust-for-ca-ar-ma-assinado.pdf
// Somente raízes de assinatura de documentos. Raízes SSL/código e revogadas não entram.
const RAIZES_DOCUMENTOS = new Set([
  "F0C15AFD258FB674E7A96E1A50FF873149364B9EC70D4D93C7A9F1EB6060D020",
  "CAA53FC6091C6951887C976E378F6EF89AA6377C55D97B6475422B71ED7E9B17",
  "3BDB9B509352F1D3D71C2BF64D9A38A4E6CEBDA27809D77F7AC476CBDE6E314A",
  "5657E70580EB678983F3ED7DFCE091D84CAE6549389A47FCCDA8D0E4DC2CF576",
]);

/** Verifica assinaturas, prazo, restrições de CA e raiz fixada. Não consulta revogação. */
export function verificarCadeiaIcp(c: CertificadoCarregado, agora = new Date()): boolean {
  try {
    const certificados = [c.certificado, ...c.cadeia];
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
