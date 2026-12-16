import { renderToStaticMarkup } from "react-dom/server";
import { MemoryRouter } from "react-router-dom";
import { describe, expect, it, vi } from "vitest";
import ModalCadastroObra from "./ModalCadastroObra";

describe("ModalCadastroObra - Cadastro & Gestão Completa de Obras", () => {
  const ufsMock = ["MT", "SP", "RJ", "DF", "GO", "MS", "PR", "SC", "RS"];

  it("não renderiza nada quando aberto=false", () => {
    const html = renderToStaticMarkup(
      <MemoryRouter>
        <ModalCadastroObra aberto={false} aoFechar={vi.fn()} aoSalvar={vi.fn()} ufs={ufsMock} />
      </MemoryRouter>,
    );
    expect(html).toBe("");
  });

  it("renderiza cabeçalho, seções de engenharia, CEP e cliente quando aberto=true", () => {
    const html = renderToStaticMarkup(
      <MemoryRouter>
        <ModalCadastroObra
          aberto={true}
          aoFechar={vi.fn()}
          aoSalvar={vi.fn()}
          ufs={ufsMock}
          proximoCodigoSugerido="OB-04"
        />
      </MemoryRouter>,
    );

    expect(html).toContain("Novo Empreendimento &amp; Obra");
    expect(html).toContain("1. Identificação do Empreendimento");
    expect(html).toContain("2. Localização &amp; Endereço da Obra (Todos os CEPs do Brasil)");
    expect(html).toContain("3. Cliente Atrelado à Obra");
    expect(html).toContain("4. Engenharia, Metragens &amp; Prazos Contratuais");
    expect(html).toContain("5. Governança Orçamentária &amp; Travas de Compra");
    expect(html).toContain("OB-04");
    expect(html).toContain("Buscar CEP");
    expect(html).toContain("Buscar no Cadastro de Clientes");
    expect(html).toContain("+ Cadastrar Novo Cliente Agora");
  });

  it("renderiza modo de edição quando recebe obraParaEditar", () => {
    const obraMock = {
      id: "obra-teste-123",
      codigo: "OB-99",
      nome: "Residencial Guimarães Teste",
      tipo: "casa_venda" as const,
      endereco: {
        logradouro: "Rua das Palmeiras",
        numero: "100",
        bairro: "Centro",
        cidade: "Tangará da Serra",
        uf: "MT",
        cep: "78300-000",
      },
      clientePessoaId: null,
      inicioPrevisto: "2025-01-01",
      fimPrevisto: "2026-06-30",
      responsavelTecnico: {
        nome: "Eng. Rodrigo Ribeiro Gonçalves",
        registro: "CREA-MT 039218/D",
      },
      areaConstruidaM2: 4500,
      controleOrcamento: {
        alertaPct: 90,
        bloquearEstouro: true,
      },
    };

    const html = renderToStaticMarkup(
      <MemoryRouter>
        <ModalCadastroObra
          aberto={true}
          aoFechar={vi.fn()}
          aoSalvar={vi.fn()}
          ufs={ufsMock}
          obraParaEditar={obraMock}
        />
      </MemoryRouter>,
    );

    expect(html).toContain("Editar Empreendimento · OB-99");
    expect(html).toContain("Residencial Guimarães Teste");
    expect(html).toContain("Rua das Palmeiras");
    expect(html).toContain("78300-000");
    expect(html).toContain("Atualizar Dados da Obra");
  });
});
