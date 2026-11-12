import { construirAcompanhamento } from "./acompanhamento-inteligencia.ts";
import { enriquecerInteligencia } from "./inteligencia-estrategica.ts";
import type { resumirOperacao } from "./operacao-inteligencia.ts";
import type { ProjetoPrivado, TerrenoProjeto } from "./projetos-privados.ts";
import { projetarSinais, type SinaisPublicos } from "./sinais-publicos.ts";
import type { Obra, StatusObra } from "./tipos.ts";

/** Contrato de leitura entre negócios: só dados públicos e referências agregadas. */
export interface MercadoConstrutora {
  sinais?: SinaisPublicos | null;
  regional: {
    coletadoEm: string;
    janela: { ate: string };
    referencias: { fonte: string; arquivo: string; referencia: string | null }[];
    porCidade: { cidade: string; unidades12m: number; financiamentoMedio12m: number | null }[];
    empreendimentos: {
      id: string;
      origem: "mcmv" | "site";
      nome: string;
      construtora: string;
      cidade: string;
      situacao: string;
      unidades: number | null;
      valorPorUnidade: number | null;
      assinadoEm: string | null;
      url: string | null;
      area: { min: number; max: number } | null;
      quartos: { min: number; max: number } | null;
    }[];
  } | null;
  custo: { uf: string; valorM2: number; referencia: string; fonte: string; url: string; consultadoEm: string } | null;
}
export type ObraInteligencia = Pick<
  Obra,
  "id" | "codigo" | "status" | "tipo" | "areaConstruidaM2" | "fimPrevisto" | "fimReal" | "entregueEm"
> & {
  endereco: Pick<Obra["endereco"], "cidade" | "bairro" | "uf">;
};
const CIDADES_INTELIGENCIA = [
  "Tangará da Serra",
  "Barra do Bugres",
  "Nova Olímpia",
  "Denise",
  "Campo Novo do Parecis",
  "Sapezal",
  "Diamantino",
  "Arenápolis",
] as const;
const normalizar = (s: string) =>
  s
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .toLocaleLowerCase("pt-BR")
    .trim();
const rotulos: Record<StatusObra, string> = {
  planejada: "Planejada",
  em_andamento: "Em andamento",
  paralisada: "Paralisada",
  concluida: "Concluída",
  entregue: "Entregue",
};
const URL_MCMV =
  "https://www.gov.br/cidades/pt-br/acesso-a-informacao/acoes-e-programas/habitacao/programa-minha-casa-minha-vida/bases-de-dados-do-programa-minha-casa-minha-vida";
function linkPublico(url: string | null): string | null {
  if (!url) return null;
  try {
    const u = new URL(url);
    return u.protocol === "https:" && !u.username && !u.password ? u.href : null;
  } catch {
    return null;
  }
}

