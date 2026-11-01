import { fakerPT_BR as faker } from "@faker-js/faker";
import { RegistrosMemoria } from "@plataforma/db";
import { BarramentoMemoria, type ContextoPlataforma, RegistroServicos } from "@plataforma/modulo-sdk";
import { PDFDocument } from "pdf-lib";
import { describe, expect, it } from "vitest";
import {
  type Antivirus,
  ArmazenamentoMemoria,
  analisarAutenticidade,
  avaliarDossie,
  cnhValida,
  criarModuloDocumentos,
  type Documento,
  type Dossie,
  type ExtratorDocumentos,
  fichaVazia,
  mesmoNome,
  type Parte,
  PERMISSOES_DOCUMENTOS,
  type ResultadoExtracao,
  sugerirClassificacao,
  textoCitaNome,
} from "./index.ts";

const T = "00000000-0000-4000-8000-000000000001";
const HOJE = "2026-10-28";
const TUDO = [...PERMISSOES_DOCUMENTOS];

const coleta = () => ({
  origem: "arquivo" as const,
  localizacao: { latitude: 0, longitude: 0, precisaoMetros: 10, obtidaEm: `${HOJE}T15:00:00Z` },
});
async function pdfImportacao(corpo: string) {
  const d = await PDFDocument.create();
  d.addPage();
  d.setProducer(corpo);
  return Buffer.from(await d.save({ useObjectStreams: false }));
}

/** CPF fictício válido (dígitos calculados), nunca dado real. */
function gerarCpf(): string {
  const n = Array.from({ length: 9 }, () => faker.number.int({ min: 0, max: 9 }));
  if (new Set(n).size === 1) n[0] = (n[0] ?? 0) === 9 ? 1 : (n[0] ?? 0) + 1;
  const dv = (base: number[]) => {
    const soma = base.reduce((s, d, i) => s + d * (base.length + 1 - i), 0);
    const r = (soma * 10) % 11;
    return r === 10 ? 0 : r;
  };
  const d1 = dv(n);
  const d2 = dv([...n, d1]);
  return [...n, d1, d2].join("");
}
const pdf = (corpo: string) => Buffer.from(`%PDF-1.7\n${corpo}\n%%EOF\n`);

function parte(papel: Parte["papel"], extra: Partial<Parte> = {}): Parte {
  return {
    id: faker.string.uuid(),
    papel,
    pessoaId: faker.string.uuid(),
    nome: `${faker.person.firstName()} ${faker.person.lastName()} ${faker.person.lastName()}`,
    cpf: gerarCpf(),
    rg: faker.string.numeric(8),
    estadoCivil: "solteiro",
    regimeBens: null,
    profissao: faker.person.jobTitle(),
    telefone: "",
    email: "",
    endereco: "",
    pep: false,
    ...extra,
  };
}

describe("validações auxiliares", () => {
  it("confere o dígito da CNH, nomes e classificação pelo nome do arquivo", () => {
    expect(cnhValida("58316794534")).toBe(true);
    expect(cnhValida("58316794535")).toBe(false);
    expect(cnhValida("11111111111")).toBe(false);
    expect(mesmoNome("José da Silva Souza", "JOSE SILVA SOUZA")).toBe(true);
    expect(mesmoNome("Maria A. Pereira", "Maria Aparecida Pereira")).toBe(true);
    expect(mesmoNome("Maria Pereira", "Joana Pereira")).toBe(false);
    expect(textoCitaNome("PROPRIETÁRIOS: JOSÉ DA SILVA SOUZA e sua mulher ANA", "José Silva Souza")).toBe(true);
    expect(sugerirClassificacao("Matricula_12345.pdf", "captacao_venda")).toEqual({
      tipo: "matricula_imovel",
      item: "matricula",
    });
    expect(sugerirClassificacao("conta energisa setembro.pdf", "captacao_locacao")).toEqual({
      tipo: "conta_consumo",
      item: "energia",
    });
    expect(sugerirClassificacao("CNDT vendedor.pdf", "compra")).toEqual({ tipo: "certidao", item: "cert_trabalhista" });
    expect(sugerirClassificacao("CNH frente.jpg", "locacao_inquilino")?.item).toBe("identificacao");
    expect(sugerirClassificacao("foto aleatória.jpg", "compra")).toBeNull();
  });
});

