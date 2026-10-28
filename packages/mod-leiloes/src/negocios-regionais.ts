import { createHash } from "node:crypto";
import { CONCORRENTES_CAPTURA } from "./captura.ts";
import { type AnaliseMercado, CIDADES_RADAR } from "./mercado.ts";

export interface ConcorrenteRegional {
  id: string;
  nome: string;
  cidade: string;
  url: string;
  verificadoEm: string;
  segmento: "imobiliaria" | "construtora";
  naturezaReferencia?: "site" | "documental" | "catalogo_existente";
}
export interface SaudeFonteRegional {
  id: string;
  nome: string;
  habilitado: boolean;
  ultima?: { estado: string; iniciadaEm: string; concluidaEm?: string };
  sucesso?: { estado: string; iniciadaEm: string; concluidaEm?: string };
}
/** Catálogo de pesquisa, nunca lista de conectores ativos ou de todo o mercado. */
export const CONCORRENTES_REGIONAIS: ConcorrenteRegional[] = [
  ["pompeu", "Pompeu Imobiliária", "Tangará da Serra", "https://www.pompeuimobiliaria.com.br"],
  ["mp", "MP Imobiliária", "Tangará da Serra", "https://mpimobiliaria.com"],
  ["golin", "Golin Imobiliária", "Tangará da Serra", "https://www.golinimobiliaria.com.br"],
  ["hc", "HC Negócios Imobiliários", "Tangará da Serra", "https://hcnegociosimobiliarios.com.br"],
  ["consorte", "Consorte Imobiliária", "Tangará da Serra", "https://consorteimobiliaria.com.br"],
  ["portal-cerrado", "Portal do Cerrado", "Tangará da Serra", "https://grupoportaldocerrado.com.br"],
  ["kalari", "Kalari Negócios Imobiliários", "Sapezal", "https://kalarinegociosimobiliarios.com.br"],
  ["casarao", "Imobiliária Casarão", "Sapezal", "https://www.imobcasarao.com.br"],
  ["brolio", "Grupo Brolio", "Campo Novo do Parecis", "https://grupobrolio.com.br"],
  ["casaecia", "Imóveis Casa E Cia", "Diamantino", "https://www.imoveiscasaecia.com.br"],
  ["contrat", "CONTRAT / TDM", "Barra do Bugres", "https://www.imobiliariatdm.com"],
  ["progresso", "Imobiliária Progresso", "Campo Novo do Parecis", "https://progressoimobiliaria.com"],
  ["pg", "PG Empreendimentos", "Campo Novo do Parecis", "https://pgempreendimentos.com.br"],
  ["ramall", "Ramall", "Tangará da Serra", "https://www.ramall.com.br"],
  ["kcf", "KCF Imobiliária", "Tangará da Serra", "https://www.kcfimobiliaria.com.br"],
  ["versare", "Versare Imóveis", "Tangará da Serra", "https://versareimoveistga.com.br"],
].map(([id, nome, cidade, url]) => ({
  id: id!,
  nome: nome!,
  cidade: cidade!,
  url: url!,
  verificadoEm: ["ramall", "kcf", "versare", "contrat", "progresso", "pg"].includes(id!) ? "2026-10-27" : "2026-10-23",
  segmento: "imobiliaria",
}));
const normalizar = (s: string) =>
  s
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .trim()
    .toLowerCase()
    .replace(/\s+/g, " ");
const RELACAO_OFICIAL =
  "https://sapl.tangaradaserra.mt.leg.br/media/sapl/public/materialegislativa/2025/11012/mocao_imobiliarias.pdf";
