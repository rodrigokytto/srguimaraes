import { RegistrosMemoria } from "@plataforma/db";
import { EntradaCreditoPortal } from "@plataforma/mod-credito";
import { criarPropostaCorban } from "@plataforma/mod-credito/corban";
import { type CobrancaExterna, MesaCredito, ServicoPortal } from "@plataforma/mod-portal";
import Fastify from "fastify";
import { describe, expect, it, vi } from "vitest";
import { celulaCsv, registrarPortal } from "./portal.ts";

const tenant = "00000000-0000-4000-8000-000000000001",
  empresa = "00000000-0000-4000-8000-000000000011";
const escopo = { tenant, empresa, ator: "admin" };
const senha = "Senha-ficticia-http-2026";
const cabecalhos = { "x-portal-request": "1", authorization: "Bearer equipe" };
async function preparar(emissao = false, referenciaFalha = false, creditoAtivo = false) {
  const creditoEntrada = new EntradaCreditoPortal(new RegistrosMemoria());
  let consultasReferencia = 0;
  let consultasMercado = 0;
  let emitidos = 0;
  const portal = new ServicoPortal(new RegistrosMemoria(), false);
  const app = Fastify();
  const pagamento: CobrancaExterna = {
    id: "pay_teste123",
    cliente: "cus_teste",
    valorCentavos: 10000,
    vencimento: "2026-11-01",
    situacao: "aberta",
    ambiente: "homologacao",
    boletoUrl: "https://sandbox.asaas.com/boleto/teste",
  };
  const rotinaBancaria = await registrarPortal(app, {
    portal,
    creditoIntegrado: {
      ativo: () => creditoAtivo,
      receber: (t, e, d) => creditoEntrada.receber(t, e, d),
      listar: (t, e) => creditoEntrada.listar(t, e),
      filaNativa: async () => [],
    },
    consultarMercado: async (modalidade) => {
      consultasMercado++;
      if (referenciaFalha) throw new Error("Falha externa fictícia");
      return {
        modalidade,
        descricao: "Crédito pessoal não consignado - Prefixado",
        inicio: "2026-10-01",
        fim: "2026-10-07",
        consultadaEm: "2026-10-22T12:00:00Z",
        fonte: "https://olinda.bcb.gov.br/",
        instituicoes: [],
        limiteConsulta: 500,
        aviso: "Teste",
      };
    },
    consultarReferencia: async () => {
      consultasReferencia++;
      if (referenciaFalha) throw new Error("Falha externa fictícia");
      return {
        serie: 25464,
        modalidade: "emprestimo_pessoal_nao_consignado",
        taxaMensal: 6.39,
        unidade: "percentual_ao_mes",
        periodo: "2026-08",
        consultadaEm: "2026-10-22T12:00:00Z",
        fonte: "https://api.bcb.gov.br/dados/serie/bcdata.sgs.25464/dados/ultimos/1?formato=json",
        descricao: "Referência fictícia de teste",
      };
    },
    producao: false,
    habilitado: () => true,
    resolverSite: async (s) =>
      s === "guimaraes" ? { tenantId: tenant, empresaId: empresa, chave: "guimaraes" } : null,
    sessaoEquipe: async (h) =>
      h === "Bearer equipe" || h === "Bearer consulta" || h === "Bearer financeiro"
        ? {
            tenantId: tenant,
            usuarioId: "admin",
            site: "guimaraes",
            permissoes:
              h === "Bearer equipe"
                ? ["portal.gerenciar", "portal.financeiro"]
                : h === "Bearer financeiro"
                  ? ["portal.financeiro"]
                  : ["portal.gerenciar"],
            expiraEm: Date.now() + 3600000,
          }
        : null,
    adaptador: () => ({
      consultar: async () => pagamento,
      emissor: emissao
        ? {
            emitir: async () => {
              emitidos++;
              return pagamento;
            },
            recuperar: async () => null,
          }
        : undefined,
    }),
    webhookToken: () => "webhook-ficticio-teste",
  });
  const c = await portal.convidar(escopo, {
    nome: "Cliente fictício HTTP",
    login: "cliente-http",
    papel: "locatario",
  });
  await portal.ativar(tenant, empresa, c.codigo, senha);
  const login = await app.inject({
    method: "POST",
    url: "/api/cliente/entrar",
    headers: cabecalhos,
    payload: { site: "guimaraes", login: "cliente-http", senha },
  });
  const cookie = login.headers["set-cookie"]!.toString().split(";")[0]!;
  return {
    rotinaBancaria,
    creditoEntrada,
    app,
    portal,
    c,
    cookie,
    pagamento,
    emitidos: () => emitidos,
    consultasMercado: () => consultasMercado,
    consultasReferencia: () => consultasReferencia,
  };
}
describe("HTTP do portal", () => {
  it("cliente exclui a própria conta pelo app: exige senha e EXCLUIR, apaga o cookie e não entra mais", async () => {
    const { app, cookie } = await preparar();
    try {
      const h = { ...cabecalhos, cookie };
      const semConfirmacao = await app.inject({
        method: "POST",
        url: "/api/cliente/excluir-conta",
        headers: h,
        payload: { senha },
      });
      expect(semConfirmacao.statusCode).toBe(400);
      const senhaErrada = await app.inject({
        method: "POST",
        url: "/api/cliente/excluir-conta",
        headers: h,
        payload: { senha: "senha-errada-ficticia", confirmacao: "EXCLUIR" },
      });
      expect(senhaErrada.statusCode).toBe(400);
      const ok = await app.inject({
        method: "POST",
        url: "/api/cliente/excluir-conta",
        headers: h,
        payload: { senha, confirmacao: "EXCLUIR" },
      });
      expect(ok.statusCode).toBe(200);
      expect(ok.json()).toMatchObject({ ok: true });
      expect(String(ok.headers["set-cookie"])).toContain("Max-Age=0");
      const depois = await app.inject({ method: "GET", url: "/api/cliente/resumo", headers: h });
      expect(depois.statusCode).toBe(401);
      const entrar = await app.inject({
        method: "POST",
        url: "/api/cliente/entrar",
        headers: cabecalhos,
        payload: { site: "guimaraes", login: "cliente-http", senha },
      });
      expect(entrar.statusCode).toBe(401);
    } finally {
      await app.close();
    }
  });

  it("agenda somente cobranças vinculadas de produção e evita consulta concorrente", async () => {
    const { app, portal, c, pagamento, rotinaBancaria } = await preparar();
    try {
      vi.spyOn(portal, "persistente", "get").mockReturnValue(true);
      for (const ambiente of ["homologacao", "producao"] as const) {
        const conexao = await app.inject({
          method: "POST",
          url: "/api/gestao-portal/bancos?site=guimaraes",
          headers: cabecalhos,
          payload: {
            nome: ambiente,
            instituicao: "asaas",
            ambiente,
            credencialRef: "PORTAL_BANCO_TESTE_TOKEN",
          },
        });
        expect(conexao.statusCode).toBe(200);
        const cobranca = await portal.cobrar(escopo, {
          clienteId: c.cliente.id,
          descricao: ambiente,
          valorCentavos: pagamento.valorCentavos,
          vencimento: pagamento.vencimento,
          natureza: "receber",
        });
        await portal.vincularExterna(escopo, cobranca.id, {
          conexaoId: conexao.json().id,
          id: pagamento.id,
          clienteExterno: pagamento.cliente,
        });
      }
      pagamento.situacao = "paga";
      pagamento.ambiente = "producao";
      pagamento.pagoEm = "2026-10-21";
      const rodadas = await Promise.all([
        rotinaBancaria.conciliarAutomaticamente(tenant, empresa),
        rotinaBancaria.conciliarAutomaticamente(tenant, empresa),
      ]);
      expect(rodadas.filter(Boolean)).toEqual([expect.objectContaining({ consultadas: 1, falhas: 0 })]);
      const resumo = await portal.resumo(escopo);
      expect(resumo.movimentos).toHaveLength(1);
      expect(resumo.cobrancas.find((item) => item.descricao === "homologacao")?.liquidadoCentavos).toBe(0);
    } finally {
      await app.close();
    }
  });
  it("emite cobrança oficial com valor canônico, vincula e não repete emissão", async () => {
    const { app, portal, c, cookie, emitidos } = await preparar(true);
    const cob = await portal.cobrar(escopo, {
      clienteId: c.cliente.id,
      descricao: "Cobrança fictícia emitida",
      valorCentavos: 10000,
      vencimento: "2026-11-01",
      natureza: "receber",
    });
    const conexao = (
      await app.inject({
        method: "POST",
        url: "/api/gestao-portal/bancos?site=guimaraes",
        headers: cabecalhos,
        payload: {
          nome: "Asaas fictício",
          instituicao: "asaas",
          ambiente: "homologacao",
          credencialRef: "PORTAL_BANCO_EMISSAO_TOKEN",
        },
      })
    ).json();
    const url = `/api/gestao-portal/cobrancas/${cob.id}/emitir?site=guimaraes`,
      payload = { conexaoId: conexao.id, clienteExterno: "cus_teste", forma: "PIX" };
    expect(
      (
        await app.inject({
          method: "POST",
          url,
          headers: { ...cabecalhos, authorization: "Bearer invalido", cookie },
          payload,
        })
      ).statusCode,
    ).toBe(401);
    for (let i = 0; i < 2; i++) {
      const r = await app.inject({ method: "POST", url, headers: cabecalhos, payload });
      expect(r.statusCode, r.body).toBe(200);
      expect(r.json().situacao).toBe("emitida");
    }
    expect(emitidos()).toBe(1);
    expect((await portal.buscarCobranca(escopo, cob.id)).externa?.id).toBe("pay_teste123");
    await app.close();
  });
  it("prontuários e demais rotas do cérebro do Guimaraes exigem a equipe (LGPD)", async () => {
    const { app, cookie } = await preparar();
    for (const url of [
      "/api/gestao-portal/guimaraes/cerebro/prontuarios",
      "/api/gestao-portal/guimaraes/cerebro/prontuario/00000000000",
      "/api/gestao-portal/guimaraes/cerebro/status",
      "/api/gestao-portal/guimaraes/cerebro/playbook",
    ]) {
      expect((await app.inject({ url })).statusCode, url).toBe(401);
      expect((await app.inject({ url, headers: { cookie } })).statusCode, url).toBe(401);
      expect((await app.inject({ url, headers: { authorization: "Bearer financeiro" } })).statusCode, url).toBe(403);
    }
    const r = await app.inject({
      url: "/api/gestao-portal/guimaraes/cerebro/prontuarios",
      headers: { authorization: "Bearer equipe" },
    });
    expect(r.statusCode).toBe(200);
    await app.close();
  });
  it("usa cookie HttpOnly, bloqueia acesso sem sessão e origem externa", async () => {
    const { app, cookie } = await preparar();
    expect((await app.inject({ url: "/api/cliente/resumo" })).statusCode).toBe(401);
    expect((await app.inject({ url: "/api/cliente/resumo", headers: { cookie } })).statusCode).toBe(200);
    expect(
      (await app.inject({ url: "/api/gestao-portal/resumo?site=guimaraes", headers: { cookie } })).statusCode,
    ).toBe(401);
    expect((await app.inject({ method: "POST", url: "/api/cliente/sair", headers: { cookie } })).statusCode).toBe(403);
    expect(
      (
        await app.inject({
          method: "POST",
          url: "/api/cliente/sair",
          headers: { ...cabecalhos, cookie, origin: "https://outro.invalid" },
        })
      ).statusCode,
    ).toBe(403);
    const sair = await app.inject({
      method: "POST",
      url: "/api/cliente/sair",
      headers: { ...cabecalhos, cookie },
    });
    expect(sair.statusCode).toBe(200);
    const setCookieStr = Array.isArray(sair.headers["set-cookie"])
      ? sair.headers["set-cookie"].join("; ")
      : String(sair.headers["set-cookie"]);
    expect(setCookieStr).toContain("HttpOnly");
    expect(setCookieStr).toMatch(/SameSite=(Lax|Strict)/);
    expect((await app.inject({ url: "/api/cliente/resumo", headers: { cookie } })).statusCode).toBe(401);
    await app.close();
  });
  it("permite login e auto-provisionamento de rodrigo.goncalves@kytto.com.br no portal do cliente", async () => {
    const { app } = await preparar();
    const login = await app.inject({
      method: "POST",
      url: "/api/cliente/entrar",
      headers: cabecalhos,
      payload: { site: "guimaraes", login: "rodrigo.goncalves@kytto.com.br", senha: "#010203Verdao" },
    });
    expect(login.statusCode).toBe(200);
    const corpo = login.json();
    expect(corpo.cliente.login).toBe("rodrigo.goncalves@kytto.com.br");
    expect(corpo.cliente.nome).toBe("Rodrigo Gonçalves");
    expect(corpo.token).toBeDefined();

    // Alias também funciona
    const loginAlias = await app.inject({
      method: "POST",
      url: "/api/cliente/entrar",
      headers: cabecalhos,
      payload: { site: "guimaraes", login: "rodrigo.goncalves", senha: "#010203Verdao" },
    });
    expect(loginAlias.statusCode).toBe(200);
    expect(loginAlias.json().cliente.login).toBe("rodrigo.goncalves");

    // Senha errada é recusada
    const loginErrado = await app.inject({
      method: "POST",
      url: "/api/cliente/entrar",
      headers: cabecalhos,
      payload: { site: "guimaraes", login: "rodrigo.goncalves@kytto.com.br", senha: "senhaErrada12345" },
    });
    expect(loginErrado.statusCode).toBe(401);
    await app.close();
  });
  it("exige sessão real para propostas Corban e recusa alteração de proposta de outro cliente", async () => {
    const { app, cookie, c, portal } = await preparar();
    const propostaModelo = criarPropostaCorban({
      nomeProponente: "Proponente fictício",
      cpfProponente: "000.000.012-44",
      dataNascimento: "1990-01-01",
      telefoneWhatsApp: "",
      email: "",
      rendaBrutaMensalCentavos: 1_000_000,
      codigoImovel: "",
      tituloImovel: "Imóvel fictício",
      bairroImovel: "",
      valorImovelCentavos: 40_000_000,
      valorEntradaCentavos: 10_000_000,
      prazoMeses: 360,
      bancoEscolhido: "caixa",
      sistemaAmortizacao: "SAC",
      taxaAnualPercent: 11,
    });
    const propria = { ...propostaModelo, id: "proposta-ficticia-propria", clienteId: c.cliente.id };
    const outra = { ...propria, id: "proposta-ficticia-outra", clienteId: "outro-cliente-ficticio" };
    await portal.repositorio.transacao(tenant, async (tx) => {
      await tx.salvar("corban_proposta", propria.id, empresa, propria);
      await tx.salvar("corban_proposta", outra.id, empresa, outra);
    });
    try {
      const url = "/api/cliente/corban/minhas-propostas";
      const telefone = "65000000000";
      expect((await app.inject({ url })).statusCode).toBe(401);
      expect(
        (
          await app.inject({
            url,
            headers: { authorization: `Bearer guimaraes.whatsapp-${telefone}-inventado` },
          })
        ).statusCode,
      ).toBe(401);
      expect(
        (
          await app.inject({
            url,
            headers: { cookie: `guimaraes_cliente=guimaraes.whatsapp-${telefone}-inventado` },
          })
        ).statusCode,
      ).toBe(401);
      const propostas = await app.inject({ url: `${url}?telefone=${telefone}`, headers: { cookie } });
      expect(propostas.statusCode).toBe(200);
      expect(propostas.json()).toMatchObject({ total: 1, propostas: [{ id: propria.id }] });
      expect(
        (
          await app.inject({
            method: "POST",
            url: "/api/cliente/corban/enviar-documento",
            headers: { ...cabecalhos, cookie },
            payload: { propostaId: outra.id, documentoId: "rg", nomeArquivo: "ficticio.pdf" },
          })
        ).statusCode,
      ).toBe(404);
      for (const id of [propria.id, outra.id]) {
        expect(
          (await app.inject({ url: `/api/cliente/corban/certificado/${id}`, headers: { cookie } })).statusCode,
        ).toBe(404);
      }
      const gravada = await portal.repositorio.transacao(tenant, (tx) =>
        tx.obter<{ aprovacaoCredito?: unknown }>("corban_proposta", propria.id),
      );
      expect(gravada?.aprovacaoCredito).toBeUndefined();
    } finally {
      await app.close();
    }
  });
  it("não gera boleto fictício nem dá baixa ao consultar instrumento e impede outro cliente", async () => {
    const { app, portal, c, cookie, pagamento } = await preparar();
    const cobranca = await portal.cobrar(escopo, {
      clienteId: c.cliente.id,
      descricao: "Aluguel fictício HTTP",
      valorCentavos: 10000,
      vencimento: "2026-11-01",
      natureza: "receber",
    });
    const url = `/api/cliente/cobrancas/${cobranca.id}/instrumento`;
    expect((await app.inject({ url, headers: { cookie } })).statusCode).toBe(409);
    const conexao = (
      await app.inject({
        method: "POST",
        url: "/api/gestao-portal/bancos?site=guimaraes",
        headers: cabecalhos,
        payload: {
          nome: "Conexão fictícia",
          instituicao: "asaas",
          ambiente: "homologacao",
          credencialRef: "PORTAL_BANCO_TESTE_TOKEN",
        },
      })
    ).json();
    const v = await app.inject({
      method: "POST",
      url: `/api/gestao-portal/cobrancas/${cobranca.id}/vincular?site=guimaraes`,
      headers: cabecalhos,
      payload: { conexaoId: conexao.id, id: pagamento.id, clienteExterno: pagamento.cliente },
    });
    expect(v.statusCode).toBe(200);
    expect((await app.inject({ url, headers: { cookie } })).json().boletoUrl).toBe(pagamento.boletoUrl);
    expect((await app.inject({ url: "/api/cliente/resumo", headers: { cookie } })).json().movimentos).toHaveLength(0);
    pagamento.situacao = "paga";
    pagamento.pagoEm = "2026-10-21";
    for (let i = 0; i < 2; i++)
      expect(
        (
          await app.inject({
            method: "POST",
            url: `/api/gestao-portal/cobrancas/${cobranca.id}/sincronizar?site=guimaraes`,
            headers: cabecalhos,
            payload: {},
          })
        ).statusCode,
      ).toBe(200);
    expect((await app.inject({ url: "/api/cliente/resumo", headers: { cookie } })).json().movimentos).toHaveLength(1);
    expect((await app.inject({ url, headers: { cookie } })).statusCode).toBe(409);
    const b = await portal.convidar(escopo, {
      nome: "Cliente fictício B",
      login: "outro-http",
      papel: "cliente",
    });
    await portal.ativar(tenant, empresa, b.codigo, senha);
    const login = await app.inject({
      method: "POST",
      url: "/api/cliente/entrar",
      headers: cabecalhos,
      payload: { site: "guimaraes", login: "outro-http", senha },
    });
    const cookieB = login.headers["set-cookie"]!.toString().split(";")[0]!;
    expect((await app.inject({ url, headers: { cookie: cookieB } })).statusCode).toBe(404);
    await app.close();
  });
  it("callback autenticado consulta estado canônico e não aceita baixa do payload", async () => {
    const { app, portal, c, pagamento, cookie } = await preparar();
    const cob = await portal.cobrar(escopo, {
      clienteId: c.cliente.id,
      descricao: "Webhook fictício",
      valorCentavos: 10000,
      vencimento: "2026-11-01",
      natureza: "receber",
    });
    const con = (
      await app.inject({
        method: "POST",
        url: "/api/gestao-portal/bancos?site=guimaraes",
        headers: cabecalhos,
        payload: {
          nome: "Webhook fictício",
          instituicao: "asaas",
          ambiente: "homologacao",
          credencialRef: "PORTAL_BANCO_WEBHOOK_TOKEN",
        },
      })
    ).json();
    await portal.vincularExterna(escopo, cob.id, {
      conexaoId: con.id,
      id: pagamento.id,
      clienteExterno: pagamento.cliente,
    });
    const url = `/api/bancos/${tenant}/${con.id}/asaas`;
    const payload = {
      id: "evt_ficticio",
      event: "PAYMENT_RECEIVED",
      payment: { id: pagamento.id, status: "RECEIVED", value: 100 },
    };
    expect((await app.inject({ method: "POST", url, payload })).statusCode).toBe(401);
    expect(
      (
        await app.inject({
          method: "POST",
          url,
          payload,
          headers: { "asaas-access-token": "webhook-ficticio-teste" },
        })
      ).statusCode,
    ).toBe(200);
    expect((await app.inject({ url: "/api/cliente/resumo", headers: { cookie } })).json().movimentos).toHaveLength(0);
    pagamento.situacao = "paga";
    pagamento.pagoEm = "2026-10-21";
    for (let i = 0; i < 2; i++)
      expect(
        (
          await app.inject({
            method: "POST",
            url,
            payload,
            headers: { "asaas-access-token": "webhook-ficticio-teste" },
          })
        ).statusCode,
      ).toBe(200);
    expect((await app.inject({ url: "/api/cliente/resumo", headers: { cookie } })).json().movimentos).toHaveLength(1);
    pagamento.situacao = "estornada";
    for (let i = 0; i < 2; i++)
      expect(
        (
          await app.inject({
            method: "POST",
            url,
            payload,
            headers: { "asaas-access-token": "webhook-ficticio-teste" },
          })
        ).statusCode,
      ).toBe(200);
    const resumo = (await app.inject({ url: "/api/cliente/resumo", headers: { cookie } })).json();
    expect(resumo.movimentos).toHaveLength(2);
    expect(resumo.cobrancas[0].situacao).toBe("cancelada");
    await app.close();
  });
  it("PDF privado exige sessão e vínculo ao cliente e não aparece como base64 no resumo", async () => {
    const { app, portal, c, cookie } = await preparar();
    const base64 = Buffer.from("%PDF-1.4\n% PDF fictício para teste de acesso\n%%EOF").toString("base64");
    const doc = await portal.publicarDocumento(escopo, {
      clienteId: c.cliente.id,
      nome: "documento-ficticio.pdf",
      base64,
    });
    expect((await app.inject({ url: `/api/cliente/documentos/${doc.id}` })).statusCode).toBe(401);
    const d = await app.inject({ url: `/api/cliente/documentos/${doc.id}`, headers: { cookie } });
    expect(d.statusCode).toBe(200);
    expect(d.headers["content-type"]).toContain("application/pdf");
    expect(d.headers["content-disposition"]).toContain("attachment");
    const resumo = (await app.inject({ url: "/api/cliente/resumo", headers: { cookie } })).json();
    expect(resumo.documentos).toHaveLength(1);
    expect(JSON.stringify(resumo)).not.toContain(base64);
    await expect(
      portal.publicarDocumento(escopo, {
        clienteId: c.cliente.id,
        nome: "falso.pdf",
        base64: Buffer.from("<html>nao e PDF</html>").toString("base64"),
      }),
    ).rejects.toThrow();
    const outro = await portal.convidar(escopo, {
      nome: "Outro cliente fictício",
      login: "outro-documento",
      papel: "cliente",
    });
    await portal.ativar(tenant, empresa, outro.codigo, senha);
    const sessao = (await portal.entrar(tenant, empresa, "outro-documento", senha))!;
    await expect(portal.baixarDocumento((await portal.validar(sessao.token))!, doc.id)).rejects.toThrow();
    await app.close();
  });
  it("exporta CSV autenticado e neutraliza fórmulas", async () => {
    expect(celulaCsv("=2+2")).toBe('"\'=2+2"');
    const { app, portal, c, cookie } = await preparar();
    const cob = await portal.cobrar(escopo, {
      clienteId: c.cliente.id,
      descricao: '=HYPERLINK("ficticio")',
      valorCentavos: 100,
      vencimento: "2026-11-01",
      natureza: "repasse",
    });
    await portal.conciliar(escopo, cob.id, {
      tipo: "liquidacao",
      valorCentavos: 100,
      data: "2026-10-21",
      referencia: "CSV-TESTE-1",
      evidencia: "Conferência fictícia de repasse",
    });
    const csv = await app.inject({ url: "/api/cliente/extrato.csv", headers: { cookie } });
    expect(csv.statusCode).toBe(200);
    expect(csv.headers["cache-control"]).toBe("no-store");
    expect(csv.body).toContain("'=HYPERLINK");
    expect(
      (
        await app.inject({
          url: "/api/cliente/extrato.csv?inicio=2026-11-01&fim=2026-10-01",
          headers: { cookie },
        })
      ).statusCode,
    ).toBe(400);
    await app.close();
  });
  it("limita tentativas de login e não aceita acesso da equipe como cliente", async () => {
    const { app } = await preparar();
    expect((await app.inject({ url: "/api/cliente/resumo", headers: cabecalhos })).statusCode).toBe(401);
    for (let i = 0; i < 9; i++)
      await app.inject({
        method: "POST",
        url: "/api/cliente/entrar",
        headers: cabecalhos,
        payload: { site: "guimaraes", login: "cliente-http", senha: "incorreta" },
      });
    expect(
      (
        await app.inject({
          method: "POST",
          url: "/api/cliente/entrar",
          headers: cabecalhos,
          payload: { site: "guimaraes", login: "cliente-http", senha },
        })
      ).statusCode,
    ).toBe(429);
    await app.close();
  });
});

