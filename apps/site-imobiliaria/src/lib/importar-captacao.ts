import type { api } from "./api";

type Captacao = NonNullable<Parameters<typeof api.crm.fichas.salvar.mutate>[0]["dados"]["captacao"]>;
const normalizar = (s: string) =>
  s
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .trim()
    .toLowerCase()
    .replace(/\s+/g, " ");
/** Reconhece a disposição dos dois checklists da equipe antes de ler os rótulos. */
export function separarChecklistCaptacao(texto: string) {
  if (!/CHECKLIST IMOVEL PARA (?:LOCACAO|VENDA)/i.test(normalizar(texto))) return texto;
  const linhas: string[] = [];
  let conjuge = false;
  for (const original of texto.split(/\r?\n|\f/)) {
    const linha = original
      .replace(/[☐☑]/g, "")
      .replace(/^\s*Condom[íi]nio\s+Valor/i, "Valor do condomínio")
      .trim();
    if (/^autorizacao para (?:venda|aluguel|locacao) de imovel/.test(normalizar(linha))) break;
    if (/^nome (?:do )?conjuge\s*:/i.test(normalizar(linha))) conjuge = true;
    if (/^(?:energisa|samae|condominio|4\s*-|2\s*-)/i.test(normalizar(linha))) conjuge = false;
    const cabecalho = linha.match(/^FOTO\s+.*?\s+CHAVE\s+(.+?)\s+DATA\s+(.+?)\s+C[ÓO]DIGO SITE\s*:\s*(.*)$/i);
    if (cabecalho) {
      linhas.push(`Chave: ${cabecalho[1]}`, `Data da captação: ${cabecalho[2]}`, `Código site: ${cabecalho[3]}`);
      continue;
    }
    const partes = linha.split(/\s+(?:e\s+)?(?=(?:CPF|RG|Estado Civil|Contato|Valor)\s*:)/i);
    for (const parte of partes) {
      const item = parte
        .replace(/^Qualifica[çc][ãa]o\s*\(profiss[ãa]o\)/i, "Profissão")
        .replace(
          /^Comprovante de resid[êe]ncia, endere[çc]o/i,
          conjuge ? "Residência do cônjuge" : "Endereço do proprietário",
        )
        .replace(/^(Energisa|Samae)\s+N[º°o]?\s*UC/i, "UC $1")
        .replace(/^Bairro\s*:/i, "Bairro do proprietário:")
        .replace(/^Refer[êe]ncia\s*:/i, "Referência do proprietário:");
      linhas.push(conjuge ? item.replace(/^(CPF|RG|Profissão|Contato)\s*:/i, "$1 do cônjuge:") : item);
    }
  }
  return linhas.join("\n");
}
// Somente dados declarados. Nunca importa banco, situação documental, aceite ou revisão.
const textos = {
  codigoImovel: [200, "código site", "código do imóvel"],
  chaves: [200, "chave", "chaves"],
  bairroProprietario: [200, "bairro do proprietário"],
  referenciaProprietario: [200, "referência do proprietário", "referência da residência"],
  bairroImovel: [200, "bairro do imóvel"],
  referenciaImovel: [200, "referência do imóvel"],
  enderecoProprietario: [500, "endereço do proprietário"],
  enderecoPrivado: [500, "endereço do imóvel"],
  conjugeResidencia: [500, "residência do cônjuge", "endereço do cônjuge"],
  descricaoImovel: [4000, "descrição", "descrição do imóvel"],
  propostaTexto: [2000, "proposta", "proposta e condições"],
  captadorId: [200, "captador", "captador responsável"],
  negociacaoInterna: [1000, "observações da negociação", "negociação interna"],
  situacaoImovel: [1000, "situação interna do imóvel"],
  condominioForma: [500, "forma de cobrança do condomínio"],
  iptuForma: [500, "forma de cobrança do iptu"],
  pintura: [500, "condições de pintura", "forma de cobrança da pintura"],
  condicoesRemuneracao: [1000, "condições negociadas de remuneração"],
} as const;
const numeros = {
  valorPretendido: [1e9, "valor", "valor pretendido", "valor do aluguel"],
  condominio: [1e9, "condomínio", "valor do condomínio"],
  iptuAnual: [1e9, "iptu anual"],
  areaTerreno: [1e9, "terreno m2", "terreno m²", "área do terreno"],
  areaConstruida: [1e9, "benfeitoria (construção) m2", "benfeitoria (construção) m²", "área construída"],
  comissaoVendaPct: [100, "comissão de venda (%)"],
  primeiroAluguelPct: [100, "remuneração do primeiro aluguel (%)"],
  administracaoPct: [100, "administração mensal (%)"],
  renovacaoPct: [100, "renovação contratual (%)"],
} as const;
export function extrairCaptacaoComplementar(texto: string, captacaoJson?: Record<string, unknown>) {
  const campos: Partial<Captacao> = {},
    evidencias: { campo: string; trecho: string }[] = [];
  const registrar = (campo: keyof Captacao, v: string | number, trecho: string) => {
    Object.assign(campos, { [campo]: v });
    evidencias.push({ campo: `captacao.${campo}`, trecho: trecho.slice(0, 200) });
  };
  const json = texto.trim().startsWith("{");
  const entradas: [string, unknown][] = json
    ? Object.entries(captacaoJson ?? {})
    : texto.split(/\r?\n/).flatMap((linha) => {
        const i = linha.indexOf(":");
        return i >= 0 ? [[normalizar(linha.slice(0, i)), linha.slice(i + 1).trim()] as [string, unknown]] : [];
      });
  const modelo = /CHECKLIST IMOVEL PARA (?:LOCACAO|VENDA)/i.test(normalizar(texto));
  for (const [rotulo, bruto] of entradas) {
    if (rotulo === (json ? "dataCaptacao" : "data da captacao") && typeof bruto === "string") {
      const br = bruto.replace(/\s/g, "").match(/^(\d{2})\/(\d{2})\/(\d{4})$/);
      const iso = br ? `${br[3]}-${br[2]}-${br[1]}` : bruto;
      const data = new Date(iso);
      if (/^\d{4}-\d{2}-\d{2}$/.test(iso) && Number.isFinite(data.valueOf()) && data.toISOString().slice(0, 10) === iso)
        registrar("dataCaptacao", iso, `${rotulo}: ${bruto}`);
    }
    for (const [campo, [limite, ...aliases]] of Object.entries(textos)) {
      if (!(json ? campo === rotulo : aliases.some((a) => normalizar(String(a)) === rotulo))) continue;
      if (typeof bruto !== "string") continue;
      const v = bruto.replace(/[_☐]+/g, "").trim();
      // Outro rótulo na mesma linha é ambíguo: não o transformar em valor.
      if (v && v.length <= Number(limite) && (json || !v.includes(":")))
        registrar(campo as keyof Captacao, v, `${rotulo}: ${v}`);
    }
    for (const [campo, [limite, ...aliases]] of Object.entries(numeros)) {
      if (!(json ? campo === rotulo : aliases.some((a) => normalizar(String(a)) === rotulo))) continue;
      // "Valor" isolado só significa preço da captação no modelo identificado.
      if (!json && rotulo === "valor" && !modelo) continue;
      const s = typeof bruto === "string" ? bruto.replace(/R\$|m²|m2|%|\s/g, "") : "";
      const n = json
        ? bruto
        : /^(?:\d+|\d{1,3}(?:\.\d{3})+)(?:,\d{1,2})?$/.test(s)
          ? Number(s.replace(/\./g, "").replace(",", "."))
          : undefined;
      if (typeof n === "number" && Number.isFinite(n) && n >= 0 && n <= Number(limite))
        registrar(campo as keyof Captacao, n, `${rotulo}: ${bruto}`);
    }
  }
  return { campos, evidencias };
}
