/**
 * Eventos do eSocial gerados a partir da folha gravada, no leiaute S-1.3 (v_S_01_03_00):
 *
 * - S-1200 (remuneração), S-1210 (pagamentos) e S-1299 (fechamento dos periódicos);
 * - validação contra os XSD OFICIAIS do eSocial (`apps/api/esocial/xsd`, origem e sha256 em FONTE.txt) pelo libxml2
 *   compilado em WebAssembly (`xmllint-wasm`, MIT), sem binário nativo;
 * - assinatura XMLDSig enveloped (RSA-SHA256, C14N inclusiva, Reference URI="") com o certificado A1 da empresa
 *   (`xml-crypto`, MIT);
 * - lote de envio (EnvioLoteEventos v1_1_1) para o webservice.
 *
 * Mensagens de erro do XSD saem com o CPF mascarado: nunca vão para log, trilha ou resposta com o documento.
 */
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { SignedXml } from "xml-crypto";
import { validateXML } from "xmllint-wasm";

export const VERSAO_LEIAUTE = "S-1.3 (v_S_01_03_00)";
const V = "v_S_01_03_00";
export const NS_EVENTO = {
  "S-1200": `http://www.esocial.gov.br/schema/evt/evtRemun/${V}`,
  "S-1210": `http://www.esocial.gov.br/schema/evt/evtPgtos/${V}`,
  "S-1299": `http://www.esocial.gov.br/schema/evt/evtFechaEvPer/${V}`,
} as const;
export type TipoEventoFolha = keyof typeof NS_EVENTO;
const XSD_EVENTO: Record<TipoEventoFolha, string> = {
  "S-1200": "evtRemun.xsd",
  "S-1210": "evtPgtos.xsd",
  "S-1299": "evtFechaEvPer.xsd",
};
export const XSD_LOTE_ENVIO = "EnvioLoteEventos-v1_1_1.xsd";
export const XSD_RETORNO_ENVIO = "RetornoEnvioLoteEventos-v1_1_0.xsd";
export const XSD_RETORNO_PROCESSAMENTO = "RetornoProcessamentoLote-v1_3_0.xsd";
export const XSD_CONSULTA = "ConsultaLoteEventos-v1_0_0.xsd";
export const NS_LOTE_ENVIO = "http://www.esocial.gov.br/schema/lote/eventos/envio/v1_1_1";
export const NS_CONSULTA = "http://www.esocial.gov.br/schema/lote/eventos/envio/consulta/retornoProcessamento/v1_0_0";
/** Arquivos que o XSD principal inclui ou importa. */
const DEPENDENCIAS = ["tipos.xsd", "xmldsig-core-schema.xsd"];
/** O webservice aceita no máximo 50 eventos por lote. */
export const MAX_EVENTOS_LOTE = 50;

const DSIG = {
  rsaSha256: "http://www.w3.org/2001/04/xmldsig-more#rsa-sha256",
  sha256: "http://www.w3.org/2001/04/xmlenc#sha256",
  c14n: "http://www.w3.org/TR/2001/REC-xml-c14n-20010315",
  enveloped: "http://www.w3.org/2000/09/xmldsig#enveloped-signature",
};

/** Pasta dos XSD: variável ESOCIAL_XSD_DIR, a do código-fonte (`apps/api/esocial/xsd`) ou a do build (`dist/esocial-xsd`). */
export function pastaXsd(): string {
  const candidatas = [
    process.env.ESOCIAL_XSD_DIR,
    fileURLToPath(new URL("../esocial/xsd/", import.meta.url)),
    fileURLToPath(new URL("./esocial-xsd/", import.meta.url)),
  ].filter((p): p is string => !!p);
  const achada = candidatas.find((p) => existsSync(join(p, "tipos.xsd")));
  if (!achada) throw new Error("XSD do eSocial não encontrados (defina ESOCIAL_XSD_DIR).");
  return achada;
}

const cacheXsd = new Map<string, string>();
const lerXsd = (nome: string) => {
  let c = cacheXsd.get(nome);
  if (c === undefined) {
    c = readFileSync(join(pastaXsd(), nome), "utf8");
    cacheXsd.set(nome, c);
  }
  return { fileName: nome, contents: c };
};

