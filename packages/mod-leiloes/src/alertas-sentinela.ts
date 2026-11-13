import { createHash } from "node:crypto";
import type { AnuncioMercado } from "./anuncio-mercado.ts";
import { type PontoOferta, sinaisOferta } from "./sinais-oferta.ts";

type AlertaSentinela = {
  id: string;
  tipo: "novo" | "queda" | "alta";
  anuncioId: string;
  titulo: string;
  fonte: string;
  url: string;
  cidade: string;
  bairro: string;
  em: string;
  anteriorEm: string | null;
  anterior: number | null;
  atual: number;
  variacaoPct: number | null;
};
/** Deriva eventos somente das observações persistidas; não cria ofertas nem dispara coleta. */
export function alertasSentinela(
  anuncios: (AnuncioMercado & { primeiraVezEm: string; historico: PontoOferta[] })[],
  bases: Map<string, string>,
  agora: Date,
  dias: number,
) {
  const resultado = new Map<string, AlertaSentinela>();
  const naJanela = (em: string) =>
    Number.isFinite(Date.parse(em)) && Date.parse(em) <= +agora && Date.parse(em) >= +agora - dias * 86400000;
  for (const a of anuncios) {
    if (a.fonte === "acervo" || a.operacao === "leilao") continue;
    const incluir = (
      evento: Omit<AlertaSentinela, "id" | "anuncioId" | "titulo" | "fonte" | "url" | "cidade" | "bairro">,
    ) => {
      const id = createHash("sha256")
        .update(JSON.stringify([a.fonte, a.referencia, a.operacao, evento]))
        .digest("hex");
      resultado.set(id, {
        ...evento,
        id,
        anuncioId: a.id,
        titulo: a.titulo,
        fonte: a.fonte,
        url: a.url,
        cidade: a.cidade,
        bairro: a.bairro,
      });
    };
    const inicio = bases.get(a.fonte);
    // Carga inicial não significa anúncio novo no mercado; ausência de base não permite inferir novidade.
    const primeira = [...a.historico]
      .filter((p) => Date.parse(p.em) <= Date.parse(a.primeiraVezEm) && Number.isFinite(p.preco) && p.preco > 0)
      .sort((x, y) => Date.parse(x.em) - Date.parse(y.em))[0];
    if (inicio && primeira && Date.parse(a.primeiraVezEm) > Date.parse(inicio) && naJanela(a.primeiraVezEm))
      incluir({
        tipo: "novo",
        em: a.primeiraVezEm,
        anteriorEm: null,
        anterior: null,
        atual: primeira.preco,
        variacaoPct: null,
      });
    const pontos = [...a.historico].sort((x, y) => Date.parse(x.em) - Date.parse(y.em));
    for (let i = 1; i < pontos.length; i++) {
      const atual = pontos[i]!;
      if (!naJanela(atual.em)) continue;
      const m = sinaisOferta(
        { preco: atual.preco, primeiraVezEm: a.primeiraVezEm, historico: [pontos[i - 1]!, atual] },
        agora,
      ).mudanca;
      if (m && m.atual !== m.anterior)
        incluir({
          tipo: m.atual < m.anterior ? "queda" : "alta",
          em: m.atualEm,
          anteriorEm: m.anteriorEm,
          anterior: m.anterior,
          atual: m.atual,
          variacaoPct: m.variacaoPct,
        });
    }
  }
  return [...resultado.values()].sort((a, b) => Date.parse(b.em) - Date.parse(a.em) || a.id.localeCompare(b.id));
}