describe("autenticidade do arquivo", () => {
  it("PDF limpo, sem assinatura, fica ok", () => {
    const a = analisarAutenticidade(pdf("/Producer (Sistema do Cartorio)"), "application/pdf");
    expect(a.resultado).toBe("ok");
    expect(a.assinaturaDigital.presente).toBe(false);
  });
  it("assinatura que cobre o arquivo inteiro é informada; conteúdo acrescentado depois bloqueia", () => {
    const modelo = "%PDF-1.7\n/Type /Sig /ByteRange [0 10 20 0000000000]\n%%EOF\n";
    const ajustado = Buffer.from(
      modelo.replace("0000000000", String(Buffer.byteLength(modelo) - 20).padStart(10, " ")),
    );
    const ok = analisarAutenticidade(ajustado, "application/pdf");
    expect(ok.assinaturaDigital).toMatchObject({ presente: true, cobreArquivoInteiro: true });
    expect(ok.resultado).toBe("ok");
    const alterado = Buffer.concat([ajustado, Buffer.from("1 0 obj << /Annots [] >> endobj\n%%EOF\n")]);
    const r = analisarAutenticidade(alterado, "application/pdf");
    expect(r.resultado).toBe("bloqueio");
    expect(r.indicios.map((i) => i.codigo)).toContain("alterado_apos_assinatura");
  });
  it("aponta editor de imagem, edições sucessivas e código embutido", () => {
    expect(analisarAutenticidade(pdf("/Producer (iLovePDF)"), "application/pdf").resultado).toBe("atencao");
    const duas = Buffer.from("%PDF-1.4\nx\n%%EOF\ny\n%%EOF\n");
    expect(analisarAutenticidade(duas, "application/pdf").indicios[0]?.codigo).toBe("edicoes_sucessivas");
    expect(
      analisarAutenticidade(pdf("/OpenAction << /S /JavaScript /JS (app.alert(1)) >>"), "application/pdf").resultado,
    ).toBe("bloqueio");
    const datas = pdf("/CreationDate (D:20240101120000) /ModDate (D:20260901120000)");
    expect(analisarAutenticidade(datas, "application/pdf").indicios.map((i) => i.codigo)).toContain(
      "modificado_depois",
    );
    const jpg = Buffer.concat([Buffer.from([0xff, 0xd8, 0xff, 0xe1]), Buffer.from("Exif\0\0Adobe Photoshop 25.0")]);
    expect(analisarAutenticidade(jpg, "image/jpeg").indicios.map((i) => i.codigo)).toContain("imagem_editada");
  });
});

/** Documento aprovado na revisão com os campos informados (para o parecer, sem passar pelo serviço). */
function documento(tipo: Documento["tipo"], campos: Record<string, string>, extra: Partial<Documento> = {}): Documento {
  const em = `${HOJE}T12:00:00Z`;
  return {
    id: faker.string.uuid(),
    empresaId: null,
    pessoaId: faker.string.uuid(),
    tipo,
    descricao: null,
    processo: null,
    estado: "aprovado",
    motivoEstado: null,
    versoes: [
      {
        numero: 1,
        sha256: faker.string.hexadecimal({ length: 64 }),
        tamanhoBytes: 100,
        mime: "application/pdf",
        nomeArquivo: `${tipo}.pdf`,
        chave: "x",
        recebidoEm: em,
        enviadoPor: "t",
        antivirus: { situacao: "limpo", motor: "t", em },
      },
    ],
    extracao: {
      extrator: "t",
      em,
      versaoArquivo: 1,
      campos: Object.entries(campos).map(([nome, valor]) => ({
        nome,
        valor,
        confianca: 0.95,
        fonte: { pagina: 1, trecho: valor },
        origem: "extracao" as const,
        baixaConfianca: false,
        problema: null,
      })),
    },
    revisao: {
      decisao: "aprovado",
      motivo: null,
      por: "t",
      em,
      versaoArquivo: 1,
      campos: Object.entries(campos).map(([nome, valor]) => ({ nome, valor, valorExtraido: valor, alterado: false })),
    },
    retencao: { anos: 5, descartarEm: "2031-10-28", suspensa: false, motivoSuspensao: null },
    assinaturas: [],
    trilha: [],
    versaoRegistro: 1,
    criadoEm: em,
    atualizadoEm: em,
    ...extra,
  };
}

