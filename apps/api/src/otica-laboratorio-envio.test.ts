import { createServer, type Server } from "node:net";
import { fakerPT_BR as faker } from "@faker-js/faker";
import { RegistrosMemoria } from "@plataforma/db";
import { criarModuloOtica, ReceitasMemoria } from "@plataforma/mod-otica";
import { BarramentoMemoria, RegistroServicos } from "@plataforma/modulo-sdk";
import fastify from "fastify";
import { afterEach, describe, expect, it } from "vitest";
import type { Sessao } from "./acesso.ts";
import { criarEnvioFtp, type DestinoEnvio, registrarOticaLaboratorioEnvio } from "./otica-laboratorio-envio.ts";

const A = "00000000-0000-4000-8000-00000000000a";
const B = "00000000-0000-4000-8000-00000000000b";
const TUDO = ["otica.ler", "otica.vender", "otica.estoque", "otica.os", "otica.receita.ler", "otica.receita.gravar"];
const SEGREDO = "segredo-de-teste-com-mais-de-16";
const sessao = async (req: { headers: { authorization?: string } }): Promise<Sessao | null> => {
  const t = req.headers.authorization?.replace(/^Bearer /, "");
  if (!t) return null;
  const [tenantId, permissoes = ""] = t.split(":");
  return { tenantId: tenantId!, usuarioId: "usuario-teste", permissoes: permissoes.split(","), site: "x", expiraEm: 0 };
};
const auth = (tenant: string, perms: string[]) => ({ authorization: `Bearer ${tenant}:${perms.join(",")}` });
const olho = { esferico: -1.25, cilindrico: -0.5, eixo: 90, adicao: null, dnp: 31.5, altura: null };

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
  await registrarOticaLaboratorioEnvio(app, { sessao, otica, repositorio, segredo: SEGREDO, transportes });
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
    nome: "Laboratório Teste",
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
    chave: "venda-oma-0001",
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
    chave: "os-oma-000001",
    vendaId: venda.id,
    laboratorioId: lab.id,
    receitaId: receita.id,
    medidas: { aroHorizontalMm: 52, aroVerticalMm: 38, ponteMm: 18, diagonalMaiorMm: 55 },
  });
  return { app, lab, os, repositorio, otica };
}

