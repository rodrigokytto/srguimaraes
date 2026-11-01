import { expect, it } from "vitest";
import { diagnosticarProntidao } from "./prontidao.ts";

it("não apresenta capacidades ausentes como integradas nem inventa passivo da Dino", () => {
  const d = diagnosticarProntidao({
    perfilCadastrado: false,
    servicoCadastrado: false,
    ambiente: "homologacao",
    pendenciasNfse: ["Credencial ausente"],
  });
  expect(d.find((x) => x.id === "nfce")?.estado).toBe("nao_implementado");
  expect(d.find((x) => x.id === "sped")?.estado).toBe("nao_implementado");
  expect(d.find((x) => x.id === "nfse")?.pendencias).toContain("Credencial ausente");
  expect(JSON.stringify(d)).not.toMatch(/Dino|sete|7 pedidos/);
});
it("configuração completa em homologação não significa emissão em produção", () => {
  const d = diagnosticarProntidao({
    perfilCadastrado: true,
    servicoCadastrado: true,
    ambiente: "homologacao",
    pendenciasNfse: [],
  });
  expect(d.find((x) => x.id === "nfse")?.estado).toBe("homologacao_configurada");
});
it("ambiente produção com pendência continua bloqueado", () => {
  const d = diagnosticarProntidao({
    perfilCadastrado: true,
    servicoCadastrado: true,
    ambiente: "producao",
    pendenciasNfse: ["Homologar antes de liberar"],
  });
  expect(d.find((x) => x.id === "nfse")?.estado).toBe("pendente");
});
