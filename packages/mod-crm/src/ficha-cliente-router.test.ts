import { randomUUID } from "node:crypto";
import { RegistrosMemoria } from "@plataforma/db";
import { BarramentoMemoria, type ContextoPlataforma, RegistroServicos } from "@plataforma/modulo-sdk";
import { describe, expect, it, vi } from "vitest";
import type { OfertaFicha } from "./ficha-cliente.ts";
import { type ConfigFichaCliente, criarRotasFichaCliente } from "./ficha-cliente-router.ts";

const T = "00000000-0000-4000-8000-000000000101",
  E = "00000000-0000-4000-8000-000000000102",
  P = "00000000-0000-4000-8000-000000000103",
  U = "00000000-0000-4000-8000-000000000104",
  V = "00000000-0000-4000-8000-000000000105";
const em = "2026-10-28T15:00:00Z";
const dados = () => ({
  objetivo: "locar" as const,
  responsavelId: U,
  proximaAcao: "Conferir documentos",
  prazoAcao: em,
  consentimentoContato: true,
  captacao: {
    proprietarioNome: "Proprietário fictício",
    proprietarioTelefone: "Telefone fictício",
    enderecoPrivado: "Endereço fictício privado",
    energiaUc: "UC-FICTICIA-ENERGIA",
    samaeUc: "UC-FICTICIA-SAMAE",
  },
});
function montar(
  config?: ConfigFichaCliente["ordenar"] | ConfigFichaCliente["arquivos"],
  listaOfertas: OfertaFicha[] = [],
) {
  const ordenar = typeof config === "function" ? config : undefined;
  const arquivos = typeof config === "object" ? config : undefined;
  const servicos = new RegistroServicos(),
    eventos = new BarramentoMemoria(),
    repo = new RegistrosMemoria();
  const r = criarRotasFichaCliente(
    repo,
    {
      acesso: {
        empresas: async () => [{ id: E, nome: "Empresa fictícia", origem: "imobiliaria" }],
        responsaveis: async () => [
          { id: U, nome: "Equipe fictícia" },
          { id: V, nome: "Outro responsável fictício" },
        ],
        pessoaValida: async (ctx, _e, p) => ctx.tenantId === T && p === P,
        fontes: async () => [],
      },
      ofertas: async () => listaOfertas,
      ordenar,
      arquivos,
    },
    () => new Date(em),
  );
  const chamar = (permissoes = ["*"], tenantId: string | null = T, usuarioId = U) =>
    r.createCaller({
      tenantId,
      usuarioId,
      permissoes: new Set(permissoes),
      servicos,
      eventos,
      db: null,
    } as ContextoPlataforma);
  return { chamar, servicos, eventos, repo };
}
describe("ficha 360 autorizada e histórico de atendimento", () => {
  it("identifica IA na cópia somente após prioridades validadas, sem enviar dados privados ao modelo", async () => {
    const modelo = vi.fn(
      async (_ctx: Parameters<NonNullable<ConfigFichaCliente["ordenar"]>>[0], _empresa: string, prompt: string) => {
        const contexto = JSON.parse(prompt.split("Contexto: ")[1]!);
        return { texto: JSON.stringify({ ordem: contexto.acoes }) };
      },
    );
    const { chamar } = montar(modelo);
    const caller = chamar(),
      chave = randomUUID();
    await caller.salvar({ empresaId: E, pessoaId: P, chave, versao: 0, dados: dados() });
    const entrada = { empresaId: E, pessoaId: P, id: chave, versao: 1 };
    expect((await caller.prepararFichaCaptacao(entrada)).analise.origem).toBe("regras");
    await caller.organizar({ empresaId: E, pessoaId: P });
    expect((await caller.prepararFichaCaptacao(entrada)).analise.origem).toBe("ia");
    expect(modelo).toHaveBeenCalled();
    expect(JSON.stringify(modelo.mock.calls)).not.toContain("UC-FICTICIA");
    expect(JSON.stringify(modelo.mock.calls)).not.toContain("Proprietário fictício");
  });
  it("vincula conversa à demanda autorizada sem aceitar ficha de outra pessoa", async () => {
    const { chamar } = montar();
    const caller = chamar();
    const chave = randomUUID();
    await caller.salvar({ empresaId: E, pessoaId: P, chave, versao: 0, dados: dados() });
    const entrada = {
      empresaId: E,
      pessoaId: P,
      dados: {
        chave: randomUUID(),
        tipo: "conversa" as const,
        direcao: "recebido" as const,
        resumo: "Conversa fictícia sobre a captação",
        ocorridoEm: em,
        fichaId: chave,
      },
    };
    await caller.registrarInteracao(entrada);
    await caller.registrarInteracao(entrada);
    expect((await caller.painel({ empresaId: E, pessoaId: P })).interacoes).toHaveLength(1);
    await expect(
      caller.registrarInteracao({
        ...entrada,
        dados: { ...entrada.dados, chave: randomUUID(), fichaId: randomUUID() },
      }),
    ).rejects.toMatchObject({ code: "NOT_FOUND" });
    const ficha = await caller.prepararFichaCaptacao({ empresaId: E, pessoaId: P, id: chave, versao: 1 });
    expect(ficha.titulo).toContain("LOCAÇÃO");
    await caller.salvar({ empresaId: E, pessoaId: P, chave, versao: 1, dados: dados() });
    await expect(
      caller.prepararFichaCaptacao({ empresaId: E, pessoaId: P, id: chave, versao: 1 }),
    ).rejects.toMatchObject({ code: "CONFLICT" });
  });
  it("oferece cidades e bairros do acervo autorizado sem incluir endereços privados", async () => {
    const oferta = {
      id: "oferta",
      codigo: "T",
      tipo: "casa",
      cidade: "Cidade fictícia",
      bairro: "Bairro fictício",
      finalidades: ["venda"],
      caracteristicas: [],
      atualizadoEm: em,
    };
    const { chamar } = montar(undefined, [oferta, { ...oferta, id: "outra" }]);
    const p = await chamar().painel({ empresaId: E, pessoaId: P });
    expect(p.sugestoesTerritorio).toEqual([{ cidade: "Cidade fictícia", bairros: ["Bairro fictício"] }]);
    const vazio = montar();
    expect((await vazio.chamar().painel({ empresaId: E, pessoaId: P })).sugestoesTerritorio).toEqual([]);
  });

  it("dados privados exigem equipe com permissões e vínculo de pessoa e empresa", async () => {
    const { chamar } = montar();
    const entrada = { empresaId: E, pessoaId: P, chave: randomUUID(), versao: 0, dados: dados() };
    await chamar().salvar(entrada);
    for (const permissoes of [[], ["crm.comercial.ler"], ["crm.comercial.ler", "pessoas.ler"]])
      await expect(chamar(permissoes).painel({ empresaId: E, pessoaId: P })).rejects.toMatchObject({
        code: "FORBIDDEN",
      });
    await expect(chamar(["*"], null).painel({ empresaId: E, pessoaId: P })).rejects.toThrow();
    await expect(chamar(["*"], P).painel({ empresaId: E, pessoaId: P })).rejects.toThrow("Cliente não disponível");
    await expect(chamar().painel({ empresaId: P, pessoaId: P })).rejects.toThrow();
    await expect(
      chamar().salvar({ ...entrada, chave: randomUUID(), dados: { ...dados(), responsavelId: P } }),
    ).rejects.toThrow("responsável ativo");
    const p = await chamar().painel({ empresaId: E, pessoaId: P });
    expect(p.fichas[0]?.dados.captacao?.energiaUc).toBe("UC-FICTICIA-ENERGIA");
    expect(p.enviosExecutados).toBe(false);
  });
  it("ligações e conversas ficam append-only e repetição de chave não duplica", async () => {
    const { chamar } = montar();
    const c = chamar();
    const i = {
      empresaId: E,
      pessoaId: P,
      dados: {
        chave: randomUUID(),
        tipo: "ligacao" as const,
        direcao: "recebido" as const,
        resumo: "Cliente fictício confirmou interesse",
        ocorridoEm: em,
      },
    };
    await c.registrarInteracao(i);
    await c.registrarInteracao(i);
    expect((await c.painel({ empresaId: E, pessoaId: P })).interacoes).toHaveLength(1);
    await expect(
      c.registrarInteracao({ ...i, dados: { ...i.dados, resumo: "Tentativa de sobrescrever" } }),
    ).rejects.toThrow();
    await expect(
      c.registrarInteracao({ ...i, dados: { ...i.dados, chave: randomUUID(), ocorridoEm: "2027-01-01T00:00:00Z" } }),
    ).rejects.toThrow();
  });
  it("não libera abordagem por checkbox sem base de contato e limite do grupo", async () => {
    const { chamar, servicos } = montar();
    const c = chamar();
    await c.salvar({ empresaId: E, pessoaId: P, chave: randomUUID(), versao: 0, dados: dados() });
    expect((await c.painel({ empresaId: E, pessoaId: P })).fichas[0]?.podePrepararContato).toBe(false);
    let base = true;
    servicos.registrar("core.consentimentos", { possuiBase: async () => base });
    servicos.registrar("crm.contatos", { consultar: async () => ({ permitido: true }) });
    expect((await c.painel({ empresaId: E, pessoaId: P })).fichas[0]?.podePrepararContato).toBe(true);
    base = false;
    expect((await c.painel({ empresaId: E, pessoaId: P })).fichas[0]?.podePrepararContato).toBe(false);
  });
  it("respeita momento combinado e lista esteira por empresa sem campos privados", async () => {
    const { chamar, servicos } = montar();
    const c = chamar();
    servicos.registrar("core.consentimentos", { possuiBase: async () => true });
    servicos.registrar("crm.contatos", { consultar: async () => ({ permitido: true }) });
    await c.salvar({
      empresaId: E,
      pessoaId: P,
      chave: randomUUID(),
      versao: 0,
      dados: { ...dados(), naoContatarAntes: "2026-10-30T15:00:00Z" },
    });
    const painel = await c.painel({ empresaId: E, pessoaId: P });
    expect(painel.fichas[0]?.podePrepararContato).toBe(false);
    expect(painel.fichas[0]?.momentoContato).toContain("Aguardar");
    const fila = await c.fila({ empresaId: E });
    expect(fila.itens).toHaveLength(1);
    expect(JSON.stringify(fila)).not.toContain("UC-FICTICIA");
    await expect(c.fila({ empresaId: P })).rejects.toMatchObject({ code: "FORBIDDEN" });
  });
  it("protege dados bancários em leitura, histórico, escrita e atualização sem acesso financeiro", async () => {
    const { chamar } = montar(),
      admin = chamar(),
      restrito = chamar(["crm.comercial.ler", "crm.comercial.gravar", "pessoas.ler", "pessoas.ver_dados_completos"]);
    const chave = randomUUID();
    await admin.salvar({
      empresaId: E,
      pessoaId: P,
      chave,
      versao: 0,
      dados: {
        ...dados(),
        captacao: {
          ...dados().captacao,
          financeiro: { banco: "Banco fictício", agencia: "AG-FICTICIA", conta: "CONTA-FICTICIA", pix: "PIX-FICTICIO" },
        },
      },
    });
    const perfil = await restrito.painel({ empresaId: E, pessoaId: P });
    const imprimir = { empresaId: E, pessoaId: P, id: chave, versao: 1 };
    expect(JSON.stringify(await restrito.prepararFichaCaptacao(imprimir))).not.toContain("PIX-FICTICIO");
    expect(JSON.stringify(await admin.prepararFichaCaptacao(imprimir))).toContain("PIX-FICTICIO");
    await expect(chamar(["crm.comercial.ler"]).prepararFichaCaptacao(imprimir)).rejects.toMatchObject({
      code: "FORBIDDEN",
    });
    expect(JSON.stringify(perfil)).not.toContain("CONTA-FICTICIA");
    expect(JSON.stringify(await restrito.historico({ empresaId: E, pessoaId: P, id: chave }))).not.toContain(
      "PIX-FICTICIO",
    );
    await expect(
      restrito.salvar({
        empresaId: E,
        pessoaId: P,
        chave,
        versao: 1,
        dados: { ...dados(), captacao: { ...dados().captacao, financeiro: { banco: "Tentativa" } } },
      }),
    ).rejects.toMatchObject({ code: "FORBIDDEN" });
    await restrito.salvar({ empresaId: E, pessoaId: P, chave, versao: 1, dados: dados() });
    expect((await admin.painel({ empresaId: E, pessoaId: P })).fichas[0]?.dados.captacao?.financeiro?.conta).toBe(
      "CONTA-FICTICIA",
    );
  });
  it("anexo exige ficha, empresa e permissão; download não aceita documento alheio", async () => {
    let envios = 0,
      baixados = 0;
    const anexo = {
      id: U,
      nomeArquivo: "arquivo-ficticio.png",
      tipo: "outros",
      estado: "recebido",
      tamanhoBytes: 8,
      antivirus: "nao_verificado",
      criadoEm: em,
    };
    const { chamar } = montar({
      disponivel: () => true,
      listar: async () => (envios ? [anexo] : []),
      enviar: async () => {
        envios++;
        return anexo;
      },
      baixar: async () => {
        baixados++;
        return { nomeArquivo: anexo.nomeArquivo, mime: "image/png", conteudoBase64: "ZmljdGljaW8=" };
      },
    });
    const c = chamar(),
      id = randomUUID();
    const envio = {
      empresaId: E,
      pessoaId: P,
      fichaId: id,
      coleta: {
        origem: "arquivo" as const,
        localizacao: { latitude: 0, longitude: 0, precisaoMetros: 20, obtidaEm: em },
      },
      nomeArquivo: anexo.nomeArquivo,
      mime: "image/png" as const,
      tipo: "outros" as const,
      conteudoBase64: "ZmljdGljaW8=",
    };
    await expect(c.anexarDocumento(envio)).rejects.toMatchObject({ code: "NOT_FOUND" });
    expect(envios).toBe(0);
    await c.salvar({ empresaId: E, pessoaId: P, chave: id, versao: 0, dados: dados() });
    await expect(
      chamar(["crm.comercial.gravar", "pessoas.ler", "pessoas.ver_dados_completos"]).anexarDocumento(envio),
    ).rejects.toMatchObject({ code: "FORBIDDEN" });
    expect(envios).toBe(0);
    await expect(c.anexarDocumento({ ...envio, coleta: undefined } as never)).rejects.toMatchObject({
      code: "BAD_REQUEST",
    });
    await expect(
      c.anexarDocumento({
        ...envio,
        coleta: { ...envio.coleta, localizacao: { ...envio.coleta.localizacao, latitude: 91 } },
      }),
    ).rejects.toMatchObject({ code: "BAD_REQUEST" });
    expect(envios).toBe(0);
    await c.anexarDocumento(envio);
    expect((await c.anexos({ empresaId: E, pessoaId: P, fichaId: id })).itens).toHaveLength(1);
    await expect(c.baixarDocumento({ empresaId: E, pessoaId: P, fichaId: id, documentoId: E })).rejects.toMatchObject({
      code: "NOT_FOUND",
    });
    expect(baixados).toBe(0);
    await c.baixarDocumento({ empresaId: E, pessoaId: P, fichaId: id, documentoId: U });
    expect(baixados).toBe(1);
  });
  it("corretor capta pela permissão específica sem ganhar acesso financeiro", async () => {
    const { chamar } = montar();
    const c = chamar([
      "pessoas.ler",
      "pessoas.gravar",
      "crm.comercial.ler",
      "crm.comercial.gravar",
      "crm.ficha.captar",
    ]);
    await c.salvar({ empresaId: E, pessoaId: P, chave: randomUUID(), versao: 0, dados: dados() });
    const r = await c.painel({ empresaId: E, pessoaId: P });
    expect(r.podeGravar).toBe(true);
    expect(r.podeFinanceiro).toBe(false);
    await expect(c.painel({ empresaId: P, pessoaId: P })).rejects.toMatchObject({ code: "NOT_FOUND" });
  });
});