describe("envio do pedido OMA ao laboratório", () => {
  let servidorFtp: Server | null = null;
  afterEach(() => {
    servidorFtp?.close();
    servidorFtp = null;
  });

  it("401 sem sessão, 403 sem permissão e laboratório de outra empresa é 404", async () => {
    const { app, lab, os } = await montar();
    expect((await app.inject({ method: "POST", url: `/api/otica/os/${os.id}/enviar-oma` })).statusCode).toBe(401);
    const semReceita = await app.inject({
      method: "POST",
      url: `/api/otica/os/${os.id}/enviar-oma`,
      headers: auth(A, ["otica.ler", "otica.os"]),
    });
    expect(semReceita.statusCode).toBe(403);
    const configB = await app.inject({
      method: "PUT",
      url: `/api/otica/laboratorios/${lab.id}/envio`,
      headers: auth(B, TUDO),
      payload: { protocolo: "ftp", endereco: "ftp.laboratorio.exemplo", aceitaSemCriptografia: true },
    });
    expect(configB.statusCode).toBe(404);
    const osB = await app.inject({ method: "POST", url: `/api/otica/os/${os.id}/enviar-oma`, headers: auth(B, TUDO) });
    expect(osB.statusCode).toBe(400);
  });

  it("OS que some da lista da empresa entre o arquivo e o envio responde 404, sem erro interno", async () => {
    const { app, os, otica } = await montar();
    otica.otica.listarOs = async () => [];
    const r = await app.inject({ method: "POST", url: `/api/otica/os/${os.id}/enviar-oma`, headers: auth(A, TUDO) });
    expect(r.statusCode).toBe(404);
    expect(r.json()).toMatchObject({ ok: false, erro: "OS não encontrada." });
  });

  it("sem configuração: só o download do arquivo, nada enviado", async () => {
    const { app, os } = await montar();
    const r = await app.inject({ method: "POST", url: `/api/otica/os/${os.id}/enviar-oma`, headers: auth(A, TUDO) });
    expect(r.statusCode).toBe(200);
    // O conteúdo (com a receita) não é ecoado: o download segue pelo procedimento com trilha de acesso.
    expect(r.json()).toMatchObject({ enviado: false, download: { procedimento: "otica.os.arquivoOma", osId: os.id } });
    expect(r.json()).not.toHaveProperty("arquivo");
    expect(r.payload).not.toContain("JOB=");
    expect(r.json().motivo).toContain("sem envio configurado");
  });

  it("HTTP: envia com o token decifrado, grava o status e não devolve a credencial", async () => {
    const chamadas: { destino: DestinoEnvio; nome: string; conteudo: string }[] = [];
    const { app, lab, os, repositorio } = await montar({
      http: async (destino, nome, conteudo) => {
        chamadas.push({ destino, nome, conteudo });
        return "Recebido pelo laboratório (HTTP 201).";
      },
    });
    const config = await app.inject({
      method: "PUT",
      url: `/api/otica/laboratorios/${lab.id}/envio`,
      headers: auth(A, TUDO),
      payload: { protocolo: "http", endereco: "https://pedidos.laboratorio.exemplo.com.br/oma", segredo: "token-x" },
    });
    expect(config.statusCode).toBe(200);
    expect(config.payload).not.toContain("token-x");
    expect(config.json().configuracao.segredoGuardado).toBe(true);
    // A credencial fica cifrada no registro.
    const guardado = await repositorio.transacao(A, (tx) => tx.listar<Record<string, unknown>>("lab_envio_config"));
    expect(JSON.stringify(guardado)).not.toContain("token-x");

    const r = await app.inject({ method: "POST", url: `/api/otica/os/${os.id}/enviar-oma`, headers: auth(A, TUDO) });
    expect(r.statusCode).toBe(200);
    expect(r.json()).toMatchObject({ enviado: true, envio: { situacao: "enviado", protocolo: "http" } });
    expect(chamadas).toHaveLength(1);
    expect(chamadas[0]?.destino.segredo).toBe("token-x");
    expect(chamadas[0]?.conteudo).toContain(`JOB=${os.protocolo}`);
    const envios = await app.inject({ method: "GET", url: `/api/otica/os/${os.id}/envios`, headers: auth(A, TUDO) });
    expect(envios.json().envios).toHaveLength(1);
    expect(JSON.stringify(envios.json())).not.toContain("SPH");
    const enviosB = await app.inject({ method: "GET", url: `/api/otica/os/${os.id}/envios`, headers: auth(B, TUDO) });
    expect(enviosB.json().envios).toEqual([]);
  });

  it("HTTP com endereço interno é recusado na configuração", async () => {
    const { app, lab } = await montar();
    const r = await app.inject({
      method: "PUT",
      url: `/api/otica/laboratorios/${lab.id}/envio`,
      headers: auth(A, TUDO),
      payload: { protocolo: "http", endereco: "http://169.254.169.254/latest" },
    });
    expect(r.statusCode).toBe(400);
  });

  it("FTP: grava o arquivo no servidor do laboratório (STOR passivo) e registra falha de senha", async () => {
    const recebidos: { usuario: string; senha: string; arquivo: string; conteudo: string }[] = [];
    servidorFtp = await servidorFtpDeTeste(recebidos);
    const porta = (servidorFtp.address() as { port: number }).port;
    const { app, lab, os } = await montar({ ftp: criarEnvioFtp({ permitirRedeInterna: true, timeoutMs: 5000 }) });
    const configurar = (segredo: string) =>
      app.inject({
        method: "PUT",
        url: `/api/otica/laboratorios/${lab.id}/envio`,
        headers: auth(A, TUDO),
        payload: {
          protocolo: "ftp",
          endereco: "127.0.0.1",
          porta,
          pasta: "pedidos",
          usuario: "loja",
          segredo,
          aceitaSemCriptografia: true,
        },
      });
    const configurado = await configurar("senha-certa");
    expect(configurado.statusCode).toBe(200);
    expect(configurado.json().configuracao).toMatchObject({ aceitaSemCriptografia: true });
    expect(configurado.json().configuracao.aviso).toContain("sem criptografia");
    const ok = await app.inject({ method: "POST", url: `/api/otica/os/${os.id}/enviar-oma`, headers: auth(A, TUDO) });
    expect(ok.statusCode).toBe(200);
    expect(ok.json().envio).toMatchObject({ situacao: "enviado", protocolo: "ftp" });
    expect(recebidos).toEqual([
      expect.objectContaining({ usuario: "loja", senha: "senha-certa", arquivo: `${os.protocolo}.oma` }),
    ]);
    expect(recebidos[0]?.conteudo).toContain(`JOB=${os.protocolo}`);

    await configurar("senha-errada");
    const falhou = await app.inject({
      method: "POST",
      url: `/api/otica/os/${os.id}/enviar-oma`,
      headers: auth(A, TUDO),
    });
    expect(falhou.statusCode).toBe(502);
    expect(falhou.json().envio).toMatchObject({ situacao: "falhou" });
    expect(falhou.json().envio.detalhe).toContain("recusou o usuário ou a senha");
    expect(falhou.payload).not.toContain("senha-errada");
    expect(falhou.json()).not.toHaveProperty("arquivo");
    expect(falhou.payload).not.toContain("JOB=");
    expect(falhou.json().download).toMatchObject({ procedimento: "otica.os.arquivoOma", osId: os.id });
  });

  it("FTP sem TLS só com confirmação explícita; configuração antiga sem confirmação não envia", async () => {
    const chamadas: string[] = [];
    const { app, lab, os, repositorio } = await montar({
      ftp: async (_d, nome) => {
        chamadas.push(nome);
        return "ok";
      },
    });
    const semConfirmar = await app.inject({
      method: "PUT",
      url: `/api/otica/laboratorios/${lab.id}/envio`,
      headers: auth(A, TUDO),
      payload: { protocolo: "ftp", endereco: "ftp.laboratorio.exemplo", usuario: "loja", segredo: "x" },
    });
    expect(semConfirmar.statusCode).toBe(400);
    expect(semConfirmar.json().erro).toContain("sem criptografia");
    // Registro gravado antes da regra (sem a confirmação): o envio é recusado com motivo e nada sai.
    const empresaId = "00000000-0000-4000-8000-0000000000e1";
    await repositorio.transacao(A, (tx) =>
      tx.salvar("lab_envio_config", lab.id, empresaId, {
        laboratorioId: lab.id,
        empresaId,
        protocolo: "ftp",
        endereco: "ftp.laboratorio.exemplo",
        porta: null,
        pasta: null,
        usuario: "loja",
        segredoCifrado: null,
        ativo: true,
        autor: "u",
        atualizadoEm: "2026-11-01T00:00:00Z",
      }),
    );
    const r = await app.inject({ method: "POST", url: `/api/otica/os/${os.id}/enviar-oma`, headers: auth(A, TUDO) });
    expect(r.statusCode).toBe(502);
    expect(r.json().envio.detalhe).toContain("sem criptografia");
    expect(chamadas).toEqual([]);
  });

  it("SFTP sem cliente na instalação: falha com motivo claro e status gravado", async () => {
    const { app, lab, os } = await montar();
    await app.inject({
      method: "PUT",
      url: `/api/otica/laboratorios/${lab.id}/envio`,
      headers: auth(A, TUDO),
      payload: { protocolo: "sftp", endereco: "sftp.laboratorio.exemplo", usuario: "loja", segredo: "x" },
    });
    const r = await app.inject({ method: "POST", url: `/api/otica/os/${os.id}/enviar-oma`, headers: auth(A, TUDO) });
    expect(r.statusCode).toBe(502);
    expect(r.json().envio.detalhe).toContain("SFTP não está disponível");
  });
});

