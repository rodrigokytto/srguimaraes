/**
 * Cliente dos webservices do eSocial (WsEnviarLoteEventos e WsConsultarLoteEventos, pacote de comunicação v1.6).
 *
 * - SOAP 1.1 sobre HTTPS com autenticação mútua pelo certificado A1 da empresa (o mesmo que assina os eventos).
 * - Ambiente escolhido por ESOCIAL_AMBIENTE (`restrita` ou `producao`); sem a variável, nada é enviado.
 * - O transporte é injetado (testes e diagnóstico usam um falso); o padrão usa `node:https`.
 * - O retorno é lido como veio do governo: protocolo, código e ocorrências. Nenhum código de sucesso é presumido.
 */
import { request } from "node:https";
import { rootCertificates } from "node:tls";
import { XMLParser } from "fast-xml-parser";
import { montarConsulta } from "./erp-esocial-xml.ts";

export type AmbienteEsocial = "restrita" | "producao";

/** Endereços oficiais (Manual do Desenvolvedor do eSocial). */
export const URLS_ESOCIAL: Record<AmbienteEsocial, { envio: string; consulta: string }> = {
  restrita: {
    envio:
      "https://webservices.producaorestrita.esocial.gov.br/servicos/empregador/enviarloteeventos/WsEnviarLoteEventos.svc",
    consulta:
      "https://webservices.producaorestrita.esocial.gov.br/servicos/empregador/consultarloteeventos/WsConsultarLoteEventos.svc",
  },
  producao: {
    envio: "https://webservices.envio.esocial.gov.br/servicos/empregador/enviarloteeventos/WsEnviarLoteEventos.svc",
    consulta:
      "https://webservices.consulta.esocial.gov.br/servicos/empregador/consultarloteeventos/WsConsultarLoteEventos.svc",
  },
};

const NS_WS_ENVIO = "http://www.esocial.gov.br/servicos/empregador/lote/eventos/envio/v1_1_0";
const NS_WS_CONSULTA =
  "http://www.esocial.gov.br/servicos/empregador/lote/eventos/envio/consulta/retornoProcessamento/v1_1_0";
const ACAO_ENVIO = `${NS_WS_ENVIO}/ServicoEnviarLoteEventos/EnviarLoteEventos`;
const ACAO_CONSULTA = `${NS_WS_CONSULTA}/ServicoConsultarLoteEventos/ConsultarLoteEventos`;

/** Pedido HTTPS com certificado de cliente. */
export interface PedidoEsocial {
  url: string;
  acaoSoap: string;
  corpo: string;
  chavePem: string;
  certificadoPem: string;
}
export type TransporteEsocial = (p: PedidoEsocial) => Promise<{ status: number; corpo: string }>;

export class ErroComunicacaoEsocial extends Error {}

/** Ambiente pela variável; qualquer outro valor (ou vazio) é tratado como não configurado. */
export function lerAmbienteEsocial(valor: string | undefined): AmbienteEsocial | null {
  return valor === "restrita" || valor === "producao" ? valor : null;
}

const LIMITE_RESPOSTA = 5 * 1024 * 1024;

/**
 * Transporte padrão: HTTPS com o A1 como certificado de cliente. `caExtra` (PEM) soma autoridades à lista do Node,
 * para quando a cadeia do servidor do governo não estiver nela (ESOCIAL_CA_PEM).
 */
