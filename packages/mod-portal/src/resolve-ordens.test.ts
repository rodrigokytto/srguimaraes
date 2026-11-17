import { RegistrosMemoria } from "@plataforma/db";
import { describe, expect, it } from "vitest";
import { linkGoogleAgenda, ServicoOrdensResolve } from "./resolve-ordens.ts";

const T = "00000000-0000-4000-8000-000000000001";
const E = "00000000-0000-4000-8000-000000000002";
const pedido = {
  nome: "Cliente Fictícia da Silva",
  telefone: "(65) 99999-1234",
  bairro: "Jardim Itália",
  cep: "78300-000",
  servicoCodigo: "ELE-01",
  servicoDescricao: "Troca de tomada",
  valorTabelaCentavos: 9000,
  dataPreferida: "2026-11-20",
  periodoPreferido: "manha" as const,
  consentimento: true as const,
};

function montar() {
  return new ServicoOrdensResolve(new RegistrosMemoria(), () => new Date("2026-11-17T12:00:00Z"));
}

describe("Ordens de serviço da Resolve", () => {
  it("cria com protocolo, sem técnico nem horário inventados, e o cliente acompanha com os 4 dígitos", async () => {
    const s = montar();
    const o = await s.criar(T, E, pedido);
    expect(o.protocolo).toMatch(/^RES-2026-\d{6}$/);
    expect(o).toMatchObject({ status: "recebida", tecnico: null, agenda: null, valorCentavos: null, pagamento: null });
    const v = await s.acompanhar(T, E, o.protocolo, "1234");
    expect(JSON.stringify(v)).not.toContain("99999");
    await expect(s.acompanhar(T, E, o.protocolo, "0000")).rejects.toThrow(/Confira/);
    await expect(s.acompanhar(T, "outra-empresa", o.protocolo, "1234")).rejects.toThrow(/Confira/);
  });

  it("exige consentimento e data futura", async () => {
    const s = montar();
    await expect(s.criar(T, E, { ...pedido, consentimento: false })).rejects.toThrow();
    await expect(s.criar(T, E, { ...pedido, dataPreferida: "2026-11-01" })).rejects.toThrow(/a partir de hoje/);
  });

  it("equipe agenda, avança e registra cobrança; o cliente vê primeiro nome do técnico e o link", async () => {
    const s = montar();
    const { protocolo } = await s.criar(T, E, pedido);
    await expect(s.avancar(T, E, protocolo, "eq", "concluida")).rejects.toThrow(/não dá/);
    await expect(
      s.registrarCobranca(T, E, protocolo, "eq", {
        url: "https://www.asaas.com/i/abc",
        forma: "Pix, boleto ou cartão",
      }),
    ).rejects.toThrow(/valor/);
    await s.agendar(T, E, protocolo, "eq", {
      data: "2026-11-20",
      faixa: "08:00-10:00",
      tecnicoNome: "Fulano de Tal",
      valorCentavos: 12000,
      notaPublica: "Levar escada",
    });
    await expect(
      s.registrarCobranca(T, E, protocolo, "eq", { url: "https://golpe.example.com/pagar", forma: "Pix" }),
    ).rejects.toThrow(/provedor contratado/);
    await s.registrarCobranca(T, E, protocolo, "eq", {
      url: "https://www.asaas.com/i/abc",
      forma: "Pix, boleto ou cartão",
    });
    await s.avancar(T, E, protocolo, "eq", "a_caminho", { interna: "nota só da equipe" });
    const v = await s.acompanhar(T, E, protocolo, "1234");
    expect(v.tecnico).toEqual({ nome: "Fulano", veiculo: null });
    expect(v.pagamento?.url).toBe("https://www.asaas.com/i/abc");
    expect(v.status).toBe("a_caminho");
    expect(JSON.stringify(v)).not.toContain("nota só da equipe");
    expect(v.linhaDoTempo.map((x) => x.status)).toEqual(["recebida", "agendada", "agendada", "a_caminho"]);
  });

  it("link do Google Agenda usa a faixa real ou marca 'a confirmar'", () => {
    const real = linkGoogleAgenda({
      protocolo: "RES-2026-000001",
      servico: "Troca",
      bairro: "Centro",
      data: "2026-11-20",
      faixa: "08:00-10:00",
    });
    expect(real).toContain("dates=20261120T080000%2F20261120T100000");
    const pref = linkGoogleAgenda({
      protocolo: "RES-2026-000001",
      servico: "Troca",
      bairro: "Centro",
      data: "2026-11-20",
      faixa: null,
    });
    expect(new URL(pref).searchParams.get("text")).toContain("a confirmar");
  });
});