describe("rotina interna do assistente", () => {
  it("só executa automaticamente após habilitação explícita e não duplica tarefas", async () => {
    const { chamar } = montar();
    const c = chamar(),
      entrada = { empresaId: E, pessoaId: P, chave: randomUUID(), versao: 0, dados: dados() };
    await c.salvar(entrada);
    expect((await c.painel({ empresaId: E, pessoaId: P })).assistente.tarefas).toHaveLength(0);
    await c.configurarAssistente({ empresaId: E, pessoaId: P, habilitado: true });
    await c.salvar({ ...entrada, versao: 1 });
    const p = await c.painel({ empresaId: E, pessoaId: P });
    expect(p.assistente.habilitado).toBe(true);
    expect(p.assistente.tarefas.length).toBeGreaterThan(0);
    await c.organizar({ empresaId: E, pessoaId: P });
    expect((await c.painel({ empresaId: E, pessoaId: P })).assistente.tarefas).toHaveLength(
      p.assistente.tarefas.length,
    );
    expect(p.enviosExecutados).toBe(false);
  });
  it("leitura não permite organizar nem configurar e outra empresa não enxerga tarefas", async () => {
    const { chamar } = montar();
    const leitor = chamar(["crm.comercial.ler", "pessoas.ler", "pessoas.ver_dados_completos"]);
    await expect(leitor.organizar({ empresaId: E, pessoaId: P })).rejects.toMatchObject({ code: "FORBIDDEN" });
    await expect(leitor.configurarAssistente({ empresaId: E, pessoaId: P, habilitado: true })).rejects.toMatchObject({
      code: "FORBIDDEN",
    });
    await expect(chamar().organizar({ empresaId: P, pessoaId: P })).rejects.toThrow();
  });
  it("só chama o Cérebro com permissão de IA e contexto mínimo", async () => {
    const modelo = vi.fn(
      async (_ctx: Parameters<NonNullable<ConfigFichaCliente["ordenar"]>>[0], _empresa: string, prompt: string) => {
        const contexto = JSON.parse(prompt.split("Contexto: ")[1]!);
        return { texto: JSON.stringify({ ordem: contexto.acoes }), bloqueado: false };
      },
    );
    const { chamar } = montar(modelo);
    const base = { empresaId: E, pessoaId: P };
    await chamar().salvar({ ...base, chave: randomUUID(), versao: 0, dados: dados() });
    const permissoes = ["crm.comercial.gravar", "pessoas.ler", "pessoas.ver_dados_completos"];
    await chamar(permissoes).organizar(base);
    expect(modelo).not.toHaveBeenCalled();
    const r = await chamar([...permissoes, "ia.usar"]).organizar(base);
    expect(r.resultados[0]?.origem).toBe("ia");
    expect(modelo).toHaveBeenCalledTimes(1);
    const contexto = modelo.mock.calls[0]![2];
    expect(contexto).not.toContain("Proprietário fictício");
    expect(contexto).not.toContain("UC-FICTICIA");
    expect(contexto).not.toContain(P);
  });
  it("minuta exige preenchimento, versão atual, vínculo e permissão", async () => {
    const { chamar } = montar();
    const c = chamar();
    const base = { empresaId: E, pessoaId: P };
    const f = await c.salvar({ ...base, chave: randomUUID(), versao: 0, dados: dados() });
    await expect(c.prepararAutorizacao({ ...base, id: f.id, versao: 1 })).rejects.toThrow("Complete");
    const dadosCompletos = {
      ...dados(),
      captacao: {
        ...dados().captacao,
        cpf: "00000000000",
        rg: "RG fictício",
        valorPretendido: 1000,
        primeiroAluguelPct: 100,
        administracaoPct: 10,
        renovacaoPct: 5,
        qualificacaoIntermediadora: "Empresa fictícia",
        textoPrivacidade: "Texto fictício revisado",
        autorizacaoModeloRevisado: true,
      },
    };
    const revisada = await c.salvar({ ...base, chave: f.id, versao: 1, dados: dadosCompletos });
    await expect(c.prepararAutorizacao({ ...base, id: f.id, versao: 1 })).rejects.toThrow("alterada");
    const minuta = await c.prepararAutorizacao({ ...base, id: f.id, versao: revisada.versao });
    expect(minuta.assinada).toBe(false);
    await expect(chamar(["crm.comercial.ler"]).prepararAutorizacao({ ...base, id: f.id, versao: 2 })).rejects.toThrow();
    await expect(c.prepararAutorizacao({ ...base, empresaId: P, id: f.id, versao: 2 })).rejects.toThrow();
  });
});

