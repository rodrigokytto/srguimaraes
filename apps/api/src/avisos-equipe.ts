import { createCipheriv, createDecipheriv, hkdfSync, randomBytes } from "node:crypto";
import { isIP } from "node:net";
import type { Duplex } from "node:stream";
import type { RepositorioRegistros } from "@plataforma/db";
import type {
  AcaoWaha,
  EntradaAvisosValida,
  Notificador,
  RespostaWaha,
  ServicoAvisos,
  VisaoAvisos,
} from "@plataforma/mod-leiloes";
import { type ConfigNotificador, criarNotificador, lerConfigNotificador } from "./notificador.ts";

/*
 * Avisos à equipe configurados na própria plataforma (decisão do responsável em 23/10/2026).
 * - Guarda por empresa no schema leiloes (registro com RLS por tenant).
 * - Chave do WAHA e senha do SMTP vão cifradas (AES-256-GCM) com chave derivada do segredo do painel
 *   (Secret Manager); nunca voltam para a tela nem para log.
 * - A chave geral (ligado) começa desligada: salvar canais não envia nada.
 * - Sem configuração na tela, valem as variáveis do serviço (EQUIPE_*, SMTP_*, WAHA_*, MERCADO_AVISOS).
 */

interface Registro {
  ligado: boolean;
  emails: string[];
  whatsapp: string[];
  smtp: { host: string; porta: number; usuario: string; remetente: string; senha: string | null } | null;
  waha: { url: string; sessao: string; chave: string | null } | null;
  atualizadoEm: string;
  atualizadoPor: string;
}

/** Cofre simples: AES-256-GCM, chave derivada (HKDF) de um segredo do serviço. */
export function criarCofre(segredo: string | undefined) {
  const chave =
    segredo && segredo.length >= 16 ? Buffer.from(hkdfSync("sha256", segredo, "casanova", "avisos-equipe", 32)) : null;
  return {
    disponivel: !!chave,
    cifrar(texto: string) {
      if (!chave) throw Error("Cofre indisponível: o serviço está sem o segredo do painel.");
      const iv = randomBytes(12);
      const c = createCipheriv("aes-256-gcm", chave, iv);
      const dados = Buffer.concat([c.update(texto, "utf8"), c.final()]);
      return `v1.${iv.toString("base64")}.${c.getAuthTag().toString("base64")}.${dados.toString("base64")}`;
    },
    decifrar(valor: string) {
      if (!chave) throw Error("Cofre indisponível.");
      const [v, iv, tag, dados] = valor.split(".");
      if (v !== "v1" || !iv || !tag || !dados) throw Error("Segredo guardado em formato desconhecido.");
      const d = createDecipheriv("aes-256-gcm", chave, Buffer.from(iv, "base64"));
      d.setAuthTag(Buffer.from(tag, "base64"));
      return Buffer.concat([d.update(Buffer.from(dados, "base64")), d.final()]).toString("utf8");
    },
  };
}

/** O WAHA precisa ser HTTPS público: nada de localhost, IP de rede interna ou metadados da nuvem. */
export function enderecoWahaPermitido(url: string) {
  const u = new URL(url);
  if (u.protocol !== "https:") return false;
  const h = u.hostname.replace(/^\[|\]$/g, "").toLowerCase();
  if (h === "localhost" || h.endsWith(".localhost") || h.endsWith(".internal") || h === "metadata.google.internal")
    return false;
  if (isIP(h)) {
    if (isIP(h) === 6) return false;
    const [a, b] = h.split(".").map(Number) as [number, number];
    if (
      a === 10 ||
      a === 127 ||
      a === 0 ||
      (a === 169 && b === 254) ||
      (a === 172 && b >= 16 && b <= 31) ||
      (a === 192 && b === 168) ||
      (a === 100 && b >= 64 && b <= 127)
    )
      return false;
  }
  return true;
}

const mascarar = (id: string | null | undefined) => {
  const n = (id ?? "").replace(/\D/g, "");
  return n.length >= 8 ? `${n.slice(0, 4)}•••••${n.slice(-4)}` : null;
};

