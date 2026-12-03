import { createHash, randomBytes } from "node:crypto";
import { describe, expect, it } from "vitest";
import {
  doUsuario,
  lerResultadoSincronizacao,
  montarLotes,
  novoRegistro,
  problemasNumeros,
  referenciasAnexo,
  saudeValida,
  separarFotos,
  validarCaptacao,
} from "../campo-tablet/www/logica.js";

// Correções da avaliação do APK 5.5.0 (P0 e P1), cada uma com o critério de aceite da avaliação.

const fotoSintetica = (bytes) => `data:image/jpeg;base64,${randomBytes(bytes).toString("base64")}`;

describe("P0 · dados de quem usa o aparelho", () => {
  it("cada pessoa só vê os próprios registros (e ninguém vê os sem autor)", () => {
    const regs = [
      { id: "1", usuarioId: "a" },
      { id: "2", usuarioId: "b" },
      { id: "3", usuarioId: null },
    ];
    expect(doUsuario(regs, "a").map((r) => r.id)).toEqual(["1"]);
    expect(doUsuario(regs, "b").map((r) => r.id)).toEqual(["2"]);
    expect(doUsuario(regs, null)).toEqual([]);
  });
});

describe("P0 · vistoria com muitas fotos", () => {
  it("as fotos saem do registro: 2 salas com 5 fotos cabem num lote pequeno", async () => {
    // O cenário da avaliação: 10 fotos de ~650 KB davam um lote de 6,5 MB (acima de 6 MB).
    const ambientes = ["Sala 1", "Sala 2"].map((nome) => ({
      nome,
      estado: "bom",
      observacao: "",
      fotos: Array.from({ length: 5 }, () => fotoSintetica(480_000)),
    }));
    const bruto = {
      tipo: "entrada",
      imovelReferencia: "CN-1",
      ambientes,
      acompanhanteNome: "",
      assinaturaAcompanhante: null,
      posicao: null,
    };
    expect(JSON.stringify(bruto).length).toBeGreaterThan(6_000_000);

    const { conteudo, anexos } = await separarFotos(bruto);
    expect(anexos).toHaveLength(10);
    for (const a of anexos) expect(a.sha256).toBe(createHash("sha256").update(a.dados).digest("hex"));
    expect(referenciasAnexo(conteudo)).toEqual(anexos.map((a) => a.sha256));
    const reg = await novoRegistro("vistoria", conteudo);
    expect(JSON.stringify(reg).length).toBeLessThan(10_000);
    expect(montarLotes([reg])).toHaveLength(1);
    // O original não é alterado e a assinatura (não é foto do imóvel) fica no registro.
    expect(bruto.ambientes[0].fotos[0]).toMatch(/^data:image/);
  });

  it("separar de novo não muda nada: a mesma foto tem sempre a mesma referência", async () => {
    const f = fotoSintetica(1000);
    const a = await separarFotos({ fotos: [f, f] });
    expect(a.anexos).toHaveLength(1);
    const b = await separarFotos(a.conteudo);
    expect(b.anexos).toHaveLength(0);
    expect(b.conteudo).toEqual(a.conteudo);
  });
});

describe("P1 · respostas da plataforma", () => {
  it("/saude com HTML (ou sem ok) não é plataforma conectada", () => {
    expect(saudeValida({ ok: true, modulos: [] })).toBe(true);
    expect(saudeValida(null)).toBe(false);
    expect(saudeValida("<html>Wi-Fi do hotel</html>")).toBe(false);
    expect(saudeValida({ status: "up" })).toBe(false);
  });

  it("só sai da fila o registro confirmado individualmente", () => {
    const enviados = [{ id: "a" }, { id: "b" }, { id: "c" }, { id: "d" }];
    const { porId, semConfirmacao } = lerResultadoSincronizacao(enviados, {
      resultados: [
        { id: "a", situacao: "gravado" },
        { id: "b", situacao: "rejeitado", motivo: "Campo inválido: bairro." },
        { id: "c", situacao: "aguardando_fotos", motivo: "Faltam 1 foto(s)." },
        { id: "x", situacao: "gravado" },
      ],
    });
    expect(porId.get("a")).toEqual({ situacao: "sincronizado", motivo: null });
    expect(porId.get("b")?.situacao).toBe("rejeitado");
    expect(porId.get("c")?.situacao).toBe("pendente");
    expect(semConfirmacao).toEqual(["d"]);
  });

  it("resposta sem resultados por registro não confirma nada", () => {
    const enviados = [{ id: "a" }, { id: "b" }];
    for (const resp of [{ ok: true }, null, { resultados: "x" }]) {
      const r = lerResultadoSincronizacao(enviados, resp);
      expect(r.porId.size).toBe(0);
      expect(r.semConfirmacao).toEqual(["a", "b"]);
    }
  });
});

describe("P1 · captação com números coerentes", () => {
  const base = {
    proprietarioNome: "Pessoa Fictícia",
    proprietarioTelefone: "65999990000",
    endereco: "Rua Fictícia, 1",
    bairro: "Centro",
    tipo: "casa",
    finalidade: "venda",
    autorizacaoProprietario: true,
  };
  it("recusa preço, quartos e área negativos ou quebrados", () => {
    expect(problemasNumeros({ valorPretendido: -1 })).toHaveLength(1);
    expect(problemasNumeros({ quartos: -2 })).toHaveLength(1);
    expect(problemasNumeros({ quartos: 2.5 })).toHaveLength(1);
    expect(problemasNumeros({ areaM2: -10 })).toHaveLength(1);
    expect(problemasNumeros({ areaM2: 0 })).toHaveLength(1);
    expect(validarCaptacao({ ...base, valorPretendido: -1, quartos: -1, areaM2: -1 })).toHaveLength(3);
  });
  it("aceita vazio e valores válidos", () => {
    expect(validarCaptacao({ ...base, valorPretendido: null, quartos: null, areaM2: null })).toEqual([]);
    expect(validarCaptacao({ ...base, valorPretendido: 450_000, quartos: 0, areaM2: 120.5 })).toEqual([]);
  });
});