/** Servidor FTP mínimo só para o teste (USER/PASS/TYPE/CWD/PASV/STOR/QUIT). */
function servidorFtpDeTeste(recebidos: { usuario: string; senha: string; arquivo: string; conteudo: string }[]) {
  return new Promise<Server>((ok) => {
    const srv = createServer((c) => {
      let usuario = "";
      let senha = "";
      let dadosSrv: Server | null = null;
      let conteudo = Promise.resolve("");
      c.write("220 pronto\r\n");
      let buf = "";
      c.on("data", async (d) => {
        buf += d.toString();
        while (buf.includes("\r\n")) {
          const i = buf.indexOf("\r\n");
          const linha = buf.slice(0, i);
          buf = buf.slice(i + 2);
          const [cmd, ...resto] = linha.split(" ");
          const arg = resto.join(" ");
          if (cmd === "USER") {
            usuario = arg;
            c.write("331 senha\r\n");
          } else if (cmd === "PASS") {
            senha = arg;
            c.write(senha === "senha-certa" ? "230 ok\r\n" : "530 negado\r\n");
          } else if (cmd === "TYPE") c.write("200 ok\r\n");
          else if (cmd === "CWD") c.write(arg === "pedidos" ? "250 ok\r\n" : "550 nao\r\n");
          else if (cmd === "PASV") {
            dadosSrv = createServer();
            conteudo = new Promise((fim) => {
              dadosSrv!.once("connection", (s) => {
                let t = "";
                s.on("data", (x) => {
                  t += x.toString();
                });
                s.on("end", () => fim(t));
              });
            });
            await new Promise<void>((r) => dadosSrv!.listen(0, "127.0.0.1", r));
            const p = (dadosSrv.address() as { port: number }).port;
            c.write(`227 Entrando (127,0,0,1,${Math.floor(p / 256)},${p % 256})\r\n`);
          } else if (cmd === "STOR") {
            c.write("150 abrindo\r\n");
            const texto = await conteudo;
            recebidos.push({ usuario, senha, arquivo: arg, conteudo: texto });
            dadosSrv?.close();
            c.write("226 gravado\r\n");
          } else if (cmd === "QUIT") c.end("221 tchau\r\n");
          else c.write("502 nao\r\n");
        }
      });
      c.on("error", () => {});
    });
    srv.listen(0, "127.0.0.1", () => ok(srv));
  });
}
