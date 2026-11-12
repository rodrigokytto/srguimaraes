import { cartoriosRegionais } from "./cartorios-regionais.ts";
import { chaveLigacao, type EvidenciaLigacao, evidenciarLigacoes } from "./evidencias-grafo.ts";
import { contextoVerificado, fontesEstrategicas } from "./fontes-estrategicas.ts";
import type { resumirOperacao } from "./operacao-inteligencia.ts";
import type { ProjetoPrivado, TerrenoProjeto } from "./projetos-privados.ts";
import type { projetarSinais } from "./sinais-publicos.ts";

type No = {
  id: string;
  rotulo: string;
  tipo: string;
  detalhe?: string;
  link?: string | null;
  campos?: { nome: string; valor: string }[];
};
type Entrada = {
  projetosPrivados?: ProjetoPrivado[];
  terrenos?: TerrenoProjeto[];
  terrenosVinculadosAtuais?: TerrenoProjeto[];
  operacao?: ReturnType<typeof resumirOperacao>;
  sinais?: ReturnType<typeof projetarSinais>;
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
  const evidenciasLigacoes = new Map<string, EvidenciaLigacao>();
  const evidencia = (parcial: Partial<EvidenciaLigacao>): EvidenciaLigacao => ({
    estado: "observada",
    motivo: "Relação declarada no cadastro ou na fonte; verificar antes de decidir.",
    fonte: null,
    url: null,
    referencia: null,
    atualizadoEm: null,
    coletadoEm: null,
    ...parcial,
  });
  for (const e of d.empreendimentos)
    evidenciasLigacoes.set(
      `externo:${e.id}`,
      evidencia({
        fonte: e.origem,
        url: e.url,
        coletadoEm: d.cobertura.coletadoEm,
        motivo: "A fonte atribui os dados a este empreendimento; não comprova execução ou entrega.",
      }),
    );
  for (const o of d.obras)
    evidenciasLigacoes.set(
      `obra:${o.id}`,
      evidencia({
        fonte: "Cadastro de obras da empresa",
        url: o.link,
        motivo: "Relação registrada no cadastro da obra; data de atualização não disponibilizada nesta projeção.",
      }),
    );
  for (const p of d.projetosPrivados ?? []) {
    evidenciasLigacoes.set(
      `projeto_privado:${p.id}`,
      evidencia({
        fonte: "Cadastro de projeto privado",
        url: p.fonteUrl,
        referencia: p.referencia,
        atualizadoEm: p.atualizadoEm,
        motivo: "Relação declarada no projeto; não comprova aprovação, propriedade ou licença.",
      }),
    );
    for (const doc of p.documentos)
      evidenciasLigacoes.set(
        `documento_projeto:${doc.id}`,
        evidencia({
          estado: doc.conferido ? "conferida" : "nao_conferida",
          fonte: "Referência documental do projeto",
          url: doc.url,
          referencia: doc.referencia,
          atualizadoEm: doc.registradoEm,
          motivo: doc.conferido
            ? "Referência conferida pela equipe; não equivale a aprovação legal."
            : "Documento vinculado ao projeto, ainda sem conferência da equipe.",
        }),
      );
    for (const custo of p.custos)
      evidenciasLigacoes.set(
        `custo_projeto:${custo.id}`,
        evidencia({
          estado: custo.confirmado ? "conferida" : "nao_conferida",
          fonte: "Custo vinculado a documento do projeto",
          url: p.documentos.find((doc) => doc.id === custo.documentoId)?.url ?? null,
          referencia: custo.referencia,
          atualizadoEm: custo.registradoEm,
          motivo: custo.confirmado
            ? "Custo confirmado pela equipe com documento conferido; não gera lançamento financeiro."
            : "Custo declarado com referência documental; conferência pendente.",
        }),
      );
  }
  const arestas = [...d.grafo.arestas];
  let limitado = d.grafo.limitado;
  const ligar = (origem: string, n: No, relacao: string) => {
    if (!nos.has(origem)) return;
    if (!nos.has(n.id) && nos.size >= 400) {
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
  for (const o of d.operacao ?? []) {
    const obra = obras.get(o.obraId);
    ligar(
      `obra:${o.obraId}`,
      {
        id: `operacao:${o.obraId}`,
        rotulo: `Custos · ${obra?.codigo ?? "Obra"}`,
        tipo: "indicador",
        detalhe:
          "Totais registrados na empresa. Recebimentos documentados não incluem todos os custos; consumo de orçamento não é avanço físico nem lucro. Medições aprovadas e pagas são somadas uma única vez.",
        campos: [
          {
            nome: "Orçamento direto aprovado",
            valor: dinheiro(o.orcamentoCentavos === null ? null : o.orcamentoCentavos / 100),
          },
          { nome: "Compras recebidas com documento", valor: dinheiro(o.recebidoDocumentadoCentavos / 100) },
          { nome: "Pedidos pendentes", valor: dinheiro(o.pedidosCentavos / 100) },
          { nome: "Medições aprovadas, sem BDI", valor: dinheiro(o.medidoAprovadoCentavos / 100) },
          {
            nome: "Consumo registrado do orçamento",
            valor: o.consumoOrcamentoPct === null ? "Sem orçamento comparável" : `${numero(o.consumoOrcamentoPct)}%`,
          },
          { nome: "Recebimentos sem documento", valor: numero(o.recebimentosSemDocumento) },
        ],
      },
      "custos e medições registrados",
    );
  }
  for (const t of diagnosticos) {
    const id = `cidade:${normalizar(t.cidade)}`;
    if (!nos.has(id) && t.financiamentos12m !== null) {
      if (nos.size < 399)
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
      if (nos.size >= 399) {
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
  const garantirCidade = (cidade: string) => {
    const id = `cidade:${normalizar(cidade)}`;
    if (!nos.has(id)) {
      if (nos.size < 399) nos.set(id, { id, rotulo: cidade, tipo: "cidade" });
      else limitado = true;
    }
    return id;
  };
  const vinculosExplicitos = new Map<string, EvidenciaLigacao>();
  const terrenoNo = (t: TerrenoProjeto, atual: boolean): No => ({
    id: `terreno:${t.site}:${t.id}`,
    rotulo: `${t.codigo} · ${t.titulo}`,
    tipo: "terreno",
    link: atual ? `/imovel/${encodeURIComponent(t.slug)}` : null,
    detalhe: atual
      ? "Terreno na projeção pública atual do acervo. Preço pedido não é avaliação nem confirma disponibilidade."
      : "Referência histórica preservada no vínculo; cadastro atual não conferido nesta consulta. Preço e área são os registrados no vínculo; não confirmam disponibilidade.",
    campos: [
      { nome: "Município / bairro", valor: `${t.cidade} / ${t.bairro || "Não informado"}` },
      { nome: "Área do terreno (m²)", valor: numero(t.areaTerreno ?? null) },
      {
        nome: atual ? "Preço pedido de venda" : "Preço pedido registrado no vínculo",
        valor: dinheiro(t.precoVenda ?? null),
      },
      { nome: "Atualização do cadastro", valor: t.atualizadoEm ?? "Não informada" },
    ],
  });
  for (const c of cartoriosRegionais.filter((c) =>
    cidades.some((cidade) => normalizar(cidade) === normalizar(c.municipio)),
  )) {
    ligar(
      garantirCidade(c.municipio),
      {
        id: `cartorio:${c.cns}`,
        rotulo: `${c.nome} · ${c.municipio}`,
        tipo: "cartorio",
        link: c.fonteUrl,
        detalhe:
          "Catálogo TJMT de 29/10/2026, consultado em 30/10/2026; período próprio. Sem conexão ao acervo. Vaga indica delegação, não fechamento. Localização não comprova competência sobre imóvel específico. Lavouras consta anexado ao 2º Ofício de Barra do Bugres na Anoreg, sem criar unidade ativa adicional.",
        campos: [
          { nome: "CNS", valor: c.cns },
          { nome: "Município", valor: c.municipio },
          { nome: "Distrito", valor: c.distrito ?? "Sede" },
          {
            nome: "Atribuições na fonte",
            valor:
              c.atribuicoes === "imoveis_titulos_documentos"
                ? "Imóveis, títulos e documentos"
                : c.atribuicoes === "civil_notas"
                  ? "Registro civil e notas"
                  : "Registro civil, pessoa jurídica, protestos e notas",
          },
          {
            nome: "Registro de imóveis",
            valor: c.registroImoveis ? "Consta na atribuição" : "Não consta nesta atribuição",
          },
          { nome: "Situação da delegação", valor: c.situacaoDelegacao },
          { nome: "Endereço publicado", valor: `${c.endereco} · ${c.bairro} · CEP ${c.cep}` },
          { nome: "Telefone publicado", valor: c.telefone ?? "Formato da fonte requer conferência" },
          { nome: "E-mail institucional publicado", valor: c.emailInstitucionalPublicado },
          { nome: "Integração automática", valor: "Não habilitada; catálogo de referência" },
          { nome: "Fonte", valor: `TJMT · página ${c.pagina} · relatório 29/10/2026` },
        ],
      },
      "serventia localizada no município; competência específica a conferir",
    );
  }
  for (const p of d.projetosPrivados ?? []) {
    const id = `projeto_privado:${p.id}`;
    ligar(
      garantirCidade(p.cidade),
      {
        id,
        rotulo: p.nome,
        tipo: "projeto_privado",
        link: p.fonteUrl,
        detalhe:
          "Projeto privado cadastrado; etapa atribuída à fonte. Aprovação, licença, execução e entrega precisam de evidências próprias.",
        campos: [
          { nome: "Origem", valor: p.origem },
          { nome: "Etapa declarada", valor: p.etapa },
          { nome: "Referência observada", valor: p.referencia },
          { nome: "Área informada (m²)", valor: numero(p.areaM2) },
          { nome: "Unidades informadas", valor: numero(p.unidades) },
          { nome: "Observações", valor: p.observacoes || "Sem observações" },
        ],
      },
      "projeto privado observado no município",
    );
    ligar(
      id,
      {
        id: `empresa_privada:${p.id}`,
        rotulo: p.empresaFonte,
        tipo: "construtora",
        detalhe: "Empresa atribuída ao projeto pela fonte, sem conciliação automática por nome.",
      },
      "empresa declarada pela fonte",
    );
    ligar(id, { id: `etapa_privada:${normalizar(p.etapa)}`, rotulo: p.etapa, tipo: "situacao" }, "etapa declarada");
    if (p.obraId && nos.has(`obra:${p.obraId}`))
      ligar(id, nos.get(`obra:${p.obraId}`)!, "vínculo validado com obra própria");
    const v = p.terrenoVinculo;
    if (v?.terreno) {
      const atual = [...(d.terrenosVinculadosAtuais ?? []), ...(d.terrenos ?? [])].find(
          (t) => t.id === v.terreno?.id && t.site === v.terreno.site,
        ),
        t = atual ?? v.terreno;
      const no = terrenoNo(t, !!atual),
        relacao = "terreno vinculado pela equipe";
      ligar(id, no, relacao);
      vinculosExplicitos.set(
        chaveLigacao({ origem: id, destino: no.id, relacao }),
        evidencia({
          fonte: "Vínculo registrado pela equipe",
          referencia: `Revisão ${v.revisao}`,
          atualizadoEm: v.em,
          motivo: `${v.justificativa}. Declaração da equipe; não comprova propriedade ou aprovação legal.`,
        }),
      );
    }
    for (const doc of p.documentos)
      ligar(
        id,
        {
          id: `documento_projeto:${doc.id}`,
          rotulo: doc.titulo,
          tipo: "documento_projeto",
          link: doc.url,
          detalhe: doc.conferido
            ? "Referência marcada como conferida pela equipe; não equivale a aprovação legal."
            : "Referência documental pendente de conferência.",
          campos: [
            { nome: "Tipo", valor: doc.tipo },
            { nome: "Versão", valor: doc.versao },
            { nome: "Referência", valor: doc.referencia },
          ],
        },
        "referência documental",
      );
    for (const custo of p.custos) {
      const no = {
        id: `custo_projeto:${custo.id}`,
        rotulo: `${custo.natureza} · ${custo.descricao}`,
        tipo: "custo_projeto",
        campos: [
          { nome: "Valor informado", valor: dinheiro(custo.valorCentavos / 100) },
          { nome: "Referência", valor: custo.referencia },
          { nome: "Conferência", valor: custo.confirmado ? "Confirmado pela equipe" : "Pendente" },
        ],
        detalhe:
          "Registro documental, sem gerar lançamento financeiro. Valores de naturezas ou versões diferentes não são somados.",
      };
      ligar(id, no, "referência de custo");
      ligar(`documento_projeto:${custo.documentoId}`, no, "evidência do custo");
    }
  }
  for (const p of d.sinais?.populacao ?? []) {
    ligar(
      garantirCidade(p.cidade),
      {
        id: `populacao:${p.codigoIbge}`,
        rotulo: `Censo · ${p.cidade}`,
        tipo: "indicador",
        link: p.url,
        detalhe: `${numero(p.habitantes)} habitantes no Censo ${p.referencia}. Referência histórica; população não representa compradores.`,
        campos: [
          { nome: "Código IBGE", valor: p.codigoIbge },
          { nome: "Referência", valor: p.referencia },
        ],
      },
      "população residente no Censo",
    );
  }
  for (const e of d.sinais?.editais ?? []) {
    ligar(
      garantirCidade(e.cidade),
      {
        id: `edital:${e.id}`,
        rotulo: e.objeto.slice(0, 75),
        tipo: "edital",
        link: e.url,
        detalhe:
          "Triagem textual de engenharia, sujeita à leitura do edital. Município da unidade compradora pode diferir do local da obra. Prazo interpretado em Brasília; confirmar no portal.",
        campos: [
          { nome: "Objeto", valor: e.objeto },
          { nome: "Órgão", valor: e.orgao },
          { nome: "Modalidade", valor: e.modalidade },
          { nome: "Valor estimado", valor: dinheiro(e.valorEstimado) },
          {
            nome: "Encerramento (Brasília)",
            valor: new Date(e.encerraEm).toLocaleString("pt-BR", { timeZone: "America/Sao_Paulo" }),
          },
        ],
      },
      "unidade compradora no município",
    );
  }
  for (const p of d.sinais?.projetos ?? []) {
    const id = `projeto_publico:${p.fonte}:${p.id}`;
    const no: No = {
      id,
      rotulo: p.objeto.slice(0, 75),
      tipo: "projeto_publico",
      link: p.url,
      detalhe:
        "Registro documental público. Valores previstos, propostos e contratados não são somados. Situação e execução são declarações da fonte; referências independentes do filtro de empreendimentos.",
      campos: [
        { nome: "Objeto", valor: p.objeto },
        { nome: "Identificador oficial", valor: p.id },
        { nome: "Órgão", valor: p.orgao },
        { nome: "Etapa declarada", valor: p.etapa },
        { nome: p.naturezaValor, valor: dinheiro(p.valor) },
        { nome: "Referência", valor: p.referencia ?? "Não informada" },
        { nome: "Previsão na fonte", valor: p.previsao ?? "Não informada" },
        {
          nome: "Execução física",
          valor:
            p.execucaoPct === null ? "Não consolidada" : `${numero(p.execucaoPct)}% · ${p.execucaoEm ?? "sem data"}`,
        },
        ...(p.financeiro?.estado === "disponivel"
          ? [
              { nome: "Empenhado (Obrasgov)", valor: dinheiro(p.financeiro.empenhado) },
              { nome: "Liquidado (Obrasgov)", valor: dinheiro(p.financeiro.liquidado) },
              { nome: "Pago (Obrasgov)", valor: dinheiro(p.financeiro.pago) },
            ]
          : []),
      ],
    };
    for (const m of p.municipios.filter((m) => cidades.some((c) => normalizar(c) === normalizar(m.cidade))))
      ligar(
        garantirCidade(m.cidade),
        no,
        p.fonte === "obrasgov" ? "município associado à geometria" : "órgão recebedor ou comprador no município",
      );
    ligar(
      id,
      {
        id: `situacao:publica:${normalizar(p.etapa)}`,
        rotulo: p.etapa,
        tipo: "situacao",
        detalhe: "Etapa literal da fonte, sem inferência de receita ou entrega.",
      },
      "etapa declarada",
    );
    ligar(
      id,
      {
        id: `fonte:${p.fonte}`,
        rotulo:
          p.fonte === "pca"
            ? "PNCP · Planejamento"
            : p.fonte === "contratos"
              ? "PNCP · Contratos"
              : p.fonte === "obrasgov"
                ? "Obrasgov"
                : "Transferegov · Propostas",
        tipo: "fonte",
        link: fontesEstrategicas.find((f) => f.id === p.fonte)?.url ?? p.url,
      },
      "publicado na fonte",
    );
  }
  // Somente identificadores explicitamente informados ligam registros de fontes diferentes.
  for (const p of d.sinais?.projetos ?? []) {
    const origem = `projeto_publico:${p.fonte}:${p.id}`;
    const destinos = [
      p.compraId ? `edital:${p.compraId}` : null,
      p.fonte !== "obrasgov" && p.projetoObrasgovId ? `projeto_publico:obrasgov:${p.projetoObrasgovId}` : null,
    ];
    for (const destino of destinos)
      if (destino && nos.has(origem) && nos.has(destino))
        arestas.push({ origem, destino, relacao: "identificador oficial informado pela fonte" });
  }
  if (d.sinais?.custo) {
    const c = d.sinais.custo;
    for (const cidade of cidades)
      ligar(
        garantirCidade(cidade),
        {
          id: "custo:sinapi-mt",
          rotulo: `SINAPI MT · ${c.referencia}`,
          tipo: "indicador",
          link: c.url,
          detalhe: `${dinheiro(c.valorM2)} / m². Referência estadual, sem terreno, BDI ou orçamento específico.`,
          campos: [
            { nome: "Referência", valor: c.referencia },
            {
              nome: "Variação em 12 meses",
              valor: c.variacao12mPct === null ? "Não informada" : `${numero(c.variacao12mPct)}%`,
            },
          ],
        },
        "referência estadual de custo",
      );
  }
  for (const t of d.terrenos ?? []) {
    const n = terrenoNo(t, true);
    ligar(garantirCidade(t.cidade), n, "terreno publicado no município");
    evidenciasLigacoes.set(
      n.id,
      evidencia({
        fonte: "Projeção pública do acervo imobiliário",
        atualizadoEm: t.atualizadoEm,
        motivo: "Município declarado no anúncio público; não confirma propriedade, compra ou disponibilidade.",
      }),
    );
  }
  const fontesAtualizadas = fontesEstrategicas.map((f) => {
    const coleta = d.sinais?.fontes.find((x) => x.id === f.id);
    if (!coleta) return f;
    return {
      ...f,
      estado:
        coleta.estado === "pendente"
          ? "Coletor disponível; aguardando primeira coleta"
          : coleta.estado === "falha"
            ? "Última tentativa falhou; confira a coleta anterior"
            : coleta.parcial
              ? "Coleta parcial; confira limites e detalhes indisponíveis"
              : coleta.desatualizada
                ? "Dados coletados; atualização recomendada"
                : "Dados coletados e persistidos",
      proximoPasso:
        f.id === "obrasgov" || f.id === "contratos" || f.id === "pca" || f.id === "transferegov"
          ? f.proximoPasso
          : f.id === "pncp"
            ? "Atualizar propostas e conferir prazo, local de execução e requisitos no edital original."
            : f.id === "ibge"
              ? "Comparar o Censo com emprego, renda e domicílios; não inferir compradores."
              : "Conferir orçamento e composições locais; custo médio não inclui todos os custos do empreendimento.",
    };
  });
  return {
    diagnosticos,
    fontesEstrategicas: fontesAtualizadas,
    contextoVerificado: evidencias,
    grafo: {
      nos: [...nos.values()],
      arestas: evidenciarLigacoes(
        arestas,
        new Map(
          arestas.flatMap((a) => {
            const explicita = vinculosExplicitos.get(chaveLigacao(a));
            if (explicita) return [[chaveLigacao(a), explicita] as const];
            const especifica =
              a.relacao === "referência documental" ||
              a.relacao === "referência de custo" ||
              a.relacao === "evidência do custo";
            const origem = evidenciasLigacoes.get(a.origem);
            const destino = evidenciasLigacoes.get(a.destino);
            const e = especifica
              ? destino
              : origem?.estado === "observada"
                ? origem
                : destino?.estado === "observada"
                  ? destino
                  : undefined;
            return e ? [[chaveLigacao(a), { ...e, motivo: `${a.relacao}. ${e.motivo}` }] as const] : [];
          }),
        ),
      ),
      limitado,
    },
  };
}
