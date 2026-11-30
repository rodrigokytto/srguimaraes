/**
 * Envio do pedido OMA/DCS ao laboratório configurado por empresa.
 *
 * - O arquivo vem do procedimento `otica.os.arquivoOma` (receita lida dentro do módulo, com trilha de acesso e
 *   recusa da receita lida pela foto que não foi conferida).
 * - Configuração por empresa e laboratório: HTTP(S) (POST do arquivo), FTP (STOR em modo passivo) ou SFTP
 *   (otica-laboratorio-sftp.ts: fingerprint da chave do servidor obrigatório, chave privada ou senha cifradas).
 *   FTP não tem TLS (usuário, senha e arquivo trafegam abertos): só é aceito com `aceitaSemCriptografia: true`
 *   na configuração, e a resposta traz o aviso para a tela.
 *   A senha/token fica cifrada (AES-256-GCM, como em avisos-equipe.ts) e nunca volta para a tela.
 * - Cada tentativa grava o status (enviado/falhou, motivo, tamanho e SHA-256 do arquivo; nunca o conteúdo).
 * - Sem configuração (ou com falha), a resposta não ecoa o conteúdo do arquivo (que leva a receita): aponta o
 *   download pelo procedimento `otica.os.arquivoOma`, que registra o acesso na trilha.
 */
import { createHash, randomUUID } from "node:crypto";
import { connect, type Socket } from "node:net";
import type { RepositorioRegistros } from "@plataforma/db";
import type { criarModuloOtica } from "@plataforma/mod-otica";
import { BarramentoMemoria, type ContextoPlataforma, RegistroServicos } from "@plataforma/modulo-sdk";
import { TRPCError } from "@trpc/server";
import { getHTTPStatusCodeFromError } from "@trpc/server/http";
import type { FastifyInstance, FastifyReply, FastifyRequest } from "fastify";
import { z } from "zod";
import type { Sessao } from "./acesso.ts";
import { criarCofre } from "./avisos-equipe.ts";
import { enderecoHttpsPublico, requisitarHttpsPublico, resolverIpv4Publico } from "./https-publico.ts";
import { criarEnvioSftp, FINGERPRINT_VALIDO, normalizarFingerprint } from "./otica-laboratorio-sftp.ts";

const TIPO_CONFIG = "lab_envio_config";
const TIPO_ENVIO = "lab_envio";

export type ProtocoloEnvio = "http" | "ftp" | "sftp";
interface ConfigEnvioGuardada {
  laboratorioId: string;
  empresaId: string;
  protocolo: ProtocoloEnvio;
  /** URL HTTPS (http) ou nome do servidor (ftp/sftp). */
  endereco: string;
  porta: number | null;
  pasta: string | null;
  usuario: string | null;
  segredoCifrado: string | null;
  /** SFTP: chave privada (PEM/OpenSSH) cifrada. */
  chavePrivadaCifrada?: string | null;
  /** SFTP: fingerprint SHA256 da chave do servidor (público, conferido a cada conexão). */
  fingerprintHost?: string | null;
  /** FTP sem TLS confirmado por quem configurou. Ausente em registros antigos: o envio é recusado. */
  aceitaSemCriptografia?: boolean;
  ativo: boolean;
  autor: string;
  atualizadoEm: string;
}
export interface EnvioOma {
  id: string;
  empresaId: string;
  osId: string;
  protocoloOs: string;
  laboratorioId: string;
  protocolo: ProtocoloEnvio;
  situacao: "enviado" | "falhou";
  detalhe: string;
  bytes: number;
  sha256: string;
  autor: string;
  em: string;
}

/** Destino já decifrado, só dentro do envio. */
export interface DestinoEnvio {
  protocolo: ProtocoloEnvio;
  endereco: string;
  porta: number | null;
  pasta: string | null;
  usuario: string | null;
  segredo: string | null;
  chavePrivada?: string | null;
  fingerprintHost?: string | null;
}
export type Transporte = (destino: DestinoEnvio, nome: string, conteudo: string) => Promise<string>;
export interface TransportesLaboratorio {
  http: Transporte;
  ftp: Transporte;
  /** SFTP com conferência do fingerprint da chave do servidor (ssh2). */
  sftp: Transporte;
}

