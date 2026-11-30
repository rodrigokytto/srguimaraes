import { randomBytes } from "node:crypto";
import { fakerPT_BR as faker } from "@faker-js/faker";
import { RegistrosMemoria } from "@plataforma/db";
import { criarModuloOtica, ReceitasMemoria } from "@plataforma/mod-otica";
import { BarramentoMemoria, RegistroServicos } from "@plataforma/modulo-sdk";
import fastify from "fastify";
import { describe, expect, it, vi } from "vitest";
import type { Sessao } from "./acesso.ts";
import { registrarOticaLaboratorioEnvio } from "./otica-laboratorio-envio.ts";
import { type ConectarSftp, type ConexaoSftp, criarEnvioSftp, fingerprintSha256 } from "./otica-laboratorio-sftp.ts";

const A = "00000000-0000-4000-8000-00000000000a";
const B = "00000000-0000-4000-8000-00000000000b";
const TUDO = ["otica.ler", "otica.vender", "otica.estoque", "otica.os", "otica.receita.ler", "otica.receita.gravar"];
const sessao = async (req: { headers: { authorization?: string } }): Promise<Sessao | null> => {
  const t = req.headers.authorization?.replace(/^Bearer /, "");
  if (!t) return null;
  const [tenantId, permissoes = ""] = t.split(":");
  return { tenantId: tenantId!, usuarioId: "usuario-teste", permissoes: permissoes.split(","), site: "x", expiraEm: 0 };
};
const auth = (tenant: string, perms: string[]) => ({ authorization: `Bearer ${tenant}:${perms.join(",")}` });
const olho = { esferico: -1.25, cilindrico: -0.5, eixo: 90, adicao: null, dnp: 31.5, altura: null };

/** Servidor SFTP falso: apresenta a chave do host, confere a credencial e guarda o que foi gravado. */
function servidorSftpFalso(opcoes: { senha?: string; ignorarVerificador?: boolean } = {}) {
  const chaveHost = randomBytes(51);
  const gravados: { caminho: string; dados: string; conexao: ConexaoSftp }[] = [];
  const conectar: ConectarSftp = async (c, verificarHost) => {
    if (!opcoes.ignorarVerificador && !verificarHost(chaveHost)) throw new Error("Host denied (verification failed)");
    if (opcoes.senha !== undefined && !c.chavePrivada && c.senha !== opcoes.senha)
      throw new Error("All configured authentication methods failed");
    return {
      gravar: async (caminho, dados) => {
        gravados.push({ caminho, dados: dados.toString("utf8"), conexao: c });
      },
      encerrar: () => {},
    };
  };
  return { conectar, gravados, fingerprint: fingerprintSha256(chaveHost) };
}

async function montar(transportes: Parameters<typeof registrarOticaLaboratorioEnvio>[1]["transportes"] = {}) {
  const otica = criarModuloOtica({
    repositorio: new RegistrosMemoria(),
    receitas: new ReceitasMemoria(),
    resolverEmpresa: async (t) => ({
      id: t === A ? "00000000-0000-4000-8000-0000000000e1" : "00000000-0000-4000-8000-0000000000e2",
      nome: "Óticas",
    }),
    agora: () => new Date("2026-11-20T15:00:00Z"),
  });
  const repositorio = new RegistrosMemoria();
  const app = fastify();
  await registrarOticaLaboratorioEnvio(app, {
    sessao,
    otica,
    repositorio,
    segredo: "segredo-de-teste-com-mais-de-16",
    transportes,
  });
  const op = otica.router.createCaller({
    tenantId: A,
    usuarioId: "usuario-teste",
    permissoes: new Set(TUDO),
    db: null,
    eventos: new BarramentoMemoria(),
    servicos: new RegistroServicos(),
  });
  const loja = await op.lojas.salvar({ codigo: "OT-01", nome: "Loja", cidade: "Cuiabá" });
  const lab = await op.laboratorios.salvar({
    nome: "Laboratório SFTP",
    prazoMonofocalDias: 3,
    prazoMultifocalDias: 5,
    aceitaOma: true,
  });
  const lente = await op.produtos.salvar({
    codigo: "LEN-1",
    descricao: "Lente monofocal",
    marca: "Teste",
    tipo: "lente",
    categoria: "monofocal",
    precoVendaCentavos: 30000,
    custoCentavos: 10000,
  });
  await op.estoque.movimentar({
    lojaId: loja.id,
    produtoId: lente.id,
    tipo: "entrada",
    quantidade: 4,
    referencia: "NF 1",
  });
  const pessoaId = faker.string.uuid();
  const venda = await op.vendas.registrar({
    chave: "venda-sftp-0001",
    lojaId: loja.id,
    pessoaId,
    itens: [{ produtoId: lente.id, quantidade: 2 }],
    formaPagamento: "pix",
  });
  const receita = await op.receitas.gravar({
    pessoaId,
    lojaId: loja.id,
    dataExame: "2026-11-01",
    profissional: { nome: "Profissional Sintético", registro: "CRM-MT 0000" },
    olhoDireito: olho,
    olhoEsquerdo: olho,
  });
  const os = await op.os.abrir({
    chave: "os-sftp-000001",
    vendaId: venda.id,
    laboratorioId: lab.id,
    receitaId: receita.id,
    medidas: { aroHorizontalMm: 52, aroVerticalMm: 38, ponteMm: 18, diagonalMaiorMm: 55 },
  });
  return { app, lab, os, repositorio };
}

