import { BarramentoMemoria, type ContextoPlataforma, criarChamador, RegistroServicos } from "@plataforma/modulo-sdk";
import { describe, expect, it } from "vitest";
import { DEMO_TENANT, imoveisDemonstracao, siteGuimaraes } from "./demo.ts";
import { criarModuloImobiliaria, EVENTOS_IMOBILIARIA } from "./index.ts";
import { RepositorioMemoria } from "./repositorio.ts";
import type { DadosImovel } from "./tipos.ts";

const agora = new Date("2026-10-21T12:00:00Z");

function montar() {
  const repo = new RepositorioMemoria({ sites: [siteGuimaraes()], imoveis: imoveisDemonstracao(agora) });
  let n = 0;
  const imob = criarModuloImobiliaria({
    repositorio: repo,
    agora: () => agora,
    gerarId: () => `00000000-0000-4000-a000-${String(++n).padStart(12, "0")}`,
  });
  const eventos = new BarramentoMemoria();
  const recebidos: { tipo: string; dados: unknown }[] = [];
  for (const tipo of Object.values(EVENTOS_IMOBILIARIA))
    eventos.assinar(tipo, async (e) => void recebidos.push({ tipo: e.tipo, dados: e.dados }));
  imob.modulo.iniciar?.({ db: null, eventos, servicos: new RegistroServicos() });
  const ctx = (tenantId: string | null, permissoes: string[] = []): ContextoPlataforma => ({
    tenantId,
    usuarioId: null,
    permissoes: new Set(permissoes),
    db: null,
    eventos,
    servicos: new RegistroServicos(),
  });
  const chamador = criarChamador(imob.router);
  return {
    repo,
    imob,
    recebidos,
    visitante: chamador(ctx(null)),
    equipe: chamador(ctx(DEMO_TENANT, ["*"])),
    outroCliente: chamador(ctx("00000000-0000-4000-8000-000000000099", ["*"])),
    semPermissao: chamador(ctx(DEMO_TENANT, ["imobiliaria.ler"])),
  };
}

const pedidoBase = {
  site: "guimaraes",
  nome: "Mariana Alves",
  telefone: "(65) 99999-1234",
  consentimentoContato: true as const,
};

