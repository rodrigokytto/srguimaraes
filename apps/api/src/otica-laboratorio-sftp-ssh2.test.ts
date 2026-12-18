/**
 * Cliente SFTP real (ssh2) contra um servidor SSH local de teste: confere o fingerprint de verdade
 * (chave do host gerada na hora) e a recusa quando o servidor apresenta outra chave.
 */
import type { AddressInfo } from "node:net";
import { Server, utils } from "ssh2";
import { afterEach, describe, expect, it } from "vitest";
import { conectarSsh2, criarEnvioSftp, fingerprintSha256 } from "./otica-laboratorio-sftp.ts";

const { STATUS_CODE } = utils.sftp;

function chaveHost() {
  // O runner do GitHub usa OpenSSL com perfil FIPS, onde o ed25519 não é gerado; nesse caso usa RSA 2048.
  for (const tipo of ["ed25519", "rsa"] as const) {
    try {
      const par = tipo === "rsa" ? utils.generateKeyPairSync(tipo, { bits: 2048 }) : utils.generateKeyPairSync(tipo);
      const publica = utils.parseKey(par.public);
      if (!(publica instanceof Error)) {
        return { privada: par.private, fingerprint: fingerprintSha256(publica.getPublicSSH()) };
      }
    } catch {
      /* tenta o próximo tipo */
    }
  }
  throw new Error("Não foi possível gerar a chave de host de teste (nem ed25519 nem RSA).");
}

function servidorSsh(privada: string, gravados: Map<string, string>) {
  const srv = new Server({ hostKeys: [privada] }, (cliente) => {
    cliente.on("authentication", (ctx) => {
      if (ctx.method === "password" && ctx.username === "loja" && ctx.password === "senha-certa") ctx.accept();
      else ctx.reject(["password"]);
    });
    cliente.on("ready", () => {
      cliente.on("session", (aceitar) => {
        const sessao = aceitar();
        sessao.on("sftp", (aceitarSftp) => {
          const sftp = aceitarSftp();
          const abertos = new Map<string, { caminho: string; partes: Buffer[] }>();
          let n = 0;
          sftp.on("OPEN", (req, caminho) => {
            const h = Buffer.from(String(n++));
            abertos.set(h.toString(), { caminho, partes: [] });
            sftp.handle(req, h);
          });
          sftp.on("WRITE", (req, h, _offset, dados) => {
            abertos.get(h.toString())?.partes.push(Buffer.from(dados));
            sftp.status(req, STATUS_CODE.OK);
          });
          sftp.on("FSETSTAT", (req) => sftp.status(req, STATUS_CODE.OK));
          sftp.on("CLOSE", (req, h) => {
            const a = abertos.get(h.toString());
            if (a) gravados.set(a.caminho, Buffer.concat(a.partes).toString("utf8"));
            sftp.status(req, STATUS_CODE.OK);
          });
        });
      });
    });
    cliente.on("error", () => {});
  });
  return new Promise<Server>((ok) => srv.listen(0, "127.0.0.1", () => ok(srv)));
}

describe("SFTP real (ssh2) com fingerprint da chave do servidor", () => {
  let srv: Server | null = null;
  afterEach(() => {
    srv?.close();
    srv = null;
  });

  it("envia quando o fingerprint confere e recusa quando o servidor apresenta outra chave", async () => {
    const certa = chaveHost();
    const gravados = new Map<string, string>();
    srv = await servidorSsh(certa.privada, gravados);
    const porta = (srv.address() as AddressInfo).port;
    const enviar = criarEnvioSftp({ conectar: conectarSsh2, permitirRedeInterna: true, timeoutMs: 5000 });
    const destino = {
      endereco: "127.0.0.1",
      porta,
      pasta: "pedidos",
      usuario: "loja",
      segredo: "senha-certa",
      chavePrivada: null,
    };

    expect(await enviar({ ...destino, fingerprintHost: certa.fingerprint }, "OS-9.oma", "JOB=OS-9")).toContain(
      "conferida",
    );
    expect(gravados.get("pedidos/OS-9.oma")).toBe("JOB=OS-9");

    const impostor = chaveHost();
    await expect(
      enviar({ ...destino, fingerprintHost: impostor.fingerprint }, "OS-10.oma", "JOB=OS-10"),
    ).rejects.toThrow(/não confere com o fingerprint/);
    expect(gravados.has("pedidos/OS-10.oma")).toBe(false);

    await expect(
      enviar({ ...destino, segredo: "senha-errada", fingerprintHost: certa.fingerprint }, "OS-11.oma", "x"),
    ).rejects.toThrow(/recusou o usuário/);
  });
});