const AVISO_FTP =
  "FTP sem criptografia: usuário, senha e o pedido (com a receita) trafegam abertos. Prefira HTTPS ou SFTP.";
const AVISO_FTP_CONFIRMAR = `${AVISO_FTP} Para usar mesmo assim, confirme com aceitaSemCriptografia: true.`;
/** Onde baixar o arquivo quando o envio não acontece: o procedimento registra o acesso à receita. */
const downloadOma = (osId: string) => ({ procedimento: "otica.os.arquivoOma", osId });

const configEntrada = z
  .object({
    protocolo: z.enum(["http", "ftp", "sftp"]),
    endereco: z.string().trim().min(3).max(300),
    porta: z.number().int().min(1).max(65535).optional(),
    pasta: z
      .string()
      .trim()
      .max(200)
      .regex(/^[\w./-]*$/, "Pasta com caracteres inválidos.")
      .optional(),
    usuario: z.string().trim().max(120).optional(),
    /** Senha (ftp/sftp) ou token Bearer (http). Vazio mantém o já guardado. */
    segredo: z.string().max(500).optional(),
    /** SFTP: chave privada sem frase-senha. Vazio mantém a já guardada. */
    chavePrivada: z.string().max(16000).optional(),
    /** SFTP: fingerprint da chave do servidor, como o `ssh-keygen -lf` mostra (SHA256:...). */
    fingerprintHost: z.string().trim().max(80).optional(),
    /** Obrigatório (true) para FTP: confirma que credenciais e arquivo trafegam sem criptografia. */
    aceitaSemCriptografia: z.boolean().optional(),
    ativo: z.boolean().default(true),
  })
  .strict()
  .superRefine((c, ctx) => {
    if (c.protocolo === "http" && !enderecoHttpsPublico(c.endereco))
      ctx.addIssue({ code: "custom", message: "Use um endereço HTTPS público do laboratório.", path: ["endereco"] });
    if (c.protocolo !== "http" && !/^[a-zA-Z0-9.-]+$/.test(c.endereco))
      ctx.addIssue({ code: "custom", message: "Informe só o nome do servidor (sem ftp://).", path: ["endereco"] });
    if (c.protocolo === "ftp" && c.aceitaSemCriptografia !== true)
      ctx.addIssue({ code: "custom", message: AVISO_FTP_CONFIRMAR, path: ["aceitaSemCriptografia"] });
    if (c.protocolo === "sftp" && !FINGERPRINT_VALIDO.test(normalizarFingerprint(c.fingerprintHost ?? "")))
      ctx.addIssue({
        code: "custom",
        message: "SFTP exige o fingerprint SHA256 da chave do servidor (ssh-keygen -lf), para evitar interceptação.",
        path: ["fingerprintHost"],
      });
    if (c.chavePrivada && !/-----BEGIN [A-Z ]*PRIVATE KEY-----/.test(c.chavePrivada))
      ctx.addIssue({ code: "custom", message: "Chave privada em formato não reconhecido.", path: ["chavePrivada"] });
  });

// ---------- Transportes ----------

/** POST do arquivo para a URL do laboratório (HTTPS público, IP fixado na conexão). */
export const enviarHttp: Transporte = async (d, nome, conteudo) => {
  const cabecalhos: Record<string, string> = {
    "Content-Type": "application/octet-stream",
    "X-Nome-Arquivo": nome,
  };
  if (d.segredo)
    cabecalhos.Authorization = d.usuario
      ? `Basic ${Buffer.from(`${d.usuario}:${d.segredo}`).toString("base64")}`
      : `Bearer ${d.segredo}`;
  const r = await requisitarHttpsPublico(d.endereco, {
    method: "POST",
    headers: cabecalhos,
    body: conteudo,
    signal: AbortSignal.timeout(30_000),
  });
  if (!r.ok) throw new Error(`O laboratório respondeu HTTP ${r.status}.`);
  return `Recebido pelo laboratório (HTTP ${r.status}).`;
};

