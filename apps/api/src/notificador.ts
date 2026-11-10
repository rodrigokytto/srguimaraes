import { randomUUID } from "node:crypto";
import type { Duplex } from "node:stream";
import { connect as conectarTls } from "node:tls";
import type { MensagemEquipe, Notificador, ResultadoEnvio } from "@plataforma/mod-leiloes";
import { requisitarHttpsPublico, resolverIpv4Publico } from "./https-publico.ts";

/*
 * Avisos à EQUIPE (nunca a clientes): e-mail por SMTP com TLS direto (porta 465, como o Google Workspace) e
 * WhatsApp pelo servidor WAHA da empresa (decisão do responsável em 23/10/2026; ver CLAUDE.md).
 * Endereços e números vêm do Secret Manager e nunca vão para log nem para a resposta da API.
 */

export interface ConfigNotificador {
  /** Envio só com MERCADO_AVISOS=ligado: configurar os canais não dispara mensagem (decisão de 23/10/2026). */
  ligado?: boolean;
  emails: string[];
  whatsapp: string[];
  smtp?: { host: string; porta: number; usuario: string; senha: string; remetente: string };
  waha?: { url: string; chave: string; sessao: string };
}

const lista = (s: string | undefined) =>
  (s ?? "")
    .split(/[,;\n]+/)
    .map((x) => x.trim())
    .filter(Boolean);

export function lerConfigNotificador(env: NodeJS.ProcessEnv): ConfigNotificador {
  const c: ConfigNotificador = {
    ligado: env.MERCADO_AVISOS === "ligado",
    emails: lista(env.EQUIPE_EMAILS).filter((e) => /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(e)),
    whatsapp: lista(env.EQUIPE_WHATSAPP)
      .map((n) => n.replace(/\D/g, ""))
      .filter((n) => /^\d{12,13}$/.test(n)),
  };
  if (env.SMTP_HOST && env.SMTP_USUARIO && env.SMTP_SENHA)
    c.smtp = {
      host: env.SMTP_HOST,
      porta: Number(env.SMTP_PORTA ?? 465),
      usuario: env.SMTP_USUARIO,
      senha: env.SMTP_SENHA,
      remetente: env.SMTP_REMETENTE ?? env.SMTP_USUARIO,
    };
  if (env.WAHA_URL && env.WAHA_CHAVE)
    c.waha = { url: env.WAHA_URL.replace(/\/$/, ""), chave: env.WAHA_CHAVE, sessao: env.WAHA_SESSAO ?? "default" };
  return c;
}

const b64 = (s: string) => Buffer.from(s, "utf8").toString("base64");
/** Cabeçalho com acento (RFC 2047). */
const cabecalho = (s: string) => (/^[\x20-\x7e]*$/.test(s) ? s : `=?UTF-8?B?${b64(s)}?=`);
const quebrar = (s: string) => s.replace(/.{1,76}/g, "$&\r\n");

/** Mensagem MIME multipart/alternative (texto + HTML), em UTF-8 e base64. */
export function montarMime(p: {
  nomeRemetente?: string;
  de: string;
  para: string[];
  assunto: string;
  texto: string;
  html: string;
  agora: Date;
}) {
  const fronteira = `=_${randomUUID()}`;
  return [
    `From: ${cabecalho(p.nomeRemetente ?? "Radar de mercado")} <${p.de}>`,
    `To: ${p.para.join(", ")}`,
    `Subject: ${cabecalho(p.assunto)}`,
    `Date: ${p.agora.toUTCString()}`,
    `Message-ID: <${randomUUID()}@plataforma>`,
    "MIME-Version: 1.0",
    `Content-Type: multipart/alternative; boundary="${fronteira}"`,
    "",
    `--${fronteira}`,
    "Content-Type: text/plain; charset=UTF-8",
    "Content-Transfer-Encoding: base64",
    "",
    quebrar(b64(p.texto.replace(/\*/g, ""))),
    `--${fronteira}`,
    "Content-Type: text/html; charset=UTF-8",
    "Content-Transfer-Encoding: base64",
    "",
    quebrar(b64(p.html)),
    `--${fronteira}--`,
    "",
  ].join("\r\n");
}

/** Cliente SMTP mínimo: EHLO, AUTH LOGIN, MAIL FROM, RCPT TO, DATA, QUIT. Sem dependência externa. */
export async function enviarSmtp(
  p: { usuario: string; senha: string; de: string; para: string[]; mime: string },
  abrir: () => Duplex,
  prazoMs = 20_000,
) {
  const sock = abrir();
  sock.setEncoding?.("utf8");
  let buffer = "";
  const esperas: ((linha: string) => void)[] = [];
  const respostas: string[] = [];
  sock.on("data", (d: string | Buffer) => {
    buffer += d.toString();
    let i = buffer.indexOf("\r\n");
    while (i >= 0) {
      const linha = buffer.slice(0, i);
      buffer = buffer.slice(i + 2);
      // Resposta multilinha: "250-..." continua, "250 ..." termina.
      if (/^\d{3} /.test(linha) || /^\d{3}$/.test(linha)) {
        const r = esperas.shift();
        if (r) r(linha);
        else respostas.push(linha);
      }
      i = buffer.indexOf("\r\n");
    }
  });
  const ler = () =>
    new Promise<string>((ok, falha) => {
      const pronta = respostas.shift();
      if (pronta) return ok(pronta);
      const t = setTimeout(() => falha(Error("SMTP sem resposta no prazo.")), prazoMs);
      esperas.push((l) => {
        clearTimeout(t);
        ok(l);
      });
    });
  const comando = async (linha: string | null, esperado: number) => {
    if (linha !== null) sock.write(`${linha}\r\n`);
    const r = await ler();
    if (Number(r.slice(0, 3)) !== esperado) throw Error(`SMTP respondeu ${r.slice(0, 3)} (esperado ${esperado}).`);
    return r;
  };
  try {
    await comando(null, 220);
    await comando("EHLO plataforma", 250);
    await comando("AUTH LOGIN", 334);
    await comando(b64(p.usuario), 334);
    await comando(b64(p.senha), 235);
    await comando(`MAIL FROM:<${p.de}>`, 250);
    for (const r of p.para) await comando(`RCPT TO:<${r}>`, 250);
    await comando("DATA", 354);
    // Linhas que começam com ponto são duplicadas (RFC 5321, 4.5.2).
    await comando(`${p.mime.replace(/\r\n\./g, "\r\n..")}\r\n.`, 250);
    await comando("QUIT", 221).catch(() => undefined);
  } finally {
    sock.end();
  }
}

