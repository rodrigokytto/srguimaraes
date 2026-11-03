import type { RepositorioRegistros } from "@plataforma/db";
import { z } from "zod";
import { FONTE_SINAPI_MT, interpretarSinapiMt } from "./sinapi-mt.ts";
export const FONTES_TERRITORIO = {
  sinapi_mt: FONTE_SINAPI_MT,
  municipio: "https://servicodados.ibge.gov.br/api/v1/localidades/municipios/5107958",
  distritos: "https://servicodados.ibge.gov.br/api/v1/localidades/municipios/5107958/distritos",
  populacao:
    "https://servicodados.ibge.gov.br/api/v3/agregados/6579/periodos/-1/variaveis/9324?localidades=N6[5107958]",
  censo:
    "https://servicodados.ibge.gov.br/api/v3/agregados/4714/periodos/-1/variaveis/93%7C6318%7C614?localidades=N6[5107958]",
  malha:
    "https://servicodados.ibge.gov.br/api/v3/malhas/municipios/5107958?formato=application/vnd.geo%2Bjson&qualidade=minima",
} as const;
type Camada = keyof typeof FONTES_TERRITORIO;
export interface DadosTerritorio {
  custosConstrucao?: ReturnType<typeof interpretarSinapiMt>;
  municipio?: { id: number; nome: string };
  distritos?: { id: number; nome: string }[];
  indicadores?: { id: string; nome: string; unidade: string; valor: number; periodo: string }[];
  poligonos?: number[][][][];
}
const ponto = z.tuple([z.number().min(-180).max(180), z.number().min(-90).max(90)]);
const anel = z.array(ponto).min(4).max(10000);
const poligono = z.array(anel).min(1).max(100);
export function interpretarTerritorio(id: Camada, bruto: unknown, agora: Date): DadosTerritorio {
  if (id === "sinapi_mt") return { custosConstrucao: interpretarSinapiMt(bruto, agora) };
  if (id === "municipio")
    return { municipio: z.object({ id: z.literal(5107958), nome: z.string().min(2).max(120) }).parse(bruto) };
  if (id === "distritos") {
    const d = z
      .array(
        z.object({
          id: z.number().int().positive(),
          nome: z.string().min(2).max(120),
          municipio: z.object({ id: z.literal(5107958) }),
        }),
      )
      .min(1)
      .max(100)
      .parse(bruto);
    if (new Set(d.map((i) => i.id)).size !== d.length) throw Error("Distrito repetido.");
    return { distritos: d.map(({ id, nome }) => ({ id, nome })) };
  }
  if (id === "malha") {
    const d = z
      .object({
        type: z.literal("FeatureCollection"),
        features: z
          .array(
            z.object({
              properties: z.object({ codarea: z.literal("5107958") }),
              geometry: z.discriminatedUnion("type", [
                z.object({ type: z.literal("Polygon"), coordinates: poligono }),
                z.object({ type: z.literal("MultiPolygon"), coordinates: z.array(poligono).min(1).max(100) }),
              ]),
            }),
          )
          .length(1),
      })
      .parse(bruto);
    const g = d.features[0]!.geometry;
    const poligonos = g.type === "Polygon" ? [g.coordinates] : g.coordinates;
    if (
      poligonos.flat(2).length > 10000 ||
      poligonos.some((p) => p.some((a) => a[0]![0] !== a.at(-1)![0] || a[0]![1] !== a.at(-1)![1]))
    )
      throw Error("Malha incompatível.");
    return { poligonos };
  }
  const esperado = id === "populacao" ? ["9324"] : ["93", "6318", "614"];
  const d = z
    .array(
      z.object({
        id: z.string(),
        variavel: z.string().min(1).max(200),
        unidade: z.string().max(100),
        resultados: z
          .array(
            z.object({
              series: z
                .array(
                  z.object({
                    localidade: z.object({ id: z.literal("5107958") }),
                    serie: z.record(z.string().regex(/^\d{4}$/), z.string()),
                  }),
                )
                .length(1),
            }),
          )
          .length(1),
      }),
    )
    .length(esperado.length)
    .parse(bruto);
  if (new Set(d.map((v) => v.id)).size !== esperado.length || d.some((v) => !esperado.includes(v.id)))
    throw Error("Indicador incompatível.");
  const anoAtual = Number(new Intl.DateTimeFormat("en", { year: "numeric", timeZone: "America/Cuiaba" }).format(agora));
  const indicadores = d.map((v) => {
    const valores = Object.entries(v.resultados[0]!.series[0]!.serie).sort(([a], [b]) => b.localeCompare(a));
    if (valores.length !== 1) throw Error("Período incompatível.");
    const [periodo, texto] = valores[0]!;
    if (Number(periodo) < 1900 || Number(periodo) > anoAtual || !/^\d+(?:\.\d+)?$/.test(texto))
      throw Error("Referência agregada inválida.");
    const valor = Number(texto);
    if (!Number.isFinite(valor) || valor < 0 || valor > 100000000) throw Error("Valor agregado inválido.");
    return { id: v.id, nome: v.variavel, unidade: v.unidade, valor, periodo };
  });
  if (id === "censo" && new Set(indicadores.map((i) => i.periodo)).size !== 1)
    throw Error("Períodos censitários incompatíveis.");
  return { indicadores };
}
async function lerLimitado(r: Response) {
  if (!r.ok || !r.body || Number(r.headers.get("content-length") ?? 0) > 600000)
    throw Error("Fonte territorial indisponível.");
  const leitor = r.body.getReader();
  const partes: Uint8Array[] = [];
  let tamanho = 0;
  try {
    while (true) {
      const p = await leitor.read();
      if (p.done) break;
      tamanho += p.value.length;
      if (tamanho > 600000) {
        await leitor.cancel();
        throw Error("Resposta territorial acima do limite.");
      }
      partes.push(p.value);
    }
  } finally {
    leitor.releaseLock();
  }
  const bytes = new Uint8Array(tamanho);
  let posicao = 0;
  for (const p of partes) {
    bytes.set(p, posicao);
    posicao += p.length;
  }
  return JSON.parse(new TextDecoder().decode(bytes));
}
type Registro = { fonte: string; coletadoEm: string; dados: DadosTerritorio };
type Tentativa = { em: string; estado: "sucesso" | "falha" };
export class TerritorioTga {
  private repo: RepositorioRegistros;
  private requisitar: typeof fetch;
  private agora: () => Date;
  constructor(repo: RepositorioRegistros, requisitar: typeof fetch = fetch, agora = () => new Date()) {
    this.repo = repo;
    this.requisitar = requisitar;
    this.agora = agora;
  }
  async consultar(tenant: string, empresa: string) {
    const agora = this.agora();
    return this.repo.transacao(tenant, async (tx) => ({
      municipio: { id: 5107958, nome: "Tangará da Serra", uf: "MT" },
      consultadoEm: agora.toISOString(),
      camadas: await Promise.all(
        (Object.keys(FONTES_TERRITORIO) as Camada[]).map(async (id) => {
          const registro = await tx.obter<Registro>("territorio_tga_camada", `${empresa}:${id}`, empresa);
          const tentativa = await tx.obter<Tentativa>("territorio_tga_tentativa", `${empresa}:${id}`, empresa);
          const idade = registro ? +agora - Date.parse(registro.coletadoEm) : NaN;
          return {
            id,
            fonte: FONTES_TERRITORIO[id],
            dados: registro?.dados ?? null,
            coletadoEm: registro?.coletadoEm ?? null,
            ultimaTentativa: tentativa,
            estado:
              tentativa?.estado === "falha"
                ? "falha"
                : !registro
                  ? "sem_coleta"
                  : idade < 0 || idade > 30 * 86400000
                    ? "reconferir"
                    : "atualizada",
          };
        }),
      ),
      documentos: [
        {
          nome: "Plano Diretor e mapas municipais",
          url: "https://tangaradaserra.mt.gov.br/plano-diretor/mapas/",
          estado: "referencia_publica",
        },
      ],
      aviso:
        "Estatísticas agregadas e malha municipal simplificada. Não identificam moradores nem substituem cadastro territorial ou levantamento do imóvel. O período de cada indicador é diferente da data de coleta.",
    }));
  }
  async atualizar(tenant: string, empresa: string) {
    const momento = this.agora();
    const estados = await Promise.all(
      (Object.keys(FONTES_TERRITORIO) as Camada[]).map(async (id) => {
        let dados: DadosTerritorio | null = null;
        try {
          const r = await this.requisitar(FONTES_TERRITORIO[id], {
            headers: { accept: "application/json" },
            redirect: "error",
            signal: AbortSignal.timeout(20000),
          });
          dados = interpretarTerritorio(id, await lerLimitado(r), momento);
        } catch {
          /* Falha normalizada; a última leitura válida é preservada. */
        }
        await this.repo.transacao(tenant, async (tx) => {
          const chave = `${empresa}:${id}`;
          const ultima = await tx.obter<Tentativa>("territorio_tga_tentativa", chave, empresa);
          if (ultima && Date.parse(ultima.em) > +momento) return;
          await tx.salvar("territorio_tga_tentativa", chave, empresa, {
            em: momento.toISOString(),
            estado: dados ? "sucesso" : "falha",
          });
          if (dados)
            await tx.salvar("territorio_tga_camada", chave, empresa, {
              fonte: FONTES_TERRITORIO[id],
              coletadoEm: momento.toISOString(),
              dados,
            });
        });
        return dados !== null;
      }),
    );
    if (estados.some((ok) => !ok))
      throw Error("Algumas camadas territoriais não puderam ser atualizadas. Leituras válidas foram preservadas.");
    return estados.length;
  }
}