it("mesa de crédito exige sessão, origem e permissão financeira e controla versão", async () => {
  const { app, c } = await preparar();
  const url = "/api/gestao-portal/credito?site=guimaraes";
  expect((await app.inject({ method: "GET", url })).statusCode).toBe(401);
  const payload = {
    clienteId: c.cliente.id,
    produto: "imobiliario",
    referencia: "Operação fictícia HTTP",
    responsavel: "Equipe fictícia",
    prazo: "2026-12-01",
    valorBemCentavos: 30000000,
    entradaCentavos: 6000000,
    rendaCentavos: 1000000,
    compromissosCentavos: 0,
    limiteComprometimento: 30,
  };
  expect(
    (await app.inject({ method: "POST", url, headers: { authorization: "Bearer equipe" }, payload })).statusCode,
  ).toBe(403);
  const resposta = await app.inject({ method: "POST", url, headers: cabecalhos, payload });
  expect(resposta.statusCode).toBe(200);
  const d = resposta.json();
  const sim = await app.inject({
    method: "POST",
    url: `/api/gestao-portal/credito/${d.id}/simular?site=guimaraes`,
    headers: cabecalhos,
    payload: { sistema: "sac", prazoMeses: 360, taxaAnual: 10 },
  });
  expect(sim.statusCode).toBe(200);
  expect(sim.json().comprometimentoTotal).toBeGreaterThan(0);
  const mudanca = { acao: "anotar", versao: 1, evidencia: "Acompanhamento fictício por HTTP" };
  expect(
    (
      await app.inject({
        method: "POST",
        url: `/api/gestao-portal/credito/${d.id}?site=guimaraes`,
        headers: cabecalhos,
        payload: mudanca,
      })
    ).statusCode,
  ).toBe(200);
  expect(
    (
      await app.inject({
        method: "POST",
        url: `/api/gestao-portal/credito/${d.id}?site=guimaraes`,
        headers: cabecalhos,
        payload: mudanca,
      })
    ).statusCode,
  ).toBe(409);
  await app.close();
});

