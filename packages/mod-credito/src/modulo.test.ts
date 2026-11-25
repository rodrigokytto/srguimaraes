import { fakerPT_BR as faker } from "@faker-js/faker";
import { RegistrosMemoria } from "@plataforma/db";
import { NOME_SERVICO_CONSENTIMENTOS, type ServicoConsentimentos } from "@plataforma/mod-core";
import { type Antivirus, ArmazenamentoMemoria, criarModuloDocumentos } from "@plataforma/mod-documentos";
import { BarramentoMemoria, type ContextoPlataforma, RegistroServicos } from "@plataforma/modulo-sdk";
import { describe, expect, it } from "vitest";
import {
  type AdaptadorBanco,
  bancosPadrao,
  criarModuloCredito,
  entradaVinculo,
  type FonteConsulta,
  FonteVinculoEmpregaticio,
  PERMISSOES_CREDITO,
  type RespostaBanco,
  salvarVinculo,
} from "./index.ts";

const T = "00000000-0000-4000-8000-000000000001";
const OUTRO = "00000000-0000-4000-8000-000000000002";
const limpo: Antivirus = { nome: "falso", verificar: async () => ({ situacao: "limpo", motor: "falso" }) };

/** Banco falso conectado: responde o que o teste mandar (nenhuma chamada de rede). */
class BancoFalso implements AdaptadorBanco {
  readonly codigo = "caixa";
  readonly nome = "Caixa (falso)";
  readonly credencialRef = "secret:teste";
  proximas: (RespostaBanco | Error)[] = [];
  enviados = 0;
  situacao() {
    return { conectado: true, motivo: null };
  }
  async enviar() {
    this.enviados++;
    return { estado: "enviado" as const, protocolo: "PROTO-1" };
  }
  async consultar(protocolo: string) {
    const r = this.proximas.shift();
    if (!r) throw new Error("sem resposta");
    if (r instanceof Error) throw r;
    return { ...r, protocolo };
  }
}

function montar(
  opcoes: {
    consentidos?: Set<string>;
    consentimentoQuebrado?: boolean;
    fontes?: FonteConsulta[];
    redigir?: (t: string, p: string) => Promise<string>;
    bancos?: AdaptadorBanco[];
    semDocumentos?: boolean;
  } = {},
) {
  const servicos = new RegistroServicos();
  const eventos = new BarramentoMemoria();
  const publicados: { tipo: string; dados: unknown }[] = [];
  const original = eventos.publicar.bind(eventos);
  eventos.publicar = async <D>(tipo: string, tenantId: string, dados: D) => {
    publicados.push({ tipo, dados });
    return original(tipo, tenantId, dados);
  };
  const docs = criarModuloDocumentos({
    repositorio: new RegistrosMemoria(),
    armazenamento: new ArmazenamentoMemoria(),
    antivirus: limpo,
  });
  if (!opcoes.semDocumentos) void docs.modulo.iniciar?.({ db: null, eventos, servicos });
  const consentimentos: ServicoConsentimentos = {
    async possuiBase(_t, pessoaId, finalidade) {
      if (opcoes.consentimentoQuebrado) throw new Error("banco fora");
      return opcoes.consentidos?.has(`${pessoaId}:${finalidade}`) ?? false;
    },
  };
  servicos.registrar(NOME_SERVICO_CONSENTIMENTOS, consentimentos);
  const m = criarModuloCredito({
    repositorio: new RegistrosMemoria(),
    fontes: opcoes.fontes,
    redigirParecer: opcoes.redigir,
    bancos: opcoes.bancos,
    agora: () => new Date("2026-10-21T15:00:00Z"),
  });
  const ctx = (
    permissoes: string[],
    usuarioId: string | null = "analista-1",
    tenantId: string | null = T,
  ): ContextoPlataforma => ({
    tenantId,
    usuarioId,
    permissoes: new Set(permissoes),
    db: null,
    eventos,
    servicos,
  });
  const chamar = (p: string[], u?: string | null, t?: string | null) => m.router.createCaller(ctx(p, u, t));
  const docsComo = (u = "revisor") =>
    docs.router.createCaller(ctx(["documentos.ler", "documentos.enviar", "documentos.revisar"], u));
  /** Envia e aprova (revisão humana) um documento da pessoa. */
  const documentoAprovado = async (
    pessoaId: string,
    tipo: Parameters<ReturnType<typeof docsComo>["enviar"]>[0]["tipo"],
  ) => {
    const d = docsComo();
    const { documento } = await d.enviar({
      pessoaId,
      tipo,
      nomeArquivo: `${tipo}.pdf`,
      mime: "application/pdf",
      conteudoBase64: Buffer.from(`%PDF-1.4 ${faker.string.alphanumeric(24)}`).toString("base64"),
    });
    const det = await d.detalhar({ id: documento.id });
    await d.revisar({
      id: documento.id,
      versaoRegistro: det.versaoRegistro,
      decisao: "aprovado",
      campos: [{ nome: "nome", valor: "Pessoa" }],
    });
    return documento.id;
  };
  return { m, chamar, publicados, docsComo, documentoAprovado, ctx };
}

