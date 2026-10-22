/**
 * Óptica oftálmica: fórmulas fechadas, sem dado pessoal e sem decisão clínica.
 * Servem para conferir uma receita já prescrita, calcular centragem e estimar espessura no balcão.
 * Nada aqui estima grau, diagnostica ou indica a correção: isso é do prescritor.
 */

export interface Olho {
  esferico: number;
  cilindrico: number;
  eixo: number;
  adicao?: number | null;
  dnp?: number | null;
  altura?: number | null;
}

const arred = (v: number, casas = 2) => Math.round(v * 10 ** casas) / 10 ** casas;
/** Arredonda ao passo de 0,25 D, como as lentes são fabricadas. */
export const paraPasso = (v: number) => Math.round(v * 4) / 4;
export const noPasso = (v: number) => Math.abs(v * 4 - Math.round(v * 4)) < 1e-9;

/** Eixo no intervalo 1–180 (0 e 180 são o mesmo meridiano; a receita usa 180). */
export function normalizarEixo(eixo: number): number {
  const e = ((Math.round(eixo) % 180) + 180) % 180;
  return e === 0 ? 180 : e;
}

/** Transposição: troca a forma do cilindro (positivo ⇄ negativo) sem mudar a lente. */
export function transpor(o: Pick<Olho, "esferico" | "cilindrico" | "eixo">) {
  if (o.cilindrico === 0) return { esferico: o.esferico, cilindrico: 0, eixo: normalizarEixo(o.eixo) };
  return {
    esferico: arred(o.esferico + o.cilindrico),
    cilindrico: arred(-o.cilindrico),
    eixo: normalizarEixo(o.eixo + 90),
  };
}

/** Forma de cilindro negativo, a mais usada no Brasil. */
export function formaNegativa(o: Pick<Olho, "esferico" | "cilindrico" | "eixo">) {
  return o.cilindrico > 0
    ? transpor(o)
    : { esferico: o.esferico, cilindrico: o.cilindrico, eixo: normalizarEixo(o.eixo) };
}

/** Equivalente esférico (esférico + cilindro/2), no passo de 0,25 D. */
export function equivalenteEsferico(o: Pick<Olho, "esferico" | "cilindrico">) {
  return { exato: arred(o.esferico + o.cilindrico / 2, 3), noPasso: paraPasso(o.esferico + o.cilindrico / 2) };
}

/** Potência no meridiano θ (graus): F(θ) = E + C·sen²(θ − eixo). */
export function potenciaNoMeridiano(o: Pick<Olho, "esferico" | "cilindrico" | "eixo">, meridiano: number) {
  const rad = ((meridiano - o.eixo) * Math.PI) / 180;
  return arred(o.esferico + o.cilindrico * Math.sin(rad) ** 2, 3);
}

/** Meridianos principais: o mais fraco e o mais forte em valor absoluto. */
export function meridianosPrincipais(o: Pick<Olho, "esferico" | "cilindrico">) {
  const a = o.esferico;
  const b = o.esferico + o.cilindrico;
  return { maisForte: Math.abs(a) >= Math.abs(b) ? a : b, maisFraco: Math.abs(a) >= Math.abs(b) ? b : a };
}

/** Prisma induzido (Prentice): Δ = descentração (cm) × potência (D) no meridiano da descentração. */
export function prismaPrentice(potenciaD: number, descentracaoMm: number) {
  return arred(Math.abs(potenciaD) * (Math.abs(descentracaoMm) / 10), 2);
}

/**
 * Centragem de um olho na armação (sistema boxing): a descentração horizontal é a diferença entre
 * metade da distância entre centros da armação (aro + ponte)/2 e a DNP daquele olho.
 */
export function centragem(p: { aroHorizontalMm: number; ponteMm: number; diagonalMaiorMm: number; dnpMm: number }) {
  const metadeCentros = (p.aroHorizontalMm + p.ponteMm) / 2;
  const descentracao = arred(metadeCentros - p.dnpMm, 1);
  // Diâmetro mínimo do bloco: maior diagonal + 2 × descentração + 2 mm de margem de corte.
  const diametroMinimo = Math.ceil(p.diagonalMaiorMm + 2 * Math.abs(descentracao) + 2);
  return { descentracaoMm: descentracao, diametroMinimoMm: diametroMinimo };
}

export const INDICES = [
  { indice: 1.5, nome: "Resina 1,50", espessuraMinima: 2.0 },
  { indice: 1.53, nome: "Trivex 1,53", espessuraMinima: 1.5 },
  { indice: 1.59, nome: "Policarbonato 1,59", espessuraMinima: 1.5 },
  { indice: 1.6, nome: "Alto índice 1,60", espessuraMinima: 1.5 },
  { indice: 1.67, nome: "Alto índice 1,67", espessuraMinima: 1.2 },
  { indice: 1.74, nome: "Alto índice 1,74", espessuraMinima: 1.2 },
] as const;

/**
 * Espessura estimada pela aproximação da sagita (y² · |F| / (2000 · (n − 1))), com y = semidiâmetro útil.
 * Lente negativa: centro mínimo e borda grossa. Lente positiva: borda mínima de 1 mm e centro grosso.
 * É uma estimativa de balcão para comparar materiais, não o cálculo do laboratório.
 */
export function espessuraEstimada(p: {
  potenciaD: number;
  semidiametroMm: number;
  indice: number;
  espessuraMinima: number;
}) {
  const sagita = (p.semidiametroMm ** 2 * Math.abs(p.potenciaD)) / (2000 * (p.indice - 1));
  if (p.potenciaD < 0) return { centroMm: p.espessuraMinima, bordaMm: arred(p.espessuraMinima + sagita, 1) };
  return { centroMm: arred(1 + sagita, 1), bordaMm: 1 };
}

