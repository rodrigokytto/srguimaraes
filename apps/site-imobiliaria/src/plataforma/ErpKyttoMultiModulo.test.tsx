import { renderToStaticMarkup } from "react-dom/server";
import { MemoryRouter } from "react-router-dom";
import { describe, expect, it } from "vitest";
import ErpKyttoMultiModulo from "./ErpKyttoMultiModulo";

describe("ErpKyttoMultiModulo - Operação do Dia & Resiliência", () => {
  it("renderiza sem quebrar na rota de operacao_dia", () => {
    const html = renderToStaticMarkup(
      <MemoryRouter initialEntries={["/plataforma/erp?area=resolve_servicos&tab=operacao_dia"]}>
        <ErpKyttoMultiModulo />
      </MemoryRouter>,
    );
    expect(html).toContain("Resolve");
    expect(html).toContain("Quadro do Dia, Torre de Despacho &amp; OS 360");
  });

  it("renderiza na visao despacho sem falhar", () => {
    const html = renderToStaticMarkup(
      <MemoryRouter initialEntries={["/plataforma/erp?area=resolve_servicos&tab=operacao_dia&visao=despacho"]}>
        <ErpKyttoMultiModulo />
      </MemoryRouter>,
    );
    expect(html).toContain("Frota Oficial Resolve em Campo");
    expect(html).toContain("1. Triagem &amp; Recepção");
    expect(html).toContain("5. Concluída &amp; NFS-e");
  });

  it("renderiza na visao cards sem falhar", () => {
    const html = renderToStaticMarkup(
      <MemoryRouter initialEntries={["/plataforma/erp?area=resolve_servicos&tab=operacao_dia&visao=cards"]}>
        <ErpKyttoMultiModulo />
      </MemoryRouter>,
    );
    expect(html).toContain("Grade 360");
  });

  it("renderiza com modal de orcamento ativado sem quebrar", () => {
    const html = renderToStaticMarkup(
      <MemoryRouter initialEntries={["/plataforma/erp?area=resolve_servicos&tab=operacao_dia&modal=orcamento"]}>
        <ErpKyttoMultiModulo />
      </MemoryRouter>,
    );
    expect(html).toContain("Orçamento Express");
  });

  it("renderiza com modal de certificado ativado sem quebrar", () => {
    const html = renderToStaticMarkup(
      <MemoryRouter initialEntries={["/plataforma/erp?area=resolve_servicos&tab=operacao_dia&modal=certificado"]}>
        <ErpKyttoMultiModulo />
      </MemoryRouter>,
    );
    expect(html).toContain("Certificado");
  });
});
