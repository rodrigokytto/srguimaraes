export { sinaisOferta } from "./sinais-oferta.ts";

import { diagnosticarRegiao, referenciasGrafoConfirmadas } from "./negocios-regionais.ts";

export * from "./negocios-regionais.ts";

import type { AnuncioMercado, RadarMercado } from "./mercado.ts";

export * from "./mercado.ts";

import { createHash, randomUUID } from "node:crypto";
import type { RepositorioRegistros } from "@plataforma/db";
import { definirModulo, procedimentoComPermissao, router } from "@plataforma/modulo-sdk";
import { TRPCError } from "@trpc/server";
import { z } from "zod";
import {
  agrupar,
  analisar,
  atende,
  buscar,
  CHECKLIST,
  dataPrimeiraCarga,
  motivosDaNota,
  type NivelRegional,
  type OportunidadeAnalisada,
  type ReferenciaMercado,
} from "./analise.ts";
import {
  adicionarItem,
  anotar,
  atualizarItem,
  ErroRegra,
  mudarSituacao,
  NOME_SITUACAO,
  novaAnalise,
  TRANSICOES,
} from "./analise-humana.ts";
import { entradaAvisos, type ServicoAvisos } from "./avisos.ts";
import { baixarPadrao, previaResposta } from "./baixar.ts";
import { CadastroInicial, entradaCadastroInicial } from "./cadastro-inicial.ts";
import { URL_LISTA_CAIXA } from "./caixa.ts";
import { anuncioCapturado, camposCaptura, lerAnuncioColado } from "./captura.ts";
import {
  type AnuncioComparavel,
  compararBairro,
  compararImovel,
  compararRegiao,
  type ParametrosComparativo,
  referenciasDoComparativo,
} from "./comparativo.ts";
import { type ColetaConstrutoras, ConstrutorasRegiao } from "./construtoras.ts";
import { buscarTaxas, simularParcela, type TaxasFinanciamento } from "./fontes/bcb.ts";
import { type JurosImobiliario, lerJurosBcb, URL_JUROS_BCB } from "./fontes/bcb-bancos.ts";
import { lerDetalheCaixa, URL_DETALHE_CAIXA } from "./fontes/caixa-detalhe.ts";
import { type CustoConstrucao, lerSinapiIbge, URL_SINAPI_IBGE } from "./fontes/sinapi-ibge.ts";
import { coletarUniao, type ImovelUniao, normalizarUniao, URL_IMOVEL_UNIAO } from "./fontes/uniao.ts";
import { conciliar, type DadosFonte, dadosDaListaCaixa, dadosDaPlanilha, dadosDeJson } from "./importador.ts";
import { Localidades, normalizarNome } from "./localidades.ts";
import { ANO_POPULACAO } from "./populacao.ts";
import type { RepositorioLeiloes } from "./repositorio.ts";
import { type Notificador, RotinaMercado } from "./rotina-mercado.ts";
import { SinaisConstrutora } from "./sinais-construtora.ts";
import {
  type Acompanhamento,
  type BuscaSalva,
  type FiltrosOportunidade,
  type FonteExterna,
  type FonteLeilao,
  filtrosOportunidade,
  fonteLeilao,
  type Importacao,
  modalidade,
  NOME_MODALIDADE,
  NOME_TIPO,
  type Oportunidade,
  parametrosCusto,
  tipoBem,
} from "./tipos.ts";
import { ehXlsx, xlsxParaTexto } from "./xlsx.ts";

export * from "./analise.ts";
export * from "./analise-humana.ts";
export * from "./avisos.ts";
export * from "./baixar.ts";
export * from "./caixa.ts";
export * from "./captura.ts";
export * from "./comparativo.ts";
export * from "./construtoras.ts";
export * from "./custos-proprietario.ts";
export * from "./fontes/bcb.ts";
export * from "./fontes/bcb-bancos.ts";
export * from "./fontes/caixa-detalhe.ts";
export * from "./fontes/sinapi-ibge.ts";
export * from "./fontes/uniao.ts";
export * from "./importador.ts";
export * from "./localidades.ts";
export * from "./populacao.ts";
export * from "./repositorio.ts";
export * from "./repositorio-pg.ts";
export * from "./rotina-mercado.ts";
export * as schemaLeiloes from "./schema.ts";
export * from "./tipos.ts";
export * from "./xlsx.ts";

export const EVENTOS_LEILOES = {
  importacaoConcluida: "leiloes.importacao.concluida",
  alertaBusca: "leiloes.busca.alerta",
  analiseSituacao: "leiloes.analise.situacao",
} as const;

/** Pedido de cliente (encomenda) resumido, sem dado pessoal, para cruzar com as oportunidades. */
export interface EncomendaResumo {
  id: string;
  rotulo: string;
  cidades?: string[];
  tipos?: string[];
  precoMax?: number;
  quartosMin?: number;
}

export interface OpcoesModuloLeiloes {
  repositorio: RepositorioLeiloes;
  mercado?: RadarMercado;
  resolverEmpresaMercado?: (tenant: string, site: string) => Promise<{ id: string } | null>;
  agora?: () => Date;
  gerarId?: () => string;
  localidades?: Localidades;
  /** Baixa um arquivo de fonte pública (padrão: fetch). Trocado nos testes. */
  baixar?: (url: string) => Promise<Uint8Array>;
  /**
   * Quanto as telas esperam por fonte externa (juros do BCB) antes de responder com o último valor
   * conhecido; a consulta segue em segundo plano e vale para a próxima abertura. Padrão: 3 s.
   */
  esperaFontesMs?: number;
  /** m² de mercado de fora da fonte (ex.: acervo da imobiliária), por tenant. */
  referenciaMercado?: (tenantId: string) => Promise<ReferenciaMercado | null>;
  /** Encomendas de clientes da imobiliária, por tenant (serviço declarado, sem dado pessoal). */
  encomendas?: (tenantId: string) => Promise<EncomendaResumo[]>;
  /** Nome de quem está na equipe, para a trilha e as anotações (sem ele, aparece o identificador). */
  nomeUsuario?: (tenantId: string, usuarioId: string) => Promise<string | null>;
  /**
   * Acervo publicado agora (com especificações), para o comparativo de mercado não esperar a coleta diária.
   * Sem ele, o comparativo usa o acervo da última coleta do radar.
   */
  anunciosProprios?: (tenantId: string, empresaId: string) => Promise<AnuncioMercado[]>;
  /** Rotina diária do mercado: onde gravar (registros do schema leiloes), como avisar a equipe e o link base. */
  rotinaMercado?: { repositorio: RepositorioRegistros; notificador?: Notificador; linkBase: string };
  /** Construtoras da região: dados abertos do MCMV e catálogo dos sites (coleta feita pela API). */
  construtoras?: { repositorio: RepositorioRegistros; coletar: () => Promise<ColetaConstrutoras> };
  /** Avisos à equipe configurados pela tela (cofre, SMTP e WAHA implementados pela API). */
  avisos?: ServicoAvisos;
}

/** CSV de planilha: UTF-8 quando válido, senão Latin-1 (Excel brasileiro). */
const sha256 = (b: Uint8Array) => createHash("sha256").update(b).digest("hex");

function decodificar(bruto: Uint8Array): string {
  const utf8 = new TextDecoder("utf-8").decode(bruto);
  return utf8.includes("\uFFFD") ? new TextDecoder("latin1").decode(bruto) : utf8;
}

const entradaBusca = filtrosOportunidade.extend({ parametros: parametrosCusto.partial().optional() });
const entradaCadastro = z.object({
  fonte: fonteLeilao,
  codigoFonte: z.string().trim().min(1).max(60).optional(),
  uf: z.string().length(2),
  cidade: z.string().trim().min(2).max(80),
  bairro: z.string().max(80).default(""),
  endereco: z.string().max(200).default(""),
  tipo: tipoBem,
  descricao: z.string().max(4000).default(""),
  preco: z.number().positive(),
  avaliacao: z.number().positive().nullable().default(null),
  modalidade,
  aceitaFinanciamento: z.boolean().nullable().default(null),
  aceitaFgts: z.boolean().nullable().default(null),
  areaPrivativa: z.number().positive().nullable().default(null),
  areaTerreno: z.number().positive().nullable().default(null),
  quartos: z.number().int().min(0).nullable().default(null),
  vagas: z.number().int().min(0).nullable().default(null),
  ocupado: z.boolean().nullable().default(null),
  link: z.string().max(500).default(""),
  dataLeilao: z.coerce.date().nullable().default(null),
});

const entradaNovasAgente = z.object({
  buscaId: z.string().uuid().optional(),
  ufs: z.array(z.string().length(2)).optional(),
  cidades: z.array(z.string()).optional(),
  tipos: z.array(tipoBem).optional(),
  modalidades: z.array(modalidade).optional(),
  precoMin: z.number().min(0).optional(),
  precoMax: z.number().min(0).optional(),
  descontoMin: z.number().min(0).max(100).optional(),
  dias: z.number().int().min(1).max(90).default(7),
  limite: z.number().int().min(1).max(20).default(10),
});
const entradaAnalise = z.object({ oportunidadeId: z.string().uuid() });
const situacaoAnalise = z.enum(["acompanhando", "em_analise", "oferecido", "proposta", "arrematado", "descartado"]);

const NIVEIS = ["regiao", "uf", "regiaoIntermediaria", "mesorregiao", "cidade"] as const;

/** Fontes de dados do radar: o que entra sozinho todo dia e o que vem por arquivo ou parceiro. */
export const CATALOGO_FONTES = [
  {
    id: "caixa",
    nome: "Caixa — lista oficial diária de imóveis à venda",
    descricao:
      "Venda direta, venda online, licitação e leilão SFI do Brasil todo (cerca de 23 mil imóveis), CSV publicado todo dia.",
    url: "https://venda-imoveis.caixa.gov.br/sistema/download-lista.asp",
    automatica: true,
    tipo: "oportunidades",
  },
  {
    id: "caixa-detalhe",
    nome: "Caixa — página de cada imóvel",
    descricao:
      "Matrícula, comarca, FGTS, regras de condomínio e tributos, edital, leiloeiro e datas do 1º e 2º leilão. Lida quando a equipe abre ou acompanha o imóvel.",
    url: "https://venda-imoveis.caixa.gov.br/sistema/busca-imovel.asp",
    automatica: true,
    tipo: "detalhe",
  },
  {
    id: "uniao",
    nome: "União (SPU) — imóveis da União à venda",
    descricao:
      "Venda direta, concorrência e leilão de imóveis federais, com matrícula, área, edital e data da sessão. API pública do portal, sem documentação oficial.",
    url: "https://imoveis.economia.gov.br/",
    automatica: true,
    tipo: "oportunidades",
  },
  {
    id: "ibge",
    nome: "IBGE — municípios, divisões regionais e população",
    descricao: `Região, UF, região intermediária e imediata, mesorregião e microrregião de cada município; população estimada ${ANO_POPULACAO} (agregado 6579).`,
    url: "https://servicodados.ibge.gov.br/api/docs/localidades",
    automatica: true,
    tipo: "apoio",
  },
  {
    id: "bcb",
    nome: "Banco Central — juros do financiamento imobiliário",
    descricao:
      "Taxa média de mercado (série 20772) e regulada (20773) e a taxa de cada banco por modalidade (API Olinda), para estimar a parcela de quem compra financiado.",
    url: "https://dadosabertos.bcb.gov.br/dataset/20772-taxa-media-de-juros-das-operacoes-de-credito-com-recursos-direcionados---pessoas-fisicas---fi",
    automatica: true,
    tipo: "apoio",
  },
  {
    id: "acervo",
    nome: "Acervo da imobiliária — m² anunciado",
    descricao: "Mediana do m² dos imóveis publicados na mesma cidade e tipo, como referência de mercado para a margem.",
    url: null,
    automatica: true,
    tipo: "apoio",
  },
  {
    id: "parceiros",
    nome: "Leiloeiros e bancos conveniados — feed por URL",
    descricao:
      "CSV, XLSX ou JSON publicado pelo parceiro (judicial, extrajudicial, outros bancos), coletado no radar diário.",
    url: null,
    automatica: true,
    tipo: "oportunidades",
  },
  {
    id: "planilha",
    nome: "Planilhas e cadastro manual",
    descricao: "Planilha .csv ou .xlsx que o leiloeiro manda e editais cadastrados pela equipe.",
    url: null,
    automatica: false,
    tipo: "oportunidades",
  },
] as const;

