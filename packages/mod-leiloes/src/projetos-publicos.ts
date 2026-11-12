import { z } from "zod";

/** CNPJs municipais conferidos na API de beneficiários do Transferegov; não inclui autarquias. */
export const ORGAOS: Record<string, { cidade: string; cnpj: string }> = {
  "5107958": { cidade: "Tangará da Serra", cnpj: "03788239000166" },
  "5101704": { cidade: "Barra do Bugres", cnpj: "03507522000172" },
  "5106232": { cidade: "Nova Olímpia", cnpj: "03238920000130" },
  "5103452": { cidade: "Denise", cnpj: "03953718000190" },
  "5102637": { cidade: "Campo Novo do Parecis", cnpj: "24772287000136" },
  "5107875": { cidade: "Sapezal", cnpj: "01614225000109" },
  "5103502": { cidade: "Diamantino", cnpj: "03648540000174" },
  "5101308": { cidade: "Arenápolis", cnpj: "24977654000138" },
};
export type FonteProjeto = "obrasgov" | "contratos" | "pca" | "transferegov";
export interface ProgressoProjetos {
  tipo: "projetos" | "paginas";
  iniciadoEm: string;
  concluidos: number;
  pendentes: number;
  paginas?: Record<string, number>;
}
export interface ProjetoPublico {
  observadoEm?: string;
  id: string;
  fonte: FonteProjeto;
  municipios: { codigoIbge: string; cidade: string }[];
  objeto: string;
  orgao: string;
  etapa: string;
  referencia: string | null;
  previsao: string | null;
  valor: number | null;
  naturezaValor: string;
  execucaoPct: number | null;
  execucaoEm: string | null;
  financeiro?: {
    estado: "disponivel" | "sem_registros" | "parcial" | "indisponivel";
    empenhado: number | null;
    liquidado: number | null;
    pago: number | null;
    url: string;
  };
  url: string;
  compraId: string | null;
  projetoObrasgovId: string | null;
}
const texto = z.string().min(1).max(30000);
const valor = z.number().finite().nonnegative().nullish();
const data = z.string().nullish();
const codigoSchema = z.union([z.string(), z.number()]).transform(String);
const engenharia = (s: string) => {
  const t = s
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .toLowerCase();
  // A palavra construção também ocorre em pneus, processos e produtos de informática.
  if (/\b(pneu|pneus|software|computador|computadores|medicina do trabalho|engenharia de seguranca)\b/.test(t))
    return false;
  if (
    /\bconstrucao\s+(?:(?:de|do|da|dos|das)\s+)?(?:(?:um|uma|o|a)\s+)?(fluxo|protocolo|metodologia|conhecimento)\b/.test(
      t,
    )
  )
    return false;
  if (/\bconstrucao,\s+(?:organizacao|elaboracao)\b[\s\S]{0,120}\b(fluxo|protocolo|metodologia)\b/.test(t))
    return false;
  if (/\breforma (administrativa|tributaria|previdenciaria)\b/.test(t)) return false;
  return /\b(construcao|reforma|engenharia|pavimentacao|drenagem|edificacao|urbanizacao|saneamento|ampliacao|iluminacao publica|projeto arquitetonico|manutencao predial|ponte|asfalto|reservatorio|esgotamento)\b/.test(
    t,
  );
};
const territorio = (codigos: string[]) =>
  [...new Set(codigos)].map((c) => {
    if (!ORGAOS[c]) throw Error("Município fora da cobertura.");
    return { codigoIbge: c, cidade: ORGAOS[c]!.cidade };
  });