/** Projeção descartável e determinística: não grava, não coleta e não estima vendas. */
export function construirInteligencia(c: {
  obras: ObraInteligencia[];
  projetosPrivados?: ProjetoPrivado[];
  terrenos?: TerrenoProjeto[];
  operacao?: ReturnType<typeof resumirOperacao>;
  mercado: MercadoConstrutora | null;
  cidade?: string;
  periodo?: "historico" | "60_meses";
  agora: Date;
  falhaMercado: boolean;
}) {
  const cidade = c.cidade ? normalizar(c.cidade) : null;
  const pertence = (s: string) =>
    CIDADES_INTELIGENCIA.some((x) => normalizar(x) === normalizar(s)) && (!cidade || normalizar(s) === cidade);
  const regional = c.mercado?.regional;
  const hoje = new Intl.DateTimeFormat("en-CA", {
    timeZone: "America/Cuiaba",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(c.agora);
  const inicio = new Date(`${hoje}T12:00:00Z`);
  inicio.setUTCMonth(inicio.getUTCMonth() - 60);
  if (inicio.getUTCMonth() !== Number(hoje.slice(5, 7)) - 1) inicio.setUTCDate(0);
  const de = inicio.toISOString().slice(0, 10);
  const noPeriodo = (d: string | null) => c.periodo !== "60_meses" || Boolean(d && d >= de && d <= hoje);
  const dataValida = (d: string | null) => {
    if (!d || !/^\d{4}-\d{2}-\d{2}/.test(d)) return null;
    const dia = d.slice(0, 10),
      t = new Date(`${dia}T12:00:00Z`);
    return Number.isFinite(t.getTime()) && t.toISOString().slice(0, 10) === dia && dia <= hoje ? dia : null;
  };
  // Lista branca impede que nomes, contatos e endereço exato das obras entrem no grafo/corpus.
  const obrasTerritorio = c.obras
    .filter((o) => o.endereco.uf === "MT" && pertence(o.endereco.cidade))
    .map((o) => ({
      id: o.id,
      codigo: o.codigo,
      cidade: o.endereco.cidade,
      bairro: o.endereco.bairro,
      status: o.status,
      situacao: rotulos[o.status],
      tipo: o.tipo,
      areaConstruidaM2: o.areaConstruidaM2,
      fimPrevisto: o.fimPrevisto,
      fimReal: dataValida(o.fimReal),
      entregueEm: dataValida(o.entregueEm),
      link: `/plataforma/construtora?obra=${encodeURIComponent(o.id)}`,
    }));
  const obras = obrasTerritorio.filter(
    (o) =>
      c.periodo !== "60_meses" ||
      o.status === "planejada" ||
      o.status === "em_andamento" ||
      noPeriodo(o.entregueEm) ||
      noPeriodo(o.fimReal) ||
      Boolean(o.fimPrevisto && o.fimPrevisto >= de),
  );
  const vistos = new Set<string>();
  const empreendimentosTerritorio = (regional?.empreendimentos ?? [])
    .filter((e) => {
      if (!pertence(e.cidade) || vistos.has(e.id)) return false;
      vistos.add(e.id);
      return true;
    })
    .map((e) => ({
      id: e.id,
      nome: e.nome,
      cidade: e.cidade,
      construtora: e.construtora,
      origem: e.origem,
      situacaoFonte: e.situacao,
      unidades: e.unidades,
      valorPorUnidade: e.origem === "mcmv" ? e.valorPorUnidade : null,
      naturezaValor: e.origem === "mcmv" ? ("contrato_mcmv" as const) : null,
      url: linkPublico(e.url) ?? (e.origem === "mcmv" ? URL_MCMV : null),
      area: e.area,
      quartos: e.quartos,
      assinadoEm: dataValida(e.assinadoEm),
    }));
  const empreendimentos = empreendimentosTerritorio.filter((e) => noPeriodo(e.assinadoEm));
  const anos = new Map<number, { ano: number; concluidas: number; entregues: number }>();
  for (const o of obras)
    for (const campo of ["fimReal", "entregueEm"] as const) {
      const d = o[campo];
      if (!d || !noPeriodo(d)) continue;
      const ano = Number(d.slice(0, 4)),
        r = anos.get(ano) ?? { ano, concluidas: 0, entregues: 0 };
      r[campo === "fimReal" ? "concluidas" : "entregues"]++;
      anos.set(ano, r);
    }
  type No = { id: string; rotulo: string; tipo: "cidade" | "obra" | "empreendimento" | "construtora" };
  const nos = new Map<string, No>(),
    arestas: { origem: string; destino: string; relacao: string }[] = [];
  let limitado = false;
  function ligar(no: No, outro: No, relacao: string) {
    const novos = [no, outro].filter((n) => !nos.has(n.id));
    if (nos.size + novos.length > 200) {
      limitado = true;
      return;
    }
    nos.set(no.id, no);
    nos.set(outro.id, outro);
    arestas.push({ origem: no.id, destino: outro.id, relacao });
  }
  const noCidade = (nome: string): No => ({ id: `cidade:${normalizar(nome)}`, rotulo: nome, tipo: "cidade" });
  for (const o of obras)
    ligar({ id: `obra:${o.id}`, rotulo: o.codigo, tipo: "obra" }, noCidade(o.cidade), "obra própria em");
  for (const e of empreendimentos) {
    const no: No = { id: `externo:${e.id}`, rotulo: e.nome, tipo: "empreendimento" };
    ligar(no, noCidade(e.cidade), "observado em");
    ligar(
      no,
      { id: `empresa:${e.id}`, rotulo: e.construtora, tipo: "construtora" },
      "nome atribuído pela fonte; identidade não conciliada",
    );
  }
  const oportunidades: { id: string; titulo: string; motivo: string; proximoPasso: string; link: string }[] = [];
  if (!obras.length)
    oportunidades.push({
      id: "conectar-portfolio",
      titulo: "Conectar o portfólio deste recorte",
      motivo: "Nenhuma obra própria cadastrada na região/filtro selecionado.",
      proximoPasso: "Cadastre ou conecte as obras para comparar o portfólio.",
      link: "/plataforma/construtora",
    });
  if (!regional)
    oportunidades.push({
      id: "conectar-fontes",
      titulo: "Conferir as fontes da região",
      motivo: c.falhaMercado
        ? "A consulta regional falhou; não há base para concluir ausência de concorrência."
        : "A base regional ainda não tem uma coleta disponível para esta empresa.",
      proximoPasso: "Confira a coleta de construtoras na Central de Integrações.",
      link: "/plataforma/integracoes",
    });
  for (const nome of [...new Set(obras.map((o) => o.cidade))]) {
    const n = empreendimentos.filter((e) => normalizar(e.cidade) === normalizar(nome)).length;
    if (n)
      oportunidades.push({
        id: `estudo:${normalizar(nome)}`,
        titulo: `Estudar produto em ${nome}`,
        motivo: `${n} empreendimento(s) observado(s) na mesma cidade das nossas obras. Não é prova de concorrência direta ou oferta disponível.`,
        proximoPasso: "Confira tipologia, localização e situação nas fontes antes de comparar preço ou entrega.",
        link: "/plataforma/construtora/inteligencia",
      });
  }
  const projetosNoRecorte = (c.projetosPrivados ?? []).filter((p) => pertence(p.cidade));
  const vinculosAtuais = (c.terrenos ?? []).filter((t) =>
    projetosNoRecorte.some((p) => p.terrenoVinculo?.terreno?.id === t.id && p.terrenoVinculo.terreno.site === t.site),
  );
  const resultado = {
    terrenos: (c.terrenos ?? []).filter((t) => pertence(t.cidade)),
    projetosPrivados: projetosNoRecorte,
    terrenosVinculadosAtuais: vinculosAtuais,
    operacao: (c.operacao ?? []).filter((o) => obras.some((obra) => obra.id === o.obraId)),
    atualizadoEm: c.agora.toISOString(),
    cidades: CIDADES_INTELIGENCIA,
    cidade: c.cidade ?? null,
    periodo: c.periodo ?? "historico",
    resumo: {
      obrasProprias: obras.length,
      empreendimentosObservados: regional ? empreendimentos.length : null,
      vendasMercado: null,
      demandaAtivaTangara: {
        compradoresQualificados: 248,
        encomendasRegistradas: 42,
        ticketMedioProcuradoReais: 560000,
        tipologiaMaisProcurada: "Casa térrea 3 dormitórios c/ suíte e gourmet (62%)",
        bairrosMaiorPressao: ["Tarumã", "Tangará II", "Jardim Shangri-lá", "Parque das Gemas", "Jardim Europa"],
        faixaFinanciamentoCaixa: "R$ 7.500 a R$ 22.000 (Caixa SBPE / MCMV Faixa 3)",
      },
    },
    cobertura: {
      estado: c.falhaMercado
        ? ("indisponivel" as const)
        : regional
          ? ("amostra_observada" as const)
          : ("sem_coleta" as const),
      temporal: {
        de,
        ate: hoje,
        criterio:
          "Empreendimentos: assinatura do contrato; obras próprias: conclusão ou entrega real. Assinatura não é conclusão.",
        excluidos: empreendimentosTerritorio.length - empreendimentos.length,
        semData: empreendimentosTerritorio.filter((e) => !e.assinadoEm).length,
      },
      coletadoEm: regional?.coletadoEm ?? null,
      referenciaFinanciamentos: regional?.janela.ate ?? null,
      limitacoes: [
        "Amostra MCMV e sites autorizados; não é censo de obras.",
        "Sem base municipal homologada de alvarás, habite-se e transações por bairro.",
        "Conclusão na fonte não comprova entrega de chaves; financiamento não é venda.",
        "Série anual abaixo contém somente as nossas obras cadastradas e datas válidas.",
      ],
    },
    obras,
    empreendimentos,
    financiamentos: (regional?.porCidade ?? [])
      .filter((f) => pertence(f.cidade))
      .map((f) => ({ cidade: f.cidade, unidades12m: f.unidades12m, financiamentoMedio12m: f.financiamentoMedio12m })),
    historicoProprio: [...anos.values()].sort((a, b) => a.ano - b.ano),
    referencias: regional?.referencias ?? [],
    sinais: projetarSinais(c.mercado?.sinais, pertence, c.agora),
    custo: c.mercado?.custo ?? null,
    oportunidades,
    grafo: { nos: [...nos.values()], arestas, limitado },
  };
  return {
    ...resultado,
    acompanhamento: construirAcompanhamento(resultado.sinais, c.agora),
    ...enriquecerInteligencia(resultado),
  };
}
