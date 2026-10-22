import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { conectar, RegistrosMemoria, RegistrosPostgres, type SchemaRegistros } from "@plataforma/db";
import { C360Memoria, C360Postgres, criarModuloC360, type EmpresaGrupo } from "@plataforma/mod-c360";
import { criarModuloConstrutora, empresaConstrutoraPadrao } from "@plataforma/mod-construtora";
import { moduloCore } from "@plataforma/mod-core";
import { moduloCrm } from "@plataforma/mod-crm";
import { criarModuloDados } from "@plataforma/mod-dados";
import { criarModuloFiscal, FocusNfse } from "@plataforma/mod-fiscal";
import { configPorAmbiente, criarModuloIA, lerCatalogoModelos } from "@plataforma/mod-ia";
import {
  acervoCasaNova,
  criarModuloImobiliaria,
  imoveisDemonstracao,
  indicadoresMercado,
  normalizarTexto,
  RepositorioArquivo,
  type RepositorioImobiliaria,
  RepositorioMemoria,
  RepositorioPostgres,
  siteCasaNova,
} from "@plataforma/mod-imobiliaria";
import { criarModuloIntegracoes } from "@plataforma/mod-integracoes";
import {
  criarModuloLeiloes,
  type RepositorioLeiloes,
  RepositorioMemoriaLeiloes,
  RepositorioPostgresLeiloes,
} from "@plataforma/mod-leiloes";
import {
  type ConsultaMercado,
  criarModuloOportunidades,
  RepositorioOportunidadesMemoria,
  RepositorioOportunidadesPostgres,
} from "@plataforma/mod-oportunidades";
import { criarModuloOtica, empresaOticaPadrao, ReceitasMemoria, ReceitasPostgres } from "@plataforma/mod-otica";
import { moduloPessoas } from "@plataforma/mod-pessoas";
import { moduloPortal, ServicoPortal } from "@plataforma/mod-portal";
import { router } from "@plataforma/modulo-sdk";
import { montarAutomacao } from "./automacao.ts";
import { requisitadorPublico } from "./conector-publico.ts";
import { armazemGcs } from "./estado.ts";
import { fonteDenilson } from "./fonte-denilson.ts";
import { fonteKcf } from "./fonte-kcf.ts";
import { fonteOlx } from "./fonte-olx.ts";
import { anunciosAcervo, fonteCaixaMercado, identidadeAnaliseMercado, projetarMercado } from "./radar-mercado.ts";

/**
 * Imobiliária: IMOB_REPOSITORIO=postgres usa o banco (migration em packages/mod-imobiliaria/migrations);
 * sem isso roda em memória com o acervo real da Casa Nova coletado do site atual
 * (IMOB_ACERVO=demonstracao troca pelos 21 imóveis ilustrativos).
 */
/** Pool do Postgres quando IMOB_REPOSITORIO=postgres (servidor.ts aplica as migrations e a carga inicial). */
export let conexaoPostgres: import("@plataforma/db").Pool | null = null;
let bancoPostgres: import("@plataforma/db").Banco | null = null;

/** Site e acervo iniciais (carga do Postgres vazio e base do modo em memória). */
export function dadosIniciais() {
  return {
    sites: [siteCasaNova(process.env.SITE_URL_PUBLICA ?? "http://localhost:5173")],
    imoveis:
      process.env.IMOB_ACERVO === "demonstracao"
        ? imoveisDemonstracao()
        : acervoCasaNova({ fotosBase: process.env.IMOB_FOTOS_BASE }),
  };
}

function repositorioImobiliaria(): RepositorioImobiliaria {
  if (process.env.IMOB_REPOSITORIO === "postgres") {
    const c = conectar(process.env.DATABASE_URL ?? "postgres://plataforma:plataforma@localhost:5432/plataforma");
    conexaoPostgres = c.pool;
    bancoPostgres = c.banco;
    return new RepositorioPostgres(c.banco);
  }
  const inicial = dadosIniciais();
  // Piloto sem custo: memória + arquivo privado no Cloud Storage (camada gratuita).
  if (process.env.IMOB_ESTADO_GCS) return new RepositorioArquivo(armazemGcs(process.env.IMOB_ESTADO_GCS), inicial);
  return new RepositorioMemoria(inicial);
}
const repositorio = repositorioImobiliaria();
/** Quando o estado é gravado em arquivo: carrega antes de abrir a porta (servidor.ts espera). */
export const estadoPersistente = repositorio instanceof RepositorioArquivo ? repositorio : null;

