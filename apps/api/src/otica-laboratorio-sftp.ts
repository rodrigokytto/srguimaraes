/**
 * Transporte SFTP do pedido OMA ao laboratório.
 *
 * - O fingerprint SHA-256 da chave do servidor (formato do `ssh-keygen -lf`, "SHA256:...") é obrigatório:
 *   sem ele, ou com chave diferente, nada é enviado (evita interceptação no caminho, MITM).
 * - Autentica por chave privada (preferida) ou senha, ambas guardadas cifradas pela rota de configuração.
 * - O cliente SSH é injetável (teste); o padrão usa a biblioteca `ssh2` (MIT).
 * - Nenhuma mensagem de erro carrega senha, chave ou o conteúdo do arquivo (que leva a receita).
 */
import { createHash, timingSafeEqual } from "node:crypto";
import { Client } from "ssh2";
import { resolverIpv4Publico } from "./https-publico.ts";

/** Mesmo formato do destino de otica-laboratorio-envio.ts (sem importar de lá, para não criar ciclo). */
interface DestinoSftp {
  endereco: string;
  porta: number | null;
  pasta: string | null;
  usuario: string | null;
  segredo: string | null;
  chavePrivada?: string | null;
  fingerprintHost?: string | null;
}
type TransporteSftp = (destino: DestinoSftp, nome: string, conteudo: string) => Promise<string>;

export interface ConexaoSftp {
  host: string;
  porta: number;
  usuario: string;
  senha?: string;
  chavePrivada?: string;
  timeoutMs: number;
}
export interface SessaoSftp {
  gravar(caminho: string, dados: Buffer): Promise<void>;
  encerrar(): void;
}
/** Abre a sessão SFTP. Precisa chamar `verificarHost` com a chave do servidor e abortar quando ele devolver false. */
export type ConectarSftp = (c: ConexaoSftp, verificarHost: (chaveHost: Buffer) => boolean) => Promise<SessaoSftp>;

/** Fingerprint como o OpenSSH mostra: "SHA256:" + base64 sem preenchimento. */
export function fingerprintSha256(chaveHost: Buffer) {
  return `SHA256:${createHash("sha256").update(chaveHost).digest("base64").replace(/=+$/, "")}`;
}
export const FINGERPRINT_VALIDO = /^SHA256:[A-Za-z0-9+/]{43}=?$/;
export const normalizarFingerprint = (f: string) => f.trim().replace(/=+$/, "");

const iguais = (a: string, b: string) => {
  const x = Buffer.from(a);
  const y = Buffer.from(b);
  return x.length === y.length && timingSafeEqual(x, y);
};

export class ErroSftp extends Error {}

/** Cliente real (ssh2). Mensagens próprias: o texto da biblioteca não vai para a tela nem para o registro. */
export const conectarSsh2: ConectarSftp = (c, verificarHost) =>
  new Promise((ok, erro) => {
    const cliente = new Client();
    let negado = false;
    cliente.once("ready", () => {
      cliente.sftp((e, sftp) => {
        if (e) {
          cliente.end();
          erro(new ErroSftp("O servidor do laboratório não abriu o SFTP."));
          return;
        }
        ok({
          gravar: (caminho, dados) =>
            new Promise((feito, falha) =>
              sftp.writeFile(caminho, dados, (x) =>
                x ? falha(new ErroSftp("O SFTP do laboratório recusou a gravação do arquivo.")) : feito(),
              ),
            ),
          encerrar: () => cliente.end(),
        });
      });
    });
    cliente.once("error", (e: Error & { level?: string }) => {
      cliente.end();
      if (negado) erro(new ErroSftp("Chave do servidor SFTP não confere com o fingerprint cadastrado."));
      else if (e.level === "client-authentication")
        erro(new ErroSftp("O SFTP do laboratório recusou o usuário, a senha ou a chave."));
      else if (e.level === "client-timeout") erro(new ErroSftp("Tempo esgotado no SFTP do laboratório."));
      else erro(new ErroSftp("Falha de comunicação com o SFTP do laboratório."));
    });
    try {
      cliente.connect({
        host: c.host,
        port: c.porta,
        username: c.usuario,
        ...(c.chavePrivada ? { privateKey: c.chavePrivada } : { password: c.senha }),
        readyTimeout: c.timeoutMs,
        hostVerifier: (chave: Buffer) => {
          const aceito = verificarHost(chave);
          if (!aceito) negado = true;
          return aceito;
        },
      });
    } catch {
      erro(new ErroSftp("Chave privada ou dados de acesso ao SFTP inválidos."));
    }
  });

export function criarEnvioSftp(
  opcoes: { conectar?: ConectarSftp; permitirRedeInterna?: boolean; timeoutMs?: number } = {},
): TransporteSftp {
  const conectar = opcoes.conectar ?? conectarSsh2;
  return async (d, nome, conteudo) => {
    const esperado = d.fingerprintHost ? normalizarFingerprint(d.fingerprintHost) : "";
    if (!FINGERPRINT_VALIDO.test(esperado))
      throw new ErroSftp("Cadastre o fingerprint SHA256 da chave do servidor SFTP antes de enviar.");
    if (!d.usuario || (!d.segredo && !d.chavePrivada))
      throw new ErroSftp("Credencial do SFTP ausente: informe usuário e senha ou chave privada.");
    const host = opcoes.permitirRedeInterna ? d.endereco : await resolverIpv4Publico(d.endereco);
    let conferido = false;
    let recebido = false;
    const sessao = await conectar(
      {
        host,
        porta: d.porta ?? 22,
        usuario: d.usuario,
        ...(d.chavePrivada ? { chavePrivada: d.chavePrivada } : { senha: d.segredo ?? undefined }),
        timeoutMs: opcoes.timeoutMs ?? 20_000,
      },
      (chave) => {
        recebido = true;
        conferido = iguais(fingerprintSha256(chave), esperado);
        return conferido;
      },
    ).catch((e) => {
      if (recebido && !conferido)
        throw new ErroSftp(
          "Chave do servidor SFTP não confere com o fingerprint cadastrado (possível interceptação). Nada foi enviado.",
        );
      throw e instanceof ErroSftp ? e : new ErroSftp("Falha de comunicação com o SFTP do laboratório.");
    });
    try {
      // Defesa extra: um cliente que não conferiu a chave do servidor não recebe o arquivo.
      if (!conferido)
        throw new ErroSftp(
          "Chave do servidor SFTP não confere com o fingerprint cadastrado (possível interceptação). Nada foi enviado.",
        );
      const pasta = (d.pasta ?? "").replace(/\/+$/, "");
      await sessao.gravar(pasta ? `${pasta}/${nome}` : nome, Buffer.from(conteudo, "utf8"));
      return `Gravado no SFTP do laboratório${pasta ? ` (pasta ${pasta})` : ""}, chave do servidor conferida.`;
    } finally {
      sessao.encerrar();
    }
  };
}
