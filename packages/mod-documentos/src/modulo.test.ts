import { createHash } from "node:crypto";
import { fakerPT_BR as faker } from "@faker-js/faker";
import { RegistrosMemoria } from "@plataforma/db";
import { BarramentoMemoria, type ContextoPlataforma, RegistroServicos } from "@plataforma/modulo-sdk";
import { describe, expect, it } from "vitest";
import {
  type Antivirus,
  ArmazenamentoMemoria,
  criarExtratorCerebro,
  criarModuloDocumentos,
  type ExtratorDocumentos,
  NOME_SERVICO_DOCUMENTOS,
  PERMISSOES_DOCUMENTOS,
  type ResultadoExtracao,
  type ServicoSituacaoDocumentos,
} from "./index.ts";

const T = "00000000-0000-4000-8000-000000000001";
const OUTRO = "00000000-0000-4000-8000-000000000002";
const pdf = (marca: string) => Buffer.from(`%PDF-1.4\n${marca}\n%%EOF`).toString("base64");
const png = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 1, 2, 3]).toString("base64");

const antivirusFalso: Antivirus = {
  nome: "falso",
  async verificar(c) {
    return Buffer.from(c).includes("VIRUS-DE-TESTE")
      ? { situacao: "infectado", motor: "falso", assinatura: "Teste" }
      : { situacao: "limpo", motor: "falso" };
  },
};
function extratorFixo(resultado: ResultadoExtracao): ExtratorDocumentos {
  return { nome: "fixo", extrair: async () => structuredClone(resultado) };
}
const extracaoCnh: ResultadoExtracao = {
  classificacao: "documento",
  campos: [
    { nome: "nome", valor: "Fulano", confianca: 0.95, fonte: { pagina: 1, trecho: "NOME FULANO" } },
    { nome: "cpf", valor: "111.444.777-35", confianca: 0.6, fonte: { pagina: 1, trecho: "CPF 111.444.777-35" } },
    { nome: "data_nascimento", valor: "31/02/1990", confianca: 0.9, fonte: { pagina: 1, trecho: "31/02/1990" } },
  ],
};

function montar(
  opcoes: {
    antivirus?: Antivirus;
    extrator?: ExtratorDocumentos;
    agora?: () => Date;
    empresas?: string[];
    repositorio?: RegistrosMemoria;
    armazenamento?: ArmazenamentoMemoria;
  } = {},
) {
  const armazenamento = opcoes.armazenamento ?? new ArmazenamentoMemoria();
  const eventos = new BarramentoMemoria();
  const publicados: { tipo: string; dados: unknown }[] = [];
  const original = eventos.publicar.bind(eventos);
  eventos.publicar = async <D>(tipo: string, tenantId: string, dados: D) => {
    publicados.push({ tipo, dados });
    return original(tipo, tenantId, dados);
  };
  let relogio = opcoes.agora ?? (() => new Date("2026-10-21T15:00:00Z"));
  const m = criarModuloDocumentos({
    repositorio: opcoes.repositorio ?? new RegistrosMemoria(),
    armazenamento,
    antivirus: opcoes.antivirus,
    extrator: opcoes.extrator,
    agora: () => relogio(),
  });
  const servicos = new RegistroServicos();
  if (opcoes.empresas)
    servicos.registrar("core.empresas", {
      pertenceAoTenant: async (t: string, e: string) => t === T && opcoes.empresas!.includes(e),
    });
  const ctx = (permissoes: string[], tenantId: string | null = T, usuarioId = "revisor-1"): ContextoPlataforma => ({
    tenantId,
    usuarioId,
    permissoes: new Set(permissoes),
    db: null,
    eventos,
    servicos,
  });
  return {
    m,
    armazenamento,
    publicados,
    mudarRelogio: (f: () => Date) => {
      relogio = f;
    },
    chamar: (p: string[], t?: string | null, u?: string) => m.router.createCaller(ctx(p, t, u)),
  };
}
const TUDO = [...PERMISSOES_DOCUMENTOS];
const envio = (pessoaId: string, extra: Record<string, unknown> = {}) => ({
  pessoaId,
  tipo: "cnh" as const,
  nomeArquivo: "cnh.pdf",
  mime: "application/pdf" as const,
  conteudoBase64: pdf(faker.string.alphanumeric(20)),
  ...extra,
});