const ANALISTA = ["credito.ler", "credito.analisar", "credito.decidir"];
const valoresFin = {
  valorBemCentavos: 37_500_000,
  entradaCentavos: 7_500_000,
  prazoMeses: 360,
  taxaAnualPercent: 10,
  sistema: "SAC" as const,
};
const crediario = (pessoaId: string, extra: Record<string, number> = {}) => ({
  operacao: "crediario_otica" as const,
  participantes: [{ pessoaId, papel: "titular" as const, rendaMensalCentavos: 300_000, tipoRenda: "formal" as const }],
  valores: { valorBemCentavos: 180_000, entradaCentavos: 30_000, prazoMeses: 10, ...extra },
});

describe("mesa de crédito", () => {
  it("declara permissões e exige permissão, tenant e ferramentas com credito.ler", async () => {
    const { m, chamar } = montar();
    expect(m.modulo.permissoes).toEqual([...PERMISSOES_CREDITO]);
    expect(m.modulo.dependeDe).toEqual(["core", "documentos"]);
    await expect(chamar([]).resumo()).rejects.toThrow("Permissão necessária: credito.ler");
    await expect(chamar(["credito.ler"]).dossies.criar(crediario(faker.string.uuid()))).rejects.toThrow(
      "credito.analisar",
    );
    await expect(chamar(ANALISTA, "u", null).resumo()).rejects.toThrow("Tenant");
    await expect(chamar(["credito.ler"]).regras.salvar({ regras: null })).rejects.toThrow("credito.configurar");
    expect(m.modulo.ferramentas?.map((f) => [f.nome, f.permissao, f.efeitoColateral])).toEqual([
      ["credito_status_dossie", "credito.ler", false],
      ["credito_documentos_pendentes", "credito.ler", false],
      ["credito_diligencia_dossie", "credito.analisar", false],
    ]);
  });

  it("checklist ligado à central de documentos: pendente → recebido → aprovado; só então segue para análise", async () => {
    const { chamar, docsComo, documentoAprovado, publicados } = montar();
    const pessoa = faker.string.uuid();
    const c = chamar(ANALISTA);
    const d = await c.dossies.criar(crediario(pessoa));
    expect(d.numero).toBe("CR-2026-000001");
    expect(publicados).toEqual([{ tipo: "credito.dossie.criado", dados: { dossieId: d.id } }]);
    let det = await c.dossies.detalhar({ id: d.id });
    expect(det.analise.checklist.map((i) => [i.chave, i.situacao])).toEqual([
      ["identificacao", "pendente"],
      ["residencia", "pendente"],
      ["renda", "pendente"],
    ]);
    // Recebido, mas sem revisão: não conta como aprovado.
    await docsComo().enviar({
      pessoaId: pessoa,
      tipo: "cnh",
      nomeArquivo: "cnh.pdf",
      mime: "application/pdf",
      conteudoBase64: Buffer.from("%PDF-1.4 cnh").toString("base64"),
    });
    det = await c.dossies.detalhar({ id: d.id });
    expect(det.analise.checklist[0]?.situacao).toBe("recebido");
    await expect(c.dossies.enviarParaAnalise({ id: d.id })).rejects.toThrow("Faltam documentos");
    await documentoAprovado(pessoa, "rg");
    await documentoAprovado(pessoa, "comprovante_residencia");
    det = await c.dossies.detalhar({ id: d.id });
    expect(det.analise.checklist.map((i) => i.situacao)).toEqual(["aprovado", "aprovado", "pendente"]);
    expect(det.analise.checklistCompleto).toBe(true); // renda é opcional no crediário
    expect((await c.dossies.enviarParaAnalise({ id: d.id })).etapa).toBe("analise");
  });

  it("sem a central de documentos o checklist fica pendente e não avança", async () => {
    const { chamar } = montar({ semDocumentos: true });
    const c = chamar(ANALISTA);
    const d = await c.dossies.criar(crediario(faker.string.uuid()));
    const det = await c.dossies.detalhar({ id: d.id });
    expect(det.analise.documentosDisponiveis).toBe(false);
    await expect(c.dossies.enviarParaAnalise({ id: d.id })).rejects.toThrow("Faltam documentos");
  });

  it("vínculo empregatício do RH só sai com consentimento de análise de crédito e fica na trilha", async () => {
    const pessoa = faker.string.uuid();
    const repo = new RegistrosMemoria();
    await salvarVinculo(
      repo,
      T,
      entradaVinculo.parse({
        pessoaId: pessoa,
        origem: { sistema: "nossagente", idExterno: "1" },
        empregador: "Empregador de teste",
        salarioMensalCentavos: 480_000,
        cnh: { numero: faker.string.numeric(11), categoria: "B" },
      }),
    );
    const fonte = new FonteVinculoEmpregaticio(repo, null);
    const sem = montar({ fontes: [fonte] });
    const d = await sem.chamar(ANALISTA).dossies.criar(crediario(pessoa));
    const bloqueada = await sem
      .chamar(ANALISTA)
      .dossies.consultar({ id: d.id, tipo: "vinculo_empregaticio", pessoaId: pessoa });
    expect(bloqueada).toMatchObject({ situacao: "bloqueada_sem_consentimento", resumo: null });

    const com = montar({ fontes: [fonte], consentidos: new Set([`${pessoa}:analise_credito`]) });
    const d2 = await com.chamar(ANALISTA).dossies.criar(crediario(pessoa));
    const r = await com
      .chamar(ANALISTA)
      .dossies.consultar({ id: d2.id, tipo: "vinculo_empregaticio", pessoaId: pessoa });
    expect(r).toMatchObject({
      situacao: "realizada",
      fonte: "Vínculo empregatício (RH)",
      resumo: { empregador: "Empregador de teste", rendaMensalCentavos: 480_000, cnhCategoria: "B" },
    });
    const det = await com.chamar(ANALISTA).dossies.detalhar({ id: d2.id });
    expect(det.dossie.trilha.some((t) => t.acao === "consulta_vinculo_empregaticio")).toBe(true);
  });

  it("consulta sem consentimento é bloqueada e a fonte nem é chamada", async () => {
    const pessoa = faker.string.uuid();
    let chamadas = 0;
    const biro: FonteConsulta = {
      tipo: "biro",
      nome: "Birô falso",
      async consultar() {
        chamadas++;
        return { resumo: { restricoes: 0 } };
      },
    };
    const sem = montar({ fontes: [biro] });
    const d = await sem.chamar(ANALISTA).dossies.criar(crediario(pessoa));
    expect((await sem.chamar(ANALISTA).dossies.consultar({ id: d.id, tipo: "biro", pessoaId: pessoa })).situacao).toBe(
      "bloqueada_sem_consentimento",
    );
    // Consentimento de outra finalidade não serve para Open Finance.
    const parcial = montar({ fontes: [biro], consentidos: new Set([`${pessoa}:analise_credito`]) });
    const d2 = await parcial.chamar(ANALISTA).dossies.criar(crediario(pessoa));
    const c2 = parcial.chamar(ANALISTA);
    expect((await c2.dossies.consultar({ id: d2.id, tipo: "open_finance", pessoaId: pessoa })).situacao).toBe(
      "bloqueada_sem_consentimento",
    );
    expect((await c2.dossies.consultar({ id: d2.id, tipo: "scr", pessoaId: pessoa })).situacao).toBe(
      "bloqueada_fonte_desconectada",
    );
    expect(chamadas).toBe(0);
    const r = await c2.dossies.consultar({ id: d2.id, tipo: "biro", pessoaId: pessoa });
    expect(r).toMatchObject({ situacao: "realizada", fonte: "Birô falso", resumo: { restricoes: 0 } });
    expect(chamadas).toBe(1);
    // Serviço de consentimento fora do ar: bloqueia.
    const quebrado = montar({ fontes: [biro], consentimentoQuebrado: true });
    const d3 = await quebrado.chamar(ANALISTA).dossies.criar(crediario(pessoa));
    expect(
      (await quebrado.chamar(ANALISTA).dossies.consultar({ id: d3.id, tipo: "biro", pessoaId: pessoa })).situacao,
    ).toBe("bloqueada_sem_consentimento");
    await expect(c2.dossies.consultar({ id: d2.id, tipo: "biro", pessoaId: faker.string.uuid() })).rejects.toThrow(
      "no dossiê",
    );
    expect(chamadas).toBe(1);
  });

  it("parecer da IA é preliminar, sem dado pessoal no prompt, e nunca decide", async () => {
    const prompts: string[] = [];
    const { chamar, documentoAprovado } = montar({
      redigir: async (_t, p) => {
        prompts.push(p);
        return "APROVADO. Pode liberar o crédito.";
      },
    });
    const pessoa = faker.string.uuid();
    const c = chamar(ANALISTA);
    const d = await c.dossies.criar(crediario(pessoa));
    await documentoAprovado(pessoa, "cnh");
    await documentoAprovado(pessoa, "comprovante_residencia");
    await c.dossies.enviarParaAnalise({ id: d.id });
    const comParecer = await c.dossies.parecer({ id: d.id });
    expect(comParecer.parecer).toMatchObject({ preliminar: true, exigeAprovacao: true, origem: "ia:parecer_credito" });
    expect(comParecer.etapa).toBe("analise");
    expect(comParecer.decisao).toBeNull();
    expect(prompts[0]).not.toContain(pessoa);
    expect(prompts[0]).not.toContain(d.id);
    expect(prompts[0]).toContain("Não decida");
    // Sem usuário identificado (ex.: agente), não há decisão.
    await expect(
      chamar(ANALISTA, null).dossies.decidir({
        id: d.id,
        versaoRegistro: comParecer.versaoRegistro,
        resultado: "aprovar",
        motivo: "Decisão sem pessoa",
      }),
    ).rejects.toThrow("usuário identificado");
    // IA desligada: o parecer simplesmente não existe.
    const semIA = montar();
    const d2 = await semIA.chamar(ANALISTA).dossies.criar(crediario(pessoa));
    await expect(semIA.chamar(ANALISTA).dossies.parecer({ id: d2.id })).rejects.toThrow("não configurada");
  });

  it("decisão humana com motivo, alçada dupla por pessoas diferentes e impedimento da política", async () => {
    const { chamar, documentoAprovado, publicados } = montar();
    const pessoa = faker.string.uuid();
    const a1 = chamar(ANALISTA, "analista-1");
    // Crediário de R$ 4.500 (acima de R$ 3 mil): alçada dupla.
    const d = await a1.dossies.criar(crediario(pessoa, { valorBemCentavos: 500_000, entradaCentavos: 50_000 }));
    await documentoAprovado(pessoa, "cnh");
    await documentoAprovado(pessoa, "comprovante_residencia");
    let x = await a1.dossies.enviarParaAnalise({ id: d.id });
    const det = await a1.dossies.detalhar({ id: d.id });
    expect(det.analise.regras.alcada).toBe("dupla");
    expect(det.analise.indicadores).toMatchObject({
      valorFinanciadoCentavos: 450_000,
      parcelaInicialCentavos: 45_000,
      comprometimentoRenda: 0.15,
    });
    await expect(
      a1.dossies.decidir({ id: d.id, versaoRegistro: x.versaoRegistro, resultado: "aprovar", motivo: "curto" }),
    ).rejects.toThrow();
    x = await a1.dossies.decidir({
      id: d.id,
      versaoRegistro: x.versaoRegistro,
      resultado: "aprovar",
      motivo: "Renda comprovada e baixa dívida",
    });
    expect(x.etapa).toBe("decisao");
    expect(x.decisao).toBeNull();
    await expect(
      a1.dossies.decidir({
        id: d.id,
        versaoRegistro: x.versaoRegistro,
        resultado: "aprovar",
        motivo: "Confirmo minha própria análise",
      }),
    ).rejects.toThrow("outra pessoa");
    x = await chamar(ANALISTA, "gerente-2").dossies.decidir({
      id: d.id,
      versaoRegistro: x.versaoRegistro,
      resultado: "aprovar",
      motivo: "De acordo com a análise da mesa",
    });
    expect(x.etapa).toBe("encerrado"); // crediário não vai ao banco
    expect(x.decisao).toMatchObject({ resultado: "aprovar", decisores: ["analista-1", "gerente-2"], alcada: "dupla" });
    expect(publicados.at(-1)).toEqual({
      tipo: "credito.dossie.decidido",
      dados: { dossieId: d.id, resultado: "aprovar" },
    });

    // Comprometimento acima de 50%: aprovação impedida; recusa com motivo vale.
    const p2 = faker.string.uuid();
    const d2 = await a1.dossies.criar(crediario(p2, { compromissosMensaisCentavos: 150_000 }));
    await documentoAprovado(p2, "cnh");
    await documentoAprovado(p2, "comprovante_residencia");
    const y = await a1.dossies.enviarParaAnalise({ id: d2.id });
    await expect(
      a1.dossies.decidir({
        id: d2.id,
        versaoRegistro: y.versaoRegistro,
        resultado: "aprovar",
        motivo: "Tentativa acima da política",
      }),
    ).rejects.toThrow("impedida");
    const r = await a1.dossies.decidir({
      id: d2.id,
      versaoRegistro: y.versaoRegistro,
      resultado: "recusar",
      motivo: "Comprometimento acima de 50%",
    });
    expect(r).toMatchObject({ etapa: "encerrado", decisao: { resultado: "recusar", decisores: ["analista-1"] } });
  });

  it("bancos sem credencial ficam desconectados; estado do pedido só muda pela resposta do banco", async () => {
    const falso = new BancoFalso();
    const desconectados = bancosPadrao({ CREDITO_BB_CREDENCIAL_REF: "projects/x/secrets/bb" });
    const { chamar, documentoAprovado, publicados } = montar({
      bancos: [falso, ...desconectados.filter((b) => b.codigo !== "caixa")],
    });
    const resumoPadrao = await montar().chamar(["credito.ler"]).resumo();
    expect(resumoPadrao.bancos.every((b) => !b.conectado && b.motivo === "Sem credencial configurada.")).toBe(true);
    expect(resumoPadrao.bancos.map((b) => b.codigo)).toEqual([
      "caixa",
      "bb",
      "sicredi",
      "sicoob",
      "inter",
      "itau",
      "bradesco",
      "santander",
    ]);
    const resumo = await chamar(["credito.ler"]).resumo();
    expect(resumo.bancos.find((b) => b.codigo === "bb")).toMatchObject({
      conectado: false,
      credencialReferenciada: true,
      motivo: "Integração com este banco ainda não implementada.",
    });
    expect(JSON.stringify(resumo)).not.toContain("projects/x/secrets");

    const pessoa = faker.string.uuid();
    const c = chamar(ANALISTA, "analista-1");
    const d = await c.dossies.criar({
      operacao: "financiamento_imobiliario",
      participantes: [{ pessoaId: pessoa, papel: "titular", rendaMensalCentavos: 1_200_000, tipoRenda: "formal" }],
      valores: valoresFin,
    });
    for (const t of [
      "cnh",
      "comprovante_renda",
      "extrato_bancario",
      "comprovante_residencia",
      "certidao",
      "matricula_imovel",
    ] as const)
      await documentoAprovado(pessoa, t);
    // Antes da decisão interna não vai ao banco.
    await expect(c.dossies.enviarAoBanco({ id: d.id, banco: "caixa" })).rejects.toThrow("aprovado na decisão");
    let x = await c.dossies.enviarParaAnalise({ id: d.id });
    x = await c.dossies.decidir({
      id: d.id,
      versaoRegistro: x.versaoRegistro,
      resultado: "aprovar",
      motivo: "Dentro da política e documentos ok",
    });
    expect(x.etapa).toBe("banco");
    await expect(c.dossies.enviarAoBanco({ id: d.id, banco: "bb" })).rejects.toThrow("desconectado");
    x = await c.dossies.enviarAoBanco({ id: d.id, banco: "caixa" });
    const pedido = x.pedidosBanco[0];
    expect(pedido).toMatchObject({ banco: "caixa", protocolo: "PROTO-1", estado: "enviado" });
    expect(pedido?.respostas[0]?.origem).toBe("adaptador:caixa");
    await expect(c.dossies.enviarAoBanco({ id: d.id, banco: "caixa" })).rejects.toThrow("em andamento");
    expect(falso.enviados).toBe(1);
    // Falha de comunicação não muda o estado.
    falso.proximas = [
      new Error("timeout"),
      { estado: "pendencia_banco", protocolo: "", mensagem: "Falta certidão atualizada" },
    ];
    x = await c.dossies.atualizarPedido({ id: d.id, pedidoId: pedido?.id as string });
    expect(x.pedidosBanco[0]).toMatchObject({ estado: "enviado", falhas: [{ mensagem: "timeout" }] });
    x = await c.dossies.atualizarPedido({ id: d.id, pedidoId: pedido?.id as string });
    expect(x.pedidosBanco[0]?.estado).toBe("pendencia_banco");
    expect(x.etapa).toBe("banco");
    falso.proximas = [{ estado: "aprovado_banco", protocolo: "" }];
    x = await c.dossies.atualizarPedido({ id: d.id, pedidoId: pedido?.id as string });
    expect(x.pedidosBanco[0]?.respostas.map((r) => r.estado)).toEqual(["enviado", "pendencia_banco", "aprovado_banco"]);
    expect(x.etapa).toBe("encerrado");
    expect(publicados.filter((p) => p.tipo === "credito.pedido_banco.atualizado").map((p) => p.dados)).toEqual([
      { dossieId: d.id, pedidoId: pedido?.id, banco: "caixa", estado: "enviado" },
      { dossieId: d.id, pedidoId: pedido?.id, banco: "caixa", estado: "pendencia_banco" },
      { dossieId: d.id, pedidoId: pedido?.id, banco: "caixa", estado: "aprovado_banco" },
    ]);
  });

  it("ferramentas de agente: status neutro ao cliente e documentos pendentes; sem score, regra ou promessa", async () => {
    const { m, chamar, ctx } = montar();
    const pessoa = faker.string.uuid();
    const d = await chamar(ANALISTA).dossies.criar(crediario(pessoa));
    const [status, pendentes] = m.modulo.ferramentas ?? [];
    const c = { ...ctx(["credito.ler"], "agente"), tenantId: T };
    const s = (await status?.executar(c, { numero: d.numero, pessoaId: pessoa })) as Record<string, unknown>;
    expect(s).toMatchObject({ encontrado: true, numero: "CR-2026-000001", documentosPendentes: 2 });
    expect(Object.keys(s).sort()).toEqual([
      "aviso",
      "documentosPendentes",
      "encontrado",
      "mensagem",
      "numero",
      "operacao",
    ]);
    expect(String(s.mensagem)).not.toMatch(/aprovad/i);
    expect(String(s.aviso)).toMatch(/Não há aprovação garantida/);
    // Outra pessoa com o número não vê nada.
    expect(await status?.executar(c, { numero: d.numero, pessoaId: faker.string.uuid() })).toEqual({
      encontrado: false,
    });
    expect(await pendentes?.executar(c, { numero: d.numero, pessoaId: pessoa })).toEqual({
      encontrado: true,
      pendentes: [
        { descricao: "Documento de identificação (RG, CNH ou CIN)", obrigatorio: true },
        { descricao: "Comprovante de residência", obrigatorio: true },
        { descricao: "Comprovante de renda", obrigatorio: false },
      ],
      emConferencia: [],
    });
    await expect(
      status?.executar({ ...ctx([], "agente"), tenantId: T }, { numero: d.numero, pessoaId: pessoa }),
    ).rejects.toThrow("credito.ler");
  });

  it("isola tenants e valida regras configuradas", async () => {
    const { chamar } = montar();
    const d = await chamar(ANALISTA).dossies.criar(crediario(faker.string.uuid()));
    expect(await chamar(ANALISTA, "u", OUTRO).dossies.listar()).toEqual([]);
    await expect(chamar(ANALISTA, "u", OUTRO).dossies.detalhar({ id: d.id })).rejects.toThrow("não encontrado");
    expect((await chamar(ANALISTA, "u", OUTRO).dossies.criar(crediario(faker.string.uuid()))).numero).toBe(
      "CR-2026-000001",
    );
    const admin = chamar(["credito.ler", "credito.configurar"]);
    await expect(
      admin.regras.salvar({
        regras: [{ id: "X", descricao: "inválida", indicador: "ltv", operador: ">", valor: 1, efeito: "alerta" }],
      }),
    ).rejects.toThrow();
    const r = await admin.regras.salvar({
      regras: [
        {
          id: "tudo_dupla",
          descricao: "Tudo em dupla",
          indicador: "prazoMeses",
          operador: ">=",
          valor: 1,
          efeito: "alcada_dupla",
        },
      ],
    });
    expect(r.padrao).toBe(false);
    expect((await chamar(ANALISTA).dossies.detalhar({ id: d.id })).analise.regras.alcada).toBe("dupla");
    expect((await admin.regras.salvar({ regras: null })).padrao).toBe(true);
    expect((await chamar(ANALISTA, "u", OUTRO).regras.obter()).padrao).toBe(true);
  });
});