const conexaoGrupo =
  process.env.GRUPO_REPOSITORIO === "postgres" && process.env.DATABASE_URL ? conectar(process.env.DATABASE_URL) : null;
export const poolGrupo = conexaoGrupo?.pool ?? null;
const bancoGrupo = conexaoGrupo?.banco ?? null;
if (process.env.GRUPO_REPOSITORIO === "postgres" && !bancoGrupo)
  throw new Error("GRUPO_REPOSITORIO=postgres exige DATABASE_URL.");
export const registros = (schema: SchemaRegistros) =>
  bancoGrupo ? new RegistrosPostgres(bancoGrupo, schema) : new RegistrosMemoria();

/**
 * Cérebro e IA: provedores pelas variáveis de ambiente (ver configPorAmbiente); rotas por tenant,
 * versões de instrução, avaliações e aprovações no schema `ia` quando GRUPO_REPOSITORIO=postgres.
 * O catálogo de modelos aprovados vem de vendor/modelos.tsv (IA_CATALOGO_MODELOS na imagem).
 */
function catalogoModelos() {
  const caminho =
    process.env.IA_CATALOGO_MODELOS ?? fileURLToPath(new URL("../../../vendor/modelos.tsv", import.meta.url));
  try {
    return lerCatalogoModelos(readFileSync(caminho, "utf8"));
  } catch {
    console.warn(`Catálogo de modelos não encontrado em ${caminho}: a aba Modelos e saúde fica sem a lista.`);
    return [];
  }
}
const ia = criarModuloIA({ ...configPorAmbiente(), repositorio: registros("ia"), catalogoModelos: catalogoModelos() });

/** O redator de anúncios usa o Cérebro quando há um provedor de IA ligado (chave no cofre). */
const temIA = configPorAmbiente().provedores.length > 0;
export const imobiliaria = criarModuloImobiliaria({
  repositorio,
  redigir: temIA
    ? async (tenantId, prompt) => (await ia.cerebro.executar({ tenantId, tarefa: "redacao_anuncio", prompt })).texto
    : undefined,
});