const CHAVE_PEM = "-----BEGIN OPENSSH PRIVATE KEY-----\nchave-sintetica-de-teste\n-----END OPENSSH PRIVATE KEY-----";

describe("transporte SFTP do OMA", () => {
  const destino = (fingerprint: string) => ({
    protocolo: "sftp" as const,
    endereco: "127.0.0.1",
    porta: 2222,
    pasta: "entrada/",
    usuario: "loja",
    segredo: "senha-sftp",
    chavePrivada: null,
    fingerprintHost: fingerprint,
  });

  it("grava na pasta quando a chave do servidor confere", async () => {
    const srv = servidorSftpFalso({ senha: "senha-sftp" });
    const enviar = criarEnvioSftp({ conectar: srv.conectar, permitirRedeInterna: true });
    const r = await enviar(destino(srv.fingerprint), "OS-1.oma", "JOB=OS-1");
    expect(r).toContain("chave do servidor conferida");
    expect(srv.gravados).toEqual([expect.objectContaining({ caminho: "entrada/OS-1.oma", dados: "JOB=OS-1" })]);
    expect(srv.gravados[0]?.conexao).toMatchObject({ host: "127.0.0.1", porta: 2222, usuario: "loja" });
  });

  it("fingerprint errado: recusa e não grava nada", async () => {
    const srv = servidorSftpFalso();
    const outro = fingerprintSha256(randomBytes(51));
    const enviar = criarEnvioSftp({ conectar: srv.conectar, permitirRedeInterna: true });
    await expect(enviar(destino(outro), "OS-1.oma", "JOB=OS-1")).rejects.toThrow(/não confere com o fingerprint/);
    expect(srv.gravados).toEqual([]);
  });

  it("cliente que não confere a chave do host não recebe o arquivo", async () => {
    const srv = servidorSftpFalso({ ignorarVerificador: true });
    const enviar = criarEnvioSftp({ conectar: srv.conectar, permitirRedeInterna: true });
    await expect(enviar(destino(srv.fingerprint), "OS-1.oma", "JOB=OS-1")).rejects.toThrow(/não confere/);
    expect(srv.gravados).toEqual([]);
  });

  it("sem fingerprint cadastrado não conecta", async () => {
    const conectar = vi.fn<ConectarSftp>();
    const enviar = criarEnvioSftp({ conectar, permitirRedeInterna: true });
    await expect(enviar(destino(""), "OS-1.oma", "x")).rejects.toThrow(/fingerprint/);
    expect(conectar).not.toHaveBeenCalled();
  });
});

