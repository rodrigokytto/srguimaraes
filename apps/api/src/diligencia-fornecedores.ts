/**
 * Transporte HTTP das fontes de diligência do dossiê de crédito (mod-credito/fontes-diligencia).
 *
 * - Direct Data (pay-per-use): processos judiciais, óbito, CNDT (TST) e CND estadual. Ligado por DIRECTD_TOKEN
 *   (ou PROTESTOS_DIRECTD_TOKEN, o mesmo contrato dos protestos). O documento vai na query string, então a URL
 *   completa nunca vai para log nem para mensagem de erro.
 * - SERPRO Consulta Dívida Ativa (PGFN) e SERPRO Datavalid: OAuth2 client credentials com Consumer Key e Secret da
 *   Área do Cliente; a URL de cada contrato vem do manual entregue na contratação (SERPRO_DIVIDA_ATIVA_URL com {ni},
 *   DATAVALID_URL).
 * - Lista SDN da OFAC (EUA): XML público em SANCOES_OFAC_URL (padrão: URL_LISTA_OFAC); "desligado" desliga.
 * - Lista consolidada do Conselho de Segurança da ONU: XML público, baixado pela URL em SANCOES_ONU_URL (padrão:
 *   o endereço oficial). Sem chave.
 *
 * Os leitores aceitam variações de nome de campo e guardam só o que o resumo da mesa usa.
 */
import type {
  ClienteBiro,
  ClienteCertidao,
  ClienteDatavalid,
  ClienteDividaAtiva,
  ClienteListaDocumentos,
  ClienteListaOnu,
  ClienteObito,
  ClienteProcessos,
  ProcessoResumido,
  RegistroListaDocumento,
  RegistroOnu,
  ResultadoBiro,
  ResultadoCertidao,
} from "@plataforma/mod-credito";
import { XMLParser } from "fast-xml-parser";

type Obj = Record<string, unknown>;
const obj = (v: unknown): Obj => (v && typeof v === "object" && !Array.isArray(v) ? (v as Obj) : {});
const lista = (v: unknown): unknown[] => (Array.isArray(v) ? v : v === undefined || v === null || v === "" ? [] : [v]);
const numero = (v: unknown) => {
  if (typeof v === "number") return Number.isFinite(v) ? v : 0;
  if (typeof v === "string") {
    const limpo = v.replace(/[^\d,.-]/g, "");
    const n = Number(limpo.includes(",") ? limpo.replace(/\./g, "").replace(",", ".") : limpo);
    return Number.isFinite(n) ? n : 0;
  }
  return 0;
};
const sim = (v: unknown) => v === true || (typeof v === "string" && /^(true|sim|s|1)$/i.test(v.trim()));
const texto = (v: unknown) => (typeof v === "string" ? v.trim() : typeof v === "number" ? String(v) : "");
/** "20/05/2027", "2027-05-20T…" → "2027-05-20". */
const dataIso = (v: unknown) => {
  const s = texto(v);
  const br = s.match(/^(\d{2})\/(\d{2})\/(\d{4})/);
  if (br) return `${br[3]}-${br[2]}-${br[1]}`;
  const iso = s.match(/^(\d{4}-\d{2}-\d{2})/);
  return iso ? iso[1]! : null;
};
const retorno = (corpo: unknown) => {
  const raiz = obj(corpo);
  return obj(raiz.retorno ?? raiz.Retorno ?? raiz);
};

// ---------- Direct Data ----------

const BASE_DIRECTD = "https://apiv3.directd.com.br/api";