describe("site público", () => {
  it("prévia natural respeita filtros anteriores e sua contagem é a da aplicação", async () => {
    const { visitante } = montar();
    const previa = await visitante.publico.entender({
      site: "guimaraes",
      texto: "casa com 3 quartos",
      filtrosBase: { finalidade: "venda", precoMax: 800000, texto: "texto anterior", pagina: 3 },
    });
    expect(previa.filtros).toMatchObject({ finalidade: "venda", precoMax: 800000, quartosMin: 3 });
    expect(previa.filtros.texto).toBeUndefined();
    expect(previa.filtros.pagina).toBeUndefined();
    const aplicado = await visitante.publico.buscar({ site: "guimaraes", filtros: previa.filtros });
    expect(aplicado.total).toBe(previa.total);
  });
  it("resolve o site pelo domínio e não expõe token nem ids internos", async () => {
    const { visitante } = montar();
    const site = await visitante.publico.site({ site: "www.guimaraesimoveistga.com.br" });
    expect(site.marca.nome).toBe("Guimarães Construtora");
    const oficial = await visitante.publico.site({ site: "guimaraes.kytto.com.br" });
    expect(oficial).toEqual(site);
    expect(site).not.toHaveProperty("tokenFeed");
    expect(site).not.toHaveProperty("tenantId");
    await expect(visitante.publico.site({ site: "outra.com.br" })).rejects.toThrow(/não encontrado/);
  });

  it("detalhe conta visualização e traz similares; rascunho não abre", async () => {
    const { visitante, repo } = montar();
    const antes = [...repo.imoveis.values()].find((i) => i.codigo === "CA2615")!.visualizacoes;
    const r = await visitante.publico.detalhe({ site: "guimaraes", chave: "ca2615" });
    expect(r.imovel.codigo).toBe("CA2615");
    expect(r.similares.length).toBeGreaterThan(0);
    expect([...repo.imoveis.values()].find((i) => i.codigo === "CA2615")!.visualizacoes).toBe(antes + 1);
    await expect(visitante.publico.detalhe({ site: "guimaraes", chave: "SO2710" })).rejects.toThrow(/não encontrado/);
  });

  it("pedido de visita: normaliza telefone, gera protocolo e publica evento", async () => {
    const { visitante, recebidos, repo } = montar();
    const r = await visitante.publico.enviarPedido({
      ...pedidoBase,
      tipo: "visita",
      imovel: "casa-venda-parque-do-bosque-tangara-da-serra-ca2615",
      visita: { data: "2026-10-24", periodo: "manha" },
    });
    expect(r.protocolo).toMatch(/^GX-2110-\d{4}$/);
    const lead = [...repo.leads.values()][0]!;
    expect(lead.telefone).toBe("+5565999991234");
    expect(lead.imovelCodigo).toBe("CA2615");
    const evento = recebidos.find((e) => e.tipo === EVENTOS_IMOBILIARIA.leadRecebido)!;
    expect(evento.dados).toMatchObject({ tipo: "visita", imovelCodigo: "CA2615", consentimentoGrupo: false });
  });

  it("qualifica a faixa de compra sem persistir renda ou publicá-la em eventos", async () => {
    const { visitante, recebidos, repo } = montar();
    await visitante.publico.enviarPedido({
      ...pedidoBase,
      tipo: "simulacao",
      qualificacao: {
        valorImovel: 423000,
        entrada: 100000,
        prazoMeses: 360,
        taxaAnual: 12,
        sistema: "sac",
        rendaMensal: 13777,
      },
    });
    const lead = [...repo.leads.values()][0]!;
    expect(lead.encomenda).toEqual({ finalidade: "venda", precoMin: 400000, precoMax: 450000 });
    expect(JSON.stringify(lead)).not.toContain("13777");
    expect(JSON.stringify(recebidos)).not.toContain("13777");
    expect(recebidos.find((e) => e.tipo === EVENTOS_IMOBILIARIA.leadQualificado)?.dados).toEqual({
      leadId: lead.id,
      empresaId: lead.empresaId,
      faixaCompraMinCentavos: 40000000,
      faixaCompraMaxCentavos: 45000000,
    });
    await expect(
      visitante.publico.enviarPedido({
        ...pedidoBase,
        tipo: "contato",
        qualificacao: { valorImovel: 300000, entrada: 60000, prazoMeses: 360, taxaAnual: 12 },
      }),
    ).rejects.toThrow("pedido de simulação");
  });

  it("triagem usa o valor vigente do imóvel e gera tarefa sem guardar renda, dívidas ou documentos", async () => {
    const { visitante, repo, recebidos } = montar();
    const i = [...repo.imoveis.values()].find((i) => i.codigo === "CA2615")!;
    i.aceitaFinanciamento = false;
    await repo.salvarImovel(i);
    const dados = {
      entrada: i.precoVenda! / 2,
      rendaMensal: 98765,
      compromissosMensais: 1234,
      prazoMeses: 360,
      taxaAnual: 10,
      capacidadeCivilDeclarada: true,
    };
    const r = await visitante.publico.preAnalisarCompra({ site: "guimaraes", imovel: i.slug, dados });
    expect(r.valorImovel).toBe(i.precoVenda);
    expect(r.financiamentoInformado).toBe(false);
    expect(r.aprovacaoBancaria).toBe(false);
    expect(repo.leads.size).toBe(0);
    await visitante.publico.enviarPedido({ ...pedidoBase, tipo: "simulacao", imovel: i.slug, preAnalise: dados });
    const lead = [...repo.leads.values()][0]!;
    expect(lead.imovelId).toBe(i.id);
    expect(lead.proximaAcao?.descricao).toContain("ativar acesso individual");
    expect(JSON.stringify([lead, recebidos])).not.toContain("98765");
    expect(JSON.stringify([lead, recebidos])).not.toContain('"compromissosMensais"');
    await expect(visitante.publico.preAnalisarCompra({ site: "outro-site", imovel: i.slug, dados })).rejects.toThrow();
    await expect(
      visitante.publico.enviarPedido({ ...pedidoBase, tipo: "interesse", imovel: i.slug, preAnalise: dados }),
    ).rejects.toThrow("pré-análise exige");
    i.status = "reservado";
    await repo.salvarImovel(i);
    await expect(visitante.publico.preAnalisarCompra({ site: "guimaraes", imovel: i.slug, dados })).rejects.toThrow(
      "indisponível",
    );
  });

  it("recusa pedido sem consentimento, de robô, sem dados obrigatórios e para imóvel reservado", async () => {
    const { visitante } = montar();
    await expect(
      visitante.publico.enviarPedido({
        ...pedidoBase,
        consentimentoContato: false as unknown as true,
        tipo: "contato",
      }),
    ).rejects.toThrow(/autorizar o contato/);
    await expect(visitante.publico.enviarPedido({ ...pedidoBase, tipo: "contato", website: "x" })).rejects.toThrow();
    await expect(visitante.publico.enviarPedido({ ...pedidoBase, tipo: "visita", imovel: "CA2615" })).rejects.toThrow(
      /dia e o período/,
    );
    await expect(visitante.publico.enviarPedido({ ...pedidoBase, telefone: "1234", tipo: "contato" })).rejects.toThrow(
      /telefone/,
    );
    await expect(
      visitante.publico.enviarPedido({
        ...pedidoBase,
        tipo: "proposta",
        imovel: "SA2705",
        proposta: { valor: 1000, forma: "a_vista" },
      }),
    ).rejects.toThrow(/reservado/);
  });

  it("limita pedidos repetidos do mesmo telefone", async () => {
    const { visitante } = montar();
    for (let i = 0; i < 5; i++) await visitante.publico.enviarPedido({ ...pedidoBase, tipo: "contato" });
    await expect(visitante.publico.enviarPedido({ ...pedidoBase, tipo: "contato" })).rejects.toThrow(/vários pedidos/);
  });
});

