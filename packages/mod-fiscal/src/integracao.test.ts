import { RegistrosMemoria, type RepositorioRegistros } from "@plataforma/db";
import type { CadastroFiscal, FonteCadastrosFiscal } from "@plataforma/mod-pessoas";
import { BarramentoMemoria, RegistroServicos } from "@plataforma/modulo-sdk";
import { describe, expect, it, vi } from "vitest";
import { criarModuloFiscal } from "./index.ts";
import type { MovimentoFiscal } from "./operacao.ts";
import type { EntregaFiscal, MensagemFiscal } from "./saida.ts";

const T = "00000000-0000-4000-8000-000000000001",
  E = "00000000-0000-4000-8000-000000000011";
const P = "00000000-0000-4000-8000-000000000021",
  C = "00000000-0000-4000-8000-000000000031",
  EMAIL = "00000000-0000-4000-8000-000000000041";
const B = "00000000-0000-4000-8000-000000000051";
const emitente = { nome: "Empresa fictícia", cnpj: "11222333000181" };
const servico = {
  inscricaoMunicipal: "123",
  codigoMunicipio: "5107958",
  itemListaServico: "10.05",
  codigoTributarioMunicipio: "123",
  aliquotaIss: 2,
  issRetido: false,
  optanteSimples: false,
  naturezaOperacao: 1,
};
const pessoa: CadastroFiscal = {
  id: P,
  nome: "Pessoa fictícia",
  documento: "52998224725",
  papeis: ["cliente"],
  emails: [{ id: EMAIL, valor: "cadastro@example.invalid" }],
};
function preparar() {
  const memoria = new RegistrosMemoria();
  const repo: RepositorioRegistros = { modo: "postgres", transacao: memoria.transacao.bind(memoria) };
  const movimentos: MovimentoFiscal[] = [
    {
      id: "movimento-ficticio",
      cobrancaId: B,
      clienteId: C,
      descricao: "Serviço fictício conferido",
      natureza: "receber",
      tipo: "liquidacao",
      valorCentavos: 12500,
      data: "2026-10-21",
      origem: "provedor",
    },
  ];
  const cadastros: FonteCadastrosFiscal = {
    buscar: async (t, e) => (t === T && e === E ? [pessoa] : []),
    obter: async (t, e, id) => (t === T && e === E && id === P ? pessoa : null),
  };
  const enviar = vi.fn(async (_entrega: EntregaFiscal, _mensagem: MensagemFiscal) => ({ id: "smtp-ficticio" }));
  const provedor = {
    enviar: vi.fn(async () => ({ estado: "autorizada" as const, numero: "1234" })),
    consultar: vi.fn(async () => ({ estado: "autorizada" as const, numero: "1234" })),
    arquivos: vi.fn(async () => [
      { nome: "nota.pdf", tipo: "application/pdf" as const, base64: Buffer.from("%PDF-ficticio").toString("base64") },
      { nome: "nota.xml", tipo: "application/xml" as const, base64: Buffer.from("<NFSe/>").toString("base64") },
    ]),
  };
  const fiscal = criarModuloFiscal({
    repositorio: repo,
    producao: false,
    resolverEmpresa: async (t, s) => (t === T && s === "teste" ? { id: E, nome: "Empresa teste" } : null),
    cadastros,
    pagamentos: { listar: async () => ({ clientes: [{ id: C, nome: pessoa.nome }], movimentos }) },
    transporteEmail: { enviar, disponivel: () => true },
    nfse: {
      ambiente: "homologacao",
      tenantId: T,
      empresaId: E,
      cnpj: emitente.cnpj,
      producaoLiberada: false,
      padraoMunicipalValidado: true,
      provedor,
    },
  });
  const contexto = {
    tenantId: T,
    usuarioId: "teste",
    permissoes: new Set(["*"]),
    db: null,
    eventos: new BarramentoMemoria(),
    servicos: new RegistroServicos(),
  };
  return { fiscal, repo, movimentos, enviar, provedor, contexto, api: fiscal.router.createCaller(contexto) };
}
const entradaRecibo = () => ({
  chave: "recibo-cadastro",
  emitente,
  pagador: { nome: "Nome adulterado", documento: "11144477735" },
  valorCentavos: 12500,
  referente: "Serviço fictício",
  competencia: "2026-10",
  categoria: "outro" as const,
  destinatario: { pessoaId: P, contatoId: EMAIL, nome: "Adulterado", email: "adulterado@example.invalid" },
});