describe("ponte declarada da captação para o dossiê", () => {
  it("confere vínculo, permissão e versão sem encaminhar dados bancários", async () => {
    const { chamar, servicos } = montar();
    const c = chamar();
    const chave = randomUUID();
    await c.salvar({
      empresaId: E,
      pessoaId: P,
      chave,
      versao: 0,
      dados: {
        ...dados(),
        captacao: {
          ...dados().captacao,
          financeiro: { banco: "Banco fictício privado", agencia: "1234", conta: "12345", pix: "pix-ficticio" },
        },
      },
    });
    const f = (await c.painel({ empresaId: E, pessoaId: P })).fichas[0]!;
    const abrir = vi.fn(async (_ctx: unknown, _origem: unknown) => ({
      id: randomUUID(),
      criado: true,
      versaoOrigemDivergente: false,
    }));
    servicos.registrar("documentos.dossie-captacao", { abrir });
    const entrada = { empresaId: E, pessoaId: P, id: f.id, versao: f.versao };
    await expect(
      chamar(["crm.comercial.gravar", "pessoas.ler", "crm.ficha.captar"]).abrirDossie(entrada),
    ).rejects.toThrow("central de documentos");
    await expect(c.abrirDossie({ ...entrada, versao: f.versao + 1 })).rejects.toThrow("Ficha alterada");
    await expect(c.abrirDossie({ ...entrada, empresaId: P })).rejects.toThrow("Cliente não disponível");
    expect(abrir).not.toHaveBeenCalled();
    await c.abrirDossie(entrada);
    const origem = abrir.mock.calls[0]?.[1];
    expect(origem).toMatchObject({ fichaId: f.id, empresaId: E, pessoaId: P, jornada: "captacao_locacao" });
    expect(JSON.stringify(origem)).not.toContain("Banco fictício privado");
    expect(JSON.stringify(origem)).not.toContain("pix-ficticio");
  });
});

