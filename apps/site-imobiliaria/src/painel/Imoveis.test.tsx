import { describe, expect, it } from "vitest";
import type { ImovelAdmin } from "../lib/api";
import { calcularDiasCarteira, obterColunasImoveis, verificarVideoImovel } from "./Imoveis";

describe("Imoveis - Diferenciação Multi-tenant Guimarães Construtora vs Gama Patrimonial", () => {
  const imovelMock = {
    id: "imob-001",
    codigo: "CA2660",
    titulo: "Casa Alto Padrão no Tarumã",
    tipo: "casa",
    status: "publicado",
    slug: "casa-taruma-ca2660",
    bairro: "Jardim Tarumã",
    cidade: "Tangará da Serra",
    uf: "MT",
    precoVenda: 850000,
    fotos: [{ url: "https://exemplo.com/foto1.jpg" }],
    validacao: { ok: true, erros: [], avisos: [] },
  } as unknown as ImovelAdmin;

  it("calcula dias na carteira corretamente", () => {
    const dias = calcularDiasCarteira(imovelMock);
    expect(typeof dias).toBe("number");
    expect(dias).toBeGreaterThanOrEqual(0);
  });

  it("verificarVideoImovel identifica imóveis oficiais com vídeo do projeto", () => {
    const info = verificarVideoImovel(imovelMock);
    expect(info.temVideo).toBe(true);
    expect(info.projetoId).toBe("c2660000-0001-4000-8000-000000002660");
  });

  it("verificarVideoImovel retorna falso para imóvel sem vídeo", () => {
    const semVideo = { ...imovelMock, codigo: "CA9999", id: "sem-video-id" } as unknown as ImovelAdmin;
    const info = verificarVideoImovel(semVideo);
    expect(info.temVideo).toBe(false);
  });

  it("obterColunasImoveis para Guimarães Construtora (!ehGama) não inclui botão de consórcio e mantém QR Code, Vídeo IA e Vistoria", () => {
    const colunas = obterColunasImoveis(
      () => {},
      () => {},
      () => {},
      () => {},
      () => {},
      false, // ehGama = false (Guimarães Construtora)
      "/plataforma",
    );
    const colAcoes = colunas.find((c) => c.id === "acoesRapidas");
    expect(colAcoes).toBeDefined();

    const cellFn = colAcoes!.cell as (info: { row: { original: ImovelAdmin } }) => any;
    const jsx = cellFn({ row: { original: imovelMock } });
    const str = JSON.stringify(jsx);
    expect(str).not.toContain("Consórcio");
    expect(str).toContain("QR Code");
    expect(str).toContain("Vídeo IA");
    expect(str).toContain("Vistoria");
    expect(str).not.toContain("Vistoria IA");
  });

  it("obterColunasImoveis para Gama (ehGama) inclui botão de consórcio e não inclui QR Code/Vídeo IA", () => {
    const colunas = obterColunasImoveis(
      () => {},
      () => {},
      () => {},
      () => {},
      () => {},
      true, // ehGama = true (Gama)
      "/plataforma",
    );
    const colAcoes = colunas.find((c) => c.id === "acoesRapidas");
    expect(colAcoes).toBeDefined();

    const cellFn = colAcoes!.cell as (info: { row: { original: ImovelAdmin } }) => any;
    const jsx = cellFn({ row: { original: imovelMock } });
    const str = JSON.stringify(jsx);
    expect(str).toContain("Consórcio");
    expect(str).not.toContain("QR Code");
    expect(str).toContain("Vistoria");
  });
});