const entradaFonteExterna = z.object({
  id: z.string().uuid().optional(),
  nome: z.string().trim().min(2).max(80),
  origem: z.enum(["judicial", "extrajudicial", "banco", "parceiro"]),
  url: z
    .string()
    .url()
    .max(500)
    .refine((u) => u.startsWith("https://"), "Use um endereço https://"),
  formato: z.enum(["csv", "json"]),
  ativa: z.boolean().default(true),
});

export function criarModuloLeiloes(opcoes: OpcoesModuloLeiloes) {
  const repo = opcoes.repositorio;
  const agora = opcoes.agora ?? (() => new Date());
  const gerarId = opcoes.gerarId ?? randomUUID;
  const baixar = opcoes.baixar ?? baixarPadrao;
  let localidadesCache = opcoes.localidades ?? null;
  const localidades = () => (localidadesCache ??= Localidades.doArquivo());
  let publicarEvento: ((tipo: string, tenantId: string, dados: Record<string, unknown>) => Promise<void>) | null = null;

  /** JSON de uma fonte pública (204 ou corpo vazio = nada). */
  async function baixarJson(url: string): Promise<unknown> {
    const t = new TextDecoder("utf-8").decode(await baixar(url)).trim();
    return t ? JSON.parse(t) : null;
  }

  /** Juros do Banco Central: guardados por 12 h; se o BCB não responder, segue com a última taxa conhecida. */
  let taxas: TaxasFinanciamento | null = null;
  async function taxasAtuais(forcar = false): Promise<TaxasFinanciamento | null> {
    if (!forcar && taxas && agora().getTime() - taxas.consultadoEm.getTime() < 12 * 3_600_000) return taxas;
    try {
      taxas = await buscarTaxas(baixarJson, agora());
    } catch {
      /* mantém a última taxa conhecida */
    }
    return taxas;
  }

  /** Taxas sem segurar a tela: espera no máximo `esperaFontesMs` e devolve o último valor conhecido. */
  const esperaFontes = opcoes.esperaFontesMs ?? 3_000;
  let consultaTaxas: Promise<TaxasFinanciamento | null> | null = null;
  async function taxasSemEsperar(): Promise<TaxasFinanciamento | null> {
    consultaTaxas ??= taxasAtuais().finally(() => {
      consultaTaxas = null;
    });
    let limite: ReturnType<typeof setTimeout> | undefined;
    const prazo = new Promise<TaxasFinanciamento | null>((ok) => {
      limite = setTimeout(() => ok(taxas), esperaFontes);
    });
    try {
      return await Promise.race([consultaTaxas, prazo]);
    } finally {
      clearTimeout(limite);
    }
  }

  /** Juros por banco e modalidade (API Olinda do BCB, mensal): guardados por 12 h. */
  let porBanco: { em: number; valor: JurosImobiliario | null } | null = null;
  async function jurosPorBanco(forcar = false): Promise<JurosImobiliario | null> {
    if (!forcar && porBanco && agora().getTime() - porBanco.em < 12 * 3_600_000) return porBanco.valor;
    try {
      const recente = lerJurosBcb((await baixarJson(URL_JUROS_BCB())) as { value?: [] });
      const valor = recente
        ? (lerJurosBcb((await baixarJson(URL_JUROS_BCB(recente.anoMes))) as { value?: [] }) ?? recente)
        : null;
      porBanco = { em: agora().getTime(), valor };
    } catch {
      /* mantém o último resultado */
    }
    return porBanco?.valor ?? null;
  }

  /** Custo do m² da construção em MT (SINAPI/IBGE, mensal): guardado por 12 h; falha mantém o último. */
  let sinapi: { em: number; valor: CustoConstrucao | null } | null = null;
  async function custoConstrucao(forcar = false): Promise<CustoConstrucao | null> {
    if (!forcar && sinapi && agora().getTime() - sinapi.em < 12 * 3_600_000) return sinapi.valor;
    try {
      sinapi = { em: agora().getTime(), valor: lerSinapiIbge(await baixarJson(URL_SINAPI_IBGE()), agora()) };
    } catch {
      /* mantém o último resultado */
    }
    return sinapi?.valor ?? null;
  }
  let consultaSinapi: Promise<CustoConstrucao | null> | null = null;
  async function custoSemEsperar(): Promise<CustoConstrucao | null> {
    consultaSinapi ??= custoConstrucao().finally(() => {
      consultaSinapi = null;
    });
    let limite: ReturnType<typeof setTimeout> | undefined;
    const prazo = new Promise<CustoConstrucao | null>((ok) => {
      limite = setTimeout(() => ok(sinapi?.valor ?? null), esperaFontes);
    });
    try {
      return await Promise.race([consultaSinapi, prazo]);
    } finally {
      clearTimeout(limite);
    }
  }

  /** As análises de todas as oportunidades ficam em cache por tenant até a próxima gravação. */
  const cache = new Map<
    string,
    Promise<{
      todas: Oportunidade[];
      analisadas: OportunidadeAnalisada[];
      mercado: ReferenciaMercado | undefined;
      porId: Map<string, OportunidadeAnalisada>;
    }>
  >();
  const invalidar = (tenantId: string) => cache.delete(tenantId);

  /** Referência de mercado de fora da fonte; sem ela, a margem é calculada até a avaliação da própria fonte. */
  async function mercadoDo(tenantId: string): Promise<ReferenciaMercado | undefined> {
    return (await opcoes.referenciaMercado?.(tenantId)) ?? undefined;
  }

  function carregar(tenantId: string) {
    let c = cache.get(tenantId);
    if (!c) {
      c = (async () => {
        const todas = await repo.listarOportunidades(tenantId);
        const mercado = await mercadoDo(tenantId);
        const analisadas = todas.map((o) => analisar(o, undefined, mercado));
        return { todas, analisadas, mercado, porId: new Map(analisadas.map((o) => [o.id, o])) };
      })();
      c.catch(() => invalidar(tenantId));
      cache.set(tenantId, c);
    }
    return c;
  }

  async function gravar(tenantId: string, lista: Oportunidade[]) {
    if (!lista.length) return;
    await repo.salvarOportunidades(tenantId, lista);
    invalidar(tenantId);
  }

  /** Concilia, grava e avisa as buscas salvas com novidades. */
  async function aplicarImportacao(
    tenantId: string,
    fonte: z.infer<typeof fonteLeilao>,
    dados: DadosFonte[],
    extra: {
      completa: boolean;
      erros: string[];
      dataGeracaoFonte: string | null;
      ufs?: string[];
      escopo?: (o: Oportunidade) => boolean;
      rotulo?: string | null;
      hash?: string | null;
    },
  ) {
    const { todas } = await carregar(tenantId);
    // Mesmo arquivo da última vez (SHA-256): concilia igual (não duplica nada) e avisa no lote.
    if (extra.hash) {
      const anterior = (await repo.listarImportacoes(tenantId, 30)).find(
        (i) => i.fonte === fonte && (i.rotulo ?? null) === (extra.rotulo ?? null),
      );
      if (anterior?.hash === extra.hash)
        extra = { ...extra, erros: ["Arquivo idêntico ao da importação anterior.", ...extra.erros] };
    }
    const r = conciliar(todas, dados, { tenantId, fonte, agora: agora(), gerarId, ...extra });
    await gravar(tenantId, r.alteradas);
    await repo.salvarImportacao(r.importacao);
    await publicarEvento?.(EVENTOS_LEILOES.importacaoConcluida, tenantId, {
      fonte,
      novos: r.importacao.novos,
      baixaramPreco: r.importacao.baixaramPreco,
      sairam: r.importacao.sairam,
    });
    const al = await alertas(tenantId);
    for (const a of al.filter((x) => x.novidades > 0)) {
      await publicarEvento?.(EVENTOS_LEILOES.alertaBusca, tenantId, {
        buscaId: a.busca.id,
        nome: a.busca.nome,
        novidades: a.novidades,
      });
    }
    return {
      importacao: r.importacao,
      alertas: al.filter((x) => x.novidades > 0).map((a) => ({ busca: a.busca.nome, novidades: a.novidades })),
    };
  }

  async function importarCaixa(tenantId: string, uf?: string) {
    const alvo = uf ? uf.toUpperCase() : "geral";
    const bruto = await baixar(URL_LISTA_CAIXA(alvo));
    const lida = dadosDaListaCaixa(bruto, localidades());
    if (!lida.dados.length)
      throw new Error(`A lista da Caixa veio vazia ou num formato desconhecido: ${previaResposta(bruto)}`);
    return aplicarImportacao(tenantId, "caixa", lida.dados, {
      completa: true,
      erros: lida.erros,
      dataGeracaoFonte: lida.dataGeracao,
      ufs: uf ? [alvo] : undefined,
      hash: sha256(bruto),
    });
  }

  async function importarUniao(tenantId: string) {
    const r = await coletarUniao(baixarJson, localidades(), agora());
    if (!r.dados.length && r.erros.length) throw new Error(r.erros[0]);
    return aplicarImportacao(tenantId, "uniao", r.dados, {
      completa: r.completa,
      erros: r.erros,
      dataGeracaoFonte: null,
    });
  }

  /** Feed de um parceiro: o código ganha o prefixo do feed para não colidir com outro parceiro. */
  async function coletarParceiro(f: FonteExterna) {
    const prefixo = `${f.id.slice(0, 8)}:`;
    const fonte: FonteLeilao = f.origem;
    try {
      const bruto = await baixar(f.url);
      const lida =
        f.formato === "json"
          ? dadosDeJson(JSON.parse(new TextDecoder("utf-8").decode(bruto)), fonte, localidades())
          : dadosDaPlanilha(ehXlsx(bruto) ? xlsxParaTexto(bruto) : decodificar(bruto), fonte, localidades());
      if (!lida.dados.length) throw new Error(lida.erros[0] ?? "o feed veio sem imóveis");
      const r = await aplicarImportacao(
        f.tenantId,
        fonte,
        lida.dados.map((d) => ({ ...d, codigoFonte: prefixo + d.codigoFonte })),
        {
          completa: true,
          erros: lida.erros,
          dataGeracaoFonte: null,
          escopo: (o) => o.codigoFonte.startsWith(prefixo),
          rotulo: f.nome,
          hash: sha256(bruto),
        },
      );
      await repo.salvarFonteExterna({
        ...f,
        ultimaColeta: agora(),
        ultimoResultado: `${r.importacao.lidos} lidos, ${r.importacao.novos} novos, ${r.importacao.sairam} saíram`,
      });
      return r;
    } catch (e) {
      await repo.salvarFonteExterna({
        ...f,
        ultimaColeta: agora(),
        ultimoResultado: `Falhou: ${(e as Error).message}`.slice(0, 300),
      });
      throw e;
    }
  }

  /** Página da fonte (Caixa ou União) com edital, matrícula, FGTS e datas; grava junto da oportunidade. */
  async function detalharFonte(tenantId: string, id: string) {
    const { todas } = await carregar(tenantId);
    const o = todas.find((x) => x.id === id);
    if (!o || (o.fonte !== "caixa" && o.fonte !== "uniao")) return o ?? null;
    let detalhes = o.detalhes ?? null;
    let extra: Partial<Oportunidade> = {};
    if (o.fonte === "caixa") {
      const html = new TextDecoder("utf-8").decode(await baixar(URL_DETALHE_CAIXA(o.codigoFonte)));
      const lido = lerDetalheCaixa(html, agora());
      // Página de aviso, fila ou bloqueio: não guarda nada (tenta de novo na próxima abertura).
      if (!lido.matriculas.length && !lido.comarca && !lido.despesasCondominio)
        throw new Error("a página veio sem os dados do imóvel; tente de novo em instantes");
      detalhes = lido;
      extra = {
        aceitaFgts: detalhes.aceitaFgts ?? o.aceitaFgts,
        dataLeilao: detalhes.primeiroLeilao ?? o.dataLeilao,
        aceitaFinanciamento: detalhes.financiamento
          ? !/n[aã]o permite/i.test(detalhes.financiamento)
          : o.aceitaFinanciamento,
      };
    } else {
      const ultimo = Number(o.link.split("/").at(-1));
      const item = ultimo !== Number(o.codigoFonte) && Number.isFinite(ultimo) ? ultimo : null;
      const det = (await baixarJson(URL_IMOVEL_UNIAO(Number(o.codigoFonte), item))) as ImovelUniao | null;
      const n = det
        ? normalizarUniao(
            { id: Number(o.codigoFonte), idItemEdital: item, valor: o.preco, sala: null, endereco: det.endereco },
            det,
            localidades(),
            agora(),
          )
        : null;
      if (n) {
        detalhes = n.detalhes;
        extra = {
          areaPrivativa: n.areaPrivativa ?? o.areaPrivativa,
          areaTerreno: n.areaTerreno ?? o.areaTerreno,
          ocupado: n.ocupado ?? o.ocupado,
          dataLeilao: n.dataLeilao ?? o.dataLeilao,
        };
      }
    }
    const nova: Oportunidade = { ...o, ...extra, detalhes };
    await gravar(tenantId, [nova]);
    return nova;
  }

  /**
   * Radar diário: todas as fontes automáticas, cada uma isolada (uma falha não para as outras),
   * juros do BCB e a página da fonte dos imóveis que a equipe acompanha.
   */
  async function radarCompleto(tenantId: string, partes?: Set<string>) {
    const habilitada = (id: string) => !partes || partes.has(id);
    let recebidos = 0;
    const resultados: { fonte: string; ok: boolean; mensagem: string; importacao?: Importacao }[] = [];
    const rodar = async (fonte: string, fn: () => Promise<{ importacao: Importacao }>) => {
      try {
        const r = await fn();
        const i = r.importacao;
        resultados.push({
          fonte,
          ok: true,
          importacao: i,
          mensagem: `${i.lidos} lidos, ${i.novos} novos, ${i.baixaramPreco} baixaram, ${i.sairam} saíram`,
        });
      } catch (e) {
        resultados.push({ fonte, ok: false, mensagem: (e as Error).message });
      }
    };
    if (habilitada("caixa")) await rodar("caixa", () => importarCaixa(tenantId));
    if (habilitada("uniao")) await rodar("uniao", () => importarUniao(tenantId));
    if (habilitada("parceiros"))
      for (const f of (await repo.listarFontesExternas(tenantId)).filter((x) => x.ativa)) {
        await rodar(`parceiro: ${f.nome}`, () => coletarParceiro(f));
      }
    if (habilitada("bcb")) {
      const t = await taxasAtuais(true);
      const b = await jurosPorBanco(true);
      resultados.push({
        fonte: "bcb-bancos",
        ok: !!b,
        mensagem: b
          ? `juros de ${b.modalidades.length} modalidades por banco (${b.anoMes})`
          : "a API Olinda do Banco Central não respondeu",
      });
      resultados.push({
        fonte: "bcb",
        ok: !!t,
        mensagem: t ? `financiamento a ${t.mercadoAa}% a.a. (${t.referencia})` : "o Banco Central não respondeu",
      });
      recebidos += (t ? 1 : 0) + (b?.modalidades.length ?? 0);
    }
    if (habilitada("sinapi")) {
      const c = await custoConstrucao(true);
      resultados.push({
        fonte: "sinapi",
        ok: !!c,
        mensagem: c
          ? `custo médio do m² em MT: R$ ${c.valorM2.toFixed(2).replace(".", ",")} (${c.referencia})`
          : "o IBGE (SIDRA) não respondeu",
      });
      recebidos += c ? 1 : 0;
    }
    let detalhados = 0;
    let falhasDetalhes = 0;
    const acompanhados = (await repo.listarAcompanhamentos(tenantId)).filter(
      (x) => !["descartado", "arrematado"].includes(x.situacao),
    );
    if (habilitada("detalhes"))
      for (const a of acompanhados.slice(0, 40)) {
        try {
          if ((await detalharFonte(tenantId, a.oportunidadeId))?.detalhes) detalhados++;
          else falhasDetalhes++;
        } catch {
          falhasDetalhes++; // Uma página indisponível não interrompe as demais.
        }
      }
    if (habilitada("detalhes"))
      resultados.push({
        fonte: "detalhes",
        ok: falhasDetalhes === 0,
        mensagem: `${detalhados} imóveis acompanhados conferidos na fonte; ${falhasDetalhes} indisponíveis`,
      });
    recebidos += detalhados + resultados.reduce((s, r) => s + (r.importacao?.lidos ?? 0), 0);
    const al = await alertas(tenantId);
    return {
      recebidos,
      resultados,
      alertas: al.filter((x) => x.novidades > 0).map((a) => ({ busca: a.busca.nome, novidades: a.novidades })),
    };
  }

  /** Novidades de cada busca salva desde a última vez que a equipe olhou. */

  /** `usuarioId` presente: só as buscas da equipe e as pessoais dessa pessoa. */
  async function alertas(tenantId: string, usuarioId?: string | null) {
    const [{ analisadas }, todas] = await Promise.all([carregar(tenantId), repo.listarBuscas(tenantId)]);
    const buscas = usuarioId === undefined ? todas : todas.filter((b) => visivel(b, usuarioId));
    const t = agora();
    return buscas.map((b) => {
      const desde = b.ultimaVerificacao ?? b.criadoEm;
      const filtros = filtrosOportunidade.parse(b.filtros);
      const novas = analisadas
        .filter((o) => atende(o, filtros, t))
        .filter(
          (o) => o.primeiraVezEm > desde || (o.baixouPreco && (o.historicoPreco.at(-1)?.em ?? o.primeiraVezEm) > desde),
        )
        .sort((a, c) => c.pontuacao - a.pontuacao);
      return { busca: b, novidades: novas.length, exemplos: novas.slice(0, 5).map(resumo) };
    });
  }

  const resumo = (o: OportunidadeAnalisada) => ({
    id: o.id,
    codigoFonte: o.codigoFonte,
    fonte: o.fonte,
    cidade: o.cidade,
    uf: o.uf,
    bairro: o.bairro,
    tipo: o.tipo,
    nomeTipo: o.nomeTipo,
    modalidade: o.modalidade,
    nomeModalidade: o.nomeModalidade,
    preco: o.preco,
    avaliacao: o.avaliacao,
    descontoPct: o.descontoPct,
    pontuacao: o.pontuacao,
    precoM2: o.precoM2,
    areaPrivativa: o.areaPrivativa,
    areaTerreno: o.areaTerreno,
    quartos: o.quartos,
    vagas: o.vagas,
    aceitaFinanciamento: o.aceitaFinanciamento,
    aceitaFgts: o.aceitaFgts,
    baixouPreco: o.baixouPreco,
    precoAnterior: o.precoAnterior,
    primeiraVezEm: o.primeiraVezEm,
    custoTotal: o.custos.total,
    margemPct: o.custos.margemPct,
    riscosAltos: o.riscos.filter((r) => r.nivel === "alto").length,
    link: o.link,
    nomeFonte: o.nomeFonte,
    dataLeilao: o.dataLeilao ?? o.detalhes?.primeiroLeilao ?? null,
    populacao: o.populacao,
  });

  function compativeis(o: OportunidadeAnalisada, encomendas: EncomendaResumo[]) {
    return encomendas.filter(
      (e) =>
        (!e.cidades?.length || e.cidades.some((c) => normalizarNome(c) === normalizarNome(o.cidade))) &&
        (!e.tipos?.length ||
          e.tipos.some(
            (t) =>
              t === o.tipo ||
              (o.tipo === "casa" && t.startsWith("casa")) ||
              (o.tipo === "rural" && ["chacara", "sitio", "fazenda"].includes(t)),
          )) &&
        (e.precoMax === undefined || o.custos.total <= e.precoMax * 1.05) &&
        (e.quartosMin === undefined || (o.quartos ?? 0) >= e.quartosMin),
    );
  }

  const quem = (ctx: { usuarioId: string | null }) => ctx.usuarioId ?? "equipe";
  const visivel = (b: BuscaSalva, usuarioId: string | null) =>
    b.escopo !== "pessoal" || b.criadoPor === (usuarioId ?? "equipe");

  /** Abre (se preciso) e altera a análise de uma oportunidade, gravando a auditoria. */
  async function alterarAnalise(
    ctx: { tenantId: string; usuarioId: string | null },
    oportunidadeId: string,
    acao: string,
    mudar: (a: Acompanhamento, autor: string) => string,
  ) {
    const autor = ctx.usuarioId
      ? ((await opcoes.nomeUsuario?.(ctx.tenantId, ctx.usuarioId).catch(() => null)) ?? ctx.usuarioId)
      : "equipe";
    const { porId } = await carregar(ctx.tenantId);
    if (!porId.has(oportunidadeId)) throw new TRPCError({ code: "NOT_FOUND", message: "Oportunidade não encontrada." });
    const existente = (await repo.listarAcompanhamentos(ctx.tenantId)).find((a) => a.oportunidadeId === oportunidadeId);
    const t = agora();
    const a: Acompanhamento = existente
      ? structuredClone(existente)
      : novaAnalise({ id: gerarId(), tenantId: ctx.tenantId, oportunidadeId }, autor, t);
    let detalhe: string;
    try {
      detalhe = mudar(a, autor);
    } catch (e) {
      if (e instanceof ErroRegra) throw new TRPCError({ code: "BAD_REQUEST", message: e.message });
      throw e;
    }
    a.atualizadoEm = t;
    a.atualizadoPor = autor;
    await repo.salvarAcompanhamento(a);
    await repo.registrarAuditoria({
      id: gerarId(),
      tenantId: ctx.tenantId,
      oportunidadeId,
      em: t,
      ator: autor,
      acao,
      detalhe,
    });
    if (acao === "situacao")
      await publicarEvento?.(EVENTOS_LEILOES.analiseSituacao, ctx.tenantId, { oportunidadeId, situacao: a.situacao });
    return a;
  }

  /** Resumo para agentes: só o que veio da fonte e o que foi calculado a partir dela. */
  const NAO_INFORMADO = "não informado pela fonte";
  const reais = (v: number | null) =>
    v === null ? NAO_INFORMADO : v.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
  const resumoAgente = (o: OportunidadeAnalisada) => ({
    ...resumo(o),
    texto: [
      `${o.nomeTipo} em ${o.bairro || NAO_INFORMADO}, ${o.cidade}/${o.uf} — fonte ${o.nomeFonte}, código ${o.codigoFonte}.`,
      `Preço: ${reais(o.preco)}. Avaliação da fonte: ${reais(o.avaliacao)}. Desconto: ${o.descontoPct === null ? "não calculado" : `${o.descontoPct.toLocaleString("pt-BR")}%`}.`,
      `Custo total estimado: ${reais(o.custos.total)}. Modalidade: ${o.nomeModalidade}. Financiamento: ${o.aceitaFinanciamento === null ? NAO_INFORMADO : o.aceitaFinanciamento ? "aceita" : "não aceita"}.`,
      `Nota ${o.pontuacao}/100. Riscos: ${o.riscos.map((r) => r.texto).join(" ")}`,
      "Desconto sobre a avaliação da fonte não é promessa de retorno; a decisão é sempre de uma pessoa.",
    ].join(" "),
  });

  const ler = procedimentoComPermissao("leiloes.ler");
  const escrever = procedimentoComPermissao("leiloes.gravar");

  const admin = router({
    /** Visão geral: totais, regiões, destaques do dia e alertas das buscas salvas. */
    painel: ler.query(async ({ ctx }) => {
      const { analisadas } = await carregar(ctx.tenantId);
      const t = agora();
      const ativas = analisadas.filter((o) => o.ativo);
      const r = buscar(ativas, { porPagina: 12, ordem: "pontuacao" }, t);
      const [importacoes, al, acompanhamentos] = await Promise.all([
        repo.listarImportacoes(ctx.tenantId, 5),
        alertas(ctx.tenantId, ctx.usuarioId),
        repo.listarAcompanhamentos(ctx.tenantId),
      ]);
      return {
        totalAtivas: ativas.length,
        resumo: r.resumo,
        porRegiao: agrupar(ativas, "regiao"),
        porUf: agrupar(ativas, "uf"),
        destaques: r.itens.map(resumo),
        importacoes,
        alertas: al.map((a) => ({ id: a.busca.id, nome: a.busca.nome, novidades: a.novidades, exemplos: a.exemplos })),
        acompanhando: acompanhamentos.filter((a) => a.situacao !== "descartado").length,
        fontes: CATALOGO_FONTES.map((f) => ({
          ...f,
          total: f.id === "caixa" || f.id === "uniao" ? ativas.filter((o) => o.fonte === f.id).length : null,
        })),
        porFonte: r.facetas.fontes,
        taxas: await taxasSemEsperar(),
      };
    }),

    buscar: ler.input(entradaBusca).query(async ({ ctx, input }) => {
      const { parametros, ...filtros } = input;
      const { todas, analisadas, mercado } = await carregar(ctx.tenantId);
      const todasAnalisadas =
        parametros && Object.keys(parametros).length ? todas.map((o) => analisar(o, parametros, mercado)) : analisadas;
      // Situação na fila de análise da equipe: filtro e selo nos cartões.
      const situacoes = new Map(
        (await repo.listarAcompanhamentos(ctx.tenantId)).map((a) => [a.oportunidadeId, a.situacao]),
      );
      const base = filtros.analise?.length
        ? todasAnalisadas.filter((o) => filtros.analise!.includes(situacoes.get(o.id) ?? "fora"))
        : todasAnalisadas;
      const r = buscar(base, filtros, agora());
      return {
        ...r,
        itens: r.itens.map((o) => {
          const sit = situacoes.get(o.id) ?? null;
          return { ...resumo(o), analise: sit, nomeAnalise: sit ? NOME_SITUACAO[sit] : null };
        }),
        naFila: situacoes.size,
      };
    }),

    detalhe: ler
      .input(z.object({ id: z.string().uuid(), parametros: parametrosCusto.partial().optional() }))
      .query(async ({ ctx, input }) => {
        let aviso: string | null = null;
        const antes = (await carregar(ctx.tenantId)).porId.get(input.id);
        if (!antes) throw new TRPCError({ code: "NOT_FOUND", message: "Oportunidade não encontrada." });
        // Página da fonte: na primeira abertura e de novo após 3 dias (datas de leilão mudam).
        const velho = !antes.detalhes || agora().getTime() - antes.detalhes.consultadoEm.getTime() > 3 * 86_400_000;
        if (velho && (antes.fonte === "caixa" || antes.fonte === "uniao") && antes.ativo) {
          try {
            await detalharFonte(ctx.tenantId, input.id);
          } catch (e) {
            aviso = `Não foi possível ler a página do imóvel na fonte agora (${(e as Error).message}).`;
          }
        }
        const { todas, analisadas, porId, mercado } = await carregar(ctx.tenantId);
        const base = porId.get(input.id)!;
        const acomp =
          (await repo.listarAcompanhamentos(ctx.tenantId)).find((a) => a.oportunidadeId === input.id) ?? null;
        const parametros = input.parametros ?? acomp?.parametros;
        const o = parametros ? analisar(todas.find((x) => x.id === input.id)!, parametros, mercado) : base;
        const mesmaCidade = analisadas.filter(
          (x) => x.ativo && x.uf === o.uf && x.cidade === o.cidade && x.tipo === o.tipo,
        );
        const m2 = mesmaCidade
          .map((x) => x.precoM2)
          .filter((x): x is number => x !== null)
          .sort((a, b) => a - b);
        const encomendas = (await opcoes.encomendas?.(ctx.tenantId)) ?? [];
        const comparavel = m2.length >= 5;
        const [t, bancos] = o.aceitaFinanciamento ? await Promise.all([taxasAtuais(), jurosPorBanco()]) : [null, null];
        // Taxa da Caixa no SBPE (mercado): TR quando houver, senão a primeira modalidade de mercado em que ela aparece.
        const daCaixa = (bancos?.modalidades ?? []).filter((m) => m.regime === "mercado" && m.caixaAoAno !== null);
        const caixaMercado = (daCaixa.find((m) => m.indexador === "TR") ?? daCaixa[0])?.caixaAoAno ?? null;
        return {
          aviso,
          financiamento: t
            ? {
                taxas: t,
                simulacao: simularParcela(o.custos.preco, 20, 420, t.mercadoAa),
                simulacao30: simularParcela(o.custos.preco, 30, 360, t.mercadoAa),
                /** Na Caixa (taxa de mercado + TR do mês, pela API Olinda), quando o BCB informar. */
                simulacaoCaixa: caixaMercado ? simularParcela(o.custos.preco, 20, 420, caixaMercado) : null,
                porBanco: bancos,
              }
            : null,
          oportunidade: { ...o, resumo: resumo(o) },
          /** Por que a nota é essa (cada ponto com o motivo). */
          motivosNota: motivosDaNota(o, o.custos, o.riscos),
          acompanhamento: acomp ? { ...acomp, nomeSituacao: NOME_SITUACAO[acomp.situacao] } : null,
          /** Para onde a análise pode ir agora (botões da tela). */
          transicoes: (acomp ? TRANSICOES[acomp.situacao] : []).map((s) => ({ situacao: s, nome: NOME_SITUACAO[s] })),
          checklist: CHECKLIST,
          auditoria: acomp ? await repo.listarAuditoria(ctx.tenantId, input.id, 30) : [],
          comparativo: {
            mesmaCidadeETipo: mesmaCidade.length,
            medianaM2: comparavel ? m2[Math.floor(m2.length / 2)]! : null,
            posicaoM2:
              o.precoM2 !== null && comparavel
                ? Math.round((m2.filter((x) => x < o.precoM2!).length / (m2.length - 1)) * 100)
                : null,
          },
          similares: mesmaCidade
            .filter((x) => x.id !== o.id)
            .sort((a, b) => b.pontuacao - a.pontuacao)
            .slice(0, 6)
            .map(resumo),
          encomendasCompativeis: compativeis(o, encomendas).map((e) => ({ id: e.id, rotulo: e.rotulo })),
        };
      }),

    /** Lista de UFs, mesorregiões, regiões intermediárias e cidades com a contagem de oportunidades ativas. */
    localidades: ler
      .input(z.object({ uf: z.string().length(2).optional() }).default({}))
      .query(async ({ ctx, input }) => {
        const { analisadas } = await carregar(ctx.tenantId);
        const ativas = analisadas.filter((o) => o.ativo);
        const contagem = (chave: (o: OportunidadeAnalisada) => string | null) => {
          const m = new Map<string, number>();
          for (const o of ativas) {
            const k = chave(o);
            if (k) m.set(k, (m.get(k) ?? 0) + 1);
          }
          return m;
        };
        const porUf = contagem((o) => o.uf);
        const loc = localidades();
        const uf = input.uf?.toUpperCase();
        const naUf = uf ? ativas.filter((o) => o.uf === uf) : [];
        const mapa = (lista: (string | null)[]) => {
          const m = new Map<string, number>();
          for (const x of lista) if (x) m.set(x, (m.get(x) ?? 0) + 1);
          return [...m.entries()]
            .map(([nome, total]) => ({ nome, total }))
            .sort((a, b) => a.nome.localeCompare(b.nome, "pt-BR"));
        };
        const cidadesComOferta = contagem((o) => (o.uf === uf ? normalizarNome(o.cidade) : null));
        return {
          regioes: ["Norte", "Nordeste", "Centro-Oeste", "Sudeste", "Sul"].map((r) => ({
            nome: r,
            total: ativas.filter((o) => o.regiao === r).length,
          })),
          ufs: loc.ufs.map((u) => ({ ...u, total: porUf.get(u.uf) ?? 0 })),
          mesorregioes: uf ? mapa(naUf.map((o) => o.mesorregiao)) : [],
          regioesIntermediarias: uf ? mapa(naUf.map((o) => o.regiaoIntermediaria)) : [],
          cidades: uf
            ? loc.municipios(uf).map((m) => ({
                nome: m.cidade,
                mesorregiao: m.mesorregiao,
                total: cidadesComOferta.get(normalizarNome(m.cidade)) ?? 0,
              }))
            : [],
        };
      }),

    /** Mapa regional: agrega por região, UF, região intermediária, mesorregião ou cidade. */
    regional: ler
      .input(z.object({ nivel: z.enum(NIVEIS), filtros: filtrosOportunidade.optional() }))
      .query(async ({ ctx, input }) => {
        const { analisadas } = await carregar(ctx.tenantId);
        const t = agora();
        const f = filtrosOportunidade.parse(input.filtros ?? {});
        const primeira = dataPrimeiraCarga(analisadas);
        const sel = analisadas.filter((o) => atende(o, f, t, primeira));
        return {
          nivel: input.nivel as NivelRegional,
          grupos: agrupar(sel, input.nivel).slice(0, 200),
          total: sel.length,
        };
      }),

    /** CSV (";", UTF-8 com BOM) do resultado de uma busca, para planilha. */
    exportar: ler.input(entradaBusca).mutation(async ({ ctx, input }) => {
      const { parametros, ...filtros } = input;
      const { todas, analisadas, mercado } = await carregar(ctx.tenantId);
      const base =
        parametros && Object.keys(parametros).length ? todas.map((o) => analisar(o, parametros, mercado)) : analisadas;
      const t = agora();
      const f = filtrosOportunidade.parse(filtros);
      const primeira = dataPrimeiraCarga(base);
      const sel = base
        .filter((o) => atende(o, f, t, primeira))
        .sort((a, b) => b.pontuacao - a.pontuacao)
        .slice(0, 5000);
      const cab = [
        "Código",
        "Fonte",
        "UF",
        "Cidade",
        "Bairro",
        "Endereço",
        "Tipo",
        "Modalidade",
        "Preço",
        "Avaliação",
        "Desconto %",
        "Custo total",
        "Margem %",
        "Nota",
        "Área",
        "Quartos",
        "Financiamento",
        "Link",
      ];
      const esc = (v: unknown) => {
        const s = v === null || v === undefined ? "" : typeof v === "number" ? String(v).replace(".", ",") : String(v);
        return /[;"\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
      };
      const linhas = sel.map((o) =>
        [
          o.codigoFonte,
          o.fonte,
          o.uf,
          o.cidade,
          o.bairro,
          o.endereco,
          NOME_TIPO[o.tipo],
          NOME_MODALIDADE[o.modalidade],
          o.preco,
          o.avaliacao,
          o.descontoPct,
          o.custos.total,
          o.custos.margemPct,
          o.pontuacao,
          o.areaPrivativa ?? o.areaTerreno,
          o.quartos,
          o.aceitaFinanciamento === null ? "" : o.aceitaFinanciamento ? "Sim" : "Não",
          o.link,
        ]
          .map(esc)
          .join(";"),
      );
      return {
        nome: `oportunidades-${t.toISOString().slice(0, 10)}.csv`,
        total: sel.length,
        conteudo: `﻿${[cab.join(";"), ...linhas].join("\n")}\n`,
      };
    }),

    importacoes: ler.query(({ ctx }) => repo.listarImportacoes(ctx.tenantId, 30)),

    /** Baixa agora a lista oficial da Caixa (do Brasil todo ou de uma UF) e concilia. */
    importarCaixa: escrever
      .input(z.object({ uf: z.string().length(2).optional() }).default({}))
      .mutation(async ({ ctx, input }) => {
        try {
          return await importarCaixa(ctx.tenantId, input.uf);
        } catch (e) {
          throw new TRPCError({
            code: "BAD_GATEWAY",
            message: `Não foi possível baixar a lista da Caixa agora: ${(e as Error).message}. Dá para baixar o arquivo no site da Caixa e enviar por aqui.`,
          });
        }
      }),

    /** Coleta agora a União ou todas as fontes (igual ao radar diário). */
    importarFonte: escrever.input(z.object({ fonte: z.enum(["uniao", "todas"]) })).mutation(async ({ ctx, input }) => {
      if (input.fonte === "todas") return radarCompleto(ctx.tenantId);
      try {
        const r = await importarUniao(ctx.tenantId);
        const i = r.importacao;
        return {
          resultados: [{ fonte: "uniao", ok: true, importacao: i, mensagem: `${i.lidos} lidos, ${i.novos} novos` }],
          alertas: r.alertas,
        };
      } catch (e) {
        throw new TRPCError({
          code: "BAD_GATEWAY",
          message: `O portal de imóveis da União não respondeu: ${(e as Error).message}`,
        });
      }
    }),

    /** Relê a página do imóvel na fonte (Caixa ou União). */
    detalharFonte: escrever.input(z.object({ id: z.string().uuid() })).mutation(async ({ ctx, input }) => {
      try {
        const o = await detalharFonte(ctx.tenantId, input.id);
        return { ok: !!o?.detalhes, consultadoEm: o?.detalhes?.consultadoEm ?? null };
      } catch (e) {
        throw new TRPCError({
          code: "BAD_GATEWAY",
          message: `A página do imóvel na fonte não respondeu: ${(e as Error).message}`,
        });
      }
    }),

    /** Feeds de leiloeiros e bancos conveniados. */
    fontesExternas: router({
      listar: ler.query(({ ctx }) => repo.listarFontesExternas(ctx.tenantId)),
      salvar: escrever.input(entradaFonteExterna).mutation(async ({ ctx, input }) => {
        const atual = input.id
          ? (await repo.listarFontesExternas(ctx.tenantId)).find((f) => f.id === input.id)
          : undefined;
        return repo.salvarFonteExterna({
          id: atual?.id ?? gerarId(),
          tenantId: ctx.tenantId,
          nome: input.nome,
          origem: input.origem,
          url: input.url,
          formato: input.formato,
          ativa: input.ativa,
          criadoEm: atual?.criadoEm ?? agora(),
          ultimaColeta: atual?.ultimaColeta ?? null,
          ultimoResultado: atual?.ultimoResultado ?? null,
        });
      }),
      remover: escrever.input(z.object({ id: z.string().uuid() })).mutation(async ({ ctx, input }) => {
        await repo.removerFonteExterna(ctx.tenantId, input.id);
        return { ok: true };
      }),
      coletar: escrever.input(z.object({ id: z.string().uuid() })).mutation(async ({ ctx, input }) => {
        const f = (await repo.listarFontesExternas(ctx.tenantId)).find((x) => x.id === input.id);
        if (!f) throw new TRPCError({ code: "NOT_FOUND", message: "Feed não encontrado." });
        try {
          return await coletarParceiro(f);
        } catch (e) {
          throw new TRPCError({
            code: "BAD_GATEWAY",
            message: `Não foi possível coletar o feed: ${(e as Error).message}`,
          });
        }
      }),
    }),

    /** Envio de arquivo: a lista da Caixa baixada à mão ou a planilha de um leiloeiro. */

    importarArquivo: escrever
      .input(
        z.object({
          formato: z.enum(["caixa", "planilha"]),
          fonte: fonteLeilao.default("manual"),
          conteudoBase64: z.string().min(10).max(40_000_000),
        }),
      )
      .mutation(async ({ ctx, input }) => {
        const bruto = new Uint8Array(Buffer.from(input.conteudoBase64, "base64"));
        if (input.formato === "caixa") {
          const lida = dadosDaListaCaixa(bruto, localidades());
          if (!lida.dados.length)
            throw new TRPCError({ code: "BAD_REQUEST", message: "Não reconheci o arquivo como a lista da Caixa." });
          const ufs = [...new Set(lida.dados.map((d) => d.uf))];
          return aplicarImportacao(ctx.tenantId, "caixa", lida.dados, {
            completa: true,
            erros: lida.erros,
            dataGeracaoFonte: lida.dataGeracao,
            ufs: ufs.length > 20 ? undefined : ufs,
            hash: sha256(bruto),
          });
        }
        const texto = ehXlsx(bruto) ? xlsxParaTexto(bruto) : decodificar(bruto);
        const lida = dadosDaPlanilha(texto, input.fonte, localidades());
        if (!lida.dados.length)
          throw new TRPCError({ code: "BAD_REQUEST", message: lida.erros[0] ?? "A planilha não tem linhas válidas." });
        return aplicarImportacao(ctx.tenantId, input.fonte, lida.dados, {
          completa: false,
          erros: lida.erros,
          dataGeracaoFonte: null,
          hash: sha256(bruto),
        });
      }),

    /** Cadastro manual (edital de leilão judicial, imóvel de outro banco, indicação). */
    cadastrar: escrever.input(entradaCadastro).mutation(async ({ ctx, input }) => {
      const loc = localidades().achar(input.uf, input.cidade);
      const { uf: _u, cidade: _c, codigoFonte, ...resto } = input;
      const dados: DadosFonte = {
        ...loc,
        ...resto,
        codigoFonte: codigoFonte ?? `M${agora().getTime().toString(36).toUpperCase()}`,
        descontoPct:
          input.avaliacao && input.avaliacao > input.preco
            ? Math.round((1 - input.preco / input.avaliacao) * 1000) / 10
            : 0,
      };
      const r = await aplicarImportacao(ctx.tenantId, input.fonte, [dados], {
        completa: false,
        erros: [],
        dataGeracaoFonte: null,
      });
      const { todas } = await carregar(ctx.tenantId);
      return {
        ...r,
        id: todas.find((o) => o.fonte === input.fonte && o.codigoFonte === dados.codigoFonte)?.id ?? null,
      };
    }),

    buscas: router({
      listar: ler.query(async ({ ctx }) =>
        (await repo.listarBuscas(ctx.tenantId)).filter((b) => visivel(b, ctx.usuarioId)),
      ),
      salvar: escrever
        .input(
          z.object({
            id: z.string().uuid().optional(),
            nome: z.string().trim().min(2).max(80),
            filtros: filtrosOportunidade.partial(),
            escopo: z.enum(["equipe", "pessoal"]).default("equipe"),
          }),
        )
        .mutation(async ({ ctx, input }) => {
          const existentes = await repo.listarBuscas(ctx.tenantId);
          const atual = input.id ? existentes.find((b) => b.id === input.id && visivel(b, ctx.usuarioId)) : undefined;
          if (input.id && !atual) throw new TRPCError({ code: "NOT_FOUND", message: "Busca não encontrada." });
          if (!atual && existentes.filter((b) => b.criadoPor === quem(ctx)).length >= 50)
            throw new TRPCError({ code: "BAD_REQUEST", message: "Limite de 50 buscas salvas por pessoa." });
          const { pagina: _p, porPagina: _pp, ...filtros } = input.filtros;
          const b: BuscaSalva = {
            id: atual?.id ?? gerarId(),
            tenantId: ctx.tenantId,
            nome: input.nome,
            filtros: filtros as FiltrosOportunidade,
            criadoEm: atual?.criadoEm ?? agora(),
            criadoPor: atual?.criadoPor ?? ctx.usuarioId ?? "equipe",
            ultimaVerificacao: atual?.ultimaVerificacao ?? agora(),
            escopo: input.escopo,
          };
          return repo.salvarBusca(b);
        }),
      remover: escrever.input(z.object({ id: z.string().uuid() })).mutation(async ({ ctx, input }) => {
        const b = (await repo.listarBuscas(ctx.tenantId)).find((x) => x.id === input.id && visivel(x, ctx.usuarioId));
        if (!b) throw new TRPCError({ code: "NOT_FOUND", message: "Busca não encontrada." });
        await repo.removerBusca(ctx.tenantId, input.id);
        return { ok: true };
      }),
      /** Marca as novidades como vistas. */
      visto: escrever.input(z.object({ id: z.string().uuid() })).mutation(async ({ ctx, input }) => {
        const b = (await repo.listarBuscas(ctx.tenantId)).find((x) => x.id === input.id && visivel(x, ctx.usuarioId));
        if (!b) throw new TRPCError({ code: "NOT_FOUND", message: "Busca não encontrada." });
        return repo.salvarBusca({ ...b, ultimaVerificacao: agora() });
      }),
      alertas: ler.query(async ({ ctx }) =>
        (await alertas(ctx.tenantId, ctx.usuarioId)).map((a) => ({
          id: a.busca.id,
          nome: a.busca.nome,
          escopo: a.busca.escopo,
          pessoal: a.busca.escopo === "pessoal",
          filtros: a.busca.filtros,
          novidades: a.novidades,
          exemplos: a.exemplos,
        })),
      ),
    }),

    acompanhamentos: router({
      listar: ler.query(async ({ ctx }) => {
        const [{ porId }, lista] = await Promise.all([
          carregar(ctx.tenantId),
          repo.listarAcompanhamentos(ctx.tenantId),
        ]);
        return lista
          .sort((a, b) => b.atualizadoEm.getTime() - a.atualizadoEm.getTime())
          .map((a) => {
            const o = porId.get(a.oportunidadeId);
            return {
              ...a,
              nomeSituacao: NOME_SITUACAO[a.situacao],
              pendentes: a.checklist.filter((c) => c.situacao === "pendente").length,
              oportunidade: o ? { ...resumo(o), ativo: o.ativo, saiuEm: o.saiuEm } : null,
            };
          });
      }),
    }),

    /**
     * Análise humana (fila de due diligence): abrir, mudar a situação pelas transições permitidas,
     * responsável, checklist com situação por item, anotações e custos. Tudo vai para a auditoria.
     */
    analise: router({
      abrir: escrever.input(entradaAnalise).mutation(async ({ ctx, input }) => {
        const r = await alterarAnalise(ctx, input.oportunidadeId, "abrir", () => "Entrou na fila de análise.");
        return r;
      }),
      situacao: escrever
        .input(entradaAnalise.extend({ situacao: situacaoAnalise, motivo: z.string().trim().max(500).optional() }))
        .mutation(({ ctx, input }) =>
          alterarAnalise(ctx, input.oportunidadeId, "situacao", (a) => mudarSituacao(a, input.situacao, input.motivo)),
        ),
      responsavel: escrever
        .input(entradaAnalise.extend({ responsavel: z.string().trim().max(120).nullable() }))
        .mutation(({ ctx, input }) =>
          alterarAnalise(ctx, input.oportunidadeId, "responsavel", (a) => {
            const novo = input.responsavel?.trim() || null;
            if (novo === a.responsavel) throw new ErroRegra("O responsável já é esse.");
            a.responsavel = novo;
            return `Responsável: ${novo ?? "nenhum"}.`;
          }),
        ),
      anotar: escrever
        .input(entradaAnalise.extend({ texto: z.string().max(4000) }))
        .mutation(({ ctx, input }) =>
          alterarAnalise(ctx, input.oportunidadeId, "anotacao", (a, autor) => anotar(a, input.texto, autor, agora())),
        ),
      checklist: escrever
        .input(
          entradaAnalise.extend({
            chave: z.string().min(1).max(60),
            situacao: z.enum(["pendente", "ok", "atencao", "nao_se_aplica"]).optional(),
            responsavel: z.string().trim().max(120).nullable().optional(),
            anotacao: z.string().max(1000).optional(),
          }),
        )
        .mutation(({ ctx, input }) => {
          const { oportunidadeId, chave, ...mudanca } = input;
          return alterarAnalise(ctx, oportunidadeId, "checklist", (a, autor) =>
            atualizarItem(a, chave, mudanca, autor, agora()),
          );
        }),
      adicionarItem: escrever
        .input(entradaAnalise.extend({ texto: z.string().max(200) }))
        .mutation(({ ctx, input }) =>
          alterarAnalise(ctx, input.oportunidadeId, "checklist", (a, autor) =>
            adicionarItem(a, input.texto, autor, agora(), gerarId),
          ),
        ),
      custos: escrever
        .input(entradaAnalise.extend({ parametros: parametrosCusto.partial() }))
        .mutation(({ ctx, input }) =>
          alterarAnalise(ctx, input.oportunidadeId, "custos", (a) => {
            a.parametros = input.parametros;
            const p = Object.entries(input.parametros).map(([k, v]) => `${k}=${v}`);
            return p.length ? `Custos ajustados: ${p.join(", ")}.` : "Custos voltaram ao padrão.";
          }),
        ),
      auditoria: ler
        .input(entradaAnalise)
        .query(({ ctx, input }) => repo.listarAuditoria(ctx.tenantId, input.oportunidadeId, 200)),
    }),
  });

  const entradaMercado = z.object({ site: z.string().min(2).max(120) });
  const entradaComparar = entradaMercado.extend({
    alvo: z.discriminatedUnion("tipo", [
      z.object({ tipo: z.literal("imovel"), id: z.string().min(1).max(120) }),
      z.object({
        tipo: z.literal("bairro"),
        bairro: z.string().trim().min(1).max(100),
        cidade: z.string().trim().min(2).max(100).optional(),
      }),
      z.object({ tipo: z.literal("regiao") }),
    ]),
  });
  async function mercadoEmpresa(tenant: string, site: string) {
    const e = await opcoes.resolverEmpresaMercado?.(tenant, site);
    if (!e || !opcoes.mercado)
      throw new TRPCError({ code: "NOT_FOUND", message: "Radar indisponível para esta empresa." });
    return e.id;
  }
  async function diagnosticoRegional(tenant: string, empresa: string) {
    if (!opcoes.mercado)
      throw new TRPCError({ code: "PRECONDITION_FAILED", message: "Mercado regional não configurado." });
    const [dados, saude] = await Promise.all([
      opcoes.mercado.consultar(tenant, empresa),
      opcoes.mercado.saude(tenant, empresa),
    ]);
    return diagnosticarRegiao({
      analises: referenciasGrafoConfirmadas(dados.analises, dados.grafo),
      fontes: saude.fontes,
      agora: agora(),
    });
  }
  const mercado = router({
    sentinela: procedimentoComPermissao("integracoes.ler")
      .input(
        entradaMercado.extend({
          dias: z.number().int().min(1).max(60).default(7),
          pagina: z.number().int().min(0).max(10000).default(0),
          fonte: z.string().trim().min(1).max(120).optional(),
          tipo: z.enum(["novo", "queda", "alta"]).optional(),
        }),
      )
      .query(async ({ ctx, input }) =>
        opcoes.mercado!.sentinela(ctx.tenantId, await mercadoEmpresa(ctx.tenantId, input.site), input),
      ),

    regional: procedimentoComPermissao("integracoes.ler")
      .input(entradaMercado)
      .query(async ({ ctx, input }) =>
        diagnosticoRegional(ctx.tenantId, await mercadoEmpresa(ctx.tenantId, input.site)),
      ),
    consultar: procedimentoComPermissao("integracoes.ler")
      .input(entradaMercado)
      .query(async ({ ctx, input }) =>
        opcoes.mercado!.consultar(ctx.tenantId, await mercadoEmpresa(ctx.tenantId, input.site)),
      ),
    coletar: procedimentoComPermissao("integracoes.verificar")
      .input(entradaMercado)
      .mutation(async ({ ctx, input }) =>
        opcoes.mercado!.coletar(ctx.tenantId, await mercadoEmpresa(ctx.tenantId, input.site)),
      ),
    importar: procedimentoComPermissao("integracoes.verificar")
      .input(
        entradaMercado.extend({
          fonte: z.enum(["parceiro", "facebook"]),
          autorizado: z.literal(true),
          anuncios: z.array(z.unknown()).max(1000),
        }),
      )
      .mutation(async ({ ctx, input }) =>
        opcoes.mercado!.importar(
          ctx.tenantId,
          await mercadoEmpresa(ctx.tenantId, input.site),
          input.fonte,
          input.anuncios,
          ctx.usuarioId ?? "equipe",
        ),
      ),
    sincronizarGrafo: procedimentoComPermissao("dados.importar")
      .input(entradaMercado)
      .mutation(async ({ ctx, input }) => {
        if (!ctx.permissoes.has("integracoes.verificar") && !ctx.permissoes.has("*"))
          throw new TRPCError({ code: "FORBIDDEN" });
        return opcoes.mercado!.projetar(ctx.tenantId, await mercadoEmpresa(ctx.tenantId, input.site));
      }),
    /**
     * Comparativo para o grafo: imóvel (id do acervo), bairro ou região, contra os anúncios públicos do radar.
     * Só leitura: não coleta, não grava e não chama fonte de anúncio (juros e SINAPI vêm do cache diário).
     */
    rotina: router({
      ultima: procedimentoComPermissao("integracoes.ler")
        .input(entradaMercado)
        .query(async ({ ctx, input }) =>
          rotina ? rotina.ultimoResumo(ctx.tenantId, await mercadoEmpresa(ctx.tenantId, input.site)) : null,
        ),
      executar: procedimentoComPermissao("integracoes.verificar")
        .input(entradaMercado.extend({ confirmado: z.literal(true) }))
        .mutation(async ({ ctx, input }) => rotinaDiaria(ctx.tenantId, await mercadoEmpresa(ctx.tenantId, input.site))),
    }),
    tarefas: router({
      listar: procedimentoComPermissao("integracoes.ler")
        .input(entradaMercado)
        .query(async ({ ctx, input }) =>
          rotina ? rotina.tarefas(ctx.tenantId, await mercadoEmpresa(ctx.tenantId, input.site)) : [],
        ),
      /** Só registra a decisão: o preço muda no cadastro do imóvel, pelo corretor ou gestor. */
      decidir: procedimentoComPermissao("imobiliaria.imovel.gravar")
        .input(
          entradaMercado.extend({
            id: z.string().min(3).max(300),
            decisao: z.enum(["aprovada", "recusada"]),
            motivo: z.string().trim().max(300).optional(),
          }),
        )
        .mutation(async ({ ctx, input }) => {
          if (!rotina)
            throw new TRPCError({ code: "PRECONDITION_FAILED", message: "Rotina do mercado não configurada." });
          try {
            return await rotina.decidir(
              ctx.tenantId,
              await mercadoEmpresa(ctx.tenantId, input.site),
              input.id,
              input.decisao,
              ctx.usuarioId ?? "equipe",
              input.motivo,
            );
          } catch (e) {
            throw new TRPCError({ code: "BAD_REQUEST", message: (e as Error).message });
          }
        }),
    }),
    /** Captura assistida: o corretor cola o texto de um anúncio que viu; o servidor não busca nada. */
    capturar: router({
      analisar: procedimentoComPermissao("imobiliaria.imovel.gravar")
        .input(
          entradaMercado.extend({
            url: z.string().url().max(1000),
            concorrente: z.string().trim().min(2).max(80),
            texto: z.string().min(20).max(60_000),
          }),
        )
        .mutation(async ({ ctx, input }) => {
          await mercadoEmpresa(ctx.tenantId, input.site);
          try {
            return lerAnuncioColado(input);
          } catch (e) {
            throw new TRPCError({ code: "BAD_REQUEST", message: (e as Error).message });
          }
        }),
      salvar: procedimentoComPermissao("imobiliaria.imovel.gravar")
        .input(entradaMercado.extend({ campos: camposCaptura }))
        .mutation(async ({ ctx, input }) => {
          const empresa = await mercadoEmpresa(ctx.tenantId, input.site);
          let anuncio: ReturnType<typeof anuncioCapturado>;
          try {
            anuncio = anuncioCapturado(input.campos, agora());
          } catch {
            throw new TRPCError({ code: "BAD_REQUEST", message: "Confira link, preço e área do anúncio." });
          }
          const r = await opcoes.mercado!.importar(
            ctx.tenantId,
            empresa,
            "captura",
            [anuncio],
            ctx.usuarioId ?? "equipe",
          );
          if (!r.aceitos) throw new TRPCError({ code: "BAD_REQUEST", message: "Cidade fora da região do radar." });
          return { id: anuncio.id, aceitos: r.aceitos };
        }),
      recentes: procedimentoComPermissao("integracoes.ler")
        .input(entradaMercado)
        .query(async ({ ctx, input }) => {
          const r = await opcoes.mercado!.ativos(ctx.tenantId, await mercadoEmpresa(ctx.tenantId, input.site));
          return r.anuncios
            .filter((a) => a.fonte === "captura")
            .sort((a, b) => b.observadoEm.localeCompare(a.observadoEm))
            .slice(0, 50)
            .map((a) => ({
              id: a.id,
              titulo: a.titulo,
              concorrente: a.concorrente ?? null,
              url: a.url,
              cidade: a.cidade,
              bairro: a.bairro,
              tipo: a.tipo,
              operacao: a.operacao,
              preco: a.preco,
              area: a.area,
              observadoEm: a.observadoEm,
            }));
        }),
    }),
    /** Avisos à equipe: e-mail, WhatsApp pelo WAHA (pareamento por QR) e a chave geral de envio. */
    avisos: router({
      consultar: procedimentoComPermissao("integracoes.verificar")
        .input(entradaMercado)
        .query(async ({ ctx, input }) =>
          servicoAvisos().consultar(ctx.tenantId, await mercadoEmpresa(ctx.tenantId, input.site)),
        ),
      salvar: procedimentoComPermissao("integracoes.verificar")
        .input(entradaMercado.extend({ config: entradaAvisos }))
        .mutation(async ({ ctx, input }) =>
          comErro(async () =>
            servicoAvisos().salvar(
              ctx.tenantId,
              await mercadoEmpresa(ctx.tenantId, input.site),
              input.config,
              ctx.usuarioId ?? "equipe",
            ),
          ),
        ),
      ligar: procedimentoComPermissao("integracoes.verificar")
        .input(entradaMercado.extend({ ligado: z.boolean(), confirmado: z.literal(true) }))
        .mutation(async ({ ctx, input }) =>
          comErro(async () =>
            servicoAvisos().ligar(
              ctx.tenantId,
              await mercadoEmpresa(ctx.tenantId, input.site),
              input.ligado,
              ctx.usuarioId ?? "equipe",
            ),
          ),
        ),
      testar: procedimentoComPermissao("integracoes.verificar")
        .input(entradaMercado.extend({ confirmado: z.literal(true) }))
        .mutation(async ({ ctx, input }) =>
          comErro(async () =>
            servicoAvisos().testar(
              ctx.tenantId,
              await mercadoEmpresa(ctx.tenantId, input.site),
              ctx.usuarioId ?? "equipe",
            ),
          ),
        ),
      waha: procedimentoComPermissao("integracoes.verificar")
        .input(
          entradaMercado.extend({
            acao: z.enum(["status", "iniciar", "qr", "codigo"]),
            numero: z
              .string()
              .transform((s) => s.replace(/\D/g, ""))
              .refine((s) => /^\d{12,13}$/.test(s))
              .optional(),
          }),
        )
        .mutation(async ({ ctx, input }) =>
          comErro(async () =>
            servicoAvisos().waha(
              ctx.tenantId,
              await mercadoEmpresa(ctx.tenantId, input.site),
              input.acao,
              input.numero,
            ),
          ),
        ),
      ultimosAlertas: procedimentoComPermissao("integracoes.ler")
        .input(entradaMercado.extend({ limite: z.number().int().min(1).max(50).default(10) }))
        .query(async ({ ctx, input }) =>
          servicoAvisos().ultimosAlertas(ctx.tenantId, await mercadoEmpresa(ctx.tenantId, input.site), input.limite),
        ),
      avaliarAlertas: procedimentoComPermissao("integracoes.verificar")
        .input(entradaMercado.extend({ confirmado: z.literal(true) }))
        .mutation(async ({ ctx, input }) =>
          comErro(async () =>
            servicoAvisos().avaliarAlertas(
              ctx.tenantId,
              await mercadoEmpresa(ctx.tenantId, input.site),
              ctx.usuarioId ?? "equipe",
            ),
          ),
        ),
    }),
    cadastroInicial: router({
      listar: procedimentoComPermissao("pessoas.ler")
        .input(entradaMercado)
        .query(async ({ ctx, input }) => {
          if (!cadastroInicial)
            throw new TRPCError({ code: "PRECONDITION_FAILED", message: "Cadastro inicial indisponível." });
          return cadastroInicial.listar(ctx.tenantId, await mercadoEmpresa(ctx.tenantId, input.site));
        }),
      importar: procedimentoComPermissao("pessoas.gravar")
        .input(entradaMercado.extend({ registros: z.array(entradaCadastroInicial).min(1).max(200) }))
        .mutation(({ ctx, input }) =>
          comErro(async () => {
            if (!cadastroInicial)
              throw new TRPCError({ code: "PRECONDITION_FAILED", message: "Cadastro inicial indisponível." });
            return cadastroInicial.importar(
              ctx.tenantId,
              await mercadoEmpresa(ctx.tenantId, input.site),
              input.registros,
              ctx.usuarioId ?? "equipe",
            );
          }),
        ),
    }),
    sinaisConstrutora: router({
      atualizar: procedimentoComPermissao("integracoes.verificar")
        .input(
          entradaMercado.extend({
            confirmado: z.literal(true),
            fonte: z.enum(["ibge", "sinapi", "pncp", "obrasgov", "contratos", "pca", "transferegov"]),
            continuar: z.boolean().optional(),
          }),
        )
        .mutation(async ({ ctx, input }) => {
          const empresa = await mercadoEmpresa(ctx.tenantId, input.site);
          if (!sinais) throw new TRPCError({ code: "PRECONDITION_FAILED", message: "Fontes não configuradas." });
          return sinais.atualizar(ctx.tenantId, empresa, input.fonte, input.continuar);
        }),
    }),
    construtoras: router({
      consultar: procedimentoComPermissao("integracoes.ler")
        .input(entradaMercado)
        .query(async ({ ctx, input }) =>
          construtoras ? construtoras.consultar(ctx.tenantId, await mercadoEmpresa(ctx.tenantId, input.site)) : null,
        ),
      atualizar: procedimentoComPermissao("integracoes.verificar")
        .input(entradaMercado.extend({ confirmado: z.literal(true) }))
        .mutation(async ({ ctx, input }) =>
          coletarConstrutoras(ctx.tenantId, await mercadoEmpresa(ctx.tenantId, input.site)),
        ),
    }),
    comparar: procedimentoComPermissao("integracoes.ler")
      .input(entradaComparar)
      .query(async ({ ctx, input }) => compararMercado(ctx.tenantId, input.site, input.alvo)),
  });
  function servicoAvisos() {
    if (!opcoes.avisos)
      throw new TRPCError({ code: "PRECONDITION_FAILED", message: "Configuração de avisos indisponível." });
    return opcoes.avisos;
  }
  /** Erro de validação ou de servidor externo (SMTP/WAHA) vira mensagem para a tela, sem detalhe sensível. */
  async function comErro<T>(f: () => Promise<T>) {
    try {
      return await f();
    } catch (e) {
      if (e instanceof TRPCError) throw e;
      throw new TRPCError({ code: "BAD_REQUEST", message: (e as Error).message.slice(0, 300) });
    }
  }
  const sinais = opcoes.construtoras ? new SinaisConstrutora(opcoes.construtoras.repositorio, undefined, agora) : null;
  const cadastroInicial = opcoes.construtoras ? new CadastroInicial(opcoes.construtoras.repositorio, agora) : null;
  const construtoras = opcoes.construtoras
    ? new ConstrutorasRegiao({ repositorio: opcoes.construtoras.repositorio, agora })
    : null;
  async function coletarConstrutoras(tenantId: string, empresa: string) {
    if (!construtoras || !opcoes.construtoras)
      throw new TRPCError({ code: "PRECONDITION_FAILED", message: "Coleta de construtoras não configurada." });
    return construtoras.gravar(tenantId, empresa, await opcoes.construtoras.coletar());
  }
  /** Serviço público agregado para o negócio da construtora. Nunca dispara coleta ao consultar. */
  const inteligenciaConstrutora = {
    async consultar(tenant: string, site: string) {
      const empresa = await mercadoEmpresa(tenant, site);
      const publicos = sinais ? await sinais.consultar(tenant, empresa) : null;
      return {
        sinais: publicos,
        regional: construtoras ? await construtoras.consultar(tenant, empresa) : null,
        custo: publicos?.fontes.sinapi.dados ?? sinapi?.valor ?? null,
      };
    },
  };
  const rotina = opcoes.rotinaMercado
    ? new RotinaMercado({
        repositorio: opcoes.rotinaMercado.repositorio,
        notificador: opcoes.rotinaMercado.notificador,
        agora,
      })
    : null;
  /** Rotina diária: fecha o dia do radar (índice e grafo) e roda sentinela, analista, tarefas e avisos. */
  /** `fontes`: as que deveriam ter rodado hoje (padrão: todas); a sentinela só cobra essas. */
  async function rotinaDiaria(tenantId: string, empresa: string, fontes?: string[], rotativas?: string[]) {
    if (!rotina || !opcoes.mercado)
      throw new TRPCError({ code: "PRECONDITION_FAILED", message: "Rotina do mercado não configurada." });
    await opcoes.mercado.fecharDia(tenantId, empresa);
    const [radar, frescos, execucoes, t, c] = await Promise.all([
      opcoes.mercado.ativos(tenantId, empresa),
      opcoes.anunciosProprios?.(tenantId, empresa).catch(() => null) ?? Promise.resolve(null),
      opcoes.mercado.execucoes(tenantId, empresa),
      taxasSemEsperar(),
      custoSemEsperar(),
    ]);
    const mercado = radar.anuncios as AnuncioComparavel[];
    return rotina.executar({
      tenant: tenantId,
      empresa,
      fontes: fontes ?? opcoes.mercado.fontesIds(),
      rotativas,
      execucoes,
      nossos: frescos ?? mercado.filter((a) => a.fonte === "acervo"),
      mercado,
      parametros: {
        agora: agora(),
        taxaAa: t?.mercadoAa ?? null,
        taxaReferencia: t?.referencia ?? null,
        custoM2: c?.valorM2 ?? null,
        custoM2Referencia: c?.referencia ?? null,
      },
      linkBase: opcoes.rotinaMercado!.linkBase,
    });
  }
  async function compararMercado(
    tenantId: string,
    site: string,
    alvo: { tipo: "imovel"; id: string } | { tipo: "bairro"; bairro: string; cidade?: string } | { tipo: "regiao" },
  ) {
    const empresa = await mercadoEmpresa(tenantId, site);
    const [radar, frescos, indices, t, c] = await Promise.all([
      opcoes.mercado!.ativos(tenantId, empresa),
      opcoes.anunciosProprios?.(tenantId, empresa).catch(() => null) ?? Promise.resolve(null),
      opcoes.mercado!.indices(tenantId, empresa, 120),
      taxasSemEsperar(),
      custoSemEsperar(),
    ]);
    const mercado = radar.anuncios as AnuncioComparavel[];
    const nossos: AnuncioComparavel[] = frescos ?? mercado.filter((a) => a.fonte === "acervo");
    const parametros: ParametrosComparativo = {
      agora: agora(),
      taxaAa: t?.mercadoAa ?? null,
      taxaReferencia: t?.referencia ?? null,
      custoM2: c?.valorM2 ?? null,
      custoM2Referencia: c?.referencia ?? null,
    };
    const base = {
      referencias: referenciasDoComparativo(parametros),
      atualizacao: radar.execucoes,
      fontes: radar.fontes,
      consultadoEm: agora().toISOString(),
      aviso:
        "Compara preços anunciados em fontes públicas, atualizadas uma vez por dia. Não comprova valor de venda, não é laudo de avaliação e custos são estimativas com a fonte citada.",
    };
    if (alvo.tipo === "imovel") {
      const unidades = nossos.filter((a) => a.id === alvo.id);
      return {
        ...base,
        tipo: "imovel" as const,
        encontrado: unidades.length > 0,
        operacoes: unidades.map((a) => compararImovel({ alvo: a, mercado, parametros })),
      };
    }
    if (alvo.tipo === "bairro") {
      const norm = (s: string) => normalizarNome(s);
      const cidade =
        alvo.cidade ??
        nossos.find((a) => norm(a.bairro) === norm(alvo.bairro))?.cidade ??
        mercado.find((a) => norm(a.bairro) === norm(alvo.bairro))?.cidade ??
        "Tangará da Serra";
      return {
        ...base,
        tipo: "bairro" as const,
        bairro: compararBairro({
          bairro: alvo.bairro,
          cidade,
          nossos,
          mercado,
          indices: indices.map((i) => ({ dia: i.dia, itens: i.itens })),
          parametros,
        }),
      };
    }
    const regiao = compararRegiao({ nossos, mercado, parametros });
    // Imóveis novos: financiamentos MCMV por cidade (dados abertos), quando a coleta das construtoras já rodou.
    const novos = construtoras ? await construtoras.consultar(tenantId, empresa).catch(() => null) : null;
    const reais = (v: number) => `R$ ${Math.round(v).toLocaleString("pt-BR")}`;
    for (const cidade of novos?.porCidade.filter((x) => x.unidades12m >= 5).slice(0, 3) ?? [])
      regiao.insights.push({
        tipo: "oferta",
        nivel: "info",
        texto: `Imóveis novos em ${cidade.cidade}: ${cidade.unidades12m} financiamentos MCMV com FGTS em 12 meses, média de ${reais(cidade.financiamentoMedio12m ?? 0)} financiados (Ministério das Cidades).`,
      });
    return {
      ...base,
      tipo: "regiao" as const,
      regiao,
      construtoras: novos
        ? { janela: novos.janela, porCidade: novos.porCidade, construtoras: novos.construtoras.slice(0, 8) }
        : null,
    };
  }
  const routerLeiloes = router({ admin, mercado });

  const modulo = definirModulo({
    nome: "leiloes",
    versao: "0.1.0",
    descricao:
      "Radar de leilões e vendas diretas: lista oficial da Caixa, planilhas de leiloeiros, custo total, risco e oportunidades por região.",
    dependeDe: [],
    permissoes: ["leiloes.ler", "leiloes.gravar"],
    eventosPublicados: Object.values(EVENTOS_LEILOES),
    router: routerLeiloes,
    ferramentas: [
      {
        nome: "mercado_comparar",
        descricao:
          "Compara um imóvel do acervo (id), um bairro ou a região com os anúncios públicos do radar no mesmo padrão: faixa do m², comparáveis, custos do comprador com fonte e insights. Só leitura; preços anunciados não comprovam venda.",
        entrada: entradaComparar,
        permissao: "integracoes.ler",
        efeitoColateral: false,
        async executar(ctx, e) {
          if (!ctx.permissoes.has("integracoes.ler") && !ctx.permissoes.has("*"))
            throw new TRPCError({ code: "FORBIDDEN" });
          const i = entradaComparar.parse(e);
          const r = await compararMercado(ctx.tenantId, i.site, i.alvo);
          // Para o agente, sem links nem listas longas: só números e textos.
          if (r.tipo === "imovel")
            return {
              encontrado: r.encontrado,
              operacoes: r.operacoes.map((o) => ({
                operacao: o.alvo.anuncio.operacao,
                preco: o.alvo.anuncio.preco,
                faixa: o.faixa,
                posicao: o.posicao,
                diferencaMedianaPct: o.diferencaMedianaPct,
                insights: o.insights.map((x) => x.texto),
              })),
              aviso: r.aviso,
            };
          if (r.tipo === "bairro") return { insights: r.bairro.insights.map((x) => x.texto), aviso: r.aviso };
          return { insights: r.regiao.insights.map((x) => x.texto), aviso: r.aviso };
        },
      },
      {
        nome: "mercado_construtoras",
        descricao:
          "Construtoras da região: financiamentos do Minha Casa Minha Vida por cidade (últimos 12 meses, valor médio financiado por faixa) e empreendimentos com construtora, unidades e valor contratado por unidade (dados abertos do Ministério das Cidades), mais o catálogo dos sites. Só leitura; valor financiado não é preço de tabela.",
        entrada: entradaMercado,
        permissao: "integracoes.ler",
        efeitoColateral: false,
        async executar(ctx, e) {
          if (!ctx.permissoes.has("integracoes.ler") && !ctx.permissoes.has("*"))
            throw new TRPCError({ code: "FORBIDDEN" });
          const i = entradaMercado.parse(e);
          const r = construtoras
            ? await construtoras.consultar(ctx.tenantId, await mercadoEmpresa(ctx.tenantId, i.site))
            : null;
          if (!r) return { disponivel: false };
          return {
            disponivel: true,
            referencias: r.referencias.map((x) => `${x.fonte}: ${x.referencia ?? "sem data"}`),
            ate: r.janela.ate,
            cidades: r.porCidade.map((x) => ({
              cidade: x.cidade,
              unidades12m: x.unidades12m,
              financiamentoMedio12m: x.financiamentoMedio12m,
            })),
            empreendimentosRecentes: r.empreendimentos.slice(0, 10).map((x) => ({
              construtora: x.construtora,
              nome: x.nome,
              cidade: x.cidade,
              situacao: x.situacao,
              unidades: x.unidades,
              valorPorUnidade: x.valorPorUnidade,
              assinadoEm: x.assinadoEm,
            })),
          };
        },
      },
      {
        nome: "leiloes_buscar_oportunidades",
        descricao:
          "Busca imóveis de leilão e venda direta de banco por cidade, UF, região, tipo, preço e desconto. Devolve nota, custo total estimado e link da fonte oficial.",
        entrada: filtrosOportunidade,
        permissao: "leiloes.ler",
        efeitoColateral: false,
        async executar(ctx, e) {
          const { analisadas } = await carregar(ctx.tenantId);
          const r = buscar(analisadas, { ...(e as FiltrosOportunidade), porPagina: 10 }, agora());
          return { total: r.total, itens: r.itens.map(resumo) };
        },
      },
      {
        nome: "oportunidades_listar_novas",
        descricao:
          "Lista oportunidades do radar (Caixa, União, leiloeiros e bancos parceiros) que entraram nos últimos dias e ainda não estão na fila de análise, por uma busca salva ou pelos filtros. Devolve só dados da fonte e cálculos; desconto não é promessa de retorno.",
        entrada: entradaNovasAgente,
        permissao: "leiloes.ler",
        efeitoColateral: false,
        async executar(ctx, bruto) {
          const e = entradaNovasAgente.parse(bruto);
          let filtros: FiltrosOportunidade = {
            ufs: e.ufs,
            cidades: e.cidades,
            tipos: e.tipos,
            modalidades: e.modalidades,
            precoMin: e.precoMin,
            precoMax: e.precoMax,
            descontoMin: e.descontoMin,
          };
          if (e.buscaId) {
            const b = (await repo.listarBuscas(ctx.tenantId)).find(
              (x) => x.id === e.buscaId && visivel(x, ctx.usuarioId),
            );
            if (!b)
              throw new TRPCError({ code: "NOT_FOUND", message: "Busca salva não encontrada para este usuário." });
            filtros = b.filtros;
          }
          const [{ analisadas }, acomp] = await Promise.all([
            carregar(ctx.tenantId),
            repo.listarAcompanhamentos(ctx.tenantId),
          ]);
          const naFila = new Set(acomp.map((a) => a.oportunidadeId));
          const r = buscar(
            analisadas.filter((o) => !naFila.has(o.id)),
            { ...filtros, novosDias: e.dias, ordem: "pontuacao", pagina: 1, porPagina: e.limite },
            agora(),
          );
          return { total: r.total, itens: r.itens.map(resumoAgente) };
        },
      },
      {
        nome: "oportunidades_resumir",
        descricao:
          "Resume uma oportunidade do radar com os dados da fonte, o custo total estimado, os riscos e a situação da análise. Campos ausentes aparecem como 'não informado pela fonte'; não invente nem estime.",
        entrada: z.object({ id: z.string().uuid() }),
        permissao: "leiloes.ler",
        efeitoColateral: false,
        async executar(ctx, bruto) {
          const { id } = z.object({ id: z.string().uuid() }).parse(bruto);
          const { porId } = await carregar(ctx.tenantId);
          const o = porId.get(id);
          if (!o) throw new TRPCError({ code: "NOT_FOUND", message: "Oportunidade não encontrada." });
          const a = (await repo.listarAcompanhamentos(ctx.tenantId)).find((x) => x.oportunidadeId === id) ?? null;
          return { ...resumoAgente(o), analise: a ? NOME_SITUACAO[a.situacao] : "fora da fila de análise" };
        },
      },
    ],
    iniciar(deps) {
      deps.servicos.registrar("leiloes.inteligenciaConstrutora", inteligenciaConstrutora);
      if (opcoes.mercado)
        deps.servicos.registrar("leiloes.comercial", {
          diagnosticoRegional,
          async ofertas(tenant: string, empresa: string) {
            const resultado = await opcoes.mercado!.consultar(tenant, empresa);
            return resultado.analises
              .filter((a) => a.anuncio.fonte !== "acervo")
              .map(({ anuncio: a }) => ({
                id: a.id,
                origem: "leiloes" as const,
                versao: `${a.id}:${a.preco}`,
                cidade: a.cidade,
                bairro: a.bairro,
                tipo:
                  a.tipo === "casa" || a.tipo === "apartamento" || a.tipo === "terreno"
                    ? a.tipo
                    : a.tipo === "galpao"
                      ? ("barracao" as const)
                      : null,
                operacao: a.operacao,
                preco: a.preco,
                ...(a.area && a.baseArea !== "terreno" ? { area: a.area } : {}),
                observadoEm: a.observadoEm,
                disponivel: true,
                link: a.url,
                naturezaPreco: "anunciado" as const,
              }));
          },
        });
      publicarEvento = async (tipo, tenantId, dados) => {
        await deps.eventos.publicar(tipo, tenantId, dados);
      };
    },
  });

  /** Rotas fora do tRPC, chamadas pelo agendador com token (ver apps/api). */
  const http = {
    async radarComplementar(tenantId: string, parte: "parceiros" | "bcb" | "detalhes" | "sinapi") {
      const r = await radarCompleto(tenantId, new Set([parte]));
      if (r.resultados.some((f) => !f.ok)) throw Error("Uma ou mais fontes do grupo não foram validadas.");
      return r.recebidos;
    },
    radarCaixa: (tenantId: string) => importarCaixa(tenantId),
    coletarSinalConstrutora: async (
      tenantId: string,
      empresaId: string,
      fonte: "pncp" | "obrasgov" | "contratos" | "pca" | "transferegov",
    ) => {
      if (!sinais) throw Error("Fontes regionais não configuradas.");
      return sinais.atualizarAgendado(tenantId, empresaId, fonte);
    },
    /** Rotina diária do mercado (Workflows/Scheduler): depois que todas as fontes rodaram. */
    rotinaMercado: (tenantId: string, empresaId: string, fontes?: string[], rotativas?: string[]) =>
      rotinaDiaria(tenantId, empresaId, fontes, rotativas),
    radarUniao: (tenantId: string) => importarUniao(tenantId),
    /** Construtoras da região (MCMV + sites): semanal basta, a base do ministério é trimestral. */
    coletarConstrutoras: (tenantId: string, empresaId: string) => coletarConstrutoras(tenantId, empresaId),
    /** Radar diário: todas as fontes automáticas, juros do BCB, páginas dos acompanhados e alertas. */
    async radarDiario(tenantId: string) {
      return radarCompleto(tenantId);
    },
  };

  return { modulo, router: routerLeiloes, http, repositorio: repo, inteligenciaConstrutora };
}
