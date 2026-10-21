import { moduloCore } from "@plataforma/mod-core";
import { moduloCrm } from "@plataforma/mod-crm";
import { moduloPessoas } from "@plataforma/mod-pessoas";
import { router } from "@plataforma/modulo-sdk";

/** Todos os módulos que esta build conhece. Quais rodam é decidido por MODULOS_HABILITADOS. */
export const catalogoModulos = [moduloCore, moduloPessoas, moduloCrm];

/**
 * Router completo, tipado para o front. Módulos desabilitados continuam no tipo
 * mas são bloqueados em tempo de execução (ver servidor.ts).
 */
export const appRouter = router({
  core: moduloCore.router,
  pessoas: moduloPessoas.router,
  crm: moduloCrm.router,
});

export type AppRouter = typeof appRouter;
