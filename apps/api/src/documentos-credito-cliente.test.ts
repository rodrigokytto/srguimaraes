import { RegistrosMemoria } from "@plataforma/db";
import {
  type Antivirus,
  ArmazenamentoMemoria,
  type ExtratorDocumentos,
  ServicoDocumentos,
} from "@plataforma/mod-documentos";
import { MesaCredito, ServicoPortal } from "@plataforma/mod-portal";
import Fastify from "fastify";
import { describe, expect, it } from "vitest";
import { registrarDocumentosCreditoCliente } from "./documentos-credito-cliente.ts";
import { registrarPortal } from "./portal.ts";

const tenant = "00000000-0000-4000-8000-000000000001",
  empresa = "00000000-0000-4000-8000-000000000011",
  pessoa = "00000000-0000-4000-8000-000000000021",
  dossie = "00000000-0000-4000-8000-000000000031";
async function preparar(
  vinculo = true,
  opcoes: {
    estado?: string;
    producao?: boolean;
    membro?: boolean;
    antivirus?: Antivirus | null;
    extrator?: ExtratorDocumentos;
  } = {},
) {
  const servico = new ServicoDocumentos({
    repositorio: new RegistrosMemoria(),
    armazenamento: new ArmazenamentoMemoria(),
    antivirus:
      opcoes.antivirus === null
        ? undefined
        : (opcoes.antivirus ?? { nome: "falso", verificar: async () => ({ situacao: "limpo", motor: "falso" }) }),
    extrator: opcoes.extrator,
  });
  const app = Fastify();
  await registrarDocumentosCreditoCliente(app, {
    servico,
    producao: opcoes.producao ?? false,
    habilitado: () => true,
    sessao: async (req) =>
      req.headers.authorization === "teste"
        ? {
            tenant,
            empresa,
            clienteId: "cliente-teste",
            versao: 1,
            sessaoId: "sessao-ficticia",
            expiraEm: Date.now() + 10000,
          }
        : null,
    painel: async () => ({
      cliente: { pessoaId: vinculo ? pessoa : undefined },
      creditos: [{ id: dossie, situacao: opcoes.estado ?? "documentacao" }],
    }),
    pessoaNaEmpresa: async (t, p, e) => opcoes.membro !== false && t === tenant && p === pessoa && e === empresa,
  });
  return { app, servico };
}
const payload = {
  tipo: "rg",
  nomeArquivo: "identidade-ficticia.pdf",
  mime: "application/pdf",
  conteudoBase64: Buffer.from("%PDF-1.4\nficticio\n%%EOF").toString("base64"),
  consentimentoConferencia: true,
};
describe("documentos do cliente por dossiê", () => {
  it("exige sessão, vínculo confirmado e dossiê do próprio cliente", async () => {
    const { app } = await preparar();
    const url = `/api/cliente/credito/${dossie}/anexos`;
    expect((await app.inject({ method: "POST", url, payload })).statusCode).toBe(401);
    expect(
      (
        await app.inject({
          method: "POST",
          url: url.replace(dossie, pessoa),
          headers: { authorization: "teste" },
          payload,
        })
      ).statusCode,
    ).toBe(404);
    const sem = await preparar(false);
    expect(
      (await sem.app.inject({ method: "POST", url, headers: { authorization: "teste" }, payload })).statusCode,
    ).toBe(409);
    await app.close();
    await sem.app.close();
  });
  it("recebe no processo autorizado sem retornar campos ou chave privada e não inventa OCR", async () => {
    const { app, servico } = await preparar();
    const url = `/api/cliente/credito/${dossie}/anexos`,
      headers = { authorization: "teste" };
    const r = await app.inject({ method: "POST", url, headers, payload });
    expect(r.statusCode).toBe(200);
    expect(r.json()).toMatchObject({ leitura: "nao_configurada", documento: { tipo: "rg", estado: "verificado" } });
    expect(JSON.stringify(r.json())).not.toContain("chave");
    expect(JSON.stringify(r.json())).not.toContain("campos");
    const docs = await servico.listar(tenant, { pessoaId: pessoa, processoId: dossie });
    expect(docs).toHaveLength(1);
    expect(docs[0]?.empresaId).toBe(empresa);
    expect(
      (await app.inject({ method: "POST", url, headers, payload: { ...payload, pessoaId: tenant } })).statusCode,
    ).toBe(400);
    expect(
      (await app.inject({ method: "POST", url, headers, payload: { ...payload, consentimentoConferencia: false } }))
        .statusCode,
    ).toBe(400);
    await app.close();
  });
});

