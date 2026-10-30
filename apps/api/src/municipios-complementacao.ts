import { FONTES_PUBLICAS } from "@plataforma/mod-integracoes";
import type { CatalogoMunicipios, FonteMunicipios } from "@plataforma/mod-pessoas";
import { z } from "zod";

const formato = z
  .array(z.object({ id: z.number().int().min(5100000).max(5199999), nome: z.string().trim().min(1).max(200) }))
  .min(1)
  .max(1000);

/** Um catálogo público para todos, sem enviar buscas ou atributos de pessoas ao provedor. */
export function criarFonteMunicipiosComplementacao(
  requisitar: typeof fetch = fetch,
  agora = () => new Date(),
): FonteMunicipios {
  let cache: CatalogoMunicipios | null = null;
  let expira = 0,
    tentarApos = 0;
  let pendente: Promise<CatalogoMunicipios> | undefined;
  const carregar = async () => {
    try {
      const r = await requisitar(FONTES_PUBLICAS.ibge.url, {
        signal: AbortSignal.timeout(10_000),
        redirect: "error",
        headers: { accept: "application/json" },
      });
      if (!r.ok || !r.body) throw Error();
      const leitor = r.body.getReader();
      const partes: Uint8Array[] = [];
      let tamanho = 0;
      try {
        while (true) {
          const p = await leitor.read();
          if (p.done) break;
          tamanho += p.value.length;
          if (tamanho > 1_000_000) {
            await leitor.cancel();
            throw Error();
          }
          partes.push(p.value);
        }
      } finally {
        leitor.releaseLock();
      }
      const municipios = formato.parse(JSON.parse(new TextDecoder().decode(Buffer.concat(partes))));
      if (new Set(municipios.map((m) => m.id)).size !== municipios.length) throw Error();
      cache = {
        municipios: municipios.map((m) => ({ ...m, uf: "MT" })),
        coletadoEm: agora().toISOString(),
        url: FONTES_PUBLICAS.ibge.url,
      };
      expira = agora().getTime() + 86_400_000;
      return cache;
    } catch {
      tentarApos = agora().getTime() + 60_000;
      throw Error("Catálogo IBGE indisponível. Os cadastros foram preservados.");
    } finally {
      pendente = undefined;
    }
  };
  return async () => {
    if (cache && agora().getTime() < expira) return structuredClone(cache);
    if (agora().getTime() < tentarApos) throw Error("Catálogo IBGE indisponível. Tente mais tarde.");
    pendente ??= carregar();
    return structuredClone(await pendente);
  };
}
