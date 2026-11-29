import { fakerPT_BR } from "@faker-js/faker";
import { RegistrosMemoria } from "@plataforma/db";
import type { Imovel } from "@plataforma/mod-imobiliaria";
import Fastify from "fastify";
import { describe, expect, it } from "vitest";
import type { Sessao } from "./acesso.ts";
import { enderecoInterno, urlPermitida } from "./baixar-imagem.ts";
import {
  avaliarFotos,
  buscarNoAcervo,
  extrairJson,
  type IaOnda33,
  type ImovelBusca,
  lerAvaliacaoFoto,
  lerEscolhaItens,
  lerRoteiro,
  lerTriagem,
  notaLexica,
  precificar,
} from "./ia-onda33.ts";
import { registrarRotasImobiliariaAvancada, type TaxaParaSimulacao } from "./imobiliaria-avancada-onda32.ts";
import { registrarRotasResolveIa, TABELA_RESOLVE } from "./resolve-ia-onda32.ts";

const TENANT = "11111111-1111-4111-8111-111111111111";
const EMPRESA = "22222222-2222-4222-8222-222222222222";

const imovelBusca = (p: Partial<ImovelBusca>): ImovelBusca => ({
  codigo: "CA-1",
  titulo: "Casa",
  tipo: "casa",
  bairro: "Centro",
  quartos: 2,
  descricao: "",
  caracteristicas: [],
  ...p,
});

const imovel = (p: Partial<Imovel>): Imovel =>
  ({
    id: fakerPT_BR.string.uuid(),
    tenantId: TENANT,
    empresaId: EMPRESA,
    codigo: "CA-1",
    slug: "ca-1",
    status: "publicado",
    tipo: "casa",
    finalidades: ["venda"],
    titulo: "Casa térrea",
    descricao: "",
    bairro: "Centro",
    cidade: "Tangará da Serra",
    uf: "MT",
    quartos: 2,
    suites: 0,
    banheiros: 1,
    vagas: 1,
    caracteristicas: [],
    fotos: [],
    visualizacoes: 0,
    criadoEm: new Date(),
    atualizadoEm: new Date(),
    publicadoEm: new Date(),
    ...p,
  }) as Imovel;