const nomesOficiais = [
  "Aí Achei Imóveis",
  "Pompeu Imobiliária",
  "Remax Tga Imóveis",
  "Realize Imobiliária",
  "KCF Imobiliária",
  "Grupo Moradda",
  "Mais Imóveis Imobiliária",
  "Diego Rocha Imobiliária",
  "Golin Imobiliária",
  "Denilson Imobiliária",
  "Consorte Imobiliária",
  "FV Imóveis",
  "Bem Mais Imobiliária",
  "Vilar Imobiliária",
  "Andry Imobiliária",
  "Édna Telles Imobiliária",
  "Versare Imóveis",
  "HabitaBem Imobiliária",
  "Potencial Administradora",
];
for (const nome of nomesOficiais) {
  if (CONCORRENTES_REGIONAIS.some((c) => normalizar(c.nome) === normalizar(nome))) continue;
  CONCORRENTES_REGIONAIS.push({
    id: `oficial-${createHash("sha256").update(nome).digest("hex").slice(0, 12)}`,
    nome,
    cidade: "Tangará da Serra",
    url: RELACAO_OFICIAL,
    verificadoEm: "2025-11-13",
    segmento: "imobiliaria",
    naturezaReferencia: "documental",
  });
}
for (const nome of CONCORRENTES_CAPTURA) {
  if (nome === "Imobiliária Contrat" || CONCORRENTES_REGIONAIS.some((c) => normalizar(c.nome) === normalizar(nome)))
    continue;
  CONCORRENTES_REGIONAIS.push({
    id: `captura-${createHash("sha256").update(nome).digest("hex").slice(0, 12)}`,
    nome,
    cidade: "Tangará da Serra",
    url: nome === "Construtora Lorenzetti" ? "https://www.construtoralorenzetti.com.br" : "/plataforma/mercado",
    verificadoEm: "2026-10-23",
    segmento: /Construtora/.test(nome) ? "construtora" : "imobiliaria",
    naturezaReferencia: "catalogo_existente",
  });
}
CONCORRENTES_REGIONAIS.push({
  id: "corpal",
  nome: "Corpal Incorporadora",
  cidade: "Tangará da Serra",
  url: "https://www.corpalincorporadora.com.br/royale-premium-tangara-da-serra",
  verificadoEm: "2026-10-27",
  segmento: "construtora",
  naturezaReferencia: "site",
});
const host = (s: string) => {
  try {
    return new URL(s).hostname.toLowerCase().replace(/^www\./, "");
  } catch {
    return "";
  }
};
const idade = (s: string, agora: Date) => agora.getTime() - Date.parse(s);
const recente = (s: string, agora: Date, dias = 30) =>
  Number.isFinite(idade(s, agora)) && idade(s, agora) >= 0 && idade(s, agora) <= dias * 86400000;
