import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { ModalRelatorioProprietario } from "../components/ModalRelatorioProprietario";
import type { ImovelAdmin } from "../lib/api";
import { AtalhosTeclado } from "./AtalhosTeclado";
import { ConfirmarAcao } from "./ConfirmarAcao";
import { EstadoVazio } from "./EstadoVazio";
import { ExportadorRelatorio } from "./ExportadorRelatorio";
import { ScoreRiscoFornecedor } from "./ScoreRiscoFornecedor";
import { SkeletonTabela } from "./Skeleton";
import { TrilhaDeMigalhas } from "./TrilhaDeMigalhas";

describe("contratos dos componentes reutilizáveis", () => {
  it("anuncia o estado vazio sem oferecer uma ação sem destino", () => {
    const html = renderToStaticMarkup(<EstadoVazio titulo="Sem propostas" acaoRotulo="Adicionar" />);
    expect(html).toContain('role="status"');
    expect(html).toContain("Sem propostas");
    expect(html).not.toContain("<button");
  });

  it("anuncia o carregamento da tabela", () => {
    const html = renderToStaticMarkup(<SkeletonTabela linhas={2} />);
    expect(html).toContain('aria-busy="true"');
    expect(html).toContain('aria-label="Carregando tabela..."');
    expect(html.match(/height:42px/g)).toHaveLength(2);
  });

  it("confirma ações somente na interação e apresenta justificativa no diálogo", () => {
    const aoConfirmar = vi.fn();
    const aoCancelar = vi.fn();
    expect(
      renderToStaticMarkup(<ConfirmarAcao aberto={false} aoConfirmar={aoConfirmar} aoCancelar={aoCancelar} />),
    ).toBe("");
    const html = renderToStaticMarkup(<ConfirmarAcao aberto aoConfirmar={aoConfirmar} aoCancelar={aoCancelar} />);
    expect(html).toContain('aria-modal="true"');
    expect(html).toContain('for="confirmar-acao-motivo"');
    expect(aoConfirmar).not.toHaveBeenCalled();
    expect(aoCancelar).not.toHaveBeenCalled();
  });

  it("distingue os destinos da página atual na trilha de navegação", () => {
    const html = renderToStaticMarkup(
      <TrilhaDeMigalhas itens={[{ rotulo: "Plataforma", href: "/plataforma" }, { rotulo: "Suprimentos" }]} />,
    );
    expect(html).toContain('href="/plataforma"');
    expect(html).toMatch(/aria-current="page"[^>]*>Suprimentos</);
  });

  it("permite ocultar a legenda de atalhos", () => {
    expect(renderToStaticMarkup(<AtalhosTeclado exibirLegenda={false} />)).toBe("");
    expect(renderToStaticMarkup(<AtalhosTeclado />)).toContain("Ctrl+K");
  });

  it("distingue certidão não consultada de certidão regular", () => {
    const html = renderToStaticMarkup(
      <ScoreRiscoFornecedor
        fornecedorNome="Fornecedor fictício"
        fornecedorCnpj="Não informado"
        score={70}
        certidoes={[{ orgao: "SEFAZ-MT", status: "nao_consultada" }]}
      />,
    );
    expect(html).toContain("Não consultada");
    expect(html).not.toContain(">Regular<");
    expect(html).not.toContain("Val:");
  });

  it("apresenta a exportação como ação explícita sem renderizar os dados", () => {
    const html = renderToStaticMarkup(
      <ExportadorRelatorio colunas={[{ chave: "item", rotulo: "Item" }]} linhas={[{ item: "Linha fictícia" }]} />,
    );
    expect(html).toContain("Exportar CSV");
    expect(html).toContain("Imprimir / Salvar PDF");
    expect(html).not.toContain("Linha fictícia");
  });
});

describe("relatório do proprietário sem evidência inventada", () => {
  const imovel = {
    id: "ficticio-teste",
    codigo: "TESTE",
    titulo: "Imóvel fictício de teste",
    bairro: "Centro",
    tipo: "casa",
    precoVenda: 300000,
    areaConstruida: 100,
    criadoEm: "2026-01-01T00:00:00Z",
    atualizadoEm: "2026-01-01T00:00:00Z",
  } as ImovelAdmin;
  it("informa ausência de métricas e de amostra também na mensagem preparada", () => {
    const html = renderToStaticMarkup(
      <ModalRelatorioProprietario imovel={imovel} todosImoveis={[imovel]} aoFechar={() => {}} />,
    );
    expect(html).toContain("Não medido");
    expect(html).toContain("Sem amostra");
    expect(html).toContain("Não calculada");
    const mensagem = decodeURIComponent(html.match(/https:\/\/wa.me\/\?text=([^"]+)/)![1]!);
    expect(mensagem).toContain("Mediana do acervo comparável: Sem amostra");
    expect(mensagem).not.toContain("R$ 0/m²");
    expect(html).not.toContain("Aumenta em 40%");
  });
  it("calcula a mediana apenas de comparáveis com preço, área e tipo compatíveis", () => {
    const comparavel = { ...imovel, id: "comparavel", precoVenda: 200000 };
    const semArea = {
      ...comparavel,
      id: "sem-area",
      areaConstruida: undefined,
      areaTerreno: undefined,
      precoVenda: 999999,
    };
    const outroTipo = { ...comparavel, id: "outro-tipo", tipo: "terreno" as const, precoVenda: 999999 };
    const html = renderToStaticMarkup(
      <ModalRelatorioProprietario
        imovel={imovel}
        todosImoveis={[imovel, comparavel, semArea, outroTipo]}
        aoFechar={() => {}}
      />,
    );
    expect(html).toContain("R$ 2.000/m²");
    expect(html).toContain("50% em relação à mediana");
  });
});
