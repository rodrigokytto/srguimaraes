import { readFileSync } from "node:fs";
import { PGlite } from "@electric-sql/pglite";
import { vector } from "@electric-sql/pglite/vector";
import type { Banco } from "@plataforma/db";
import { novoEvento } from "@plataforma/modulo-sdk";
import { drizzle } from "drizzle-orm/pglite";
import { beforeAll, describe, expect, it } from "vitest";
import { CONFIG_PADRAO } from "./agentes.ts";
import { DEMO_EMPRESA_GUIMARAES, DEMO_TENANT, imoveisDemonstracao, siteGuimaraes } from "./demo.ts";
import { buscarImoveis } from "./regras.ts";
import { RepositorioPostgres } from "./repositorio-pg.ts";
import { type Lead, STATUS_VISIVEIS } from "./tipos.ts";

/** Postgres embutido (PGlite) rodando a migration real do módulo. */
describe("repositório Postgres", () => {
  let repo: RepositorioPostgres;
  let banco: PGlite;
  const agora = new Date("2026-10-21T12:00:00Z");

  beforeAll(async () => {
    const pg = new PGlite({ extensions: { vector } });
    banco = pg;
    await pg.exec(readFileSync(new URL("../migrations/0001_imobiliaria.sql", import.meta.url), "utf8"));
    await pg.exec(readFileSync(new URL("../migrations/0002_inteligencia.sql", import.meta.url), "utf8"));
    await pg.exec(readFileSync(new URL("../migrations/0003_auditoria.sql", import.meta.url), "utf8"));
    await pg.exec(readFileSync(new URL("../migrations/0004_proxima_acao.sql", import.meta.url), "utf8"));
    await pg.exec(readFileSync(new URL("../migrations/0005_eventos_pedido.sql", import.meta.url), "utf8"));
    await pg.exec(readFileSync(new URL("../migrations/0006_videos_ficha.sql", import.meta.url), "utf8"));
    await pg.exec(readFileSync(new URL("../migrations/0007_fotos_ia_e_embeddings.sql", import.meta.url), "utf8"));
    repo = new RepositorioPostgres(drizzle(pg) as unknown as Banco);
    await repo.salvarSite(siteGuimaraes());
    for (const i of imoveisDemonstracao(agora)) await repo.salvarImovel(i);
  }, 30000);

  it("reserva horários sem sobreposição, isola empresa e preserva a reserva ao anotar", async () => {
    const modelo: Lead = {
      id: crypto.randomUUID(),
      protocolo: "TESTE-AGENDA",
      tenantId: DEMO_TENANT,
      empresaId: DEMO_EMPRESA_GUIMARAES,
      tipo: "contato",
      status: "novo",
      imovelId: null,
      imovelCodigo: null,
      nome: "Cliente Teste Agenda",
      telefone: "(65) 99999-0000",
      email: null,
      mensagem: null,
      visita: null,
      proposta: null,
      encomenda: null,
      anuncio: null,
      consentimentoContato: true,
      consentimentoGrupo: false,
      origem: "painel",
      utm: {},
      responsavelId: null,
      observacoesInternas: null,
      criadoEm: agora,
      atualizadoEm: agora,
    };
    const segundo = { ...modelo, id: crypto.randomUUID(), protocolo: "TESTE-AGENDA-2" };
    await repo.salvarLead(modelo);
    await repo.salvarLead(segundo);
    const agenda = {
      inicio: "2026-10-23T14:00:00Z",
      fim: "2026-10-23T15:00:00Z",
      responsavelId: "equipe-teste",
      confirmacao: "equipe" as const,
      registradoPor: "teste",
      registradoEm: agora.toISOString(),
    };
    expect(await repo.agendarVisita(DEMO_TENANT, crypto.randomUUID(), modelo.id, agenda, agora)).toBeNull();
    expect((await repo.agendarVisita(DEMO_TENANT, DEMO_EMPRESA_GUIMARAES, modelo.id, agenda, agora))?.status).toBe(
      "visita_agendada",
    );
    expect(await repo.agendarVisita(DEMO_TENANT, DEMO_EMPRESA_GUIMARAES, segundo.id, agenda, agora)).toBeNull();
    expect(
      await repo.agendarVisita(
        DEMO_TENANT,
        DEMO_EMPRESA_GUIMARAES,
        modelo.id,
        { ...agenda, responsavelId: "outra-pessoa" },
        agora,
        true,
      ),
    ).toBeNull();

    expect(
      await repo.atualizarLead(
        DEMO_TENANT,
        DEMO_EMPRESA_GUIMARAES,
        modelo.id,
        { responsavelId: "outra-pessoa" },
        agora,
      ),
    ).toBeNull();
    const anotado = await repo.atualizarLead(
      DEMO_TENANT,
      DEMO_EMPRESA_GUIMARAES,
      modelo.id,
      { observacoesInternas: "Confirmar com cliente" },
      agora,
    );
    expect(anotado?.visita?.agendamento).toEqual(agenda);
    expect(
      await repo.agendarVisita(
        DEMO_TENANT,
        DEMO_EMPRESA_GUIMARAES,
        segundo.id,
        { ...agenda, inicio: agenda.fim, fim: "2026-10-23T16:00:00Z" },
        agora,
      ),
    ).not.toBeNull();
    await repo.atualizarLead(DEMO_TENANT, DEMO_EMPRESA_GUIMARAES, modelo.id, { status: "perdido" }, agora);
    await repo.atualizarLead(DEMO_TENANT, DEMO_EMPRESA_GUIMARAES, segundo.id, { status: "perdido" }, agora);
  });

  it("pedido e evento gravam juntos: colisão no outbox reverte o pedido e replay não duplica", async () => {
    const [modelo] = await repo.listarLeads(DEMO_TENANT, DEMO_EMPRESA_GUIMARAES);
    const pedido = { ...modelo!, id: crypto.randomUUID() };
    const evento = novoEvento(
      "imobiliaria.lead.recebido",
      DEMO_TENANT,
      { leadId: pedido.id },
      { id: "evento-atomico-teste", aggregateId: pedido.id },
    );
    await repo.criarPedidoComEvento(pedido, evento);
    expect((await repo.criarPedidoComEvento(pedido, evento)).novo).toBe(false);
    const segundo = { ...pedido, id: crypto.randomUUID() };
    await expect(repo.criarPedidoComEvento(segundo, { ...evento, aggregateId: segundo.id })).rejects.toThrow();
    expect(await repo.obterLead(DEMO_TENANT, segundo.id)).toBeNull();
    expect(
      (await repo.reservarEventosPendentes(DEMO_TENANT, 10)).filter((r) => r.evento.id === evento.id),
    ).toHaveLength(1);
    await repo.confirmarEvento(DEMO_TENANT, evento.id);
    expect(
      (await repo.reservarEventosPendentes(DEMO_TENANT, 10)).filter((r) => r.evento.id === evento.id),
    ).toHaveLength(0);
  });

  it("fila de pedidos: reserva sem entrega dupla, recua após falha e apaga dados pessoais ao entregar", async () => {
    const [modelo] = await repo.listarLeads(DEMO_TENANT, DEMO_EMPRESA_GUIMARAES);
    const criar = async (n: string) => {
      const pedido = { ...modelo!, id: crypto.randomUUID() };
      const evento = novoEvento(
        "imobiliaria.lead.recebido",
        DEMO_TENANT,
        { leadId: pedido.id, nome: "Pessoa Fictícia", telefone: "+5565900000000", email: "ficticio@exemplo.invalid" },
        { id: `fila-teste-${n}`, aggregateId: pedido.id },
      );
      await repo.criarPedidoComEvento(pedido, evento);
      return evento;
    };
    // Ids em ordem alfabética inversa à de chegada, para provar que a fila segue a chegada.
    const primeiro = await criar("b");
    const segundo = await criar("a");
    // Relógio do JavaScript tem precisão de ms; chegadas rápidas podem empatar ao ler timestamps do Postgres.
    // A fixture fixa instantes distintos para testar a ordem sem depender da velocidade da máquina.
    await banco.query(
      "update imobiliaria.evento_pedido set criado_em = case when id = $1 then '2026-10-21T12:00:00Z'::timestamptz else '2026-10-21T12:00:01Z'::timestamptz end where id in ($1, $2)",
      [primeiro.id, segundo.id],
    );
    const daFila = (lista: { evento: { id: string } }[]) =>
      lista.map((r) => r.evento.id).filter((id) => id.startsWith("fila-teste-"));
    // Dois reprocessadores ao mesmo tempo: cada evento sai para um só.
    const [a, b] = await Promise.all([
      repo.reservarEventosPendentes(DEMO_TENANT, 10),
      repo.reservarEventosPendentes(DEMO_TENANT, 10),
    ]);
    expect([...daFila(a), ...daFila(b)].sort()).toEqual([segundo.id, primeiro.id]);
    for (const lote of [daFila(a), daFila(b)]) if (lote.length === 2) expect(lote).toEqual([primeiro.id, segundo.id]);
    await repo.falharEvento(DEMO_TENANT, primeiro.id, "Destino indisponível no teste");
    await repo.confirmarEvento(DEMO_TENANT, segundo.id);
    // O que falhou espera o recuo; o entregue não volta.
    expect(daFila(await repo.reservarEventosPendentes(DEMO_TENANT, 10))).toEqual([]);
    const linhas = (
      await banco.query<{
        id: string;
        entregue: boolean;
        tentativas: number;
        ultimo_erro: string | null;
        dados: string;
      }>(
        "select id, entregue, tentativas, ultimo_erro, (evento->'dados')::text as dados from imobiliaria.evento_pedido where id like 'fila-teste-%' order by id",
      )
    ).rows;
    const falhou = linhas.find((l) => l.id === primeiro.id);
    const entregue = linhas.find((l) => l.id === segundo.id);
    expect(falhou).toMatchObject({ entregue: false, tentativas: 1, ultimo_erro: "Destino indisponível no teste" });
    expect(entregue).toMatchObject({ entregue: true, ultimo_erro: null });
    expect(entregue!.dados).not.toMatch(/Pessoa Fictícia|5565900000000|ficticio@/);
    expect(entregue!.dados).toContain("leadId");
  });

  it("acha o site pela chave e pelo domínio", async () => {
    expect((await repo.resolverSite("guimaraes"))?.marca.nome).toBe("Guimarães Construtora");
    expect((await repo.resolverSite("www.guimaraesimoveistga.com.br"))?.empresaId).toBe(DEMO_EMPRESA_GUIMARAES);
    expect((await repo.resolverSite("guimaraes.kytto.com.br"))?.empresaId).toBe(DEMO_EMPRESA_GUIMARAES);
    expect(await repo.resolverSite("nada.com")).toBeNull();
  });

  it("grava e lê o imóvel com números, listas e fotos", async () => {
    const i = await repo.obterImovelPorChave(DEMO_TENANT, DEMO_EMPRESA_GUIMARAES, "ca2615");
    expect(i).toMatchObject({ codigo: "CA2615", precoVenda: 700000, quartos: 3, finalidades: ["venda"] });
    expect(i?.fotos).toHaveLength(4);
    expect(i?.caracteristicas).toContain("Piscina");
    const pelaUrl = await repo.obterImovelPorChave(DEMO_TENANT, DEMO_EMPRESA_GUIMARAES, i!.slug);
    expect(pelaUrl?.id).toBe(i?.id);
  });

  it("persiste vídeos e ficha detalhada preservando desconhecido, falso e térreo", async () => {
    const original = (await repo.obterImovelPorChave(DEMO_TENANT, DEMO_EMPRESA_GUIMARAES, "CA2615"))!;
    const atualizado = {
      ...original,
      videos: [
        {
          url: "https://exemplo.com/tour.mp4",
          titulo: "Visita completa",
          descricao: "Ambientes",
          categoria: "visita_completa" as const,
          ordem: 0,
        },
      ],
      fichaDetalhada: { andar: 0, elevador: false, ambientes: [{ nome: "Sala", area: 18, descricao: "Integrada" }] },
    };
    await repo.salvarImovel(atualizado);
    const lido = await repo.obterImovel(DEMO_TENANT, original.id);
    expect(lido?.videos).toEqual(atualizado.videos);
    expect(lido?.fichaDetalhada).toEqual(atualizado.fichaDetalhada);
    expect(lido?.fichaDetalhada?.mobiliado).toBeUndefined();
    await repo.salvarImovel(original);
  });

  it("a busca dá o mesmo resultado que em memória", async () => {
    const lista = await repo.listarImoveis(DEMO_TENANT, DEMO_EMPRESA_GUIMARAES, STATUS_VISIVEIS);
    const r = buscarImoveis(lista, { finalidade: "venda", bairros: ["parque do bosque"], quartosMin: 3 });
    expect(r.itens.map((x) => x.codigo).sort()).toEqual(["CA2615", "CA2623"]);
  });

  it("sequencial continua do maior código e não repete", async () => {
    const a = await repo.proximoSequencial(DEMO_TENANT, DEMO_EMPRESA_GUIMARAES);
    const b = await repo.proximoSequencial(DEMO_TENANT, DEMO_EMPRESA_GUIMARAES);
    expect(a).toBe(2711);
    expect(b).toBe(2712);
  });

  it("conta visualização e grava pedidos com filtros", async () => {
    const i = (await repo.obterImovelPorChave(DEMO_TENANT, DEMO_EMPRESA_GUIMARAES, "AP2690"))!;
    await repo.registrarVisualizacao(DEMO_TENANT, i.id);
    expect((await repo.obterImovel(DEMO_TENANT, i.id))?.visualizacoes).toBe(i.visualizacoes + 1);
    const lead: Lead = {
      id: "00000000-0000-4000-b000-000000000001",
      protocolo: "CA-2110-1234",
      tenantId: DEMO_TENANT,
      empresaId: DEMO_EMPRESA_GUIMARAES,
      tipo: "visita",
      status: "novo",
      imovelId: i.id,
      imovelCodigo: i.codigo,
      nome: "Mariana",
      telefone: "+5565999991234",
      email: null,
      mensagem: null,
      visita: { data: "2026-10-24", periodo: "manha" },
      proposta: null,
      encomenda: null,
      anuncio: null,
      consentimentoContato: true,
      consentimentoGrupo: true,
      origem: "site",
      utm: { utm_source: "instagram" },
      responsavelId: null,
      observacoesInternas: null,
      criadoEm: agora,
      atualizadoEm: agora,
    };
    await repo.salvarLead(lead);
    await repo.salvarLead({ ...lead, status: "visita_agendada" });
    expect(await repo.listarLeads(DEMO_TENANT, DEMO_EMPRESA_GUIMARAES, { status: ["novo"] })).toHaveLength(0);
    const [lido] = await repo.listarLeads(DEMO_TENANT, DEMO_EMPRESA_GUIMARAES, { tipo: ["visita"] });
    const tarefa = {
      id: "00000000-0000-4000-b000-000000000090",
      descricao: "Conferir disponibilidade",
      prazo: new Date("2026-10-22T12:00:00Z"),
      concluidaEm: null,
    };
    expect(
      (await repo.salvarProximaAcao(DEMO_TENANT, DEMO_EMPRESA_GUIMARAES, lead.id, tarefa, agora))?.proximaAcao?.prazo,
    ).toEqual(tarefa.prazo);
    expect(
      await repo.salvarProximaAcao(
        DEMO_TENANT,
        DEMO_EMPRESA_GUIMARAES,
        lead.id,
        { ...tarefa, concluidaEm: agora },
        agora,
        "substituida",
      ),
    ).toBeNull();
    const concluida = await repo.salvarProximaAcao(
      DEMO_TENANT,
      DEMO_EMPRESA_GUIMARAES,
      lead.id,
      { ...tarefa, concluidaEm: agora },
      agora,
      tarefa.id,
    );
    expect(concluida?.proximaAcao?.concluidaEm).toEqual(agora);
    expect(concluida?.status).toBe("visita_agendada");
    expect(lido).toMatchObject({
      status: "visita_agendada",
      visita: { periodo: "manha" },
      utm: { utm_source: "instagram" },
    });
  });

  it("grava buscas, sugestões, execuções e a configuração dos agentes", async () => {
    const e = DEMO_EMPRESA_GUIMARAES;
    await repo.registrarBusca({
      id: "00000000-0000-4000-b000-000000000001",
      tenantId: DEMO_TENANT,
      empresaId: e,
      texto: "casa com piscina",
      filtros: { tipos: ["casa"] },
      total: 3,
      criadoEm: agora,
    });
    const buscas = await repo.listarBuscas(DEMO_TENANT, e, new Date(agora.getTime() - 1000));
    expect(buscas).toHaveLength(1);
    expect(buscas[0]!.filtros).toEqual({ tipos: ["casa"] });

    const imovel = (await repo.listarImoveis(DEMO_TENANT, e))[0]!;
    await repo.salvarSugestao({
      id: "00000000-0000-4000-b000-000000000002",
      tenantId: DEMO_TENANT,
      empresaId: e,
      agente: "redator",
      tipo: "descricao",
      chave: "descricao:a|descricao:b",
      imovelId: imovel.id,
      imovelCodigo: imovel.codigo,
      leadId: null,
      titulo: "T",
      detalhe: "D",
      proposta: { descricao: "Texto" },
      origem: "regra",
      status: "pendente",
      criadoEm: agora,
      decididoEm: null,
      decididoPor: null,
    });
    expect((await repo.listarSugestoes(DEMO_TENANT, e, { status: ["pendente"] }))[0]!.proposta).toEqual({
      descricao: "Texto",
    });
    expect([...(await repo.chavesSugeridas(DEMO_TENANT, e))].sort()).toEqual(["descricao:a", "descricao:b"]);
    expect(
      await repo.obterSugestao("00000000-0000-4000-8000-000000000099", "00000000-0000-4000-b000-000000000002"),
    ).toBeNull();

    await repo.salvarExecucao({
      id: "00000000-0000-4000-b000-000000000003",
      tenantId: DEMO_TENANT,
      empresaId: e,
      agente: "redator",
      inicio: agora,
      fim: agora,
      novas: 1,
      resumo: "1 sugestão nova",
      erro: null,
    });
    expect((await repo.listarExecucoes(DEMO_TENANT, e, 5))[0]!.agente).toBe("redator");

    expect(await repo.obterConfigAgentes(DEMO_TENANT, e)).toEqual({});
    await repo.salvarConfigAgentes(DEMO_TENANT, e, { ...CONFIG_PADRAO, redator: { ligado: false, modo: "sugerir" } });
    expect((await repo.obterConfigAgentes(DEMO_TENANT, e)).redator?.ligado).toBe(false);
  });
  it("decide anúncio e sugestão na mesma transação; recusa versão e empresa incorretas", async () => {
    const { assinaturaImovel } = await import("./decisao-atomica.ts");
    const i = (await repo.listarImoveis(DEMO_TENANT, DEMO_EMPRESA_GUIMARAES)).find((i) => i.status === "publicado")!;
    const s = {
      id: "00000000-0000-4000-a000-000000099001",
      tenantId: DEMO_TENANT,
      empresaId: i.empresaId,
      agente: "redator" as const,
      tipo: "descricao" as const,
      chave: "cas-postgres",
      imovelId: i.id,
      imovelCodigo: i.codigo,
      leadId: null,
      titulo: "Revisão",
      detalhe: "Teste",
      proposta: {},
      origem: "regra" as const,
      status: "pendente" as const,
      criadoEm: agora,
      decididoEm: null,
      decididoPor: null,
    };
    await repo.salvarSugestao(s);
    const nova = { ...s, status: "aprovada" as const, decididoEm: agora, decididoPor: "teste" };
    const mudanca = {
      id: i.id,
      assinatura: assinaturaImovel(i),
      descricao: "Descrição revisada a partir do cadastro. ".repeat(4),
    };
    expect(
      await repo.confirmarDecisao({ ...nova, empresaId: "00000000-0000-4000-8000-000000000099" }, "pendente", mudanca),
    ).toBeNull();
    expect(await repo.confirmarDecisao(nova, "pendente", { ...mudanca, assinatura: "versao-incorreta" })).toBeNull();
    expect((await repo.obterSugestao(DEMO_TENANT, s.id))?.status).toBe("pendente");
    expect((await repo.confirmarDecisao(nova, "pendente", mudanca))?.proposta.anterior).toBe(i.descricao);
    expect(await repo.confirmarDecisao(nova, "pendente", mudanca)).toBeNull();
    expect((await repo.obterImovel(DEMO_TENANT, i.id))?.descricao).toBe(mudanca.descricao);
  });
  it("idempotência de buscas vale entre instâncias do repositório", async () => {
    const b = {
      id: crypto.randomUUID(),
      tenantId: DEMO_TENANT,
      empresaId: DEMO_EMPRESA_GUIMARAES,
      texto: null,
      filtros: {},
      total: 0,
      criadoEm: agora,
    };
    const outra = new RepositorioPostgres(drizzle(banco) as unknown as Banco);
    await Promise.all([repo.registrarBusca(b), outra.registrarBusca(b)]);
    const segunda = { ...b, id: crypto.randomUUID() };
    await outra.registrarBusca(segunda);
    expect(
      (await repo.listarBuscas(DEMO_TENANT, DEMO_EMPRESA_GUIMARAES, agora)).filter(
        (x) => x.id === b.id || x.id === segunda.id,
      ),
    ).toHaveLength(2);
  });
});