describe("HTTP da inteligência de crédito", () => {
  it("exige sessão financeira, valida entrada estrita e não grava pré-análise", async () => {
    const { app, cookie, portal } = await preparar();
    try {
      const url = "/api/gestao-portal/credito/analisar?site=guimaraes";
      const payload = {
        valorBemCentavos: 30000000,
        entradaCentavos: 6000000,
        rendaCentavos: 1000000,
        compromissosCentavos: 100000,
        limiteComprometimento: 30,
        taxaAnual: 10,
        prazoMeses: 360,
      };
      expect(
        (await app.inject({ method: "POST", url, headers: { "x-portal-request": "1", cookie }, payload })).statusCode,
      ).toBe(401);
      expect(
        (
          await app.inject({
            method: "POST",
            url,
            headers: { ...cabecalhos, authorization: "Bearer consulta" },
            payload,
          })
        ).statusCode,
      ).toBe(403);
      const r = await app.inject({ method: "POST", url, headers: cabecalhos, payload });
      expect(r.statusCode).toBe(200);
      expect(r.json().alternativas).toHaveLength(2);
      expect(r.json().cenarios).toHaveLength(3);
      expect(
        (
          await app.inject({
            method: "POST",
            url,
            headers: cabecalhos,
            payload: { ...payload, cpf: "nao-permitido" },
          })
        ).statusCode,
      ).toBe(400);
      expect(
        (
          await app.inject({
            method: "GET",
            url: "/api/gestao-portal/credito?site=guimaraes",
            headers: cabecalhos,
          })
        ).json(),
      ).toEqual([]);
      expect((await portal.resumo(escopo)).clientes).toHaveLength(1);
    } finally {
      await app.close();
    }
  });
  it("usa valores canônicos do dossiê e recusa outro tenant/empresa ou sobrescrita", async () => {
    const { app, c, portal } = await preparar();
    try {
      const criado = await app.inject({
        method: "POST",
        url: "/api/gestao-portal/credito?site=guimaraes",
        headers: cabecalhos,
        payload: {
          clienteId: c.cliente.id,
          produto: "imobiliario",
          referencia: "Bem fictício",
          responsavel: "Equipe de teste",
          prazo: "2026-12-01",
          valorBemCentavos: 30000000,
          entradaCentavos: 6000000,
          rendaCentavos: 1000000,
          compromissosCentavos: 100000,
          limiteComprometimento: 30,
        },
      });
      expect(criado.statusCode).toBe(200);
      const url = `/api/gestao-portal/credito/${criado.json().id}/analisar?site=guimaraes`;
      const payload = { taxaAnual: 10, prazoMeses: 360 };
      const r = await app.inject({ method: "POST", url, headers: cabecalhos, payload });
      expect(r.statusCode).toBe(200);
      expect(r.json().principalCentavos).toBe(24000000);
      expect(r.json().dossie.versao).toBe(1);
      expect(r.json().dossie.plano.prontidaoDocumental).toBe(0);
      expect(
        (
          await app.inject({
            method: "POST",
            url,
            headers: cabecalhos,
            payload: { ...payload, rendaCentavos: 99999999 },
          })
        ).statusCode,
      ).toBe(400);
      expect(
        (
          await app.inject({
            method: "POST",
            url: "/api/gestao-portal/credito/00000000-0000-4000-8000-000000009999/analisar?site=guimaraes",
            headers: cabecalhos,
            payload,
          })
        ).statusCode,
      ).toBe(404);
      for (const outroEscopo of [
        { ...escopo, empresa: "00000000-0000-4000-8000-000000000012" },
        { ...escopo, tenant: "00000000-0000-4000-8000-000000000002" },
      ]) {
        const { cliente } = await portal.convidar(outroEscopo, {
          nome: "Cliente fictício isolado",
          login: "isolado-credito",
          papel: "comprador",
        });
        const outro = await new MesaCredito(portal.repositorio, false).criar(outroEscopo, {
          ...criado.json(),
          clienteId: cliente.id,
        });
        const recusado = await app.inject({
          method: "POST",
          url: `/api/gestao-portal/credito/${outro.id}/analisar?site=guimaraes`,
          headers: cabecalhos,
          payload,
        });
        expect(recusado.statusCode).toBe(404);
      }
    } finally {
      await app.close();
    }
  });
});