describe("painel da imobiliária", () => {
  const novo: DadosImovel = {
    tipo: "apartamento",
    finalidades: ["venda"],
    titulo: "Apartamento com 2 quartos no Centro",
    descricao:
      "Apartamento reformado, com 2 quartos, sala ampla, cozinha planejada e vaga coberta, a duas quadras da avenida.",
    bairro: "CENTRO",
    cidade: "Tangará da Serra",
    uf: "mt",
    precoVenda: 380000,
    quartos: 2,
    suites: 0,
    banheiros: 1,
    vagas: 1,
    areaConstruida: 68,
    caracteristicas: [],
    fotos: [{ url: "https://exemplo.com/1.jpg", ordem: 0 }],
    destaque: false,
    aceitaFinanciamento: true,
    aceitaPermuta: false,
    mcmv: false,
  };

  it("cadastra com o próximo código, publica e casa com encomenda aberta", async () => {
    const { visitante, equipe, recebidos } = montar();
    await visitante.publico.enviarPedido({
      ...pedidoBase,
      tipo: "encomenda",
      encomenda: { finalidade: "venda", tipos: ["apartamento"], precoMax: 400000 },
    });
    const { imovel, validacao } = await equipe.admin.imoveis.salvar({ site: "guimaraes", dados: novo });
    expect(imovel.codigo).toBe("AP2711");
    expect(imovel.bairro).toBe("Centro");
    expect(imovel.uf).toBe("MT");
    expect(imovel.status).toBe("rascunho");
    expect(validacao.ok).toBe(true);
    const r = await equipe.admin.imoveis.alterarStatus({ site: "guimaraes", id: imovel.id, status: "publicado" });
    expect(r.encomendasCompativeis).toBe(1);
    expect(r.imovel.publicadoEm).toEqual(agora);
    expect(recebidos.map((e) => e.tipo)).toContain(EVENTOS_IMOBILIARIA.encomendaCompativel);
    const busca = await visitante.publico.buscar({ site: "guimaraes", filtros: { texto: "AP2711" } });
    expect(busca.itens[0]?.codigo).toBe("AP2711");
  });

  it("preserva vídeos e ficha em clientes legados, permite limpar vídeos e bloqueia URL executável", async () => {
    const { equipe, visitante } = montar();
    const dados = {
      ...novo,
      videos: [{ titulo: "Visita detalhada", url: "https://exemplo.com/tour.mp4", ordem: 0 }],
      fichaDetalhada: {
        conservacao: "boa" as const,
        elevador: false,
        andar: 0,
        ambientes: [{ nome: "Sala", area: 20, descricao: "Integrada" }],
      },
    };
    const { imovel } = await equipe.admin.imoveis.salvar({ site: "guimaraes", dados });
    await equipe.admin.imoveis.salvar({ site: "guimaraes", id: imovel.id, dados: novo });
    const salvo = await equipe.admin.imoveis.obter({ site: "guimaraes", id: imovel.id });
    expect(salvo.imovel.videos?.[0]?.titulo).toBe("Visita detalhada");
    expect(salvo.imovel.fichaDetalhada).toMatchObject({ elevador: false, andar: 0 });
    await equipe.admin.imoveis.alterarStatus({ site: "guimaraes", id: imovel.id, status: "publicado" });
    const publico = await visitante.publico.detalhe({ site: "guimaraes", chave: salvo.imovel.codigo });
    expect(publico.imovel.videos).toHaveLength(1);
    expect(publico.imovel).not.toHaveProperty("enderecoPrivado");
    await expect(
      equipe.admin.imoveis.salvar({
        site: "guimaraes",
        id: imovel.id,
        dados: { ...novo, videos: [{ titulo: "Inválido", url: "javascript:alert(1)", ordem: 0 }] },
      }),
    ).rejects.toThrow();
    const limpo = await equipe.admin.imoveis.salvar({
      site: "guimaraes",
      id: imovel.id,
      dados: { ...novo, videos: [] },
    });
    expect(limpo.imovel.videos).toHaveLength(0);
  });

  it("não publica imóvel sem foto", async () => {
    const { equipe } = montar();
    const { imovel } = await equipe.admin.imoveis.salvar({ site: "guimaraes", dados: { ...novo, fotos: [] } });
    await expect(
      equipe.admin.imoveis.alterarStatus({ site: "guimaraes", id: imovel.id, status: "publicado" }),
    ).rejects.toThrow(/foto/);
  });

  it("isola clientes e respeita permissões", async () => {
    const { outroCliente, semPermissao, visitante } = montar();
    await expect(outroCliente.admin.imoveis.listar({ site: "guimaraes" })).rejects.toThrow(/outro cliente/);
    await expect(semPermissao.admin.imoveis.salvar({ site: "guimaraes", dados: novo })).rejects.toThrow(/Permissão/);
    await expect(visitante.admin.resumo({ site: "guimaraes" })).rejects.toThrow(/sessão|Tenant/);
    expect((await semPermissao.admin.imoveis.listar({ site: "guimaraes" })).length).toBeGreaterThan(10);
  });

  it("resumo mostra pendências e pedidos; pedido muda de status", async () => {
    const { visitante, equipe } = montar();
    await visitante.publico.enviarPedido({ ...pedidoBase, tipo: "interesse", imovel: "CA2634" });
    const resumo = await equipe.admin.resumo({ site: "guimaraes" });
    expect(resumo.pedidosNovos).toBe(1);
    expect(resumo.pendentesPublicacao.map((p) => p.codigo)).toContain("SO2710");
    expect(resumo.imoveisPorStatus.publicado).toBeGreaterThan(10);
    const [pedido] = await equipe.admin.pedidos.listar({ site: "guimaraes" });
    const atualizado = await equipe.admin.pedidos.atualizar({
      site: "guimaraes",
      id: pedido!.id,
      status: "em_atendimento",
      observacoesInternas: "Confirmar sábado às 9h",
    });
    expect(atualizado.status).toBe("em_atendimento");
  });

  it("importa feed VRSync mantendo os códigos antigos e sem duplicar", async () => {
    const { equipe, imob } = montar();
    const xml = (await imob.http.feedVrsync("guimaraes", "demo-feed"))!;
    const outro = xml.replaceAll("CA2615", "CA9001").replaceAll("AP2690", "909090");
    const r = await equipe.admin.imoveis.importarVrsync({ site: "guimaraes", xml: outro });
    expect(r.criados).toBe(2);
    expect(r.ignorados).toBeGreaterThan(10);
    const lista = await equipe.admin.imoveis.listar({ site: "guimaraes", texto: "CA9001" });
    expect(lista[0]?.codigo).toBe("CA9001");
    expect(lista[0]?.status).toBe("rascunho");
    const numerico = await equipe.admin.imoveis.listar({ site: "guimaraes", texto: "909090" });
    expect(numerico[0]?.codigo).toBe("909090");
    const repetido = await equipe.admin.imoveis.importarVrsync({ site: "guimaraes", xml: outro });
    expect(repetido.criados).toBe(0);
  });
});

