import { conectar } from "@plataforma/db";
import { moduloCore } from "@plataforma/mod-core";
import { moduloCrm } from "@plataforma/mod-crm";
import { configPorAmbiente, criarModuloIA } from "@plataforma/mod-ia";
import {
  acervoCasaNova,
  criarModuloImobiliaria,
  imoveisDemonstracao,
  RepositorioArquivo,
  type RepositorioImobiliaria,
  RepositorioMemoria,
  RepositorioPostgres,
  siteCasaNova,
} from "@plataforma/mod-imobiliaria";
import {
  criarModuloLeiloes,
  type RepositorioLeiloes,
  RepositorioMemoriaLeiloes,
  RepositorioPostgresLeiloes,
} from "@plataforma/mod-leiloes";
import { moduloPessoas } from "@plataforma/mod-pessoas";
import { router } from "@plataforma/modulo-sdk";
import { armazemGcs } from "./estado.ts";

/** Cérebro e IA: provedores ligados pelas variáveis de ambiente (ver configPorAmbiente). */
const ia = criarModuloIA(configPorAmbiente());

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

/** O redator de anúncios usa o Cérebro quando há um provedor de IA ligado (chave no cofre). */
const temIA = configPorAmbiente().provedores.length > 0;
export const imobiliaria = criarModuloImobiliaria({
  repositorio,
  redigir: temIA
    ? async (tenantId, prompt) => (await ia.cerebro.executar({ tenantId, tarefa: "redacao_anuncio", prompt })).texto
    : undefined,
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

/** Todos os módulos que esta build conhece. Quais rodam é decidido por MODULOS_HABILITADOS. */
export const catalogoModulos = [moduloCore, moduloPessoas, moduloCrm, ia.modulo, imobiliaria.modulo, leiloes.modulo];

/**
 * Router completo, tipado para o front. Módulos desabilitados continuam no tipo
 * mas são bloqueados em tempo de execução (ver servidor.ts).
 */
export const appRouter = router({
  core: moduloCore.router,
  pessoas: moduloPessoas.router,
  crm: moduloCrm.router,
  ia: ia.modulo.router,
  imobiliaria: imobiliaria.router,
  leiloes: leiloes.router,
});

export type AppRouter = typeof appRouter;
