/**
 * Minutas da Imobiliária: modelo de contrato montado por regra, revisão de redação assistida por IA e conferência
 * do texto final pelos guardrails antes de liberar. Funções puras (as rotas ficam em imobiliaria-operacao.ts).
 *
 * LGPD: o modelo recebe só os dados do negócio. Os nomes das partes vão como marcadores ([LOCADOR], [LOCATARIO]…)
 * e são colocados de volta no servidor, depois da conferência.
 */
import { z } from "zod";
import { extrairJson } from "./ia-onda33.ts";

export const dadosMinuta = z.object({
  tipoMinuta: z.enum(["locacao_residencial", "locacao_comercial", "compra_venda", "administracao", "exclusividade"]),
  locadorOuVendedor: z.string().trim().min(3).max(120),
  locatarioOuComprador: z.string().trim().min(3).max(120),
  imovelCodigo: z.string().trim().min(1).max(40),
  valorPrincipal: z.number().positive(),
  garantiasLocaticias: z
    .array(z.enum(["fiador", "caucao", "seguro_fianca", "titulo_capitalizacao"]))
    .max(4)
    .default([]),
  estadoCivilVendedor: z.string().trim().max(40).optional(),
  regimeSeparacaoAbsoluta: z.boolean().default(false),
  outorgaConjugalPresente: z.boolean().optional(),
  multaRescisoriaMeses: z.number().min(0).max(24).optional(),
  prazoMeses: z.number().int().min(1).max(600).optional(),
  /** Pedido do funil a que a minuta pertence: liga a verificação ao Guardião PLD. */
  leadId: z.string().uuid().optional(),
});
export type DadosMinuta = z.infer<typeof dadosMinuta>;

export interface ClausulaMinuta {
  numero: number;
  titulo: string;
  texto: string;
  /** Cláusula exigida pelos guardrails: a IA pode reescrever, mas não remover nem esvaziar o conteúdo-chave. */
  obrigatoria: boolean;
  /** Trechos que precisam continuar no texto (valor, marcadores das partes, outorga, PLD). */
  exige: string[];
}

const NOMES_TIPO: Record<DadosMinuta["tipoMinuta"], string> = {
  locacao_residencial: "CONTRATO DE LOCAÇÃO RESIDENCIAL",
  locacao_comercial: "CONTRATO DE LOCAÇÃO NÃO RESIDENCIAL",
  compra_venda: "INSTRUMENTO PARTICULAR DE PROMESSA DE COMPRA E VENDA",
  administracao: "CONTRATO DE ADMINISTRAÇÃO DE IMÓVEL",
  exclusividade: "AUTORIZAÇÃO DE VENDA COM EXCLUSIVIDADE",
};
const GARANTIAS: Record<string, string> = {
  fiador: "fiança",
  caucao: "caução",
  seguro_fianca: "seguro-fiança",
  titulo_capitalizacao: "título de capitalização",
};

const valorPorExtenso = (v: number) =>
  v.toLocaleString("pt-BR", { style: "currency", currency: "BRL", minimumFractionDigits: 2 });

const papeis = (tipo: DadosMinuta["tipoMinuta"]) =>
  tipo.startsWith("locacao")
    ? { a: "LOCADOR", b: "LOCATARIO" }
    : tipo === "compra_venda"
      ? { a: "VENDEDOR", b: "COMPRADOR" }
      : { a: "PROPRIETARIO", b: "IMOBILIARIA" };

export const exigeOutorga = (d: DadosMinuta) =>
  d.tipoMinuta === "compra_venda" && /casad/i.test(d.estadoCivilVendedor ?? "") && !d.regimeSeparacaoAbsoluta;

