import type { EmpresaPublica } from "@plataforma/mod-pessoas";
import { z } from "zod";

const BASE = "https://brasilapi.com.br/api/cnpj/v1/";
const formato = z.object({
  cnpj: z.string(),
  razao_social: z.string().max(300),
  nome_fantasia: z.string().max(300).nullish(),
  descricao_situacao_cadastral: z.string().max(80).nullish(),
  data_inicio_atividade: z.string().max(20).nullish(),
  cnae_fiscal_descricao: z.string().max(300).nullish(),
  porte: z.string().max(80).nullish(),
  municipio: z.string().max(120).nullish(),
  uf: z.string().max(2).nullish(),
});

/**
 * Dados cadastrais públicos de um CNPJ que a própria pessoa já informou ao grupo (Receita Federal via BrasilAPI).
 * Só a empresa: o quadro de sócios não é lido nem guardado. Nunca consulta por nome ou CPF.
 */
export function criarConsultaCnpjPublico(requisitar: typeof fetch = fetch, agora = () => Date.now()) {
  const cache = new Map<string, { expira: number; valor: EmpresaPublica | null }>();
  return async (cnpj: string): Promise<EmpresaPublica | null> => {
    if (!/^[0-9A-Z]{12}[0-9]{2}$/i.test(cnpj)) return null;
    const guardado = cache.get(cnpj);
    if (guardado && guardado.expira > agora()) return structuredClone(guardado.valor);
    let valor: EmpresaPublica | null = null;
    try {
      const r = await requisitar(`${BASE}${cnpj}`, {
        signal: AbortSignal.timeout(6000),
        redirect: "error",
        headers: { accept: "application/json" },
      });
      if (r.ok) {
        if (!r.body) throw new Error("Resposta vazia.");
        const leitor = r.body.getReader();
        const partes: Uint8Array[] = [];
        let tamanho = 0;
        try {
          while (true) {
            const { value, done } = await leitor.read();
            if (done) break;
            tamanho += value.byteLength;
            if (tamanho > 200_000) {
              await leitor.cancel();
              throw new Error("Resposta acima do limite.");
            }
            partes.push(value);
          }
        } finally {
          leitor.releaseLock();
        }
        const texto = Buffer.concat(partes).toString("utf8");
        if (texto.length <= 200_000) {
          const d = formato.parse(JSON.parse(texto));
          if (d.cnpj.replace(/\D/g, "") !== cnpj) throw new Error("Resposta incompatível.");
          valor = {
            cnpj,
            razaoSocial: d.razao_social,
            nomeFantasia: d.nome_fantasia || null,
            situacao: d.descricao_situacao_cadastral ?? null,
            abertura: d.data_inicio_atividade ?? null,
            atividade: d.cnae_fiscal_descricao ?? null,
            porte: d.porte ?? null,
            municipio: d.municipio ?? null,
            uf: d.uf ?? null,
            fonte: "Receita Federal · CNPJ (BrasilAPI)",
            url: `https://brasilapi.com.br/docs#tag/CNPJ`,
          };
        }
      }
    } catch {
      valor = null;
    }
    cache.set(cnpj, { expira: agora() + (valor ? 86_400_000 : 600_000), valor });
    if (cache.size > 500) cache.delete(cache.keys().next().value!);
    return structuredClone(valor);
  };
}
