import { createHash } from "node:crypto";
import { describe, expect, it } from "vitest";
import {
  avaliarPosicao,
  canonico,
  conferirPin,
  ehGestor,
  gerarHashPin,
  lerSessaoDoToken,
  minutosBloqueado,
  montarLotes,
  normalizarTelefone,
  novoRegistro,
  paraNumero,
  problemaPin,
  registrarFalhaPin,
  resumoFila,
  separarPorAutor,
  simular,
  statusFila,
  validarCaptacao,
  validarCliente,
} from "../campo-tablet/www/logica.js";
import { sugerirCamposOcr } from "../campo-tablet/www/ocr-campo.js";

describe("simulador", () => {
  const base = { valorImovel: 400_000, entrada: 80_000, taxaAnualPct: 10.5, prazoMeses: 360, sistema: "SAC" };

  it("aceita entrada zero de verdade e avisa, sem trocar por 20%", () => {
    const r = simular({ ...base, entrada: 0 });
    expect(r.erros).toEqual([]);
    expect(r.financiado).toBe(400_000);
    expect(r.avisos[0]).toContain("Entrada de 0,0%");
  });

  it("exige a taxa informada pelo usuário (não há taxa fixa no app)", () => {
    expect(simular({ ...base, taxaAnualPct: null }).erros).toContain(
      "Informe a taxa de juros anual do banco (ex.: 10,5).",
    );
  });

  it("SAC: primeira parcela = amortização + juros do saldo; última menor", () => {
    const r = simular(base);
    const i = 1.105 ** (1 / 12) - 1;
    expect(r.primeiraParcela).toBeCloseTo(320_000 / 360 + 320_000 * i, 6);
    expect(r.ultimaParcela).toBeLessThan(r.primeiraParcela);
  });

  it("PRICE: parcela constante e total = parcela × prazo", () => {
    const r = simular({ ...base, sistema: "PRICE" });
    expect(r.primeiraParcela).toBeCloseTo(r.ultimaParcela, 8);
    expect(r.totalPago).toBeCloseTo(r.primeiraParcela * 360, 4);
  });

  it("recusa entrada maior que o imóvel e prazo fora da faixa", () => {
    const r = simular({ ...base, entrada: 500_000, prazoMeses: 500 });
    expect(r.erros).toEqual(
      expect.arrayContaining(["A entrada precisa ser menor que o valor do imóvel.", "Prazo entre 12 e 420 meses."]),
    );
  });
});

describe("entradas digitadas", () => {
  it("lê números em pt-BR", () => {
    expect(paraNumero("1.234.567,89")).toBe(1234567.89);
    expect(paraNumero("450.000")).toBe(450000);
    expect(paraNumero("8,5")).toBe(8.5);
    expect(paraNumero("R$ 0")).toBe(0);
    expect(paraNumero("")).toBeNull();
    expect(paraNumero("abc")).toBeNull();
  });

  it("telefone com DDD", () => {
    expect(normalizarTelefone("(65) 99999-0000")).toBe("65999990000");
    expect(normalizarTelefone("9999-0000")).toBeNull();
  });

  it("captação e cliente exigem autorização/consentimento", () => {
    const cap = {
      proprietarioNome: "Fulano",
      proprietarioTelefone: "65 99999 0000",
      endereco: "Rua A, 1",
      bairro: "Centro",
      tipo: "casa",
      finalidade: "venda",
      autorizacaoProprietario: false,
    };
    expect(validarCaptacao(cap)).toEqual(["Autorização do proprietário para o cadastro e o contato."]);
    expect(validarCaptacao({ ...cap, autorizacaoProprietario: true })).toEqual([]);
    expect(validarCliente({ nome: "Fulano", telefone: "65999990000", consentimentoContato: false })).toHaveLength(1);
  });
});

describe("GPS", () => {
  it("sem posição real não há check-in; precisão baixa gera aviso", () => {
    expect(avaliarPosicao(null).valida).toBe(false);
    expect(avaliarPosicao({ latitude: -14.6, longitude: -57.5, precisaoMetros: 12 })).toEqual({
      valida: true,
      aviso: null,
    });
    expect(avaliarPosicao({ latitude: -14.6, longitude: -57.5, precisaoMetros: 450 }).aviso).toContain("±450 m");
  });
});