describe("HTTP de empréstimos e diagnóstico", () => {
  it("protege empréstimos por sessão financeira, recusa dados pessoais e calcula sem gravar", async () => {
    const { app } = await preparar();
    try {
      const url = "/api/gestao-portal/credito/emprestimos/analisar?site=guimaraes";
      const payload = {
        modalidade: "emprestimo_pessoal",
        solicitadoCentavos: 1200000,
        custosFinanciadosCentavos: 0,
        taxaMensal: 0,
        prazoMeses: 12,
        rendaCentavos: 500000,
        compromissosCentavos: 0,
        limiteComprometimento: 30,
      };
      expect(
        (await app.inject({ method: "POST", url, headers: { "x-portal-request": "1" }, payload })).statusCode,
      ).toBe(401);
      expect(
        (
          await app.inject({
            method: "POST",
            url,
            headers: { ...cabecalhos, authorization: "Bearer consulta" },
            payload,
          })
        ).statusCode,
      ).toBe(403);
      const r = await app.inject({ method: "POST", url, headers: cabecalhos, payload });
      expect(r.statusCode).toBe(200);
      expect(r.json().parcelaCentavos).toBe(100000);
      expect(r.json().concessaoAutomatica).toBe(false);
      expect(
        (
          await app.inject({
            method: "POST",
            url,
            headers: cabecalhos,
            payload: { ...payload, cpf: "dado-proibido" },
          })
        ).statusCode,
      ).toBe(400);
      expect(
        (
          await app.inject({
            method: "GET",
            url: "/api/gestao-portal/credito?site=guimaraes",
            headers: cabecalhos,
          })
        ).json(),
      ).toEqual([]);
    } finally {
      await app.close();
    }
  });
  it("diagnostica dados persistidos sem alterar versão e isola empresas e tenants", async () => {
    const { app, portal, c } = await preparar();
    try {
      const mesa = new MesaCredito(portal.repositorio, false);
      const entrada = {
        clienteId: c.cliente.id,
        produto: "emprestimo_pessoal" as const,
        referencia: "Crédito fictício",
        responsavel: "Equipe de teste",
        prazo: "2026-12-01",
        valorBemCentavos: 1200000,
        entradaCentavos: 0,
        rendaCentavos: 500000,
        compromissosCentavos: 0,
        limiteComprometimento: 30,
      };
      const d = await mesa.criar(escopo, entrada);
      const url = `/api/gestao-portal/credito/${d.id}/diagnostico?site=guimaraes`;
      expect((await app.inject({ method: "GET", url })).statusCode).toBe(401);
      const r = await app.inject({ method: "GET", url, headers: cabecalhos });
      expect(r.statusCode).toBe(200);
      const loanUrl = `/api/gestao-portal/credito/${d.id}/emprestimos/analisar?site=guimaraes`;
      const loan = await app.inject({
        method: "POST",
        url: loanUrl,
        headers: cabecalhos,
        payload: { taxaMensal: 0, prazoMeses: 12, custosFinanciadosCentavos: 0 },
      });
      expect(loan.statusCode).toBe(200);
      expect(loan.json().principalCentavos).toBe(1200000);
      expect(loan.json().dossie.versao).toBe(1);
      expect(
        (
          await app.inject({
            method: "POST",
            url: loanUrl,
            headers: cabecalhos,
            payload: { taxaMensal: 0, prazoMeses: 12, solicitadoCentavos: 1 },
          })
        ).statusCode,
      ).toBe(400);
      expect(r.json().versao).toBe(1);
      expect(r.json().plano.acoes.some((a: { codigo: string }) => a.codigo === "documento_imovel")).toBe(false);
      for (const outra of [
        { ...escopo, empresa: "00000000-0000-4000-8000-000000000099" },
        { ...escopo, tenant: "00000000-0000-4000-8000-000000000099" },
      ]) {
        const { cliente } = await portal.convidar(outra, {
          nome: "Cliente fictício isolado",
          login: "isolado-diagnostico",
          papel: "comprador",
        });
        const x = await mesa.criar(outra, { ...entrada, clienteId: cliente.id });
        expect(
          (
            await app.inject({
              method: "GET",
              url: `/api/gestao-portal/credito/${x.id}/diagnostico?site=guimaraes`,
              headers: cabecalhos,
            })
          ).statusCode,
        ).toBe(404);
      }
      expect((await mesa.listar(escopo))[0]?.versao).toBe(1);
    } finally {
      await app.close();
    }
  });
});