const dataValida = (s: string | null | undefined) => {
  if (!s) return null;
  const d = s.slice(0, 10);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(d) || !Number.isFinite(Date.parse(d)) || new Date(d).toISOString().slice(0, 10) !== d)
    throw Error("Data inválida na fonte.");
  return d;
};
const paginaPncp = z.object({
  data: z.array(z.unknown()).max(500),
  totalPaginas: z.number().int().nonnegative(),
  numeroPagina: z.number().int().positive(),
});
const paginaFederal = z.object({
  data: z.array(z.unknown()).max(200),
  total_pages: z.number().int().nonnegative(),
  page_number: z.number().int().positive(),
});
const contratoSchema = z.object({
  numeroControlePNCP: z.string().regex(/^\d{14}-2-\d+\/\d{4}$/),
  numeroControlePncpCompra: z
    .string()
    .regex(/^\d{14}-1-\d+\/\d{4}$/)
    .nullish(),
  orgaoEntidade: z.object({ cnpj: z.string(), razaoSocial: texto }),
  unidadeOrgao: z.object({ codigoIbge: codigoSchema, ufSigla: z.string() }),
  objetoContrato: texto,
  valorGlobal: valor,
  dataAssinatura: data,
  dataPublicacaoPncp: data,
  dataVigenciaFim: data,
  identificadorCipi: z.string().nullish(),
});
export function lerContratos(bruto: unknown, codigo: string) {
  if (bruto === null) return { itens: [] as ProjetoPublico[], paginas: 1, pagina: 1 };
  const p = paginaPncp.parse(bruto),
    itens: ProjetoPublico[] = [];
  for (const raw of p.data) {
    const c = contratoSchema.parse(raw);
    if (
      c.orgaoEntidade.cnpj !== ORGAOS[codigo]?.cnpj ||
      c.unidadeOrgao.codigoIbge !== codigo ||
      c.unidadeOrgao.ufSigla !== "MT" ||
      !engenharia(c.objetoContrato)
    )
      continue;
    const [cnpj, resto] = c.numeroControlePNCP.split("-2-"),
      [seq, ano] = resto!.split("/");
    itens.push({
      id: c.numeroControlePNCP,
      fonte: "contratos",
      municipios: territorio([codigo]),
      objeto: c.objetoContrato.slice(0, 1800),
      orgao: c.orgaoEntidade.razaoSocial,
      etapa: "Contratado",
      referencia: dataValida(c.dataAssinatura ?? c.dataPublicacaoPncp),
      previsao: dataValida(c.dataVigenciaFim),
      valor: c.valorGlobal ?? null,
      naturezaValor: "Valor global do contrato",
      execucaoPct: null,
      execucaoEm: null,
      url: `https://pncp.gov.br/app/contratos/${cnpj}/${ano}/${Number(seq)}`,
      compraId: c.numeroControlePncpCompra ?? null,
      projetoObrasgovId: c.identificadorCipi && /^[\d.-]+$/.test(c.identificadorCipi) ? c.identificadorCipi : null,
    });
  }
  return { itens, paginas: p.totalPaginas, pagina: p.numeroPagina };
}
const planoSchema = z.object({
  idPcaPncp: z.string().regex(/^\d{14}-0-\d+\/\d{4}$/),
  orgaoEntidadeCnpj: z.string(),
  orgaoEntidadeRazaoSocial: texto,
  anoPca: z.number().int(),
  itens: z
    .array(
      z.object({
        numeroItem: z.number().int().positive(),
        descricaoItem: z.string().max(30000),
        valorTotal: valor,
        dataDesejada: data,
      }),
    )
    .max(500),
});
export function lerPca(bruto: unknown, codigo: string) {
  if (bruto === null) return { itens: [] as ProjetoPublico[], paginas: 1, pagina: 1 };
  const p = paginaPncp.parse(bruto),
    itens: ProjetoPublico[] = [];
  for (const raw of p.data) {
    const c = planoSchema.parse(raw);
    if (c.orgaoEntidadeCnpj !== ORGAOS[codigo]?.cnpj) continue;
    for (const item of c.itens) {
      if (!engenharia(item.descricaoItem)) continue;
      itens.push({
        id: `${c.idPcaPncp}:${item.numeroItem}`,
        fonte: "pca",
        municipios: territorio([codigo]),
        objeto: item.descricaoItem.slice(0, 1800),
        orgao: c.orgaoEntidadeRazaoSocial,
        etapa: "Planejado",
        referencia: `${c.anoPca}-01-01`,
        previsao: dataValida(item.dataDesejada),
        valor: item.valorTotal ?? null,
        naturezaValor: "Valor estimado no plano",
        execucaoPct: null,
        execucaoEm: null,
        url: `https://pncp.gov.br/app/pca/${c.orgaoEntidadeCnpj}/${c.anoPca}`,
        compraId: null,
        projetoObrasgovId: null,
      });
    }
  }
  return { itens, paginas: p.totalPaginas, pagina: p.numeroPagina };
}
const propostaSchema = z.object({
  id_proposta: z.number().int(),
  cd_ibge_recebedor: codigoSchema,
  nm_ente_recebedor: texto,
  ds_objeto: texto,
  situacao_proposta: texto,
  nr_vlr_total: valor,
  dt_proposta: data,
});
export function lerPropostas(bruto: unknown, codigo: string) {
  const p = paginaFederal.parse(bruto),
    itens: ProjetoPublico[] = [];
  for (const raw of p.data) {
    const c = propostaSchema.parse(raw);
    if (c.cd_ibge_recebedor !== codigo || !engenharia(c.ds_objeto)) continue;
    itens.push({
      id: String(c.id_proposta),
      fonte: "transferegov",
      municipios: territorio([codigo]),
      objeto: c.ds_objeto.slice(0, 1800),
      orgao: c.nm_ente_recebedor,
      etapa: `Proposta · ${c.situacao_proposta}`,
      referencia: dataValida(c.dt_proposta),
      previsao: null,
      valor: c.nr_vlr_total ?? null,
      naturezaValor: "Valor proposto",
      execucaoPct: null,
      execucaoEm: null,
      url: `https://api-publica.transferegov.gestao.gov.br/parcerias/proposta?id_proposta=${c.id_proposta}`,
      compraId: null,
      projetoObrasgovId: null,
    });
  }
  return { itens, paginas: p.total_pages, pagina: p.page_number };
}
const projetoSchema = z.object({
  id_projeto_investimento: z.string(),
  desc_nome: texto,
  situacao: texto,
  dt_cadastro: data,
  dt_final_prevista: data,
  organizacao_resp: texto,
  investimentos_previstos: z.array(z.object({ vl_investimento_previsto: valor })).nullish(),
});
const fisicaSchema = z.object({
  data: z
    .array(
      z.object({
        id_projeto_investimento: z.string(),
        percentual_execucao_fisica: z.number().finite().min(0).max(100).nullable(),
        dt_atualizacao_execucao: data,
      }),
    )
    .max(200),
});
export function lerProjetoObrasgov(bruto: unknown, fisica: unknown, id: string, codigos: string[]): ProjetoPublico {
  const p = z.object({ data: z.array(projetoSchema).length(1) }).parse(bruto).data[0]!;
  if (p.id_projeto_investimento !== id) throw Error("Projeto divergente.");
  const execucoes = fisicaSchema
    .parse(fisica)
    .data.filter((x) => x.id_projeto_investimento === id)
    .map((x) => ({ ...x, dt_atualizacao_execucao: dataValida(x.dt_atualizacao_execucao) }))
    .sort((a, b) => (b.dt_atualizacao_execucao ?? "").localeCompare(a.dt_atualizacao_execucao ?? ""));
  // Vários instrumentos podem ter percentuais diferentes; não calcular média ou somar percentuais.
  const ultima = execucoes.length === 1 ? execucoes[0] : null;
  const valores = p.investimentos_previstos;
  const total =
    valores?.length && valores.every((x) => x.vl_investimento_previsto != null)
      ? valores.reduce((s, x) => s + x.vl_investimento_previsto!, 0)
      : null;
  return {
    id,
    fonte: "obrasgov",
    municipios: territorio(codigos),
    objeto: p.desc_nome.slice(0, 1800),
    orgao: p.organizacao_resp,
    etapa: p.situacao,
    referencia: dataValida(p.dt_cadastro),
    previsao: dataValida(p.dt_final_prevista),
    valor: total,
    naturezaValor: "Investimento previsto",
    execucaoPct: ultima?.percentual_execucao_fisica ?? null,
    execucaoEm: ultima?.dt_atualizacao_execucao ?? null,
    url: `https://api-publica.obrasgov.gestao.gov.br/obras/projeto-investimento?id_projeto_investimento=${encodeURIComponent(id)}`,
    compraId: null,
    projetoObrasgovId: id,
  };
}
const BASE_OBRAS = "https://api-publica.obrasgov.gestao.gov.br/obras";
const empenhoSchema = z.object({
  id_projeto_investimento: z.string(),
  ug_emitente: z.number().int().nullish(),
  nr_empenho: z.string().nullish(),
  valor_empenho: z.number().finite().nullish(),
  liquidado: z.number().finite().nullish(),
  pago: z.number().finite().nullish(),
});

