import { describe, expect, it } from "vitest";
import {
  abrirNovaOrdemServicoReal,
  consultarCobrancaCliente,
  consultarObraCliente,
  consultarOsCliente,
  iaKyttoGuimaraes,
  REPOSITORIO_CONTRATOS_POSVENDA,
  REPOSITORIO_OBRAS_POSVENDA,
  REPOSITORIO_OS_POSVENDA,
} from "./index.ts";

// Desde 26/11/2026 o pós-venda do Guimaraes não traz contratos, obras nem ordens de serviço escritos no código, e o bot
// não envia boleto nem Pix: a cobrança real fica na Área do cliente, emitida pelo banco.

describe("Pós-venda do Guimaraes sem dado de exemplo", () => {
  it("os repositórios começam vazios", () => {
    expect(REPOSITORIO_CONTRATOS_POSVENDA.size).toBe(0);
    expect(REPOSITORIO_OBRAS_POSVENDA.size).toBe(0);
  });

  it("consulta de cobrança encontra só o que foi cadastrado", () => {
    expect(consultarCobrancaCliente("LOC-2026-CS1042").encontrado).toBe(false);
    REPOSITORIO_CONTRATOS_POSVENDA.set("LOC-TESTE-1", {
      contratoCodigo: "LOC-TESTE-1",
      clienteNome: "Pessoa Fictícia de Teste",
      clienteCpf: "000.000.001-91",
      clienteTelefoneLimpo: "5565900000000",
    } as never);
    try {
      expect(consultarCobrancaCliente("LOC-TESTE-1").encontrado).toBe(true);
      expect(consultarCobrancaCliente("00000000191").cobranca?.contratoCodigo).toBe("LOC-TESTE-1");
    } finally {
      REPOSITORIO_CONTRATOS_POSVENDA.delete("LOC-TESTE-1");
    }
  });

  it("consulta de obra sem cadastro não encontra nada", () => {
    expect(consultarObraCliente("como está a obra do tarumã?").encontrado).toBe(false);
  });

  it("pedido de manutenção não promete técnico, horário nem preço", () => {
    const os = abrirNovaOrdemServicoReal({
      clienteNome: "Pessoa Fictícia",
      clienteTelefone: "+55 65 90000-0000",
      descricaoProblema: "torneira pingando",
    });
    try {
      expect(os.protocolo).toMatch(/^CN-\d{4}-\d+$/);
      expect(os.tecnicoNome).toContain("A definir");
      expect(os.dataAgendada).toContain("A combinar");
      expect(os.valorTotal).toBe(0);
      expect(consultarOsCliente(os.protocolo).encontrado).toBe(true);
    } finally {
      REPOSITORIO_OS_POSVENDA.delete(os.numeroOs);
    }
  });

  describe("Atendimento do Guimaraes", () => {
    it("pedido de 2ª via leva à Área do cliente, sem boleto nem Pix na conversa", async () => {
      const res = await iaKyttoGuimaraes.processarMensagem({
        telefoneCliente: "+5565900000101",
        mensagem: "Olá Guimaraes! Pode me passar a 2ª via do boleto do aluguel e a chave Pix?",
        nomeCliente: "Pessoa Fictícia",
      });
      expect(res.acaoDeterminada).toBe("pos_venda_area_cliente");
      expect(res.respostaTexto).toContain("/cliente");
      expect(res.respostaTexto).not.toMatch(/Linha Digitável|Copia e Cola|R\$ \d/);
    });

    it("pedido de manutenção registra protocolo e diz que a equipe combina visita e orçamento", async () => {
      const res = await iaKyttoGuimaraes.processarMensagem({
        telefoneCliente: "+5565900000102",
        mensagem: "O registro da cozinha começou a vazar muita água e preciso de encanador urgente!",
        nomeCliente: "Pessoa",
      });
      expect(res.acaoDeterminada).toBe("pos_venda_os_aberta_sucesso");
      expect(res.respostaTexto).toContain("Protocolo");
      expect(res.respostaTexto).toContain("combinar a visita e o orçamento");
      expect(res.respostaTexto).not.toMatch(/Técnico Escalado|Placa|deslocamento|rastreio/i);
    });

    it("pergunta de obra sem cadastro não inventa andamento", async () => {
      const res = await iaKyttoGuimaraes.processarMensagem({
        telefoneCliente: "+5565900000103",
        mensagem: "Como está o andamento da construção da minha casa no Buritis?",
        nomeCliente: "Pessoa",
      });
      expect(res.acaoDeterminada).toBe("pos_venda_status_obra_consultado");
      expect(res.respostaTexto).not.toMatch(/\d+% Conclu|NBR|previsão de chaves/i);
    });
  });
});