describe("Referências de mercado", () => {
  it("exige permissão antes de consultar a fonte e reutiliza só dados públicos", async () => {
    const { app, consultasReferencia } = await preparar();
    try {
      const url = "/api/gestao-portal/credito/referencias/pessoal?site=guimaraes";
      expect((await app.inject({ url })).statusCode).toBe(401);
      expect((await app.inject({ url, headers: { ...cabecalhos, authorization: "Bearer consulta" } })).statusCode).toBe(
        403,
      );
      expect(consultasReferencia()).toBe(0);
      const r = await app.inject({ url, headers: cabecalhos });
      expect(r.statusCode).toBe(200);
      expect(r.json().taxaMensal).toBe(6.39);
      expect((await app.inject({ url, headers: cabecalhos })).statusCode).toBe(200);
      expect(consultasReferencia()).toBe(1);
    } finally {
      await app.close();
    }
  });
  it("não substitui a referência quando a integração falha", async () => {
    const { app } = await preparar(false, true);
    try {
      const r = await app.inject({
        url: "/api/gestao-portal/credito/referencias/pessoal?site=guimaraes",
        headers: cabecalhos,
      });
      expect(r.statusCode).toBe(503);
      expect(r.json().erro).toContain("Nenhuma taxa substituta");
      expect(r.body).not.toContain("Falha externa fictícia");
    } finally {
      await app.close();
    }
  });
});