export function transporteHttps(caExtra?: string, tempoMs = 60_000): TransporteEsocial {
  return (p) =>
    new Promise((resolve, reject) => {
      const u = new URL(p.url);
      if (u.protocol !== "https:") return reject(new ErroComunicacaoEsocial("Endereço do eSocial sem HTTPS."));
      const corpo = Buffer.from(p.corpo, "utf8");
      const req = request(
        {
          hostname: u.hostname,
          port: u.port || 443,
          path: u.pathname + u.search,
          method: "POST",
          key: p.chavePem,
          cert: p.certificadoPem,
          ca: caExtra ? [...rootCertificates, caExtra] : undefined,
          timeout: tempoMs,
          headers: {
            "content-type": "text/xml; charset=utf-8",
            soapaction: `"${p.acaoSoap}"`,
            "content-length": corpo.length,
          },
        },
        (res) => {
          const partes: Buffer[] = [];
          let total = 0;
          res.on("data", (c: Buffer) => {
            total += c.length;
            if (total > LIMITE_RESPOSTA) {
              req.destroy(new ErroComunicacaoEsocial("Resposta do eSocial grande demais."));
              return;
            }
            partes.push(c);
          });
          res.on("end", () => resolve({ status: res.statusCode ?? 0, corpo: Buffer.concat(partes).toString("utf8") }));
          res.on("error", reject);
        },
      );
      req.on("timeout", () => req.destroy(new ErroComunicacaoEsocial("Tempo esgotado falando com o eSocial.")));
      req.on("error", (e) =>
        reject(e instanceof ErroComunicacaoEsocial ? e : new ErroComunicacaoEsocial("Falha de conexão com o eSocial.")),
      );
      req.end(corpo);
    });
}

const envelope = (ns: string, operacao: string, parametro: string, conteudo: string) =>
  `<soapenv:Envelope xmlns:soapenv="http://schemas.xmlsoap.org/soap/envelope/" xmlns:v1="${ns}">` +
  `<soapenv:Header/><soapenv:Body><v1:${operacao}><v1:${parametro}>${conteudo}</v1:${parametro}></v1:${operacao}>` +
  "</soapenv:Body></soapenv:Envelope>";

const leitor = new XMLParser({
  ignoreAttributes: false,
  attributeNamePrefix: "@",
  removeNSPrefix: true,
  parseTagValue: false,
  parseAttributeValue: false,
  trimValues: true,
});

type No = Record<string, unknown>;
/** Primeiro nó com a chave, em qualquer profundidade (o retorno vem embrulhado no SOAP). */
function achar(n: unknown, chave: string): unknown {
  if (!n || typeof n !== "object") return undefined;
  if (Array.isArray(n)) {
    for (const x of n) {
      const r = achar(x, chave);
      if (r !== undefined) return r;
    }
    return undefined;
  }
  const o = n as No;
  if (chave in o) return o[chave];
  for (const v of Object.values(o)) {
    const r = achar(v, chave);
    if (r !== undefined) return r;
  }
  return undefined;
}
const lista = <T>(v: T | T[] | undefined | null): T[] => (v == null ? [] : Array.isArray(v) ? v : [v]);
const texto = (v: unknown) => (typeof v === "string" ? v : typeof v === "number" ? String(v) : null);

export interface OcorrenciaEsocial {
  codigo: string | null;
  descricao: string;
  tipo: string | null;
  localizacao: string | null;
}
const ocorrencias = (n: unknown): OcorrenciaEsocial[] =>
  lista((achar(n, "ocorrencias") as No | undefined)?.ocorrencia as No | No[] | undefined).map((o) => ({
    codigo: texto(o.codigo),
    descricao: (texto(o.descricao) ?? "").slice(0, 1000),
    tipo: texto(o.tipo),
    localizacao: texto(o.localizacao),
  }));

function lerSoap(corpo: string, status: number, raiz: string): No {
  let doc: unknown;
  try {
    doc = leitor.parse(corpo);
  } catch {
    throw new ErroComunicacaoEsocial(`Resposta ilegível do eSocial (HTTP ${status}).`);
  }
  const falha = achar(doc, "Fault") as No | undefined;
  if (falha)
    throw new ErroComunicacaoEsocial(
      `O eSocial recusou a chamada: ${String(texto(falha.faultstring) ?? "falha SOAP").slice(0, 300)}`,
    );
  const r = achar(doc, raiz) as No | undefined;
  if (!r) throw new ErroComunicacaoEsocial(`Resposta do eSocial sem ${raiz} (HTTP ${status}).`);
  return r;
}

