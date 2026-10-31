/**
 * Completa os cadastros de empresa (PJ) do Cliente 360 com o cadastro público do CNPJ (spec 033, fatia 2).
 * Os dados públicos entram como uma origem própria ("cnpj_publico"), unida à empresa pelo CNPJ na unificação
 * normal: nada sobrescreve o que veio dos sistemas do grupo e a origem de cada campo fica registrada.
 * O resumo traz só contagens: nenhum CNPJ, nome ou contato.
 */
import { type CnpjPublico, ErroCnpjPublico } from "@plataforma/mod-integracoes";
import type { ServicoCliente360 } from "@plataforma/mod-pessoas";

/** Origem dos dados públicos no Cliente 360 (não é empresa do grupo). */
const ORIGEM_CNPJ_PUBLICO = {
  empresaId: "00000000-0000-4000-8360-00000000a0c1",
  empresaTipo: "outra",
  empresaNome: "Dados públicos (CNPJ)",
  sistema: "cnpj_publico",
} as const;

export interface ResumoEnriquecimento {
  cnpjs: number;
  gravados: number;
  falhas: Record<string, number>;
}

export async function enriquecerCnpjs(opcoes: {
  pessoas: Pick<ServicoCliente360, "cnpjsCadastrados" | "identificar">;
  tenantId: string;
  modo: "simular" | "gravar";
  consultar: (cnpj: string) => Promise<CnpjPublico>;
  autor?: string;
  /** Pausa entre consultas, para respeitar o limite da fonte pública. */
  pausaMs?: number;
}): Promise<ResumoEnriquecimento> {
  const { pessoas, tenantId, modo, consultar, autor = "enriquecimento:cnpj", pausaMs = 0 } = opcoes;
  const cnpjs = await pessoas.cnpjsCadastrados(tenantId);
  const resumo: ResumoEnriquecimento = { cnpjs: cnpjs.length, gravados: 0, falhas: {} };
  for (const [i, cnpj] of cnpjs.entries()) {
    if (i > 0 && pausaMs > 0) await new Promise((r) => setTimeout(r, pausaMs));
    let dados: CnpjPublico;
    try {
      dados = await consultar(cnpj);
    } catch (e) {
      const motivo = e instanceof ErroCnpjPublico ? e.motivo : "erro";
      resumo.falhas[motivo] = (resumo.falhas[motivo] ?? 0) + 1;
      continue;
    }
    if (modo === "gravar")
      await pessoas.identificar(
        tenantId,
        {
          ...ORIGEM_CNPJ_PUBLICO,
          idExterno: cnpj,
          tipo: "PJ",
          documento: cnpj,
          nome: dados.razaoSocial.slice(0, 200),
          emails: dados.emails.slice(0, 5),
          telefones: dados.telefones.slice(0, 5),
          ...(dados.endereco ? { endereco: dados.endereco } : {}),
        },
        autor,
      );
    resumo.gravados++;
  }
  return resumo;
}