export function criarServicoAvisos(c: {
  repositorio: RepositorioRegistros;
  segredo: string | undefined;
  env: NodeJS.ProcessEnv;
  requisitar?: typeof fetch;
  abrirSmtp?: () => Duplex;
  agora?: () => Date;
}) {
  const cofre = criarCofre(c.segredo);
  const requisitar = c.requisitar ?? fetch;
  const agora = () => c.agora?.() ?? new Date();
  const ler = (tenant: string, empresa: string) =>
    c.repositorio.transacao(tenant, (tx) => tx.obter<Registro>("mercado_avisos", empresa));
  const gravar = (tenant: string, empresa: string, r: Registro) =>
    c.repositorio.transacao(tenant, (tx) => tx.salvar("mercado_avisos", empresa, empresa, r));

  /** Configuração efetiva para envio (com segredos decifrados). */
  async function configEfetiva(
    tenant: string,
    empresa: string,
  ): Promise<{ config: ConfigNotificador; origem: VisaoAvisos["origem"]; reg: Registro | null }> {
    const reg = await ler(tenant, empresa);
    if (!reg) {
      const env = lerConfigNotificador(c.env);
      const vazio = !env.smtp && !env.waha && !env.emails.length && !env.whatsapp.length;
      return { config: env, origem: vazio ? "vazia" : "ambiente", reg: null };
    }
    const config: ConfigNotificador = { ligado: reg.ligado, emails: reg.emails, whatsapp: reg.whatsapp };
    if (reg.smtp?.senha)
      config.smtp = {
        host: reg.smtp.host,
        porta: reg.smtp.porta,
        usuario: reg.smtp.usuario,
        senha: cofre.decifrar(reg.smtp.senha),
        remetente: reg.smtp.remetente,
      };
    if (reg.waha?.chave)
      config.waha = { url: reg.waha.url, sessao: reg.waha.sessao, chave: cofre.decifrar(reg.waha.chave) };
    return { config, origem: "plataforma", reg };
  }

  async function visao(tenant: string, empresa: string): Promise<VisaoAvisos> {
    const { config, origem, reg } = await configEfetiva(tenant, empresa).catch(() => ({
      config: { ligado: false, emails: [], whatsapp: [] } as ConfigNotificador,
      origem: "plataforma" as const,
      reg: null,
    }));
    const prontos = await criarNotificador({ ...config, ligado: true }).canais();
    return {
      origem,
      ligado: config.ligado === true,
      emails: config.emails,
      whatsapp: config.whatsapp,
      smtp: reg?.smtp
        ? {
            host: reg.smtp.host,
            porta: reg.smtp.porta,
            usuario: reg.smtp.usuario,
            remetente: reg.smtp.remetente,
            senhaGuardada: !!reg.smtp.senha,
          }
        : config.smtp
          ? {
              host: config.smtp.host,
              porta: config.smtp.porta,
              usuario: config.smtp.usuario,
              remetente: config.smtp.remetente,
              senhaGuardada: true,
            }
          : null,
      waha: reg?.waha
        ? { url: reg.waha.url, sessao: reg.waha.sessao, chaveGuardada: !!reg.waha.chave }
        : config.waha
          ? { url: config.waha.url, sessao: config.waha.sessao, chaveGuardada: true }
          : null,
      canaisProntos: prontos,
      cofreDisponivel: cofre.disponivel,
      atualizadoEm: reg?.atualizadoEm ?? null,
      atualizadoPor: reg?.atualizadoPor ?? null,
    };
  }

  async function chamarWaha(
    tenant: string,
    empresa: string,
    metodo: "GET" | "POST",
    caminho: string,
    corpo?: unknown,
    accept = "application/json",
  ) {
    const { config } = await configEfetiva(tenant, empresa);
    if (!config.waha) throw Error("Configure o endereço e a chave do WAHA primeiro.");
    if (!enderecoWahaPermitido(config.waha.url)) throw Error("Endereço do WAHA não permitido.");
    let r: Response;
    try {
      r = await requisitar(`${config.waha.url}${caminho.replace("{s}", encodeURIComponent(config.waha.sessao))}`, {
        method: metodo,
        headers: { accept, "x-api-key": config.waha.chave, ...(corpo ? { "content-type": "application/json" } : {}) },
        body: corpo ? JSON.stringify(corpo) : undefined,
        redirect: "error",
        signal: AbortSignal.timeout(15_000),
      });
    } catch {
      // Erro de rede vem em inglês do fetch ("fetch failed"); a tela recebe a explicação em português.
      throw Error("Não foi possível falar com o servidor WAHA: confira o endereço e se ele está no ar.");
    }
    const texto = await r.text();
    let json: Record<string, unknown> | null = null;
    try {
      json = texto ? (JSON.parse(texto) as Record<string, unknown>) : null;
    } catch {
      json = null;
    }
    return { status: r.status, json };
  }

  const servico: ServicoAvisos = {
    consultar: visao,
    async salvar(tenant, empresa, e: EntradaAvisosValida, ator) {
      const atual = await ler(tenant, empresa);
      if (e.waha && !enderecoWahaPermitido(e.waha.url)) throw Error("Endereço do WAHA não permitido.");
      if ((e.smtp?.senha || e.waha?.chave) && !cofre.disponivel)
        throw Error("Cofre indisponível: não dá para guardar senha.");
      const registro: Registro = {
        ligado: atual?.ligado ?? false,
        emails: [...new Set(e.emails)],
        whatsapp: [...new Set(e.whatsapp)],
        smtp: e.smtp
          ? {
              host: e.smtp.host,
              porta: e.smtp.porta,
              usuario: e.smtp.usuario,
              remetente: e.smtp.remetente,
              senha: e.smtp.senha ? cofre.cifrar(e.smtp.senha) : (atual?.smtp?.senha ?? null),
            }
          : null,
        waha: e.waha
          ? {
              url: e.waha.url.replace(/\/$/, ""),
              sessao: e.waha.sessao,
              chave: e.waha.chave ? cofre.cifrar(e.waha.chave) : (atual?.waha?.chave ?? null),
            }
          : null,
        atualizadoEm: agora().toISOString(),
        atualizadoPor: ator,
      };
      await gravar(tenant, empresa, registro);
      return visao(tenant, empresa);
    },
    async ligar(tenant, empresa, ligado, ator) {
      const atual = await ler(tenant, empresa);
      if (!atual) throw Error("Salve a configuração dos canais antes de ligar os avisos.");
      await gravar(tenant, empresa, { ...atual, ligado, atualizadoEm: agora().toISOString(), atualizadoPor: ator });
      return visao(tenant, empresa);
    },
    async testar(tenant, empresa, ator) {
      const { config } = await configEfetiva(tenant, empresa);
      // Teste pedido por alguém da equipe: envia mesmo com a chave geral desligada.
      const n = criarNotificador({ ...config, ligado: true }, { abrirSmtp: c.abrirSmtp, requisitar, agora });
      if (!(await n.canais()).length) throw Error("Nenhum canal completo: informe destinatários e SMTP ou WAHA.");
      const texto = `*Teste de avisos · Radar de mercado*\nMensagem de teste pedida na plataforma em ${agora().toLocaleString("pt-BR", { timeZone: "America/Cuiaba" })}. Se chegou, o canal está pronto.`;
      return n.enviar({
        chave: `teste:${agora().toISOString()}:${ator}`,
        tipo: "alerta",
        assunto: "Teste de avisos do radar de mercado",
        texto,
        html: `<p><strong>Teste de avisos · Radar de mercado</strong></p><p>Se chegou, o canal está pronto.</p>`,
      });
    },
    async waha(tenant, empresa, acao: AcaoWaha, numero?: string): Promise<RespostaWaha> {
      const vazio: RespostaWaha = {
        status: "DESCONHECIDO",
        conectadoComo: null,
        qr: null,
        codigo: null,
        detalhe: null,
      };
      if (acao === "iniciar") {
        let r = await chamarWaha(tenant, empresa, "POST", "/api/sessions/{s}/start");
        if (r.status === 404) {
          const { config } = await configEfetiva(tenant, empresa);
          r = await chamarWaha(tenant, empresa, "POST", "/api/sessions", { name: config.waha?.sessao, start: true });
        }
        if (r.status >= 400 && r.status !== 422) throw Error(`WAHA respondeu HTTP ${r.status} ao iniciar a sessão.`);
      }
      if (acao === "codigo") {
        if (!numero) throw Error("Informe o número do aparelho que vai parear.");
        const r = await chamarWaha(tenant, empresa, "POST", "/api/{s}/auth/request-code", { phoneNumber: numero });
        if (r.status >= 400) throw Error(`WAHA respondeu HTTP ${r.status} ao pedir o código.`);
        return { ...vazio, status: "SCAN_QR_CODE", codigo: typeof r.json?.code === "string" ? r.json.code : null };
      }
      const s = await chamarWaha(tenant, empresa, "GET", "/api/sessions/{s}");
      if (s.status === 401 || s.status === 403) throw Error("WAHA recusou a chave (HTTP 401/403).");
      if (s.status === 404)
        return { ...vazio, status: "INEXISTENTE", detalhe: "Sessão ainda não existe: use Iniciar sessão." };
      if (s.status >= 400) throw Error(`WAHA respondeu HTTP ${s.status}.`);
      const status = String(s.json?.status ?? "DESCONHECIDO");
      const me = (s.json?.me ?? null) as { id?: string } | null;
      const resposta: RespostaWaha = { ...vazio, status, conectadoComo: mascarar(me?.id) };
      if (acao === "qr" && status === "SCAN_QR_CODE") {
        const q = await chamarWaha(tenant, empresa, "GET", "/api/{s}/auth/qr?format=image");
        const data = q.json?.data,
          tipo = q.json?.mimetype;
        if (typeof data === "string" && /^image\/(png|jpeg)$/.test(String(tipo)) && data.length < 200_000)
          resposta.qr = `data:${tipo};base64,${data}`;
        else resposta.detalhe = "O WAHA não devolveu o QR code; tente de novo em alguns segundos.";
      }
      return resposta;
    },
  };

  /** Notificador da rotina: lê a configuração da empresa a cada envio (vale a tela, senão o ambiente). */
  const notificador: Notificador = {
    async canais(alvo) {
      if (!alvo) return criarNotificador(lerConfigNotificador(c.env)).canais();
      const { config } = await configEfetiva(alvo.tenant, alvo.empresa);
      return criarNotificador(config).canais();
    },
    async enviar(m, alvo) {
      const config = alvo ? (await configEfetiva(alvo.tenant, alvo.empresa)).config : lerConfigNotificador(c.env);
      return criarNotificador(config, { abrirSmtp: c.abrirSmtp, requisitar, agora }).enviar(m);
    },
  };
  return { servico, notificador };
}
