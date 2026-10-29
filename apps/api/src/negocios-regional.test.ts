import { diagnosticarRegiao } from "@plataforma/mod-leiloes";
import { RegistroServicos } from "@plataforma/modulo-sdk";
import { describe, expect, it, vi } from "vitest";
import { fonteRegionalNegocios } from "./negocios-regional.ts";

const E = { id: "empresa-ficticia", nome: "Empresa fictícia", origem: "imobiliaria" as const };
const d = diagnosticarRegiao({ analises: [], fontes: [], agora: new Date("2026-10-27T15:00:00Z") });
function contexto(permissoes = ["integracoes.ler"]) {
  const servicos = new RegistroServicos();
  const diagnosticoRegional = vi.fn().mockResolvedValue(d);
  servicos.registrar("leiloes.comercial", { diagnosticoRegional });
  return { ctx: { tenantId: "tenant-ficticio", permissoes: new Set(permissoes), servicos }, diagnosticoRegional };
}
describe("Sinais regionais autorizados", () => {
  it("não lê mercado sem permissão e nunca confunde isso com fonte vazia disponível", async () => {
    const { ctx, diagnosticoRegional } = contexto([]);
    expect(await fonteRegionalNegocios(ctx, E)).toMatchObject({ disponivel: false, sinais: [] });
    expect(diagnosticoRegional).not.toHaveBeenCalled();
  });
  it("preserva empresa e tenant na chamada do serviço", async () => {
    const { ctx, diagnosticoRegional } = contexto();
    expect(await fonteRegionalNegocios(ctx, E)).toMatchObject({
      id: "mercado_regional",
      disponivel: true,
      sinais: [],
      parcial: false,
    });
    expect(diagnosticoRegional).toHaveBeenCalledWith("tenant-ficticio", "empresa-ficticia");
  });
  it("normaliza falha sem devolver detalhe privado do serviço", async () => {
    const { ctx, diagnosticoRegional } = contexto();
    diagnosticoRegional.mockRejectedValue(new Error("detalhe privado fictício"));
    const r = await fonteRegionalNegocios(ctx, E);
    expect(r.disponivel).toBe(false);
    expect(JSON.stringify(r)).not.toContain("privado");
  });
  it("referência externa exige parceria, disponibilidade e autorização, sem comprador inventado", async () => {
    const { ctx, diagnosticoRegional } = contexto();
    diagnosticoRegional.mockResolvedValue({
      ...d,
      candidatos: [
        {
          id: "parceiro:1",
          titulo: "Oferta fictícia",
          cidade: "Tangará da Serra",
          url: "https://example.com/imovel/1",
          observadoEm: d.consultadoEm,
          versao: "v1",
          fonte: "parceiro",
          amostra: 3,
          diferencaPct: -20,
          motivo: "Comparação fictícia documentada",
          precoCentavos: 10000000,
        },
      ],
    });
    const r = await fonteRegionalNegocios(ctx, E);
    expect(r.sinais[0]).toMatchObject({
      frente: "parceria_mercado",
      natureza: "referencia_publica",
      naturezaValor: "preco_anunciado",
      valorReferenciaCentavos: 10000000,
    });
    expect(r.sinais[0]).not.toHaveProperty("pessoaId");
    expect(r.sinais[0]?.pendencias.join(" ")).toContain("autorização");
  });
});