export interface RetornoEnvioLote {
  cdResposta: number;
  descResposta: string;
  protocolo: string | null;
  dhRecepcao: string | null;
  ocorrencias: OcorrenciaEsocial[];
}

export interface RetornoEventoEsocial {
  id: string;
  cdResposta: number | null;
  descResposta: string | null;
  recibo: string | null;
  ocorrencias: OcorrenciaEsocial[];
}
export interface RetornoProcessamentoLote {
  cdResposta: number;
  descResposta: string;
  tempoEstimadoConclusao: number | null;
  ocorrencias: OcorrenciaEsocial[];
  eventos: RetornoEventoEsocial[];
}

export class ClienteEsocial {
  private readonly ambiente: AmbienteEsocial;
  private readonly transporte: TransporteEsocial;
  private readonly urls: { envio: string; consulta: string };
  constructor(d: {
    ambiente: AmbienteEsocial;
    transporte: TransporteEsocial;
    urls?: { envio: string; consulta: string };
  }) {
    this.ambiente = d.ambiente;
    this.transporte = d.transporte;
    this.urls = d.urls ?? URLS_ESOCIAL[d.ambiente];
  }

  /** tpAmb dos eventos: 1 produção, 2 produção restrita. */
  get tpAmb(): 1 | 2 {
    return this.ambiente === "producao" ? 1 : 2;
  }

  async enviarLote(lote: string, cert: { chavePem: string; certificadoPem: string }): Promise<RetornoEnvioLote> {
    const r = await this.transporte({
      url: this.urls.envio,
      acaoSoap: ACAO_ENVIO,
      corpo: envelope(NS_WS_ENVIO, "EnviarLoteEventos", "loteEventos", lote),
      ...cert,
    });
    const ret = lerSoap(r.corpo, r.status, "retornoEnvioLoteEventos");
    const status = (ret.status ?? {}) as No;
    return {
      cdResposta: Number(texto(status.cdResposta) ?? 0),
      descResposta: (texto(status.descResposta) ?? "").slice(0, 500),
      protocolo: texto((ret.dadosRecepcaoLote as No | undefined)?.protocoloEnvio),
      dhRecepcao: texto((ret.dadosRecepcaoLote as No | undefined)?.dhRecepcao),
      ocorrencias: ocorrencias(status),
    };
  }

  async consultarLote(
    protocolo: string,
    cert: { chavePem: string; certificadoPem: string },
  ): Promise<RetornoProcessamentoLote> {
    const r = await this.transporte({
      url: this.urls.consulta,
      acaoSoap: ACAO_CONSULTA,
      corpo: envelope(NS_WS_CONSULTA, "ConsultarLoteEventos", "consulta", montarConsulta(protocolo)),
      ...cert,
    });
    const ret = lerSoap(r.corpo, r.status, "retornoProcessamentoLoteEventos");
    const status = (ret.status ?? {}) as No;
    const eventos = lista((ret.retornoEventos as No | undefined)?.evento as No | No[] | undefined).map((e) => {
      const rev = achar(e.retornoEvento, "retornoEvento") as No | undefined;
      const proc = (rev?.processamento ?? {}) as No;
      return {
        id: texto(e["@Id"]) ?? "",
        cdResposta: texto(proc.cdResposta) ? Number(texto(proc.cdResposta)) : null,
        descResposta: texto(proc.descResposta)?.slice(0, 500) ?? null,
        recibo: texto((rev?.recibo as No | undefined)?.nrRecibo),
        ocorrencias: ocorrencias(proc),
      };
    });
    const tempo = texto(status.tempoEstimadoConclusao);
    return {
      cdResposta: Number(texto(status.cdResposta) ?? 0),
      descResposta: (texto(status.descResposta) ?? "").slice(0, 500),
      tempoEstimadoConclusao: tempo ? Number(tempo) : null,
      ocorrencias: ocorrencias(status),
      eventos,
    };
  }
}
