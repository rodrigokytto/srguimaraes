import type { RepositorioRegistros } from "@plataforma/db";
import { z } from "zod";
import { type CustoConstrucao, lerSinapiIbge, URL_SINAPI_IBGE } from "./fontes/sinapi-ibge.ts";
import {
  coletarProjetos,
  type FonteProjeto,
  type ProgressoProjetos,
  type ProjetoPublico,
} from "./projetos-publicos.ts";

/** Códigos conferidos no cadastro oficial de municípios do IBGE. */
export const MUNICIPIOS: Record<string, string> = {
  "5107958": "Tangará da Serra",
  "5101704": "Barra do Bugres",
  "5106232": "Nova Olímpia",
  "5103452": "Denise",
  "5102637": "Campo Novo do Parecis",
  "5107875": "Sapezal",
  "5103502": "Diamantino",
  "5101308": "Arenápolis",
};
export const URL_POPULACAO = `https://apisidra.ibge.gov.br/values/t/4714/n6/${Object.keys(MUNICIPIOS).join(",")}/v/93/p/2022`;
export type FonteSinal = "ibge" | "sinapi" | "pncp" | FonteProjeto;
export interface PopulacaoMunicipal {
  codigoIbge: string;
  cidade: string;
  habitantes: number;
  referencia: string;
  url: string;
}
export interface EditalRegional {
  id: string;
  cidade: string;
  codigoIbge: string;
  objeto: string;
  orgao: string;
  modalidade: string;
  valorEstimado: number | null;
  publicadoEm: string;
  encerraEm: string;
  url: string;
}
interface Fonte<T> {
  progresso?: ProgressoProjetos;
  dados: T | null;
  coletadoEm: string | null;
  tentativaEm: string;
  estado: "sucesso" | "falha";
  parcial: boolean;
  historico: { em: string; estado: "sucesso" | "falha"; quantidade: number; parcial: boolean }[];
}
export interface SinaisRegionais {
  fontes: {
    ibge: Fonte<PopulacaoMunicipal[]>;
    sinapi: Fonte<CustoConstrucao>;
    pncp: Fonte<EditalRegional[]>;
    obrasgov?: Fonte<ProjetoPublico[]>;
    contratos?: Fonte<ProjetoPublico[]>;
    pca?: Fonte<ProjetoPublico[]>;
    transferegov?: Fonte<ProjetoPublico[]>;
  };
}
const linhaPopulacao = z.object({
  D1C: z.string(),
  D2C: z.literal("93"),
  D3C: z.literal("2022"),
  V: z.string().regex(/^\d+$/),
});
export function lerPopulacao(bruto: unknown): PopulacaoMunicipal[] {
  if (!Array.isArray(bruto) || bruto.length !== 9) throw Error("Cobertura do Censo incompleta.");
  const vistos = new Set<string>();
  const dados = bruto.slice(1).map((x) => {
    const l = linhaPopulacao.parse(x),
      cidade = MUNICIPIOS[l.D1C];
    const habitantes = Number(l.V);
    if (!cidade || vistos.has(l.D1C) || !Number.isSafeInteger(habitantes) || habitantes <= 0)
      throw Error("Censo inválido.");
    vistos.add(l.D1C);
    return { codigoIbge: l.D1C, cidade, habitantes, referencia: "2022", url: "https://sidra.ibge.gov.br/tabela/4714" };
  });
  return dados;
}
const compra = z.object({
  numeroControlePNCP: z.string().regex(/^\d{14}-1-\d+\/\d{4}$/),
  objetoCompra: z.string().min(1).max(12000),
  unidadeOrgao: z.object({ codigoIbge: z.string(), ufSigla: z.literal("MT") }),
  orgaoEntidade: z.object({ razaoSocial: z.string().min(1).max(300) }),
  dataEncerramentoProposta: z.string(),
  dataPublicacaoPncp: z.string(),
  situacaoCompraId: z.number().int(),
  valorTotalEstimado: z.number().finite().nonnegative().nullable(),
  modalidadeNome: z.string().max(150),
});
// A API não informa fuso. Sua data/hora é mantida e interpretada no horário de Brasília (UTC-3),
// conservador para exibição de prazos; o edital original sempre prevalece.
function instantePncp(s: string): number | null {
  if (!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(\.\d+)?$/.test(s)) return null;
  const d = new Date(`${s.slice(0, 10)}T12:00:00Z`);
  if (!Number.isFinite(d.getTime()) || d.toISOString().slice(0, 10) !== s.slice(0, 10)) return null;
  const t = Date.parse(`${s}-03:00`);
  return Number.isFinite(t) ? t : null;
}
export function lerPaginaPncp(bruto: unknown, codigo: string, agora: Date) {
  if (bruto === null) return { itens: [] as EditalRegional[], paginas: 1, pagina: 1 };
  const p = z
    .object({
      data: z.array(z.unknown()).max(50),
      totalPaginas: z.number().int().nonnegative(),
      numeroPagina: z.number().int().positive(),
    })
    .parse(bruto);
  const itens: EditalRegional[] = [];
  for (const dado of p.data) {
    const parsed = compra.safeParse(dado);
    // Mudança de contrato não pode parecer uma consulta vazia bem-sucedida.
    if (!parsed.success) throw Error("Contrato de resposta PNCP alterado.");
    const c = parsed.data;
    if (c.unidadeOrgao.codigoIbge !== codigo || !MUNICIPIOS[codigo] || c.situacaoCompraId !== 1) continue;
    const texto = c.objetoCompra
      .normalize("NFD")
      .replace(/\p{Diacritic}/gu, "")
      .toLowerCase();
    if (
      !/\b(construcao|reforma|engenharia|pavimentacao|drenagem|edificacao|urbanizacao|saneamento|ampliacao)\b/.test(
        texto,
      )
    )
      continue;
    const fim = instantePncp(c.dataEncerramentoProposta),
      inicio = instantePncp(c.dataPublicacaoPncp);
    if (
      fim === null ||
      inicio === null ||
      fim <= agora.getTime() ||
      fim > agora.getTime() + 90 * 86400000 ||
      inicio > agora.getTime()
    )
      continue;
    const [cnpj, resto] = c.numeroControlePNCP.split("-1-");
    const [sequencia, ano] = resto!.split("/");
    itens.push({
      id: c.numeroControlePNCP,
      cidade: MUNICIPIOS[codigo]!,
      codigoIbge: codigo,
      objeto: c.objetoCompra.slice(0, 1800),
      orgao: c.orgaoEntidade.razaoSocial,
      modalidade: c.modalidadeNome,
      valorEstimado: c.valorTotalEstimado,
      publicadoEm: c.dataPublicacaoPncp,
      encerraEm: new Date(fim).toISOString(),
      url: `https://pncp.gov.br/app/editais/${cnpj}/${ano}/${Number(sequencia)}`,
    });
  }
  return { itens, paginas: p.totalPaginas, pagina: p.numeroPagina };
}
/** Rede limitada a endereços construídos pelo coletor, sem URL fornecida pelo usuário. */
export async function baixarSinal(url: string): Promise<unknown> {
  const r = await fetch(url, {
    signal: AbortSignal.timeout(url.startsWith("https://pncp.gov.br/api/consulta/v1/") ? 35_000 : 12_000),
    redirect: "error",
    headers: { accept: "application/json", "user-agent": "GuimaraesRadar/1.0 (+https://guimaraes.kytto.com.br)" },
  });
  if (!r.ok) throw Error("Fonte pública indisponível.");
  if (r.status === 204) return null;
  if (!r.body) throw Error("Fonte sem resposta.");
  const reader = r.body.getReader(),
    partes: Uint8Array[] = [];
  let tamanho = 0;
  try {
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      tamanho += value.byteLength;
      if (tamanho > 2_000_000) {
        await reader.cancel();
        throw Error("Resposta excede limite.");
      }
      partes.push(value);
    }
  } finally {
    reader.releaseLock();
  }
  const bytes = new Uint8Array(tamanho);
  let offset = 0;
  for (const parte of partes) {
    bytes.set(parte, offset);
    offset += parte.byteLength;
  }
  return JSON.parse(new TextDecoder().decode(bytes));
}
const vazia = <T>(): Fonte<T> => ({
  dados: null,
  coletadoEm: null,
  tentativaEm: "",
  estado: "falha",
  parcial: false,
  historico: [],
});
const inicial = (): SinaisRegionais => ({ fontes: { ibge: vazia(), sinapi: vazia(), pncp: vazia() } });
export class SinaisConstrutora {
  private repo: RepositorioRegistros;
  private baixar: (url: string) => Promise<unknown>;
  private agora: () => Date;
  constructor(
    repo: RepositorioRegistros,
    baixar: (url: string) => Promise<unknown> = baixarSinal,
    agora: () => Date = () => new Date(),
  ) {
    this.repo = repo;
    this.baixar = baixar;
    this.agora = agora;
  }
  async consultar(tenant: string, empresa: string) {
    return this.repo.transacao(tenant, (tx) => tx.obter<SinaisRegionais>("sinais_construtora", empresa, empresa));
  }
  private async pncp(agora: Date) {
    const fim = new Date(agora.getTime() + 90 * 86400000).toISOString().slice(0, 10).replaceAll("-", "");
    const codigos = Object.keys(MUNICIPIOS),
      encontrados = new Map<string, EditalRegional>();
    let parcial = false;
    // Quatro municípios por vez, até três páginas de cinquenta por município.
    for (let inicio = 0; inicio < codigos.length; inicio += 4) {
      await Promise.all(
        codigos.slice(inicio, inicio + 4).map(async (codigo) => {
          for (let pagina = 1; pagina <= 3; pagina++) {
            const url = `https://pncp.gov.br/api/consulta/v1/contratacoes/proposta?dataFinal=${fim}&uf=MT&codigoMunicipioIbge=${codigo}&pagina=${pagina}&tamanhoPagina=50`;
            const bruto = await this.baixar(url);
            if (bruto === null) break;
            const p = lerPaginaPncp(bruto, codigo, agora);
            if (p.pagina !== pagina) throw Error("Paginação PNCP inconsistente.");
            for (const item of p.itens) encontrados.set(item.id, item);
            if (p.paginas <= pagina) break;
            if (pagina === 3) parcial = true;
          }
        }),
      );
    }
    return { dados: [...encontrados.values()].sort((a, b) => a.encerraEm.localeCompare(b.encerraEm)), parcial };
  }
  async atualizarAgendado(tenant: string, empresa: string, fonte: FonteProjeto | "pncp") {
    const base = (await this.consultar(tenant, empresa))?.fontes[fonte];
    const continuar = fonte !== "pncp" && !!base?.parcial && !!base.progresso?.pendentes;
    const resultado = (await this.atualizar(tenant, empresa, fonte, continuar)).fontes[fonte];
    if (resultado?.estado !== "sucesso" || !Array.isArray(resultado.dados))
      throw Error("Fonte regional indisponível nesta tentativa.");
    return resultado.dados.length;
  }

