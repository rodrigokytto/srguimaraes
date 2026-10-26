import { contextoVerificado, fontesEstrategicas } from "./fontes-estrategicas.ts";

type No = {
  id: string;
  rotulo: string;
  tipo: string;
  detalhe?: string;
  link?: string | null;
  campos?: { nome: string; valor: string }[];
};
type Entrada = {
  cidades: readonly string[];
  cidade: string | null;
  obras: {
    id: string;
    codigo: string;
    cidade: string;
    bairro: string;
    situacao: string;
    areaConstruidaM2: number | null;
    fimPrevisto: string | null;
    fimReal: string | null;
    entregueEm: string | null;
    link: string;
  }[];
  empreendimentos: {
    id: string;
    nome: string;
    cidade: string;
    construtora: string;
    origem: string;
    situacaoFonte: string;
    unidades: number | null;
    valorPorUnidade: number | null;
    assinadoEm: string | null;
    url: string | null;
    area: { min: number; max: number } | null;
    quartos: { min: number; max: number } | null;
  }[];
  financiamentos: { cidade: string; unidades12m: number; financiamentoMedio12m: number | null }[];
  cobertura: { estado: string; coletadoEm: string | null; referenciaFinanciamentos: string | null };
  grafo: { nos: No[]; arestas: { origem: string; destino: string; relacao: string }[]; limitado: boolean };
};
const normalizar = (s: string) =>
  s
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .toLocaleLowerCase("pt-BR")
    .trim();
const numero = (n: number | null) => (n === null ? "Não informado" : n.toLocaleString("pt-BR"));
const dinheiro = (n: number | null) =>
  n === null ? "Não informado" : n.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
const faixa = (v: { min: number; max: number } | null, unidade: string) =>
  v ? `${numero(v.min)}–${numero(v.max)} ${unidade}` : "Não informada";

