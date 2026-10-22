import type { SugestaoAgente } from "./agentes.ts";
import { assinaturaImovel } from "./assinatura-imovel.ts";
import { validarPublicacao } from "./regras.ts";
import type { Imovel } from "./tipos.ts";

export { assinaturaImovel } from "./assinatura-imovel.ts";

export interface AlteracaoSugestao {
  id: string;
  assinatura: string;
  descricao?: string;
  precoVenda?: number;
}
export function prepararDecisao(
  atual: SugestaoAgente | null,
  nova: SugestaoAgente,
  esperado: SugestaoAgente["status"],
  imovel: Imovel | null,
  mudanca?: AlteracaoSugestao,
) {
  if (!atual || atual.tenantId !== nova.tenantId || atual.empresaId !== nova.empresaId || atual.status !== esperado)
    return null;
  let resultado = structuredClone(nova);
  let alterado: Imovel | null = null;
  if (mudanca) {
    if (
      !imovel ||
      imovel.id !== atual.imovelId ||
      imovel.id !== mudanca.id ||
      imovel.tenantId !== nova.tenantId ||
      imovel.empresaId !== nova.empresaId ||
      assinaturaImovel(imovel) !== mudanca.assinatura ||
      !nova.decididoEm
    )
      return null;
    alterado = {
      ...imovel,
      ...(mudanca.descricao !== undefined ? { descricao: mudanca.descricao } : {}),
      ...(mudanca.precoVenda !== undefined ? { precoVenda: mudanca.precoVenda } : {}),
      atualizadoEm: nova.decididoEm,
    };
    if (alterado.status === "publicado" && !validarPublicacao(alterado).ok) return null;
    resultado = {
      ...resultado,
      proposta: {
        ...resultado.proposta,
        ...(esperado === "pendente" && mudanca.descricao !== undefined ? { anterior: imovel.descricao } : {}),
        assinaturaAplicada: assinaturaImovel(alterado),
      },
    };
  }
  return { sugestao: resultado, imovel: alterado };
}
