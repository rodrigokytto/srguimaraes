import { z } from "zod";
import { ErroConstrutora } from "./tipos.ts";

const texto = z.string().trim().min(1).max(160);
const dataCivil = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/)
  .refine((d) => {
    const t = new Date(`${d}T12:00:00Z`);
    return Number.isFinite(t.getTime()) && t.toISOString().slice(0, 10) === d;
  }, "Data de calendário inválida.");
const cep = z.string().regex(/^\d{8}$/);
const unidade = z.enum(["un", "kg", "m", "m2", "m3", "l"]);
const pagamento = z.enum(["avista", "30_dias"]);
const quantidade = z
  .number()
  .min(0.001)
  .max(1_000_000)
  .refine((n) => Math.abs(n * 1000 - Math.round(n * 1000)) < 0.000001, "Use até três casas decimais.");
const dinheiro = z.number().int().nonnegative().max(100_000_000_000);
const demandaMaterial = z
  .object({
    referenciaTecnica: texto,
    marca: texto.default(""),
    modelo: texto.default(""),
    unidade,
    quantidade,
    destinoCep: cep,
    necessariaEm: dataCivil,
    condicaoPagamento: pagamento,
    politicaMarca: z.enum(["sem_marca", "marcas_homologadas", "marca_obrigatoria"]).optional(),
    marcasHomologadas: z.array(z.string().trim().max(100)).max(30).optional(),
    ncm: z.string().trim().max(20).optional(),
    cest: z.string().trim().max(20).optional(),
    cfop: z.string().trim().max(10).optional(),
    detalhesFiscais: z.record(z.string(), z.unknown()).optional(),
  })
  .strict();
const cotacaoMaterial = z
  .object({
    id: z.string().regex(/^[a-zA-Z0-9_-]{1,60}$/),
    fornecedor: texto,
    cidadeOrigem: texto,
    referenciaTecnica: texto,
    marca: texto,
    modelo: texto,
    unidade,
    conteudoEmbalagem: quantidade,
    minimoEmbalagens: z.number().int().min(1).max(1_000_000),
    precoEmbalagemCentavos: dinheiro.refine((n) => n > 0, "Preço de compra precisa ser positivo."),
    freteCentavos: dinheiro.nullable(),
    descargaCentavos: dinheiro.nullable(),
    adicionaisCentavos: dinheiro.nullable(),
    descontoCentavos: dinheiro,
    custosConfirmados: z.boolean(),
    estoqueEmbalagens: z.number().int().nonnegative().max(1_000_000_000).nullable(),
    entregaEm: dataCivil.nullable(),
    prazoConfirmado: z.boolean(),
    cotadaEm: dataCivil,
    validaAte: dataCivil,
    destinoCep: cep,
    condicaoPagamento: pagamento,
    evidencia: texto,
    natureza: z.literal("cotacao_fornecedor"),
  })
  .strict();
export const entradaCompararSuprimentos = z
  .object({ demanda: demandaMaterial, cotacoes: z.array(cotacaoMaterial).min(1).max(50) })
  .strict()
  .refine(
    (d) => new Set(d.cotacoes.map((c) => c.id)).size === d.cotacoes.length,
    "Identificadores de cotação repetidos.",
  );
export type DemandaMaterial = z.infer<typeof demandaMaterial>;
export type CotacaoMaterial = z.infer<typeof cotacaoMaterial>;
const chave = (s: string) => s.normalize("NFC").toLocaleLowerCase("pt-BR").trim();