function dossieVenda(partes: Parte[], docs: { d: Documento; item: string; parteId: string | null }[]): Dossie {
  const ficha = fichaVazia();
  ficha.partes = partes;
  ficha.imovel = { ...ficha.imovel, matricula: "12345", areaTerreno: 360, areaConstruida: 142.5 };
  return {
    id: faker.string.uuid(),
    empresaId: null,
    jornada: "captacao_venda",
    titulo: "Teste",
    imovelId: null,
    negocioId: null,
    estado: "em_analise",
    ficha,
    documentos: docs.map((x) => ({ documentoId: x.d.id, item: x.item, parteId: x.parteId, por: "t", em: HOJE })),
    autenticidade: docs.map((x) => ({
      ...analisarAutenticidade(pdf("limpo"), "application/pdf"),
      documentoId: x.d.id,
      versaoArquivo: 1,
      em: HOJE,
    })),
    conferencias: [],
    decisao: null,
    motivoArquivamento: null,
    historico: [],
    versaoRegistro: 1,
    criadoEm: HOJE,
    atualizadoEm: HOJE,
  };
}
const mapa = (docs: Documento[]) => new Map(docs.map((d) => [d.id, d]));

describe("parecer do dossiê", () => {
  it("fica verde com documentos aprovados, cruzamentos certos e conferências feitas", () => {
    const dono = parte("proprietario");
    const ident = documento("cnh", { nome: dono.nome, cpf: dono.cpf, validade: "10/02/2031" });
    const resid = documento("comprovante_residencia", { nome: dono.nome, data_emissao: "01/10/2026" });
    const mat = documento("matricula_imovel", {
      numero_matricula: "12.345",
      proprietario: dono.nome.toUpperCase(),
      area_terreno: "360,00 m²",
      area_construida: "142,50 m²",
      onus: "Nada consta",
      data_emissao: "20/10/2026",
    });
    const iptu = documento("iptu", { inscricao_imobiliaria: "" });
    const d = dossieVenda(
      [dono],
      [
        { d: ident, item: "identificacao", parteId: dono.id },
        { d: resid, item: "residencia", parteId: dono.id },
        { d: mat, item: "matricula", parteId: null },
        { d: iptu, item: "iptu", parteId: null },
      ],
    );
    const docs = mapa([ident, resid, mat, iptu]);
    const antes = avaliarDossie(d, docs, HOJE);
    expect(antes.semaforo).toBe("amarelo");
    expect(antes.achados.every((a) => a.categoria === "conferencias")).toBe(true);
    d.conferencias = antes.conferencias.map((c) => ({
      chave: c.chave,
      situacao: "conferido",
      observacao: null,
      por: "t",
      em: HOJE,
    }));
    const p = avaliarDossie(d, docs, HOJE);
    expect(p.achados).toEqual([]);
    expect(p.semaforo).toBe("verde");
    expect(p.podeAprovar).toBe(true);
    expect(p.checklist.filter((i) => i.obrigatorio).every((i) => i.situacao === "ok")).toBe(true);
  });

  it("vermelho: casado sem cônjuge, CPF divergente, vendedor fora da matrícula e penhora", () => {
    const dono = parte("proprietario", { estadoCivil: "casado", regimeBens: "comunhao_parcial" });
    const ident = documento("rg", { nome: dono.nome, cpf: gerarCpf() });
    const mat = documento("matricula_imovel", {
      proprietario: "OUTRA PESSOA QUALQUER",
      area_terreno: "300 m²",
      onus: "AV.5 - PENHORA nos autos da execução",
      data_emissao: "01/08/2026",
    });
    const d = dossieVenda(
      [dono],
      [
        { d: ident, item: "identificacao", parteId: dono.id },
        { d: mat, item: "matricula", parteId: null },
      ],
    );
    const p = avaliarDossie(d, mapa([ident, mat]), HOJE);
    const codigos = p.achados.map((a) => a.codigo);
    expect(p.semaforo).toBe("vermelho");
    expect(codigos).toEqual(
      expect.arrayContaining([
        "conjuge_ausente",
        "cpf_divergente",
        "vendedor_nao_e_dono",
        "onus",
        "area_terreno_divergente",
        "vencido",
      ]),
    );
    expect(p.achados.find((a) => a.codigo === "conjuge_ausente")?.gravidade).toBe("bloqueio");
    expect(p.achados.find((a) => a.codigo === "cpf_divergente")?.evidencia).toContain("pág. 1");
    expect(p.podeAprovarComRessalvas).toBe(false);
    // Pedido ao cliente cita o item e só o primeiro nome.
    expect(p.pedidosAoCliente.join(" ")).toContain("Certidão de casamento");
    expect(p.pedidosAoCliente.join(" ")).not.toContain(dono.cpf);
  });

  it("locação: conta do repasse de terceiro bloqueia; garantia por fiador exige os documentos do fiador", () => {
    const dono = parte("proprietario");
    const d = dossieVenda([dono], []);
    d.jornada = "captacao_locacao";
    d.ficha.bancario.titularCpf = gerarCpf();
    expect(avaliarDossie(d, new Map(), HOJE).achados.map((a) => a.codigo)).toContain("conta_de_terceiro");

    const inq = parte("inquilino");
    const l = dossieVenda([inq], []);
    l.jornada = "locacao_inquilino";
    l.ficha.condicoes.garantia = "fiador";
    const p = avaliarDossie(l, new Map(), HOJE);
    expect(p.checklist.filter((i) => i.alvo === "fiador" && i.obrigatorio).map((i) => i.chave)).toEqual(
      expect.arrayContaining(["identificacao", "renda", "matricula_fiador"]),
    );
  });
});

