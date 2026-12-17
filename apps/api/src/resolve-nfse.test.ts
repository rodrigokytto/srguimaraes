import { fakerPT_BR } from "@faker-js/faker";
import { RegistrosMemoria } from "@plataforma/db";
import Fastify from "fastify";
import { describe, expect, it, vi } from "vitest";
import { ServicoParametrosResolve } from "./resolve-financeiro.ts";
import { type EmissorNfseResolve, type NfseEmitida, registrarNfseResolve } from "./resolve-nfse.ts";
import { ServicoResolve } from "./resolve-servidor.ts";

const TENANT = "11111111-1111-4111-8111-111111111111";
const OUTRO = "22222222-2222-4222-8222-222222222222";
const url = (p: string) => `/api/resolve/equipe/ordens/${p}/nfse`;
const cpf = () => fakerPT_BR.string.numeric(11);

async function montar(nfse?: EmissorNfseResolve) {
  const app = Fastify();
  const repositorio = new RegistrosMemoria();
  const site = async (chave: string) =>
    chave === "guimaraes"
      ? { tenantId: TENANT, empresaId: "emp-a" }
      : chave === "outra"
        ? { tenantId: OUTRO, empresaId: "emp-b" }
        : null;
  const sessao = async (cab?: string) =>
    cab === "Bearer a"
      ? { tenantId: TENANT, usuarioId: "u-a", permissoes: ["fiscal.rascunho.gravar"], site: "guimaraes", expiraEm: 0 }
      : cab === "Bearer b"
        ? { tenantId: OUTRO, usuarioId: "u-b", permissoes: ["fiscal.rascunho.gravar"], site: "outra", expiraEm: 0 }
        : null;
  const servico = new ServicoResolve({ repositorio, resolverSite: site, sessao });
  const parametros = new ServicoParametrosResolve(repositorio);
  registrarNfseResolve(app, { site, sessao, repositorio, servico, parametros, nfse });
  const o = await servico.abrirPedido({
    site: "guimaraes",
    nome: fakerPT_BR.person.fullName(),
    telefone: "65900003333",
    endereco: "Rua de Teste, 3",
    bairro: "Centro",
    servicos: [{ codigo: null, descricao: "Troca de chuveiro", quantidade: 1 }],
    consentimento: true,
  });
  const pagar = () =>
    repositorio.transacao(TENANT, async (tx) => {
      const atual = await tx.obter<object>("resolve_ordem", `emp-a:${o.protocolo}`);
      await tx.salvar("resolve_ordem", `emp-a:${o.protocolo}`, "emp-a", {
        ...atual,
        valorCombinadoCentavos: 18000,
        pagamento: { confirmadoEm: "2026-11-20T12:00:00Z", forma: "pix", autor: "asaas" },
      });
    });
  return { app, parametros, protocolo: o.protocolo, pagar };
}

const nfseParam = {
  razaoSocial: "Resolve Serviços Teste",
  cnpj: "11222333000181",
  inscricaoMunicipal: "12345",
  codigoMunicipio: "5107958",
  itemListaServico: "7.02",
  codigoTributarioMunicipio: "702",
  aliquotaIssPct: 3,
  optanteSimples: true,
};

describe("NFS-e da Resolve pelo módulo Fiscal", () => {
  it("401 sem sessão e 503 sem emissor configurado (nada de rascunho fingido)", async () => {
    const { app, protocolo } = await montar();
    expect((await app.inject({ method: "POST", url: url(protocolo), payload: {} })).statusCode).toBe(401);
    const r = await app.inject({
      method: "POST",
      url: url(protocolo),
      headers: { authorization: "Bearer a" },
      payload: { tomadorDocumento: cpf() },
    });
    expect(r.statusCode).toBe(503);
  });

  it("exige pagamento e parâmetros fiscais; isola a ordem por empresa", async () => {
    const criar = vi.fn();
    const { app, parametros, protocolo, pagar } = await montar({ criar, enviar: vi.fn(), consultar: vi.fn() });
    const corpo = { tomadorDocumento: cpf() };
    expect(
      (
        await app.inject({
          method: "POST",
          url: url(protocolo),
          headers: { authorization: "Bearer a" },
          payload: corpo,
        })
      ).statusCode,
    ).toBe(409);
    await pagar();
    const semParam = await app.inject({
      method: "POST",
      url: url(protocolo),
      headers: { authorization: "Bearer a" },
      payload: corpo,
    });
    expect(semParam.statusCode).toBe(409);
    expect(semParam.json().erro).toContain("parâmetros");
    await parametros.salvar(TENANT, "emp-a", "u-a", { nfse: nfseParam });
    const outra = await app.inject({
      method: "POST",
      url: url(protocolo),
      headers: { authorization: "Bearer b" },
      payload: corpo,
    });
    expect(outra.statusCode).toBe(404);
    expect(criar).not.toHaveBeenCalled();
  });

  it("caminho feliz: cria com chave por ordem, transmite e só mostra número autorizado pelo provedor", async () => {
    const doc = (estado: NfseEmitida["estado"], numero: string | null): NfseEmitida => ({
      id: "nfse-1",
      estado,
      numero,
      verificacao: numero ? "ABC123" : null,
      mensagem: null,
      ambiente: "homologacao",
    });
    const criar = vi.fn(async () => doc("rascunho", null));
    const enviar = vi.fn(async () => doc("processando", null));
    const consultar = vi.fn(async () => doc("autorizada", "2026000001"));
    const { app, parametros, protocolo, pagar } = await montar({ criar, enviar, consultar });
    await pagar();
    await parametros.salvar(TENANT, "emp-a", "u-a", { nfse: nfseParam });
    const r = await app.inject({
      method: "POST",
      url: url(protocolo),
      headers: { authorization: "Bearer a" },
      payload: { tomadorDocumento: cpf() },
    });
    expect(r.statusCode).toBe(200);
    expect(r.json().nfse).toMatchObject({ estado: "processando", numero: null });
    expect(criar).toHaveBeenCalledWith(
      TENANT,
      "emp-a",
      "u-a",
      expect.objectContaining({
        chave: `resolve-emp-a-${protocolo}`,
        valorCentavos: 18000,
        itemListaServico: "7.02",
        aliquotaIss: 3,
        emitente: { nome: nfseParam.razaoSocial, cnpj: nfseParam.cnpj },
      }),
    );
    const consulta = await app.inject({ url: url(protocolo), headers: { authorization: "Bearer a" } });
    expect(consulta.json().nfse).toMatchObject({ estado: "autorizada", numero: "2026000001" });
  });

  it("pendência do emissor volta com o motivo (503), sem número", async () => {
    const criar = vi.fn(async () => ({
      id: "n",
      estado: "rascunho" as const,
      numero: null,
      verificacao: null,
      mensagem: null,
      ambiente: "homologacao" as const,
    }));
    const enviar = vi.fn(async () => {
      throw new Error("Configurar o provedor fiscal e o token no cofre.");
    });
    const { app, parametros, protocolo, pagar } = await montar({ criar, enviar, consultar: vi.fn() });
    await pagar();
    await parametros.salvar(TENANT, "emp-a", "u-a", { nfse: nfseParam });
    const r = await app.inject({
      method: "POST",
      url: url(protocolo),
      headers: { authorization: "Bearer a" },
      payload: { tomadorDocumento: cpf() },
    });
    expect(r.statusCode).toBe(503);
    expect(r.json().erro).toContain("provedor fiscal");
  });
});