/** Cliente FTP mínimo (RFC 959): login, binário, passivo, STOR. A senha nunca vai para mensagem de erro. */
export function criarEnvioFtp(opcoes: { permitirRedeInterna?: boolean; timeoutMs?: number } = {}): Transporte {
  return async (d, nome, conteudo) => {
    const ip = opcoes.permitirRedeInterna ? d.endereco : await resolverIpv4Publico(d.endereco);
    const porta = d.porta ?? 21;
    const tempo = opcoes.timeoutMs ?? 20_000;
    const controle = connect({ host: ip, port: porta });
    controle.setTimeout(tempo, () => controle.destroy(new Error("Tempo esgotado no FTP do laboratório.")));
    const leitor = leitorRespostas(controle);
    const enviar = (cmd: string) => controle.write(`${cmd}\r\n`);
    try {
      await leitor.esperar([220]);
      enviar(`USER ${d.usuario ?? "anonymous"}`);
      const u = await leitor.esperar([230, 331]);
      if (u.codigo === 331) {
        enviar(`PASS ${d.segredo ?? ""}`);
        await leitor.esperar([230], "O FTP do laboratório recusou o usuário ou a senha.");
      }
      enviar("TYPE I");
      await leitor.esperar([200]);
      if (d.pasta) {
        enviar(`CWD ${d.pasta}`);
        await leitor.esperar([250], "Pasta não encontrada no FTP do laboratório.");
      }
      enviar("PASV");
      const pasv = await leitor.esperar([227]);
      const m = pasv.texto.match(/(\d+),(\d+),(\d+),(\d+),(\d+),(\d+)/);
      if (!m) throw new Error("Resposta PASV inválida do FTP do laboratório.");
      // Conecta no mesmo IP do controle (ignora o IP anunciado: evita desvio para outra rede).
      const portaDados = Number(m[5]) * 256 + Number(m[6]);
      const dados = connect({ host: ip, port: portaDados });
      await new Promise<void>((ok, erro) => {
        dados.once("connect", ok);
        dados.once("error", erro);
      });
      enviar(`STOR ${nome}`);
      await leitor.esperar([125, 150]);
      await new Promise<void>((ok) => dados.end(Buffer.from(conteudo, "utf8"), ok));
      await leitor.esperar([226, 250], "O FTP do laboratório não confirmou o recebimento.");
      enviar("QUIT");
      return `Gravado no FTP do laboratório${d.pasta ? ` (pasta ${d.pasta})` : ""}.`;
    } finally {
      controle.destroy();
    }
  };
}

function leitorRespostas(socket: Socket) {
  let buffer = "";
  const fila: { codigo: number; texto: string }[] = [];
  let aguardando: ((r: { codigo: number; texto: string } | Error) => void) | null = null;
  let falha: Error | null = null;
  const entregar = (r: { codigo: number; texto: string } | Error) => {
    if (aguardando) {
      const a = aguardando;
      aguardando = null;
      a(r);
    } else if (r instanceof Error) falha = r;
    else fila.push(r);
  };
  socket.on("data", (parte: Buffer) => {
    buffer += parte.toString("utf8");
    let fim = buffer.indexOf("\r\n");
    while (fim >= 0) {
      const linha = buffer.slice(0, fim);
      buffer = buffer.slice(fim + 2);
      const m = linha.match(/^(\d{3}) (.*)$/);
      if (m) entregar({ codigo: Number(m[1]), texto: m[2] ?? "" });
      fim = buffer.indexOf("\r\n");
    }
  });
  socket.on("error", (e) => entregar(e instanceof Error ? e : new Error("Falha de rede no FTP.")));
  socket.on("close", () => entregar(new Error("O FTP do laboratório fechou a conexão.")));
  return {
    async esperar(codigos: number[], mensagem?: string) {
      const r =
        fila.shift() ??
        (falha
          ? falha
          : await new Promise<{ codigo: number; texto: string } | Error>((ok) => {
              aguardando = ok;
            }));
      if (r instanceof Error) throw new Error(mensagem ?? "Falha de comunicação com o FTP do laboratório.");
      if (!codigos.includes(r.codigo)) throw new Error(mensagem ?? `O FTP do laboratório respondeu ${r.codigo}.`);
      return r;
    },
  };
}