// ---------- Fluxo completo pela API do módulo ----------

const antivirusLimpo: Antivirus = { nome: "teste", verificar: async () => ({ situacao: "limpo", motor: "teste" }) };

function montar(extrator?: ExtratorDocumentos) {
  const eventos = new BarramentoMemoria();
  const repositorio = new RegistrosMemoria();
  const m = criarModuloDocumentos({
    repositorio,
    armazenamento: new ArmazenamentoMemoria(),
    antivirus: antivirusLimpo,
    extrator,
    agora: () => new Date(`${HOJE}T15:00:00Z`),
  });
  const ctx = (permissoes: string[], usuarioId = "corretor-1"): ContextoPlataforma => ({
    tenantId: T,
    usuarioId,
    permissoes: new Set(permissoes),
    db: null,
    eventos,
    servicos: new RegistroServicos(),
  });
  return { m, repositorio, chamar: (p: string[], u?: string) => m.router.createCaller(ctx(p, u)).dossies };
}

describe("dossiê pela API (criar, editar, salvar, importar, conferir, decidir)", () => {
  it("cria, salva com controle de versão e guarda no histórico só os campos alterados", async () => {
    const c = montar().chamar(TUDO);
    const d = await c.criar({ jornada: "captacao_venda", titulo: "CA2615 · Casa" });
    expect(d.estado).toBe("rascunho");
    const dono = parte("proprietario", { pessoaId: null });
    const s1 = await c.salvar({
      id: d.id,
      versaoRegistro: d.versaoRegistro,
      alteracao: { partes: [dono], imovel: { matricula: "12345", areaTerreno: 360 } },
    });
    expect(s1.estado).toBe("em_analise");
    expect(s1.ficha.partes[0]?.pessoaId).toMatch(/^[0-9a-f-]{36}$/);
    const ultimo = s1.historico.at(-1);
    expect(ultimo?.campos).toEqual(expect.arrayContaining(["ficha.partes", "ficha.imovel.matricula"]));
    expect(JSON.stringify(s1.historico)).not.toContain(dono.cpf);
    // Tela desatualizada não sobrescreve.
    await expect(
      c.salvar({ id: d.id, versaoRegistro: d.versaoRegistro, alteracao: { titulo: "Outro título" } }),
    ).rejects.toThrow("Recarregue");
    // Salvar sem mudança não gera versão nova.
    const s2 = await c.salvar({
      id: d.id,
      versaoRegistro: s1.versaoRegistro,
      alteracao: { imovel: { matricula: "12345" } },
    });
    expect(s2.versaoRegistro).toBe(s1.versaoRegistro);
  });

  it("importa vários arquivos, classifica, vincula, analisa e lê com a IA", async () => {
    const dono = parte("proprietario");
    const campos: Record<string, ResultadoExtracao> = {
      cnh: {
        classificacao: "documento",
        campos: [
          { nome: "nome", valor: dono.nome, confianca: 0.95, fonte: { pagina: 1, trecho: "NOME" } },
          { nome: "cpf", valor: dono.cpf, confianca: 0.95, fonte: { pagina: 1, trecho: "CPF" } },
        ],
      },
    };
    const extrator: ExtratorDocumentos = {
      nome: "fixo",
      extrair: async ({ tipo }) => structuredClone(campos[tipo] ?? { classificacao: "documento", campos: [] }),
    };
    const c = montar(extrator).chamar(TUDO);
    const d = await c.criar({ jornada: "captacao_venda", titulo: "Lote" });
    const s = await c.salvar({ id: d.id, versaoRegistro: d.versaoRegistro, alteracao: { partes: [dono] } });
    const arquivo = async (nome: string, corpo: string) => ({
      nomeArquivo: nome,
      mime: "application/pdf" as const,
      conteudoBase64: (await pdfImportacao(corpo)).toString("base64"),
      coleta: coleta(),
    });
    const semGps = { ...(await arquivo("teste.pdf", "teste")), coleta: undefined as never };
    await expect(c.importar({ id: s.id, arquivos: [semGps] })).rejects.toThrow("coleta");
    const antiga = await arquivo("CNH antiga.pdf", "antiga");
    antiga.coleta.localizacao.obtidaEm = "2020-01-01T00:00:00Z";
    const recusada = await c.importar({ id: s.id, arquivos: [antiga] });
    expect(recusada[0]?.situacao).toBe("recusado");
    const r = await c.importar({
      id: s.id,
      arquivos: [
        await arquivo("CNH do proprietario.pdf", faker.string.alphanumeric(12)),
        await arquivo("matricula atualizada.pdf", `/Producer (iLovePDF) ${faker.string.alphanumeric(12)}`),
        await arquivo("scan001.pdf", faker.string.alphanumeric(12)),
        await arquivo("receita do oftalmologista.pdf", faker.string.alphanumeric(12)),
      ],
    });
    // Sem pista no nome, a IA lê o arquivo; dado de saúde é recusado já no recebimento.
    expect(r.map((x) => x.situacao)).toEqual(["importado", "importado", "sem_classificacao", "recusado"]);
    expect(r[2]?.documentoId).toBeTruthy();
    const det = await c.detalhar({ id: s.id });
    expect(det.dossie.documentos.map((v) => v.item).sort()).toEqual(["identificacao", "matricula"]);
    expect(det.dossie.autenticidade).toHaveLength(2);
    expect(det.parecer.achados.map((a) => a.codigo)).toContain("arquivo_editor_suspeito");
    // A CNH foi lida pela IA e ainda aguarda revisão humana.
    expect(det.parecer.checklist.find((i) => i.chave === "identificacao")?.situacao).toBe("aguardando_revisao");
    // Arquivo sem classificação pode ser importado escolhendo o item; dado de saúde é recusado pela central.
    const manual = await c.importar({
      id: s.id,
      arquivos: [{ ...(await arquivo("scan002.pdf", "iptu")), item: "iptu" }],
    });
    expect(manual[0]?.situacao).toBe("importado");
    const saude = await c.importar({
      id: s.id,
      arquivos: [{ ...(await arquivo("receita do oftalmologista.pdf", "x")), item: "identificacao" }],
    });
    expect(saude[0]?.situacao).toBe("recusado");
  });

  it("decisão humana: amarelo só com ressalva justificada; editar depois reabre a análise; arquivar e reabrir", async () => {
    const { chamar } = montar();
    const c = chamar(TUDO, "gerente-1");
    const d = await c.criar({ jornada: "captacao_venda", titulo: "Decisão" });
    let atual = await c.salvar({
      id: d.id,
      versaoRegistro: d.versaoRegistro,
      alteracao: { partes: [parte("proprietario")] },
    });
    await expect(c.decidir({ id: d.id, versaoRegistro: atual.versaoRegistro, decisao: "aprovado" })).rejects.toThrow(
      "Só dossiê verde",
    );
    await expect(
      c.decidir({
        id: d.id,
        versaoRegistro: atual.versaoRegistro,
        decisao: "aprovado_ressalvas",
        justificativa: "curta",
      }),
    ).rejects.toThrow("ressalvas");
    atual = await c.decidir({
      id: d.id,
      versaoRegistro: atual.versaoRegistro,
      decisao: "aprovado_ressalvas",
      justificativa: "Documentos do imóvel chegam até sexta; captação liberada para anúncio.",
    });
    expect(atual.estado).toBe("aprovado_ressalvas");
    expect(atual.decisao?.semaforoNaDecisao).toBe("amarelo");
    atual = await c.salvar({
      id: d.id,
      versaoRegistro: atual.versaoRegistro,
      alteracao: { condicoes: { comissaoPct: 6 } },
    });
    expect(atual.estado).toBe("em_analise");
    expect(atual.decisao).toBeNull();
    expect(atual.historico.map((h) => h.acao)).toContain("decisao_desfeita");
    // Conferência divergente exige descrição e deixa vermelho.
    const p = (await c.detalhar({ id: d.id })).parecer;
    const cpf = p.conferencias.find((x) => x.chave.startsWith("cpf:"));
    expect(cpf?.url).toContain("receita.fazenda.gov.br");
    await expect(
      c.conferir({ id: d.id, versaoRegistro: atual.versaoRegistro, chave: cpf?.chave ?? "", situacao: "divergente" }),
    ).rejects.toThrow("Descreva");
    atual = await c.conferir({
      id: d.id,
      versaoRegistro: atual.versaoRegistro,
      chave: cpf?.chave ?? "",
      situacao: "divergente",
      observacao: "CPF suspenso na Receita",
    });
    expect((await c.detalhar({ id: d.id })).parecer.semaforo).toBe("vermelho");
    // "Excluir" arquiva com motivo; reabrir volta para análise.
    await expect(c.arquivar({ id: d.id, versaoRegistro: atual.versaoRegistro, motivo: "" })).rejects.toThrow("motivo");
    atual = await c.arquivar({ id: d.id, versaoRegistro: atual.versaoRegistro, motivo: "Proprietário desistiu" });
    expect((await c.listar()).some((x) => x.id === d.id)).toBe(false);
    await expect(
      c.salvar({ id: d.id, versaoRegistro: atual.versaoRegistro, alteracao: { titulo: "Nova" } }),
    ).rejects.toThrow("arquivado");
    atual = await c.reabrir({ id: d.id, versaoRegistro: atual.versaoRegistro });
    expect(atual.estado).toBe("em_analise");
  });

  it("minuta da autorização sai com os dados da ficha e respeita permissões", async () => {
    const { chamar } = montar();
    const c = chamar(TUDO);
    const d = await c.criar({ jornada: "captacao_locacao", titulo: "Locação" });
    const dono = parte("proprietario");
    await c.salvar({
      id: d.id,
      versaoRegistro: d.versaoRegistro,
      alteracao: {
        partes: [dono],
        condicoes: { aluguel: 250_000, pctPrimeiroAluguel: 100, pctAdministracao: 10, pctRenovacao: 50 },
        imovel: { ucEnergia: "123456" },
      },
    });
    const minuta = await c.minuta({ id: d.id });
    expect(minuta.texto).toContain("AUTORIZAÇÃO PARA LOCAÇÃO");
    expect(minuta.texto).toContain("10% ao mês");
    expect(minuta.texto).toContain(dono.nome);
    await expect(chamar(["documentos.ler"]).salvar({ id: d.id, versaoRegistro: 0, alteracao: {} })).rejects.toThrow(
      "documentos.enviar",
    );
    await expect(
      chamar(["documentos.ler", "documentos.enviar"]).decidir({ id: d.id, versaoRegistro: 0, decisao: "reprovado" }),
    ).rejects.toThrow("documentos.revisar");
  });

  it("modo de demonstração carrega um dossiê de exemplo vermelho", async () => {
    const m = criarModuloDocumentos({
      repositorio: new RegistrosMemoria(),
      armazenamento: new ArmazenamentoMemoria(),
      exemplo: true,
      agora: () => new Date(`${HOJE}T15:00:00Z`),
    });
    const c = m.router.createCaller({
      tenantId: T,
      usuarioId: "u",
      permissoes: new Set(TUDO),
      db: null,
      eventos: new BarramentoMemoria(),
      servicos: new RegistroServicos(),
    }).dossies;
    const lista = await c.listar();
    expect(lista).toHaveLength(1);
    expect(lista[0]?.semaforo).toBe("vermelho");
    const det = await c.detalhar({ id: lista[0]?.id ?? "" });
    expect(det.parecer.achados.map((a) => a.codigo)).toEqual(
      expect.arrayContaining(["conjuge_ausente", "onus", "area_construida_divergente"]),
    );
  });
});

