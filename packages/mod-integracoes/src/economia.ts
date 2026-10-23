import type { RepositorioRegistros } from "@plataforma/db";
import { z } from "zod";

const series = {
  selic: { serie: 432, nome: "Meta Selic", unidade: "percentual_ao_ano", mensal: false, maxDias: 15, janelaDias: 45 },
  ipca: { serie: 433, nome: "IPCA mensal", unidade: "percentual_ao_mes", mensal: true, maxDias: 100, janelaDias: 400 },
} as const;
type IdIndicador = keyof typeof series;
const pontos = z
  .array(z.object({ data: z.string().regex(/^\d{2}\/\d{2}\/\d{4}$/), valor: z.string().regex(/^-?\d+(?:\.\d+)?$/) }))
  .min(1)
  .max(500);
const dataCivil = (data: Date) =>
  new Intl.DateTimeFormat("en-CA", {
    timeZone: "America/Cuiaba",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(data);
function dataBrasileira(valor: string) {
  const [dia, mes, ano] = valor.split("/");
  const iso = `${ano}-${mes}-${dia}`;
  const numero = Date.parse(`${iso}T00:00:00Z`);
  if (!Number.isFinite(numero) || new Date(numero).toISOString().slice(0, 10) !== iso)
    throw Error("Data econômica inválida.");
  return { iso, numero, mes: Number(mes), ano: Number(ano), dia: Number(dia) };
}
export function interpretarSerieEconomica(id: IdIndicador, bruto: unknown, agora: Date) {
  const s = series[id];
  if (!s) throw Error("Indicador não disponível.");
  const hoje = Date.parse(`${dataCivil(agora)}T00:00:00Z`);
  const historico = pontos
    .parse(bruto)
    .map((p) => {
      const d = dataBrasileira(p.data),
        valor = Number(p.valor);
      if (
        d.numero > hoje ||
        !Number.isFinite(valor) ||
        valor > (s.mensal ? 20 : 100) ||
        valor < (s.mensal ? -20 : 0) ||
        (s.mensal && d.dia !== 1)
      )
        throw Error("Observação econômica incompatível.");
      return { data: d.iso, valor, competencia: d.ano * 12 + d.mes };
    })
    .sort((a, b) => a.data.localeCompare(b.data));
  if (new Set(historico.map((p) => p.data)).size !== historico.length) throw Error("Referência econômica duplicada.");
  const ultimo = historico.at(-1)!;
  const doze = historico.slice(-12);
  const acumulado12Meses =
    s.mensal && doze.length === 12 && doze.every((p, i) => !i || p.competencia === doze[i - 1]!.competencia + 1)
      ? (doze.reduce((v, p) => v * (1 + p.valor / 100), 1) - 1) * 100
      : null;
  return {
    id,
    serie: s.serie,
    nome: s.nome,
    unidade: s.unidade,
    valor: ultimo.valor,
    data: ultimo.data,
    acumulado12Meses,
    historico: historico.map(({ data, valor }) => ({ data, valor })),
    consultadaEm: agora.toISOString(),
    fonte: `https://api.bcb.gov.br/dados/serie/bcdata.sgs.${s.serie}/dados`,
    atribuicao:
      id === "ipca" ? "IBGE · IPCA, distribuído pelo Banco Central/SGS" : "Banco Central/SGS · conjunto432 (ODbL)",
    aviso:
      "Referência econômica observada. Não é taxa de empréstimo, CET, previsão ou autorização para reajustar contratos.",
  };
}
type Observacao = ReturnType<typeof interpretarSerieEconomica>;
type Tentativa = { em: string; estado: "sucesso" | "falha"; detalhe: string };
const diaBR = (data: Date) =>
  `${String(data.getUTCDate()).padStart(2, "0")}/${String(data.getUTCMonth() + 1).padStart(2, "0")}/${data.getUTCFullYear()}`;
export class IndicadoresEconomicos {
  private emCurso = new Map<string, Promise<Awaited<ReturnType<IndicadoresEconomicos["consultar"]>>>>();
  private repo: RepositorioRegistros;
  private requisitar: typeof fetch;
  private agora: () => Date;
  constructor(repo: RepositorioRegistros, requisitar: typeof fetch = fetch, agora: () => Date = () => new Date()) {
    this.repo = repo;
    this.requisitar = requisitar;
    this.agora = agora;
  }
  async consultar(tenant: string, empresa: string) {
    const agora = this.agora();
    return this.repo.transacao(tenant, async (tx) => ({
      consultadaEm: agora.toISOString(),
      indicadores: await Promise.all(
        (Object.keys(series) as IdIndicador[]).map(async (id) => {
          const observacao = await tx.obter<Observacao>("indicador_economico", `${empresa}:${id}`);
          const ultimaTentativa = await tx.obter<Tentativa>("tentativa_indicador", `${empresa}:${id}`);
          const dias = observacao
            ? Math.floor((Date.parse(dataCivil(agora)) - Date.parse(observacao.data)) / 86400000)
            : null;
          return {
            id,
            nome: series[id].nome,
            unidade: series[id].unidade,
            estado: !observacao
              ? "ausente"
              : dias !== null && dias >= 0 && dias <= series[id].maxDias
                ? "atual"
                : "defasado",
            observacao: observacao ?? null,
            ultimaTentativa: ultimaTentativa
              ? { em: ultimaTentativa.em, estado: ultimaTentativa.estado, detalhe: ultimaTentativa.detalhe }
              : null,
          };
        }),
      ),
    }));
  }
  async atualizar(tenant: string, empresa: string, ator: string) {
    const chave = JSON.stringify([tenant, empresa]);
    const atual = this.emCurso.get(chave);
    if (atual) return atual;
    const tarefa = this.coletar(tenant, empresa, ator);
    this.emCurso.set(chave, tarefa);
    try {
      return await tarefa;
    } finally {
      if (this.emCurso.get(chave) === tarefa) this.emCurso.delete(chave);
    }
  }
  private async coletar(tenant: string, empresa: string, ator: string) {
    await Promise.all(
      (Object.keys(series) as IdIndicador[]).map(async (id) => {
        const agora = this.agora(),
          s = series[id];
        let observacao: Observacao | undefined;
        let tentativa: Tentativa;
        try {
          const params = new URLSearchParams({
            formato: "json",
            dataInicial: diaBR(new Date(Date.parse(`${dataCivil(agora)}T12:00:00Z`) - s.janelaDias * 86400000)),
            dataFinal: diaBR(new Date(`${dataCivil(agora)}T12:00:00Z`)),
          });
          const r = await this.requisitar(`https://api.bcb.gov.br/dados/serie/bcdata.sgs.${s.serie}/dados?${params}`, {
            headers: { accept: "application/json" },
            redirect: "error",
            signal: AbortSignal.timeout(12000),
          });
          if (!r.ok) throw Error("Fonte indisponível.");
          const texto = await r.text();
          if (texto.length > 100_000) throw Error("Resposta fora do limite.");
          observacao = interpretarSerieEconomica(id, JSON.parse(texto), agora);
          tentativa = {
            em: agora.toISOString(),
            estado: "sucesso",
            detalhe: "Fonte oficial consultada e contrato validado.",
          };
        } catch {
          tentativa = {
            em: agora.toISOString(),
            estado: "falha",
            detalhe: "Fonte indisponível ou resposta incompatível. Último dado válido preservado, quando existente.",
          };
        }
        await this.repo.transacao(tenant, async (tx) => {
          if (observacao) await tx.salvar("indicador_economico", `${empresa}:${id}`, empresa, observacao);
          await tx.salvar("tentativa_indicador", `${empresa}:${id}`, empresa, { ...tentativa, ator });
        });
      }),
    );
    return this.consultar(tenant, empresa);
  }
}