/** Modelo de contrato da plataforma, preenchido só com os dados do negócio (partes como marcadores). */
export function montarMinutaBase(d: DadosMinuta): { titulo: string; clausulas: ClausulaMinuta[] } {
  const p = papeis(d.tipoMinuta);
  const A = `[${p.a}]`;
  const B = `[${p.b}]`;
  const valor = valorPorExtenso(d.valorPrincipal);
  const locacao = d.tipoMinuta.startsWith("locacao");
  const c: Omit<ClausulaMinuta, "numero">[] = [
    {
      titulo: "Das partes",
      texto: `São partes deste instrumento ${A}, doravante ${p.a}, e ${B}, doravante ${p.b}, qualificados no quadro-resumo.`,
      obrigatoria: true,
      exige: [A, B],
    },
    {
      titulo: "Do objeto",
      texto: `O objeto deste instrumento é o imóvel de código ${d.imovelCodigo}, descrito na matrícula indicada no quadro-resumo.`,
      obrigatoria: true,
      exige: [d.imovelCodigo],
    },
    {
      titulo: locacao ? "Do aluguel" : d.tipoMinuta === "compra_venda" ? "Do preço" : "Do valor de referência",
      texto: locacao
        ? `O aluguel mensal é de ${valor}, pago até o dia de vencimento indicado no quadro-resumo.`
        : `O valor do negócio é de ${valor}, nas condições de pagamento do quadro-resumo.`,
      obrigatoria: true,
      exige: [valor],
    },
  ];
  if (locacao) {
    if (d.prazoMeses)
      c.push({
        titulo: "Do prazo",
        texto: `A locação vigora por ${d.prazoMeses} meses a contar da entrega das chaves.`,
        obrigatoria: false,
        exige: [],
      });
    if (d.garantiasLocaticias.length > 0)
      c.push({
        titulo: "Da garantia",
        texto: `Em garantia, o ${p.b} oferece ${d.garantiasLocaticias.map((g) => GARANTIAS[g]).join(" e ")} (Lei 8.245/1991, art. 37).`,
        obrigatoria: true,
        exige: [],
      });
    c.push({
      titulo: "Da rescisão antecipada",
      texto: `Na devolução antes do prazo, a multa de ${d.multaRescisoriaMeses ?? 3} aluguel(éis) será proporcional ao tempo restante (Lei 8.245/1991, art. 4º).`,
      obrigatoria: true,
      exige: ["proporcional"],
    });
  }
  if (exigeOutorga(d))
    c.push({
      titulo: "Da outorga conjugal",
      texto: `Comparece o cônjuge do ${p.a}, que dá sua outorga a esta alienação (Código Civil, art. 1.647, I).`,
      obrigatoria: true,
      exige: ["outorga"],
    });
  if (d.tipoMinuta === "compra_venda")
    c.push({
      titulo: "Da origem dos recursos",
      texto: `O ${p.b} declara a origem lícita dos recursos, ciente das comunicações ao COAF previstas na Lei 9.613/1998.`,
      obrigatoria: true,
      exige: ["origem"],
    });
  c.push({
    titulo: "Do foro",
    texto: "Fica eleito o foro da comarca de situação do imóvel.",
    obrigatoria: true,
    exige: ["foro"],
  });
  return { titulo: NOMES_TIPO[d.tipoMinuta], clausulas: c.map((x, i) => ({ ...x, numero: i + 1 })) };
}

/** Instrução ao modelo: propor ajustes de redação só sobre as cláusulas e os dados do negócio (sem nomes). */
export function promptRevisaoMinuta(d: DadosMinuta, base: { titulo: string; clausulas: ClausulaMinuta[] }): string {
  const negocio = {
    tipo: d.tipoMinuta,
    imovelCodigo: d.imovelCodigo,
    valorPrincipal: d.valorPrincipal,
    garantias: d.garantiasLocaticias,
    prazoMeses: d.prazoMeses ?? null,
    multaRescisoriaMeses: d.multaRescisoriaMeses ?? null,
    outorgaConjugalExigida: exigeOutorga(d),
  };
  return [
    "Você revisa a redação de uma minuta de contrato imobiliário brasileiro.",
    "Proponha ajustes de clareza e técnica jurídica nas cláusulas abaixo, sem mudar valores, prazos, partes nem o imóvel.",
    "Não invente fatos, nomes, valores ou cláusulas novas. Mantenha os marcadores entre colchetes exatamente como estão.",
    'Responda só JSON: {"clausulas":[{"numero":1,"texto":"..."}],"justificativas":["..."]}.',
    `Dados do negócio: ${JSON.stringify(negocio)}`,
    `Minuta (${base.titulo}): ${JSON.stringify(base.clausulas.map(({ numero, titulo, texto }) => ({ numero, titulo, texto })))}`,
  ].join("\n");
}