it("fila de campo limitada inclui análise estruturada sem identificação privada", async () => {
  const { chamar } = montar(),
    c = chamar();
  for (let i = 0; i < 2; i++)
    await c.salvar({
      empresaId: E,
      pessoaId: P,
      chave: randomUUID(),
      versao: 0,
      dados: {
        ...dados(),
        captacao: {
          ...dados().captacao,
          financeiro: {
            banco: "Banco fictício privado",
            agencia: "AG-FICTICIA",
            conta: "CONTA-FICTICIA",
            pix: "PIX-FICTICIO",
          },
        },
      },
    });
  const f = await c.fila({ empresaId: E, limite: 1, incluirAnalise: true });
  expect(f.itens).toHaveLength(1);
  expect(f.parcial).toBe(true);
  expect(f.limite).toBe(1);
  expect(f.usuarioId).toBe(U);
  expect(f.itens[0]?.analise?.perguntas.length).toBeGreaterThan(0);
  expect(f.itens[0]?.responsavelId).toBe(U);
  expect(JSON.stringify(f)).not.toContain("Banco fictício");
  expect(JSON.stringify(f)).not.toContain("UC-FICTICIA");
  expect(JSON.stringify(f)).not.toContain("Proprietário fictício");
  await expect(chamar(["crm.comercial.ler"]).fila({ empresaId: E, incluirAnalise: true })).rejects.toMatchObject({
    code: "FORBIDDEN",
  });
  expect((await chamar(["*"], P).fila({ empresaId: E, incluirAnalise: true })).itens).toHaveLength(0);
});