/** Adaptadores do catálogo: fontes fornecidas pelos módulos, sem acesso cruzado a tabelas. */
const resolverEmpresa = async (tenant: string, chave: string) => {
  const s = await imobiliaria.repositorio.resolverSite(chave);
  return s?.tenantId === tenant ? { id: s.empresaId, nome: s.marca.nome } : null;
};
const ambienteFiscal = process.env.FISCAL_AMBIENTE === "producao" ? "producao" : "homologacao";
export const dados = criarModuloDados({
  repositorio: registros("dados"),
  resolverEmpresa,
  fonteImobiliaria: { listar: (tenant, empresa) => imobiliaria.repositorio.listarImoveis(tenant, empresa) },
});
export const fiscal = criarModuloFiscal({
  validarPedido: async (tenant, empresa, id) =>
    (await imobiliaria.repositorio.obterLead(tenant, id))?.empresaId === empresa,
  repositorio: registros("fiscal"),
  resolverEmpresa,
  producao: process.env.NODE_ENV === "production",
  nfse: {
    ambiente: ambienteFiscal,
    empresaId: process.env.FOCUS_EMPRESA_ID,
    tenantId: process.env.FOCUS_TENANT_ID,
    cnpj: process.env.FOCUS_CNPJ?.replace(/\D/g, ""),
    provedor: process.env.FOCUS_NFSE_TOKEN ? new FocusNfse(process.env.FOCUS_NFSE_TOKEN, ambienteFiscal) : undefined,
    padraoMunicipalValidado: process.env.FISCAL_PADRAO_MUNICIPAL_VALIDADO === "1",
    producaoLiberada: process.env.FISCAL_PRODUCAO_LIBERADA === "1",
  },
});
export const integracoes = criarModuloIntegracoes({
  coletoresAdicionais: [
    {
      id: "leiloes_caixa",
      nome: "Caixa · radar nacional de leilões",
      grupo: "leiloes",
      async executar(t: string): Promise<number> {
        return (await leiloes.http.radarDiario(t)).importacao.lidos;
      },
    },
    {
      id: "leiloes_uniao",
      nome: "União/SPU · oportunidades públicas",
      grupo: "leiloes",
      async executar(t: string): Promise<number> {
        return (await leiloes.http.radarUniao(t)).importacao.lidos;
      },
    },
    ...(["ibge", "bcb"] as const).map((id) => ({
      id,
      nome: id === "ibge" ? "IBGE · municípios MT" : "Banco Central · referência Selic",
      grupo: "publica" as const,
      async executar(t: string, e: string): Promise<number> {
        const v = await integracoes.verificarPublica(t, e, id, true);
        if (v.estado !== "validada") throw Error("Fonte não validada.");
        return Array.isArray(v.dados) ? v.dados.length : 0;
      },
    })),
  ],
  identidadeAnalise: identidadeAnaliseMercado,
  fontesMercado: [
    {
      id: "acervo",
      nome: "Casa Nova · acervo publicado",
      async coletar(tenant, empresa) {
        return anunciosAcervo(
          await imobiliaria.repositorio.listarImoveis(tenant, empresa, ["publicado"]),
          process.env.SITE_URL_PUBLICA ?? "https://nossacasa.kytto.com.br",
          new Date(),
        );
      },
    },
    fonteCaixaMercado(),
    fonteKcf(),
    fonteOlx(),
    fonteDenilson(),
  ],
  projetarMercado: (tenant, empresa, analises) => projetarMercado(dados.cerebro, tenant, empresa, analises),
  requisitar: requisitadorPublico(process.env.IBGE_GATEWAY_URL),
  prazoConsultaMs: process.env.IBGE_GATEWAY_URL ? 30_000 : 10_000,
  repositorio: registros("integracoes"),
  resolverEmpresa,
  iaConfigurada: temIA,
  pendenciasFiscal: (tenant, empresa) => fiscal.notas.pendencias(tenant, empresa),
  feedValido: async (tenant, chave) => {
    const s = await imobiliaria.repositorio.resolverSite(chave);
    if (!s || s.tenantId !== tenant) return false;
    const xml = await imobiliaria.http.feedVrsync(s.chave, s.tokenFeed ?? undefined);
    return !!xml && xml.includes("ListingDataFeed");
  },
});

export const automacao = montarAutomacao({
  repositorio: registros("automacao"),
  analista: temIA
    ? (tenant, prompt) => ia.cerebro.executar({ tenantId: tenant, tarefa: "copiloto", prompt })
    : undefined,
  resolverEmpresa,
  dados,
  fiscal,
  integracoes,
  imobiliaria,
});
/**
 * Radar de leilões (lista oficial da Caixa + planilhas de leiloeiros). Grava no mesmo Postgres
 * (schema "leiloes") quando a imobiliária usa o banco. O m² de referência e as encomendas vêm do
 * repositório da imobiliária, por aqui, sem um módulo ler as tabelas do outro.
 */
const repositorioLeiloes: RepositorioLeiloes = bancoPostgres
  ? new RepositorioPostgresLeiloes(bancoPostgres)
  : new RepositorioMemoriaLeiloes();