export function diagnosticarRegiao(d: {
  analises: (AnaliseMercado & { grafoId?: string | null })[];
  fontes: SaudeFonteRegional[];
  agora: Date;
  concorrentes?: ConcorrenteRegional[];
}) {
  const catalogo = d.concorrentes ?? CONCORRENTES_REGIONAIS;
  const unicos = [...new Map(d.analises.map((a) => [`${a.anuncio.fonte}:${a.anuncio.referencia}`, a])).values()].filter(
    (a) => a.anuncio.uf === "MT" && CIDADES_RADAR.some((c) => normalizar(c) === normalizar(a.anuncio.cidade)),
  );
  const atuais = unicos.filter((a) => recente(a.anuncio.observadoEm, d.agora));
  const externos = atuais.filter((a) => a.anuncio.fonte !== "acervo");
  const fontes = d.fontes.map((f) => {
    const ultima = f.ultima?.iniciadaEm;
    const sucesso = f.sucesso?.iniciadaEm;
    const falhaPosterior =
      !!ultima && !!sucesso && Date.parse(ultima) >= Date.parse(sucesso) && f.ultima?.estado !== "concluida";
    const estado = !f.habilitado
      ? "desligada"
      : !sucesso
        ? "sem_sucesso"
        : falhaPosterior
          ? "revisar"
          : !recente(sucesso, d.agora, 2)
            ? "desatualizada"
            : "recente";
    return { id: f.id, nome: f.nome, estado, ultimaTentativaEm: ultima ?? null, ultimoSucessoEm: sucesso ?? null };
  });
  const fontesValidas = new Set(fontes.filter((f) => f.estado === "recente").map((f) => f.id));
  const candidatos = externos
    .filter(
      (a) =>
        a.oportunidade &&
        a.amostra >= 3 &&
        a.diferencaPct !== null &&
        a.diferencaPct <= -15 &&
        a.possiveisDuplicados.length === 0 &&
        a.anuncio.operacao !== "leilao" &&
        fontesValidas.has(a.anuncio.fonte),
    )
    .map((a) => ({
      id: `${a.anuncio.fonte}:${a.anuncio.referencia}`,
      titulo: a.anuncio.titulo,
      cidade: a.anuncio.cidade,
      bairro: a.anuncio.bairro,
      tipo: a.anuncio.tipo,
      operacao: a.anuncio.operacao,
      fonte: a.anuncio.fonte,
      url: a.anuncio.url,
      observadoEm: a.anuncio.observadoEm,
      precoCentavos: Math.round(a.anuncio.preco * 100),
      natureza: "preco_anunciado" as const,
      amostra: a.amostra,
      diferencaPct: a.diferencaPct!,
      grafoId: a.grafoId ?? null,
      motivo: a.motivo,
      comparaveis: a.comparaveis,
      versao: createHash("sha256")
        .update(JSON.stringify([a.anuncio, a.versaoComparaveis]))
        .digest("hex"),
    }))
    .sort((a, b) => a.diferencaPct - b.diferencaPct || a.id.localeCompare(b.id));
  const concorrentes = catalogo.map((c) => {
    const todos = unicos.filter(
      (a) =>
        a.anuncio.fonte !== "acervo" &&
        ((c.naturezaReferencia !== "documental" && host(c.url) !== "" && host(a.anuncio.url) === host(c.url)) ||
          (!!a.anuncio.concorrente && normalizar(a.anuncio.concorrente) === normalizar(c.nome))),
    );
    const recentes = todos.filter((a) => recente(a.anuncio.observadoEm, d.agora));
    const datas = todos
      .map((a) => a.anuncio.observadoEm)
      .filter((s) => idade(s, d.agora) >= 0)
      .sort();
    return {
      ...c,
      recentes: recentes.length,
      totalObservado: todos.length,
      ultimaObservacaoEm: datas.at(-1) ?? null,
      estado: recentes.length ? "observado" : todos.length ? "desatualizado" : "catalogado",
    };
  });
  const cidades = CIDADES_RADAR.map((cidade) => ({
    cidade,
    ofertasProprias: atuais.filter(
      (a) => a.anuncio.fonte === "acervo" && normalizar(a.anuncio.cidade) === normalizar(cidade),
    ).length,
    ofertasExternas: externos.filter((a) => normalizar(a.anuncio.cidade) === normalizar(cidade)).length,
    concorrentesCatalogados: concorrentes.filter((c) => normalizar(c.cidade) === normalizar(cidade)).length,
    candidatos: candidatos.filter((c) => normalizar(c.cidade) === normalizar(cidade)).length,
  }));
  return {
    consultadoEm: d.agora.toISOString(),
    cobertura: "parcial" as const,
    fontes,
    cidades,
    concorrentes,
    candidatos,
    indicadores: {
      anunciosExternosRecentes: externos.length,
      anunciosPropriosRecentes: atuais.length - externos.length,
      concorrentesCatalogados: concorrentes.length,
      concorrentesObservados: concorrentes.filter((c) => c.recentes > 0).length,
      candidatos: candidatos.length,
      municipiosSemOfertaExterna: cidades.filter((c) => !c.ofertasExternas).length,
      referenciasAntigasOuInvalidas: unicos.length - atuais.length,
    },
    limites: [
      "Amostra das fontes consultadas, não todos os concorrentes ou negócios da região.",
      "Catálogo por nome comercial, sujeito a homônimos, filiais e marcas relacionadas. Referência documental não comprova atuação atual.",
      "Anúncio não confirma disponibilidade, titularidade, autorização de parceria ou interesse de comprador.",
      "Comparação usa preços anunciados do próprio acervo. Não é avaliação, preço de transação nem receita.",
      "Somente fontes com sucesso nas últimas 48 horas e sem falha posterior produzem candidatos.",
    ],
  };
}
export type DiagnosticoRegional = ReturnType<typeof diagnosticarRegiao>;
export interface ServicoNegociosRegionais {
  diagnosticoRegional: (tenant: string, empresa: string) => Promise<DiagnosticoRegional>;
}
/** Identidade prevista não comprova que o nó já foi projetado com esta versão. */
export function referenciasGrafoConfirmadas<T extends AnaliseMercado & { grafoId?: string | null }>(
  analises: T[],
  grafo: { estado: string; em: string } | null | undefined,
) {
  return analises.map((a) => ({
    ...a,
    grafoId:
      grafo?.estado === "sincronizado" &&
      Number.isFinite(Date.parse(grafo.em)) &&
      Date.parse(grafo.em) >= Date.parse(a.anuncio.observadoEm)
        ? (a.grafoId ?? null)
        : null,
  }));
}