describe("fila e sincronização", () => {
  it("contadores vêm dos registros guardados", () => {
    const r = resumoFila([
      { tipo: "checkin", situacao: "pendente" },
      { tipo: "checkin", situacao: "sincronizado" },
      { tipo: "captacao", situacao: "rejeitado" },
    ]);
    expect(r.pendentes).toBe(1);
    expect(r.rejeitados).toBe(1);
    expect(r.porTipo.checkin).toEqual({ pendente: 1, sincronizado: 1, rejeitado: 0 });
    expect(r.porTipo.vistoria).toEqual({ pendente: 0, sincronizado: 0, rejeitado: 0 });
  });

  it("mantém as recusas visíveis no topo mesmo sem registros na fila", () => {
    const soRecusa = { pendentes: 0, rejeitados: 1 };
    expect(statusFila(soRecusa)).toEqual({ texto: "1 para corrigir", emAberto: 1 });
    expect(statusFila({ ...soRecusa, pendentes: 2 })).toEqual({ texto: "2 a enviar · 1 para corrigir", emAberto: 3 });
    expect(statusFila({ pendentes: 0, rejeitados: 0 })).toEqual({ texto: "Tudo enviado", emAberto: 0 });
  });

  it("divide em lotes por tamanho e quantidade", () => {
    const itens = Array.from({ length: 5 }, (_, i) => ({ id: i, dado: "x".repeat(100) }));
    expect(montarLotes(itens, 250, 50).map((l) => l.length)).toEqual([2, 2, 1]);
    expect(montarLotes(itens, 10_000, 2).map((l) => l.length)).toEqual([2, 2, 1]);
  });

  it("SHA-256 do registro é o mesmo que o servidor calcula", async () => {
    const r = await novoRegistro("cliente", { b: 2, a: 1 }, new Date("2026-12-01T10:00:00Z"), "id-1");
    const esperado = createHash("sha256")
      .update(canonico({ id: "id-1", tipo: "cliente", criadoEm: "2026-12-01T10:00:00.000Z", conteudo: { a: 1, b: 2 } }))
      .digest("hex");
    expect(r.sha256).toBe(esperado);
  });
});

describe("sessão", () => {
  it("lê permissões do token base64url e reconhece gestor", () => {
    const corpo = Buffer.from(
      JSON.stringify({ permissoes: ["*"], expiraEm: 99, usuarioId: "u1", nome: "Zé" }),
    ).toString("base64url");
    expect(lerSessaoDoToken(`${corpo}.assinatura`)).toEqual({ permissoes: ["*"], expiraEm: 99, usuarioId: "u1" });
    expect(lerSessaoDoToken("lixo")).toBeNull();
    expect(ehGestor(["*"])).toBe(true);
    expect(ehGestor(["imobiliaria.ler"])).toBe(false);
  });
});

describe("modo offline com PIN (C05)", () => {
  it("recusa PIN curto, sequência e números repetidos", () => {
    expect(problemaPin("12")).toContain("4 a 8");
    expect(problemaPin("1234")).toContain("sequência");
    expect(problemaPin("9876")).toContain("sequência");
    expect(problemaPin("5555")).toContain("iguais");
    expect(problemaPin("7351")).toBeNull();
  });

  it("guarda só o hash do PIN e confere sem guardar o PIN", async () => {
    const h = await gerarHashPin("7351", new Uint8Array(16), 1000);
    expect(JSON.stringify(h)).not.toContain("7351");
    expect(await conferirPin("7351", h)).toBe(true);
    expect(await conferirPin("7352", h)).toBe(false);
    expect(await conferirPin("7351", null)).toBe(false);
  });

  it("bloqueia depois de 5 PINs errados seguidos", () => {
    let ident = { falhas: 0, bloqueadoAte: 0 };
    for (let i = 0; i < 4; i++) ident = registrarFalhaPin(ident, 1_000);
    expect(minutosBloqueado(ident, 1_000)).toBe(0);
    ident = registrarFalhaPin(ident, 1_000);
    expect(minutosBloqueado(ident, 1_000)).toBe(15);
    expect(minutosBloqueado(ident, 1_000 + 15 * 60_000)).toBe(0);
  });

  it("sincroniza só os registros de quem está logado", () => {
    const r = separarPorAutor([{ id: 1, usuarioId: "a" }, { id: 2, usuarioId: "b" }, { id: 3 }], "a");
    expect(r.meus.map((x) => x.id)).toEqual([1]);
    expect(r.deOutros.map((x) => x.id)).toEqual([2]);
    expect(r.semAutor.map((x) => x.id)).toEqual([3]);
  });
});

describe("sugestões revisáveis da leitura do documento", () => {
  it("reconhece rótulos da captação e ignora identificadores sem campo", () => {
    const texto =
      "Nome do proprietário: Pessoa Fictícia\nEndereço do imóvel: Rua Exemplo, 10\nBairro: Centro\nCPF: 000.000.000-00";
    expect(sugerirCamposOcr("form-captacao", texto).map(({ nome, valor }) => [nome, valor])).toEqual([
      ["proprietarioNome", "Pessoa Fictícia"],
      ["endereco", "Rua Exemplo, 10"],
      ["bairro", "Centro"],
    ]);
    expect(sugerirCamposOcr("form-cliente", "NOME COMPLETO: Cliente Fictício")[0]).toMatchObject({
      nome: "nome",
      valor: "Cliente Fictício",
    });
  });
});