async function consultarEmpenhos(
  id: string,
  baixar: (url: string) => Promise<unknown>,
): Promise<NonNullable<ProjetoPublico["financeiro"]>> {
  const url = `${BASE_OBRAS}/empenho?id_projeto_investimento=${encodeURIComponent(id)}&pagina=1&tamanho_da_pagina=200`;
  const vazio = { empenhado: null, liquidado: null, pago: null, url };
  try {
    const pagina = paginaFederal.parse(await baixar(url));
    const itens = pagina.data.map((item) => empenhoSchema.parse(item));
    if (pagina.page_number !== 1 || itens.some((item) => item.id_projeto_investimento !== id))
      return { ...vazio, estado: "indisponivel" };
    const chaves = itens.map((item) => `${item.ug_emitente ?? ""}:${item.nr_empenho?.trim() ?? ""}`);
    if (
      pagina.total_pages > 1 ||
      itens.some((item) => item.ug_emitente == null || !item.nr_empenho?.trim()) ||
      new Set(chaves).size !== itens.length
    )
      return { ...vazio, estado: "parcial" };
    if (!itens.length) return { ...vazio, estado: "sem_registros" };
    const somar = (campo: "valor_empenho" | "liquidado" | "pago") => {
      if (itens.some((item) => item[campo] == null)) return null;
      const soma = itens.reduce((total, item) => total + (item[campo] ?? 0), 0);
      return Number.isFinite(soma) ? soma : null;
    };
    return {
      estado: "disponivel",
      empenhado: somar("valor_empenho"),
      liquidado: somar("liquidado"),
      pago: somar("pago"),
      url,
    };
  } catch {
    return { ...vazio, estado: "indisponivel" };
  }
}

