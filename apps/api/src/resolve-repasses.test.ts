import { fakerPT_BR } from "@faker-js/faker";
import { RegistrosMemoria } from "@plataforma/db";
import Fastify from "fastify";
import { describe, expect, it, vi } from "vitest";
import {
  ClienteAsaasTransferenciaHttp,
  calcularRepasse,
  registrarParametrosResolve,
  ServicoParametrosResolve,
  type TransferenciaPix,
  tipoChavePix,
} from "./resolve-financeiro.ts";
import { OperacaoResolve } from "./resolve-operacao.ts";
import { ServicoResolve } from "./resolve-servidor.ts";

const TENANT = "11111111-1111-4111-8111-111111111111";
const OUTRO = "22222222-2222-4222-8222-222222222222";
const site = async (chave: string) =>
  chave === "guimaraes"
    ? { tenantId: TENANT, empresaId: "emp-a" }
    : chave === "outra"
      ? { tenantId: OUTRO, empresaId: "emp-b" }
      : null;
const sessao = async (cab?: string) =>
  cab === "Bearer a"
    ? { tenantId: TENANT, usuarioId: "u-a", permissoes: ["portal.gerenciar"], site: "guimaraes", expiraEm: 0 }
    : cab === "Bearer b"
      ? { tenantId: OUTRO, usuarioId: "u-b", permissoes: ["portal.gerenciar"], site: "outra", expiraEm: 0 }
      : null;

async function cenario(transferir?: TransferenciaPix["transferir"]) {
  const repositorio = new RegistrosMemoria();
  const parametros = new ServicoParametrosResolve(repositorio);
  const servico = new ServicoResolve({ repositorio, resolverSite: site, sessao });
  const lancar = vi.fn(async () => undefined);
  const op = new OperacaoResolve({
    repositorio,
    servico,
    resolverSite: site,
    sessao,
    lancarRazao: lancar,
    parametros: (t, e) => parametros.obter(t, e),
    transferencia: transferir ? { transferir } : undefined,
  });
  const tec = await servico.salvarTecnico(TENANT, "emp-a", {
    nome: fakerPT_BR.person.fullName(),
    telefone: "65900001111",
    categorias: ["eletrica"],
    tipo: "parceiro",
  });
  const o = await servico.abrirPedido({
    site: "guimaraes",
    nome: fakerPT_BR.person.fullName(),
    telefone: "65900002222",
    endereco: "Rua de Teste, 2",
    bairro: "Centro",
    servicos: [{ codigo: null, descricao: "Troca de tomada", quantidade: 1 }],
    consentimento: true,
  });
  await repositorio.transacao(TENANT, async (tx) => {
    const atual = await tx.obter<object>("resolve_ordem", `emp-a:${o.protocolo}`);
    await tx.salvar("resolve_ordem", `emp-a:${o.protocolo}`, "emp-a", {
      ...atual,
      status: "concluida",
      valorCombinadoCentavos: 20000,
      agendamento: { data: "2026-11-20", faixa: "manha", tecnicoId: tec.id, tecnicoNome: tec.nome, viatura: null },
      pagamento: { confirmadoEm: "2026-11-20T12:00:00Z", forma: "pix", autor: "asaas" },
    });
  });
  return { op, parametros, protocolo: o.protocolo, tecnicoId: tec.id, lancar };
}