describe("Fluxo fiscal integrado", () => {
  it("não aceita origem automática forjada pelo navegador", async () => {
    const { api } = preparar();
    await expect(
      api.recibos.criar({ site: "teste", dados: { ...entradaRecibo(), origem: "portal:movimento-ficticio" } } as never),
    ).rejects.toThrow();
  });
  it("impede ativação indireta de emissão em produção por quem apenas configura recibos", async () => {
    const { fiscal, contexto } = preparar();
    fiscal.notas.config.ambiente = "producao";
    await fiscal.operacao.salvarPerfil(T, E, "administrador", { emitente, servico, nfseAutomatica: true });
    const financeiro = fiscal.router.createCaller({ ...contexto, permissoes: new Set(["fiscal.configurar"]) });
    await expect(
      financeiro.automacao.classificarServico({ site: "teste", cobrancaId: B, confirmado: true }),
    ).rejects.toThrow("produção exige permissão");
    await expect(financeiro.automacao.vincular({ site: "teste", clienteId: C, pessoaId: P })).rejects.toThrow(
      "produção exige permissão",
    );
    await expect(
      financeiro.configuracao.salvar({ site: "teste", dados: { emitente, servico, nfseAutomatica: true } }),
    ).rejects.toThrow("permissão de emissão");
  });
  it("resolve dados canônicos no servidor e enfileira somente após confirmação", async () => {
    const { api, fiscal, enviar } = preparar();
    const r = await api.recibos.criar({ site: "teste", dados: entradaRecibo() });
    expect(r.pagador.nome).toBe(pessoa.nome);
    expect(r.destinatario?.email).toBe(pessoa.emails[0]!.valor);
    expect(await fiscal.saida.listar(T, E)).toHaveLength(0);
    await api.recibos.confirmar({ site: "teste", id: r.id, pagoEm: "2026-10-21", comprovante: "COMPROVANTE-FICTICIO" });
    expect(await fiscal.saida.listar(T, E)).toHaveLength(1);
    await fiscal.rodar(T, E);
    expect(enviar).toHaveBeenCalledTimes(1);
    expect(enviar.mock.calls[0]?.[1]).toBeDefined();
  });
  it("rejeita contato alheio e isola cadastros e configuração por permissão", async () => {
    const { api, fiscal, contexto } = preparar();
    await expect(
      api.recibos.criar({
        site: "teste",
        dados: {
          ...entradaRecibo(),
          destinatario: { pessoaId: P, nome: pessoa.nome, contatoId: "00000000-0000-4000-8000-000000000099" },
        },
      }),
    ).rejects.toThrow("não pertence");
    const leitor = fiscal.router.createCaller({ ...contexto, permissoes: new Set(["fiscal.ler"]) });
    await expect(leitor.cadastros.buscar({ site: "teste", termo: "Pessoa" })).rejects.toThrow("pessoas.ler");
    await expect(leitor.configuracao.salvar({ site: "teste", dados: { emitente } })).rejects.toThrow(
      "fiscal.configurar",
    );
    const outro = fiscal.router.createCaller({ ...contexto, tenantId: "00000000-0000-4000-8000-000000000002" });
    await expect(outro.resumo({ site: "teste" })).rejects.toThrow("Empresa não disponível");
  });
  it("retoma liquidação concorrente sem duplicar recibo nem entrega e não nota aluguel automaticamente", async () => {
    const { fiscal, provedor } = preparar();
    await fiscal.operacao.salvarPerfil(T, E, "teste", {
      emitente,
      servico,
      recibosAutomaticos: true,
      nfseAutomatica: true,
      automatizarDesde: "2026-10-01",
    });
    await fiscal.operacao.vincularPortal(T, E, "teste", C, P);
    await Promise.all([fiscal.operacao.sincronizar(T, E), fiscal.operacao.sincronizar(T, E)]);
    expect(await fiscal.recibos.listar(T, E)).toHaveLength(1);
    expect(await fiscal.saida.listar(T, E)).toHaveLength(1);
    expect(await fiscal.notas.listar(T, E)).toHaveLength(0);
    await fiscal.operacao.classificarServico(T, E, "teste", B, true);
    await fiscal.operacao.sincronizar(T, E);
    await fiscal.operacao.sincronizar(T, E);
    expect(await fiscal.notas.listar(T, E)).toHaveLength(1);
    expect(provedor.enviar).toHaveBeenCalledTimes(1);
    expect(await fiscal.saida.listar(T, E)).toHaveLength(2);
  });
  it("bloqueia entrega de recibo após estorno e não emite nota nova", async () => {
    const { fiscal, movimentos, enviar } = preparar();
    await fiscal.operacao.salvarPerfil(T, E, "teste", {
      emitente,
      recibosAutomaticos: true,
      automatizarDesde: "2026-10-01",
    });
    await fiscal.operacao.vincularPortal(T, E, "teste", C, P);
    await fiscal.operacao.sincronizar(T, E);
    movimentos.push({ ...movimentos[0]!, id: "estorno-ficticio", tipo: "estorno" });
    const r = await fiscal.rodar(T, E);
    expect(r.pendencias.join()).toContain("estorno");
    expect(enviar).not.toHaveBeenCalled();
    expect((await fiscal.saida.listar(T, E))[0]!.estado).toBe("bloqueado");
  });
  it("guarda PDF adicional com destinatário canônico e impede download em outro tenant", async () => {
    const { api, fiscal } = preparar();
    const id = await api.documentos.anexar({
      site: "teste",
      dados: {
        pessoaId: P,
        contatoId: EMAIL,
        nome: "declaracao.pdf",
        assunto: "Declaração fictícia",
        descricao: "Documento de teste",
        categoria: "declaracao",
        base64: Buffer.from("%PDF-ficticio").toString("base64"),
      },
    });
    expect((await api.documentos.baixar({ site: "teste", id })).nome).toBe("declaracao.pdf");
    expect(await fiscal.operacao.documento("00000000-0000-4000-8000-000000000002", E, id)).toBeNull();
    expect((await api.resumo({ site: "teste" })).documentos[0]).not.toHaveProperty("base64");
    await expect(
      api.documentos.anexar({
        site: "teste",
        dados: {
          pessoaId: P,
          nome: "falso.pdf",
          assunto: "Falso de teste",
          descricao: "Documento falso",
          categoria: "outro",
          base64: Buffer.from("<html>falso</html>").toString("base64"),
        },
      }),
    ).rejects.toThrow("PDF válido");
  });
  it("repasse usa comprovante de pagamento e respeita data inicial da automação", async () => {
    const { fiscal, movimentos } = preparar();
    movimentos[0]!.natureza = "repasse";
    await fiscal.operacao.salvarPerfil(T, E, "teste", {
      emitente,
      recibosAutomaticos: true,
      automatizarDesde: "2026-10-22",
    });
    await fiscal.operacao.vincularPortal(T, E, "teste", C, P);
    await fiscal.operacao.sincronizar(T, E);
    expect(await fiscal.recibos.listar(T, E)).toHaveLength(0);
    await fiscal.operacao.salvarPerfil(T, E, "teste", {
      emitente,
      recibosAutomaticos: true,
      automatizarDesde: "2026-10-01",
    });
    await fiscal.operacao.sincronizar(T, E);
    expect((await fiscal.recibos.listar(T, E))[0]!.direcao).toBe("pagamento");
  });
});

it("implantação exige configurar, resolve empresa no servidor e não emite documento", async () => {
  const { api, fiscal, contexto } = preparar();
  const dados = {
    regime: "nao_informado" as const,
    uf: "MT" as const,
    municipioIbge: "5107958",
    inscricaoEstadual: "",
    inscricaoMunicipal: "",
    certificado: "nao_verificado" as const,
    credenciamento: "nao_verificado" as const,
    csc: "nao_verificado" as const,
  };
  const leitura = fiscal.router.createCaller({ ...contexto, permissoes: new Set(["fiscal.ler"]) });
  await expect(leitura.implantacao.salvar({ site: "teste", revisao: 0, dados })).rejects.toThrow();
  await expect(api.implantacao.salvar({ site: "outro", revisao: 0, dados })).rejects.toThrow();
  await api.implantacao.salvar({ site: "teste", revisao: 0, dados });
  expect((await leitura.implantacao.obter({ site: "teste" }))?.revisao).toBe(1);
  expect((await api.resumo({ site: "teste" })).prontidao.find((x) => x.id === "nfce")?.estado).toBe("nao_implementado");
  expect(await fiscal.notas.listar(T, E)).toEqual([]);
});
