import { z } from "zod";

const dinheiro = z.number().int().min(0).max(10_000_000_000);
export const tributacaoProposta = z
  .object({
    situacao: z.enum(["incluidos", "acrescidos", "nao_informado"]),
    valorCentavos: dinheiro.optional(),
  })
  .strict()
  .refine(
    (v) => v.situacao !== "acrescidos" || v.valorCentavos !== undefined,
    "Informe o valor dos impostos acrescidos.",
  );
const origem = { pagina: z.number().int().min(1).max(100), trecho: z.string().trim().min(3).max(1800) };
export const camposItensProposta = {
  itens: z
    .array(
      z
        .object({
          descricao: z.string().trim().min(2).max(500),
          quantidade: z.number().positive().max(1_000_000).optional(),
          unidade: z.string().trim().min(1).max(20).optional(),
          marca: z.string().trim().min(1).max(120).optional(),
          precoUnitarioCentavos: dinheiro.optional(),
          tributacao: tributacaoProposta.optional(),
          ...origem,
        })
        .strict(),
    )
    .max(50)
    .optional(),
  pagamento: z
    .object({ texto: z.string().trim().min(3).max(500), ...origem })
    .strict()
    .optional(),
};
const esquema = z.object(camposItensProposta).strict();
type Extraidos = z.infer<typeof esquema>;
const normal = (s: string) =>
  s
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/\s+/g, " ")
    .trim();
const numeros = (s: string) =>
  [...s.matchAll(/\d+(?:\.\d{3})*(?:,\d+)?/g)].map((m) => Number(m[0].replaceAll(".", "").replace(",", ".")));