describe("Parâmetros e repasses da Resolve", () => {
  it("cálculo usa só o que foi gravado: sem parâmetro e sem percentual, não há valor", () => {
    expect(calcularRepasse(20000, null, null)).toBeNull();
    expect(calcularRepasse(20000, null, { taxaPlataformaPct: 25, issRetidoPct: 2 })).toEqual({
      percentual: 75,
      brutoCentavos: 15000,
      issRetidoCentavos: 300,
      liquidoCentavos: 14700,
    });
    expect(calcularRepasse(20000, 40, { taxaPlataformaPct: 25, issRetidoPct: null })?.liquidoCentavos).toBe(8000);
  });

  it("rotas dos parâmetros: 401 sem sessão, gravação por empresa e isolamento", async () => {
    const app = Fastify();
    const parametros = new ServicoParametrosResolve(new RegistrosMemoria());
    registrarParametrosResolve(app, { site, sessao, parametros });
    expect((await app.inject({ url: "/api/resolve/equipe/parametros" })).statusCode).toBe(401);
    const put = await app.inject({
      method: "PUT",
      url: "/api/resolve/equipe/parametros",
      headers: { authorization: "Bearer a" },
      payload: { taxaPlataformaPct: 22, issRetidoPct: 3 },
    });
    expect(put.statusCode).toBe(200);
    expect(put.json().parametros).toMatchObject({ taxaPlataformaPct: 22, issRetidoPct: 3, atualizadoPor: "u-a" });
    const outra = await app.inject({ url: "/api/resolve/equipe/parametros", headers: { authorization: "Bearer b" } });
    expect(outra.json()).toMatchObject({ parametros: null });
    expect(outra.json().pendencias.length).toBe(1);
  });

  it("repasse pendente sem parâmetros; com taxa gravada, calcula líquido com ISS retido", async () => {
    const { op, parametros, protocolo } = await cenario();
    let r = await op.repasses(TENANT, "emp-a");
    expect(r.repasses[0]).toMatchObject({ protocolo, valorCentavos: null });
    expect(r.repasses[0]?.pendencia).toContain("parâmetros");
    await parametros.salvar(TENANT, "emp-a", "u-a", { taxaPlataformaPct: 25, issRetidoPct: 2 });
    r = await op.repasses(TENANT, "emp-a");
    expect(r.repasses[0]).toMatchObject({ brutoCentavos: 15000, issRetidoCentavos: 300, valorCentavos: 14700 });
  });

  it("Pix pelo Asaas: só vira pago com o aviso de concluída; falha volta para pendente; sem Asaas, 503", async () => {
    const semAsaas = await cenario();
    await semAsaas.parametros.salvar(TENANT, "emp-a", "u-a", { taxaPlataformaPct: 25, issRetidoPct: null });
    await expect(
      semAsaas.op.pagarRepasse(TENANT, "emp-a", "u-a", semAsaas.protocolo, { forma: "pix_asaas" }, "guimaraes"),
    ).rejects.toMatchObject({ status: 503 });

    const transferir = vi.fn(async () => ({ id: "tra_1", situacao: "PENDING" }));
    const { op, parametros, protocolo, tecnicoId, lancar } = await cenario(transferir);
    await parametros.salvar(TENANT, "emp-a", "u-a", { taxaPlataformaPct: 25, issRetidoPct: null });
    await expect(
      op.pagarRepasse(TENANT, "emp-a", "u-a", protocolo, { forma: "pix_asaas" }, "guimaraes"),
    ).rejects.toMatchObject({ status: 409 }); // sem chave Pix do parceiro
    await op.configRepasse(TENANT, "emp-a", { tecnicoId, percentual: 70, chavePix: "parceiro@exemplo.com.br" });
    const reg = await op.pagarRepasse(TENANT, "emp-a", "u-a", protocolo, { forma: "pix_asaas" }, "guimaraes");
    expect(reg).toMatchObject({ situacao: "solicitada", referencia: "tra_1", valorCentavos: 14000 });
    expect(transferir).toHaveBeenCalledWith(
      expect.objectContaining({ valorCentavos: 14000, referenciaExterna: `resolve-repasse:guimaraes:${protocolo}` }),
    );
    expect(lancar).not.toHaveBeenCalled();
    let r = await op.repasses(TENANT, "emp-a");
    expect(r.repasses[0]).toMatchObject({ status: "pendente", transferencia: { id: "tra_1" } });

    expect(await op.avisoTransferencia(TENANT, "emp-a", protocolo, "outra", "TRANSFER_DONE")).toBe("ignorado");
    expect(await op.avisoTransferencia(TENANT, "emp-a", protocolo, "tra_1", "TRANSFER_DONE")).toBe("pago");
    r = await op.repasses(TENANT, "emp-a");
    expect(r.repasses[0]).toMatchObject({ status: "pago" });
    expect(lancar).toHaveBeenCalledTimes(1);

    const falha = await cenario(vi.fn(async () => ({ id: "tra_2", situacao: "PENDING" })));
    await falha.parametros.salvar(TENANT, "emp-a", "u-a", { taxaPlataformaPct: 25, issRetidoPct: null });
    await falha.op.configRepasse(TENANT, "emp-a", {
      tecnicoId: falha.tecnicoId,
      percentual: 70,
      chavePix: "+5565900003333",
    });
    await falha.op.pagarRepasse(TENANT, "emp-a", "u-a", falha.protocolo, { forma: "pix_asaas" }, "guimaraes");
    expect(await falha.op.avisoTransferencia(TENANT, "emp-a", falha.protocolo, "tra_2", "TRANSFER_FAILED")).toBe(
      "falhou",
    );
    expect((await falha.op.repasses(TENANT, "emp-a")).repasses[0]).toMatchObject({
      status: "pendente",
      transferencia: null,
    });
  });

  it("cliente de transferência do Asaas: tipo da chave e chamada mockada", async () => {
    expect(tipoChavePix("parceiro@exemplo.com.br")).toBe("EMAIL");
    expect(tipoChavePix("+55 (65) 90000-3333")).toBe("PHONE");
    expect(tipoChavePix("123e4567-e89b-42d3-a456-426614174000")).toBe("EVP");
    expect(tipoChavePix("abc")).toBeNull();
    const requisitar = vi.fn(async () => new Response(JSON.stringify({ id: "tra_9", status: "PENDING" })));
    const c = new ClienteAsaasTransferenciaHttp("chave-de-teste", true, requisitar as unknown as typeof fetch);
    const r = await c.transferir({
      valorCentavos: 1234,
      chavePix: "parceiro@exemplo.com.br",
      descricao: "Repasse",
      referenciaExterna: "resolve-repasse:guimaraes:RES-2026-000001",
    });
    expect(r).toEqual({ id: "tra_9", situacao: "PENDING" });
    const [u, init] = requisitar.mock.calls[0] as unknown as [string, RequestInit];
    expect(u).toBe("https://sandbox.asaas.com/v3/transfers");
    expect(JSON.parse(String(init.body))).toMatchObject({ value: 12.34, pixAddressKeyType: "EMAIL" });
  });
});
