const moeda0 = new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL", maximumFractionDigits: 0 });
const moeda2 = new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" });
const numero = new Intl.NumberFormat("pt-BR");

export const reais = (v: number, centavos = false) => (centavos ? moeda2 : moeda0).format(v);
export const num = (v: number) => numero.format(v);

/** "R$ 1,38 mi", "R$ 720 mil" — para chips e filtros. */
export function reaisCurto(v: number): string {
  if (v >= 1_000_000) return `R$ ${(v / 1_000_000).toLocaleString("pt-BR", { maximumFractionDigits: 2 })} mi`;
  if (v >= 1000) return `R$ ${Math.round(v / 1000)} mil`;
  return reais(v);
}

export const TIPOS: Record<string, string> = {
  casa: "Casa",
  casa_condominio: "Casa em condomínio",
  sobrado: "Sobrado",
  apartamento: "Apartamento",
  kitnet: "Kitnet",
  terreno: "Terreno",
  chacara: "Chácara",
  sitio: "Sítio",
  fazenda: "Fazenda",
  sala_comercial: "Sala comercial",
  barracao: "Barracão",
  predio_comercial: "Prédio comercial",
  outro: "Outro",
};

export interface PrecoExibido {
  rotulo: string;
  valor: string;
  extra: string | null;
}

/** Preços do card e do detalhe: venda, aluguel ou os dois; zero vira "sob consulta". */
interface Precificavel {
  finalidades: readonly string[];
  precoVenda?: number | null;
  precoAluguel?: number | null;
  valorCondominio?: number | null;
}

export function precos(i: Precificavel, finalidade?: string): PrecoExibido[] {
  const lista: PrecoExibido[] = [];
  const cond = i.valorCondominio ? `Condomínio ${reais(i.valorCondominio)}` : null;
  const venda = i.finalidades.includes("venda") && finalidade !== "aluguel";
  const aluguel = i.finalidades.includes("aluguel") && finalidade !== "venda";
  if (venda)
    lista.push({
      rotulo: "Venda",
      valor: i.precoVenda ? reais(i.precoVenda) : "Sob consulta",
      extra: aluguel ? null : cond,
    });
  if (aluguel)
    lista.push({
      rotulo: "Aluguel",
      valor: i.precoAluguel ? `${reais(i.precoAluguel)}/mês` : "Sob consulta",
      extra: cond,
    });
  return lista;
}

export function area(i: { areaConstruida?: number | null; areaTerreno?: number | null }): string | null {
  if (i.areaConstruida) return `${num(i.areaConstruida)} m²`;
  if (i.areaTerreno) return i.areaTerreno >= 10_000 ? `${num(i.areaTerreno / 10_000)} ha` : `${num(i.areaTerreno)} m²`;
  return null;
}

/** +5565900000001 → (65) 90000-0001 */
export function telefone(e164: string | null | undefined): string {
  if (!e164) return "";
  const d = e164.replace(/\D/g, "").replace(/^55/, "");
  if (d.length === 11) return `(${d.slice(0, 2)}) ${d.slice(2, 7)}-${d.slice(7)}`;
  if (d.length === 10) return `(${d.slice(0, 2)}) ${d.slice(2, 6)}-${d.slice(6)}`;
  return e164;
}

export function linkWhatsApp(e164: string | null | undefined, texto: string): string | null {
  if (!e164) return null;
  return `https://wa.me/${e164.replace(/\D/g, "")}?text=${encodeURIComponent(texto)}`;
}

export function dataCurta(iso: string | Date): string {
  return new Date(iso).toLocaleDateString("pt-BR", { day: "2-digit", month: "short" });
}

export function haQuanto(iso: string | Date | null): string {
  if (!iso) return "";
  const dias = Math.floor((Date.now() - new Date(iso).getTime()) / 86_400_000);
  if (dias <= 0) return "hoje";
  if (dias === 1) return "ontem";
  if (dias < 30) return `há ${dias} dias`;
  const meses = Math.floor(dias / 30);
  return meses === 1 ? "há 1 mês" : `há ${meses} meses`;
}