export function criarClientesDirectd(token: string, requisitar: typeof fetch = fetch) {
  const fornecedor = "Direct Data";
  async function chamar(endpoint: string, parametros: Record<string, string>) {
    const q = new URLSearchParams({ ...parametros, TOKEN: token });
    let r: Response;
    try {
      r = await requisitar(`${BASE_DIRECTD}/${endpoint}?${q}`, {
        headers: { Accept: "application/json" },
        signal: AbortSignal.timeout(45_000),
      });
    } catch {
      throw new Error(`Direct Data indisponível em ${endpoint} (falha de rede).`);
    }
    if (r.status === 401 || r.status === 403) throw new Error("Direct Data recusou o token (DIRECTD_TOKEN).");
    if (r.status === 402)
      throw Object.assign(new Error("Saldo da Direct Data esgotado: recarregue a conta."), { name: "ErroDiligencia" });
    if (r.status === 429)
      throw Object.assign(new Error("Limite de consultas da Direct Data: tente em instantes."), {
        name: "ErroDiligencia",
      });
    if (!r.ok) throw new Error(`Direct Data indisponível em ${endpoint} (HTTP ${r.status}).`);
    return retorno(await r.json());
  }

  const processos: ClienteProcessos = {
    fornecedor,
    async consultar(cpf) {
      const r = await chamar("ProcessosJudiciaisSimplificada", { CPF: cpf });
      const itens = lista(r.processos ?? r.Processos);
      const lidos: ProcessoResumido[] = itens.map((x) => {
        const p = obj(x);
        const parte = lista(p.partes ?? p.Partes)
          .map(obj)
          .find((pt) => texto(pt.documento ?? pt.Documento).replace(/\D/g, "") === cpf);
        const polo = texto(parte?.polo ?? parte?.Polo).toUpperCase();
        const status = texto(p.status ?? p.Status);
        return {
          classe: texto(p.classe ?? p.Classe) || "Não informada",
          polo: polo.startsWith("PASS") || polo === "REU" ? "passivo" : polo.startsWith("ATIV") ? "ativo" : "outro",
          segmento: texto(p.segmento ?? p.Segmento),
          ativo: !/arquiv|baixad|extint|encerrad|transitad|julgado/i.test(status),
          valorCentavos: Math.round(numero(p.valorAcao ?? p.ValorAcao) * 100),
        };
      });
      return {
        total: Math.max(Math.round(numero(r.totalProcessos ?? r.TotalProcessos)), lidos.length),
        processos: lidos,
      };
    },
  };

  const obito: ClienteObito = {
    fornecedor,
    async consultar(cpf) {
      const r = await chamar("Obito", { Cpf: cpf });
      const status = texto(r.status ?? r.Status);
      const consta = sim(r.constaObito ?? r.ConstaObito) || /obito|falecid/i.test(status);
      const ano =
        Math.round(numero(r.anoObito ?? r.AnoObito)) || Number((dataIso(r.dataObito) ?? "").slice(0, 4)) || null;
      return { consta, ano: consta ? ano : null };
    },
  };

  const certidao = (endpoint: string, comUf: boolean): ClienteCertidao => ({
    fornecedor,
    async consultar(cpf, uf): Promise<ResultadoCertidao> {
      const r = await chamar(endpoint, comUf ? { CPF: cpf, UF: uf } : { CPF: cpf });
      const debitos = lista(r.debitos ?? r.processos);
      const quantidade = Math.max(Math.round(numero(r.totalProcessos ?? r.quantidadeDebitos)), debitos.length);
      const possuiDebito =
        sim(r.possuiDebito ?? r.possuiProcesso) || quantidade > 0 || /positiva/i.test(texto(r.status)) === true;
      const numeroCertidao = texto(r.numeroCertidao ?? r.NumeroCertidao);
      return {
        emitida: !!numeroCertidao || !!dataIso(r.dataValidade),
        possuiDebito,
        quantidade,
        validade: dataIso(r.dataValidade ?? r.DataValidade),
        numero: numeroCertidao || null,
      };
    },
  });

  const biroQuod: ClienteBiro = {
    fornecedor: "Quod pela Direct Data",
    async consultar(cpf): Promise<ResultadoBiro> {
      const pf = obj((await chamar("Score", { CPF: cpf })).pessoaFisica);
      const score = Math.round(numero(pf.score));
      return {
        score: score > 0 ? score : null,
        faixa: texto(pf.faixaScore) || null,
        pendencias: 0,
        valorPendenciasCentavos: 0,
        capacidadePagamento: texto(pf.capacidadePagamento) || null,
      };
    },
  };

  const biroBoaVista: ClienteBiro = {
    fornecedor: "Boa Vista Acerta Positivo pela Direct Data",
    async consultar(cpf): Promise<ResultadoBiro> {
      const r = await chamar("BoaVistaAcertaMaisPositivoPF", { CPF: cpf });
      const scores = lista(obj(r.scores).ocorrencias).map(obj);
      const sc = scores.find((x) => numero(x.score) > 0) ?? scores[0] ?? {};
      const pend = obj(r.pendenciasFinanceiras);
      const qtd = (b: unknown) => Math.round(numero(obj(b).quantidadeOcorrencia ?? obj(b).quantidadeOcorrencias));
      const prob = numero(sc.probabilidadeInadimplencia);
      const renda = obj(r.rendaPresumida);
      const nota = lista(obj(r.controlePositivo).ocorrenciasNotaComportamentosContratosRecentes)
        .map((x) => texto(obj(x).nota))
        .find(Boolean);
      const credores = new Set(
        lista(pend.ocorrencias)
          .map((x) => texto(obj(x).credor))
          .filter(Boolean),
      );
      return {
        score: Math.round(numero(sc.score)) || null,
        faixa: texto(sc.classificacaoABC ?? sc.descricaoScore) || null,
        pendencias: qtd(pend),
        valorPendenciasCentavos: Math.round(numero(pend.valorTotal) * 100),
        probabilidadeInadimplencia: prob > 0 ? prob : null,
        restricoes: qtd(r.restricoes),
        chequesSemFundo: qtd(r.chequeSemFundoVarejo) + qtd(r.chequeSemFundoBacen),
        acoesCiveis: qtd(r.acoesCiveis),
        rendaPresumidaFaixa: texto(renda.faixa ?? r.faixaRenda) || null,
        notaCadastroPositivo: nota || null,
        credores: Math.max(credores.size, Math.round(numero(pend.totalCredores))) || null,
      };
    },
  };

  return {
    biroQuod,
    biroBoaVista,
    processos,
    obito,
    certidaoTrabalhista: certidao("TSTCertidaoNegativaDebitosTrabalhistas", false),
    cndEstadual: certidao("CertidaoNegativaDebitos", true),
  };
}

