import { describe, expect, it } from "vitest";
import type { AgendamentoOsResolve } from "./resolveStorage";
import {
  formatarMensagemAlmoxarifadoWhats,
  formatarMensagemCentralWhats,
  formatarMensagemConfirmacaoWhats,
  formatarMensagemPrestadorWhats,
  gerarLinkWhatsApp,
  normalizarTelefoneWhats,
} from "./whatsappResolve";

describe("Módulo de WhatsApp da Loja Resolve Casa Nova", () => {
  const osPadrao: AgendamentoOsResolve = {
    id: "os-teste-1",
    protocolo: "RES-2026-123456",
    numeroOs: "OS-2026-789",
    criadoEm: "2026-11-20T10:00:00.000Z",
    atualizadoEm: "2026-11-20T10:00:00.000Z",
    clienteNome: "Roberta Albuquerque",
    clienteTelefone: "(65) 90000-0001",
    tipoImovel: "Casa",
    cep: "78300-060",
    bairro: "Centro",
    endereco: "Rua Antônio Hortolani",
    numero: "450-W",
    servicos: [
      {
        id: "srv-chuveiro",
        titulo: "Troca e Instalação de Chuveiro Elétrico 220V",
        categoria: "eletrica",
        precoUnitario: 120,
        quantidade: 1,
        tempoEstimadoMinutos: 45,
      },
    ],
    dataAgendada: "2026-11-20",
    slotHorario: "14:00 - 16:00",
    turno: "tarde",
    urgencia: "normal",
    status: "tecnico_alocado",
    historico: [],
    tecnicoAlocado: {
      id: "tec-1",
      nome: "Lucas Silveira",
      especialidade: "Eletricista e Hidráulica",
      telefone: "(65) 90000-0001",
      matricula: "MAT-2026-001",
      veiculo: "Fiat Strada Endurance (Placa RBO-4E21)",
      placa: "RBO-4E21",
      fotoUrl: "/assets/mascote-resolve.png",
      avaliacao: 4.9,
      totalAtendimentos: 142,
      bairrosFrequentes: ["Centro", "Tarumã"],
      statusDisponibilidade: "disponivel",
    },
    modalidadePagamento: "pix_integral",
    valorServicos: 120,
    taxaDeslocamento: 0,
    descontoPix: 6,
    valorTotal: 114,
    valorSinalPago: 114,
    valorSaldoPendente: 0,
    pixStatus: "pago",
  };

  it("deve normalizar telefones brasileiros para o padrão E.164 (55 + DDD + número)", () => {
    expect(normalizarTelefoneWhats("(65) 90000-0001")).toBe("5565900000001");
    expect(normalizarTelefoneWhats("65900000001")).toBe("5565900000001");
    expect(normalizarTelefoneWhats("5565900000001")).toBe("5565900000001");
    expect(normalizarTelefoneWhats("")).toBe("");
  });

  it("deve gerar link oficial do WhatsApp com texto e telefone codificados", () => {
    const link = gerarLinkWhatsApp("(65) 90000-0001", "Olá! Agendamento confirmado.");
    expect(link).toContain("https://api.whatsapp.com/send?phone=5565900000001");
    expect(link).toContain("text=Ol%C3%A1!%20Agendamento%20confirmado.");
  });

  it("deve formatar mensagem padrão de confirmação com garantia e dados do chamado", () => {
    const msg = formatarMensagemConfirmacaoWhats(osPadrao);
    expect(msg).toContain("RESOLVE CASA NOVA · AGENDAMENTO CONFIRMADO");
    expect(msg).toContain("Roberta Albuquerque");
    expect(msg).toContain("OS-2026-789");
    expect(msg).toContain("RES-2026-123456");
    expect(msg).toContain("Lucas Silveira");
    expect(msg).toContain("Garantia Legal de 90 Dias");
  });

  it("deve formatar chamado emergencial com cobrança +100% e aviso de chegada em até 1 hora", () => {
    const osEmergencial: AgendamentoOsResolve = {
      ...osPadrao,
      urgencia: "imediato_24h",
      taxaUrgencia: 120, // +100%
      valorTotal: 240,
      slotHorario: "Imediato (em até 1 hora)",
    };

    const msg = formatarMensagemConfirmacaoWhats(osEmergencial);
    expect(msg).toContain("ATENDIMENTO EMERGENCIAL EM ATÉ 1 HORA");
    expect(msg).toContain("MODALIDADE EMERGENCIAL ATIVADA");
    expect(msg).toContain("Taxa Emergencial (Atendimento em até 1h · +100%)");
    expect(msg).toContain("Taxa Emergencial (Atendimento em até 1h · +100%)");
    expect(msg).toContain("Valor Total do Chamado");
  });

  it("deve formatar notificação para o prestador de serviço com link para o Google Maps", () => {
    const msg = formatarMensagemPrestadorWhats(osPadrao);
    expect(msg).toContain("NOVA OS ALOCADA · CASA NOVA RESOLVE");
    expect(msg).toContain("Lucas Silveira");
    expect(msg).toContain("google.com/maps");
  });

  it("deve formatar notificação para a central de operações e para o almoxarifado", () => {
    const msgCentral = formatarMensagemCentralWhats(osPadrao);
    expect(msgCentral).toContain("CENTRAL RESOLVE TGA");

    const msgAlmox = formatarMensagemAlmoxarifadoWhats(osPadrao);
    expect(msgAlmox).toContain("ALMOXARIFADO");
  });
});