describe("preenchimento automático pela leitura dos documentos", () => {
  it("ficha de captação lida pela IA preenche a ficha do dossiê, cria o cônjuge e não sobrescreve sem escolha", async () => {
    const dono = parte("proprietario", { estadoCivil: null });
    const conjuge = { nome: `${faker.person.firstName()} ${faker.person.lastName()}`, cpf: gerarCpf() };
    const lido: ResultadoExtracao = {
      classificacao: "documento",
      tipoDetectado: "ficha_captacao",
      campos: [
        ["proprietario_nome", dono.nome],
        ["proprietario_cpf", dono.cpf],
        ["proprietario_estado_civil", "Casado"],
        ["proprietario_regime_bens", "comunhão parcial de bens"],
        ["conjuge_nome", conjuge.nome],
        ["conjuge_cpf", conjuge.cpf],
        ["imovel_matricula", "12.345"],
        ["imovel_area_terreno", "360,00 m²"],
        ["uc_energia", "6/1234567-8"],
        ["valor_aluguel", "R$ 2.500,00"],
        ["percentual_administracao", "10%"],
        ["iptu_responsavel", "Inquilino"],
        ["pix", "chave-pix-teste"],
      ].map(([nome, valor]) => ({
        nome: nome ?? "",
        valor: valor ?? "",
        confianca: 0.95,
        fonte: { pagina: 1, trecho: valor ?? "" },
      })),
    };
    const extrator: ExtratorDocumentos = { nome: "fixo", extrair: async () => structuredClone(lido) };
    const c = montar(extrator).chamar(TUDO);
    const d = await c.criar({ jornada: "captacao_locacao", titulo: "Ficha lida" });
    const s = await c.salvar({
      id: d.id,
      versaoRegistro: d.versaoRegistro,
      alteracao: { partes: [{ ...dono, nome: "" }], imovel: { matricula: "99999" } },
    });
    const r = await c.importar({
      id: s.id,
      arquivos: [
        {
          nomeArquivo: "scan da ficha.pdf",
          mime: "application/pdf",
          conteudoBase64: (await pdfImportacao("ficha")).toString("base64"),
          coleta: coleta(),
        },
      ],
    });
    expect(r[0]).toMatchObject({ situacao: "importado", item: "ficha" });
    expect(r[0]?.mensagem).toMatch(/campo\(s\) da ficha preenchido/);
    const det = await c.detalhar({ id: s.id });
    const f = det.dossie.ficha;
    const p = f.partes.find((x) => x.papel === "proprietario");
    expect(p).toMatchObject({ nome: dono.nome, estadoCivil: "casado", regimeBens: "comunhao_parcial" });
    expect(f.partes.find((x) => x.papel === "conjuge_proprietario")?.nome).toBe(conjuge.nome);
    expect(f.imovel).toMatchObject({ areaTerreno: 360, ucEnergia: "6/1234567-8", matricula: "99999" });
    expect(f.condicoes).toMatchObject({ aluguel: 250_000, pctAdministracao: 10, iptuPor: "inquilino" });
    expect(f.bancario.pix).toBe("chave-pix-teste");
    // A matrícula já preenchida e diferente fica como conflito para a pessoa decidir.
    const sugestoes = await c.preenchimento({ id: s.id });
    const conflito = sugestoes.find((x) => x.caminho === "imovel.matricula");
    expect(conflito).toMatchObject({ conflito: true, atual: "99999", proposto: "12345" });
    const ap = await c.aplicarPreenchimento({
      id: s.id,
      versaoRegistro: det.dossie.versaoRegistro,
      caminhos: ["imovel.matricula"],
    });
    expect(ap.aplicados).toEqual(["imovel.matricula"]);
    const depois = await c.detalhar({ id: s.id });
    expect(depois.dossie.ficha.imovel.matricula).toBe("12345");
    expect(JSON.stringify(depois.dossie.historico)).not.toContain(dono.cpf);
  });
});