// ---------- Rotas ----------

type ModuloOtica = ReturnType<typeof criarModuloOtica>;
export interface DepsLaboratorioEnvio {
  sessao: (req: FastifyRequest) => Promise<Sessao | null | undefined>;
  otica: ModuloOtica;
  /** Registro operacional do schema otica (configuração e status de envio). */
  repositorio: RepositorioRegistros;
  /** Segredo do serviço para cifrar as credenciais (o mesmo dos avisos da equipe). */
  segredo: string | undefined;
  transportes?: Partial<TransportesLaboratorio>;
  eventos?: ContextoPlataforma["eventos"];
  servicos?: ContextoPlataforma["servicos"];
  agora?: () => Date;
}

const tem = (s: Sessao, p: string) => s.permissoes.includes(p) || s.permissoes.includes("*");

export async function registrarOticaLaboratorioEnvio(app: FastifyInstance, deps: DepsLaboratorioEnvio) {
  const cofre = criarCofre(deps.segredo, "otica-laboratorio");
  const transportes: TransportesLaboratorio = {
    http: deps.transportes?.http ?? enviarHttp,
    ftp: deps.transportes?.ftp ?? criarEnvioFtp(),
    sftp: deps.transportes?.sftp ?? criarEnvioSftp(),
  };
  const agora = deps.agora ?? (() => new Date());
  const eventos = deps.eventos ?? new BarramentoMemoria();
  const servicos = deps.servicos ?? new RegistroServicos();

  const exigir = async (req: FastifyRequest, reply: FastifyReply, permissao: string) => {
    const s = await deps.sessao(req);
    if (!s) {
      reply.status(401).send({ ok: false, erro: "Entre novamente." });
      return null;
    }
    if (!tem(s, permissao)) {
      reply.status(403).send({ ok: false, erro: `Permissão necessária: ${permissao}` });
      return null;
    }
    return { sessao: s, empresa: await deps.otica.comercial.empresa(s.tenantId) };
  };
  const laboratorioDaEmpresa = async (tenant: string, empresa: string, id: string) =>
    (await deps.otica.otica.listarLaboratorios(tenant, empresa)).find((l) => l.id === id) ?? null;
  const publica = (c: ConfigEnvioGuardada | null) =>
    c && {
      protocolo: c.protocolo,
      endereco: c.endereco,
      porta: c.porta,
      pasta: c.pasta,
      usuario: c.usuario,
      segredoGuardado: !!c.segredoCifrado,
      chavePrivadaGuardada: !!c.chavePrivadaCifrada,
      fingerprintHost: c.protocolo === "sftp" ? (c.fingerprintHost ?? null) : null,
      aceitaSemCriptografia: c.protocolo === "ftp" ? c.aceitaSemCriptografia === true : false,
      aviso: c.protocolo === "ftp" ? AVISO_FTP : null,
      ativo: c.ativo,
      atualizadoEm: c.atualizadoEm,
    };
  const idParam = z.object({ id: z.string().uuid() });

  app.get("/api/otica/laboratorios/:id/envio", async (req, reply) => {
    const a = await exigir(req, reply, "otica.os");
    if (!a) return;
    const p = idParam.safeParse(req.params);
    if (!p.success) return reply.status(400).send({ ok: false, erro: "Laboratório inválido." });
    if (!(await laboratorioDaEmpresa(a.sessao.tenantId, a.empresa.id, p.data.id)))
      return reply.status(404).send({ ok: false, erro: "Laboratório não encontrado." });
    const c = await deps.repositorio.transacao(a.sessao.tenantId, (tx) =>
      tx.obter<ConfigEnvioGuardada>(TIPO_CONFIG, p.data.id, a.empresa.id),
    );
    return reply.send({ ok: true, configuracao: publica(c), sftpDisponivel: true });
  });

  app.put("/api/otica/laboratorios/:id/envio", async (req, reply) => {
    const a = await exigir(req, reply, "otica.estoque");
    if (!a) return;
    const p = idParam.safeParse(req.params);
    const corpo = configEntrada.safeParse(req.body);
    if (!p.success || !corpo.success)
      return reply
        .status(400)
        .send({ ok: false, erro: corpo.success ? "Laboratório inválido." : corpo.error.issues[0]?.message });
    if (!(await laboratorioDaEmpresa(a.sessao.tenantId, a.empresa.id, p.data.id)))
      return reply.status(404).send({ ok: false, erro: "Laboratório não encontrado." });
    if ((corpo.data.segredo || corpo.data.chavePrivada) && !cofre.disponivel)
      return reply.status(503).send({ ok: false, erro: "Cofre indisponível: o serviço está sem o segredo do painel." });
    const salvo = await deps.repositorio.transacao(a.sessao.tenantId, async (tx) => {
      const anterior = await tx.obter<ConfigEnvioGuardada>(TIPO_CONFIG, p.data.id, a.empresa.id);
      const c: ConfigEnvioGuardada = {
        laboratorioId: p.data.id,
        empresaId: a.empresa.id,
        protocolo: corpo.data.protocolo,
        endereco: corpo.data.endereco,
        porta: corpo.data.porta ?? null,
        pasta: corpo.data.pasta || null,
        usuario: corpo.data.usuario || null,
        segredoCifrado: corpo.data.segredo ? cofre.cifrar(corpo.data.segredo) : (anterior?.segredoCifrado ?? null),
        chavePrivadaCifrada:
          corpo.data.protocolo !== "sftp"
            ? null
            : corpo.data.chavePrivada
              ? cofre.cifrar(corpo.data.chavePrivada)
              : (anterior?.chavePrivadaCifrada ?? null),
        fingerprintHost:
          corpo.data.protocolo === "sftp" ? normalizarFingerprint(corpo.data.fingerprintHost ?? "") : null,
        aceitaSemCriptografia: corpo.data.protocolo === "ftp" && corpo.data.aceitaSemCriptografia === true,
        ativo: corpo.data.ativo,
        autor: a.sessao.usuarioId,
        atualizadoEm: agora().toISOString(),
      };
      await tx.salvar(TIPO_CONFIG, p.data.id, a.empresa.id, c);
      return c;
    });
    return reply.send({ ok: true, configuracao: publica(salvo) });
  });

  /** Gera o OMA da OS e envia ao laboratório dela; sem configuração, indica o download (sem ecoar o arquivo). */
  app.post("/api/otica/os/:id/enviar-oma", async (req, reply) => {
    const a = await exigir(req, reply, "otica.os");
    if (!a) return;
    const p = idParam.safeParse(req.params);
    if (!p.success) return reply.status(400).send({ ok: false, erro: "OS inválida." });
    const s = a.sessao;
    const caller = deps.otica.router.createCaller({
      tenantId: s.tenantId,
      usuarioId: s.usuarioId,
      permissoes: new Set(s.permissoes),
      db: null,
      eventos,
      servicos,
    });
    let arquivo: { nome: string; conteudo: string };
    try {
      arquivo = await caller.os.arquivoOma({ id: p.data.id });
    } catch (e) {
      if (e instanceof TRPCError)
        return reply.status(getHTTPStatusCodeFromError(e)).send({ ok: false, erro: e.message });
      throw e;
    }
    const os = (await deps.otica.otica.listarOs(s.tenantId, a.empresa.id)).find((o) => o.id === p.data.id);
    if (!os) return reply.status(404).send({ ok: false, erro: "OS não encontrada." });
    const config = os.laboratorioId
      ? await deps.repositorio.transacao(s.tenantId, (tx) =>
          tx.obter<ConfigEnvioGuardada>(TIPO_CONFIG, os.laboratorioId!, a.empresa.id),
        )
      : null;
    if (!config?.ativo)
      return reply.send({
        ok: true,
        enviado: false,
        motivo: os.laboratorioId
          ? "Laboratório sem envio configurado: baixe o arquivo e envie pelo canal do laboratório."
          : "OS sem laboratório do cadastro: baixe o arquivo.",
        download: downloadOma(os.id),
      });
    const transporte = transportes[config.protocolo];
    const envio: EnvioOma = {
      id: randomUUID(),
      empresaId: a.empresa.id,
      osId: os.id,
      protocoloOs: os.protocolo,
      laboratorioId: config.laboratorioId,
      protocolo: config.protocolo,
      situacao: "falhou",
      detalhe: "",
      bytes: Buffer.byteLength(arquivo.conteudo, "utf8"),
      sha256: createHash("sha256").update(arquivo.conteudo).digest("hex"),
      autor: s.usuarioId,
      em: agora().toISOString(),
    };
    // Indisponibilidade honesta (503): credencial que não existe ou cofre sem o segredo do serviço.
    let indisponivel = false;
    if (config.protocolo === "sftp" && (!config.usuario || (!config.segredoCifrado && !config.chavePrivadaCifrada))) {
      indisponivel = true;
      envio.detalhe =
        "Credencial do SFTP ausente: informe usuário e senha ou chave privada na configuração do laboratório.";
    } else if ((config.segredoCifrado || config.chavePrivadaCifrada) && !cofre.disponivel) {
      indisponivel = true;
      envio.detalhe = "Cofre indisponível: o serviço está sem o segredo do painel para abrir a credencial.";
    } else if (config.protocolo === "ftp" && config.aceitaSemCriptografia !== true)
      envio.detalhe = `Envio não feito. ${AVISO_FTP_CONFIRMAR}`;
    else
      try {
        const segredo = config.segredoCifrado ? cofre.decifrar(config.segredoCifrado) : null;
        const chavePrivada = config.chavePrivadaCifrada ? cofre.decifrar(config.chavePrivadaCifrada) : null;
        envio.detalhe = await transporte(
          {
            protocolo: config.protocolo,
            endereco: config.endereco,
            porta: config.porta,
            pasta: config.pasta,
            usuario: config.usuario,
            segredo,
            chavePrivada,
            fingerprintHost: config.fingerprintHost ?? null,
          },
          arquivo.nome,
          arquivo.conteudo,
        );
        envio.situacao = "enviado";
      } catch (e) {
        envio.detalhe = e instanceof Error ? e.message.slice(0, 300) : "Falha no envio.";
      }
    await deps.repositorio.transacao(s.tenantId, (tx) => tx.salvar(TIPO_ENVIO, envio.id, a.empresa.id, envio));
    return reply.status(envio.situacao === "enviado" ? 200 : indisponivel ? 503 : 502).send({
      ok: envio.situacao === "enviado",
      enviado: envio.situacao === "enviado",
      envio,
      // Falhou? O arquivo continua disponível para envio manual, pelo download com trilha (sem ecoar o conteúdo).
      ...(envio.situacao === "falhou" ? { download: downloadOma(os.id) } : {}),
    });
  });

  app.get("/api/otica/os/:id/envios", async (req, reply) => {
    const a = await exigir(req, reply, "otica.os");
    if (!a) return;
    const p = idParam.safeParse(req.params);
    if (!p.success) return reply.status(400).send({ ok: false, erro: "OS inválida." });
    const lista = await deps.repositorio.transacao(a.sessao.tenantId, (tx) =>
      tx.listar<EnvioOma>(TIPO_ENVIO, a.empresa.id),
    );
    return reply.send({
      ok: true,
      envios: lista.filter((e) => e.osId === p.data.id).sort((x, y) => y.em.localeCompare(x.em)),
    });
  });
}