describe("rotas de envio OMA por SFTP", () => {
  it("configura com chave privada cifrada, envia com a chave conferida e grava o status sem a receita", async () => {
    const srv = servidorSftpFalso();
    const { app, lab, os, repositorio } = await montar({
      sftp: criarEnvioSftp({ conectar: srv.conectar, permitirRedeInterna: true }),
    });
    const log = vi.spyOn(console, "log");
    const config = await app.inject({
      method: "PUT",
      url: `/api/otica/laboratorios/${lab.id}/envio`,
      headers: auth(A, TUDO),
      payload: {
        protocolo: "sftp",
        endereco: "sftp.laboratorio.exemplo",
        porta: 2222,
        pasta: "pedidos",
        usuario: "loja",
        chavePrivada: CHAVE_PEM,
        fingerprintHost: srv.fingerprint,
      },
    });
    expect(config.statusCode).toBe(200);
    expect(config.json().configuracao).toMatchObject({
      protocolo: "sftp",
      fingerprintHost: srv.fingerprint,
      chavePrivadaGuardada: true,
    });
    expect(config.payload).not.toContain("chave-sintetica-de-teste");
    const guardado = await repositorio.transacao(A, (tx) => tx.listar<Record<string, unknown>>("lab_envio_config"));
    expect(JSON.stringify(guardado)).not.toContain("chave-sintetica-de-teste");

    const r = await app.inject({ method: "POST", url: `/api/otica/os/${os.id}/enviar-oma`, headers: auth(A, TUDO) });
    expect(r.statusCode).toBe(200);
    expect(r.json()).toMatchObject({ enviado: true, envio: { situacao: "enviado", protocolo: "sftp" } });
    expect(srv.gravados).toHaveLength(1);
    expect(srv.gravados[0]?.caminho).toBe(`pedidos/${os.protocolo}.oma`);
    expect(srv.gravados[0]?.conexao.chavePrivada).toBe(CHAVE_PEM);
    expect(srv.gravados[0]?.dados).toContain(`JOB=${os.protocolo}`);
    // Nada da receita na resposta, no status gravado nem em log.
    expect(r.payload).not.toContain("JOB=");
    const envios = await app.inject({ method: "GET", url: `/api/otica/os/${os.id}/envios`, headers: auth(A, TUDO) });
    expect(JSON.stringify(envios.json())).not.toMatch(/SPH|JOB=/);
    expect(JSON.stringify(log.mock.calls)).not.toMatch(/SPH|JOB=/);
    log.mockRestore();
  });

  it("fingerprint errado: 502, envio registrado como falhou e nada gravado no servidor", async () => {
    const srv = servidorSftpFalso({ senha: "senha-sftp" });
    const { app, lab, os } = await montar({
      sftp: criarEnvioSftp({ conectar: srv.conectar, permitirRedeInterna: true }),
    });
    await app.inject({
      method: "PUT",
      url: `/api/otica/laboratorios/${lab.id}/envio`,
      headers: auth(A, TUDO),
      payload: {
        protocolo: "sftp",
        endereco: "sftp.laboratorio.exemplo",
        usuario: "loja",
        segredo: "senha-sftp",
        fingerprintHost: fingerprintSha256(randomBytes(51)),
      },
    });
    const r = await app.inject({ method: "POST", url: `/api/otica/os/${os.id}/enviar-oma`, headers: auth(A, TUDO) });
    expect(r.statusCode).toBe(502);
    expect(r.json().envio).toMatchObject({ situacao: "falhou", protocolo: "sftp" });
    expect(r.json().envio.detalhe).toContain("não confere com o fingerprint");
    expect(r.payload).not.toContain("senha-sftp");
    expect(r.json().download).toMatchObject({ procedimento: "otica.os.arquivoOma", osId: os.id });
    expect(srv.gravados).toEqual([]);
  });

  it("SFTP exige fingerprint na configuração", async () => {
    const { app, lab } = await montar();
    const r = await app.inject({
      method: "PUT",
      url: `/api/otica/laboratorios/${lab.id}/envio`,
      headers: auth(A, TUDO),
      payload: { protocolo: "sftp", endereco: "sftp.laboratorio.exemplo", usuario: "loja", segredo: "x" },
    });
    expect(r.statusCode).toBe(400);
    expect(r.json().erro).toContain("fingerprint");
  });

  it("credencial ausente: 503 honesto, status gravado e nenhuma conexão aberta", async () => {
    const conectar = vi.fn<ConectarSftp>();
    const { app, lab, os } = await montar({ sftp: criarEnvioSftp({ conectar, permitirRedeInterna: true }) });
    const config = await app.inject({
      method: "PUT",
      url: `/api/otica/laboratorios/${lab.id}/envio`,
      headers: auth(A, TUDO),
      payload: {
        protocolo: "sftp",
        endereco: "sftp.laboratorio.exemplo",
        usuario: "loja",
        fingerprintHost: fingerprintSha256(randomBytes(51)),
      },
    });
    expect(config.statusCode).toBe(200);
    const r = await app.inject({ method: "POST", url: `/api/otica/os/${os.id}/enviar-oma`, headers: auth(A, TUDO) });
    expect(r.statusCode).toBe(503);
    expect(r.json()).toMatchObject({ ok: false, enviado: false, envio: { situacao: "falhou" } });
    expect(r.json().envio.detalhe).toContain("Credencial do SFTP ausente");
    expect(conectar).not.toHaveBeenCalled();
    const envios = await app.inject({ method: "GET", url: `/api/otica/os/${os.id}/envios`, headers: auth(A, TUDO) });
    expect(envios.json().envios).toHaveLength(1);
  });

  it("configuração de outra empresa não é vista nem usada", async () => {
    const srv = servidorSftpFalso();
    const { app, lab } = await montar({ sftp: criarEnvioSftp({ conectar: srv.conectar, permitirRedeInterna: true }) });
    const r = await app.inject({
      method: "PUT",
      url: `/api/otica/laboratorios/${lab.id}/envio`,
      headers: auth(B, TUDO),
      payload: {
        protocolo: "sftp",
        endereco: "sftp.laboratorio.exemplo",
        usuario: "loja",
        chavePrivada: CHAVE_PEM,
        fingerprintHost: srv.fingerprint,
      },
    });
    expect(r.statusCode).toBe(404);
  });
});
