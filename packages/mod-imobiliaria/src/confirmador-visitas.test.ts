import { describe, expect, it } from "vitest";
import { AGENTES, agenteConfirmador, CATALOGO_AGENTES, type ContextoAgente, FICHAS_AUTONOMIA } from "./agentes.ts";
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

describe("confirmador de visitas", () => {
  const imovel = imoveisDemonstracao(agora).find((i) => i.status === "publicado")!;
  const amanha = lead({
    status: "visita_agendada",
    imovelId: imovel.id,
    visita: { data: "2026-10-22", periodo: "manha" },
  });

  it("está no catálogo e na lista de agentes, sem envio automático", () => {
    expect(AGENTES).toContain("confirmador");
    expect(CATALOGO_AGENTES.find((a) => a.id === "confirmador")?.nome).toBe("Confirmador de visitas");
    expect(FICHAS_AUTONOMIA.confirmador.permitido).toBe(false);
  });

  it("visita amanhã: propõe a confirmação com link do WhatsApp", () => {
    const [r] = agenteConfirmador(ctx({ leads: [amanha] }));
    expect(r!.chave).toBe("confirmar:l1:2026-10-22");
    expect(r!.proposta.mensagem).toMatch(
      new RegExp(`Olá, ${primeiro}!.*confirmar sua visita.*${imovel.codigo}.*amanhã`),
    );
    expect(r!.proposta.whatsapp).toMatch(/^https:\/\/wa\.me\/5565900000001\?text=/);
    expect(r!.proposta.mensagem).not.toContain(sobrenome);
  });

  it("visita em 3 dias não gera; já sugerida não repete; status encerrado não gera", () => {
    expect(
      agenteConfirmador(ctx({ leads: [{ ...amanha, visita: { data: "2026-10-24", periodo: "manha" } }] })),
    ).toEqual([]);
    expect(agenteConfirmador(ctx({ leads: [amanha], jaSugeridas: new Set(["confirmar:l1:2026-10-22"]) }))).toEqual([]);
    expect(agenteConfirmador(ctx({ leads: [{ ...amanha, status: "perdido" }] }))).toEqual([]);
  });

  it("usa o horário do agendamento da equipe quando existe", () => {
    const agendado = {
      ...amanha,
      visita: {
        data: "2026-10-22",
        periodo: "tarde" as const,
        agendamento: {
          inicio: "2026-10-22T13:30:00-04:00",
          fim: "2026-10-22T14:30:00-04:00",
          responsavelId: "corretor",
          confirmacao: "equipe" as const,
          registradoPor: "corretor",
          registradoEm: "2026-10-20T12:00:00Z",
        },
      },
    };
    const [r] = agenteConfirmador(ctx({ leads: [agendado] }));
    expect(r!.proposta.mensagem).toMatch(/às 13h30/);
  });
});
