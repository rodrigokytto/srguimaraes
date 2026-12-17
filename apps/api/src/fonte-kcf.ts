import type { AnuncioMercado, FonteMercado } from "@plataforma/mod-integracoes";
import { classificarTipoMercado } from "./radar-mercado.ts";

const ORIGEM = "https://www.kcfimobiliaria.com.br";
const entidades: Record<string, string> = {
  aacute: "á",
  eacute: "é",
  iacute: "í",
  oacute: "ó",
  uacute: "ú",
  acirc: "â",
  ecirc: "ê",
  ocirc: "ô",
  atilde: "ã",
  otilde: "õ",
  ccedil: "ç",
  Aacute: "Á",
  Eacute: "É",
  Iacute: "Í",
  Oacute: "Ó",
  Uacute: "Ú",
  Acirc: "Â",
  Ecirc: "Ê",
  Ocirc: "Ô",
  Atilde: "Ã",
  Otilde: "Õ",
  Ccedil: "Ç",
  quot: '"',
  apos: "'",
};
const texto = (s: string) =>
  s
    .replace(/&([a-z]+);/gi, (original, chave) => entidades[chave] ?? original)
    .replace(/<[^>]*>/g, " ")
    .replace(/&nbsp;/gi, " ")
    .replace(/&sup2;/gi, "²")
    .replace(/&amp;/g, "&")
    .replace(/&#(\d+);/g, (_, n) => String.fromCharCode(Number(n)))
    .replace(/\s+/g, " ")
    .trim();
const numero = (s: string) => Number(s.replace(/\./g, "").replace(",", "."));
export function lerPaginaKcf(html: string, agora: Date) {
  const paginas = Number(/Página\s+\d+\s+de\s+(\d+)/i.exec(texto(html))?.[1]);
  if (!paginas || !html.includes('class="imovelcard"')) throw Error("Contrato público alterado.");
  const itens: AnuncioMercado[] = [];
  for (const bloco of html.split(/<div\s+class="imovelcard"/i).slice(1)) {
    const campo = (classe: string) =>
      texto(new RegExp(`class="${classe}"[^>]*>([\\s\\S]*?)<\\/(?:h2|p)>`, "i").exec(bloco)?.[1] ?? "");
    const caminho = /data-link="(\/imovel\/\d+\/[a-z0-9-]+)"/i.exec(bloco)?.[1];
    const local = /^(.*),\s*(.*?)\s*\/\s*(MT)$/i.exec(campo("imovelcard__info__local"));
    const ref = /Ref:\s*(\S+)\s*-\s*(.+)/i.exec(campo("imovelcard__info__ref"));
    const precoTexto = campo("imovelcard__valor__valor"),
      preco = /R\$\s*([\d.,]+)/.exec(precoTexto);
    const operacao = campo("imovelcard__info__tag");
    if (!caminho || !local || !ref || !preco || !/^(Venda|Locação)$/i.test(operacao)) continue;
    let area: number | null = null,
      baseArea: AnuncioMercado["baseArea"] = null;
    const t = classificarTipoMercado(ref[2]!);
    const contagens: Partial<Record<"quartos" | "suites" | "banheiros" | "vagas", number>> = {};
    for (const f of bloco.matchAll(/class="imovelcard__info__feature"[^>]*>([\s\S]*?)<\/div>/gi)) {
      const limpo = texto(f[1]!);
      // "2 Dormitórios", "1 Suíte", "1 Banheiro", "2 Vagas": só o que o cartão mostra.
      const conta = /^(\d{1,2})\s*(Dormit|Quarto|Su[ií]te|Banheiro|Vaga)/i.exec(limpo);
      if (conta) {
        const n = Number(conta[1]),
          rotulo = conta[2]!.toLowerCase();
        const campo = /dormit|quarto/.test(rotulo)
          ? "quartos"
          : /su/.test(rotulo)
            ? "suites"
            : /banheiro/.test(rotulo)
              ? "banheiros"
              : "vagas";
        contagens[campo] ??= n;
        continue;
      }
      const medida = /([\d.,]+)\s*m²\s*(Construído|Privativa|Terreno)/i.exec(limpo);
      if (medida) {
        const base = /constru/i.test(medida[2]!)
          ? "construida"
          : /privativa/i.test(medida[2]!)
            ? "privativa"
            : "terreno";
        if (t === "terreno" || t === "rural" ? base === "terreno" : base !== "terreno") {
          area ??= numero(medida[1]!);
          baseArea ??= base;
        }
      }
    }
    itens.push({
      id: ref[1]!,
      fonte: "kcf",
      referencia: ref[1]!,
      titulo: `${ref[2]} · ${local[1]}`.slice(0, 160),
      url: `${ORIGEM}${caminho}`,
      cidade: local[2]!,
      uf: "MT",
      bairro: local[1]!,
      tipo: t,
      operacao: /venda/i.test(operacao) ? "venda" : "locacao",
      preco: numero(preco[1]!),
      area,
      baseArea,
      observadoEm: agora.toISOString(),
      ...(t === "terreno" || t === "rural" ? {} : contagens),
    });
  }
  return { itens, paginas };
}
export function fonteKcf(requisitar: typeof fetch = fetch): FonteMercado {
  const ler = async (caminho: string) => {
    const r = await requisitar(`${ORIGEM}${caminho}`, {
      headers: { accept: "text/html,text/plain", "user-agent": "GuimaraesRadar/1.0" },
      redirect: "error",
      signal: AbortSignal.timeout(7000),
    });
    if (!r.ok || !r.body) throw Error("Fonte indisponível.");
    const leitor = r.body.getReader();
    let tamanho = 0;
    const partes: Uint8Array[] = [];
    try {
      while (true) {
        const v = await leitor.read();
        if (v.done) break;
        tamanho += v.value.length;
        if (tamanho > 1_000_000) {
          await leitor.cancel();
          throw Error("Resposta excede limite.");
        }
        partes.push(v.value);
      }
    } finally {
      leitor.releaseLock();
    }
    const bytes = Buffer.concat(partes);
    return /iso-8859|windows-1252/i.test(r.headers.get("content-type") ?? "") ||
      /charset=iso-8859/i.test(new TextDecoder().decode(bytes.subarray(0, 2000)))
      ? new TextDecoder("windows-1252").decode(bytes)
      : new TextDecoder().decode(bytes);
  };
  return {
    id: "kcf",
    nome: "KCF · anúncios públicos (até 30 páginas/dia)",
    async coletar() {
      const regras = (await ler("/robots.txt")).replace(/\\r\\n/g, "\n");
      // Conservador: qualquer proibição aplicável ao caminho impede coleta; falha na leitura também.
      if (
        [...regras.matchAll(/^\s*Disallow:\s*(\S*)/gim)].some(
          (m) => !!m[1] && (m[1] === "/" || "/imovel/".startsWith(m[1]!) || m[1]!.includes("*")),
        )
      )
        throw Error("Coleta não permitida pela fonte.");
      const agora = new Date(),
        primeira = lerPaginaKcf(await ler("/imovel/"), agora),
        itens = [...primeira.itens];
      // Recusa exceder a cobertura suportada em vez de tratar uma amostra parcial como lista completa.
      if (primeira.paginas > 30) throw Error("Fonte excede limite de cobertura.");
      for (let pagina = 2; pagina <= primeira.paginas; pagina++) {
        const r = lerPaginaKcf(await ler(`/imovel/?pag=${pagina}`), agora);
        itens.push(...r.itens);
      }
      return [...new Map(itens.map((i) => [i.referencia, i])).values()];
    },
  };
}