describe("captação canônica do CRM", () => {
  it("abre uma única vez, reutiliza arquivos sem reler IA e preserva edições", async () => {
    let leituras = 0;
    const { m } = montar({
      nome: "teste",
      extrair: async () => {
        leituras++;
        return { classificacao: "documento", campos: [] };
      },
    });
    const pessoaId = faker.string.uuid(),
      empresaId = faker.string.uuid(),
      fichaId = faker.string.uuid();
    const doc = await m.servico.enviar(
      T,
      "equipe",
      {
        pessoaId,
        empresaId,
        tipo: "cnh",
        nomeArquivo: "CNH proprietario.pdf",
        mime: "application/pdf",
        coleta: coleta(),
        processo: { tipo: "venda", id: fichaId },
      },
      await pdfImportacao("Fictício"),
    );
    const origem = {
      fichaId,
      versao: 1,
      pessoaId,
      empresaId,
      jornada: "captacao_venda" as const,
      titulo: "Captação CRM fictícia",
      proprietario: { nome: "Pessoa fictícia", cpf: "", rg: "", profissao: "", telefone: "", endereco: "" },
      imovel: { codigoImovel: "FICTICIO", endereco: "Endereço de teste", descricao: "", ucEnergia: "", ucAgua: "" },
      valorPretendido: 1234.56,
    };
    const resultados = await Promise.all([
      m.dossies.abrirCaptacao(T, "equipe", origem),
      m.dossies.abrirCaptacao(T, "equipe", origem),
    ]);
    expect(new Set(resultados.map((r) => r.id)).size).toBe(1);
    expect(resultados.filter((r) => r.criado)).toHaveLength(1);
    const id = resultados[0]!.id;
    let d = (await m.dossies.obter(T, id)).dossie;
    expect(d.documentos.map((v) => v.documentoId)).toContain(doc.documento.id);
    expect(d.ficha.condicoes.valor).toBe(123456);
    expect(d.ficha.bancario.banco).toBe("");
    expect(d.estado).toBe("rascunho");
    await m.dossies.salvar(T, "equipe", id, d.versaoRegistro, { imovel: { endereco: "Conferido depois" } });
    const repetido = await m.dossies.abrirCaptacao(T, "equipe", { ...origem, versao: 2 });
    expect(repetido).toMatchObject({ id, criado: false, versaoOrigemDivergente: true });
    d = (await m.dossies.obter(T, id)).dossie;
    expect(d.ficha.imovel.endereco).toBe("Conferido depois");
    expect(leituras).toBe(0);
    const outraEmpresa = await m.dossies.abrirCaptacao(T, "equipe", { ...origem, empresaId: faker.string.uuid() });
    expect(outraEmpresa.id).not.toBe(id);
    expect((await m.dossies.obter(T, outraEmpresa.id)).dossie.documentos).toHaveLength(0);
    const outroTenant = await m.dossies.abrirCaptacao(faker.string.uuid(), "equipe", origem);
    expect(outroTenant.id).not.toBe(id);
  });
});