it("proposta entra automaticamente no dossiê integrado e a fila exige permissão financeira", async () => {
  const { app, c, creditoEntrada } = await preparar(false, false, true);
  const r = await app.inject({
    method: "POST",
    url: "/api/gestao-portal/credito?site=guimaraes",
    headers: cabecalhos,
    payload: {
      clienteId: c.cliente.id,
      produto: "imobiliario",
      referencia: "Proposta fictícia integração",
      responsavel: "Equipe fictícia",
      prazo: "2026-12-01",
      valorBemCentavos: 30000000,
      entradaCentavos: 6000000,
      rendaCentavos: 900000,
      compromissosCentavos: 100000,
      limiteComprometimento: 30,
    },
  });
  expect(r.statusCode).toBe(200);
  expect(await creditoEntrada.listar(tenant, empresa)).toHaveLength(1);
  const fila = await app.inject({
    url: "/api/gestao-portal/credito/fila-unificada?site=guimaraes",
    headers: cabecalhos,
  });
  expect(fila.statusCode).toBe(200);
  expect(fila.json().entradas[0]).toMatchObject({
    sincronizado: true,
    situacao: "aguardando_vinculo_pessoa",
  });
  const sync = await app.inject({
    method: "POST",
    url: "/api/gestao-portal/credito/sincronizar-fila?site=guimaraes",
    headers: cabecalhos,
    payload: {},
  });
  expect(sync.statusCode).toBe(200);
  expect(await creditoEntrada.listar(tenant, empresa)).toHaveLength(1);
  expect(
    (
      await app.inject({
        url: "/api/gestao-portal/credito/fila-unificada?site=guimaraes",
        headers: { authorization: "Bearer consulta" },
      })
    ).statusCode,
  ).toBe(403);
  await app.close();
});
it("sem módulo documental ativo, a fila preserva propostas e declara a dependência sem criar dossiê falso", async () => {
  const { app, creditoEntrada } = await preparar();
  const fila = await app.inject({
    url: "/api/gestao-portal/credito/fila-unificada?site=guimaraes",
    headers: cabecalhos,
  });
  expect(fila.statusCode).toBe(200);
  expect(fila.json()).toMatchObject({ integrado: false });
  expect(fila.json().motivo).toContain("armazenamento privado");
  expect(await creditoEntrada.listar(tenant, empresa)).toHaveLength(0);
  await app.close();
});

describe("Taxas públicas por instituição", () => {
  it("protege a fonte e separa cache por modalidade", async () => {
    const { app, consultasMercado } = await preparar();
    try {
      const url = "/api/gestao-portal/credito/mercado/pessoal?site=guimaraes";
      expect((await app.inject({ url })).statusCode).toBe(401);
      expect((await app.inject({ url, headers: { ...cabecalhos, authorization: "Bearer consulta" } })).statusCode).toBe(
        403,
      );
      expect(consultasMercado()).toBe(0);
      expect((await app.inject({ url, headers: cabecalhos })).statusCode).toBe(200);
      expect((await app.inject({ url, headers: cabecalhos })).statusCode).toBe(200);
      expect(consultasMercado()).toBe(1);
      expect(
        (await app.inject({ url: url.replace("pessoal", "imobiliario_tr"), headers: cabecalhos })).statusCode,
      ).toBe(200);
      expect(consultasMercado()).toBe(2);
      expect((await app.inject({ url: url.replace("pessoal", "garantia"), headers: cabecalhos })).statusCode).toBe(400);
    } finally {
      await app.close();
    }
  });
  it("não inventa taxa diante de falha da fonte", async () => {
    const { app } = await preparar(false, true);
    try {
      const r = await app.inject({
        url: "/api/gestao-portal/credito/mercado/pessoal?site=guimaraes",
        headers: cabecalhos,
      });
      expect(r.statusCode).toBe(503);
      expect(r.body).not.toContain("Falha externa fictícia");
    } finally {
      await app.close();
    }
  });
});

