import { renderToString } from "react-dom/server";
import { MemoryRouter } from "react-router-dom";
import { describe, expect, it } from "vitest";
import { AgendaVisitasPainel } from "./AgendaVisitasPainel";

describe("AgendaVisitasPainel - 3 Templates Visuais e 4 Visões Temporais", () => {
  it("renderiza a barra de controles com as 4 visões de tempo (Dia, Semana, Mês, Lista)", () => {
    const html = renderToString(
      <MemoryRouter>
        <AgendaVisitasPainel />
      </MemoryRouter>,
    );

    expect(html).toContain("Dia");
    expect(html).toContain("Semana");
    expect(html).toContain("Mês");
    expect(html).toContain("Lista");
    expect(html).toContain("Hoje");
  });

  it("renderiza o seletor de estilos visuais (Google, Office, Padrão)", () => {
    const html = renderToString(
      <MemoryRouter>
        <AgendaVisitasPainel />
      </MemoryRouter>,
    );

    expect(html).toContain("Estilo:");
    expect(html).toContain("Google");
    expect(html).toContain("Office");
    expect(html).toContain("Padrão");
  });

  it("renderiza o botão de nova visita e os filtros de corretor e status", () => {
    const html = renderToString(
      <MemoryRouter>
        <AgendaVisitasPainel />
      </MemoryRouter>,
    );

    expect(html).toContain("Agendar Visita");
    expect(html).toContain("Todos os Corretores");
    expect(html).toContain("Todos os Tipos");
    expect(html).toContain("Todos os Status");
  });

  it("renderiza as visitas com dados reais de Tangará da Serra", () => {
    const html = renderToString(
      <MemoryRouter>
        <AgendaVisitasPainel />
      </MemoryRouter>,
    );

    expect(html).toContain("CA2660");
    expect(html).toContain("Dr. Marcelo Castilho");
    expect(html).toContain("Jardim Europa");
  });
});