it("central retorna opções com motivos e atualização, sem presumir autorização de contato", async () => {
  const { chamar } = montar(undefined, [
    {
      id: "oferta-ficticia",
      codigo: "CA-FICTICIA",
      tipo: "casa",
      cidade: "Tangará da Serra",
      bairro: "Centro",
      finalidades: ["venda"],
      precoVenda: 300000,
      caracteristicas: [],
      atualizadoEm: em,
    },
  ]);
  const c = chamar();
  await c.salvar({
    empresaId: E,
    pessoaId: P,
    chave: randomUUID(),
    versao: 0,
    dados: {
      objetivo: "comprar",
      cidade: "Tangará da Serra",
      tipos: ["casa"],
      orcamentoMax: 400000,
      responsavelId: U,
      proximaAcao: "Conferir disponibilidade",
      prazoAcao: em,
    },
  });
  const fila = await c.fila({ empresaId: E, incluirAnalise: true, limite: 100 });
  expect(fila.itens[0]?.analise?.opcoes[0]?.codigo).toBe("CA-FICTICIA");
  expect(fila.itens[0]?.analise?.opcoes[0]?.motivos).toContain("Conferir disponibilidade antes de apresentar.");
  expect(fila.itens[0]?.analise?.opcoes[0]?.atualizadoEm).toBe(em);
  expect(fila.itens[0]).not.toHaveProperty("podePrepararContato");
});