/** WAHA (WhatsApp HTTP API): POST /api/sendText com a chave do servidor. */
async function enviarWaha(
  p: { url: string; chave: string; sessao: string; numero: string; texto: string },
  requisitar: typeof fetch = requisitarHttpsPublico,
) {
  const r = await requisitar(`${p.url}/api/sendText`, {
    method: "POST",
    headers: { "content-type": "application/json", "x-api-key": p.chave },
    body: JSON.stringify({ session: p.sessao, chatId: `${p.numero}@c.us`, text: p.texto }),
    redirect: "error",
    signal: AbortSignal.timeout(15_000),
  }).catch(() => {
    throw Error("Não foi possível falar com o servidor WAHA: confira o endereço e se ele está no ar.");
  });
  if (r.status === 401 || r.status === 403) throw Error("WAHA recusou a chave de acesso (HTTP 401/403).");
  if (!r.ok) throw Error(`WAHA respondeu HTTP ${r.status}.`);
}

const escaparHtml = (t: string) =>
  t.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c] ?? c);

/** E-mail transacional para uma pessoa (ex.: código de assinatura). Usa o SMTP da empresa; não depende da chave geral dos avisos. */
export async function enviarEmailTransacional(
  s: NonNullable<ConfigNotificador["smtp"]>,
  m: { para: string; assunto: string; texto: string; nomeRemetente: string; urlAcao?: string },
  deps: { abrirSmtp?: () => Duplex; agora?: () => Date } = {},
) {
  const ip = deps.abrirSmtp ? null : await resolverIpv4Publico(s.host);
  await enviarSmtp(
    {
      usuario: s.usuario,
      senha: s.senha,
      de: s.remetente,
      para: [m.para],
      mime: montarMime({
        nomeRemetente: m.nomeRemetente,
        de: s.remetente,
        para: [m.para],
        assunto: m.assunto,
        texto: m.texto,
        html: `<p>${escaparHtml(m.texto).replace(/\n/g, "<br>")}</p>${m.urlAcao && new URL(m.urlAcao).protocol === "https:" ? `<p><a href="${escaparHtml(m.urlAcao)}">Acessar solicitação com segurança</a></p>` : ""}`,
        agora: (deps.agora ?? (() => new Date()))(),
      }),
    },
    deps.abrirSmtp ?? (() => conectarTls({ host: ip ?? s.host, port: s.porta, servername: s.host })),
  );
}

export function criarNotificador(
  c: ConfigNotificador,
  deps: { abrirSmtp?: () => Duplex; requisitar?: typeof fetch; agora?: () => Date } = {},
): Notificador {
  const desligado = c.ligado === false;
  const canais = () =>
    desligado
      ? []
      : [
          ...(c.smtp && c.emails.length ? (["email"] as const) : []),
          ...(c.waha && c.whatsapp.length ? (["whatsapp"] as const) : []),
        ];
  return {
    canais,
    async enviar(m: MensagemEquipe): Promise<ResultadoEnvio[]> {
      const resultados: ResultadoEnvio[] = [];
      if (desligado) return resultados;
      if (c.smtp && c.emails.length) {
        const s = c.smtp;
        try {
          const ip = deps.abrirSmtp ? null : await resolverIpv4Publico(s.host);
          await enviarSmtp(
            {
              usuario: s.usuario,
              senha: s.senha,
              de: s.remetente,
              para: c.emails,
              mime: montarMime({
                de: s.remetente,
                para: c.emails,
                assunto: m.assunto,
                texto: m.texto,
                html: m.html,
                agora: (deps.agora ?? (() => new Date()))(),
              }),
            },
            deps.abrirSmtp ?? (() => conectarTls({ host: ip ?? s.host, port: s.porta, servername: s.host })),
          );
          resultados.push({
            canal: "email",
            ok: true,
            detalhe: `Enviado para ${c.emails.length} endereço(s) da equipe.`,
          });
        } catch (e) {
          // Erros de rede do Node vêm em inglês (ECONNREFUSED, ENOTFOUND); os do protocolo já são nossos.
          const msg = (e as Error).message;
          resultados.push({
            canal: "email",
            ok: false,
            detalhe: msg.startsWith("SMTP")
              ? msg
              : "Não foi possível conectar ao servidor de e-mail: confira o servidor SMTP e a porta.",
          });
        }
      }
      if (c.waha && c.whatsapp.length) {
        let ok = 0;
        let ultimoErro = "";
        for (const numero of c.whatsapp)
          try {
            await enviarWaha({ ...c.waha, numero, texto: m.texto }, deps.requisitar);
            ok++;
          } catch (e) {
            ultimoErro = (e as Error).message;
          }
        resultados.push({
          canal: "whatsapp",
          ok: ok > 0,
          detalhe: ok
            ? `Enviado para ${ok} de ${c.whatsapp.length} número(s) da equipe.`
            : ultimoErro || "Falha no WAHA.",
        });
      }
      return resultados;
    },
  };
}
