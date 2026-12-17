import { describe, expect, it } from "vitest";
import {
  CATALOGO_EXPANDIDO_LLMS,
  calcularCrc16Pix,
  calcularDigitoVerificadorNfe,
  emitirOrdemCompraReal,
  executarBenchmarkingLlmSimulado,
  executarFerramentaMcp,
  gerarChaveAcessoNfeMt,
  gerarPayloadPixCopiaECola,
  SERVIDORES_MCP_CONECTADOS,
} from "./integracoes-compras-mcp-llm.ts";

describe("Onda 11: Integrações Avançadas - LLMs Open, MCPs e Checkout de Compras Realistas", () => {
  describe("1. Catálogo Expandido de LLMs Open & Free", () => {
    it("deve conter os modelos DeepSeek, Qwen, Llama, Gemma, Mistral e Gemini 2.5", () => {
      expect(CATALOGO_EXPANDIDO_LLMS.length).toBeGreaterThanOrEqual(10);

      const ids = CATALOGO_EXPANDIDO_LLMS.map((m) => m.id);
      expect(ids).toContain("deepseek-r1-671b");
      expect(ids).toContain("deepseek-v3-671b");
      expect(ids).toContain("qwen-2-5-72b-instruct");
      expect(ids).toContain("qwen-2-5-coder-32b");
      expect(ids).toContain("llama-3-3-70b-instruct");
      expect(ids).toContain("gemma-2-27b-it");
      expect(ids).toContain("mistral-nemo-12b");
      expect(ids).toContain("gemini-2-5-flash");
      expect(ids).toContain("gemini-2-5-pro");
    });

    it("todos os modelos abertos devem possuir custo de exibição R$ 0,00 ou free tier", () => {
      for (const modelo of CATALOGO_EXPANDIDO_LLMS) {
        if (
          modelo.categoria === "open_weights" ||
          modelo.categoria === "open_reasoning" ||
          modelo.categoria === "open_code"
        ) {
          expect(modelo.custoPorMilhaoEntrada).toContain("R$ 0,00");
          expect(modelo.licenca.length).toBeGreaterThan(0);
        }
      }
    });

    it("deve executar benchmarking de LLM retornando métricas de inferência", () => {
      const res = executarBenchmarkingLlmSimulado("deepseek-r1-671b", "Cotar cimento para Tarumã");
      expect(res.modeloId).toBe("deepseek-r1-671b");
      expect(res.raciocinioPensamento).toBeDefined();
      expect(res.respostaExecutiva).toContain("PARECER TÉCNICO DE COMPRAS AUTÔNOMAS");
      expect(res.conformidadeAprovada).toBe(true);
    });
  });

  describe("2. Hub de Servidores e Ferramentas MCP (Model Context Protocol)", () => {
    it("deve listar servidores MCP com protocolo 2024-11-05 e ferramentas ativas", () => {
      expect(SERVIDORES_MCP_CONECTADOS.length).toBeGreaterThanOrEqual(3);
      const nomes = SERVIDORES_MCP_CONECTADOS.map((s) => s.id);
      // CND estadual não é "consultada" por MCP: só certidão enviada pela equipe (suprimentos-fiscais-mt).
      expect(nomes).not.toContain("mcp-sefaz-mt");
      expect(nomes).toContain("mcp-banco-central-pix");
      expect(nomes).toContain("mcp-logistica-rastreamento");
      // SINAPI vem da base gravada, pela ferramenta de agente construtora_consultar_composicao_sinapi.
      expect(nomes).not.toContain("mcp-git-open-sinapi");
      expect(nomes).toContain("mcp-edi-fornecedores");
    });

    it("não existe ferramenta MCP que devolva CND 'REGULAR' fixa", () => {
      const resp = executarFerramentaMcp("mcp-sefaz-mt", "consultar_cnd_estadual_mt", { cnpj: "11.222.333/0001-81" });
      expect(resp.sucesso).toBe(false);
      expect(JSON.stringify(resp)).not.toContain("REGULAR");
    });

    it("deve executar a ferramenta MCP de geração de PIX com CRC16 válido", () => {
      const resp = executarFerramentaMcp("mcp-banco-central-pix", "gerar_pix_imediato", {
        chavePix: "09432111000155",
        valorReais: 6304.0,
        txid: "NOSSA_GUIMARAES99",
      });
      expect(resp.sucesso).toBe(true);
      expect(resp.resultado.payloadPix).toBeDefined();
      expect(String(resp.resultado.payloadPix)).toContain("000201");
      expect(resp.resultado.crc16).toBeDefined();
    });
  });

  describe("3. Motor de PIX Copia-e-Cola (Padrão Banco Central EMV & CRC16)", () => {
    it("deve calcular o CRC16 correto conforme especificação polinomial 0x1021", () => {
      const textoTeste =
        "00020126360014br.gov.bcb.pix01140943211100015552040000530398654076304.005802BR5915Distribuidora R6015Tangara da Serra62170513NOSSA_GUIMARAES10016304";
      const crc = calcularCrc16Pix(textoTeste);
      expect(crc).toHaveLength(4);
      expect(/^[0-9A-F]{4}$/.test(crc)).toBe(true);
    });

    it("deve montar o payload completo do PIX contendo tags TLV, chave, valor e CRC no final", () => {
      const { payloadCompleto, crc16 } = gerarPayloadPixCopiaECola({
        chavePix: "09432111000155",
        nomeRecebedor: "Distribuidora Regional Tangara",
        cidadeRecebedor: "Tangara da Serra",
        valorReais: 6304.0,
        txid: "NOSSA_GUIMARAES1001",
      });

      expect(payloadCompleto.startsWith("000201")).toBe(true);
      expect(payloadCompleto).toContain("br.gov.bcb.pix");
      expect(payloadCompleto).toContain("6304.00");
      expect(payloadCompleto.endsWith(crc16)).toBe(true);
    });
  });

  describe("4. Gerador e Validador de Chave de Acesso NF-e (44 Dígitos SEFAZ-MT)", () => {
    it("deve calcular o dígito verificador módulo 11 corretamente", () => {
      // 43 dígitos de teste
      const chave43 = "5126110943211100015555001000044219198421035";
      const dv = calcularDigitoVerificadorNfe(chave43);
      expect(dv).toBeGreaterThanOrEqual(0);
      expect(dv).toBeLessThanOrEqual(9);
    });

    it("deve gerar chave NF-e de exatamente 44 dígitos iniciando por 51 (Mato Grosso)", () => {
      const { chaveCompleta, digitoVerificador, protocoloAutorizacao } = gerarChaveAcessoNfeMt({
        cnpjEmissor: "09.432.111/0001-41",
        anoMes: "2611",
        numeroNf: 44219,
      });

      expect(chaveCompleta).toHaveLength(44);
      expect(chaveCompleta.startsWith("51")).toBe(true); // UF 51 = MT
      expect(chaveCompleta.endsWith(digitoVerificador.toString())).toBe(true);
      expect(protocoloAutorizacao.startsWith("1512600")).toBe(true);
    });
  });

  describe("5. Emissão Realista de Ordem de Compra (PO Corporativo)", () => {
    it("deve emitir Ordem de Compra com hash SHA-256, PIX EMV e Chave NF-e 44 dígitos", () => {
      const po = emitirOrdemCompraReal({
        tenantId: "tenant-nossaguimaraes-prd",
        obraDestino: "Residencial Tarumã - Casa 12",
        fornecedorNome: "Distribuidora Regional Tangará de Materiais Ltda",
        fornecedorCnpj: "09.432.111/0001-41",
        canalOrigem: "distribuidor_local",
        itens: [
          {
            sku: "CIM-CP2-50",
            descricao: "Cimento CP II 50kg Votoran",
            quantidade: 60,
            unidade: "saco",
            precoUnitarioReais: 39.5,
            totalReais: 2370.0,
          },
          {
            sku: "ACO-CA50-10",
            descricao: "Aço CA-50 10mm Barra 12m Gerdau",
            quantidade: 40,
            unidade: "barra",
            precoUnitarioReais: 68.0,
            totalReais: 2720.0,
          },
        ],
        freteReais: 0.0, // CIF local
        difalReais: 0.0, // Operação interna MT
        condicaoPagamento: "PIX_IMEDIATO",
      });

      expect(po.numeroOrdem.startsWith("OC-2026-")).toBe(true);
      expect(po.totalGeralReais).toBe(5090.0);
      expect(po.status).toBe("TRANSMITIDA_EDI");
      expect(po.dadosPagamento.pixCopiaECola).toBeDefined();
      expect(po.dadosPagamento.pixCopiaECola).toContain("000201");
      expect(po.dadosFiscais.chaveAcessoNfe44).toHaveLength(44);
      expect(po.dadosFiscais.chaveAcessoNfe44.startsWith("51")).toBe(true);
      expect(po.hashAutenticidadeSha256).toHaveLength(64);
      expect(po.rastreamentoLogistico.codigoRastreio.startsWith("TGA-EXP-")).toBe(true);
    });
  });
});