/** Compara cotações informadas: sem coletar, persistir, comprar ou atribuir preço pelo LLM. */
export function compararSuprimentos(bruto: z.input<typeof entradaCompararSuprimentos>, agora: Date) {
  const { demanda: d, cotacoes } = entradaCompararSuprimentos.parse(bruto);
  const hoje = new Intl.DateTimeFormat("en-CA", {
    timeZone: "America/Cuiaba",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(agora);
  if (d.necessariaEm < hoje) throw new ErroConstrutora("A necessidade não pode estar no passado.");
  const requerida = Math.round(d.quantidade * 1000);
  const resultados = cotacoes.map((c) => {
    const motivos: string[] = [];
    if (chave(c.referenciaTecnica) !== chave(d.referenciaTecnica)) {
      motivos.push("Referência técnica diferente; equivalência não aprovada.");
    }
    if (d.politicaMarca === "sem_marca") {
      // Compra sem marca específica: aceita qualquer marca ou similar ABNT
    } else if (d.politicaMarca === "marcas_homologadas" && d.marcasHomologadas && d.marcasHomologadas.length > 0) {
      const homologadas = d.marcasHomologadas.map(chave);
      if (!homologadas.includes(chave(c.marca))) {
        motivos.push(
          `Marca "${c.marca}" não homologada para este material. Marcas autorizadas: ${d.marcasHomologadas.join(", ")}.`,
        );
      }
    } else {
      if (d.marca && chave(c.marca) !== chave(d.marca))
        motivos.push("Referência técnica, marca ou modelo diferentes; equivalência não aprovada.");
      else if (d.modelo && chave(c.modelo) !== chave(d.modelo))
        motivos.push("Referência técnica, marca ou modelo diferentes; equivalência não aprovada.");
    }
    if (c.unidade !== d.unidade) motivos.push("Unidade base diferente; conversão técnica não informada.");
    if (c.destinoCep !== d.destinoCep) motivos.push("Cotação para outro CEP; frete e entrega não comparáveis.");
    if (c.condicaoPagamento !== d.condicaoPagamento) motivos.push("Condição de pagamento diferente da demanda.");
    if (c.cotadaEm > hoje || c.validaAte < hoje || c.validaAte < c.cotadaEm)
      motivos.push("Cotação futura, vencida ou com validade inconsistente.");
    const porEmbalagem = Math.round(c.conteudoEmbalagem * 1000);
    const embalagens = Math.max(c.minimoEmbalagens, Math.ceil(requerida / porEmbalagem));
    if (c.estoqueEmbalagens === null || c.estoqueEmbalagens < embalagens)
      motivos.push("Estoque não confirmado ou insuficiente para o lote.");
    if (!c.prazoConfirmado || !c.entregaEm) motivos.push("Prazo de entrega não confirmado na cotação.");
    else if (c.entregaEm > d.necessariaEm || c.entregaEm < hoje || c.entregaEm < c.cotadaEm)
      motivos.push("Entrega fora da janela necessária ou data inconsistente.");
    const extras = [c.freteCentavos, c.descargaCentavos, c.adicionaisCentavos];
    const custosCompletos = c.custosConfirmados && extras.every((v) => v !== null);
    if (!custosCompletos)
      motivos.push("Custos de frete, descarga ou adicionais não confirmados; desconhecido não é zero.");
    const produto = BigInt(embalagens) * BigInt(c.precoEmbalagemCentavos);
    const total = produto + extras.reduce<bigint>((s, v) => s + BigInt(v ?? 0), 0n) - BigInt(c.descontoCentavos);
    const seguro = total >= 0n && total <= 100_000_000_000n;
    if (!seguro) motivos.push("Desconto excede o lote ou custo excede o limite da simulação.");
    return {
      id: c.id,
      fornecedor: c.fornecedor,
      cidadeOrigem: c.cidadeOrigem,
      marca: c.marca,
      modelo: c.modelo,
      embalagens,
      quantidadeComprada: (embalagens * porEmbalagem) / 1000,
      excedente: (embalagens * porEmbalagem - requerida) / 1000,
      totalEntregueCentavos: custosCompletos && seguro ? Number(total) : null,
      entregaEm: c.entregaEm,
      evidencia: c.evidencia,
      motivos,
    };
  });
  return {
    demanda: d,
    calculadoEm: agora.toISOString(),
    natureza: "simulacao_cotacoes_informadas" as const,
    elegiveis: resultados
      .filter((r) => !r.motivos.length)
      .sort(
        (a, b) =>
          (a.totalEntregueCentavos ?? Infinity) - (b.totalEntregueCentavos ?? Infinity) || a.id.localeCompare(b.id),
      ),
    pendentes: resultados.filter((r) => r.motivos.length),
    aviso:
      "Comparação de cotações informadas pela equipe, não conexão automática com fornecedores. Não reserva estoque nem compra. Frete e adicionais devem cobrir o lote inteiro, sem duplicar tributos já inclusos.",
  };
}

export { type ColetaFonteSuprimentos, type FonteSuprimentos, resultadoFonteSuprimentos } from "./fontes-suprimentos.ts";
