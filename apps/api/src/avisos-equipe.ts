import { createCipheriv, createDecipheriv, hkdfSync, randomBytes } from "node:crypto";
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
import { enderecoHttpsPublico, requisitarHttpsPublico } from "./https-publico.ts";
import {
  type ConfigNotificador,
  criarNotificador,
  enviarEmailTransacional,
  lerConfigNotificador,
} from "./notificador.ts";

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
export function criarCofre(segredo: string | undefined, finalidade = "avisos-equipe") {
  const chave =
    segredo && segredo.length >= 16 ? Buffer.from(hkdfSync("sha256", segredo, "casanova", finalidade, 32)) : null;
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
export const enderecoWahaPermitido = enderecoHttpsPublico;

const mascarar = (id: string | null | undefined) => {
  const n = (id ?? "").replace(/\D/g, "");
  return n.length >= 8 ? `${n.slice(0, 4)}•••••${n.slice(-4)}` : null;
};

export function criarServicoAvisos(c: {
  repositorio: RepositorioRegistros;
  segredo: string | undefined;
  env: NodeJS.ProcessEnv;
  escopoAmbiente?: () => Promise<{ tenantId: string; empresaId: string } | null>;
  requisitar?: typeof fetch;
  abrirSmtp?: () => Duplex;
  agora?: () => Date;
  /** Espera entre consultas ao WAHA enquanto a sessão inicia (nos testes, imediata). */
  esperar?: (ms: number) => Promise<void>;
}) {
  const cofre = criarCofre(c.segredo);
  const requisitar = c.requisitar ?? requisitarHttpsPublico;
  const agora = () => c.agora?.() ?? new Date();
  const esperar = c.esperar ?? ((ms: number) => new Promise<void>((ok) => setTimeout(ok, ms)));
  const ler = (tenant: string, empresa: string) =>
    c.repositorio.transacao(tenant, (tx) => tx.obter<Registro>("mercado_avisos", empresa));
  const gravar = (tenant: string, empresa: string, r: Registro) =>
    c.repositorio.transacao(tenant, (tx) => tx.salvar("mercado_avisos", empresa, empresa, r));

  const ambienteDaEmpresa = async (tenant: string, empresa: string): Promise<ConfigNotificador> => {
    const escopo = await c.escopoAmbiente?.();
    return escopo?.tenantId === tenant && escopo.empresaId === empresa
      ? lerConfigNotificador(c.env)
      : { ligado: false, emails: [], whatsapp: [] };
  };

  /** Configuração efetiva para envio (com segredos decifrados). */
  async function configEfetiva(
    tenant: string,
    empresa: string,
  ): Promise<{ config: ConfigNotificador; origem: VisaoAvisos["origem"]; reg: Registro | null }> {
    const reg = await ler(tenant, empresa);
    if (!reg) {
      const env = await ambienteDaEmpresa(tenant, empresa);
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
    else {
      // Servidor Kytto da empresa configurado no serviço (Secret Manager): vale sem digitar a chave na tela.
      const doServidor = (await ambienteDaEmpresa(tenant, empresa)).waha;
      if (doServidor && (!reg.waha || reg.waha.url === doServidor.url)) config.waha = { ...doServidor };
    }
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
      waha: config.waha
        ? {
            url: config.waha.url,
            sessao: config.waha.sessao,
            chaveGuardada: true,
            doServidor: !reg?.waha?.chave,
          }
        : reg?.waha
          ? { url: reg.waha.url, sessao: reg.waha.sessao, chaveGuardada: !!reg.waha.chave, doServidor: false }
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
              senha: e.smtp.senha
                ? cofre.cifrar(e.smtp.senha)
                : atual?.smtp?.host === e.smtp.host &&
                    atual.smtp.porta === e.smtp.porta &&
                    atual.smtp.usuario === e.smtp.usuario
                  ? atual.smtp.senha
                  : null,
            }
          : null,
        waha: e.waha
          ? {
              url: e.waha.url.replace(/\/$/, ""),
              sessao: e.waha.sessao,
              chave: e.waha.chave
                ? cofre.cifrar(e.waha.chave)
                : atual?.waha?.url === e.waha.url.replace(/\/$/, "")
                  ? atual.waha.chave
                  : null,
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
      const iniciar = async () => {
        let r = await chamarWaha(tenant, empresa, "POST", "/api/sessions/{s}/start");
        if (r.status === 404) {
          const { config } = await configEfetiva(tenant, empresa);
          r = await chamarWaha(tenant, empresa, "POST", "/api/sessions", { name: config.waha?.sessao, start: true });
        }
        if (r.status === 401 || r.status === 403) throw Error("WAHA recusou a chave de acesso (HTTP 401/403).");
        if (r.status >= 400 && r.status !== 422) throw Error(`WAHA respondeu HTTP ${r.status} ao iniciar a sessão.`);
      };
      const lerStatus = async (): Promise<RespostaWaha> => {
        const s = await chamarWaha(tenant, empresa, "GET", "/api/sessions/{s}");
        if (s.status === 401 || s.status === 403) throw Error("WAHA recusou a chave de acesso (HTTP 401/403).");
        if (s.status === 404)
          return { ...vazio, status: "INEXISTENTE", detalhe: "Sessão ainda não existe: clique em Gerar QR code." };
        if (s.status >= 400) throw Error(`WAHA respondeu HTTP ${s.status}.`);
        const me = (s.json?.me ?? null) as { id?: string } | null;
        return { ...vazio, status: String(s.json?.status ?? "DESCONHECIDO"), conectadoComo: mascarar(me?.id) };
      };
      if (acao === "codigo") {
        if (!numero) throw Error("Informe o número do WhatsApp que vai enviar os avisos.");
        if ((await lerStatus()).status !== "SCAN_QR_CODE") await iniciar();
        const r = await chamarWaha(tenant, empresa, "POST", "/api/{s}/auth/request-code", { phoneNumber: numero });
        if (r.status >= 400) throw Error(`WAHA respondeu HTTP ${r.status} ao pedir o código.`);
        return { ...vazio, status: "SCAN_QR_CODE", codigo: typeof r.json?.code === "string" ? r.json.code : null };
      }
      if (acao === "iniciar") await iniciar();
      let resposta = await lerStatus();
      if (acao === "qr") {
        // Um clique só: cria/inicia a sessão parada e espera o WAHA ficar pronto para o pareamento.
        if (["INEXISTENTE", "STOPPED", "STOPPED_BY_USER", "FAILED"].includes(resposta.status)) await iniciar();
        for (let i = 0; i < 6 && !["SCAN_QR_CODE", "WORKING"].includes(resposta.status); i++) {
          if (i > 0 || resposta.status !== "INEXISTENTE") await esperar(1_500);
          resposta = await lerStatus();
        }
        if (resposta.status === "WORKING") return { ...resposta, detalhe: "O aparelho já está conectado." };
        if (resposta.status !== "SCAN_QR_CODE")
          return { ...resposta, detalhe: "O WAHA ainda está iniciando a sessão; clique de novo em alguns segundos." };
        const q = await chamarWaha(tenant, empresa, "GET", "/api/{s}/auth/qr?format=image");
        const data = q.json?.data,
          tipo = q.json?.mimetype;
        if (typeof data === "string" && /^image\/(png|jpeg)$/.test(String(tipo)) && data.length < 200_000)
          resposta = { ...resposta, qr: `data:${tipo};base64,${data}` };
        else resposta = { ...resposta, detalhe: "O WAHA não devolveu o QR code; tente de novo em alguns segundos." };
      }
      return resposta;
    },
  };

  /** Notificador da rotina: lê a configuração da empresa a cada envio (vale a tela, senão o ambiente). */
  const notificador: Notificador = {
    async canais(alvo) {
      if (!alvo) return [];
      const { config } = await configEfetiva(alvo.tenant, alvo.empresa);
      return criarNotificador(config).canais();
    },
    async enviar(m, alvo) {
      if (!alvo) return [];
      const config = (await configEfetiva(alvo.tenant, alvo.empresa)).config;
      return criarNotificador(config, { abrirSmtp: c.abrirSmtp, requisitar, agora }).enviar(m);
    },
  };
  /** E-mail para uma pessoa (código de assinatura): SMTP da empresa, configurado na tela ou no ambiente. */
  const emailTransacional = {
    async remetente(tenant: string, empresa: string) {
      return (await configEfetiva(tenant, empresa)).config.smtp?.remetente ?? null;
    },
    async disponivel(tenant: string, empresa: string) {
      return !!(await configEfetiva(tenant, empresa).catch(() => null))?.config.smtp;
    },
    async enviar(
      tenant: string,
      empresa: string,
      m: { para: string; assunto: string; texto: string; nomeRemetente: string; urlAcao?: string },
    ) {
      const { config } = await configEfetiva(tenant, empresa);
      if (!config.smtp) throw Error("E-mail (SMTP) não configurado em Integrações.");
      await enviarEmailTransacional(config.smtp, m, { abrirSmtp: c.abrirSmtp, agora });
    },
  };
  return { servico, notificador, emailTransacional };
}