  async atualizar(tenant: string, empresa: string, fonte: FonteSinal, continuar = false) {
    const em = this.agora();
    const base = continuar ? (await this.consultar(tenant, empresa))?.fontes[fonte] : undefined;
    if (
      continuar &&
      (!base ||
        !Array.isArray(base.dados) ||
        !base.parcial ||
        (fonte === "obrasgov"
          ? base.progresso?.pendentes === 0
          : !base.progresso?.paginas || !base.progresso.pendentes))
    ) {
      throw Error("Não há coleta parcial disponível para continuar nesta empresa.");
    }
    const versaoBase = JSON.stringify(base);
    const continuacao =
      continuar && base
        ? {
            dados: (base.dados as ProjetoPublico[]).map((p) => ({
              ...p,
              observadoEm: p.observadoEm ?? base.coletadoEm ?? undefined,
            })),
            progresso: base.progresso,
          }
        : undefined;
    let resultado: {
      progresso?: ProgressoProjetos;
      dados: PopulacaoMunicipal[] | CustoConstrucao | EditalRegional[] | ProjetoPublico[];
      parcial: boolean;
    } | null = null;
    try {
      resultado =
        fonte === "obrasgov" || fonte === "contratos" || fonte === "pca" || fonte === "transferegov"
          ? await coletarProjetos(fonte, this.baixar, em, continuacao)
          : fonte === "pncp"
            ? await this.pncp(em)
            : {
                dados:
                  fonte === "ibge"
                    ? lerPopulacao(await this.baixar(URL_POPULACAO))
                    : lerSinapiIbge(await this.baixar(URL_SINAPI_IBGE()), em),
                parcial: false,
              };
    } catch {
      /* Mensagens e corpos externos nunca entram no histórico. */
    }
    return this.repo.transacao(tenant, async (tx) => {
      const salvo = (await tx.obter<SinaisRegionais>("sinais_construtora", empresa, empresa)) ?? inicial();
      const anterior = salvo.fontes[fonte] ?? vazia<ProjetoPublico[]>();
      // Uma resposta lenta não substitui uma tentativa iniciada depois dela.
      if (anterior.tentativaEm > em.toISOString() || (continuar && JSON.stringify(anterior) !== versaoBase))
        return salvo;
      const estado = resultado ? "sucesso" : "falha";
      const dados = resultado?.dados ?? anterior.dados;
      const novo = {
        progresso: resultado ? resultado.progresso : anterior.progresso,
        dados,
        coletadoEm: resultado ? em.toISOString() : anterior.coletadoEm,
        tentativaEm: em.toISOString(),
        estado,
        parcial: resultado?.parcial ?? anterior.parcial,
        historico: [
          {
            em: em.toISOString(),
            estado,
            quantidade: resultado ? (Array.isArray(resultado.dados) ? resultado.dados.length : 1) : 0,
            parcial: resultado?.parcial ?? false,
          },
          ...anterior.historico,
        ].slice(0, 10),
      };
      // A fonte seleciona o parser; a associação de dados é preservada na gravação.
      Object.assign(salvo.fontes, { [fonte]: novo });
      await tx.salvar("sinais_construtora", empresa, empresa, salvo);
      return salvo;
    });
  }
}