describe("rotas HTTP e ferramentas de agente", () => {
  it("feed exige token; sitemap lista os imóveis visíveis", async () => {
    const { imob } = montar();
    expect(await imob.http.feedVrsync("guimaraes", "errado")).toBeNull();
    expect(await imob.http.feedVrsync("guimaraes", "demo-feed")).toContain("<ListingDataFeed");
    const sitemap = (await imob.http.sitemap("guimaraesimoveistga.com.br"))!;
    expect(sitemap).toContain("/imovel/casa-venda-parque-do-bosque-tangara-da-serra-ca2615");
    expect(sitemap).not.toContain("so2710");
  });

  it("agente busca imóveis e registra visita pelo WhatsApp", async () => {
    const { imob, repo } = montar();
    const ctx = {
      tenantId: DEMO_TENANT,
      usuarioId: null,
      permissoes: new Set(["*"]),
      db: null,
      eventos: new BarramentoMemoria(),
      servicos: new RegistroServicos(),
    };
    const busca = imob.modulo.ferramentas!.find((f) => f.nome === "imobiliaria_buscar_imoveis")!;
    const r = (await busca.executar(ctx, {
      site: "guimaraes",
      filtros: { finalidade: "aluguel", precoMax: 2000 },
    })) as { total: number; imoveis: { link: string }[] };
    expect(r.total).toBeGreaterThan(2);
    expect(r.imoveis[0]!.link).toContain("/imovel/");
    const visita = imob.modulo.ferramentas!.find((f) => f.nome === "imobiliaria_registrar_visita")!;
    expect(visita.efeitoColateral).toBe(true);
    await visita.executar(ctx, {
      site: "guimaraes",
      imovel: "AP2690",
      nome: "Carlos",
      telefone: "65 99988-7766",
      data: "2026-10-25",
      periodo: "tarde",
    });
    expect([...repo.leads.values()][0]?.origem).toBe("whatsapp");
  });
});

