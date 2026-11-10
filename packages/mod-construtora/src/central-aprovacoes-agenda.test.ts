import { describe, expect, it } from "vitest";
import { AgendaGoogleGrupoService } from "./agenda-google-grupo.ts";
import { CentralAprovacoesService, type ItemAprovacao } from "./central-aprovacoes.ts";

const TENANT_ID = "a0000000-0000-0000-0000-000000000001";

describe("Central de Aprovações Unificada Cross-Business", () => {
  it("deve listar pendências de múltiplos negócios com dados simulados e métricas", async () => {
    const itens = await CentralAprovacoesService.listar(TENANT_ID);
    expect(itens.length).toBeGreaterThanOrEqual(6);

    const metricas = await CentralAprovacoesService.obterMetricas(TENANT_ID);
    expect(metricas.pendentesQtd).toBeGreaterThanOrEqual(5);
    expect(metricas.pendentesValorTotal).toBeGreaterThan(0);
    expect(metricas.porBusiness.construtora.qtd).toBeGreaterThan(0);
    expect(metricas.porBusiness.imobiliaria.qtd).toBeGreaterThan(0);
  });

  it("deve aprovar item individualmente com registro de autor e método", async () => {
    const pendentes = await CentralAprovacoesService.listar(TENANT_ID, { status: "pendente" });
    const primeiro = pendentes[0]!;

    const aprovado = await CentralAprovacoesService.aprovarIndividual(TENANT_ID, primeiro.id, {
      nome: "Rodrigo Gonçalves",
      cargo: "Diretor Geral",
      metodo: "biometria_apple",
    });

    expect(aprovado.status).toBe("aprovado");
    expect(aprovado.aprovadoPor?.nome).toBe("Rodrigo Gonçalves");
    expect(aprovado.aprovadoPor?.metodo).toBe("biometria_apple");
  });

  it("deve aprovar itens em lote com 1 clique e somatório de valor", async () => {
    const pendentes = await CentralAprovacoesService.listar(TENANT_ID, { status: "pendente" });
    const ids = pendentes.slice(0, 2).map((p: ItemAprovacao) => p.id);

    const resultado = await CentralAprovacoesService.aprovarEmLote(TENANT_ID, ids, {
      nome: "Rodrigo Gonçalves",
      cargo: "Diretor Geral",
      metodo: "lote",
    });

    expect(resultado.quantidade).toBe(2);
    expect(resultado.totalValor).toBeGreaterThan(0);
    expect(resultado.aprovados.every((a: ItemAprovacao) => a.status === "aprovado")).toBe(true);
  });

  it("deve rejeitar item com motivo obrigatório", async () => {
    const pendentes = await CentralAprovacoesService.listar(TENANT_ID, { status: "pendente" });
    const item = pendentes[0]!;

    const rejeitado = await CentralAprovacoesService.rejeitar(TENANT_ID, item.id, "Preço acima da tabela de mercado", {
      nome: "Rodrigo Gonçalves",
      cargo: "Diretor Geral",
    });

    expect(rejeitado.status).toBe("rejeitado");
    expect(rejeitado.motivoRejeicao).toBe("Preço acima da tabela de mercado");
  });
});

describe("Nova Agenda do Grupo (Estilo Google Agenda & Barbearia Dino)", () => {
  it("deve listar compromissos filtrando por dia e múltiplos negócios", async () => {
    const todos = await AgendaGoogleGrupoService.listar(TENANT_ID);
    expect(todos.length).toBeGreaterThanOrEqual(5);

    const imob = await AgendaGoogleGrupoService.listar(TENANT_ID, { business: "imobiliaria" });
    expect(imob.length).toBeGreaterThan(0);

    const construtora = await AgendaGoogleGrupoService.listar(TENANT_ID, { business: "construtora" });
    expect(construtora.length).toBeGreaterThan(0);

    const otica = await AgendaGoogleGrupoService.listar(TENANT_ID, { business: "otica" });
    expect(otica.length).toBeGreaterThan(0);
  });

  it("deve criar novo compromisso com sucesso", async () => {
    const hojeStr = new Date().toISOString().slice(0, 10);
    const novo = await AgendaGoogleGrupoService.criar(TENANT_ID, {
      titulo: "Reunião de Alinhamento de Obra e Concretagem",
      business: "construtora",
      categoria: "reuniao_canteiro",
      inicio: `${hojeStr}T17:00:00`,
      fim: `${hojeStr}T18:00:00`,
      dia: hojeStr,
      responsavel: {
        id: "USR-02",
        nome: "Eng. Ricardo Silveira",
        cargo: "Engenheiro Residente",
        equipe: "engenharia",
      },
      local: "Canteiro Central",
      status: "agendado",
      lembreteMinutosAntes: 15,
    });

    expect(novo.id).toMatch(/^AG-2026-/);
    expect(novo.titulo).toBe("Reunião de Alinhamento de Obra e Concretagem");
  });

  it("deve exportar compromissos em formato iCal .ics válido para Google Agenda", async () => {
    const compromissos = await AgendaGoogleGrupoService.listar(TENANT_ID);
    const ics = AgendaGoogleGrupoService.exportarIcs(compromissos);

    expect(ics).toContain("BEGIN:VCALENDAR");
    expect(ics).toContain("END:VCALENDAR");
    expect(ics).toContain("BEGIN:VEVENT");
    expect(ics).toContain("SUMMARY:[");
    expect(ics).toContain("America/Cuiaba");
  });
});