// ---------- Lista da ONU ----------

export const URL_LISTA_ONU = "https://scsanctions.un.org/resources/xml/en/consolidated.xml";
/** Apelidos de baixa qualidade ("Low") geram falso positivo demais; a ONU marca os confiáveis como Good ou a.k.a. */
const apelidoBom = (q: string) => !/^low$/i.test(q.trim());

export function lerListaOnu(xml: string): { geradaEm: string; registros: RegistroOnu[] } {
  const p = new XMLParser({ ignoreAttributes: false, attributeNamePrefix: "", parseTagValue: false, trimValues: true });
  const raiz = obj(obj(p.parse(xml)).CONSOLIDATED_LIST);
  const geradaEm = texto(raiz.dateGenerated);
  const nomeDe = (x: Obj) =>
    ["FIRST_NAME", "SECOND_NAME", "THIRD_NAME", "FOURTH_NAME"]
      .map((k) => texto(x[k]))
      .filter(Boolean)
      .join(" ");
  const ler = (x: Obj, tipo: RegistroOnu["tipo"], campoAlias: string): RegistroOnu => {
    const nomes = [nomeDe(x)];
    for (const a of lista(x[campoAlias]).map(obj))
      if (apelidoBom(texto(a.QUALITY)) && texto(a.ALIAS_NAME)) nomes.push(texto(a.ALIAS_NAME));
    const nascimentos = lista(x.INDIVIDUAL_DATE_OF_BIRTH)
      .map(obj)
      .map((d) => texto(d.DATE) || texto(d.YEAR))
      .filter(Boolean);
    const documentos = lista(x.INDIVIDUAL_DOCUMENT)
      .map(obj)
      .map((d) =>
        texto(d.NUMBER)
          .replace(/[^0-9A-Za-z]/g, "")
          .toUpperCase(),
      )
      .filter(Boolean);
    return { referencia: texto(x.REFERENCE_NUMBER), tipo, nomes: nomes.filter(Boolean), nascimentos, documentos };
  };
  const registros = [
    ...lista(obj(raiz.INDIVIDUALS).INDIVIDUAL).map((x) => ler(obj(x), "individuo", "INDIVIDUAL_ALIAS")),
    ...lista(obj(raiz.ENTITIES).ENTITY).map((x) => ler(obj(x), "entidade", "ENTITY_ALIAS")),
  ].filter((r) => r.referencia && r.nomes.length);
  return { geradaEm, registros };
}

export function criarClienteListaOnu(url = URL_LISTA_ONU, requisitar: typeof fetch = fetch): ClienteListaOnu {
  return {
    async obter() {
      let r: Response;
      try {
        r = await requisitar(url, { headers: { Accept: "application/xml" }, signal: AbortSignal.timeout(60_000) });
      } catch {
        throw new Error("Lista da ONU indisponível (falha de rede).");
      }
      if (!r.ok) throw new Error(`Lista da ONU indisponível (HTTP ${r.status}).`);
      const l = lerListaOnu(await r.text());
      if (!l.registros.length) throw new Error("Lista da ONU veio vazia: formato mudou ou download incompleto.");
      return l;
    },
  };
}

