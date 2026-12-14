import { renderToStaticMarkup } from "react-dom/server";
import { MemoryRouter } from "react-router-dom";
import { describe, expect, it } from "vitest";
import {
  ContextoMarca,
  MARCA_CASA_NOVA_PADRAO,
  MARCA_GAMA_PATRIMONIAL,
  MARCA_GUIMARAES_CONSTRUTORA,
} from "../lib/marca";
import ErpKyttoMultiModulo from "./ErpKyttoMultiModulo";

/** Renderiza o ERP na empresa Resolve (site "resolve"), dona do módulo de serviços. */
const naEmpresaResolve = (rota: string) =>
  renderToStaticMarkup(
    <ContextoMarca.Provider value={MARCA_CASA_NOVA_PADRAO}>
      <MemoryRouter initialEntries={[rota]}>
        <ErpKyttoMultiModulo />
      </MemoryRouter>
    </ContextoMarca.Provider>,
  );

const naGuimaraes = (rota: string) =>
  renderToStaticMarkup(
    <ContextoMarca.Provider value={MARCA_GUIMARAES_CONSTRUTORA}>
      <MemoryRouter initialEntries={[rota]}>
        <ErpKyttoMultiModulo />
      </MemoryRouter>
    </ContextoMarca.Provider>,
  );

describe("ErpKyttoMultiModulo - Operação do Dia & Resiliência", () => {
  it("renderiza sem quebrar na rota de operacao_dia", () => {
    const html = naEmpresaResolve("/plataforma/erp?area=resolve_servicos&tab=operacao_dia");
    expect(html).toContain("Quadro do Dia");
  });

  it("renderiza na visao despacho sem falhar", () => {
    const html = naEmpresaResolve("/plataforma/erp?area=resolve_servicos&tab=operacao_dia&visao=despacho");
    expect(html).toContain("Frota Oficial Resolve em Campo");
    expect(html).toContain("1. Triagem &amp; Recepção");
    expect(html).toContain("5. Concluída &amp; NFS-e");
  });

  it("renderiza na visao cards sem falhar", () => {
    const html = naEmpresaResolve("/plataforma/erp?area=resolve_servicos&tab=operacao_dia&visao=cards");
    expect(html).toContain("Grade 360");
  });

  it("renderiza com modal de orcamento ativado sem quebrar", () => {
    const html = naEmpresaResolve("/plataforma/erp?area=resolve_servicos&tab=operacao_dia&modal=orcamento");
    expect(html).toContain("Orçamento Express");
  });

  it("renderiza com modal de certificado ativado sem quebrar", () => {
    const html = naEmpresaResolve("/plataforma/erp?area=resolve_servicos&tab=operacao_dia&modal=certificado");
    expect(html).toContain("Certificado");
  });

  it("renderiza no contexto Gama Patrimonial com identidade oficial e botões corretos", () => {
    const html = renderToStaticMarkup(
      <ContextoMarca.Provider value={MARCA_GAMA_PATRIMONIAL}>
        <MemoryRouter initialEntries={["/plataforma/erp?area=visao_geral"]}>
          <ErpKyttoMultiModulo />
        </MemoryRouter>
      </ContextoMarca.Provider>,
    );
    expect(html).toContain("Gama Patrimonial · Gestão Imobiliária &amp; Soluções Financeiras ERP");
    expect(html).toContain("ERP GAMA PATRIMONIAL");
    expect(html).toContain("Mesa de Consórcios");
    expect(html).toContain("Acervo de Imóveis");
    expect(html).toContain("Grupo Gama Patrimonial (Consolidado)");
  });

  it("renderiza a aba de consórcios no ERP com painel de consórcios e administradoras BACEN", () => {
    const html = renderToStaticMarkup(
      <ContextoMarca.Provider value={MARCA_GAMA_PATRIMONIAL}>
        <MemoryRouter initialEntries={["/plataforma/erp?area=consorcios&tab=geral"]}>
          <ErpKyttoMultiModulo />
        </MemoryRouter>
      </ContextoMarca.Provider>,
    );
    expect(html).toContain("Consórcios &amp; Soluções Financeiras");
    expect(html).toContain("Marcos Vinicius de Oliveira");
    expect(html).toContain("PESADOS AGRO");
  });

  it("na Guimarães não existe a aba Resolve nem a Loja Resolve, e a URL cai na visão geral", () => {
    const html = naGuimaraes("/plataforma/erp?area=resolve_servicos&tab=operacao_dia");
    expect(html).not.toContain("Resolve &amp; Obras 360");
    expect(html).not.toContain("Quadro do Dia");
    expect(html).not.toContain("Resolve Casa Nova");
    expect(html).toContain("Guimarães Construtora · ERP de Engenharia, Financeiro &amp; Suprimentos");
    expect(html).toContain("Guimarães Construtora &amp; Engenharia (empresa autenticada)");
  });
});