export function interpretarItens(entrada: unknown): Extraidos {
  const r = esquema.parse(entrada);
  for (const i of r.itens ?? []) {
    const trecho = normal(i.trecho);
    for (const texto of [i.descricao, i.unidade, i.marca])
      if (texto && !trecho.includes(normal(texto))) throw Error("Atributo do item ausente no trecho.");
    if (i.quantidade !== undefined && !numeros(trecho).includes(i.quantidade)) throw Error("Quantidade sem evidência.");
    for (const valor of [i.precoUnitarioCentavos, i.tributacao?.valorCentavos])
      if (
        valor !== undefined &&
        (!/r\$|\bbrl\b/.test(trecho) ||
          /us\$|\busd\b|\beur\b|€/.test(trecho) ||
          !Array.from(trecho.matchAll(/(?:r\$|\bbrl)\s*(\d+(?:\.\d{3})*(?:,\d{1,2})?)(?![\d,])/g), (m) =>
            Math.round(Number(m[1]!.replaceAll(".", "").replace(",", ".")) * 100),
          ).includes(valor))
      )
        throw Error("Valor do item sem evidência em reais.");
    if (i.tributacao && i.tributacao.situacao !== "nao_informado") {
      if (!/imposto|tributo|icms|ipi|iss|pis|cofins/.test(trecho)) throw Error("Tributo sem evidência.");
      if (
        i.tributacao.situacao === "incluidos" &&
        (!/inclus|incluid/.test(trecho) || /nao inclus|nao incluid/.test(trecho))
      )
        throw Error("Inclusão de tributo não confirmada.");
      if (i.tributacao.situacao === "acrescidos" && !/acrescid|por fora|nao inclus|nao incluid/.test(trecho))
        throw Error("Acréscimo de tributo não confirmado.");
    }
  }
  if (
    r.pagamento &&
    (!normal(r.pagamento.trecho).includes(normal(r.pagamento.texto)) ||
      !/pagamento|pagto|condic/.test(normal(r.pagamento.trecho)))
  )
    throw Error("Pagamento sem trecho correspondente.");
  return r;
}
type Oferta = {
  precoUnitarioCentavos: number;
  marca: string;
  quantidade?: number;
  unidade?: string;
  tributacao?: z.infer<typeof tributacaoProposta>;
};
type Solicitado = { descricao: string; quantidade: number; unidade: string };
type Documento = Extraidos & {
  nome: string;
  hash: string;
  vinculosItens?: { itemDocumento: number; itemSolicitado: number }[];
};
export function confrontarItens(
  solicitados: Solicitado[],
  proposta: { itens: Oferta[]; pagamento: string },
  documentos: Documento[],
) {
  const divergencias: string[] = [],
    pendencias: string[] = [];
  const extraidos = documentos.flatMap((d) =>
    (d.itens ?? []).map((i, indice) => {
      const vinculo = d.vinculosItens?.find((v) => v.itemDocumento === indice);
      const iguais = solicitados.flatMap((s, n) => (normal(s.descricao) === normal(i.descricao) ? [n] : []));
      const item = vinculo?.itemSolicitado ?? (iguais.length === 1 ? iguais[0]! : -1);
      if (item < 0 || item >= solicitados.length)
        pendencias.push(`Item “${i.descricao}” de ${d.nome}: associação à solicitação pendente`);
      return { ...i, item, arquivo: d.nome, hash: d.hash };
    }),
  );
  const itens = solicitados.map((s, n) => {
    const oferta = proposta.itens[n];
    const evidencias = extraidos.filter((i) => i.item === n);
    const problemas: string[] = [],
      faltas: string[] = [];
    if (!oferta) faltas.push("oferta ausente");
    else {
      if (oferta.quantidade === undefined) faltas.push("quantidade não declarada no cadastro");
      if (oferta.unidade === undefined) faltas.push("unidade não declarada no cadastro");
      if ((oferta.quantidade ?? s.quantidade) !== s.quantidade)
        problemas.push("quantidade ofertada diferente da solicitada");
      if (normal(oferta.unidade ?? s.unidade) !== normal(s.unidade))
        problemas.push("unidade ofertada diferente da solicitada; sem conversão automática");
      if (!oferta.tributacao || oferta.tributacao.situacao === "nao_informado")
        faltas.push("impostos não declarados no cadastro");
      if (!evidencias.length) faltas.push("item sem evidência documental associada");
      for (const campo of ["quantidade", "unidade", "marca", "precoUnitarioCentavos", "tributacao"] as const) {
        if (!evidencias.some((i) => i[campo] !== undefined))
          faltas.push(
            `${campo === "precoUnitarioCentavos" ? "preço unitário" : campo === "tributacao" ? "impostos" : campo}: não identificado no documento`,
          );
      }
      for (const i of evidencias) {
        if (i.quantidade !== undefined && i.quantidade !== (oferta.quantidade ?? s.quantidade))
          problemas.push("quantidade diferente do documento");
        if (i.unidade && normal(i.unidade) !== normal(oferta.unidade ?? s.unidade))
          problemas.push("unidade diferente do documento");
        if (i.marca && normal(i.marca) !== normal(oferta.marca))
          problemas.push("marca/especificação diferente do documento");
        if (i.precoUnitarioCentavos !== undefined && i.precoUnitarioCentavos !== oferta.precoUnitarioCentavos)
          problemas.push("preço unitário diferente do documento");
        if (i.tributacao && oferta.tributacao) {
          if (i.tributacao.situacao === "nao_informado")
            faltas.push("situação dos impostos não identificada no documento");
          else if (
            oferta.tributacao.situacao !== "nao_informado" &&
            (i.tributacao.situacao !== oferta.tributacao.situacao ||
              (i.tributacao.valorCentavos !== undefined &&
                oferta.tributacao.valorCentavos !== undefined &&
                i.tributacao.valorCentavos !== oferta.tributacao.valorCentavos))
          )
            problemas.push("impostos diferentes do documento");
          if (i.tributacao.valorCentavos !== undefined && oferta.tributacao.valorCentavos === undefined)
            faltas.push("valor dos impostos não declarado no cadastro");
        }
      }
    }
    divergencias.push(...problemas.map((p) => `Item ${n + 1}: ${p}`));
    pendencias.push(...faltas.map((p) => `Item ${n + 1}: ${p}`));
    return {
      indice: n,
      solicitado: s,
      oferta,
      evidencias,
      divergencias: [...new Set(problemas)],
      pendencias: [...new Set(faltas)],
    };
  });
  const pagamentos = documentos.flatMap((d) =>
    d.pagamento ? [{ ...d.pagamento, arquivo: d.nome, hash: d.hash }] : [],
  );
  if (!pagamentos.length) pendencias.push("Condições de pagamento sem evidência documental");
  if (pagamentos.some((p) => normal(p.texto) !== normal(proposta.pagamento)))
    divergencias.push("Condições de pagamento diferentes do cadastro; revisar texto e condições com o fornecedor");
  return {
    itens,
    pagamento: { cadastrado: proposta.pagamento, evidencias: pagamentos },
    divergencias: [...new Set(divergencias)],
    pendencias: [...new Set(pendencias)],
  };
}
