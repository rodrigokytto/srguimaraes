import { describe, expect, it } from "vitest";
import { ServicoConsulta360 } from "./servico.ts";

describe("Resolvedor Real OSINT & Validação Criptográfica RFB / BrasilAPI / DataJud", () => {
  const servico = new ServicoConsulta360();

  it("CPF sem base legal nem fonte contratada: não devolve dossiê de pessoa real nem dados inventados", async () => {
    const servico = new ServicoConsulta360();
    const dossie = await servico.consultar({ documentoOuNome: "28563492187", tipoEntrada: "CPF" } as never, "t1");
    const texto = JSON.stringify(dossie);
    expect(texto).not.toMatch(/RODRIGO RIBEIRO|LUCAS DOS PASSOS|linkedin\.com\/in\/(lucaspassos|rodrigo)/i);
  });

  it("deve resolver o CNPJ 53338003000104 (Kytto - Patrícia Ferrari Paulino Gonçalves) sem sócios fictícios", async () => {
    const dossie = await servico.consultar({
      cnpj: "53338003000104",
      forcarAtualizacao: true,
    });

    expect(dossie.identificacao.nomeCompleto).toBe("PATRICIA FERRARI PAULINO GONCALVES");
    expect(dossie.societarioQsa.length).toBe(1);
    expect(dossie.societarioQsa[0]?.cnpjEmpresa).toBe("53.338.003/0001-04");
    const nomesOutrosSocios = dossie.societarioQsa[0]?.outrosSocios.map((s) => s.nome) || [];
    expect(nomesOutrosSocios).not.toContain("CARLOS EDUARDO SILVEIRA");
    expect(nomesOutrosSocios).not.toContain("FERNANDA LIMA GONCALVES");
  }, 25000);
});