it("dossiê com banco exige a mesma permissão dos documentos financeiros, inclusive em minutas e alterações", async () => {
  const { chamar } = montar(),
    admin = chamar(TUDO),
    operacional = chamar(["documentos.ler", "documentos.enviar"]);
  const d = await admin.criar({ jornada: "captacao_locacao", titulo: "Captação fictícia restrita" });
  await expect(operacional.detalhar({ id: d.id })).resolves.toBeTruthy();
  await expect(
    operacional.salvar({
      id: d.id,
      versaoRegistro: d.versaoRegistro,
      alteracao: { bancario: { banco: "BANCO-PRIVADO-FICTICIO" } },
    }),
  ).rejects.toThrow("financeir");
  const salvo = await admin.salvar({
    id: d.id,
    versaoRegistro: d.versaoRegistro,
    alteracao: { bancario: { banco: "BANCO-PRIVADO-FICTICIO", conta: "CONTA-PRIVADA-FICTICIA" } },
  });
  await expect(operacional.detalhar({ id: d.id })).rejects.toThrow("financeir");
  await expect(operacional.minuta({ id: d.id })).rejects.toThrow("financeir");
  await expect(operacional.preenchimento({ id: d.id })).rejects.toThrow("financeir");
  await expect(
    operacional.arquivar({ id: d.id, versaoRegistro: salvo.versaoRegistro, motivo: "Teste" }),
  ).rejects.toThrow("financeir");
  expect((await admin.detalhar({ id: d.id })).dossie.ficha.bancario.banco).toBe("BANCO-PRIVADO-FICTICIO");
});

