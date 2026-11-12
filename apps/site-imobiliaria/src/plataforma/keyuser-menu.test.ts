import { describe, expect, it } from "vitest";
import { type Acesso, podeVer } from "./navegacao.ts";
import { NAV_SECTIONS } from "./navigation.config.ts";

describe("Key User de Imóveis e Isolamento Multitenant - Frontend", () => {
  it("garante que o escopo keyuser.imoveis.apenas enxerga exclusivamente a tela de Imóveis no menu", () => {
    const acessoKeyUser: Acesso = {
      permissoes: [
        "imobiliaria.ler",
        "imobiliaria.imovel.gravar",
        "imobiliaria.imovel.publicar",
        "documentos.ler",
        "documentos.enviar",
        "keyuser.imoveis.apenas",
      ],
      modulos: ["imobiliaria", "pessoas", "construtora", "fiscal"],
    };

    const secaoImoveis = NAV_SECTIONS.find((s) => s.label === "Imóveis")!;
    expect(secaoImoveis).toBeDefined();
    expect(podeVer(acessoKeyUser, secaoImoveis)).toBe(true);

    // Todas as outras telas devem ser estritamente bloqueadas para o Key User
    const secaoHoje = NAV_SECTIONS.find((s) => s.label === "Hoje")!;
    expect(podeVer(acessoKeyUser, secaoHoje)).toBe(false);

    const secaoPedidos = NAV_SECTIONS.find((s) => s.label === "Pedidos")!;
    expect(podeVer(acessoKeyUser, secaoPedidos)).toBe(false);

    const secaoConstrutora = NAV_SECTIONS.find((s) => s.label === "Obras")!;
    if (secaoConstrutora) {
      expect(podeVer(acessoKeyUser, secaoConstrutora)).toBe(false);
    }

    const secaoFiscal = NAV_SECTIONS.find((s) => s.label === "NFS-e e recibos")!;
    if (secaoFiscal) {
      expect(podeVer(acessoKeyUser, secaoFiscal)).toBe(false);
    }
  });
});