it("assinatura usa texto e identidade da versão salva, recusa adulteração e não compartilha dados bancários", async () => {
  const { chamar, servicos } = montar();
  const criar = vi.fn(async (_ctx: unknown, _entrada: unknown) => ({ id: randomUUID(), links: [] }));
  const listar = vi.fn(async () => []);
  servicos.registrar("documentos.assinatura-captacao", { criar, listar });
  const c = chamar(),
    base = { empresaId: E, pessoaId: P };
  const d = dados();
  const f = await c.salvar({
    ...base,
    chave: randomUUID(),
    versao: 0,
    dados: {
      ...d,
      captacao: {
        ...d.captacao,
        cpf: "00000000000",
        rg: "RG fictício",
        valorPretendido: 1000,
        primeiroAluguelPct: 100,
        administracaoPct: 10,
        renovacaoPct: 5,
        qualificacaoIntermediadora: "Empresa fictícia",
        textoPrivacidade: "Cláusula fictícia revisada",
        autorizacaoModeloRevisado: true,
        financeiro: { banco: "BANCO_PRIVADO", agencia: "1", conta: "2", pix: "PIX_PRIVADO" },
      },
    },
  });
  const entrada = {
    ...base,
    id: f.id,
    versao: f.versao,
    revisada: true as const,
    canais: [{ papel: "proprietario" as const, canal: "presencial" as const }],
  };
  await expect(c.assinarAutorizacao({ ...entrada, versao: f.versao + 1 })).rejects.toThrow("Ficha alterada");
  await expect(c.assinarAutorizacao({ ...entrada, empresaId: P })).rejects.toThrow("Cliente não disponível");
  await expect(
    chamar(["crm.comercial.gravar", "pessoas.ler", "crm.ficha.captar"]).assinarAutorizacao(entrada),
  ).rejects.toThrow("assinatura documental");
  await expect(
    c.assinarAutorizacao({ ...entrada, canais: [{ papel: "conjuge", canal: "presencial" }] }),
  ).rejects.toThrow("proprietário");
  await expect(c.assinarAutorizacao({ ...entrada, canais: [...entrada.canais, ...entrada.canais] })).rejects.toThrow(
    "única vez",
  );
  expect(criar).not.toHaveBeenCalled();
  const minuta = await c.prepararAutorizacao({ ...base, id: f.id, versao: f.versao });
  await c.assinarAutorizacao(entrada);
  const enviado = criar.mock.calls[0]?.[1];
  expect(enviado).toMatchObject({
    origem: { fichaId: f.id, versao: f.versao, empresaId: E, pessoaId: P },
    titulo: minuta.assinatura.titulo,
    texto: minuta.assinatura.texto,
    signatarios: [{ nome: "Proprietário fictício", cpf: "00000000000", papel: "proprietario", canal: "presencial" }],
  });
  expect(JSON.stringify(enviado)).not.toContain("BANCO_PRIVADO");
  expect(JSON.stringify(enviado)).not.toContain("PIX_PRIVADO");
  await c.assinaturasCaptacao({ ...base, id: f.id });
  expect(listar).toHaveBeenCalledTimes(1);
  await expect(c.assinaturasCaptacao({ ...base, id: randomUUID() })).rejects.toThrow("indisponível");
});