describe("central de documentos", () => {
  it("declara permissões e exige permissão/tenant", async () => {
    const { m, chamar } = montar();
    expect(m.modulo.permissoes).toEqual([
      "documentos.ler",
      "documentos.enviar",
      "documentos.revisar",
      "documentos.administrar",
    ]);
    await expect(chamar([]).listar()).rejects.toThrow("Permissão necessária: documentos.ler");
    await expect(chamar(["documentos.ler"]).enviar(envio(faker.string.uuid()))).rejects.toThrow(
      "Permissão necessária: documentos.enviar",
    );
    await expect(chamar(TUDO, null).listar()).rejects.toThrow("Tenant");
  });

  it("não devolve documento de outra pessoa, empresa ou processo pelo mesmo hash", async () => {
    const empresas = [faker.string.uuid(), faker.string.uuid()];
    const { chamar, armazenamento } = montar({ antivirus: antivirusFalso, empresas });
    const c = chamar(TUDO);
    const e = {
      ...envio(faker.string.uuid()),
      empresaId: empresas[0],
      processo: { tipo: "credito" as const, id: "dossie-a" },
    };
    const primeiro = await c.enviar(e);
    for (const outro of [
      { ...e, pessoaId: faker.string.uuid() },
      { ...e, empresaId: empresas[1] },
      { ...e, processo: { tipo: "credito" as const, id: "dossie-b" } },
      { ...e, tipo: "rg" as const },
    ]) {
      const r = await c.enviar(outro);
      expect(r.duplicado).toBe(false);
      expect(r.documento.id).not.toBe(primeiro.documento.id);
    }
    expect((await c.enviar(e)).duplicado).toBe(true);
    expect(armazenamento.quantidade).toBe(5);
  });

  it("substituição preserva empresa e processo e autoriza o escopo real quando omitido", async () => {
    const empresas = [faker.string.uuid(), faker.string.uuid()];
    const repositorio = new RegistrosMemoria();
    const armazenamento = new ArmazenamentoMemoria();
    const pessoaId = faker.string.uuid();
    const processo = { tipo: "credito" as const, id: "dossie-a" };
    const c = montar({ repositorio, armazenamento, empresas }).chamar(TUDO);
    const primeiro = await c.enviar(envio(pessoaId, { empresaId: empresas[0], processo }));
    const entrada = envio(pessoaId, { substitui: primeiro.documento.id });
    await expect(c.enviar({ ...entrada, empresaId: empresas[1] })).rejects.toThrow("mesma empresa e processo");
    await expect(c.enviar({ ...entrada, processo: { ...processo, id: "dossie-b" } })).rejects.toThrow(
      "mesma empresa e processo",
    );
    const outraEmpresa = montar({ repositorio, armazenamento, empresas: [empresas[1]!] }).chamar(TUDO);
    await expect(outraEmpresa.enviar(entrada)).rejects.toThrow("Empresa não disponível");
    expect(armazenamento.quantidade).toBe(1);
    const nova = await c.enviar(entrada);
    expect(nova.documento).toMatchObject({ id: primeiro.documento.id, empresaId: empresas[0], processo, versao: 2 });
    expect(await c.enviar({ ...entrada, substitui: undefined, empresaId: empresas[0], processo })).toMatchObject({
      duplicado: true,
      documento: { id: primeiro.documento.id },
    });
    expect(armazenamento.quantidade).toBe(2);
  });

  it("ignora índice legado divergente e não coloca arquivo de outra empresa em quarentena", async () => {
    const empresas = [faker.string.uuid(), faker.string.uuid()];
    const repositorio = new RegistrosMemoria();
    const armazenamento = new ArmazenamentoMemoria();
    const dados = envio(faker.string.uuid(), { conteudoBase64: pdf("VIRUS-DE-TESTE"), empresaId: empresas[0] });
    const legado = montar({ repositorio, armazenamento, empresas }).chamar(TUDO);
    const original = await legado.enviar(dados);
    const sha = createHash("sha256").update(Buffer.from(dados.conteudoBase64, "base64")).digest("hex");
    const indiceDivergente = createHash("sha256")
      .update(JSON.stringify([dados.pessoaId, empresas[1], null, null, dados.tipo, sha]))
      .digest("hex");
    await repositorio.transacao(T, (tx) =>
      tx.salvar("hash", indiceDivergente, empresas[0]!, { documentoId: original.documento.id }),
    );
    const c = montar({ repositorio, armazenamento, empresas, antivirus: antivirusFalso }).chamar(TUDO);
    const novo = await c.enviar({ ...dados, empresaId: empresas[1] });
    expect(novo).toMatchObject({
      duplicado: false,
      documento: { empresaId: empresas[1], estado: "rejeitado", antivirus: "infectado" },
    });
    expect(novo.documento.id).not.toBe(original.documento.id);
    expect(await legado.detalhar({ id: original.documento.id })).toMatchObject({
      estado: "recebido",
      versoes: [{ antivirus: { situacao: "nao_verificado" }, arquivoDisponivel: true }],
    });
    expect(armazenamento.quantidade).toBe(1);
  });

  it("detecta duplicado pelo SHA-256 sem guardar o arquivo de novo", async () => {
    const { chamar, armazenamento, publicados } = montar({ antivirus: antivirusFalso });
    const c = chamar(TUDO);
    const pessoa = faker.string.uuid();
    const e = envio(pessoa);
    const r1 = await c.enviar(e);
    const r2 = await c.enviar({ ...e, nomeArquivo: "outro-nome.pdf" });
    expect(r1.duplicado).toBe(false);
    expect(r2.duplicado).toBe(true);
    expect(r2.documento.id).toBe(r1.documento.id);
    expect(armazenamento.quantidade).toBe(1);
    expect((await c.listar()).length).toBe(1);
    // Evento só com ids e estado.
    expect(publicados).toEqual([
      { tipo: "documentos.documento.recebido", dados: { documentoId: r1.documento.id, estado: "verificado" } },
    ]);
  });

  it("confere tipo pelo conteúdo e limita tipos aceitos", async () => {
    const { chamar } = montar();
    const c = chamar(TUDO);
    await expect(c.enviar(envio(faker.string.uuid(), { mime: "image/png" }))).rejects.toThrow("não corresponde");
    await expect(
      c.enviar(envio(faker.string.uuid(), { conteudoBase64: Buffer.from("texto qualquer").toString("base64") })),
    ).rejects.toThrow("PDF, JPG ou PNG");
    const r = await c.enviar(
      envio(faker.string.uuid(), { mime: "image/png", conteudoBase64: png, nomeArquivo: "f.png" }),
    );
    expect(r.documento.mime).toBe("image/png");
  });

  it("sem antivírus fica 'não verificado' e a aprovação para uso decisivo é bloqueada", async () => {
    const { chamar } = montar({ extrator: extratorFixo(extracaoCnh) });
    const c = chamar(TUDO);
    const r = await c.enviar(envio(faker.string.uuid()));
    expect(r.documento).toMatchObject({ estado: "recebido", antivirus: "nao_verificado", aptoUsoDecisivo: false });
    const d = await c.extrair({ id: r.documento.id });
    await expect(
      c.revisar({
        id: d.id,
        versaoRegistro: d.versaoRegistro,
        decisao: "aprovado",
        campos: [
          { nome: "cpf", valor: "111.444.777-35" },
          { nome: "data_nascimento", valor: "28/02/1990" },
        ],
      }),
    ).rejects.toThrow("sem verificação antivírus");
  });

  it("reenvio de legado verifica a mesma versão sem criar outro arquivo ou aprovar", async () => {
    const repositorio = new RegistrosMemoria();
    const armazenamento = new ArmazenamentoMemoria();
    const dados = envio(faker.string.uuid());
    const inicial = await montar({ repositorio, armazenamento }).chamar(TUDO).enviar(dados);
    const c = montar({ repositorio, armazenamento, antivirus: antivirusFalso }).chamar(TUDO);
    const novo = await c.enviar(dados);
    expect(novo).toMatchObject({
      duplicado: true,
      documento: {
        id: inicial.documento.id,
        versao: 1,
        estado: "verificado",
        antivirus: "limpo",
        aptoUsoDecisivo: false,
      },
    });
    expect(armazenamento.quantidade).toBe(1);
  });

  it("retém ameaça em quarentena sem expor a chave, mesmo com o motor desligado", async () => {
    const repositorio = new RegistrosMemoria();
    const armazenamento = new ArmazenamentoMemoria();
    const anterior = montar({ repositorio, armazenamento }).chamar(TUDO);
    const envioInicial = await anterior.enviar(envio(faker.string.uuid(), { conteudoBase64: pdf("VIRUS-DE-TESTE") }));
    const id = envioInicial.documento.id;
    const legado = await anterior.detalhar({ id });
    const ativo = montar({ repositorio, armazenamento, antivirus: antivirusFalso });
    const c = ativo.chamar(TUDO);
    await expect(
      ativo.chamar(["documentos.ler"]).reverificar({ id, versaoRegistro: legado.versaoRegistro }),
    ).rejects.toThrow("documentos.revisar");
    await expect(ativo.chamar(TUDO, OUTRO).reverificar({ id, versaoRegistro: legado.versaoRegistro })).rejects.toThrow(
      "não encontrado",
    );
    await expect(c.baixar({ id })).rejects.toThrow("não disponível");
    const rejeitado = await c.reverificar({ id, versaoRegistro: legado.versaoRegistro });
    expect(rejeitado).toMatchObject({
      estado: "rejeitado",
      versoes: [{ antivirus: { situacao: "infectado" }, arquivoDisponivel: false }],
    });
    expect(rejeitado.versoes[0]).not.toHaveProperty("chaveQuarentena");
    expect(rejeitado.trilha.at(-1)).toMatchObject({ autor: "revisor-1", acao: "antivirus" });
    expect(armazenamento.quantidade).toBe(1);
    await expect(anterior.baixar({ id })).rejects.toThrow("não disponível");
    await c.retencao.descartar({ id });
    expect(armazenamento.quantidade).toBe(0);
  });

  it("impede que uma verificação atrasada altere uma versão nova", async () => {
    const repositorio = new RegistrosMemoria();
    const armazenamento = new ArmazenamentoMemoria();
    const anterior = montar({ repositorio, armazenamento }).chamar(TUDO);
    const pessoaId = faker.string.uuid();
    const inicial = await anterior.enviar(envio(pessoaId));
    const id = inicial.documento.id;
    const legado = await anterior.detalhar({ id });
    let avisarInicio!: () => void;
    const iniciou = new Promise<void>((resolve) => {
      avisarInicio = resolve;
    });
    let concluir!: (resultado: Awaited<ReturnType<Antivirus["verificar"]>>) => void;
    const terminou = new Promise<Awaited<ReturnType<Antivirus["verificar"]>>>((resolve) => {
      concluir = resolve;
    });
    const antivirus: Antivirus = {
      nome: "atrasado",
      verificar: () => {
        avisarInicio();
        return terminou;
      },
    };
    const c = montar({ repositorio, armazenamento, antivirus }).chamar(TUDO);
    const resposta = expect(c.reverificar({ id, versaoRegistro: legado.versaoRegistro })).rejects.toThrow(
      "mudou durante a verificação",
    );
    await iniciou;
    await anterior.enviar(envio(pessoaId, { substitui: id }));
    concluir({ situacao: "infectado", motor: "atrasado" });
    await resposta;
    const atual = await c.detalhar({ id });
    expect(atual).toMatchObject({ estado: "recebido" });
    expect(atual.versoes.at(-1)).toMatchObject({ numero: 2, antivirus: { situacao: "nao_verificado" } });
    expect(armazenamento.quantidade).toBe(2);
  });

  it("permite nova tentativa quando o scanner está indisponível", async () => {
    let disponivel = false;
    const antivirus: Antivirus = {
      nome: "teste",
      async verificar() {
        if (!disponivel) throw new Error("sem conexão");
        return { situacao: "limpo", motor: "teste" };
      },
    };
    const c = montar({ antivirus }).chamar(TUDO);
    const inicial = await c.enviar(envio(faker.string.uuid()));
    expect(inicial.documento.antivirus).toBe("erro");
    const id = inicial.documento.id;
    const pendente = await c.detalhar({ id });
    expect(pendente.versoes[0]?.arquivoDisponivel).toBe(false);
    disponivel = true;
    const verificado = await c.reverificar({ id, versaoRegistro: pendente.versaoRegistro });
    expect(verificado).toMatchObject({
      estado: "verificado",
      versoes: [{ arquivoDisponivel: true, antivirus: { situacao: "limpo" } }],
    });
    expect(verificado.revisao).toBeNull();
  });

  it("coleta de renda permite primeiro envio, mas só revisor pode reverificar no reenvio", async () => {
    const repositorio = new RegistrosMemoria();
    const armazenamento = new ArmazenamentoMemoria();
    const dados = envio(faker.string.uuid(), { tipo: "comprovante_renda" });
    const permissoesColeta = ["documentos.enviar", "documentos.ler"];
    const legado = montar({ repositorio, armazenamento });
    const { documento } = await legado.chamar(permissoesColeta).enviar(dados);
    expect(documento.antivirus).toBe("nao_verificado");
    let verificacoes = 0;
    const antivirus: Antivirus = {
      ...antivirusFalso,
      async verificar(conteudo) {
        verificacoes += 1;
        return antivirusFalso.verificar(conteudo);
      },
    };
    const atual = montar({ repositorio, armazenamento, antivirus });
    for (const permissoes of [permissoesColeta, [...permissoesColeta, "credito.analisar"]]) {
      const reenvio = await atual.chamar(permissoes).enviar(dados);
      expect(reenvio).toMatchObject({ duplicado: true, documento: { id: documento.id, antivirus: "nao_verificado" } });
    }
    await expect(
      atual
        .chamar(permissoesColeta)
        .enviar(envio(documento.pessoaId, { tipo: "comprovante_renda", substitui: documento.id })),
    ).rejects.toThrow("Acesso negado");
    expect(armazenamento.quantidade).toBe(1);
    const { conteudoBase64, ...entrada } = dados;
    // Importação de dossiê e canais de coleta chamam o serviço sem autorização de revisor.
    const direto = await atual.m.servico.enviar(T, "importacao", entrada, Buffer.from(conteudoBase64, "base64"));
    expect(direto.documento.versoes[0]?.antivirus.situacao).toBe("nao_verificado");
    expect(verificacoes).toBe(0);
    const revisor = atual.chamar(TUDO);
    expect(await revisor.enviar(dados)).toMatchObject({
      duplicado: true,
      documento: { id: documento.id, antivirus: "limpo" },
    });
    expect(verificacoes).toBe(1);
    expect(
      await revisor.enviar(envio(documento.pessoaId, { tipo: "comprovante_renda", substitui: documento.id })),
    ).toMatchObject({ documento: { id: documento.id, versao: 2 } });
  });

  it("antivírus que acusa infecção recusa o arquivo sem guardar", async () => {
    const { chamar, armazenamento } = montar({ antivirus: antivirusFalso });
    const r = await chamar(TUDO).enviar(envio(faker.string.uuid(), { conteudoBase64: pdf("VIRUS-DE-TESTE") }));
    expect(r.documento.estado).toBe("rejeitado");
    expect(r.documento.antivirus).toBe("infectado");
    expect(armazenamento.quantidade).toBe(0);
    await expect(chamar(TUDO).baixar({ id: r.documento.id })).rejects.toThrow("não disponível");
  });

  it("extração preserva fonte e confiança e exige revisão humana com conferência dos campos marcados", async () => {
    const { chamar, publicados } = montar({ antivirus: antivirusFalso, extrator: extratorFixo(extracaoCnh) });
    const c = chamar(TUDO);
    const { documento } = await c.enviar(envio(faker.string.uuid()));
    const d = await c.extrair({ id: documento.id });
    expect(d.estado).toBe("extraido");
    const cpf = d.extracao?.campos.find((x) => x.nome === "cpf");
    expect(cpf).toMatchObject({
      confianca: 0.6,
      baixaConfianca: true,
      fonte: { pagina: 1, trecho: "CPF 111.444.777-35" },
    });
    expect(d.extracao?.campos.find((x) => x.nome === "data_nascimento")?.problema).toBe("Data inválida.");
    // Extraído ainda não serve para decisão.
    expect((await c.listar()).find((x) => x.id === d.id)?.aptoUsoDecisivo).toBe(false);
    // Sem confirmar os campos marcados, não aprova.
    await expect(
      c.revisar({
        id: d.id,
        versaoRegistro: d.versaoRegistro,
        decisao: "aprovado",
        campos: [{ nome: "nome", valor: "Fulano" }],
      }),
    ).rejects.toThrow("cpf, data_nascimento");
    // Valor corrigido ainda inválido não passa.
    await expect(
      c.revisar({
        id: d.id,
        versaoRegistro: d.versaoRegistro,
        decisao: "aprovado",
        campos: [
          { nome: "cpf", valor: "111.444.777-35" },
          { nome: "data_nascimento", valor: "30/02/1990" },
        ],
      }),
    ).rejects.toThrow("data_nascimento");
    // Versão antiga do registro é recusada (concorrência).
    await expect(
      c.revisar({
        id: d.id,
        versaoRegistro: d.versaoRegistro - 1,
        decisao: "rejeitado",
        motivo: "teste de conflito",
        campos: [],
      }),
    ).rejects.toThrow("mudou");
    const aprovado = await c.revisar({
      id: d.id,
      versaoRegistro: d.versaoRegistro,
      decisao: "aprovado",
      campos: [
        { nome: "nome", valor: "Fulano" },
        { nome: "cpf", valor: "111.444.777-35" },
        { nome: "data_nascimento", valor: "28/02/1990" },
      ],
    });
    expect(aprovado.estado).toBe("aprovado");
    expect(aprovado.revisao?.campos.find((x) => x.nome === "data_nascimento")).toMatchObject({
      alterado: true,
      valorExtraido: "31/02/1990",
    });
    expect(aprovado.trilha.map((t) => t.acao)).toEqual(
      expect.arrayContaining(["recebido", "antivirus", "extraido", "campo_corrigido", "aprovado"]),
    );
    expect((await c.listar()).find((x) => x.id === d.id)?.aptoUsoDecisivo).toBe(true);
    expect(publicados.at(-1)).toEqual({
      tipo: "documentos.documento.revisado",
      dados: { documentoId: d.id, estado: "aprovado" },
    });
    // Nova versão volta para revisão.
    const v2 = await c.enviar(envio(documento.pessoaId, { substitui: d.id }));
    expect(v2.documento).toMatchObject({ id: d.id, versao: 2, estado: "verificado", aptoUsoDecisivo: false });
  });

  it("nega e audita acesso sem permissão; renda exige permissão de revisão ou análise", async () => {
    const { chamar } = montar({ antivirus: antivirusFalso });
    const pessoa = faker.string.uuid();
    const cnh = (await chamar(TUDO).enviar(envio(pessoa))).documento;
    const renda = (await chamar(TUDO).enviar(envio(pessoa, { tipo: "comprovante_renda", nomeArquivo: "holerite.pdf" })))
      .documento;
    await expect(chamar([], T, "curioso").detalhar({ id: cnh.id })).rejects.toThrow("Acesso negado");
    await expect(chamar(["documentos.ler"], T, "atendente").baixar({ id: renda.id })).rejects.toThrow("Acesso negado");
    const arquivo = await chamar(["documentos.ler"], T, "atendente").baixar({ id: cnh.id });
    expect(Buffer.from(arquivo.conteudoBase64, "base64").toString()).toMatch(/^%PDF-/);
    expect((await chamar(["documentos.ler", "credito.analisar"], T, "analista").detalhar({ id: renda.id })).tipo).toBe(
      "comprovante_renda",
    );
    const trilha = await chamar(["documentos.administrar"]).acessos({});
    expect(trilha.map((a) => [a.autor, a.acao, a.permitido]).sort()).toEqual(
      [
        ["analista", "detalhar", true],
        ["atendente", "baixar", false],
        ["atendente", "baixar", true],
        ["curioso", "detalhar", false],
      ].sort(),
    );
    expect(trilha.find((a) => a.autor === "atendente" && !a.permitido)?.motivo).toMatch(/financeiro/);
    // Revisar documento financeiro exige ler + revisar.
    const rejeitar = {
      id: renda.id,
      versaoRegistro: 1,
      decisao: "rejeitado" as const,
      motivo: "ilegível demais",
      campos: [],
    };
    await expect(chamar(["documentos.revisar"]).revisar(rejeitar)).rejects.toThrow("Acesso negado");
    expect((await chamar(["documentos.ler", "documentos.revisar"]).revisar(rejeitar)).estado).toBe("rejeitado");
  });

  it("recusa receita e documentos de saúde (orienta para a ótica)", async () => {
    const saude: ResultadoExtracao = { classificacao: "saude", campos: [] };
    const { chamar, armazenamento } = montar({ antivirus: antivirusFalso, extrator: extratorFixo(saude) });
    const c = chamar(TUDO);
    await expect(
      c.enviar(envio(faker.string.uuid(), { tipo: "outros", nomeArquivo: "receita-oculos.pdf" })),
    ).rejects.toThrow("Ótica");
    await expect(
      c.enviar(envio(faker.string.uuid(), { tipo: "outros", descricao: "Laudo do exame de vista" })),
    ).rejects.toThrow("saúde");
    // Mesmo com nome neutro, se a leitura classificar como saúde, o arquivo é descartado.
    const { documento } = await c.enviar(envio(faker.string.uuid(), { tipo: "outros", nomeArquivo: "scan001.pdf" }));
    expect(armazenamento.quantidade).toBe(1);
    const d = await c.extrair({ id: documento.id });
    expect(d.estado).toBe("rejeitado");
    expect(d.motivoEstado).toMatch(/Ótica/);
    expect(armazenamento.quantidade).toBe(0);
  });

  it("retenção por tipo: data de descarte, bloqueio antes do prazo, suspensão e descarte do arquivo", async () => {
    const { chamar, armazenamento, mudarRelogio } = montar({ antivirus: antivirusFalso });
    const c = chamar(TUDO);
    const pessoa = faker.string.uuid();
    const residencia = (await c.enviar(envio(pessoa, { tipo: "comprovante_residencia", nomeArquivo: "conta.pdf" })))
      .documento;
    const matricula = (await c.enviar(envio(pessoa, { tipo: "matricula_imovel", nomeArquivo: "matricula.pdf" })))
      .documento;
    expect(residencia.retencao.descartarEm).toBe("2028-10-21");
    expect(matricula.retencao.descartarEm).toBe("2036-10-21");
    await expect(c.retencao.descartar({ id: residencia.id })).rejects.toThrow("2028-10-21");
    mudarRelogio(() => new Date("2028-11-01T15:00:00Z"));
    expect((await c.retencao.vencidos()).map((d) => d.id)).toEqual([residencia.id]);
    await c.retencao.suspender({ id: residencia.id, suspensa: true, motivo: "Processo judicial em andamento" });
    expect(await c.retencao.vencidos()).toEqual([]);
    await expect(c.retencao.descartar({ id: residencia.id })).rejects.toThrow("suspenso");
    await c.retencao.suspender({ id: residencia.id, suspensa: false, motivo: "Processo encerrado" });
    const descartado = await c.retencao.descartar({ id: residencia.id });
    expect(descartado.estado).toBe("descartado");
    expect(armazenamento.quantidade).toBe(1);
    await expect(c.baixar({ id: residencia.id })).rejects.toThrow("não disponível");
    await expect(chamar(["documentos.ler"]).retencao.vencidos()).rejects.toThrow("documentos.administrar");
  });

  it("assinatura: só documento aprovado; registro de imóvel exige ICP-Brasil; fica aguardando provedor", async () => {
    const extrator = extratorFixo({
      classificacao: "documento",
      campos: [{ nome: "partes", valor: "A e B", confianca: 0.9, fonte: { pagina: 1, trecho: "ENTRE A E B" } }],
    });
    const { chamar } = montar({ antivirus: antivirusFalso, extrator });
    const c = chamar(TUDO);
    const pessoa = faker.string.uuid();
    const { documento } = await c.enviar(envio(pessoa, { tipo: "contrato", nomeArquivo: "contrato.pdf" }));
    const signatarios = [{ papel: "comprador", pessoaId: pessoa }];
    await expect(c.assinaturas.solicitar({ id: documento.id, modalidade: "avancada", signatarios })).rejects.toThrow(
      "aprovado",
    );
    const d = await c.extrair({ id: documento.id });
    await c.revisar({
      id: d.id,
      versaoRegistro: d.versaoRegistro,
      decisao: "aprovado",
      campos: [{ nome: "partes", valor: "A e B" }],
    });
    await expect(
      c.assinaturas.solicitar({ id: d.id, modalidade: "avancada", paraRegistro: true, signatarios }),
    ).rejects.toThrow("ICP-Brasil");
    const p = await c.assinaturas.solicitar({
      id: d.id,
      modalidade: "qualificada_icp",
      paraRegistro: true,
      signatarios,
    });
    expect(p.estado).toBe("aguardando_provedor");
  });

  it("isola tenants e expõe a situação para outros módulos sem valores de campos", async () => {
    const { m, chamar } = montar({ antivirus: antivirusFalso });
    const pessoa = faker.string.uuid();
    const { documento } = await chamar(TUDO).enviar(envio(pessoa));
    expect(await chamar(TUDO, OUTRO).listar()).toEqual([]);
    await expect(chamar(TUDO, OUTRO).detalhar({ id: documento.id })).rejects.toThrow("não encontrado");
    const servicos = new RegistroServicos();
    await m.modulo.iniciar?.({ db: null, eventos: new BarramentoMemoria(), servicos });
    const s = servicos.obter<ServicoSituacaoDocumentos>(NOME_SERVICO_DOCUMENTOS);
    const lista = await s.daPessoa(T, pessoa);
    expect(lista).toHaveLength(1);
    expect(lista[0]).not.toHaveProperty("extracao");
    expect(await s.daPessoa(OUTRO, pessoa)).toEqual([]);
  });
});