describe("IA da onda 33: funções", () => {
  it("extrai JSON da resposta do modelo mesmo com texto e cercas em volta", () => {
    expect(extrairJson<{ a: number }>('Claro!\n```json\n{"a": 1}\n```')).toEqual({ a: 1 });
    expect(extrairJson("sem json")).toBeNull();
  });

  it("busca com embeddings quando o serviço existe e ordena pela semelhança", async () => {
    const acervo = [
      imovelBusca({ codigo: "A", titulo: "Apartamento no centro", tipo: "apartamento" }),
      imovelBusca({ codigo: "B", titulo: "Casa com piscina", caracteristicas: ["piscina"] }),
    ];
    const ia: IaOnda33 = {
      embeddings: async (textos) => textos.map((t) => (t.toLowerCase().includes("piscina") ? [1, 0] : [0, 1])),
    };
    const r = await buscarNoAcervo(ia, "quero piscina", acervo, 5);
    expect(r.iaReal).toBe(true);
    expect(r.motor).toContain("bge-m3");
    expect(r.resultados[0]?.codigo).toBe("B");
    expect(r.resultados[0]?.motivos).toContain("piscina");
  });

  it("sem serviço de embeddings, a busca avisa que usou as palavras do pedido", async () => {
    const r = await buscarNoAcervo({}, "casa piscina", [imovelBusca({ codigo: "B", titulo: "Casa com piscina" })], 5);
    expect(r.iaReal).toBe(false);
    expect(r.motor).toContain("não configurado");
    expect(r.resultados).toHaveLength(1);
    expect(notaLexica("piscina aquecida", "Casa com piscina")).toBeCloseTo(0.5);
  });

  it("lê a avaliação da foto e descarta cômodo fora da lista", () => {
    expect(lerAvaliacaoFoto('{"comodo":"Cozinha","nota":140,"boaParaCapa":false,"problemas":["escura"]}')).toEqual({
      comodo: "Cozinha",
      nota: 100,
      boaParaCapa: false,
      problemas: ["escura"],
    });
    expect(lerAvaliacaoFoto('{"comodo":"Nave espacial","nota":50}')?.comodo).toBe("Outro");
  });

  it("avalia fotos pelo modelo de visão e, sem ele, não inventa nota", async () => {
    const comVisao = await avaliarFotos(
      {
        leitorFotos: {
          descricao: "visão de teste",
          ler: async () => '{"comodo":"Fachada","nota":90,"boaParaCapa":true,"problemas":[]}',
        },
        baixarImagem: async () => ({ dados: new Uint8Array([1]), mime: "image/jpeg" }),
      },
      [{ url: "https://exemplo.com.br/a.jpg" }],
    );
    expect(comVisao.iaReal).toBe(true);
    expect(comVisao.notaMedia).toBe(90);
    expect(comVisao.capaSugerida).toBe("https://exemplo.com.br/a.jpg");

    const semVisao = await avaliarFotos({}, [{ url: "https://exemplo.com.br/cozinha.jpg" }]);
    expect(semVisao.iaReal).toBe(false);
    expect(semVisao.fotos[0]?.comodo).toBe("Cozinha");
    expect(semVisao.fotos[0]?.nota).toBeNull();
    expect(semVisao.notaMedia).toBeNull();
  });

  it("valida o roteiro do modelo e recorta cenas fora da duração", () => {
    const r = lerRoteiro(
      '{"titulo":"Tour","gancho":"Olha isso","cenas":[{"inicio":0,"fim":10,"imagem":"fachada","locucao":"oi"},{"inicio":20,"fim":90,"imagem":"sala","locucao":"x"}],"chamadaFinal":"Chame","hashtags":["Tangara","#casa"]}',
      30,
    );
    expect(r?.cenas[1]?.fim).toBe(30);
    expect(r?.hashtags).toEqual(["#Tangara", "#casa"]);
    expect(lerRoteiro('{"titulo":"x","cenas":[]}', 30)).toBeNull();
  });

  it("o modelo só escolhe itens da tabela; o preço vem da tabela com BDI", () => {
    const codigo = TABELA_RESOLVE[0]!.codigo;
    const escolha = lerEscolhaItens(
      `{"itens":[{"codigo":"${codigo}","quantidade":2},{"codigo":"INVENTADO","quantidade":1}],"diagnostico":"disjuntor","severidade":"Urgente","perguntas":[]}`,
      TABELA_RESOLVE,
    );
    expect(escolha?.itens).toEqual([{ codigo, quantidade: 2 }]);
    const p = precificar(escolha!.itens, TABELA_RESOLVE, 22.5, 2500);
    const t = TABELA_RESOLVE[0]!;
    const direto = (t.custoMaterialCentavos + t.custoMaoObraCentavos) * 2;
    expect(p.totalCentavos).toBe(direto + Math.round(direto * 0.225) + 2500);
  });

  it("lê a triagem e corrige categoria desconhecida", () => {
    expect(lerTriagem('{"categoria":"foguete","urgencia":"alta","resposta":"Oi"}')).toEqual({
      categoria: "hidraulica",
      urgencia: "alta",
      resposta: "Oi",
    });
  });

  it("bloqueia endereço interno e só aceita https para baixar foto", async () => {
    expect(enderecoInterno("169.254.169.254")).toBe(true);
    expect(enderecoInterno("10.0.0.5")).toBe(true);
    expect(enderecoInterno("::ffff:127.0.0.1")).toBe(true);
    expect(enderecoInterno("142.250.0.1")).toBe(false);
    const dns = async () => ["142.250.0.1"];
    expect(await urlPermitida("https://storage.googleapis.com/a.jpg", dns)).toBe(true);
    expect(await urlPermitida("http://storage.googleapis.com/a.jpg", dns)).toBe(false);
    expect(await urlPermitida("https://metadata.google.internal/x", dns)).toBe(false);
    expect(await urlPermitida("https://interno.exemplo/x", async () => ["10.1.1.1"])).toBe(false);
  });
});

