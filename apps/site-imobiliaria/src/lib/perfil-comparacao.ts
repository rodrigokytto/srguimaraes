import { resumoComparacao } from "./comparacao";
import { videosDoImovel } from "./videos";

export interface PerfilComparacao {
  finalidade: "venda" | "aluguel";
  orcamento?: number;
  quartosMin?: number;
  vagasMin?: number;
  acessibilidade?: boolean;
  elevador?: boolean;
  video?: boolean;
}
type ImovelPerfil = Parameters<typeof resumoComparacao>[0] &
  Parameters<typeof videosDoImovel>[0] & {
    codigo: string;
    quartos: number;
    vagas: number;
    fichaDetalhada?: { acessibilidade?: string; elevador?: boolean };
  };
export type CriterioPerfil = { nome: string; estado: "atende" | "nao_atende" | "nao_informado"; motivo: string };
/** Aderência a fatos cadastrados, sem atribuir probabilidade ou completar dados desconhecidos. */
export function avaliarPerfil(i: ImovelPerfil, perfil: PerfilComparacao) {
  const criterios: CriterioPerfil[] = [];
  const incluir = (nome: string, atende: boolean | undefined, motivo: string) =>
    criterios.push({ nome, estado: atende === undefined ? "nao_informado" : atende ? "atende" : "nao_atende", motivo });
  const anunciado = i.finalidades.includes(perfil.finalidade);
  incluir(
    "Finalidade",
    anunciado,
    anunciado
      ? `Anunciado para ${perfil.finalidade === "venda" ? "venda" : "locação"}.`
      : "Não anunciado para a finalidade escolhida.",
  );
  if (perfil.orcamento !== undefined) {
    const r = resumoComparacao(i);
    const valor = perfil.finalidade === "venda" ? i.precoVenda : r.custoLocacao;
    const valido = anunciado && typeof valor === "number" && Number.isFinite(valor) && valor > 0;
    const aluguelExcede =
      anunciado &&
      perfil.finalidade === "aluguel" &&
      typeof i.precoAluguel === "number" &&
      Number.isFinite(i.precoAluguel) &&
      i.precoAluguel > perfil.orcamento;
    const limiteValido = Number.isFinite(perfil.orcamento) && perfil.orcamento > 0;
    incluir(
      perfil.finalidade === "venda" ? "Orçamento de compra" : "Aluguel e encargos mensais",
      !limiteValido ? undefined : valido ? valor <= perfil.orcamento : aluguelExcede ? false : undefined,
      !limiteValido
        ? "Informe um limite positivo."
        : !anunciado
          ? "Finalidade não anunciada."
          : valido
            ? `Valor considerado: R$ ${valor.toLocaleString("pt-BR", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}.`
            : aluguelExcede
              ? "O aluguel anunciado já supera o limite, mesmo sem os encargos."
              : "Faltam preço ou encargos para comparar o orçamento completo.",
    );
  }
  for (const [nome, valor, minimo] of [
    ["Quartos", i.quartos, perfil.quartosMin],
    ["Vagas", i.vagas, perfil.vagasMin],
  ] as const) {
    if (minimo && minimo > 0)
      incluir(
        nome,
        valor > 0 ? valor >= minimo : undefined,
        valor > 0
          ? `${valor} cadastrado(s); mínimo desejado: ${minimo}.`
          : "Quantidade não confirmada no anúncio; consulte a equipe.",
      );
  }
  if (perfil.acessibilidade) {
    const v = i.fichaDetalhada?.acessibilidade;
    incluir(
      "Acessibilidade",
      v === "sim" ? true : v === "parcial" || v === "nao" ? false : undefined,
      v === "sim"
        ? "Anúncio informa acessibilidade; confirme a adequação à sua necessidade."
        : v === "parcial"
          ? "Anúncio informa acessibilidade parcial."
          : v === "nao"
            ? "Anúncio informa ausência de acessibilidade."
            : "Acessibilidade não informada.",
    );
  }
  if (perfil.elevador) {
    const v = i.fichaDetalhada?.elevador;
    incluir(
      "Elevador",
      v,
      v === undefined
        ? "Elevador não informado."
        : v
          ? "Anúncio informa elevador."
          : "Anúncio informa que não possui elevador.",
    );
  }
  if (perfil.video)
    incluir(
      "Vídeo",
      videosDoImovel(i).length > 0,
      videosDoImovel(i).length > 0
        ? "Há vídeo cadastrado para conhecer o imóvel."
        : "Não há vídeo cadastrado no anúncio.",
    );
  return {
    criterios,
    atendidos: criterios.filter((c) => c.estado === "atende").length,
    naoAtendidos: criterios.filter((c) => c.estado === "nao_atende").length,
    aConfirmar: criterios.filter((c) => c.estado === "nao_informado").length,
  };
}
/** Avalia uma vez por imóvel; empates preservam a ordem original da seleção. */
export function ordenarPorPerfil<T extends ImovelPerfil>(imoveis: T[], perfil: PerfilComparacao): T[] {
  return imoveis
    .map((imovel, ordem) => ({ imovel, ordem, avaliacao: avaliarPerfil(imovel, perfil) }))
    .sort(
      (a, b) =>
        Number(a.avaliacao.criterios[0]?.estado !== "atende") - Number(b.avaliacao.criterios[0]?.estado !== "atende") ||
        a.avaliacao.naoAtendidos - b.avaliacao.naoAtendidos ||
        a.avaliacao.aConfirmar - b.avaliacao.aConfirmar ||
        a.ordem - b.ordem,
    )
    .map((i) => i.imovel);
}
export function codigosCompartilhados(valor: string | null): string[] {
  if (!valor || valor.length > 629) return [];
  const lista = valor.split(",").map((v) => v.trim().toUpperCase());
  if (lista.length > 30 || lista.some((v) => !/^[A-Z0-9_-]{2,20}$/.test(v))) return [];
  return [...new Set(lista)];
}