/** Limites explícitos evitam varreduras ilimitadas em uma solicitação autenticada. */
export async function coletarProjetos(
  fonte: FonteProjeto,
  baixar: (url: string) => Promise<unknown>,
  agora: Date,
  continuacao?: { dados: ProjetoPublico[]; progresso?: ProgressoProjetos },
) {
  if (continuacao && fonte !== "obrasgov" && !continuacao.progresso?.paginas)
    throw Error("Reinicie a coleta para registrar o progresso por município.");
  const registros = new Map<string, ProjetoPublico>(
    (continuacao?.dados ?? []).filter((p) => p.fonte === fonte).map((p) => [p.id, p]),
  );
  const iniciadoEm = continuacao?.progresso?.iniciadoEm ?? agora.toISOString();
  let progresso: ProgressoProjetos | undefined;
  let parcial = false;
  const codigos = Object.keys(ORGAOS);
  if (fonte === "obrasgov") {
    const projetos = new Map<string, Set<string>>();
    for (let i = 0; i < codigos.length; i += 4)
      await Promise.all(
        codigos.slice(i, i + 4).map(async (codigo) => {
          for (let pagina = 1; pagina <= 3; pagina++) {
            const p = paginaFederal.parse(
              await baixar(`${BASE_OBRAS}/geometria?cod_ibge=${codigo}&pagina=${pagina}&tamanho_da_pagina=200`),
            );
            if (p.page_number !== pagina) throw Error("Paginação inconsistente.");
            for (const raw of p.data) {
              const g = z
                .object({ id_projeto_investimento: z.string().regex(/^[\d.-]+$/), cod_ibge: codigoSchema })
                .parse(raw);
              if (g.cod_ibge !== codigo) continue;
              if (!projetos.has(g.id_projeto_investimento)) projetos.set(g.id_projeto_investimento, new Set());
              projetos.get(g.id_projeto_investimento)!.add(codigo);
            }
            if (p.total_pages <= pagina) break;
            if (pagina === 3) parcial = true;
          }
        }),
      );
    // Distribui a amostra entre os oito municípios quando a API excede o teto da coleta.
    for (const [id, p] of registros) {
      const municipios = projetos.get(id);
      if (!municipios) registros.delete(id);
      else registros.set(id, { ...p, municipios: territorio([...municipios]) });
    }
    const ids = [...projetos.keys()].filter((id) => !registros.has(id)).sort();
    const escolhidos = new Set<string>();
    for (let pos = 0; pos < ids.length && escolhidos.size < 96; pos++) {
      for (const codigo of codigos) {
        const id = ids.filter((id) => projetos.get(id)!.has(codigo))[pos];
        if (id && escolhidos.size < 96) escolhidos.add(id);
      }
    }

    const lista = [...escolhidos];
    for (let i = 0; i < lista.length; i += 8)
      await Promise.all(
        lista.slice(i, i + 8).map(async (id) => {
          try {
            const [p, f] = await Promise.all([
              baixar(`${BASE_OBRAS}/projeto-investimento?id_projeto_investimento=${encodeURIComponent(id)}`),
              baixar(
                `${BASE_OBRAS}/execucao-fisica?id_projeto_investimento=${encodeURIComponent(id)}&tamanho_da_pagina=200`,
              ),
            ]);
            const fisica = paginaFederal.parse(f);
            if (fisica.total_pages > 1) parcial = true;
            const projeto = lerProjetoObrasgov(p, f, id, [...projetos.get(id)!]);
            const financeiro = await consultarEmpenhos(id, baixar);
            registros.set(id, { ...projeto, financeiro, observadoEm: agora.toISOString() });
          } catch {
            parcial = true;
          }
        }),
      );
    if (lista.length && !lista.some((id) => registros.has(id))) throw Error("Nenhum detalhe de projeto disponível.");
    progresso = { tipo: "projetos", iniciadoEm, concluidos: registros.size, pendentes: projetos.size - registros.size };
    if (progresso.pendentes > 0) parcial = true;
  } else {
    const compacta = (d: Date) => d.toISOString().slice(0, 10).replaceAll("-", "");
    const janela = new Date(iniciadoEm);
    const fim = compacta(janela),
      inicio = compacta(new Date(janela.getTime() - (fonte === "contratos" ? 90 : 365) * 86400000));
    const paginas: Record<string, number> = {};
    let concluidas = continuacao?.progresso?.concluidos ?? 0,
      pendentes = 0;
    const selecionados = continuacao
      ? Object.keys(continuacao.progresso?.paginas ?? {}).filter((c) => !!ORGAOS[c])
      : codigos;
    for (let i = 0; i < selecionados.length; i += 4)
      await Promise.all(
        selecionados.slice(i, i + 4).map(async (codigo) => {
          const primeira = continuacao?.progresso?.paginas?.[codigo] ?? 1;
          if (!Number.isSafeInteger(primeira) || primeira < 1 || primeira > 10000) throw Error("Progresso inválido.");
          for (let pagina = primeira; pagina < primeira + 3; pagina++) {
            const cnpj = ORGAOS[codigo]!.cnpj;
            const url =
              fonte === "contratos"
                ? `https://pncp.gov.br/api/consulta/v1/contratos?dataInicial=${inicio}&dataFinal=${fim}&cnpjOrgao=${cnpj}&pagina=${pagina}&tamanhoPagina=50`
                : fonte === "pca"
                  ? `https://pncp.gov.br/api/consulta/v1/pca/atualizacao?dataInicio=${inicio}&dataFim=${fim}&cnpj=${cnpj}&pagina=${pagina}&tamanhoPagina=200`
                  : `https://api-publica.transferegov.gestao.gov.br/parcerias/proposta?cd_ibge_recebedor=${codigo}&pagina=${pagina}&tamanho_da_pagina=200`;
            const raw = await baixar(url);
            concluidas++;
            if (raw === null) break;
            const p =
              fonte === "contratos"
                ? lerContratos(raw, codigo)
                : fonte === "pca"
                  ? lerPca(raw, codigo)
                  : lerPropostas(raw, codigo);
            if (p.pagina !== pagina) throw Error("Paginação inconsistente.");
            for (const item of p.itens) registros.set(item.id, { ...item, observadoEm: agora.toISOString() });
            if (registros.size > 5000) throw Error("Limite de registros por ciclo atingido.");
            if (p.paginas <= pagina) break;
            if (pagina === primeira + 2) {
              parcial = true;
              paginas[codigo] = pagina + 1;
              pendentes += p.paginas - pagina;
            }
          }
        }),
      );
    progresso = { tipo: "paginas", iniciadoEm, concluidos: concluidas, pendentes, paginas };
  }
  return {
    progresso,
    dados: [...registros.values()].sort(
      (a, b) => (b.referencia ?? "").localeCompare(a.referencia ?? "") || a.id.localeCompare(b.id),
    ),
    parcial,
  };
}