/**
 * Aplica a revisão do modelo: só troca o texto de cláusulas existentes e só quando o novo texto mantém os trechos
 * exigidos. Devolve as cláusulas finais, quantas foram ajustadas e as recusadas (com o motivo).
 */
export function aplicarRevisaoIa(
  base: ClausulaMinuta[],
  respostaModelo: string,
): { clausulas: ClausulaMinuta[]; ajustadas: number; recusadas: string[]; justificativas: string[] } | null {
  const r = extrairJson<{ clausulas?: { numero?: number; texto?: string }[]; justificativas?: unknown[] }>(
    respostaModelo,
  );
  if (!r || !Array.isArray(r.clausulas)) return null;
  const recusadas: string[] = [];
  let ajustadas = 0;
  const clausulas = base.map((c) => {
    // Resposta do modelo é entrada não confiável: ignora itens que não são objeto.
    const proposta = r.clausulas!.find((x) => typeof x === "object" && x !== null && x.numero === c.numero);
    const texto = typeof proposta?.texto === "string" ? proposta.texto.trim() : "";
    if (!texto || texto === c.texto) return c;
    const faltando = c.exige.filter((t) => !texto.toLowerCase().includes(t.toLowerCase()));
    if (texto.length > 2000 || faltando.length > 0) {
      recusadas.push(
        `Cláusula ${c.numero}: ${faltando.length ? `perderia ${faltando.join(", ")}` : "texto longo demais"}`,
      );
      return c;
    }
    ajustadas++;
    return { ...c, texto };
  });
  const justificativas = (Array.isArray(r.justificativas) ? r.justificativas : [])
    .filter((j): j is string => typeof j === "string")
    .slice(0, 10);
  return { clausulas, ajustadas, recusadas, justificativas };
}

/** Conferência do texto final: cláusulas obrigatórias presentes e com o conteúdo-chave. */
export function conferirTextoMinuta(d: DadosMinuta, clausulas: ClausulaMinuta[]): string[] {
  const esperado = montarMinutaBase(d).clausulas.filter((c) => c.obrigatoria);
  const problemas: string[] = [];
  for (const e of esperado) {
    const c = clausulas.find((x) => x.titulo === e.titulo);
    if (!c) {
      problemas.push(`Falta a cláusula "${e.titulo}".`);
      continue;
    }
    const faltando = e.exige.filter((t) => !c.texto.toLowerCase().includes(t.toLowerCase()));
    if (faltando.length) problemas.push(`Cláusula "${e.titulo}" sem: ${faltando.join(", ")}.`);
  }
  return problemas;
}

/** Texto final com os nomes das partes de volta no lugar dos marcadores. */
export function textoFinalMinuta(d: DadosMinuta, titulo: string, clausulas: ClausulaMinuta[]): string {
  const p = papeis(d.tipoMinuta);
  const corpo = clausulas
    .map((c) => `CLÁUSULA ${c.numero}ª - ${c.titulo.toUpperCase()}\n${c.texto}`)
    .join("\n\n")
    // Uma passada só: o nome de uma parte nunca é reprocessado como marcador da outra.
    .replace(new RegExp(`\\[(${p.a}|${p.b})\\]`, "g"), (_m, papel: string) =>
      papel === p.a ? d.locadorOuVendedor : d.locatarioOuComprador,
    );
  return `${titulo}\n\n${corpo}\n`;
}
