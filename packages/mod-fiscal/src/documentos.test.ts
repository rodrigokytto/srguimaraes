import { RegistrosMemoria, type RepositorioRegistros } from "@plataforma/db";
import { BarramentoMemoria, RegistroServicos } from "@plataforma/modulo-sdk";
import { describe, expect, it, vi } from "vitest";
import { type ConfigNfse, type ProvedorNfse, ServicoNfse, ServicoRecibos } from "./documentos.ts";
import { FocusNfse } from "./focus.ts";
import { criarModuloFiscal } from "./index.ts";
import { gerarPdfRecibo } from "./pdf.ts";

const T = "00000000-0000-4000-8000-000000000001";
const E = "00000000-0000-4000-8000-000000000011";
const OUTRA_E = "00000000-0000-4000-8000-000000000012";
const agora = new Date("2026-10-21T14:00:00Z");
const emitente = { nome: "Emitente fictício de teste", cnpj: "11222333000181" };
const recibo = (chave = "recibo-001") => ({
  chave,
  emitente,
  pagador: { nome: "Pessoa fictícia de teste", documento: "00000001244" },
  valorCentavos: 125050,
  referente: "Serviço fictício para teste automatizado",
  competencia: "2026-10",
  categoria: "comissao" as const,
});
const nota = () => ({
  chave: "nota-0001",
  emitente,
  inscricaoMunicipal: "123",
  codigoMunicipio: "5107958",
  tomador: { nome: "Pessoa fictícia", documento: "00000001244" },
  discriminacao: "Serviço fictício de teste",
  valorCentavos: 10000,
  itemListaServico: "10.05",
  codigoTributarioMunicipio: "codigo-contabilidade",
  aliquotaIss: 2,
  issRetido: false,
  optanteSimples: false,
  naturezaOperacao: 1,
  dataEmissao: agora.toISOString(),
});
function mockPersistente(): RepositorioRegistros {
  const memoria = new RegistrosMemoria();
  return { modo: "postgres", transacao: memoria.transacao.bind(memoria) };
}
function config(provedor: ProvedorNfse): ConfigNfse {
  return {
    ambiente: "homologacao",
    tenantId: T,
    empresaId: E,
    cnpj: emitente.cnpj,
    provedor,
    producaoLiberada: false,
    padraoMunicipalValidado: true,
  };
}
describe("Recibos auditáveis", () => {
  it("cria rascunho idempotente e rejeita alteração pela mesma chave", async () => {
    const s = new ServicoRecibos(new RegistrosMemoria(), false, () => agora);
    const a = await s.criar(T, E, "teste", recibo());
    expect((await s.criar(T, E, "teste", recibo())).id).toBe(a.id);
    await expect(s.criar(T, E, "teste", { ...recibo(), valorCentavos: 1 })).rejects.toThrow("outro documento");
  });
  it("reserva numeração única em confirmações concorrentes e não repete a quitação", async () => {
    const s = new ServicoRecibos(new RegistrosMemoria(), false, () => agora);
    const docs = await Promise.all(
      Array.from({ length: 8 }, (_, i) => s.criar(T, E, "teste", recibo(`recibo-${i}000`))),
    );
    const p = { pagoEm: "2026-10-21", comprovante: "COMPROVANTE-FICTICIO" };
    const confirmados = await Promise.all(docs.map((r) => s.confirmar(T, E, "teste", r.id, p)));
    expect(new Set(confirmados.map((r) => r.numero)).size).toBe(8);
    expect((await s.confirmar(T, E, "teste", docs[0]!.id, p)).numero).toBe(confirmados[0]!.numero);
    await expect(s.confirmar(T, E, "teste", docs[0]!.id, { ...p, comprovante: "OUTRO-COMPROVANTE" })).rejects.toThrow(
      "outro pagamento",
    );
  });
  it("não permite confirmar no ambiente publicado com armazenamento volátil", async () => {
    const s = new ServicoRecibos(new RegistrosMemoria(), true, () => agora);
    const r = await s.criar(T, E, "teste", recibo());
    await expect(
      s.confirmar(T, E, "teste", r.id, { pagoEm: "2026-10-21", comprovante: "COMPROVANTE" }),
    ).rejects.toThrow("banco persistente");
  });
  it("valida pagamento futuro e mantém número e histórico após cancelar", async () => {
    const s = new ServicoRecibos(new RegistrosMemoria(), false, () => agora);
    const r = await s.criar(T, E, "teste", recibo());
    await expect(
      s.confirmar(T, E, "teste", r.id, { pagoEm: "2026-10-22", comprovante: "COMPROVANTE" }),
    ).rejects.toThrow("futuro");
    const confirmado = await s.confirmar(T, E, "teste", r.id, { pagoEm: "2026-10-21", comprovante: "COMPROVANTE" });
    const cancelado = await s.cancelar(T, E, "teste", r.id, "Cancelamento fictício em teste");
    expect(cancelado.numero).toBe(confirmado.numero);
    expect(cancelado.hash).toBe(confirmado.hash);
    expect(cancelado.historico).toHaveLength(3);
    await expect(
      s.confirmar(T, E, "teste", r.id, { pagoEm: "2026-10-21", comprovante: "COMPROVANTE" }),
    ).rejects.toThrow("cancelado");
  });
  it("não deixa ler ou confirmar documento de outra empresa", async () => {
    const s = new ServicoRecibos(new RegistrosMemoria(), false, () => agora);
    const r = await s.criar(T, E, "teste", recibo());
    expect(await s.obter(T, OUTRA_E, r.id)).toBeNull();
    await expect(
      s.confirmar(T, OUTRA_E, "teste", r.id, { pagoEm: "2026-10-21", comprovante: "COMPROVANTE" }),
    ).rejects.toThrow("não encontrado");
  });
  it("rejeita valores fracionários em centavos e documentos inválidos", async () => {
    const s = new ServicoRecibos(new RegistrosMemoria(), false, () => agora);
    await expect(s.criar(T, E, "teste", { ...recibo(), valorCentavos: 1.1 })).rejects.toThrow();
    await expect(
      s.criar(T, E, "teste", { ...recibo(), emitente: { ...emitente, cnpj: "00000000000000" } }),
    ).rejects.toThrow();
  });
  it("gera um PDF válido com múltiplas páginas quando necessário", async () => {
    const s = new ServicoRecibos(new RegistrosMemoria(), false, () => agora);
    const r = await s.criar(T, E, "teste", { ...recibo(), referente: "Referência fictícia de teste. ".repeat(95) });
    const pdf = Buffer.from(await gerarPdfRecibo(r)).toString("latin1");
    expect(pdf.startsWith("%PDF-")).toBe(true);
    expect((pdf.match(/\/Type \/Page\b/g) ?? []).length).toBeGreaterThan(1);
  });
});
describe("NFS-e com referência idempotente", () => {
  it("bloqueia envio sem configuração e nunca simula autorização", async () => {
    const provedor = { enviar: vi.fn(), consultar: vi.fn() };
    const s = new ServicoNfse(new RegistrosMemoria(), { ...config(provedor), provedor: undefined }, () => agora);
    const n = await s.criar(T, E, "teste", nota());
    await expect(s.enviar(T, E, "teste", n.id)).rejects.toThrow("banco persistente");
    expect(provedor.enviar).not.toHaveBeenCalled();
    expect((await s.listar(T, E))[0]!.estado).toBe("rascunho");
  });
  it("envia uma vez, consulta a mesma referência e exige número para autorizar", async () => {
    const provedor: ProvedorNfse = {
      enviar: vi.fn(async () => ({ estado: "processando" as const })),
      consultar: vi.fn(async () => ({ estado: "autorizada" as const, numero: "123" })),
    };
    const s = new ServicoNfse(mockPersistente(), config(provedor), () => agora);
    const n = await s.criar(T, E, "teste", nota());
    expect((await s.enviar(T, E, "teste", n.id)).estado).toBe("processando");
    await expect(s.enviar(T, E, "teste", n.id)).rejects.toThrow("já enviado");
    expect((await s.consultar(T, E, "teste", n.id)).numero).toBe("123");
    expect(provedor.enviar).toHaveBeenCalledTimes(1);
    expect(provedor.consultar).toHaveBeenCalledWith(n.id);
  });
  it("timeout vira estado incerto e impede reenvio automático", async () => {
    const provedor: ProvedorNfse = {
      enviar: vi.fn(async () => {
        throw new Error("timeout");
      }),
      consultar: vi.fn(async () => ({ estado: "autorizada" as const })),
    };
    const s = new ServicoNfse(mockPersistente(), config(provedor), () => agora);
    const n = await s.criar(T, E, "teste", nota());
    expect((await s.enviar(T, E, "teste", n.id)).estado).toBe("incerta");
    await expect(s.enviar(T, E, "teste", n.id)).rejects.toThrow("já enviado");
    expect((await s.consultar(T, E, "teste", n.id)).estado).toBe("incerta");
  });
  it("credencial não pode transmitir documento de outro emitente", async () => {
    const provedor = { enviar: vi.fn(), consultar: vi.fn() };
    const c = config(provedor);
    c.cnpj = "outro-cnpj";
    const s = new ServicoNfse(mockPersistente(), c, () => agora);
    const n = await s.criar(T, E, "teste", nota());
    await expect(s.enviar(T, E, "teste", n.id)).rejects.toThrow("Emitente");
    expect(provedor.enviar).not.toHaveBeenCalled();
  });
  it("usa host fixo de homologação, Basic e a mesma referência em envio/consulta", async () => {
    const requisitar = vi
      .fn<typeof fetch>()
      .mockResolvedValue(new Response(JSON.stringify({ status: "processando_autorizacao" }), { status: 201 }));
    const p = new FocusNfse("token-ficticio", "homologacao", requisitar);
    const s = new ServicoNfse(mockPersistente(), config(p), () => agora);
    const n = await s.criar(T, E, "teste", nota());
    await s.enviar(T, E, "teste", n.id);
    expect(requisitar.mock.calls[0]![0]).toBe(`https://homologacao.focusnfe.com.br/v2/nfse?ref=${n.id}`);
    expect(requisitar.mock.calls[0]![1]?.redirect).toBe("error");
    const dados = JSON.parse(requisitar.mock.calls[0]![1]?.body as string);
    expect(dados.servico.valor_servicos).toBe(100);
    expect(dados.prestador.cnpj).toBe(emitente.cnpj);
  });
});

