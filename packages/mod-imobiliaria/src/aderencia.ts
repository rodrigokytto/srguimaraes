import { normalizarTexto, precoReferencia } from "./regras.ts";
import { type Finalidade, type Imovel, TIPOS_IMOVEL, type TipoImovel } from "./tipos.ts";

/**
 * Aderência de um imóvel ao perfil de busca de um cliente, explicável item a item. Finalidade, tipo e cidade
 * eliminam; o resto pontua, com tolerância (um quarto a menos, até 10% acima do teto) e o motivo de cada desconto.
 * Usado nos dois sentidos: cliente → imóveis do acervo e imóvel novo → clientes com perfil compatível.
 */
export interface CriteriosAderencia {
  finalidade?: Finalidade | undefined;
  tipos?: TipoImovel[] | undefined;
  cidade?: string | undefined;
  bairros?: string[] | undefined;
  precoMin?: number | undefined;
  precoMax?: number | undefined;
  quartosMin?: number | undefined;
  suitesMin?: number | undefined;
  vagasMin?: number | undefined;
  areaMin?: number | undefined;
  aceitaFinanciamento?: boolean | undefined;
  mcmv?: boolean | undefined;
  caracteristicas?: string[] | undefined;
}

export interface Aderencia {
  /** 0 a 100. */
  pontos: number;
  eliminado: boolean;
  atende: string[];
  atencao: string[];
}

type ImovelAderencia = Pick<
  Imovel,
  | "finalidades"
  | "tipo"
  | "cidade"
  | "bairro"
  | "precoVenda"
  | "precoAluguel"
  | "quartos"
  | "suites"
  | "vagas"
  | "areaConstruida"
  | "areaTerreno"
  | "aceitaFinanciamento"
  | "mcmv"
  | "caracteristicas"
>;

const reais = (v: number) =>
  v.toLocaleString("pt-BR", { style: "currency", currency: "BRL", maximumFractionDigits: 0 });
const plural = (n: number, um: string, varios: string) => `${n} ${n === 1 ? um : varios}`;

export function aderencia(imovel: ImovelAderencia, c: CriteriosAderencia): Aderencia {
  const atende: string[] = [];
  const atencao: string[] = [];
  const eliminar = (motivo: string): Aderencia => ({ pontos: 0, eliminado: true, atende: [], atencao: [motivo] });

  if (c.finalidade && !imovel.finalidades.includes(c.finalidade))
    return eliminar(c.finalidade === "venda" ? "Não está à venda" : "Não está para aluguel");
  if (c.tipos?.length && !c.tipos.includes(imovel.tipo))
    return eliminar(`É ${TIPOS_IMOVEL[imovel.tipo].nome.toLowerCase()}, fora dos tipos procurados`);
  if (c.cidade && normalizarTexto(c.cidade) !== normalizarTexto(imovel.cidade))
    return eliminar(`Fica em ${imovel.cidade}`);

  let ganho = 0;
  let possivel = 0;
  const pesar = (peso: number, fracao: number) => {
    possivel += peso;
    ganho += peso * Math.max(0, Math.min(1, fracao));
  };

  if (c.precoMin !== undefined || c.precoMax !== undefined) {
    const preco = precoReferencia(imovel, c.finalidade);
    if (preco === null) {
      pesar(30, 0);
      atencao.push("Sem preço informado no anúncio");
    } else if (c.precoMax !== undefined && preco > c.precoMax) {
      const acima = (preco - c.precoMax) / c.precoMax;
      if (acima <= 0.1) {
        pesar(30, 0.5);
        atencao.push(`${reais(preco - c.precoMax)} acima do teto (${Math.round(acima * 100)}%)`);
      } else {
        pesar(30, 0);
        atencao.push(`${Math.round(acima * 100)}% acima do teto de ${reais(c.precoMax)}`);
      }
    } else {
      pesar(30, 1);
      atende.push(`Preço de ${reais(preco)} dentro da faixa`);
      if (c.precoMin !== undefined && preco < c.precoMin) atencao.push("Abaixo do valor mínimo informado");
    }
  }
  if (c.bairros?.length) {
    const desejados = c.bairros.map(normalizarTexto);
    if (desejados.includes(normalizarTexto(imovel.bairro))) {
      pesar(20, 1);
      atende.push(`No bairro desejado (${imovel.bairro})`);
    } else {
      pesar(20, 0);
      atencao.push(`Fora dos bairros desejados (${imovel.bairro})`);
    }
  }
  const minimo = (peso: number, tem: number, quer: number | undefined, um: string, varios: string) => {
    if (!quer) return;
    if (tem >= quer) {
      pesar(peso, 1);
      atende.push(`${plural(tem, um, varios)}`);
    } else if (tem === quer - 1) {
      pesar(peso, 0.5);
      atencao.push(`${plural(tem, um, varios)}, pediu ${quer}`);
    } else {
      pesar(peso, 0);
      atencao.push(`Só ${plural(tem, um, varios)}, pediu ${quer}`);
    }
  };
  minimo(15, imovel.quartos, c.quartosMin, "quarto", "quartos");
  minimo(5, imovel.suites, c.suitesMin, "suíte", "suítes");
  minimo(5, imovel.vagas, c.vagasMin, "vaga", "vagas");
  if (c.areaMin) {
    const area = imovel.areaConstruida ?? imovel.areaTerreno ?? 0;
    if (area >= c.areaMin) {
      pesar(10, 1);
      atende.push(`${area} m²`);
    } else if (area >= c.areaMin * 0.9) {
      pesar(10, 0.5);
      atencao.push(`${area} m², um pouco abaixo de ${c.areaMin} m²`);
    } else {
      pesar(10, 0);
      atencao.push(`${area || "Sem"} m², pediu ${c.areaMin} m²`);
    }
  }
  if (c.aceitaFinanciamento) {
    pesar(5, imovel.aceitaFinanciamento ? 1 : 0);
    (imovel.aceitaFinanciamento ? atende : atencao).push(
      imovel.aceitaFinanciamento ? "Aceita financiamento" : "Não aceita financiamento",
    );
  }
  if (c.mcmv) {
    pesar(5, imovel.mcmv ? 1 : 0);
    (imovel.mcmv ? atende : atencao).push(imovel.mcmv ? "Enquadra no Minha Casa Minha Vida" : "Fora do MCMV");
  }
  if (c.caracteristicas?.length) {
    const tem = new Set(imovel.caracteristicas.map(normalizarTexto));
    const faltam = c.caracteristicas.filter((x) => !tem.has(normalizarTexto(x)));
    pesar(5, 1 - faltam.length / c.caracteristicas.length);
    if (faltam.length) atencao.push(`Sem ${faltam.join(", ")}`);
    if (faltam.length < c.caracteristicas.length)
      atende.push(`Tem ${c.caracteristicas.filter((x) => tem.has(normalizarTexto(x))).join(", ")}`);
  }
  // Sem critério além do que elimina, o imóvel é só "possível": nota neutra.
  const pontos = possivel ? Math.round((ganho / possivel) * 100) : 60;
  return { pontos, eliminado: false, atende, atencao };
}