describe("bloqueios e isolamento documental", () => {
  it("não lista documentos de outra empresa, pessoa ou processo", async () => {
    const { app, servico } = await preparar();
    const conteudo = new Uint8Array(Buffer.from(payload.conteudoBase64, "base64"));
    for (const dados of [
      { pessoaId: pessoa, empresaId: empresa, processo: { tipo: "credito" as const, id: dossie } },
      { pessoaId: tenant, empresaId: empresa, processo: { tipo: "credito" as const, id: dossie } },
      { pessoaId: pessoa, empresaId: tenant, processo: { tipo: "credito" as const, id: dossie } },
      { pessoaId: pessoa, empresaId: empresa, processo: { tipo: "venda" as const, id: dossie } },
    ])
      await servico.enviar(
        tenant,
        "equipe-ficticia",
        { ...dados, tipo: "rg", nomeArquivo: "ficticio.pdf", mime: "application/pdf" },
        conteudo,
      );
    const r = await app.inject({
      method: "GET",
      url: `/api/cliente/credito/${dossie}/anexos`,
      headers: { authorization: "teste" },
    });
    expect(r.statusCode).toBe(200);
    expect(r.headers["cache-control"]).toBe("no-store");
    expect(r.json().documentos).toHaveLength(1);
    expect(Object.keys(r.json().documentos[0]).sort()).toEqual(["estado", "id", "motivo", "tipo"]);
    await app.close();
  });
  it("recusa arquivos vazios, conteúdo divergente e caminhos de arquivo", async () => {
    const { app } = await preparar();
    for (const dados of [
      { ...payload, conteudoBase64: "" },
      { ...payload, mime: "image/png" },
      { ...payload, nomeArquivo: "../../ficticio.pdf" },
    ]) {
      const r = await app.inject({
        method: "POST",
        url: `/api/cliente/credito/${dossie}/anexos`,
        headers: { authorization: "teste" },
        payload: dados,
      });
      expect(r.statusCode).toBe(400);
    }
    await app.close();
  });
});

describe("estados, armazenamento e conferência assistida", () => {
  it("bloqueia envios fora da documentação, conserva consulta e exige bucket privado em produção", async () => {
    for (const estado of ["cancelada", "aprovada_internamente", "recusada_internamente"]) {
      const { app } = await preparar(true, { estado });
      const op = { url: `/api/cliente/credito/${dossie}/anexos`, headers: { authorization: "teste" } };
      const lista = await app.inject({ ...op, method: "GET" });
      expect(lista.statusCode).toBe(200);
      expect(lista.json().envioLiberado).toBe(false);
      expect((await app.inject({ ...op, method: "POST", payload })).statusCode).toBe(409);
      await app.close();
    }
    const prod = await preparar(true, { producao: true });
    expect(
      (
        await prod.app.inject({
          method: "POST",
          url: `/api/cliente/credito/${dossie}/anexos`,
          headers: { authorization: "teste" },
          payload,
        })
      ).statusCode,
    ).toBe(503);
    await prod.app.close();
    const outro = await preparar(true, { membro: false });
    expect(
      (
        await outro.app.inject({
          method: "GET",
          url: `/api/cliente/credito/${dossie}/anexos`,
          headers: { authorization: "teste" },
        })
      ).statusCode,
    ).toBe(409);
    await outro.app.close();
  });
  it("não extrai arquivo sem antivírus e mantém a falha da leitura como pendência", async () => {
    let chamadas = 0;
    const extrator: ExtratorDocumentos = {
      nome: "falso",
      extrair: async () => {
        chamadas++;
        throw Error("conteúdo privado fictício");
      },
    };
    const sem = await preparar(true, { antivirus: null, extrator });
    const op = {
      method: "POST" as const,
      url: `/api/cliente/credito/${dossie}/anexos`,
      headers: { authorization: "teste" },
      payload,
    };
    const r = await sem.app.inject(op);
    expect(r.json()).toMatchObject({ leitura: "pendente", documento: { estado: "recebido" } });
    expect(chamadas).toBe(0);
    await sem.app.close();
    const falha = await preparar(true, { extrator });
    const r2 = await falha.app.inject(op);
    expect(r2.statusCode).toBe(200);
    expect(r2.json().leitura).toBe("falha");
    expect(r2.body).not.toContain("conteúdo privado");
    expect(chamadas).toBe(1);
    expect(await falha.servico.listar(tenant, { pessoaId: pessoa, processoId: dossie })).toHaveLength(1);
    await falha.app.close();
  });
  it("extrai uma vez, preserva campos só na revisão interna e distingue conteúdo vazio", async () => {
    let chamadas = 0;
    const { app } = await preparar(true, {
      extrator: {
        nome: "falso",
        extrair: async () => {
          chamadas++;
          return {
            classificacao: "documento",
            campos: [
              {
                nome: "nome",
                valor: "Pessoa Fictícia",
                confianca: 0.9,
                fonte: { pagina: 1, trecho: "Pessoa Fictícia" },
              },
            ],
          };
        },
      },
    });
    const op = {
      method: "POST" as const,
      url: `/api/cliente/credito/${dossie}/anexos`,
      headers: { authorization: "teste" },
      payload,
    };
    const r = await app.inject(op);
    expect(r.json()).toMatchObject({ leitura: "aguardando_revisao", documento: { estado: "extraido" } });
    expect(r.body).not.toContain("Pessoa Fictícia");
    expect((await app.inject(op)).json().leitura).toBe("ja_recebido");
    expect(chamadas).toBe(1);
    await app.close();
    const vazio = await preparar(true, {
      extrator: { nome: "falso", extrair: async () => ({ classificacao: "documento", campos: [] }) },
    });
    expect((await vazio.app.inject(op)).json().leitura).toBe("sem_campos");
    await vazio.app.close();
  });
});