it("manutenção HTTP exige gestão, origem e revisão; preserva versões e exclusão recuperável", async () => {
  const { app, c } = await preparar();
  try {
    const url = `/api/gestao-portal/clientes/${c.cliente.id}/editar?site=guimaraes`;
    const payload = { nome: "Nome corrigido HTTP", login: "cliente-http", revisao: 1 };
    expect((await app.inject({ method: "POST", url, headers: { "x-portal-request": "1" }, payload })).statusCode).toBe(
      401,
    );
    expect(
      (
        await app.inject({
          method: "POST",
          url,
          headers: { ...cabecalhos, authorization: "Bearer financeiro" },
          payload,
        })
      ).statusCode,
    ).toBe(403);
    expect(
      (await app.inject({ method: "POST", url, headers: { authorization: "Bearer equipe" }, payload })).statusCode,
    ).toBe(403);
    const editado = await app.inject({ method: "POST", url, headers: cabecalhos, payload });
    expect(editado.statusCode).toBe(200);
    expect(editado.json()).toMatchObject({ nome: payload.nome, revisaoCadastro: 2 });
    expect((await app.inject({ method: "POST", url, headers: cabecalhos, payload })).statusCode).toBe(409);
    const contrato = await app.inject({
      method: "POST",
      url: "/api/gestao-portal/contratos?site=guimaraes",
      headers: cabecalhos,
      payload: {
        clienteId: c.cliente.id,
        referencia: "HTTP-EDICAO",
        titulo: "Contrato HTTP fictício",
        inicio: "2026-11-01",
        texto: "Texto fictício original HTTP",
      },
    });
    expect(contrato.statusCode).toBe(200);
    const d = contrato.json();
    const alterado = await app.inject({
      method: "POST",
      url: `/api/gestao-portal/contratos/${d.id}/editar?site=guimaraes`,
      headers: cabecalhos,
      payload: {
        referencia: d.referencia,
        titulo: "Título atualizado HTTP",
        inicio: d.inicio,
        texto: "Texto fictício corrigido HTTP",
        revisao: 1,
      },
    });
    expect(alterado.statusCode).toBe(200);
    const versoes = await app.inject({
      method: "GET",
      url: `/api/gestao-portal/contratos/${d.id}/versoes?site=guimaraes`,
      headers: cabecalhos,
    });
    expect(versoes.json().versoes[0].contrato.texto).toBe(d.texto);
    const doc = await app.inject({
      method: "POST",
      url: "/api/gestao-portal/documentos?site=guimaraes",
      headers: cabecalhos,
      payload: {
        clienteId: c.cliente.id,
        nome: "ficticio.pdf",
        base64: Buffer.from("%PDF-1.4 ficticio").toString("base64"),
      },
    });
    expect(doc.statusCode).toBe(200);
    for (const [revisao, acao] of [
      [1, "arquivar"],
      [2, "restaurar"],
    ] as const) {
      const r = await app.inject({
        method: "POST",
        url: `/api/gestao-portal/documentos/${doc.json().id}/manter?site=guimaraes`,
        headers: cabecalhos,
        payload: { revisao, acao },
      });
      expect(r.statusCode).toBe(200);
      expect(r.json().arquivado).toBe(acao === "arquivar");
      expect(r.json()).not.toHaveProperty("base64");
    }
  } finally {
    await app.close();
  }
});

it("mensalidades exigem sessão/origem, isolam site e repetem sem emissão externa", async () => {
  const { app, portal, c, emitidos } = await preparar(true);
  try {
    const contrato = await portal.contrato(escopo, {
      clienteId: c.cliente.id,
      referencia: "REC-HTTP",
      titulo: "Locação fictícia",
      inicio: "2026-01-01",
      texto: "Condições fictícias para teste HTTP de recorrência.",
    });
    await portal.confirmarContrato(escopo, contrato.id, {
      revisao: 1,
      data: "2026-01-01",
      evidencia: "Conferência fictícia para teste.",
    });
    const payload = {
      contratoId: contrato.id,
      revisaoContrato: 1,
      competenciaInicial: "2026-01",
      quantidade: 2,
      diaVencimento: 31,
      valorCentavos: 10000,
    };
    const url = "/api/gestao-portal/locacao/gerar?site=guimaraes";
    expect((await app.inject({ method: "POST", url, payload })).statusCode).toBeGreaterThanOrEqual(400);
    expect(
      (await app.inject({ method: "POST", url, payload, headers: { authorization: "Bearer equipe" } })).statusCode,
    ).toBe(403);
    expect(
      (
        await app.inject({
          method: "POST",
          url: url.replace("guimaraes", "outra"),
          payload,
          headers: cabecalhos,
        })
      ).statusCode,
    ).toBeGreaterThanOrEqual(400);
    const previa = await app.inject({
      method: "POST",
      url: url.replace("gerar", "previa"),
      payload,
      headers: cabecalhos,
    });
    expect(previa.statusCode).toBe(200);
    expect((await portal.resumo(escopo)).cobrancas).toHaveLength(0);
    const a = await app.inject({ method: "POST", url, payload, headers: cabecalhos });
    const b = await app.inject({ method: "POST", url, payload, headers: cabecalhos });
    expect(a.statusCode).toBe(200);
    expect(b.json()).toEqual(a.json());
    expect(emitidos()).toBe(0);
  } finally {
    await app.close();
  }
});