describe("extrator pelo CerebroIA", () => {
  it("zera a confiança quando o trecho indicado não está no texto da página", async () => {
    const prompts: string[] = [];
    const extrator = criarExtratorCerebro(
      async () => [{ pagina: 1, texto: "NOME FULANO DE TAL\nCPF 111.444.777-35" }],
      async (_t, tarefa, prompt) => {
        expect(tarefa).toBe("leitura_documentos");
        prompts.push(prompt);
        return `Segue: {"classificacao":"documento","campos":[
          {"nome":"cpf","valor":"111.444.777-35","pagina":1,"trecho":"CPF 111.444.777-35","confianca":0.97},
          {"nome":"nome","valor":"Fulano","pagina":1,"trecho":"NOME INVENTADO","confianca":0.99}]}`;
      },
    );
    const r = await extrator.extrair({
      tenantId: T,
      tipo: "cnh",
      mime: "application/pdf",
      conteudo: new Uint8Array([1]),
      camposEsperados: ["nome", "cpf"],
    });
    expect(r.campos.map((c) => [c.nome, c.confianca])).toEqual([
      ["cpf", 0.97],
      ["nome", 0],
    ]);
    expect(prompts[0]).toContain("--- página 1 ---");
    await expect(
      criarExtratorCerebro(
        async () => [],
        async () => "não sei",
      ).extrair({
        tenantId: T,
        tipo: "cnh",
        mime: "application/pdf",
        conteudo: new Uint8Array([1]),
        camposEsperados: [],
      }),
    ).rejects.toThrow("legível");
  });
  it("dados bancários da captação têm acesso financeiro e não aparecem no resumo", async () => {
    const { chamar } = montar({ antivirus: antivirusFalso });
    const c = chamar(TUDO);
    const { documento } = await c.enviar(envio(faker.string.uuid(), { tipo: "comprovante_bancario" }));
    await expect(chamar(["documentos.ler"]).detalhar({ id: documento.id })).rejects.toThrow();
    await expect(
      chamar(["documentos.ler", "documentos.revisar"]).detalhar({ id: documento.id }),
    ).resolves.toHaveProperty("id", documento.id);
    const lista = await c.listar({ pessoaId: documento.pessoaId });
    expect(lista[0]).not.toHaveProperty("campos");
  });
});

it("exige leitura antes de extrair dados financeiros e não chama a IA sem acesso", async () => {
  let chamadas = 0;
  const { chamar } = montar({
    extrator: {
      nome: "ficticio",
      extrair: async () => {
        chamadas++;
        return { classificacao: "documento", campos: [] };
      },
    },
  });
  const admin = chamar(TUDO);
  const { documento } = await admin.enviar(envio(faker.string.uuid(), { tipo: "comprovante_bancario" }));
  const antes = chamadas;
  await expect(chamar(["documentos.revisar"]).extrair({ id: documento.id })).rejects.toThrow("Acesso negado");
  expect(chamadas).toBe(antes);
  await admin.extrair({ id: documento.id });
  expect(chamadas).toBe(antes + 1);
});