describe("IA da onda 33: rotas", () => {
  let taxasEquipe: TaxaParaSimulacao[] = [];
  const sessao = (permissoes: string[]): Sessao => ({
    tenantId: TENANT,
    usuarioId: "u1",
    permissoes,
    site: "casanova",
    expiraEm: Date.now() + 3600_000,
  });
  const montar = (permissoes: string[] | null, ia: IaOnda33 = {}) => {
    const app = Fastify();
    const registros = new RegistrosMemoria();
    const base = {
      sessao: async (cab?: string) => (permissoes && cab === "Bearer ok" ? sessao(permissoes) : null),
      site: async () => ({ tenantId: TENANT, empresaId: EMPRESA }),
      ia,
    };
    registrarRotasImobiliariaAvancada(app, {
      ...base,
      registros,
      acervo: async () => [
        imovel({
          codigo: "CA-1",
          titulo: "Casa com piscina",
          caracteristicas: ["piscina"],
          precoVenda: 500000,
          areaConstruida: 125,
        }),
        imovel({
          codigo: "AP-2",
          titulo: "Apartamento",
          tipo: "apartamento",
          status: "rascunho",
          fotos: [{ url: "https://exemplo.com.br/sala.jpg", ordem: 0 }],
        }),
      ],
      taxasFinanciamento: async () => taxasEquipe,
    });
    registrarRotasResolveIa(app, base);
    return { app, registros };
  };
  const post = (app: ReturnType<typeof Fastify>, url: string, payload: unknown = {}, logado = true) =>
    app.inject({
      method: "POST",
      url,
      payload: payload as object,
      headers: logado ? { authorization: "Bearer ok" } : {},
    });

  const ROTAS = [
    "/api/imobiliaria/cadastro-inteligente-ia/analisar",
    "/api/imoveis/cadastro-inteligente-ia/analisar-avancado",
    "/api/imobiliaria/busca-semantica",
    "/api/imoveis/busca-semantica",
    "/api/imobiliaria/corban/esteira-habitacional",
    "/api/imobiliaria/locacao/analise-credito-inquilino",
    "/api/imobiliaria/rede-parcerias/oportunidades",
    "/api/imobiliaria/rede-parcerias/termo-digital",
    "/api/imobiliaria/fotos/analisar-ia",
    "/api/imobiliaria/marketing/gerar-roteiro-video-ia",
    "/api/corretor/notificacoes/registrar-push",
    "/api/corretor/notificacoes/enviar-teste",
    "/api/erp/resolve/ia/orcamento-express",
    "/api/resolve/ia/orcamento-express",
    "/api/erp/resolve/ia/despacho-geointeligente",
    "/api/erp/resolve/imobiliaria/chamados-locacao",
    "/api/erp/resolve/ia/chat-diagnostico",
    "/api/erp/resolve/financeiro/repasses-pix",
    "/api/erp/resolve/fiscal/emitir-nfse",
  ];

  it("todas as rotas recusam quem não está logado (antes respondiam a qualquer um)", async () => {
    const { app } = montar(["*"]);
    for (const url of ROTAS) expect((await post(app, url, {}, false)).statusCode, url).toBe(401);
  });

  it("sem a permissão certa, 403 (a notificação do corretor só exige login)", async () => {
    const { app } = montar(["crm.ler"]);
    for (const url of ROTAS.filter((r) => !r.includes("/corretor/")))
      expect((await post(app, url)).statusCode, url).toBe(403);
  });

  it("cadastro por texto: preço de referência vem da mediana do m² do acervo da empresa (com n)", async () => {
    const { app } = montar(["imobiliaria.imovel.gravar"]);
    const r = (
      await post(app, "/api/imobiliaria/cadastro-inteligente-ia/analisar", {
        textoLivre: "Casa no Centro com área construída de 100m2",
      })
    ).json();
    expect(r.resultado.dadosCadastrais.valorVendaSugerido).toBe(400000); // 100 m² × R$ 4.000/m² (CA-1)
    expect(r.resultado.origemValores.venda).toBe("acervo");
    expect(r.resultado.origemValores.referencia).toMatchObject({ bairro: "Centro", amostrasVenda: 1 });
    const semRef = (
      await post(app, "/api/imobiliaria/cadastro-inteligente-ia/analisar", {
        textoLivre: "Casa no Jardim Europa com área construída de 100m2",
      })
    ).json();
    expect(semRef.resultado.dadosCadastrais.valorVendaSugerido).toBe(0);
    expect(semRef.resultado.origemValores.venda).toBe("sem referência");
  });

  it("esteira habitacional: taxas da tabela da equipe, sem protocolo e etapas pendentes", async () => {
    const { app } = montar(["imobiliaria.lead.gravar"]);
    const corpo = { valorImovel: 400000, valorEntrada: 100000, rendaFamiliarBruta: 15000, prazoMeses: 360 };
    taxasEquipe = [];
    const vazio = (await post(app, "/api/imobiliaria/corban/esteira-habitacional", corpo)).json();
    expect(vazio.esteira.comparativoBancario).toEqual([]);
    expect(vazio.esteira.protocoloCorban).toBeNull();
    expect(vazio.referenciaBcb.disponivel).toBe(false);
    taxasEquipe = [
      {
        bancoNome: "Banco de Teste",
        linha: "SBPE",
        taxaNominalAa: 10,
        prazoMaximoMeses: 420,
        fonteOficial: "Tabela cadastrada",
        vigenciaInicio: "2026-11-01",
        atualizadoPor: "u1",
      },
    ];
    const r = (await post(app, "/api/imobiliaria/corban/esteira-habitacional", corpo)).json();
    expect(r.esteira.comparativoBancario).toHaveLength(1);
    expect(r.esteira.comparativoBancario[0]).toMatchObject({ taxaNominalAnualPct: 10, fonteTaxa: "Tabela cadastrada" });
    expect(r.esteira.etapasEsteiraCorban.every((e: { status: string }) => e.status === "pendente")).toBe(true);
    expect(JSON.stringify(r)).not.toMatch(/SICAQ/);
  });

  it("busca semântica usa o acervo real publicado, não uma lista fixa", async () => {
    const { app } = montar(["imobiliaria.lead.ler"]);
    const r = (await post(app, "/api/imobiliaria/busca-semantica", { consulta: "casa com piscina" })).json();
    expect(r.acervoAvaliado).toBe(1); // o rascunho fica de fora
    expect(r.resultados[0].codigo).toBe("CA-1");
    expect(r.iaReal).toBe(false);
  });

  it("rotas antigas da rede (acervo próprio como 'MLS' com 6% fixo e termo sem assinatura) respondem 410", async () => {
    const { app } = montar(["imobiliaria.lead.ler", "imobiliaria.lead.gravar"]);
    for (const url of [
      "/api/imobiliaria/rede-parcerias/oportunidades",
      "/api/imobiliaria/rede-parcerias/termo-digital",
    ]) {
      const r = await post(app, url);
      expect(r.statusCode, url).toBe(410);
      expect(r.json().erro).toContain("/api/mercado/parcerias");
    }
  });

  it("fotos: analisa as fotos do imóvel pelo código, com o modelo de visão", async () => {
    const { app } = montar(["imobiliaria.imovel.gravar"], {
      leitorFotos: {
        descricao: "visão",
        ler: async () => '{"comodo":"Sala","nota":80,"boaParaCapa":false,"problemas":[]}',
      },
      baixarImagem: async () => ({ dados: new Uint8Array([1]), mime: "image/jpeg" }),
    });
    const r = (await post(app, "/api/imobiliaria/fotos/analisar-ia", { imovelCodigo: "AP-2" })).json();
    expect(r.iaReal).toBe(true);
    expect(r.fotos[0].comodo).toBe("Sala");
    expect((await post(app, "/api/imobiliaria/fotos/analisar-ia", { imovelCodigo: "CA-1" })).statusCode).toBe(422);
    expect((await post(app, "/api/imobiliaria/fotos/analisar-ia", { imovelCodigo: "XX-9" })).statusCode).toBe(404);
  });

  it("roteiro de vídeo pelo Cérebro e, se ele falhar, modelo fixo avisado", async () => {
    const roteiro =
      '{"titulo":"Tour","gancho":"Veja","cenas":[{"inicio":0,"fim":30,"imagem":"fachada","locucao":"oi"}],"chamadaFinal":"Chame","hashtags":["#casa"]}';
    const comIa = montar(["imobiliaria.imovel.gravar"], { executar: async () => ({ texto: roteiro }) });
    const r1 = (
      await post(comIa.app, "/api/imobiliaria/marketing/gerar-roteiro-video-ia", { imovelCodigo: "CA-1" })
    ).json();
    expect(r1.iaReal).toBe(true);
    expect(r1.roteiro.titulo).toBe("Tour");
    const quebrado = montar(["imobiliaria.imovel.gravar"], {
      executar: async () => {
        throw new Error("fora do ar");
      },
    });
    const r2 = (
      await post(quebrado.app, "/api/imobiliaria/marketing/gerar-roteiro-video-ia", { imovelCodigo: "CA-1" })
    ).json();
    expect(r2.iaReal).toBe(false);
    expect(r2.avisos[0]).toContain("indisponível");
  });

  it("notificação: grava a inscrição do usuário logado e não finge envio", async () => {
    const { app, registros } = montar(["crm.ler"]);
    const r = await post(app, "/api/corretor/notificacoes/registrar-push", {
      endpoint: "https://fcm.googleapis.com/fcm/send/abc",
      keys: { p256dh: "chave-p256dh-teste", auth: "auth-teste" },
    });
    expect(r.statusCode).toBe(200);
    const salvas = await registros.transacao(TENANT, (tx) =>
      tx.listar<{ usuarioId: string }>("push_inscricao", EMPRESA),
    );
    expect(salvas[0]?.usuarioId).toBe("u1");
    expect((await post(app, "/api/corretor/notificacoes/enviar-teste")).statusCode).toBe(501);
  });

  it("orçamento express: o Cérebro escolhe itens; sem chave Pix, avisa em vez de gerar Pix falso", async () => {
    const codigo = TABELA_RESOLVE[1]!.codigo;
    const { app } = montar(["erp.catalogo.gravar"], {
      executar: async () => ({
        texto: `{"itens":[{"codigo":"${codigo}","quantidade":1}],"diagnostico":"vazamento","severidade":"Alta","perguntas":["Onde fica?"]}`,
      }),
    });
    const r = (
      await post(app, "/api/erp/resolve/ia/orcamento-express", {
        bairro: "Centro",
        descricaoPatologia: "cano pingando",
      })
    ).json();
    expect(r.iaReal).toBe(true);
    expect(r.itens[0].codigo).toBe(codigo);
    expect(r.deslocamentoCentavos).toBe(0);
    expect(r.pixCopiaECola).toBeNull();
    expect(r.avisos.join(" ")).toContain("Pix");
  });

  it("triagem: emergência continua com a instrução de segurança mesmo quando o modelo responde", async () => {
    const { app } = montar(["erp.catalogo.gravar"], {
      executar: async () => ({ texto: '{"categoria":"hidraulica","urgencia":"normal","resposta":"Qual seu bairro?"}' }),
    });
    const r = (
      await post(app, "/api/erp/resolve/ia/chat-diagnostico", { mensagemCliente: "o cano estourou e está alagando" })
    ).json();
    expect(r.iaReal).toBe(true);
    expect(r.triagem.urgencia).toBe("emergencia");
    expect(r.triagem.resposta).toContain("registro");
    expect(r.triagem.resposta).toContain("Qual seu bairro?");
  });

  it("NFS-e pela rota: rascunho, nunca número de nota", async () => {
    const { app } = montar(["fiscal.rascunho.gravar"]);
    const r = (
      await post(app, "/api/erp/resolve/fiscal/emitir-nfse", {
        ordemProtocolo: "RES-1",
        tomadorNome: fakerPT_BR.person.fullName(),
        tomadorCpfCnpj: fakerPT_BR.string.numeric(11),
        tomadorEmail: fakerPT_BR.internet.email(),
        descricaoServico: "Troca de disjuntor",
        valorServicoCentavos: 10000,
      })
    ).json();
    expect(r.nfse.numeroNfse).toBeNull();
    expect(r.nfse.transmitida).toBe(false);
  });
});