it("reconcilia pedidos anteriores para os consumidores novos sem contatos ou duplicação de evento", async () => {
  const { imob, repo, visitante, recebidos } = montar();
  await visitante.publico.enviarPedido({ ...pedidoBase, nome: "Cliente fictício histórico", tipo: "contato" });
  const site = (await repo.resolverSite("guimaraes"))!;
  expect(await imob.http.reconciliarLeads(site.tenantId, site.empresaId)).toEqual({
    recebidos: 1,
    contatosEnviados: 0,
  });
  await imob.http.reconciliarLeads(site.tenantId, site.empresaId);
  expect(recebidos.filter((e) => e.tipo === EVENTOS_IMOBILIARIA.leadRecebido)).toHaveLength(2);
});

it("reconciliação não quebra quando o pedido muda sem mudar a data de atualização", async () => {
  const { imob, repo, visitante, recebidos } = montar();
  await visitante.publico.enviarPedido({ ...pedidoBase, nome: "Cliente fictício", tipo: "contato" });
  const site = (await repo.resolverSite("guimaraes"))!;
  await imob.http.reconciliarLeads(site.tenantId, site.empresaId);
  const lead = [...repo.leads.values()][0]!;
  repo.leads.set(lead.id, { ...lead, nome: "Cliente fictício corrigido" });
  expect(await imob.http.reconciliarLeads(site.tenantId, site.empresaId)).toEqual({
    recebidos: 1,
    contatosEnviados: 0,
  });
  const nomes = recebidos
    .filter((e) => e.tipo === EVENTOS_IMOBILIARIA.leadRecebido)
    .map((e) => (e.dados as { nome: string }).nome);
  expect(nomes).toContain("Cliente fictício corrigido");
});