// ---------- Lista SDN da OFAC ----------

export const URL_LISTA_OFAC = "https://sanctionslistservice.ofac.treas.gov/api/PublicationPreview/exports/SDN.XML";
const MESES: Record<string, string> = {
  jan: "01",
  feb: "02",
  mar: "03",
  apr: "04",
  may: "05",
  jun: "06",
  jul: "07",
  aug: "08",
  sep: "09",
  oct: "10",
  nov: "11",
  dec: "12",
};

/** "12 Mar 1965" → "1965-03-12"; "1965" ou "circa 1965" → "1965". */
function dataOfac(t: string): string {
  const m = t.match(/(\d{1,2})\s+([A-Za-z]{3})[a-z]*\s+(\d{4})/);
  const [, dia = "", mesTexto = "", ano = ""] = m ?? [];
  const mes = MESES[mesTexto.toLowerCase()];
  if (mes) return `${ano}-${mes}-${dia.padStart(2, "0")}`;
  return t.match(/\d{4}/)?.[0] ?? "";
}

export function lerListaOfac(xml: string): { geradaEm: string; registros: RegistroOnu[] } {
  const p = new XMLParser({ ignoreAttributes: true, removeNSPrefix: true, parseTagValue: false, trimValues: true });
  const raiz = obj(obj(p.parse(xml)).sdnList);
  const geradaEm = texto(obj(raiz.publshInformation).Publish_Date);
  const nomeDe = (x: Obj) => [texto(x.firstName), texto(x.lastName)].filter(Boolean).join(" ");
  const registros = lista(raiz.sdnEntry)
    .map(obj)
    .filter((x) => ["Individual", "Entity"].includes(texto(x.sdnType)))
    .map((x): RegistroOnu => {
      const nomes = [nomeDe(x)];
      // Apelidos "weak" geram falso positivo demais; a OFAC recomenda não bloquear por eles.
      for (const a of lista(obj(x.akaList).aka).map(obj))
        if (texto(a.category).toLowerCase() !== "weak" && nomeDe(a)) nomes.push(nomeDe(a));
      return {
        referencia: `OFAC-${texto(x.uid)}`,
        tipo: texto(x.sdnType) === "Individual" ? "individuo" : "entidade",
        nomes: nomes.filter(Boolean),
        nascimentos: lista(obj(x.dateOfBirthList).dateOfBirthItem)
          .map((d) => dataOfac(texto(obj(d).dateOfBirth)))
          .filter(Boolean),
        documentos: lista(obj(x.idList).id)
          .map((d) =>
            texto(obj(d).idNumber)
              .replace(/[^0-9A-Za-z]/g, "")
              .toUpperCase(),
          )
          .filter(Boolean),
      };
    })
    .filter((r) => texto(r.referencia) !== "OFAC-" && r.nomes.length);
  return { geradaEm, registros };
}

/** Baixa uma lista de sanções em XML e lê com o leitor indicado. */
export function criarClienteListaXml(
  rotulo: string,
  url: string,
  ler: (xml: string) => { geradaEm: string; registros: RegistroOnu[] },
  requisitar: typeof fetch = fetch,
): ClienteListaOnu {
  return {
    async obter() {
      let r: Response;
      try {
        r = await requisitar(url, { headers: { Accept: "application/xml" }, signal: AbortSignal.timeout(120_000) });
      } catch {
        throw new Error(`${rotulo} indisponível (falha de rede).`);
      }
      if (!r.ok) throw new Error(`${rotulo} indisponível (HTTP ${r.status}).`);
      const l = ler(await r.text());
      if (!l.registros.length) throw new Error(`${rotulo} veio vazia: formato mudou ou download incompleto.`);
      return l;
    },
  };
}

export const criarClienteListaOfac = (url = URL_LISTA_OFAC, requisitar: typeof fetch = fetch) =>
  criarClienteListaXml("Lista SDN da OFAC", url, lerListaOfac, requisitar);

// ---------- Listas do TCU (JSON público, paginado pelo ORDS) ----------

export const URL_TCU = "https://contas.tcu.gov.br/ords/condenacao/consulta";

