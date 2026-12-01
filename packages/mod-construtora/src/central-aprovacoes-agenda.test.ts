import { RegistrosMemoria } from "@plataforma/db";
import { beforeAll, describe, expect, it } from "vitest";
import { AgendaGoogleGrupoService } from "./agenda-google-grupo.ts";
import { CentralAprovacoesService, type ItemAprovacao } from "./central-aprovacoes.ts";

const TENANT_ID = "a0000000-0000-0000-0000-000000000001";

describe("Central de Aprovações Unificada Cross-Business", () => {
  beforeAll(() => CentralAprovacoesService.configurar(new RegistrosMemoria(), null, { demonstracao: true }));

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
      nome: "Pessoa Aprovadora de Teste",
      cargo: "Diretor Geral",
      metodo: "biometria_apple",
    });

    expect(aprovado.status).toBe("aprovado");
    expect(aprovado.aprovadoPor?.nome).toBe("Pessoa Aprovadora de Teste");
    expect(aprovado.aprovadoPor?.metodo).toBe("biometria_apple");
  });

  it("deve aprovar itens em lote com 1 clique e somatório de valor", async () => {
    const pendentes = await CentralAprovacoesService.listar(TENANT_ID, { status: "pendente" });
    const ids = pendentes.slice(0, 2).map((p: ItemAprovacao) => p.id);

    const resultado = await CentralAprovacoesService.aprovarEmLote(TENANT_ID, ids, {
      nome: "Pessoa Aprovadora de Teste",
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
      nome: "Pessoa Aprovadora de Teste",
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

describe("Central de Aprovações em produção (sem demonstração)", () => {
  const T = "a0000000-0000-0000-0000-000000000002";
  it("começa vazia, esconde os exemplos antigos e grava quem aprovou pela sessão", async () => {
    const repo = new RegistrosMemoria();
    CentralAprovacoesService.configurar(repo, null, { demonstracao: false });
    expect(await CentralAprovacoesService.listar(T)).toEqual([]);
    const metricas = await CentralAprovacoesService.obterMetricas(T);
    expect(metricas.pendentesQtd).toBe(0);
    expect(metricas.tempoMedioMinutos).toBeNull();

    // exemplo gravado antes desta correção: continua no banco, mas some da fila e não aprova
    const tenantUuid = T;
    await repo.transacao(tenantUuid, (tx) =>
      tx.salvar("central_aprovacao_item", "APV-2026-0101", null, {
        id: "APV-2026-0101",
        business: "construtora",
        tipo: "pedido_compra",
        titulo: "Exemplo",
        descricao: "Exemplo",
        solicitante: { nome: "X", cargo: "Y", departamento: "Z" },
        valor: 10,
        urgencia: "alta",
        dataSolicitacao: new Date().toISOString(),
        prazoLimite: new Date().toISOString(),
        status: "pendente",
      }),
    );
    expect(await CentralAprovacoesService.listar(T)).toEqual([]);
    await expect(
      CentralAprovacoesService.aprovarIndividual(T, "APV-2026-0101", { nome: "A", cargo: "B", usuarioId: "u-1" }),
    ).rejects.toThrow(/não encontrado/);

    const real = {
      id: "APV-REAL-1",
      business: "construtora" as const,
      tipo: "pedido_compra",
      titulo: "Compra real",
      descricao: "Pedido gravado pela operação",
      solicitante: { nome: "Solicitante", cargo: "Eng.", departamento: "Obras" },
      valor: 250,
      urgencia: "media" as const,
      dataSolicitacao: new Date(Date.now() - 30 * 60000).toISOString(),
      prazoLimite: new Date(Date.now() + 3600000).toISOString(),
      status: "pendente" as const,
    };
    await repo.transacao(tenantUuid, (tx) => tx.salvar("central_aprovacao_item", real.id, null, real));
    const aprovado = await CentralAprovacoesService.aprovarIndividual(T, real.id, {
      nome: "Rótulo",
      cargo: "",
      usuarioId: "u-sessao",
    });
    expect(aprovado.aprovadoPor?.usuarioId).toBe("u-sessao");
    await expect(
      CentralAprovacoesService.aprovarIndividual(T, real.id, { nome: "Outro", cargo: "", usuarioId: "u-2" }),
    ).rejects.toThrow(/não está pendente/);
    const m = await CentralAprovacoesService.obterMetricas(T);
    expect(m.aprovadosHojeQtd).toBe(1);
    expect(m.tempoMedioMinutos).toBeGreaterThanOrEqual(29);
  });
});