it("Hoje documental: mostra contagens sem nomes, título livre, campos privados ou arquivados", async () => {
  const { chamar, m } = montar();
  const c = chamar(TUDO);
  const d = await c.criar({ jornada: "captacao_venda", titulo: "Título privado fictício" });
  const resumo = await c.pendenciasHoje();
  expect(resumo.itens.find((x) => x.id === d.id)?.pendentes).toBeGreaterThan(0);
  expect(JSON.stringify(resumo)).not.toContain("Título privado fictício");
  expect(JSON.stringify(resumo)).not.toContain('"partes"');
  await expect(chamar([]).pendenciasHoje()).rejects.toThrow();
  const outro = m.router.createCaller({
    tenantId: faker.string.uuid(),
    usuarioId: "teste",
    permissoes: new Set(TUDO),
    db: null,
    eventos: new BarramentoMemoria(),
    servicos: new RegistroServicos(),
  });
  expect((await outro.dossies.pendenciasHoje()).itens).toHaveLength(0);
  await c.arquivar({ id: d.id, versaoRegistro: d.versaoRegistro, motivo: "Ensaio local de encerramento" });
  expect((await c.pendenciasHoje()).itens).toHaveLength(0);
});

it("Hoje documental: decisão concluída não permanece como pendência aberta", async () => {
  const { chamar, repositorio } = montar();
  const c = chamar(TUDO);
  const d = await c.criar({ jornada: "captacao_venda", titulo: "Dossiê fictício concluído" });
  for (const estado of ["aprovado", "aprovado_ressalvas", "reprovado"] as const) {
    await repositorio.transacao(T, (tx) => tx.salvar("dossie", d.id, d.empresaId, { ...d, estado }));
    expect((await c.pendenciasHoje()).itens).toHaveLength(0);
  }
});
