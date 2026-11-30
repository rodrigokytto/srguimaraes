/**
 * Ordem da Resolve no Cliente 360 (item 19 da auditoria v37).
 *
 * A Resolve não lê nem grava tabelas de Pessoas: usa o serviço declarado do Cliente 360 (`identificar` e
 * `rastrear`, o mesmo caminho dos leads do Meta) e publica no barramento só identificadores. O cliente entra com o
 * consentimento de atendimento que deu ao abrir o pedido; nenhum dado de saúde passa por aqui.
 */
import type { ServicoCliente360 } from "@plataforma/mod-pessoas";
import type { BarramentoEventos } from "@plataforma/modulo-sdk";
import type { OrdemResolve } from "./resolve-servidor.ts";

export const EVENTO_ORDEM_RESOLVE = "resolve.ordem.registrada";

export type Cliente360Resolve = Pick<ServicoCliente360, "identificar" | "rastrear">;

/** Devolve a pessoa do Cliente 360 ligada à ordem (ou null quando não foi possível identificar). */
export type VincularOrdemCliente360 = (tenant: string, empresa: string, ordem: OrdemResolve) => Promise<string | null>;

export function criarPonteResolveCliente360(c: {
  pessoas: Cliente360Resolve;
  eventos: Pick<BarramentoEventos, "publicar">;
  empresaNome?: string;
}): VincularOrdemCliente360 {
  return async (tenant, empresa, o) => {
    const canal = o.origem === "whatsapp" ? "whatsapp" : o.origem === "imobiliaria" ? "imobiliaria" : "site";
    const pessoa = await c.pessoas.identificar(
      tenant,
      {
        empresaId: empresa,
        empresaTipo: "outra",
        empresaNome: c.empresaNome ?? "Resolve",
        sistema: "resolve",
        idExterno: o.protocolo,
        nome: o.cliente.nome,
        telefones: o.cliente.telefone ? [o.cliente.telefone] : [],
        emails: [],
        endereco: { logradouro: o.cliente.endereco, bairro: o.cliente.bairro, cidade: o.cliente.cidade },
        vinculos: ["cliente"],
        consentimentos: [{ finalidade: "atendimento", situacao: "concedido", baseLegal: "consentimento", canal }],
      },
      "integracao:resolve",
      true,
    );
    for (const e of pessoa.eventos) await c.eventos.publicar(e.tipo, tenant, e.dados);
    // Linha do tempo: um pedido por ordem, mesmo em reprocessamento.
    await c.pessoas.rastrear(tenant, {
      registro: { empresaId: empresa, sistema: "resolve", idExterno: o.protocolo },
      tipo: "pedido_site",
      ocorridoEm: o.criadaEm,
      canal,
      referencia: o.protocolo,
      resumo: `Resolve: ${o.itens.map((i) => i.nome).join(", ")}`.slice(0, 280),
      chave: `resolve:${o.protocolo}`,
    });
    await c.eventos.publicar(
      EVENTO_ORDEM_RESOLVE,
      tenant,
      { protocolo: o.protocolo, empresaId: empresa, pessoaId: pessoa.pessoaId, origem: o.origem },
      { id: `resolve-ordem:${empresa}:${o.protocolo}`, aggregateId: o.protocolo },
    );
    return pessoa.pessoaId ?? null;
  };
}