describe("integração com a sessão real do portal", () => {
  it("aplica CSRF, exige permissão interna e revoga o acesso do cliente", async () => {
    const portal = new ServicoPortal(new RegistrosMemoria(), false);
    const servico = new ServicoDocumentos({
      repositorio: new RegistrosMemoria(),
      armazenamento: new ArmazenamentoMemoria(),
    });
    const e = { tenant, empresa, ator: "equipe-ficticia" };
    const c = await portal.convidar(e, {
      nome: "Pessoa Fictícia Sessão",
      login: "ficticio-sessao",
      papel: "comprador",
      pessoaId: pessoa,
    });
    await portal.ativar(tenant, empresa, c.codigo, "Senha-ficticia-longa-2026");
    const mesa = new MesaCredito(portal.repositorio, false);
    const d = await mesa.criar(e, {
      clienteId: c.cliente.id,
      produto: "imobiliario",
      referencia: "Operação fictícia",
      responsavel: "Equipe fictícia",
      prazo: "2026-12-20",
      valorBemCentavos: 30000000,
      entradaCentavos: 6000000,
      rendaCentavos: 1000000,
      compromissosCentavos: 0,
      limiteComprometimento: 30,
    });
    const app = Fastify();
    await registrarPortal(app, {
      portal,
      producao: false,
      habilitado: () => true,
      resolverSite: async (s) => (s === "guimaraes" ? { tenantId: tenant, empresaId: empresa, chave: s } : null),
      sessaoEquipe: async (h) =>
        h === "Bearer equipe" || h === "Bearer sem-documentos"
          ? {
              tenantId: tenant,
              site: "guimaraes",
              usuarioId: "equipe-ficticia",
              permissoes: ["portal.financeiro", ...(h === "Bearer equipe" ? ["documentos.ler"] : [])],
              expiraEm: Date.now() + 10000,
            }
          : null,
      documentosCredito: { servico, habilitado: () => true, pessoaNaEmpresa: async () => true },
    });
    const acesso = await app.inject({
      method: "POST",
      url: "/api/cliente/entrar",
      headers: { "x-portal-request": "1" },
      payload: { site: "guimaraes", login: "ficticio-sessao", senha: "Senha-ficticia-longa-2026" },
    });
    expect(acesso.statusCode).toBe(200);
    const cookie = String(acesso.headers["set-cookie"]).split(";")[0]!;
    const url = `/api/cliente/credito/${d.id}/anexos`;
    expect((await app.inject({ method: "POST", url, headers: { cookie }, payload })).statusCode).toBe(403);
    expect(
      (
        await app.inject({
          method: "POST",
          url,
          headers: { cookie, "x-portal-request": "1", origin: "https://outro.exemplo" },
          payload,
        })
      ).statusCode,
    ).toBe(403);
    expect(
      (await app.inject({ method: "POST", url, headers: { cookie, "x-portal-request": "1" }, payload })).statusCode,
    ).toBe(200);
    const equipeUrl = `/api/gestao-portal/credito/${d.id}/anexos?site=guimaraes`;
    expect(
      (await app.inject({ method: "GET", url: equipeUrl, headers: { authorization: "Bearer sem-documentos" } }))
        .statusCode,
    ).toBe(403);
    const revisao = await app.inject({ method: "GET", url: equipeUrl, headers: { authorization: "Bearer equipe" } });
    expect(revisao.statusCode).toBe(200);
    expect(revisao.json().documentos).toHaveLength(1);
    expect(revisao.json().documentos[0].aptoUsoDecisivo).toBe(false);
    await portal.desativar(e, c.cliente.id);
    expect((await app.inject({ method: "GET", url, headers: { cookie } })).statusCode).toBe(401);
    await app.close();
  });
});

it("recusa arquivo infectado sem armazenar nem chamar a leitura assistida", async () => {
  let chamadas = 0;
  const { app, servico } = await preparar(true, {
    antivirus: {
      nome: "falso",
      verificar: async () => ({ situacao: "infectado", motor: "falso", assinatura: "virus-ficticio" }),
    },
    extrator: {
      nome: "falso",
      extrair: async () => {
        chamadas++;
        return { classificacao: "documento", campos: [] };
      },
    },
  });
  const r = await app.inject({
    method: "POST",
    url: `/api/cliente/credito/${dossie}/anexos`,
    headers: { authorization: "teste" },
    payload,
  });
  expect(r.statusCode).toBe(200);
  expect(r.json()).toMatchObject({ leitura: "recusado", documento: { estado: "rejeitado" } });
  expect(chamadas).toBe(0);
  expect((await servico.obter(tenant, r.json().documento.id)).versoes[0]?.chave).toBeNull();
  await app.close();
});