const ERRO_SO_ASSINATURA =
  /Missing child element\(s\)\. Expected is \( \{http:\/\/www\.w3\.org\/2000\/09\/xmldsig#\}Signature \)/;
/** CPF ou CNPJ (sequência de 11 ou mais dígitos) nunca aparece na mensagem; a tag e a regra ficam para quem corrige. */
const mascarar = (m: string) => m.replace(/\d{11,}/g, "[documento]");

/**
 * Valida o XML contra o XSD oficial. Com `semAssinatura`, aceita apenas a falta do <Signature> (conteúdo conferido
 * antes de assinar); qualquer outro erro reprova.
 */
export async function validarXsd(
  xml: string,
  xsd: string,
  opcoes: { semAssinatura?: boolean } = {},
): Promise<{ valido: boolean; erros: string[] }> {
  const r = await validateXML({
    xml: [{ fileName: "evento.xml", contents: xml }],
    schema: [lerXsd(xsd)],
    preload: DEPENDENCIAS.filter((d) => d !== xsd).map(lerXsd),
  });
  const erros = r.errors
    .map((e) => e.message.replace(/^Schemas validity error : /, ""))
    .filter((m) => !(opcoes.semAssinatura && ERRO_SO_ASSINATURA.test(m)))
    .map(mascarar);
  return { valido: erros.length === 0, erros };
}

/** Escape compatível com a forma canônica (C14N): o texto assinado é o mesmo que foi gerado. */
const esc = (v: string) => v.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const reais = (c: number) => (c / 100).toFixed(2);

export interface ConfigEventosEsocial {
  /** Código da lotação tributária cadastrada no S-1020. */
  codLotacao: string;
  /** Identificador da tabela de rubricas cadastrada no S-1010. */
  ideTabRubr: string;
  /** Códigos das rubricas do S-1010 da empresa. */
  rubricas: { salario: string; comissao: string; inss: string; irrf: string };
}

export interface TrabalhadorEsocial {
  cpf: string;
  matricula: string;
  codCategoria: number;
  salarioBaseCentavos: number;
  comissaoCentavos: number;
  inssCentavos: number;
  irrfCentavos: number;
  liquidoCentavos: number;
}

export interface DadosEventosFolha {
  competencia: string;
  cnpjEmpregador: string;
  dataPagamento: string;
  /** 1 = produção; 2 = produção restrita. */
  tpAmb: 1 | 2;
  config: ConfigEventosEsocial;
  trabalhadores: TrabalhadorEsocial[];
}

export interface EventoGerado {
  tipo: TipoEventoFolha;
  id: string;
  xsd: string;
  /** Matrícula do trabalhador (S-1200/S-1210); null no S-1299. */
  matricula: string | null;
  xml: string;
}

const VER_PROC = "plataforma-erp-1.0";

/**
 * Gera S-1200 e S-1210 por trabalhador e o S-1299 da competência. O S-1210 vai no período do pagamento
 * (perApur = mês de dtPgto, perRef = competência); o S-1299 só declara pagamentos se foram no próprio mês.
 */
export function gerarEventosFolha(d: DadosEventosFolha, agora: Date, sequenciaInicial = 0): EventoGerado[] {
  const raiz = d.cnpjEmpregador.slice(0, 8);
  // Id = "ID" + tpInsc + inscrição de 14 posições (raiz completada com zeros) + AAAAMMDDHHMMSS + sequencial (5).
  const carimbo = agora.toISOString().replace(/\D/g, "").slice(0, 14);
  let seq = sequenciaInicial;
  const novoId = () => `ID1${raiz.padEnd(14, "0")}${carimbo}${String(++seq).padStart(5, "0")}`;
  const ideEmpregador = `<ideEmpregador><tpInsc>1</tpInsc><nrInsc>${raiz}</nrInsc></ideEmpregador>`;
  const fimIdeEvento = `<tpAmb>${d.tpAmb}</tpAmb><procEmi>1</procEmi><verProc>${VER_PROC}</verProc></ideEvento>`;
  const perPgto = d.dataPagamento.slice(0, 7);
  const r = d.config.rubricas;
  const eventos: EventoGerado[] = [];
  for (const t of d.trabalhadores) {
    const ideDmDev = esc(`${d.competencia.replace("-", "")}${t.matricula}`.slice(0, 30));
    const itens = (
      [
        [r.salario, t.salarioBaseCentavos],
        [r.comissao, t.comissaoCentavos],
        [r.inss, t.inssCentavos],
        [r.irrf, t.irrfCentavos],
      ] as const
    )
      .filter(([, v]) => v > 0)
      .map(
        ([cod, v]) =>
          `<itensRemun><codRubr>${esc(cod)}</codRubr><ideTabRubr>${esc(d.config.ideTabRubr)}</ideTabRubr><vrRubr>${reais(v)}</vrRubr></itensRemun>`,
      )
      .join("");
    const id1200 = novoId();
    eventos.push({
      tipo: "S-1200",
      id: id1200,
      xsd: XSD_EVENTO["S-1200"],
      matricula: t.matricula,
      xml:
        `<eSocial xmlns="${NS_EVENTO["S-1200"]}"><evtRemun Id="${id1200}">` +
        `<ideEvento><indRetif>1</indRetif><indApuracao>1</indApuracao><perApur>${d.competencia}</perApur>${fimIdeEvento}` +
        `${ideEmpregador}<ideTrabalhador><cpfTrab>${t.cpf}</cpfTrab></ideTrabalhador>` +
        `<dmDev><ideDmDev>${ideDmDev}</ideDmDev><codCateg>${t.codCategoria}</codCateg><infoPerApur>` +
        `<ideEstabLot><tpInsc>1</tpInsc><nrInsc>${d.cnpjEmpregador}</nrInsc><codLotacao>${esc(d.config.codLotacao)}</codLotacao>` +
        `<remunPerApur><matricula>${esc(t.matricula)}</matricula>${itens}</remunPerApur></ideEstabLot></infoPerApur></dmDev>` +
        "</evtRemun></eSocial>",
    });
    const id1210 = novoId();
    eventos.push({
      tipo: "S-1210",
      id: id1210,
      xsd: XSD_EVENTO["S-1210"],
      matricula: t.matricula,
      xml:
        `<eSocial xmlns="${NS_EVENTO["S-1210"]}"><evtPgtos Id="${id1210}">` +
        `<ideEvento><indRetif>1</indRetif><perApur>${perPgto}</perApur>${fimIdeEvento}${ideEmpregador}` +
        `<ideBenef><cpfBenef>${t.cpf}</cpfBenef><infoPgto><dtPgto>${d.dataPagamento}</dtPgto><tpPgto>1</tpPgto>` +
        `<perRef>${d.competencia}</perRef><ideDmDev>${ideDmDev}</ideDmDev><vrLiq>${reais(t.liquidoCentavos)}</vrLiq></infoPgto></ideBenef>` +
        "</evtPgtos></eSocial>",
    });
  }
  const id1299 = novoId();
  eventos.push({
    tipo: "S-1299",
    id: id1299,
    xsd: XSD_EVENTO["S-1299"],
    matricula: null,
    xml:
      `<eSocial xmlns="${NS_EVENTO["S-1299"]}"><evtFechaEvPer Id="${id1299}">` +
      `<ideEvento><indApuracao>1</indApuracao><perApur>${d.competencia}</perApur>${fimIdeEvento}${ideEmpregador}` +
      `<infoFech><evtRemun>${d.trabalhadores.length ? "S" : "N"}</evtRemun><evtPgtos>${perPgto === d.competencia && d.trabalhadores.length ? "S" : "N"}</evtPgtos>` +
      "<evtComProd>N</evtComProd><evtContratAvNP>N</evtContratAvNP><evtInfoComplPer>N</evtInfoComplPer></infoFech>" +
      "</evtFechaEvPer></eSocial>",
  });
  return eventos;
}

/** Assinatura XMLDSig enveloped do documento inteiro (Reference URI=""), como o eSocial exige. */
export function assinarEvento(xml: string, cert: { chavePem: string; certificadoPem: string }): string {
  const sig = new SignedXml({
    privateKey: cert.chavePem,
    publicCert: cert.certificadoPem,
    signatureAlgorithm: DSIG.rsaSha256,
    canonicalizationAlgorithm: DSIG.c14n,
  });
  sig.addReference({
    xpath: "/*",
    transforms: [DSIG.enveloped, DSIG.c14n],
    digestAlgorithm: DSIG.sha256,
    uri: "",
    isEmptyUri: true,
  });
  sig.computeSignature(xml, { location: { reference: "/*", action: "append" } });
  return sig.getSignedXml();
}

/** Lote de envio (grupo 1 = tabelas, 2 = não periódicos, 3 = periódicos) com os eventos já assinados. */
export function montarLote(l: {
  grupo: 1 | 2 | 3;
  empregador: string;
  transmissor: { tpInsc: 1 | 2; nrInsc: string };
  eventos: Array<{ id: string; xml: string }>;
}): string {
  if (!l.eventos.length || l.eventos.length > MAX_EVENTOS_LOTE)
    throw new Error(`O lote leva de 1 a ${MAX_EVENTOS_LOTE} eventos.`);
  const eventos = l.eventos
    .map((e) => `<evento Id="${e.id}">${e.xml.replace(/^<\?xml[^>]*\?>\s*/, "")}</evento>`)
    .join("");
  return (
    `<eSocial xmlns="${NS_LOTE_ENVIO}"><envioLoteEventos grupo="${l.grupo}">` +
    `<ideEmpregador><tpInsc>1</tpInsc><nrInsc>${l.empregador}</nrInsc></ideEmpregador>` +
    `<ideTransmissor><tpInsc>${l.transmissor.tpInsc}</tpInsc><nrInsc>${l.transmissor.nrInsc}</nrInsc></ideTransmissor>` +
    `<eventos>${eventos}</eventos></envioLoteEventos></eSocial>`
  );
}

/** Pedido de consulta do retorno de processamento do lote. */
export const montarConsulta = (protocolo: string) =>
  `<eSocial xmlns="${NS_CONSULTA}"><consultaLoteEventos><protocoloEnvio>${esc(protocolo)}</protocoloEnvio></consultaLoteEventos></eSocial>`;
