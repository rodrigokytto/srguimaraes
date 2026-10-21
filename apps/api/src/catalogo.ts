import { moduloCore } from "@plataforma/mod-core";
import { moduloCrm } from "@plataforma/mod-crm";
import { conectar } from "@plataforma/db";
import {
  acervoCasaNova,
  criarModuloImobiliaria,
  imoveisDemonstracao,
  RepositorioMemoria,
  RepositorioPostgres,
  siteCasaNova,
  type RepositorioImobiliaria,
} from "@plataforma/mod-imobiliaria";
import { configPorAmbiente, criarModuloIA } from "@plataforma/mod-ia";
import { moduloPessoas } from "@plataforma/mod-pessoas";
import { router } from "@plataforma/modulo-sdk";

/** Cérebro e IA: provedores ligados pelas variáveis de ambiente (ver configPorAmbiente). */
const ia = criarModuloIA(configPorAmbiente());

/**
 * Imobiliária: IMOB_REPOSITORIO=postgres usa o banco (migration em packages/mod-imobiliaria/migrations);
 * sem isso roda em memória com o acervo real da Casa Nova coletado do site atual
 * (IMOB_ACERVO=demonstracao troca pelos 21 imóveis ilustrativos).
 */
function repositorioImobiliaria(): RepositorioImobiliaria {
  if (process.env.IMOB_REPOSITORIO === "postgres") {
    return new RepositorioPostgres(conectar(process.env.DATABASE_URL ?? "postgres://plataforma:plataforma@localhost:5432/plataforma").banco);
  }
  return new RepositorioMemoria({
    sites: [siteCasaNova(process.env.SITE_URL_PUBLICA ?? "http://localhost:5173")],
    imoveis: process.env.IMOB_ACERVO === "demonstracao" ? imoveisDemonstracao() : acervoCasaNova({ fotosBase: process.env.IMOB_FOTOS_BASE }),
  });
}
/** O redator de anúncios usa o Cérebro quando há um provedor de IA ligado (chave no cofre). */
const temIA = configPorAmbiente().provedores.length > 0;
export const imobiliaria = criarModuloImobiliaria({
  repositorio: repositorioImobiliaria(),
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