it("preserva referência do atendimento no rascunho e na idempotência", async () => {
  const servico = new ServicoRecibos(new RegistrosMemoria(), false);
  const origem = { tipo: "pedido" as const, id: "00000000-0000-4000-8000-000000000099" };
  const criado = await servico.criar(T, E, "equipe", { ...recibo("origem-001"), origem });
  expect(criado.origem).toEqual(origem);
  await expect(
    servico.criar(T, E, "equipe", {
      ...recibo("origem-001"),
      origem: { ...origem, id: "00000000-0000-4000-8000-000000000098" },
    }),
  ).rejects.toThrow();
});

it("a API fiscal recusa vínculo de outra empresa antes de gravar", async () => {
  const repositorio = new RegistrosMemoria();
  const validarPedido = vi.fn(
    async (tenant: string, empresa: string, id: string) => tenant === T && empresa === E && id.endsWith("0099"),
  );
  const modulo = criarModuloFiscal({
    repositorio,
    resolverEmpresa: async () => ({ id: E, nome: "Teste" }),
    producao: false,
    nfse: { ambiente: "homologacao", producaoLiberada: false, padraoMunicipalValidado: false },
    validarPedido,
  });
  const api = modulo.router.createCaller({
    tenantId: T,
    usuarioId: "teste",
    permissoes: new Set(["fiscal.rascunho.gravar"]),
    db: null,
    eventos: new BarramentoMemoria(),
    servicos: new RegistroServicos(),
  });
  await expect(
    api.recibos.criar({
      site: "guimaraes",
      dados: { ...recibo("vinculo-001"), origem: { tipo: "pedido", id: "00000000-0000-4000-8000-000000000098" } },
    }),
  ).rejects.toThrow(/Atendimento não encontrado/);
  expect(await modulo.recibos.listar(T, E)).toEqual([]);
  const valido = await api.recibos.criar({
    site: "guimaraes",
    dados: { ...recibo("vinculo-002"), origem: { tipo: "pedido", id: "00000000-0000-4000-8000-000000000099" } },
  });
  expect(typeof valido.origem === "object" ? valido.origem.tipo : undefined).toBe("pedido");
  expect(validarPedido).toHaveBeenCalledWith(T, E, "00000000-0000-4000-8000-000000000098");
});
