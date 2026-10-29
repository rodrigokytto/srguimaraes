import type { EmpresaNegocios, FonteNegocios } from "@plataforma/mod-crm";
import type { ServicoNegociosRegionais } from "@plataforma/mod-leiloes";
import type { ContextoPlataforma } from "@plataforma/modulo-sdk";
/** Consome apenas o serviço público de mercado, nunca tabelas de outro módulo. */
export async function fonteRegionalNegocios(
  ctx: Pick<ContextoPlataforma, "permissoes" | "servicos"> & { tenantId: string },
  e: EmpresaNegocios,
): Promise<FonteNegocios> {
  const indisponivel: FonteNegocios = { id: "mercado_regional", disponivel: false, sinais: [] };
  if (!(ctx.permissoes.has("integracoes.ler") || ctx.permissoes.has("*")) || !ctx.servicos.existe("leiloes.comercial"))
    return indisponivel;
  try {
    const servico = ctx.servicos.obter<ServicoNegociosRegionais>("leiloes.comercial");
    if (!servico.diagnosticoRegional) return indisponivel;
    const d = await servico.diagnosticoRegional(ctx.tenantId, e.id);
    return {
      id: "mercado_regional",
      disponivel: true,
      parcial: false,
      sinais: d.candidatos.map((c) => ({
        chave: c.id,
        frente: "parceria_mercado",
        titulo: `Conferir parceria: ${c.titulo}`.slice(0, 180),
        descricao: `Oferta externa com ${c.amostra} comparáveis anunciados do acervo. ${c.motivo} Validar necessidade comercial, disponibilidade e autorização antes de oferecer.`,
        cidade: c.cidade,
        referencia: `Radar regional ${c.id}`.slice(0, 200),
        url: c.url,
        observadoEm: c.observadoEm,
        versao: c.versao,
        natureza: "referencia_publica",
        pendencias: [
          "Confirmar disponibilidade e identidade do imóvel, sem confundir anúncio com venda concluída.",
          "Obter autorização para parceria ou intermediação antes de oferecer.",
          "Conferir interesse real, documentação, preço, custos e possível republicação.",
        ],
        valorReferenciaCentavos: c.precoCentavos,
        naturezaValor: "preco_anunciado",
      })),
    };
  } catch {
    return indisponivel;
  }
}