/** Lê uma lista do TCU inteira (`inabilitados` ou `inidoneos`), seguindo a paginação. */
export function criarClienteListaTcu(
  qual: "inabilitados" | "inidoneos",
  base = URL_TCU,
  requisitar: typeof fetch = fetch,
  agora = () => new Date(),
): ClienteListaDocumentos {
  return {
    async obter() {
      const registros: RegistroListaDocumento[] = [];
      for (let pagina = 0, offset = 0; pagina < 30; pagina++) {
        let r: Response;
        try {
          r = await requisitar(`${base}/${qual}?limit=1000&offset=${offset}`, {
            headers: { Accept: "application/json" },
            signal: AbortSignal.timeout(60_000),
          });
        } catch {
          throw new Error(`Lista do TCU (${qual}) indisponível (falha de rede).`);
        }
        if (!r.ok) throw new Error(`Lista do TCU (${qual}) indisponível (HTTP ${r.status}).`);
        const j = obj(await r.json());
        const itens = lista(j.items).map(obj);
        for (const x of itens)
          registros.push({
            documento: texto(x.cpf ?? x.cpf_cnpj).replace(/\D/g, ""),
            referencia: [texto(x.processo), texto(x.deliberacao)].filter(Boolean).join(" · ") || "TCU",
            vigenteAte: dataIso(x.data_final),
          });
        if (j.hasMore !== true || !itens.length) break;
        offset += itens.length;
      }
      return { atualizadaEm: agora().toISOString().slice(0, 10), registros };
    },
  };
}

// ---------- Lista Suja do MTE (PDF público) ----------

/** Endereço do PDF vigente (atualização de outubro/2026, conferida em 28/11/2026). O antigo, em documentos-pdf/, ficou na versão de julho. */
export const URL_LISTA_SUJA =
  "https://www.gov.br/trabalho-e-emprego/pt-br/assuntos/inspecao-do-trabalho/areas-de-atuacao/cadastro_de_empregadores.pdf";

/** Tira do texto do PDF os CPFs e CNPJs listados e a data da atualização. Nome e endereço não são guardados. */
export function lerListaSuja(textoPdf: string): { atualizadaEm: string; registros: RegistroListaDocumento[] } {
  const atualizada = textoPdf.match(/Cadastro atualizado em (\d{2})\/(\d{2})\/(\d{4})/);
  const atualizadaEm = atualizada ? `${atualizada[3]}-${atualizada[2]}-${atualizada[1]}` : "";
  const docs = textoPdf.match(/\d{3}\.\d{3}\.\d{3}-\d{2}|\d{2}\.\d{3}\.\d{3}\/\d{4}-\d{2}/g) ?? [];
  const vistos = new Set<string>();
  const registros: RegistroListaDocumento[] = [];
  for (const d of docs) {
    const doc = d.replace(/\D/g, "");
    if (vistos.has(doc)) continue;
    vistos.add(doc);
    registros.push({
      documento: doc,
      referencia: `Cadastro de Empregadores do MTE${atualizadaEm ? ` de ${atualizadaEm}` : ""}`,
      vigenteAte: null,
    });
  }
  return { atualizadaEm, registros };
}

export function criarClienteListaSuja(
  url = URL_LISTA_SUJA,
  requisitar: typeof fetch = fetch,
  extrairTexto: (pdf: Uint8Array) => Promise<string> = textoDoPdf,
): ClienteListaDocumentos {
  return {
    async obter() {
      let r: Response;
      try {
        r = await requisitar(url, { signal: AbortSignal.timeout(90_000) });
      } catch {
        throw new Error("Lista Suja do MTE indisponível (falha de rede).");
      }
      if (!r.ok) throw new Error(`Lista Suja do MTE indisponível (HTTP ${r.status}).`);
      const l = lerListaSuja(await extrairTexto(new Uint8Array(await r.arrayBuffer())));
      if (!l.registros.length) throw new Error("Lista Suja do MTE sem documentos: o formato do PDF mudou.");
      return l;
    },
  };
}

async function textoDoPdf(pdf: Uint8Array) {
  const { extractText, getDocumentProxy } = await import("unpdf");
  const doc = await getDocumentProxy(pdf);
  const { text } = await extractText(doc, { mergePages: true });
  return text;
}

// ---------- SERPRO (OAuth2 client credentials) ----------

const URL_TOKEN_SERPRO = "https://gateway.apiserpro.serpro.gov.br/token";