const TIPOS_LEILAO: Record<string, string> = {
  casa: "casa",
  casa_condominio: "casa",
  sobrado: "casa",
  apartamento: "apartamento",
  terreno: "terreno",
  chacara: "rural",
  sitio: "rural",
  fazenda: "rural",
  barracao: "galpao",
  sala_comercial: "comercial",
  predio_comercial: "comercial",
};
async function sitesDoTenant(tenantId: string) {
  return (await Promise.all(dadosIniciais().sites.map((s) => repositorio.resolverSite(s.chave)))).filter(
    (s) => s?.tenantId === tenantId,
  );
}
export const leiloes = criarModuloLeiloes({
  repositorio: repositorioLeiloes,
  async referenciaMercado(tenantId) {
    const grupos = new Map<string, number[]>();
    for (const s of await sitesDoTenant(tenantId)) {
      for (const i of await repositorio.listarImoveis(tenantId, s!.empresaId, ["publicado"])) {
        const area = i.areaConstruida ?? i.areaTerreno;
        const tipo = TIPOS_LEILAO[i.tipo];
        if (!i.precoVenda || !area || !tipo) continue;
        const k = `${i.uf}|${i.cidade.toUpperCase()}|${tipo}`;
        grupos.set(k, [...(grupos.get(k) ?? []), i.precoVenda / area]);
      }
    }
    const ref = new Map<string, { m2: number; amostra: number }>();
    for (const [k, v] of grupos)
      if (v.length >= 5)
        ref.set(k, { m2: Math.round(v.sort((a, b) => a - b)[Math.floor(v.length / 2)]!), amostra: v.length });
    if (!ref.size) return null;
    return (cidade, uf, tipo) => {
      const r = ref.get(`${uf}|${cidade.toUpperCase()}|${tipo}`);
      return r ? { ...r, fonte: "acervo da imobiliária (mediana do m² anunciado)" } : null;
    };
  },
  async encomendas(tenantId) {
    const lista = [];
    for (const s of await sitesDoTenant(tenantId)) {
      for (const l of await repositorio.listarLeads(tenantId, s!.empresaId, { tipo: ["encomenda"] })) {
        if (!l.encomenda || l.status === "perdido" || l.status === "ganho") continue;
        lista.push({
          id: l.id,
          rotulo: `Encomenda ${l.protocolo}`,
          cidades: [l.encomenda.cidade ?? s!.contatos.cidade],
          tipos: (l.encomenda.tipos ?? []).map((t) => TIPOS_LEILAO[t] ?? t),
          precoMax: l.encomenda.precoMax,
          quartosMin: l.encomenda.quartosMin,
        });
      }
    }
    return lista;
  },
});

/**
 * Radar de oportunidades: a comparação com o bairro usa a função pura `indicadoresMercado`
 * sobre o acervo entregue pelo repositório da imobiliária (sem ler tabelas de outro módulo).
 */
const referenciaMercadoAcervo = async (tenant: string, empresa: string) => {
  const imoveis = await imobiliaria.repositorio.listarImoveis(tenant, empresa);
  const indicadores = indicadoresMercado(imoveis);
  const chave = (uf: string, cidade: string, bairro: string, grupo: string) =>
    [uf, cidade, bairro, grupo].map(normalizarTexto).join("|");
  const porBairro = new Map<string, number[]>();
  for (const i of imoveis) {
    const ind = indicadores.get(i.id);
    if (!ind) continue;
    const k = chave(i.uf, i.cidade, i.bairro, ind.grupo);
    porBairro.set(k, [...(porBairro.get(k) ?? []), ind.precoM2]);
  }
  return (c: ConsultaMercado) => {
    const v = [...(porBairro.get(chave(c.uf, c.cidade, c.bairro, c.grupo)) ?? [])].sort((a, b) => a - b);
    if (v.length < 5) return null;
    const m = Math.floor(v.length / 2);
    return { medianaM2: Math.round(v.length % 2 ? v[m]! : (v[m - 1]! + v[m]!) / 2), amostra: v.length };
  };
};
export const oportunidades = criarModuloOportunidades({
  repositorio: bancoGrupo ? new RepositorioOportunidadesPostgres(bancoGrupo) : new RepositorioOportunidadesMemoria(),
  resolverEmpresa,
  referenciaMercado: referenciaMercadoAcervo,
});

/**
 * Ótica: schema `otica` (registro operacional + receita isolada). A empresa ótica do grupo vem de
 * OTICA_EMPRESA_ID; sem ela, um id estável por tenant. Em memória, mostra dados de exemplo identificados.
 */
