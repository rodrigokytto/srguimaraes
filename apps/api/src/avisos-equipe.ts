import { createCipheriv, createDecipheriv, hkdfSync, randomBytes, randomUUID } from "node:crypto";
import type { Duplex } from "node:stream";
import type { RepositorioRegistros } from "@plataforma/db";
import {
  type AcaoWaha,
  type AlertaEquipeRegistrado,
  type CategoriaAlertaEquipe,
  type DiagnosticoFontesAlertasEquipe,
  type EntradaAvisosValida,
  type Notificador,
  REGRAS_ALERTAS_PADRAO,
  type RegrasAlertasEquipe,
  type RespostaWaha,
  type ResultadoAvaliacaoAlertasEquipe,
  regrasAlertasEquipe,
  type ServicoAvisos,
  type SeveridadeAlertaEquipe,
  type StatusEntregaAlertaEquipe,
  type VisaoAvisos,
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
 * - Alertas operacionais (Certificado A1 do cofre fiscal, Índices de construção de fonte real e Pedidos LGPD
 *   gravados em banco) usam exclusivamente os destinatários cadastrados da equipe, sem número ou texto livres,
 *   sem dados pessoais nas mensagens e marcando "entregue" somente quando o WAHA confirmar HTTP 2xx.
 */

interface Registro {
  ligado: boolean;
  emails: string[];
  whatsapp: string[];
  smtp: { host: string; porta: number; usuario: string; remetente: string; senha: string | null } | null;
  waha: { url: string; sessao: string; chave: string | null } | null;
  regrasAlertas?: RegrasAlertasEquipe;
  atualizadoEm: string;
  atualizadoPor: string;
}

export interface FonteCertificadoAlerta {
  situacao: "ausente" | "vencido" | "vencendo" | "valido";
  origem: "plataforma" | "ambiente" | null;
  utilizavel?: boolean;
  certificado: {
    titular: string;
    documentoTitular: string | null;
    emissor: string;
    validoDe?: string;
    validoAte: string;
    diasParaVencer: number;
  } | null;
}

export interface IndiceInccGravado {
  tipo: "incc";
  referencia: string;
  variacaoMensalPct: number;
  acumulado12mPct: number;
  fonte: string;
  atualizadoEm: string;
}

export interface IndiceCubMtGravado {
  tipo: "cub_mt";
  referencia: string;
  padraoR1NormalM2: number;
  padraoR1AltoM2: number;
  variacaoMensalPct: number;
  registradoPor: string;
  fonte: string;
  atualizadoEm: string;
}

export interface IndiceSinapiGravado {
  tipo: "sinapi";
  referencia: string;
  custoMedioM2Mt: number;
  variacaoMensalPct: number | null;
  desoneracao: string;
  nomeArquivo: string;
  fonte: string;
  atualizadoEm: string;
}

export interface PedidoLgpdGravado {
  id: string;
  protocolo: string;
  titularNome: string;
  titularCpf: string;
  titularEmail: string;
  tipoDireito:
    | "ConfirmacaoTratamento"
    | "AcessoDados"
    | "CorrecaoDados"
    | "AnonimizacaoBloqueio"
    | "Portabilidade"
    | "Eliminacao"
    | "RevogacaoConsentimento";
  artigoLgpd: string;
  justificativa: string;
  dataSolicitacao: string;
  prazoLegalDias: number;
  status: "em_analise_dpo" | "atendido" | "indeferido_cumprimento_legal";
  parecerDpo: string;
  hashCertificado: string;
  criadoEm?: string;
}

/**
 * Remove qualquer padrão de dado pessoal (CPF formatado ou de 11 dígitos após dois-pontos, e-mail e telefone)
 * de textos de alerta antes de gravar ou enviar ao WAHA/SMTP.
 */
export function removerDadosPessoaisTextoAlerta(texto: string): string {
  return texto
    .replace(/\bTitular:\s*[^·\n,;|]+/gi, "[Titular omitido]")
    .replace(/\b\d{3}\.?\d{3}\.?\d{3}-?\d{2}\b/g, "[CPF omitido]")
    .replace(/:\s*\d{11}\b/g, "")
    .replace(/[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/g, "[e-mail omitido]")
    .replace(/(?:\+?55\s*)?\(?\d{2}\)?\s*9?\d{4}[-\s]?\d{4}\b/g, "[telefone omitido]");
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

function normalizarRegras(r?: Partial<RegrasAlertasEquipe> | null): RegrasAlertasEquipe {
  const validado = regrasAlertasEquipe.safeParse(r ?? {});
  return validado.success
    ? validado.data
    : {
        certificadoA1: { ...REGRAS_ALERTAS_PADRAO.certificadoA1 },
        indicesConstrucao: { ...REGRAS_ALERTAS_PADRAO.indicesConstrucao },
        pedidosLgpd: { ...REGRAS_ALERTAS_PADRAO.pedidosLgpd },
      };
}

export function criarServicoAvisos(c: {
  repositorio: RepositorioRegistros;
  segredo: string | undefined;
  env: NodeJS.ProcessEnv;
  escopoAmbiente?: () => Promise<{ tenantId: string; empresaId: string } | null>;
  /** Leitura da validade real do certificado ICP-Brasil A1 a partir do cofre fiscal/documentos. */
  situacaoCertificado?: (tenant: string, empresa: string) => Promise<FonteCertificadoAlerta | null>;
  /** Coletor opcional da série oficial INCC-M (BACEN SGS 189) quando ainda não gravada no banco. */
  coletarIncc?: () => Promise<{
    referencia: string;
    variacaoMensalPct: number;
    acumulado12mPct: number;
    fonte: string;
  } | null>;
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
  ): Promise<{
    config: ConfigNotificador;
    origem: VisaoAvisos["origem"];
    reg: Registro | null;
    regras: RegrasAlertasEquipe;
  }> {
    const reg = await ler(tenant, empresa);
    if (!reg) {
      const env = await ambienteDaEmpresa(tenant, empresa);
      const vazio = !env.smtp && !env.waha && !env.emails.length && !env.whatsapp.length;
      return {
        config: env,
        origem: vazio ? "vazia" : "ambiente",
        reg: null,
        regras: normalizarRegras(null),
      };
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
    return { config, origem: "plataforma", reg, regras: normalizarRegras(reg.regrasAlertas) };
  }

  async function visao(tenant: string, empresa: string): Promise<VisaoAvisos> {
    const { config, origem, reg, regras } = await configEfetiva(tenant, empresa).catch(() => ({
      config: { ligado: false, emails: [], whatsapp: [] } as ConfigNotificador,
      origem: "plataforma" as const,
      reg: null,
      regras: normalizarRegras(null),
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
      regrasAlertas: regras,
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

  async function lerFonteCertificado(tenant: string, empresa: string): Promise<FonteCertificadoAlerta> {
    if (c.situacaoCertificado) {
      const s = await c.situacaoCertificado(tenant, empresa).catch(() => null);
      if (s && s.situacao !== "ausente") return s;
    }
    // Fallback para registro "certificado_icp" gravado diretamente no repositório do módulo/teste.
    const reg = await c.repositorio
      .transacao(tenant, async (tx) => {
        return (
          (await tx.obter<{
            info?: {
              titular: string;
              documentoTitular: string | null;
              emissor: string;
              validoDe?: string;
              validoAte: string;
            };
          }>("certificado_icp", "ativo")) ??
          (await tx.obter<{
            info?: {
              titular: string;
              documentoTitular: string | null;
              emissor: string;
              validoDe?: string;
              validoAte: string;
            };
          }>("certificado_icp", empresa))
        );
      })
      .catch(() => null);
    if (reg?.info?.validoAte) {
      const diasParaVencer = Math.floor((Date.parse(reg.info.validoAte) - agora().getTime()) / 86_400_000);
      const situacao = diasParaVencer < 0 ? "vencido" : diasParaVencer <= 30 ? "vencendo" : "valido";
      return {
        situacao,
        origem: "plataforma",
        utilizavel: diasParaVencer >= 0,
        certificado: {
          titular: reg.info.titular,
          documentoTitular: reg.info.documentoTitular,
          emissor: reg.info.emissor,
          validoDe: reg.info.validoDe,
          validoAte: reg.info.validoAte,
          diasParaVencer,
        },
      };
    }
    if (c.situacaoCertificado) {
      const s = await c.situacaoCertificado(tenant, empresa).catch(() => null);
      if (s) return s;
    }
    return { situacao: "ausente", origem: null, utilizavel: false, certificado: null };
  }

  async function lerIndicesConstrucao(
    tenant: string,
    empresa: string,
    permitirColetaIncc = false,
  ): Promise<DiagnosticoFontesAlertasEquipe["indicesConstrucao"]> {
    let [incc, cubMt, sinapi] = await c.repositorio
      .transacao(tenant, async (tx) => {
        const i =
          (await tx.obter<IndiceInccGravado>("indices_construcao", `${empresa}:incc_bcb_189`, empresa)) ??
          (await tx.obter<IndiceInccGravado>("indices_construcao", "incc_bcb_189"));
        const cub =
          (await tx.obter<IndiceCubMtGravado>("indices_construcao", `${empresa}:cub_mt`, empresa)) ??
          (await tx.obter<IndiceCubMtGravado>("indices_construcao", "cub_mt"));
        const sin =
          (await tx.obter<IndiceSinapiGravado>("indices_construcao", `${empresa}:sinapi_mt`, empresa)) ??
          (await tx.obter<IndiceSinapiGravado>("indices_construcao", "sinapi_mt"));
        return [i, cub, sin] as const;
      })
      .catch(() => [null, null, null] as const);

    if (!incc && permitirColetaIncc && c.coletarIncc) {
      const coletado = await c.coletarIncc().catch(() => null);
      if (coletado) {
        incc = await gravarIndiceIncc(tenant, empresa, coletado);
      }
    }

    return {
      incc: incc
        ? {
            referencia: incc.referencia,
            variacaoMensalPct: incc.variacaoMensalPct,
            acumulado12mPct: incc.acumulado12mPct,
            fonte: incc.fonte,
            atualizadoEm: incc.atualizadoEm,
          }
        : null,
      cubMt: cubMt
        ? {
            referencia: cubMt.referencia,
            padraoR1NormalM2: cubMt.padraoR1NormalM2,
            padraoR1AltoM2: cubMt.padraoR1AltoM2,
            variacaoMensalPct: cubMt.variacaoMensalPct,
            fonte: cubMt.fonte,
            atualizadoEm: cubMt.atualizadoEm,
          }
        : null,
      sinapi: sinapi
        ? {
            referencia: sinapi.referencia,
            custoMedioM2Mt: sinapi.custoMedioM2Mt,
            variacaoMensalPct: sinapi.variacaoMensalPct,
            desoneracao: sinapi.desoneracao,
            fonte: sinapi.fonte,
            atualizadoEm: sinapi.atualizadoEm,
          }
        : null,
    };
  }

  async function listarPedidosLgpd(tenant: string, empresa: string): Promise<PedidoLgpdGravado[]> {
    return c.repositorio
      .transacao(tenant, async (tx) => {
        const daEmpresa = await tx.listar<PedidoLgpdGravado>("lgpd_pedidos_titular", empresa);
        if (daEmpresa.length > 0) return daEmpresa;
        return tx.listar<PedidoLgpdGravado>("lgpd_pedidos_titular");
      })
      .catch(() => []);
  }

  async function listarAlertasRegistrados(
    tenant: string,
    empresa: string,
    limite = 20,
  ): Promise<AlertaEquipeRegistrado[]> {
    const todos = await c.repositorio
      .transacao(tenant, (tx) => tx.listar<AlertaEquipeRegistrado>("mercado_alertas_equipe", empresa))
      .catch(() => []);
    return todos.sort((a, b) => b.criadoEm.localeCompare(a.criadoEm)).slice(0, limite);
  }

  /**
   * Dispara um alerta operacional exclusivamente para os destinatários cadastrados da equipe.
   * - Remove qualquer padrão de dado pessoal antes de montar a mensagem e de gravar.
   * - Marca "entregue" SOMENTE quando o WAHA confirmar a entrega (HTTP 2xx).
   */
  async function dispararAlertaOperacional(
    tenant: string,
    empresa: string,
    entrada: {
      chave: string;
      categoria: CategoriaAlertaEquipe;
      severidade: SeveridadeAlertaEquipe;
      titulo: string;
      resumo: string;
      linhasDetalhe: string[];
    },
  ): Promise<AlertaEquipeRegistrado> {
    const existentes = await c.repositorio
      .transacao(tenant, (tx) => tx.listar<AlertaEquipeRegistrado>("mercado_alertas_equipe", empresa))
      .catch(() => []);
    const anterior = existentes.find((a) => a.chave === entrada.chave);
    if (anterior && anterior.statusEntrega === "entregue") {
      return anterior;
    }

    const { config } = await configEfetiva(tenant, empresa);
    const tituloLimpo = removerDadosPessoaisTextoAlerta(entrada.titulo);
    const resumoLimpo = removerDadosPessoaisTextoAlerta(entrada.resumo);
    const linhasLimpas = entrada.linhasDetalhe.map(removerDadosPessoaisTextoAlerta);

    const textoMensagem = removerDadosPessoaisTextoAlerta(
      [`*Alerta à equipe · ${tituloLimpo}*`, resumoLimpo, ...linhasLimpas.map((l) => `• ${l}`)].join("\n"),
    );
    const htmlMensagem = removerDadosPessoaisTextoAlerta(
      `<p><strong>Alerta à equipe · ${tituloLimpo}</strong></p><p>${resumoLimpo}</p><ul>${linhasLimpas.map((l) => `<li>${l}</li>`).join("")}</ul>`,
    );

    const destinatariosMascarados = config.whatsapp.map((n) => mascarar(n)).filter((n): n is string => Boolean(n));

    let statusEntrega: StatusEntregaAlertaEquipe;
    let detalheEntrega: string;
    let entregueEm: string | null = null;
    const instante = agora().toISOString();

    if (!config.ligado) {
      statusEntrega = "desligado";
      detalheEntrega = "Avisos desligados em Integrações; nenhuma mensagem foi enviada ao WAHA.";
    } else if (!config.waha || !enderecoWahaPermitido(config.waha.url) || config.whatsapp.length === 0) {
      statusEntrega = "sem_canal";
      detalheEntrega =
        config.whatsapp.length === 0
          ? "Nenhum número da equipe cadastrado em Integrações."
          : "Servidor WAHA não configurado em Integrações.";
    } else {
      const resultados = await criarNotificador(config, { abrirSmtp: c.abrirSmtp, requisitar, agora }).enviar({
        chave: entrada.chave,
        tipo: "alerta",
        assunto: `Alerta à equipe: ${tituloLimpo}`,
        texto: textoMensagem,
        html: htmlMensagem,
      });
      const resWhatsapp = resultados.find((r) => r.canal === "whatsapp");
      if (resWhatsapp?.ok === true) {
        statusEntrega = "entregue";
        detalheEntrega = resWhatsapp.detalhe;
        entregueEm = instante;
      } else {
        statusEntrega = "falhou";
        detalheEntrega = resWhatsapp?.detalhe ?? "O servidor WAHA não confirmou a entrega da mensagem.";
      }
    }

    const registro: AlertaEquipeRegistrado = {
      id: anterior?.id ?? randomUUID(),
      chave: entrada.chave,
      categoria: entrada.categoria,
      severidade: entrada.severidade,
      titulo: tituloLimpo,
      resumo: resumoLimpo,
      destinatarios: destinatariosMascarados,
      statusEntrega,
      detalheEntrega,
      criadoEm: instante,
      entregueEm,
    };

    await c.repositorio.transacao(tenant, (tx) => tx.salvar("mercado_alertas_equipe", registro.id, empresa, registro));
    return registro;
  }

  async function avaliarAlertasOperacionais(
    tenant: string,
    empresa: string,
    _ator = "sistema",
  ): Promise<ResultadoAvaliacaoAlertasEquipe> {
    const { regras } = await configEfetiva(tenant, empresa);
    const [fonteCert, indices, pedidos] = await Promise.all([
      lerFonteCertificado(tenant, empresa),
      lerIndicesConstrucao(tenant, empresa, true),
      listarPedidosLgpd(tenant, empresa),
    ]);

    const cert = fonteCert.certificado;
    const diasParaVencer = cert ? Math.floor((Date.parse(cert.validoAte) - agora().getTime()) / 86_400_000) : null;
    const situacaoCert: DiagnosticoFontesAlertasEquipe["certificadoA1"]["situacao"] = !cert
      ? "ausente"
      : diasParaVencer! < 0
        ? "vencido"
        : diasParaVencer! <= regras.certificadoA1.diasAntecedencia
          ? "vencendo"
          : "valido";
    const dentroDaJanela =
      cert !== null && diasParaVencer !== null && diasParaVencer <= regras.certificadoA1.diasAntecedencia;

    const disparados: AlertaEquipeRegistrado[] = [];

    // 1. Regra de Certificado Digital A1 (validade real do cofre fiscal)
    if (regras.certificadoA1.ativo && cert && diasParaVencer !== null) {
      const dataLimite = new Date(cert.validoAte).toLocaleDateString("pt-BR", { timeZone: "UTC" });
      if (diasParaVencer < 0) {
        disparados.push(
          await dispararAlertaOperacional(tenant, empresa, {
            chave: `certificado_a1:${cert.validoAte}:vencido`,
            categoria: "certificado_a1",
            severidade: "critica",
            titulo: "Certificado Digital A1 vencido no cofre fiscal",
            resumo: `O certificado ICP-Brasil (${cert.titular}) venceu em ${dataLimite} (há ${Math.abs(diasParaVencer)} dia(s)). Substitua o arquivo .pfx/.p12 no cofre fiscal.`,
            linhasDetalhe: [
              `Emissor: ${cert.emissor}`,
              `Validade encerrada em: ${dataLimite}`,
              "Painel: /plataforma/documentos",
            ],
          }),
        );
      } else if (diasParaVencer <= regras.certificadoA1.diasAntecedencia) {
        disparados.push(
          await dispararAlertaOperacional(tenant, empresa, {
            chave: `certificado_a1:${cert.validoAte}:janela-${regras.certificadoA1.diasAntecedencia}`,
            categoria: "certificado_a1",
            severidade: diasParaVencer <= 7 ? "critica" : "alta",
            titulo: `Certificado Digital A1 vence em ${diasParaVencer} dia(s)`,
            resumo: `O certificado ICP-Brasil (${cert.titular}) vence em ${dataLimite}, dentro da antecedência configurada de ${regras.certificadoA1.diasAntecedencia} dias.`,
            linhasDetalhe: [
              `Emissor: ${cert.emissor}`,
              `Dias restantes: ${diasParaVencer}`,
              "Painel: /plataforma/documentos",
            ],
          }),
        );
      }
    }

    // 2. Regra de Índices de Construção (INCC BACEN SGS 189, CUB-MT e SINAPI gravados em banco)
    if (regras.indicesConstrucao.ativo) {
      const limiar = regras.indicesConstrucao.limiarVariacaoPct;
      if (indices.incc && Math.abs(indices.incc.variacaoMensalPct) >= limiar) {
        const v = indices.incc.variacaoMensalPct;
        const sinal = v >= 0 ? "+" : "";
        disparados.push(
          await dispararAlertaOperacional(tenant, empresa, {
            chave: `indice:incc:${indices.incc.referencia}:${v.toFixed(2)}`,
            categoria: "indices_construcao",
            severidade: Math.abs(v) >= limiar * 2 ? "critica" : "alta",
            titulo: `INCC-M (${indices.incc.referencia}) variou ${sinal}${v.toFixed(2)}% no mês`,
            resumo: `Variação mensal de ${sinal}${v.toFixed(2)}% (acumulado 12m: ${indices.incc.acumulado12mPct >= 0 ? "+" : ""}${indices.incc.acumulado12mPct.toFixed(2)}%) atingiu o limiar de ${limiar.toFixed(2)}%.`,
            linhasDetalhe: [
              `Fonte oficial: ${indices.incc.fonte}`,
              `Referência: ${indices.incc.referencia}`,
              "Painel: /plataforma/construtora",
            ],
          }),
        );
      }
      if (indices.cubMt && Math.abs(indices.cubMt.variacaoMensalPct) >= limiar) {
        const v = indices.cubMt.variacaoMensalPct;
        const sinal = v >= 0 ? "+" : "";
        disparados.push(
          await dispararAlertaOperacional(tenant, empresa, {
            chave: `indice:cub_mt:${indices.cubMt.referencia}:${v.toFixed(2)}`,
            categoria: "indices_construcao",
            severidade: Math.abs(v) >= limiar * 2 ? "critica" : "alta",
            titulo: `CUB-MT (${indices.cubMt.referencia}) variou ${sinal}${v.toFixed(2)}% no mês`,
            resumo: `CUB-MT R1-Normal em R$ ${indices.cubMt.padraoR1NormalM2.toLocaleString("pt-BR", { minimumFractionDigits: 2 })}/m² (${sinal}${v.toFixed(2)}%), acima do limiar de ${limiar.toFixed(2)}%.`,
            linhasDetalhe: [
              `Fonte: ${indices.cubMt.fonte}`,
              `Padrão R1-Alto: R$ ${indices.cubMt.padraoR1AltoM2.toLocaleString("pt-BR", { minimumFractionDigits: 2 })}/m²`,
              "Painel: /plataforma/construtora",
            ],
          }),
        );
      }
      if (
        indices.sinapi &&
        indices.sinapi.variacaoMensalPct !== null &&
        Math.abs(indices.sinapi.variacaoMensalPct) >= limiar
      ) {
        const v = indices.sinapi.variacaoMensalPct;
        const sinal = v >= 0 ? "+" : "";
        disparados.push(
          await dispararAlertaOperacional(tenant, empresa, {
            chave: `indice:sinapi:${indices.sinapi.referencia}:${v.toFixed(2)}`,
            categoria: "indices_construcao",
            severidade: Math.abs(v) >= limiar * 2 ? "critica" : "alta",
            titulo: `SINAPI-MT (${indices.sinapi.referencia}) variou ${sinal}${v.toFixed(2)}% no mês`,
            resumo: `Custo médio SINAPI-MT em R$ ${indices.sinapi.custoMedioM2Mt.toLocaleString("pt-BR", { minimumFractionDigits: 2 })}/m² (${indices.sinapi.desoneracao}), superando o limiar de ${limiar.toFixed(2)}%.`,
            linhasDetalhe: [
              `Fonte: ${indices.sinapi.fonte}`,
              `Referência: ${indices.sinapi.referencia}`,
              "Painel: /plataforma/construtora",
            ],
          }),
        );
      }
    }

    // 3. Regra de Pedidos LGPD gravados em banco (zero dados pessoais na mensagem)
    const emAnalise = pedidos.filter((p) => p.status === "em_analise_dpo");
    if (regras.pedidosLgpd.ativo) {
      for (const pedido of emAnalise) {
        if (pedido.prazoLegalDias <= regras.pedidosLgpd.diasPrazoAlerta) {
          disparados.push(
            await dispararAlertaOperacional(tenant, empresa, {
              chave: `lgpd:${pedido.protocolo}`,
              categoria: "pedido_lgpd",
              severidade: "critica",
              titulo: `Novo pedido LGPD protocolado (${pedido.protocolo})`,
              resumo: `Direito solicitado: ${pedido.tipoDireito} (${pedido.artigoLgpd}). Prazo legal de atendimento: ${pedido.prazoLegalDias} dias corridos (Art. 19, II). Dados pessoais do titular omitidos por segurança.`,
              linhasDetalhe: [
                `Protocolo: ${pedido.protocolo}`,
                `Direito (Art. 18): ${pedido.tipoDireito}`,
                "Privacidade: nenhum dado pessoal do titular trafega em mensagens de alerta.",
                "Painel autenticado: /plataforma/ia-governanca-lgpd",
              ],
            }),
          );
        }
      }
    }

    const diagnostico: DiagnosticoFontesAlertasEquipe = {
      certificadoA1: {
        situacao: situacaoCert,
        origem: fonteCert.origem,
        titular: cert ? removerDadosPessoaisTextoAlerta(cert.titular) : null,
        emissor: cert?.emissor ?? null,
        validoAte: cert?.validoAte ?? null,
        diasParaVencer,
        dentroDaJanela,
      },
      indicesConstrucao: indices,
      pedidosLgpd: {
        totalGravados: pedidos.length,
        emAnalise: emAnalise.length,
        protocolosEmAnalise: emAnalise.map((p) => ({
          protocolo: p.protocolo,
          tipoDireito: p.tipoDireito,
          artigoLgpd: p.artigoLgpd,
          dataSolicitacao: p.dataSolicitacao,
          prazoLegalDias: p.prazoLegalDias,
        })),
      },
    };

    return {
      avaliadoEm: agora().toISOString(),
      fontes: diagnostico,
      disparados,
      ultimosAlertas: await listarAlertasRegistrados(tenant, empresa, 20),
    };
  }

  async function gravarIndiceIncc(
    tenant: string,
    empresa: string,
    dados: { referencia: string; variacaoMensalPct: number; acumulado12mPct: number; fonte?: string },
  ): Promise<IndiceInccGravado> {
    const registro: IndiceInccGravado = {
      tipo: "incc",
      referencia: dados.referencia,
      variacaoMensalPct: dados.variacaoMensalPct,
      acumulado12mPct: dados.acumulado12mPct,
      fonte: dados.fonte ?? "Banco Central do Brasil (SGS Série 189 - INCC-M)",
      atualizadoEm: agora().toISOString(),
    };
    await c.repositorio.transacao(tenant, async (tx) => {
      await tx.salvar("indices_construcao", `${empresa}:incc_bcb_189`, empresa, registro);
      await tx.salvar("indices_construcao", "incc_bcb_189", empresa, registro);
    });
    return registro;
  }

  async function gravarIndiceCubMt(
    tenant: string,
    empresa: string,
    dados: {
      referencia: string;
      padraoR1NormalM2: number;
      padraoR1AltoM2: number;
      variacaoMensalPct: number;
      registradoPor: string;
    },
  ): Promise<{ indice: IndiceCubMtGravado; avaliacao: ResultadoAvaliacaoAlertasEquipe }> {
    const registro: IndiceCubMtGravado = {
      tipo: "cub_mt",
      referencia: dados.referencia,
      padraoR1NormalM2: dados.padraoR1NormalM2,
      padraoR1AltoM2: dados.padraoR1AltoM2,
      variacaoMensalPct: dados.variacaoMensalPct,
      registradoPor: dados.registradoPor,
      fonte: "Sinduscon-MT (CUB-MT gravado em banco)",
      atualizadoEm: agora().toISOString(),
    };
    await c.repositorio.transacao(tenant, async (tx) => {
      await tx.salvar("indices_construcao", `${empresa}:cub_mt`, empresa, registro);
      await tx.salvar("indices_construcao", "cub_mt", empresa, registro);
    });
    const avaliacao = await avaliarAlertasOperacionais(tenant, empresa, dados.registradoPor);
    return { indice: registro, avaliacao };
  }

  async function gravarIndiceSinapi(
    tenant: string,
    empresa: string,
    dados: {
      referencia: string;
      custoMedioM2Mt: number;
      variacaoMensalPct?: number | null;
      desoneracao: string;
      nomeArquivo: string;
    },
  ): Promise<{ indice: IndiceSinapiGravado; avaliacao: ResultadoAvaliacaoAlertasEquipe }> {
    const anterior = await c.repositorio
      .transacao(tenant, async (tx) => {
        return (
          (await tx.obter<IndiceSinapiGravado>("indices_construcao", `${empresa}:sinapi_mt`, empresa)) ??
          (await tx.obter<IndiceSinapiGravado>("indices_construcao", "sinapi_mt"))
        );
      })
      .catch(() => null);
    const variacaoCalculada =
      dados.variacaoMensalPct !== undefined
        ? dados.variacaoMensalPct
        : anterior && anterior.custoMedioM2Mt > 0 && anterior.referencia !== dados.referencia
          ? Math.round(((dados.custoMedioM2Mt - anterior.custoMedioM2Mt) / anterior.custoMedioM2Mt) * 10000) / 100
          : null;

    const registro: IndiceSinapiGravado = {
      tipo: "sinapi",
      referencia: dados.referencia,
      custoMedioM2Mt: dados.custoMedioM2Mt,
      variacaoMensalPct: variacaoCalculada,
      desoneracao: dados.desoneracao,
      nomeArquivo: dados.nomeArquivo,
      fonte: "SINAPI / IBGE & Caixa (gravado em banco)",
      atualizadoEm: agora().toISOString(),
    };
    await c.repositorio.transacao(tenant, async (tx) => {
      await tx.salvar("indices_construcao", `${empresa}:sinapi_mt`, empresa, registro);
      await tx.salvar("indices_construcao", "sinapi_mt", empresa, registro);
    });
    const avaliacao = await avaliarAlertasOperacionais(tenant, empresa, "sinapi");
    return { indice: registro, avaliacao };
  }

  async function registrarPedidoLgpd(
    tenant: string,
    empresa: string,
    pedido: PedidoLgpdGravado,
  ): Promise<{ pedido: PedidoLgpdGravado; alerta: AlertaEquipeRegistrado | null }> {
    const gravado: PedidoLgpdGravado = {
      ...pedido,
      criadoEm: pedido.criadoEm ?? agora().toISOString(),
    };
    await c.repositorio.transacao(tenant, (tx) => tx.salvar("lgpd_pedidos_titular", gravado.id, empresa, gravado));
    const { regras } = await configEfetiva(tenant, empresa);
    let alerta: AlertaEquipeRegistrado | null = null;
    if (regras.pedidosLgpd.ativo && gravado.status === "em_analise_dpo") {
      alerta = await dispararAlertaOperacional(tenant, empresa, {
        chave: `lgpd:${gravado.protocolo}`,
        categoria: "pedido_lgpd",
        severidade: "critica",
        titulo: `Novo pedido LGPD protocolado (${gravado.protocolo})`,
        resumo: `Direito solicitado: ${gravado.tipoDireito} (${gravado.artigoLgpd}). Prazo legal de atendimento: ${gravado.prazoLegalDias} dias corridos (Art. 19, II). Dados pessoais do titular omitidos por segurança.`,
        linhasDetalhe: [
          `Protocolo: ${gravado.protocolo}`,
          `Direito (Art. 18): ${gravado.tipoDireito}`,
          "Privacidade: nenhum dado pessoal do titular trafega em mensagens de alerta.",
          "Painel autenticado: /plataforma/ia-governanca-lgpd",
        ],
      });
    }
    return { pedido: gravado, alerta };
  }

  async function deliberarPedidoLgpd(
    tenant: string,
    empresa: string,
    idOuProtocolo: string,
    deliberacao: {
      status: PedidoLgpdGravado["status"];
      parecerDpo: string;
      deliberadoPor?: string;
    },
  ): Promise<{ pedido: PedidoLgpdGravado | null; avaliacao: ResultadoAvaliacaoAlertasEquipe }> {
    const todos = await listarPedidosLgpd(tenant, empresa);
    const alvo = todos.find((p) => p.id === idOuProtocolo || p.protocolo === idOuProtocolo);
    if (!alvo) {
      const avaliacao = await avaliarAlertasOperacionais(tenant, empresa, deliberacao.deliberadoPor ?? "dpo");
      return { pedido: null, avaliacao };
    }
    const atualizado: PedidoLgpdGravado = {
      ...alvo,
      status: deliberacao.status,
      parecerDpo: deliberacao.parecerDpo.trim() || alvo.parecerDpo,
    };
    await c.repositorio.transacao(tenant, (tx) =>
      tx.salvar("lgpd_pedidos_titular", atualizado.id, empresa, atualizado),
    );
    const avaliacao = await avaliarAlertasOperacionais(tenant, empresa, deliberacao.deliberadoPor ?? "dpo");
    return { pedido: atualizado, avaliacao };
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
        regrasAlertas: normalizarRegras(e.regrasAlertas ?? atual?.regrasAlertas),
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
    async ultimosAlertas(tenant, empresa, limite = 10) {
      const [v, itens] = await Promise.all([visao(tenant, empresa), listarAlertasRegistrados(tenant, empresa, limite)]);
      return {
        ligado: v.ligado,
        canaisProntos: v.canaisProntos,
        regras: v.regrasAlertas,
        itens,
      };
    },
    async avaliarAlertas(tenant, empresa, ator) {
      return avaliarAlertasOperacionais(tenant, empresa, ator);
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
  /** Código solicitado pelo signatário, pelo canal oficial configurado na sua empresa. */
  const whatsappTransacional = {
    async disponivel(tenant: string, empresa: string) {
      const waha = (await configEfetiva(tenant, empresa).catch(() => null))?.config.waha;
      return !!waha && enderecoWahaPermitido(waha.url);
    },
    async enviar(tenant: string, empresa: string, telefone: string, texto: string) {
      if (!/^55\d{10,11}$/.test(telefone)) throw Error("Número de WhatsApp inválido.");
      const { config } = await configEfetiva(tenant, empresa);
      if (!config.waha) throw Error("WhatsApp não configurado em Integrações.");
      const r = await chamarWaha(tenant, empresa, "POST", "/api/sendText", {
        session: config.waha.sessao,
        chatId: `${telefone}@c.us`,
        text: texto,
      });
      if (r.status < 200 || r.status >= 300) throw Error("O Servidor Kytto não confirmou o envio.");
    },
  };
  const alertas = {
    avaliar: avaliarAlertasOperacionais,
    ultimos: listarAlertasRegistrados,
    lerCertificado: lerFonteCertificado,
    lerIndices: lerIndicesConstrucao,
    gravarIndiceIncc,
    gravarIndiceCubMt,
    gravarIndiceSinapi,
    listarPedidosLgpd,
    registrarPedidoLgpd,
    deliberarPedidoLgpd,
  };
  return { servico, notificador, emailTransacional, whatsappTransacional, alertas };
}
export type ServicoAvisosEquipe = ReturnType<typeof criarServicoAvisos>;
