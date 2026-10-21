import { moduloCore } from "@plataforma/mod-core";
import { moduloCrm } from "@plataforma/mod-crm";
import { conectar } from "@plataforma/db";
import {
  acervoCasaNova,
  criarModuloImobiliaria,
  imoveisDemonstracao,
  RepositorioArquivo,
  RepositorioMemoria,
  RepositorioPostgres,
  siteCasaNova,
  type RepositorioImobiliaria,
} from "@plataforma/mod-imobiliaria";
import { configPorAmbiente, criarModuloIA } from "@plataforma/mod-ia";
import { moduloPessoas } from "@plataforma/mod-pessoas";
import { armazemGcs } from "./estado.ts";
import { router } from "@plataforma/modulo-sdk";

/** Cérebro e IA: provedores ligados pelas variáveis de ambiente (ver configPorAmbiente). */
const ia = criarModuloIA(configPorAmbiente());

/**
 * Imobiliária: IMOB_REPOSITORIO=postgres usa o banco (migration em packages/mod-imobiliaria/migrations);
 * sem isso roda em memória com o acervo real da Casa Nova coletado do site atual
 * (IMOB_ACERVO=demonstracao troca pelos 21 imóveis ilustrativos).
 */
/** Pool do Postgres quando IMOB_REPOSITORIO=postgres (servidor.ts aplica as migrations e a carga inicial). */
export let conexaoPostgres: import("@plataforma/db").Pool | null = null;

/** Site e acervo iniciais (carga do Postgres vazio e base do modo em memória). */
export function dadosIniciais() {
  return {
    sites: [siteCasaNova(process.env.SITE_URL_PUBLICA ?? "http://localhost:5173")],
    imoveis: process.env.IMOB_ACERVO === "demonstracao" ? imoveisDemonstracao() : acervoCasaNova({ fotosBase: process.env.IMOB_FOTOS_BASE }),
  };
}

function repositorioImobiliaria(): RepositorioImobiliaria {
  if (process.env.IMOB_REPOSITORIO === "postgres") {
    const c = conectar(process.env.DATABASE_URL ?? "postgres://plataforma:plataforma@localhost:5432/plataforma");
    conexaoPostgres = c.pool;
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

/** Todos os módulos que esta build conhece. Quais rodam é decidido por MODULOS_HABILITADOS. */
export const catalogoModulos = [moduloCore, moduloPessoas, moduloCrm, ia.modulo, imobiliaria.modulo];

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
});

export type AppRouter = typeof appRouter;