it("eventos de busca distinguem acessos iguais e reenvio é idempotente", async () => {
  const { visitante, repo } = montar();
  const entrada = { site: "guimaraes", filtros: { tipos: ["casa" as const] } };
  const eventoId = "10000000-0000-4000-a000-000000000001";
  await Promise.all([
    visitante.publico.registrarBusca({ ...entrada, eventoId }),
    visitante.publico.registrarBusca({ ...entrada, eventoId }),
  ]);
  await visitante.publico.registrarBusca({ ...entrada, eventoId: "10000000-0000-4000-a000-000000000002" });
  expect(repo.buscas).toHaveLength(2);
});

it("mapa público cobre o recorte além da página e nunca devolve campos privados", async () => {
  const { visitante } = montar();
  const filtros = { tipos: ["casa" as const], porPagina: 1 };
  const lista = await visitante.publico.buscar({ site: "guimaraes", filtros });
  const mapa = await visitante.publico.mapaResultados({ site: "guimaraes", filtros });
  expect(mapa.totalRecorte).toBe(lista.total);
  expect(mapa.itens.length).toBeGreaterThanOrEqual(lista.itens.length);
  expect(JSON.stringify(mapa)).not.toContain("enderecoPrivado");
  expect(JSON.stringify(mapa)).not.toContain("proprietarioPessoaId");
  const vazio = await visitante.publico.mapaResultados({
    site: "guimaraes",
    filtros,
    area: { sul: 0, oeste: 0, norte: 1, leste: 1 },
  });
  expect(vazio.totalArea).toBe(0);
});

describe("busca cadastral de imóveis", () => {
  it("localiza o código no acervo autorizado e retorna somente os campos de seleção", async () => {
    const { equipe, visitante, outroCliente } = montar();
    const entrada = { site: "guimaraes", texto: "ca2615" };
    const resultado = await equipe.admin.imoveis.opcoes(entrada);
    expect(resultado[0]).toMatchObject({ codigo: "CA2615" });
    expect(Object.keys(resultado[0]!).sort()).toEqual(["bairro", "cidade", "codigo", "id", "status", "titulo"]);
    expect(await equipe.admin.imoveis.opcoes({ ...entrada, status: ["vendido"] })).toEqual([]);
    await expect(visitante.admin.imoveis.opcoes(entrada)).rejects.toThrow();
    await expect(outroCliente.admin.imoveis.opcoes(entrada)).rejects.toThrow();
  });
});
