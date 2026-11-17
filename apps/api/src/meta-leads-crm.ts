import type { ServicoCliente360 } from "@plataforma/mod-pessoas";
import type { BarramentoEventos } from "@plataforma/modulo-sdk";
import type { LeadMeta } from "./meta-leads.ts";

/** Contato mínimo entra em Pessoas; os demais módulos recebem somente IDs. Sem envio comercial. */
export function criarPonteLeadsMeta(c: { pessoas: ServicoCliente360; eventos: BarramentoEventos }) {
  return async (lead: LeadMeta) => {
    const pessoa = await c.pessoas.identificar(
      lead.tenantId,
      {
        empresaId: lead.empresaId,
        empresaTipo: lead.negocio === "resolve" ? "outra" : lead.negocio,
        empresaNome: lead.empresaNome,
        sistema: "meta-leads",
        idExterno: lead.leadId,
        nome: lead.nome,
        telefones: lead.telefone ? [lead.telefone] : [],
        emails: lead.email ? [lead.email] : [],
        vinculos: [],
        consentimentos: [
          { finalidade: "atendimento", situacao: "concedido", baseLegal: "consentimento", canal: lead.origem },
        ],
      },
      "integracao:meta-leads",
      true,
    );
    for (const e of pessoa.eventos) await c.eventos.publicar(e.tipo, lead.tenantId, e.dados);
    await c.eventos.publicar(
      "pessoas.lead.vinculado",
      lead.tenantId,
      {
        leadId: lead.leadId,
        pessoaId: pessoa.pessoaId,
        empresaId: lead.empresaId,
        tipo: "formulário",
        imovelId: null,
        origem: lead.origem,
        negocio: lead.negocio,
      },
      { id: `meta-lead:${lead.empresaId}:${lead.leadId}:${pessoa.pessoaId}`, aggregateId: lead.leadId },
    );
  };
}