/** Espessura por material para um olho, usando o meridiano mais forte e o semidiâmetro com descentração. */
export function compararMateriais(
  o: Pick<Olho, "esferico" | "cilindrico">,
  diagonalMaiorMm: number,
  descentracaoMm: number,
) {
  const { maisForte } = meridianosPrincipais(o);
  const semidiametro = diagonalMaiorMm / 2 + Math.abs(descentracaoMm);
  return INDICES.map((m) => ({
    ...m,
    ...espessuraEstimada({
      potenciaD: maisForte,
      semidiametroMm: semidiametro,
      indice: m.indice,
      espessuraMinima: m.espessuraMinima,
    }),
  }));
}

export type TipoLente = "monofocal" | "multifocal";
/** Adição em qualquer olho indica lente para perto/progressiva: exige altura de montagem. */
export function tipoDeLente(od: Pick<Olho, "adicao">, oe: Pick<Olho, "adicao">): TipoLente {
  return (od.adicao ?? 0) > 0 || (oe.adicao ?? 0) > 0 ? "multifocal" : "monofocal";
}

export interface AlertaReceita {
  campo: string;
  nivel: "atencao" | "bloqueio";
  texto: string;
}

/** Conferências de digitação e de coerência. Não julgam a prescrição: só apontam o que precisa ser revisto. */
export function conferirReceita(r: {
  olhoDireito: Olho;
  olhoEsquerdo: Olho;
  dataExame?: string | null;
  validade?: string | null;
  hoje?: string;
}): AlertaReceita[] {
  const alertas: AlertaReceita[] = [];
  const olhos = [
    ["OD", r.olhoDireito],
    ["OE", r.olhoEsquerdo],
  ] as const;
  for (const [nome, o] of olhos) {
    for (const [campo, v] of [
      ["esférico", o.esferico],
      ["cilíndrico", o.cilindrico],
      ["adição", o.adicao ?? 0],
    ] as const)
      if (!noPasso(v))
        alertas.push({
          campo: `${nome} ${campo}`,
          nivel: "bloqueio",
          texto: `${nome}: ${campo} fora do passo de 0,25 D.`,
        });
    if (o.eixo < 0 || o.eixo > 180 || !Number.isInteger(o.eixo))
      alertas.push({
        campo: `${nome} eixo`,
        nivel: "bloqueio",
        texto: `${nome}: eixo precisa ser inteiro entre 0 e 180.`,
      });
    if (o.cilindrico !== 0 && (o.eixo === 0 || o.eixo === null))
      alertas.push({
        campo: `${nome} eixo`,
        nivel: "atencao",
        texto: `${nome}: cilíndrico sem eixo informado — confira na receita.`,
      });
    if (o.cilindrico > 0) {
      const t = transpor(o);
      alertas.push({
        campo: `${nome} cilíndrico`,
        nivel: "atencao",
        texto: `${nome}: cilíndrico positivo. Em forma negativa: ${fmt(t.esferico)} ${fmt(t.cilindrico)} × ${t.eixo}°.`,
      });
    }
    if (Math.abs(o.esferico) > 10 || Math.abs(o.cilindrico) > 4)
      alertas.push({
        campo: `${nome} grau`,
        nivel: "atencao",
        texto: `${nome}: grau alto — confira com a receita original antes do pedido.`,
      });
  }
  const adOd = r.olhoDireito.adicao ?? 0;
  const adOe = r.olhoEsquerdo.adicao ?? 0;
  if (adOd !== adOe)
    alertas.push({ campo: "adição", nivel: "atencao", texto: "Adição diferente entre os olhos: confira, é incomum." });
  if (tipoDeLente(r.olhoDireito, r.olhoEsquerdo) === "multifocal")
    for (const [nome, o] of olhos)
      if (!o.altura)
        alertas.push({
          campo: `${nome} altura`,
          nivel: "atencao",
          texto: `${nome}: lente com adição pede altura de montagem, medida na loja.`,
        });
  const dnpOd = r.olhoDireito.dnp ?? null;
  const dnpOe = r.olhoEsquerdo.dnp ?? null;
  if (dnpOd !== null && dnpOe !== null) {
    const total = dnpOd + dnpOe;
    if (total < 50 || total > 80)
      alertas.push({
        campo: "DNP",
        nivel: "atencao",
        texto: `Distância pupilar total de ${arred(total, 1)} mm: fora do comum (50–80 mm).`,
      });
    if (Math.abs(dnpOd - dnpOe) > 3)
      alertas.push({ campo: "DNP", nivel: "atencao", texto: "DNP muito diferente entre os olhos: confira a medida." });
  }
  const anis = Math.abs(equivalenteEsferico(r.olhoDireito).exato - equivalenteEsferico(r.olhoEsquerdo).exato);
  if (anis >= 2)
    alertas.push({
      campo: "grau",
      nivel: "atencao",
      texto: `Diferença de ${arred(anis, 2)} D entre os olhos: confira antes de enviar ao laboratório.`,
    });
  if (r.dataExame && r.hoje && r.dataExame > r.hoje)
    alertas.push({ campo: "data do exame", nivel: "bloqueio", texto: "A data do exame está no futuro." });
  if (r.validade && r.hoje && r.validade < r.hoje)
    alertas.push({
      campo: "validade",
      nivel: "atencao",
      texto: "Receita vencida: oriente o cliente a renovar com o profissional.",
    });
  return alertas;
}

export function fmt(v: number) {
  if (v === 0) return "0,00";
  return `${v > 0 ? "+" : "−"}${Math.abs(v).toFixed(2).replace(".", ",")}`;
}