it("inclusão exige cadastro completo, empresa autorizada e solicitação explícita", async () => {
  const iniciar = vi.fn(async () => ({ pessoaId: P }));
  const r = criarRotasFichaCliente(new RegistrosMemoria(), {
    acesso: {
      empresas: async () => [{ id: E, nome: "Atendimento", origem: "imobiliaria" }],
      fontes: async () => [],
      responsaveis: async () => [],
      iniciarAtendimento: iniciar,
    },
    ofertas: async () => [],
  });
  const chamar = (permissoes: string[]) =>
    r.createCaller({
      tenantId: T,
      usuarioId: U,
      permissoes: new Set(permissoes),
      eventos: new BarramentoMemoria(),
      servicos: new RegistroServicos(),
      db: null,
    } as ContextoPlataforma);
  const entrada = {
    empresaId: E,
    pessoaId: P,
    motivo: "Atendimento solicitado na recepção",
    solicitadoPeloCliente: true as const,
  };
  await expect(chamar(["crm.comercial.gravar"]).iniciarAtendimento(entrada)).rejects.toThrow();
  await expect(chamar(["*"]).iniciarAtendimento({ ...entrada, empresaId: randomUUID() })).rejects.toThrow();
  expect(iniciar).not.toHaveBeenCalled();
  await expect(chamar(["*"]).iniciarAtendimento(entrada)).resolves.toEqual({ pessoaId: P });
  expect(iniciar).toHaveBeenCalledTimes(1);
});

it("recorta a fila por usuário antes do limite e permite a visão de equipe somente a quem tem acesso", async () => {
  const { chamar } = montar();
  const salvar = (responsavelId: string) =>
    chamar().salvar({
      empresaId: E,
      pessoaId: P,
      chave: randomUUID(),
      versao: 0,
      dados: { ...dados(), responsavelId },
    });
  const meu = await salvar(U);
  const outro = await salvar(V);
  const leitura = ["crm.comercial.ler", "pessoas.ler", "crm.ficha.captar"];
  const propria = await chamar(leitura, T, V).fila({ empresaId: E, limite: 1, somenteMinhas: false });
  expect(propria.itens.map((item) => item.id)).toEqual([outro.id]);
  expect(propria.parcial).toBe(false);
  const equipe = await chamar(["crm.comercial.ler", "pessoas.ler", "agenda.equipe.ler"], T, V).fila({
    empresaId: E,
  });
  expect(equipe.itens.map((item) => item.id)).toEqual(expect.arrayContaining([meu.id, outro.id]));
  expect((await chamar().fila({ empresaId: E, somenteMinhas: true })).itens.map((item) => item.id)).toEqual([meu.id]);
});
