import { describe, expect, it, vi } from "vitest";
import { agenteAtendente, type ContextoAgente, rodarAgente } from "./agentes.ts";
import { DEMO_TENANT, imoveisDemonstracao, siteGuimaraes } from "./demo.ts";
import type { Lead } from "./tipos.ts";

const site = siteGuimaraes();
const agora = new Date("2026-10-21T18:00:00Z");
/** Nome claramente sintético (o pacote não depende do faker). */
const nome = "Ana Sintetica Exemplar";
const primeiro = nome.split(" ")[0]!;
const sobrenome = nome.split(" ").slice(1).join(" ");

const lead = (extra: Partial<Lead>): Lead => ({
  id: "l1",
  protocolo: "CN-1",
  tenantId: DEMO_TENANT,
  empresaId: site.empresaId,
  tipo: "visita",
  status: "novo",
  imovelId: null,
  imovelCodigo: null,
  nome,
  telefone: "+5565900000001",
  email: null,
  mensagem: null,
  visita: { data: "2026-10-25", periodo: "tarde" },
  proposta: null,
  encomenda: null,
  anuncio: null,
  consentimentoContato: true,
  consentimentoGrupo: false,
  origem: "site",
  utm: null,
  responsavelId: null,
  observacoesInternas: null,
  criadoEm: new Date("2026-10-21T15:00:00Z"),
  atualizadoEm: new Date("2026-10-21T15:00:00Z"),
  ...extra,
});

const ctx = (extra: Partial<ContextoAgente> = {}): ContextoAgente => ({
  site,
  imoveis: imoveisDemonstracao(agora),
  leads: [lead({})],
  agora,
  jaSugeridas: new Set(),
  ...extra,
});

describe("atendente do site com IA", () => {
  it("usa o texto do modelo quando ele passa na checagem e marca origem ia", async () => {
    const texto = `Olá, ${primeiro}! Aqui é da ${site.marca.nome}. Recebemos seu pedido de visita para 25/10/2026, à tarde. Podemos confirmar esse horário com você?`;
    const redigir = vi.fn(async (_prompt: string) => texto);
    const [r] = await agenteAtendente(ctx({ redigir }));
    expect(r!.origem).toBe("ia");
    expect(r!.proposta.mensagem).toBe(texto);
    expect(r!.detalhe).toMatch(/escrito por IA/);
    const prompt = redigir.mock.calls[0]![0];
    // Só o primeiro nome vai ao modelo; nada de telefone ou sobrenome.
    expect(prompt).toContain(primeiro);
    expect(prompt).not.toContain(sobrenome);
    expect(prompt).not.toContain("900000001");
  });

  it("modelo com erro: volta para o texto das regras", async () => {
    const [r] = await agenteAtendente(
      ctx({
        redigir: async () => {
          throw new Error("fora do ar");
        },
      }),
    );
    expect(r!.origem).toBe("regra");
    expect(r!.proposta.mensagem).toMatch(/Recebemos seu pedido de visita/);
  });

  it.each([
    ["curta demais", "Olá!"],
    ["longa demais", `Olá, ${primeiro}! ${"Temos novidades para você. ".repeat(30)}`],
    [
      "com preço",
      `Olá, ${primeiro}! Aqui é da ${site.marca.nome}. Recebemos seu pedido de visita; o imóvel sai por R$ 450.000. Podemos confirmar?`,
    ],
    [
      "com promessa",
      `Olá, ${primeiro}! Aqui é da ${site.marca.nome}. Recebemos seu pedido e garantimos desconto e crédito aprovado na hora. Vamos conversar?`,
    ],
    [
      "com endereço",
      `Olá, ${primeiro}! Aqui é da ${site.marca.nome}. A visita é na Rua das Flores, nº 120, à tarde do dia 25/10. Podemos confirmar?`,
    ],
  ])("resposta %s cai na regra", async (_caso, texto) => {
    const [r] = await agenteAtendente(ctx({ redigir: async () => texto }));
    expect(r!.origem).toBe("regra");
  });

  it("sem redigir, texto pelas regras", async () => {
    const r = await rodarAgente("atendente", ctx());
    expect(r[0]!.origem).toBe("regra");
  });
});