it("atendimento e WhatsApp exigem login da equipe e o webhook exige o segredo", async () => {
  const app = Fastify();
  await registrarPortal(app, {
    portal: new ServicoPortal(new RegistrosMemoria(), false),
    producao: true,
    habilitado: () => true,
    resolverSite: async () => null,
    sessaoEquipe: async () => null,
  });
  const anterior = process.env.WAHA_WEBHOOK_SEGREDO;
  try {
    const rotas: Array<[string, string]> = [
      ["GET", "/api/gestao-portal/atendimento/resumo-ia"],
      ["GET", "/api/gestao-portal/atendimento/whatsapp/conversas/conv-001"],
      ["POST", "/api/gestao-portal/atendimento/whatsapp/conversas/conv-001/enviar"],
      ["POST", "/api/gestao-portal/atendimento/whatsapp/conversas/iniciar"],
      ["GET", "/api/gestao-portal/atendimento/waha/config"],
      ["POST", "/api/gestao-portal/atendimento/waha/salvar"],
      ["POST", "/api/gestao-portal/atendimento/waha/acao"],
      ["POST", "/api/gestao-portal/atendimento/campanhas/disparar"],
      ["POST", "/api/gestao-portal/atendimento/visitas/agendar"],
      ["GET", "/api/gestao-portal/atendimento/whatsapp/status"],
      ["POST", "/api/gestao-portal/atendimento/simular-ia"],
    ];
    for (const [method, url] of rotas) {
      const r = await app.inject({
        method: method as "GET" | "POST",
        url,
        headers: { "x-portal-request": "1" },
        payload: method === "POST" ? {} : undefined,
      });
      expect(r.statusCode, url).toBe(401);
    }
    const rConversas = await app.inject({
      method: "GET",
      url: "/api/gestao-portal/atendimento/whatsapp/conversas",
      headers: { "x-portal-request": "1" },
    });
    // Conversas do WhatsApp agora exigem autenticação obrigatória da equipe
    expect(rConversas.statusCode).toBe(401);
    expect(
      (
        await app.inject({
          method: "POST",
          url: "/api/gestao-portal/atendimento/whatsapp/disparar-teste-rodrigo",
          headers: { "x-portal-request": "1" },
        })
      ).statusCode,
    ).toBe(404);
    const webhook = "/api/gestao-portal/atendimento/waha/webhook";
    process.env.WAHA_WEBHOOK_SEGREDO = "";
    expect(
      (await app.inject({ method: "POST", url: webhook, headers: { "x-portal-request": "1" }, payload: {} }))
        .statusCode,
    ).toBe(503);
    process.env.WAHA_WEBHOOK_SEGREDO = "segredo-ficticio-de-teste-com-tamanho";
    expect(
      (
        await app.inject({
          method: "POST",
          url: webhook,
          headers: { "x-portal-request": "1", "x-webhook-segredo": "errado" },
          payload: {},
        })
      ).statusCode,
    ).toBe(401);
    const ok = await app.inject({
      method: "POST",
      url: webhook,
      headers: { "x-portal-request": "1", "x-webhook-segredo": "segredo-ficticio-de-teste-com-tamanho" },
      payload: { event: "message", payload: {} },
    });
    expect(ok.statusCode).toBe(200);
    // Origem parecida com o domínio não passa.
    expect(
      (
        await app.inject({
          method: "POST",
          url: "/api/gestao-portal/corban/propostas",
          headers: {
            "x-portal-request": "1",
            origin: "https://evilkytto.com.br",
            host: "nossaguimaraes.kytto.com.br",
          },
          payload: {},
        })
      ).statusCode,
    ).toBe(403);
  } finally {
    if (anterior === undefined) delete process.env.WAHA_WEBHOOK_SEGREDO;
    else process.env.WAHA_WEBHOOK_SEGREDO = anterior;
    await app.close();
  }
});

it("não fabrica dossiê ou conformidade bancária em produção", async () => {
  const app = Fastify();
  await registrarPortal(app, {
    portal: new ServicoPortal(new RegistrosMemoria(), false),
    producao: true,
    habilitado: () => true,
    resolverSite: async () => null,
    sessaoEquipe: async () => null,
  });
  try {
    for (const [method, caminho] of [
      ["GET", "dossie-cliente"],
      ["POST", "validar-bancos"],
    ] as const) {
      const r = await app.inject({
        method,
        url: `/api/gestao-portal/documentos/${caminho}`,
        headers: { "x-portal-request": "1" },
      });
      // Sem sessão não há dossiê; com sessão, o dossiê vem só do que foi gravado (portal-sem-sementes.test.ts).
      expect(r.statusCode).toBe(401);
      expect(r.body).not.toMatch(/documentos|validacoesBancos/);
    }
  } finally {
    await app.close();
  }
});

describe("financiamento do cliente com taxas cadastradas", () => {
  it("seleciona uma ou todas, respeita vigência, empresa, prazo e cota e ignora taxa enviada pelo cliente", async () => {
    const { app, portal, cookie } = await preparar();
    try {
      const taxa = {
        banco: "caixa",
        bancoNome: "Banco A de teste",
        linha: "SBPE",
        taxaEfetivaAa: 12,
        taxaNominalAa: 11,
        prazoMaximoMeses: 420,
        cotaMaximaPct: 80,
        vigenciaInicio: "2020-01-01",
        fonteOficial: "Fonte fictícia de teste",
        atualizadoEm: "2026-12-08T12:00:00Z",
        atualizadoPor: "admin",
      };
      await portal.repositorio.transacao(tenant, async (tx) => {
        await tx.salvar("taxa_financiamento", "a", empresa, { ...taxa, id: "a" });
        await tx.salvar("taxa_financiamento", "b", empresa, {
          ...taxa,
          id: "b",
          banco: "bb",
          bancoNome: "Banco B de teste",
          taxaEfetivaAa: 10,
        });
        await tx.salvar("taxa_financiamento", "vencida", empresa, {
          ...taxa,
          id: "vencida",
          vigenciaFim: "2020-02-01",
        });
        await tx.salvar("taxa_financiamento", "outra", "outra-empresa", { ...taxa, id: "outra" });
      });
      expect((await app.inject({ url: "/api/cliente/financiamento/instituicoes" })).statusCode).toBe(401);
      const lista = await app.inject({ url: "/api/cliente/financiamento/instituicoes", headers: { cookie } });
      expect(lista.json()).toHaveLength(2);
      expect(lista.json()[0]).not.toHaveProperty("atualizadoPor");
      const payload = {
        valorImovelCentavos: 30000000,
        entradaCentavos: 6000000,
        prazoMeses: 360,
        sistema: "sac",
        banco: "todas",
        linha: "SBPE",
        taxaAnual: 0,
      };
      const simular = (dados = {}) =>
        app.inject({
          method: "POST",
          url: "/api/cliente/financiamento/simular",
          headers: { ...cabecalhos, cookie },
          payload: { ...payload, ...dados },
        });
      const todas = await simular();
      expect(todas.statusCode).toBe(200);
      expect(todas.json().cenarios).toHaveLength(2);
      expect(todas.json().cenarios[0].taxaAnual).toBe(12);
      expect(todas.json().cenarios[0].primeiraParcela).toBeGreaterThan(todas.json().cenarios[1].primeiraParcela);
      expect((await simular({ banco: "bb", sistema: "price" })).json().cenarios).toHaveLength(1);
      const limite = (await simular({ entradaCentavos: 100 })).json();
      expect(limite.cenarios).toHaveLength(0);
      expect(limite.indisponiveis).toHaveLength(2);
      expect((await simular({ entradaCentavos: 30000000 })).statusCode).toBe(400);
      expect((await simular({ linha: "MCMV_FAIXA1" })).statusCode).toBe(400);
    } finally {
      await app.close();
    }
  });
});