/** Enriquece apenas a projeção autorizada. Fontes sugeridas nunca viram relações observadas. */
export function enriquecerInteligencia(d: Entrada) {
  const cidades = d.cidades.filter((c) => !d.cidade || normalizar(c) === normalizar(d.cidade));
  const diagnosticos = cidades.map((cidade) => {
    const externos = d.empreendimentos.filter((e) => normalizar(e.cidade) === normalizar(cidade));
    const obras = d.obras.filter((o) => normalizar(o.cidade) === normalizar(cidade));
    const f = d.financiamentos.find((f) => normalizar(f.cidade) === normalizar(cidade));
    const comUnidades = externos.filter((e) => e.unidades !== null && Number.isFinite(e.unidades) && e.unidades >= 0);
    return {
      cidade,
      obrasProprias: obras.length,
      empreendimentos: externos.length,
      unidadesInformadas: comUnidades.length ? comUnidades.reduce((s, e) => s + e.unidades!, 0) : null,
      comUnidades: comUnidades.length,
      semData: externos.filter((e) => !e.assinadoEm).length,
      comFonte: externos.filter((e) => e.url).length,
      financiamentos12m: f?.unidades12m ?? null,
      financiamentoMedio12m: f?.financiamentoMedio12m ?? null,
      leitura: !externos.length
        ? "Cobertura insuficiente para avaliar a oferta local."
        : comUnidades.length < externos.length
          ? "Unidades parcialmente informadas; comparar somente registros equivalentes."
          : "Unidades informadas na amostra; verificar situação e tipologia antes de comparar.",
    };
  });
  const empreendimentos = new Map(d.empreendimentos.map((e) => [e.id, e]));
  const obras = new Map(d.obras.map((o) => [o.id, o]));
  const nos = new Map<string, No>(
    d.grafo.nos.map((n) => {
      const e = empreendimentos.get(n.id.replace(/^(externo|empresa):/, ""));
      const o = obras.get(n.id.replace(/^obra:/, ""));
      const campos = e
        ? [
            { nome: "Município", valor: e.cidade },
            { nome: "Situação na fonte", valor: e.situacaoFonte },
            { nome: "Unidades do empreendimento", valor: numero(e.unidades) },
            { nome: "Assinatura do contrato", valor: e.assinadoEm ?? "Não informada" },
            { nome: "Contrato MCMV por unidade", valor: dinheiro(e.valorPorUnidade) },
            { nome: "Área informada", valor: faixa(e.area, "m²") },
            { nome: "Quartos", valor: faixa(e.quartos, "quartos") },
            { nome: "Coleta regional", valor: d.cobertura.coletadoEm ?? "Não informada" },
          ]
        : o
          ? [
              { nome: "Município / bairro", valor: `${o.cidade} / ${o.bairro || "Não informado"}` },
              { nome: "Situação", valor: o.situacao },
              {
                nome: "Área construída",
                valor: `${numero(o.areaConstruidaM2)}${o.areaConstruidaM2 === null ? "" : " m²"}`,
              },
              { nome: "Conclusão prevista", valor: o.fimPrevisto ?? "Não informada" },
              { nome: "Conclusão real", valor: o.fimReal ?? "Não informada" },
              { nome: "Entrega real", valor: o.entregueEm ?? "Não informada" },
            ]
          : [];
      return [
        n.id,
        {
          ...n,
          campos,
          link: e?.url ?? o?.link ?? null,
          detalhe: e
            ? "Registro atribuído pela fonte; identidade empresarial não conciliada. Contrato não comprova venda ou entrega."
            : o
              ? "Obra do portfólio autorizado da empresa."
              : "Relação territorial observada.",
        },
      ];
    }),
  );
  const arestas = [...d.grafo.arestas];
  let limitado = d.grafo.limitado;
  const ligar = (origem: string, n: No, relacao: string) => {
    if (!nos.has(origem)) return;
    if (!nos.has(n.id) && nos.size >= 200) {
      limitado = true;
      return;
    }
    if (!nos.has(n.id)) nos.set(n.id, n);
    if (!arestas.some((a) => a.origem === origem && a.destino === n.id && a.relacao === relacao))
      arestas.push({ origem, destino: n.id, relacao });
  };
  for (const e of d.empreendimentos) {
    ligar(
      `externo:${e.id}`,
      {
        id: `situacao:externa:${normalizar(e.situacaoFonte)}`,
        rotulo: e.situacaoFonte,
        tipo: "situacao",
        detalhe: "Situação literal declarada na fonte externa, sem validação de entrega.",
      },
      "situação declarada",
    );
    if (e.url)
      ligar(
        `externo:${e.id}`,
        {
          id: e.origem === "mcmv" ? "fonte:mcmv" : `fonte:${new URL(e.url).hostname}`,
          rotulo: e.origem === "mcmv" ? "Ministério das Cidades · MCMV" : new URL(e.url).hostname,
          tipo: "fonte",
          link: e.origem === "mcmv" ? fontesEstrategicas.find((f) => f.id === "mcmv")!.url : new URL(e.url).origin,
          detalhe: `Origem dos registros. Coleta: ${d.cobertura.coletadoEm ?? "não informada"}. Abra o empreendimento para sua evidência específica.`,
        },
        "publicado na fonte",
      );
  }
  for (const o of d.obras) {
    ligar(
      `obra:${o.id}`,
      {
        id: `situacao:propria:${normalizar(o.situacao)}`,
        rotulo: `Obra própria · ${o.situacao}`,
        tipo: "situacao",
        detalhe: "Situação cadastrada no portfólio da empresa.",
      },
      "situação cadastrada",
    );
    if (o.bairro.trim())
      ligar(
        `obra:${o.id}`,
        {
          id: `bairro:${normalizar(o.cidade)}:${normalizar(o.bairro)}`,
          rotulo: o.bairro,
          tipo: "bairro",
          detalhe: `Bairro cadastrado em ${o.cidade}. Sem endereço exato ou identificação de cliente.`,
        },
        "localizada no bairro",
      );
  }
  for (const t of diagnosticos) {
    const id = `cidade:${normalizar(t.cidade)}`;
    if (!nos.has(id) && t.financiamentos12m !== null) {
      if (nos.size < 199)
        nos.set(id, {
          id,
          rotulo: t.cidade,
          tipo: "cidade",
          detalhe: "Município com contexto de financiamento observado.",
        });
      else limitado = true;
    }
    const no = nos.get(id);
    if (no)
      no.campos = [
        { nome: "Empreendimentos no recorte", valor: numero(t.empreendimentos) },
        {
          nome: "Unidades informadas",
          valor: `${numero(t.unidadesInformadas)} · cobertura ${t.comUnidades}/${t.empreendimentos}`,
        },
        { nome: "Obras próprias", valor: numero(t.obrasProprias) },
        { nome: "Financiamentos / 12 meses", valor: numero(t.financiamentos12m) },
      ];
    if (t.financiamentos12m !== null)
      ligar(
        id,
        {
          id: `indicador:${normalizar(t.cidade)}`,
          rotulo: `Financiamento · ${t.cidade}`,
          tipo: "indicador",
          link: fontesEstrategicas.find((f) => f.id === "mcmv")!.url,
          detalhe: `${numero(t.financiamentos12m)} unidades financiadas na janela de 12 meses até ${d.cobertura.referenciaFinanciamentos ?? "referência não informada"}. Média: ${dinheiro(t.financiamentoMedio12m)}. Contexto independente do filtro de 60 meses; financiamento não é venda.`,
        },
        "contexto de financiamento",
      );
  }
  const evidencias = contextoVerificado.filter((e) => cidades.some((c) => normalizar(c) === normalizar(e.cidade)));
  for (const e of evidencias) {
    const cidadeId = `cidade:${normalizar(e.cidade)}`;
    if (!nos.has(cidadeId)) {
      if (nos.size >= 199) {
        limitado = true;
        continue;
      }
      nos.set(cidadeId, {
        id: cidadeId,
        rotulo: e.cidade,
        tipo: "cidade",
        detalhe: "Município com evidência editorial; não indica cobertura completa do mercado.",
      });
    }
    ligar(
      cidadeId,
      {
        id: `evidencia:${e.id}`,
        rotulo: e.titulo,
        tipo: "evidencia",
        link: e.url,
        detalhe: `${e.fato} ${e.limite}`,
        campos: [
          { nome: "Referência própria", valor: e.referencia },
          { nome: "Publicação", valor: e.publicadoEm },
          { nome: "Verificado em", valor: e.consultadoEm },
          { nome: "Próximo estudo", valor: e.uso },
        ],
      },
      "contexto editorial verificado; período próprio",
    );
  }
  return {
    diagnosticos,
    fontesEstrategicas,
    contextoVerificado: evidencias,
    grafo: { nos: [...nos.values()], arestas, limitado },
  };
}
