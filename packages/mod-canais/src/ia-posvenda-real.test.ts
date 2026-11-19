import { describe, expect, it } from "vitest";
import {
  abrirNovaOrdemServicoReal,
  consultarCobrancaCliente,
  consultarObraCliente,
  consultarOsCliente,
  iaKyttoCasanova,
  REPOSITORIO_CONTRATOS_POSVENDA,
  REPOSITORIO_OBRAS_POSVENDA,
  REPOSITORIO_OS_POSVENDA,
} from "./index.ts";

describe("Módulo de Pós-Venda Real do Casito (Boleto, Obras Construtora e OS Resolve)", () => {
  it("deve conter repositórios reais povoados de contratos, obras e ordens de serviço de Tangará da Serra", () => {
    expect(REPOSITORIO_CONTRATOS_POSVENDA.size).toBeGreaterThanOrEqual(4);
    expect(REPOSITORIO_OBRAS_POSVENDA.size).toBeGreaterThanOrEqual(2);
    expect(REPOSITORIO_OS_POSVENDA.size).toBeGreaterThanOrEqual(2);

    const cTaruma = REPOSITORIO_CONTRATOS_POSVENDA.get("LOC-2026-CS1042");
    expect(cTaruma).toBeDefined();
    expect(cTaruma?.valorMensal).toBe(6500.0);
    expect(cTaruma?.linhaDigitavel).toContain("23793");
    expect(cTaruma?.pixCopiaECola).toContain("financeiro@casanovaimoveistga.com.br");

    const obraBuritis = REPOSITORIO_OBRAS_POSVENDA.get("OBRA-BURITIS-01");
    expect(obraBuritis).toBeDefined();
    expect(obraBuritis?.percentualGlobal).toBe(78);
    expect(obraBuritis?.laudosVigentes.some((l) => l.includes("NBR 7212"))).toBe(true);
  });

  describe("Consultas no Repositório de Pós-Venda", () => {
    it("deve consultar cobrança por código de contrato exato", () => {
      const res = consultarCobrancaCliente("LOC-2026-CS1042");
      expect(res.encontrado).toBe(true);
      expect(res.cobranca?.clienteNome).toBe("Marcos Vinícius Silveira");
      expect(res.cobranca?.status).toBe("aberto");
    });

    it("deve consultar cobrança por CPF com ou sem pontuação", () => {
      const resFormatado = consultarCobrancaCliente("049.882.190-03");
      expect(resFormatado.encontrado).toBe(true);
      expect(resFormatado.cobranca?.contratoCodigo).toBe("LOC-2026-CS1042");

      const resLimpo = consultarCobrancaCliente("00000000272");
      expect(resLimpo.encontrado).toBe(true);
      expect(resLimpo.cobranca?.contratoCodigo).toBe("LOC-2026-SB2080");
    });

    it("deve consultar cobrança por telefone do cliente", () => {
      const res = consultarCobrancaCliente("+55 (65) 99881-3377");
      expect(res.encontrado).toBe(true);
      expect(res.cobranca?.contratoCodigo).toBe("VND-2026-BUR-08");
      expect(res.cobranca?.tipo).toBe("venda_parcelada");
      expect(res.cobranca?.valorMensal).toBe(3850.0);
    });

    it("deve consultar status de obra por telefone ou por loteamento", () => {
      const resTel = consultarObraCliente("", "+55 65 99881-3377");
      expect(resTel.encontrado).toBe(true);
      expect(resTel.obra?.obraId).toBe("OBRA-BURITIS-01");

      const resNome = consultarObraCliente("como está a obra do tarumã?");
      expect(resNome.encontrado).toBe(true);
      expect(resNome.obra?.obraId).toBe("OBRA-TARUMA-02");
      expect(resNome.obra?.percentualGlobal).toBe(92);
    });

    it("deve abrir nova Ordem de Serviço real com garantia de 90 dias", () => {
      const novaOs = abrirNovaOrdemServicoReal({
        clienteNome: "Camila Becker",
        clienteTelefone: "+55 65 99881-3377",
        descricaoProblema: "Chuveiro do banheiro da suíte parou de esquentar e vazamento no sifão",
      });

      expect(novaOs.numeroOs).toMatch(/^OS-2026-\d+$/);
      expect(novaOs.protocolo).toMatch(/^CN-\d{4}-\d+$/);
      expect(novaOs.garantiaDias).toBe(90);
      expect(novaOs.tecnicoNome).toBeDefined();
      expect(novaOs.linkRastreio).toContain(novaOs.protocolo);

      const consultada = consultarOsCliente(novaOs.protocolo);
      expect(consultada.encontrado).toBe(true);
      expect(consultada.os?.numeroOs).toBe(novaOs.numeroOs);
    });
  });

  describe("Atendimento Conversacional do Casito via IA", () => {
    it("deve emitir boleto em aberto do contrato LOC-2026-CS1042 via telefone", async () => {
      const res = await iaKyttoCasanova.processarMensagem({
        telefoneCliente: "+5565999814422",
        mensagem: "Olá Casito! Pode me passar a 2ª via do boleto do aluguel e a chave Pix?",
        nomeCliente: "Marcos Vinícius",
      });

      expect(res.acaoDeterminada).toBe("pos_venda_boleto_emitido");
      expect(res.respostaTexto).toContain("LOC-2026-CS1042");
      expect(res.respostaTexto).toContain("R$ 6.500,00");
      expect(res.respostaTexto).toContain("Linha Digitável");
      expect(res.respostaTexto).toContain("Código Pix Copia e Cola");
      expect(res.posVenda?.valor).toBe(6500.0);
    });

    it("deve emitir boleto em atraso com cálculo de multa moratória de 2%", async () => {
      const res = await iaKyttoCasanova.processarMensagem({
        telefoneCliente: "+5565998773311",
        mensagem: "Casito, preciso do código de barras para pagar meu aluguel atrasado",
        nomeCliente: "Lucas Dias",
      });

      expect(res.acaoDeterminada).toBe("pos_venda_boleto_emitido");
      expect(res.respostaTexto).toContain("LOC-2026-SB2080");
      expect(res.respostaTexto).toContain("Cobrança em atraso");
      expect(res.respostaTexto).toContain("multa contratual de 2%");
      expect(res.posVenda?.status).toBe("atrasado");
    });

    it("deve confirmar quitação quando o aluguel já está pago", async () => {
      const res = await iaKyttoCasanova.processarMensagem({
        telefoneCliente: "+5565999012244",
        mensagem: "Boa tarde, qual o valor do meu boleto deste mês?",
        nomeCliente: "Fernando",
      });

      expect(res.acaoDeterminada).toBe("pos_venda_cobranca_quitada");
      expect(res.respostaTexto).toContain("QUITADA E CONCILIADA");
      expect(res.posVenda?.status).toBe("quitado");
    });

    it("deve abrir chamado de manutenção e emitir protocolo formal de OS", async () => {
      const res = await iaKyttoCasanova.processarMensagem({
        telefoneCliente: "+5565999814422",
        mensagem: "O registro da cozinha começou a vazar muita água e preciso de encanador urgente!",
        nomeCliente: "Marcos",
      });

      expect(res.acaoDeterminada).toBe("pos_venda_os_aberta_sucesso");
      expect(res.respostaTexto).toContain("Resolve Casa Nova");
      expect(res.respostaTexto).toContain("Ordem de Serviço Oficial");
      expect(res.respostaTexto).toContain("90 dias");
      expect(res.posVenda?.tipo).toBe("os_resolve");
      expect(res.posVenda?.numeroOs).toMatch(/OS-2026-\d+/);
    });

    it("deve apresentar relatório técnico de obra do Residencial Buritis", async () => {
      const res = await iaKyttoCasanova.processarMensagem({
        telefoneCliente: "+5565998813377",
        mensagem: "Como está o andamento da construção da minha casa no Buritis?",
        nomeCliente: "Camila Becker",
      });

      expect(res.acaoDeterminada).toBe("pos_venda_status_obra_detalhado");
      expect(res.respostaTexto).toContain("Residencial Buritis Contemporâneo");
      expect(res.respostaTexto).toContain("78% Concluído");
      expect(res.respostaTexto).toContain("Eng. Roberto Silveira");
      expect(res.respostaTexto).toContain("Março de 2027");
      expect(res.respostaTexto).toContain("NBR 7212");
      expect(res.posVenda?.percentualObra).toBe(78);
    });
  });
});