export const otica = criarModuloOtica({
  repositorio: registros("otica"),
  receitas: bancoGrupo ? new ReceitasPostgres(bancoGrupo) : new ReceitasMemoria(),
  resolverEmpresa: async (tenant) => ({
    id: process.env.OTICA_EMPRESA_ID ?? empresaOticaPadrao(tenant),
    nome: process.env.OTICA_EMPRESA_NOME ?? "Óticas do grupo",
  }),
  exemplo: process.env.NODE_ENV !== "production" && process.env.OTICA_EXEMPLO !== "0",
});

export const construtora = criarModuloConstrutora({
  repositorio: registros("construtora"),
  resolverEmpresa: async (tenant, chave) =>
    (await resolverEmpresa(tenant, chave))
      ? {
          id: process.env.CONSTRUTORA_EMPRESA_ID ?? empresaConstrutoraPadrao(tenant),
          nome: process.env.CONSTRUTORA_EMPRESA_NOME ?? "Construtora do grupo",
        }
      : null,
});

/**
 * Cliente 360: schema `c360` no banco do grupo (GRUPO_REPOSITORIO=postgres); sem ele, memória com
 * dados de exemplo fictícios (C360_EXEMPLO=0 desliga). As empresas vêm dos sites da imobiliária
 * do tenant, da ótica e da construtora (CONSTRUTORA_EMPRESA_ID, ou id estável por tenant).
 */
const empresasDoGrupo = async (tenant: string): Promise<EmpresaGrupo[]> => [
  ...dadosIniciais()
    .sites.filter((s) => s.tenantId === tenant)
    .map((s) => ({ id: s.empresaId, nome: s.marca.nome, tipo: "imobiliaria" as const })),
  {
    id: process.env.OTICA_EMPRESA_ID ?? empresaOticaPadrao(tenant),
    nome: process.env.OTICA_EMPRESA_NOME ?? "Óticas do grupo",
    tipo: "otica",
  },
  {
    id: process.env.CONSTRUTORA_EMPRESA_ID ?? empresaConstrutoraPadrao(tenant),
    nome: process.env.CONSTRUTORA_EMPRESA_NOME ?? "Construtora do grupo",
    tipo: "construtora",
  },
];
export const c360 = criarModuloC360({
  repositorio: bancoGrupo ? new C360Postgres(bancoGrupo) : new C360Memoria(),
  empresas: empresasDoGrupo,
  exemplo: process.env.NODE_ENV !== "production" && process.env.C360_EXEMPLO === "1",
});

/** Módulos habilitados continuam sujeitos à permissão e ao tenant da sessão. */
export const portal = new ServicoPortal(registros("portal"), process.env.NODE_ENV === "production");
export const catalogoModulos = [
  moduloPortal,
  construtora.modulo,
  moduloCore,
  moduloPessoas,
  moduloCrm,
  ia.modulo,
  imobiliaria.modulo,
  dados.modulo,
  fiscal.modulo,
  integracoes.modulo,
  automacao.modulo,
  oportunidades.modulo,
  otica.modulo,
  c360.modulo,
  leiloes.modulo,
];
export const appRouter = router({
  core: moduloCore.router,
  pessoas: moduloPessoas.router,
  crm: moduloCrm.router,
  ia: ia.router,
  imobiliaria: imobiliaria.router,
  dados: dados.router,
  fiscal: fiscal.router,
  integracoes: integracoes.router,
  automacao: automacao.router,
  oportunidades: oportunidades.router,
  construtora: construtora.router,
  otica: otica.router,
  c360: c360.router,
  leiloes: leiloes.router,
});
export type AppRouter = typeof appRouter;

export type { MercadoCredito, ReferenciaCreditoPessoal } from "@plataforma/mod-integracoes";
export type {
  AnaliseCredito,
  AnaliseEmprestimo,
  CobrancaExterna,
  ConexaoBancaria,
  DossieCredito,
  PainelCliente,
  PlanoDossie,
  ResumoPortal,
} from "@plataforma/mod-portal";