function tokenSerpro(chave: string, segredo: string, requisitar: typeof fetch) {
  let atual: { valor: string; expira: number } | null = null;
  return async (forcar = false) => {
    if (!forcar && atual && atual.expira > Date.now() + 30_000) return atual.valor;
    const r = await requisitar(URL_TOKEN_SERPRO, {
      method: "POST",
      headers: {
        Authorization: `Basic ${Buffer.from(`${chave}:${segredo}`).toString("base64")}`,
        "Content-Type": "application/x-www-form-urlencoded",
      },
      body: "grant_type=client_credentials",
      signal: AbortSignal.timeout(15_000),
    });
    if (!r.ok) throw new Error(`SERPRO recusou o token (HTTP ${r.status}). Confira a chave e o segredo.`);
    const j = (await r.json()) as { access_token: string; expires_in?: number };
    atual = { valor: j.access_token, expira: Date.now() + (j.expires_in ?? 3000) * 1000 };
    return atual.valor;
  };
}

export interface ConfigSerproContrato {
  chave: string;
  segredo: string;
  url: string;
}

export function criarClienteDividaAtivaSerpro(
  c: ConfigSerproContrato,
  requisitar: typeof fetch = fetch,
): ClienteDividaAtiva {
  const token = tokenSerpro(c.chave, c.segredo, requisitar);
  return {
    fornecedor: "SERPRO",
    async consultar(cpf) {
      const url = c.url.replace("{ni}", cpf);
      for (let tentativa = 0; tentativa < 2; tentativa++) {
        const r = await requisitar(url, {
          headers: { Authorization: `Bearer ${await token(tentativa > 0)}`, Accept: "application/json" },
          signal: AbortSignal.timeout(20_000),
        });
        if (r.status === 401 && tentativa === 0) continue;
        if (r.status === 404) return { inscricoes: 0, emCobranca: 0, valorCentavos: 0 };
        if (!r.ok) throw new Error(`SERPRO Dívida Ativa indisponível (HTTP ${r.status}).`);
        const corpo = (await r.json()) as unknown;
        const raiz = obj(corpo);
        const itens = lista(Array.isArray(corpo) ? corpo : (raiz.inscricoes ?? raiz.dividas ?? raiz.debitos ?? [])).map(
          obj,
        );
        const valorDe = (x: Obj) => {
          const k = Object.keys(x).find((n) => /valor.*(consolid|total|atualiz)/i.test(n)) ?? "valor";
          return numero(x[k]);
        };
        const cobrando = (x: Obj) => {
          const s = Object.entries(x)
            .filter(([k]) => /situa|status/i.test(k))
            .map(([, v]) => texto(v ?? ""))
            .join(" ");
          return /cobran|ativa/i.test(s) && !/extint|quitad|pag[oa]/i.test(s);
        };
        // Valor só das inscrições em cobrança: as extintas ficam na contagem, mas não pesam como dívida.
        const emCobranca = itens.filter(cobrando);
        return {
          inscricoes: itens.length,
          emCobranca: emCobranca.length,
          valorCentavos: Math.round(emCobranca.reduce((s, x) => s + valorDe(x), 0) * 100),
        };
      }
      throw new Error("SERPRO recusou o token renovado.");
    },
  };
}

export function criarClienteDatavalid(c: ConfigSerproContrato, requisitar: typeof fetch = fetch): ClienteDatavalid {
  const token = tokenSerpro(c.chave, c.segredo, requisitar);
  return {
    async validar(e) {
      const answer: Obj = { nome: e.nome };
      if (e.nascimento) answer.data_nascimento = e.nascimento;
      if (e.selfieBase64) answer.biometria_face = e.selfieBase64;
      for (let tentativa = 0; tentativa < 2; tentativa++) {
        const r = await requisitar(c.url, {
          method: "POST",
          headers: {
            Authorization: `Bearer ${await token(tentativa > 0)}`,
            "Content-Type": "application/json",
            Accept: "application/json",
          },
          body: JSON.stringify({ key: { cpf: e.cpf }, answer }),
          signal: AbortSignal.timeout(20_000),
        });
        if (r.status === 401 && tentativa === 0) continue;
        if (r.status === 422)
          throw Object.assign(new Error("Datavalid recusou os dados enviados (CPF, nome ou nascimento)."), {
            name: "ErroDiligencia",
          });
        if (!r.ok) throw new Error(`SERPRO Datavalid indisponível (HTTP ${r.status}).`);
        const j = obj(await r.json());
        const bool = (v: unknown) => (typeof v === "boolean" ? v : null);
        const face = obj(j.biometria_face);
        const sim = typeof face.similaridade === "number" ? face.similaridade : null;
        return { nomeConfere: bool(j.nome), nascimentoConfere: bool(j.data_nascimento), similaridadeFace: sim };
      }
      throw new Error("SERPRO recusou o token renovado.");
    },
  };
}
