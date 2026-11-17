import { describe, expect, it } from "vitest";
import {
  alocarTecnicoAutonomo,
  atualizarStatusOs,
  carregarAssinaturasClub,
  carregarOrdensServico,
  criarAgendamentoAutonomo,
  criarAssinaturaClub,
  finalizarOsComLaudo,
  gerarLinkCalendario,
  obterSlotsDisponiveis,
} from "./resolveStorage";

describe("Módulo de Agendamento Autônomo e OS Resolve Casa Nova", () => {
  it("deve carregar ordens de serviço padrão com sucesso", () => {
    const ordens = carregarOrdensServico();
    expect(ordens.length).toBeGreaterThanOrEqual(3);
    expect(ordens[0]!.bairro).toBeDefined();
    expect(ordens[0]!.tecnicoAlocado.nome).toBeDefined();
  });

  it("deve alocar autonomamente o técnico correto com base na especialidade", () => {
    // Caso 1: Poço artesiano -> Márcio Roberto
    const tecPoco = alocarTecnicoAutonomo([{ categoria: "poco_bomba" }], "Jardim Europa");
    expect(tecPoco.nome).toBe("Márcio Roberto Silva");

    // Caso 2: Climatização / Ar Split -> Carlos Eduardo
    const tecAr = alocarTecnicoAutonomo([{ categoria: "climatizacao" }], "Tarumã");
    expect(tecAr.nome).toBe("Carlos Eduardo Santos");

    // Caso 3: Pintura ou Drywall -> Valdir Fernandes
    const tecPintura = alocarTecnicoAutonomo([{ categoria: "pintura" }], "Cidade Alta");
    expect(tecPintura.nome).toBe("Valdir Fernandes");

    // Caso 4: Marido de Aluguel / Reparos Gerais -> Lucas Silveira
    const tecReparo = alocarTecnicoAutonomo([{ categoria: "montagem" }], "Centro");
    expect(tecReparo.nome).toBe("Lucas Silveira");
  });

  it("deve calcular vagas e slots de horário em tempo real", () => {
    const slots = obterSlotsDisponiveis("2026-11-20");
    expect(slots.length).toBe(5);
    expect(slots[0]!.horarioInicio).toBe("08:00");
    expect(slots[0]!.vagasDisponiveis).toBeGreaterThan(0);
  });

  it("deve criar agendamento autônomo com cálculo correto e desconto Pix", () => {
    const novaOs = criarAgendamentoAutonomo({
      clienteNome: "João da Silva",
      clienteTelefone: "(65) 99999-1234",
      tipoImovel: "Casa",
      bairro: "Vila Alta",
      endereco: "Rua 15",
      numero: "100",
      servicos: [
        {
          id: "chuveiro",
          titulo: "Troca de Chuveiro",
          categoria: "eletrica",
          precoUnitario: 100,
          quantidade: 1,
          tempoEstimadoMinutos: 40,
        },
      ],
      dataAgendada: "2026-11-25",
      slotHorario: "10:15 às 12:15",
      turno: "manha",
      modalidadePagamento: "pix_integral",
      taxaDeslocamento: 10,
    });

    expect(novaOs.numeroOs).toMatch(/^OS-2026-\d+/);
    expect(novaOs.protocolo).toMatch(/^RES-2026-\d+/);
    expect(novaOs.valorServicos).toBe(100);
    expect(novaOs.taxaDeslocamento).toBe(10);
    // Total bruto 110. Desconto Pix 5% = 5.50. Total líquido = 104.50
    expect(novaOs.descontoPix).toBe(5.5);
    expect(novaOs.valorTotal).toBe(104.5);
    expect(novaOs.pixStatus).toBe("pago");
    expect(novaOs.status).toBe("tecnico_alocado");
    expect(novaOs.tecnicoAlocado.nome).toBe("Carlos Eduardo Santos");
  });

  it("deve atualizar status de OS e finalizar com laudo e garantia formal", () => {
    const ordens = carregarOrdensServico();
    const osTeste = ordens[0]!;

    const atualizada = atualizarStatusOs(
      osTeste.id,
      "no_local",
      "Técnico chegou à residência.",
      "Sistema de Rastreamento",
    );
    expect(atualizada?.status).toBe("no_local");
    expect(atualizada?.historico.some((h) => h.status === "no_local")).toBe(true);

    const finalizada = finalizarOsComLaudo(osTeste.id, {
      parecerTecnico: "Serviço finalizado com êxito.",
      materiaisUtilizados: ["Tubo Tigre", "Veda Rosca"],
      garantiaDias: 90,
      assinaturaTecnico: "Técnico Teste CFT-1234",
    });

    expect(finalizada?.status).toBe("concluido");
    expect(finalizada?.laudoTecnico?.numeroLaudo).toBeDefined();
    expect(finalizada?.laudoTecnico?.garantiaDias).toBe(90);
  });

  it("deve gerar link de calendário Google Calendar e arquivo ics", () => {
    const ordens = carregarOrdensServico();
    const links = gerarLinkCalendario(ordens[0]!);
    expect(links.googleCalendarUrl).toContain("calendar.google.com");
    expect(links.icsDownloadContent).toContain("BEGIN:VCALENDAR");
    expect(links.icsDownloadContent).toContain("END:VCALENDAR");
  });

  it("deve calcular taxa de urgência emergencial (+100% sobre serviços) para atendimento em até 1 hora", () => {
    const osEmergencial = criarAgendamentoAutonomo({
      clienteNome: "Mariana Souza",
      clienteTelefone: "(65) 99812-4500",
      tipoImovel: "Casa",
      bairro: "Jardim Europa",
      endereco: "Rua das Flores",
      numero: "210",
      servicos: [
        {
          id: "vazamento",
          titulo: "Reparo de Vazamento Oculto",
          categoria: "hidraulica",
          precoUnitario: 200,
          quantidade: 1,
          tempoEstimadoMinutos: 60,
        },
      ],
      dataAgendada: "2026-11-20",
      slotHorario: "Imediato (em até 1 hora)",
      turno: "tarde",
      urgencia: "imediato_24h",
      modalidadePagamento: "presencial_pos_servico",
      taxaDeslocamento: 15,
    });

    expect(osEmergencial.urgencia).toBe("imediato_24h");
    expect(osEmergencial.valorServicos).toBe(200);
    // +100% sobre o subtotal de serviços
    expect(osEmergencial.taxaUrgencia).toBe(200);
    expect(osEmergencial.taxaDeslocamento).toBe(15);
    // Total = 200 + 200 + 15 = 415
    expect(osEmergencial.valorTotal).toBe(415);
  });
  it("deve carregar e criar assinaturas do Resolve Club com sincronização", () => {
    const assinaturas = carregarAssinaturasClub();
    expect(assinaturas.length).toBeGreaterThanOrEqual(3);
    expect(assinaturas[0]!.clienteNome).toBeDefined();

    const novaAssinatura = criarAssinaturaClub({
      clienteNome: "Roberta Vasconcelos",
      clienteTelefone: "(65) 99812-7788",
      clienteEndereco: "Rua 19, 520 - Tarumã",
      bairro: "Tarumã",
      planoId: "residencial_plus",
      planoNome: "Residencial Plus (Revisão Periódica)",
      valorMensal: 139.9,
      visitasMensaisInclusas: 4,
    });

    expect(novaAssinatura.codigo).toMatch(/^CLUB-2026-\d+/);
    expect(novaAssinatura.status).toBe("ativa");
    expect(novaAssinatura.valorMensal).toBe(139.9);

    const reloaded = carregarAssinaturasClub();
    expect(reloaded.some((a) => a.id === novaAssinatura.id)).toBe(true);
  });
});
