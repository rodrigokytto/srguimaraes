import { RegistrosMemoria } from "@plataforma/db";
import { ServicoPortal } from "@plataforma/mod-portal";
import Fastify from "fastify";
import { describe, expect, it } from "vitest";
import { provisionarDadosCompletosRodrigo } from "./cliente-homologacao-dados.ts";
import {
  FOTOS_HOMOLOGACAO_ANTES,
  FOTOS_HOMOLOGACAO_DEPOIS,
  obterBytesFotoHomologacao,
} from "./fotos-vistorias-homologacao.ts";
import { registrarOperacaoImobiliaria } from "./imobiliaria-operacao.ts";
import { provisaoPorSegredo } from "./login-mestre.ts";
import { registrarPortal } from "./portal.ts";
import { CONTAS_HOMOLOGACAO_MESTRES, SENHA_MESTRA_OFICIAL, ServicoUsuarios } from "./usuarios.ts";

describe("Usuário Rodrigo Gonçalves - Acesso apps móveis e painel", () => {
  const TENANT_GUIMARAES = "00000000-0000-4000-8000-000000000001";
  const CHAVE_SITE = "guimaraes";
  const SENHA_OFICIAL = SENHA_MESTRA_OFICIAL;

  it("garante e autentica rodrigo.goncalves@kytto.com.br com todos os perfis", async () => {
    const repo = new RegistrosMemoria();
    const servico = new ServicoUsuarios(repo);

    await servico.garantirUsuariosMestres(TENANT_GUIMARAES, CHAVE_SITE);

    const autenticado = await servico.autenticar(
      TENANT_GUIMARAES,
      CHAVE_SITE,
      "rodrigo.goncalves@kytto.com.br",
      SENHA_OFICIAL,
    );
    expect(autenticado).not.toBeNull();
    expect(autenticado?.login).toBe("rodrigo.goncalves@kytto.com.br");
    expect(autenticado?.nome).toBe("Rodrigo Gonçalves");
    expect(autenticado?.perfil).toBe("administrador");
    expect(autenticado?.perfis).toContain("administrador");
    expect(autenticado?.perfis).toContain("gerente");
    expect(autenticado?.perfis).toContain("corretor");
    expect(autenticado?.perfis).toContain("cliente");
    expect(autenticado?.perfis).toContain("vendedor");
    expect(autenticado?.perfis).toContain("keyuser_resolve");
    expect(autenticado?.perfis).toContain("keyuser_imoveis");
    expect(autenticado?.ativo).toBe(true);

    // Senha incorreta é rejeitada
    const errada = await servico.autenticar(
      TENANT_GUIMARAES,
      CHAVE_SITE,
      "rodrigo.goncalves@kytto.com.br",
      "senhaIncorreta123",
    );
    expect(errada).toBeNull();
  });

  it("permite autenticação pelo alias rodrigo.goncalves", async () => {
    const repo = new RegistrosMemoria();
    const servico = new ServicoUsuarios(repo);

    await servico.garantirUsuariosMestres(TENANT_GUIMARAES, CHAVE_SITE);

    const autenticado = await servico.autenticar(TENANT_GUIMARAES, CHAVE_SITE, "rodrigo.goncalves", SENHA_OFICIAL);
    expect(autenticado).not.toBeNull();
    expect(autenticado?.login).toBe("rodrigo.goncalves");
    expect(autenticado?.perfil).toBe("administrador");
  });

  it("provê perfis completos via provisaoPorSegredo com IMOB_SENHA_PAINEL ou RODRIGO_SENHA", () => {
    const ambiente = { IMOB_SENHA_PAINEL: "segredo-painel-123", RODRIGO_SENHA: SENHA_OFICIAL };

    // Com IMOB_SENHA_PAINEL
    const prov1 = provisaoPorSegredo("rodrigo.goncalves@kytto.com.br", "segredo-painel-123", ambiente, CHAVE_SITE);
    expect(prov1).not.toBeNull();
    expect(prov1?.perfil).toBe("administrador");
    expect(prov1?.perfis).toContain("corretor");
    expect(prov1?.perfis).toContain("cliente");

    // Com RODRIGO_SENHA
    const prov2 = provisaoPorSegredo("rodrigo.goncalves@kytto.com.br", SENHA_OFICIAL, ambiente, CHAVE_SITE);
    expect(prov2).not.toBeNull();
    expect(prov2?.login).toBe("rodrigo.goncalves@kytto.com.br");
    expect(prov2?.perfil).toBe("administrador");
  });

  it("garante que CONTAS_HOMOLOGACAO_MESTRES contém as contas esperadas", () => {
    const logins = CONTAS_HOMOLOGACAO_MESTRES.map((c) => c.login);
    expect(logins).toContain("rodrigo.goncalves@kytto.com.br");
    expect(logins).toContain("thiago.guimaraes@kytto.com.br");
    expect(logins).toContain("rodrigo.goncalves");
    expect(logins).toContain("fichasedocumentos.cni@gmail.com");
    expect(logins).toContain("fichasedocumentos.cni");
    expect(SENHA_MESTRA_OFICIAL).toBe("#080581Verdao");
  });

  it("autentica thiago.guimaraes@kytto.com.br com a senha oficial", async () => {
    const repo = new RegistrosMemoria();
    const servico = new ServicoUsuarios(repo);

    await servico.garantirUsuariosMestres(TENANT_GUIMARAES, CHAVE_SITE);

    const autenticado = await servico.autenticar(
      TENANT_GUIMARAES,
      CHAVE_SITE,
      "thiago.guimaraes@kytto.com.br",
      SENHA_OFICIAL,
    );
    expect(autenticado).not.toBeNull();
    expect(autenticado?.nome).toBe("Thiago Guimarães");
    expect(autenticado?.perfil).toBe("administrador");
    expect(autenticado?.ativo).toBe(true);
  });
});

describe("Dados Completos de Homologação para Rodrigo Gonçalves", () => {
  const TENANT_GUIMARAES = "00000000-0000-4000-8000-000000000001";
  const EMPRESA_GUIMARAES = "00000000-0000-4000-8000-000000000002";
  const SENHA_OFICIAL = SENHA_MESTRA_OFICIAL;

  it("garante fotos periciais fictícias válidas em JPEG com metadados", () => {
    const todas = [...FOTOS_HOMOLOGACAO_ANTES, ...FOTOS_HOMOLOGACAO_DEPOIS];
    expect(todas.length).toBe(10);
    expect(FOTOS_HOMOLOGACAO_ANTES.length).toBe(5);
    expect(FOTOS_HOMOLOGACAO_DEPOIS.length).toBe(5);

    for (const item of todas) {
      expect(item.base64.length).toBeGreaterThan(100);
      const buf = Buffer.from(item.base64, "base64");
      // Cabeçalho JPEG: 0xFF, 0xD8, 0xFF
      expect(buf[0]).toBe(0xff);
      expect(buf[1]).toBe(0xd8);
      expect(buf[2]).toBe(0xff);
      expect(item.comodo).toBeDefined();
      expect(item.legenda).toBeDefined();
      expect(item.hashSha256).toBeDefined();
      expect(item.hashSha256.length).toBe(64);
    }

    const { bytes, mime } = obterBytesFotoHomologacao("Cozinha Americana & Armários Planejados", "DEPOIS");
    expect(mime).toBe("image/jpeg");
    expect(bytes[0]).toBe(0xff);
    expect(bytes[1]).toBe(0xd8);
  });

  it("provisiona contratos, boletos, histórico, vistorias antes/depois, chamados e PDFs", async () => {
    const repo = new RegistrosMemoria();

    await repo.transacao(TENANT_GUIMARAES, async (tx) => {
      await provisionarDadosCompletosRodrigo(tx, {
        tenantId: TENANT_GUIMARAES,
        empresaId: EMPRESA_GUIMARAES,
        clienteId: "cli-rodrigo-teste",
        nomeCliente: "Rodrigo Gonçalves",
        loginCliente: "rodrigo.goncalves@kytto.com.br",
      });

      const contratos = await tx.listar<any>("contrato", EMPRESA_GUIMARAES);
      const cobrancas = await tx.listar<any>("cobranca", EMPRESA_GUIMARAES);
      const movimentos = await tx.listar<any>("movimento", EMPRESA_GUIMARAES);
      const vistorias = await tx.listar<any>("vistoria", EMPRESA_GUIMARAES);
      const chamados = await tx.listar<any>("chamado", EMPRESA_GUIMARAES);
      const documentos = await tx.listar<any>("documento", EMPRESA_GUIMARAES);

      expect(contratos).toHaveLength(2);
      expect(cobrancas).toHaveLength(7);
      expect(movimentos).toHaveLength(4);
      expect(vistorias).toHaveLength(2);
      expect(chamados).toHaveLength(3);
      expect(documentos).toHaveLength(5);

      // Verificar contratos: 1 ativo e 1 pendente de assinatura
      const ctrAtivo = contratos.find((c: any) => c.status === "ativo");
      const ctrPendente = contratos.find((c: any) => c.status === "pendente_assinatura");
      expect(ctrAtivo).toBeDefined();
      expect(ctrPendente).toBeDefined();
      expect(ctrPendente?.pendenteAssinatura).toBe(true);
      expect(ctrPendente?.partes).toBeDefined();
      expect(ctrPendente?.partes[0].situacao).toBe("pendente");

      // Verificar vistorias: 1 concluída aguardando assinatura e 1 em andamento
      const vistEntrada = vistorias.find((v: any) => v.tipo === "entrada");
      const vistPeriodica = vistorias.find((v: any) => v.tipo === "periodica");
      expect(vistEntrada).toBeDefined();
      expect(vistEntrada?.status).toBe("concluida");
      expect(vistEntrada?.comodos).toHaveLength(5);
      expect(vistPeriodica).toBeDefined();
      expect(vistPeriodica?.status).toBe("em_andamento");
      expect(vistPeriodica?.comodos).toHaveLength(5);

      // Cada cômodo deve ter fotos anexadas
      for (const comodo of vistEntrada!.comodos) {
        expect(comodo.fotos.length).toBeGreaterThanOrEqual(1);
        expect(comodo.fotos[0].arquivo).toBeDefined();
        expect((comodo.fotos[0] as any).conteudoBase64).toBeDefined();
      }

      // Verificar documentos PDF
      for (const doc of documentos) {
        expect(doc.mime).toBe("application/pdf");
        expect(doc.conteudoBase64).toBeDefined();
        const buf = Buffer.from(doc.conteudoBase64, "base64");
        // Cabeçalho PDF: %PDF
        expect(buf.toString("ascii", 0, 4)).toBe("%PDF");
      }
    });
  });

  it("executa o fluxo completo HTTP no app cliente: login mestre, resumo, contratos e download de PDF", async () => {
    const repo = new RegistrosMemoria();
    const portal = new ServicoPortal(repo, false);
    const servicoUsuarios = new ServicoUsuarios(repo);
    await servicoUsuarios.garantirUsuariosMestres(TENANT_GUIMARAES, "guimaraes");

    const app = Fastify();
    await registrarPortal(app, {
      portal,
      producao: false,
      habilitado: () => true,
      resolverSite: async (chave) =>
        chave === "guimaraes" ? { tenantId: TENANT_GUIMARAES, empresaId: EMPRESA_GUIMARAES, chave: "guimaraes" } : null,
      sessaoEquipe: async () => null,
      autenticarUsuario: (t, s, l, p) => servicoUsuarios.autenticar(t, s, l, p),
    });

    // 1. Login mestre como Rodrigo Gonçalves
    const resLogin = await app.inject({
      method: "POST",
      url: "/api/cliente/entrar",
      headers: {
        "x-portal-request": "1",
      },
      payload: {
        site: "guimaraes",
        login: "rodrigo.goncalves@kytto.com.br",
        senha: SENHA_OFICIAL,
      },
    });
    if (resLogin.statusCode !== 200) {
      console.log("ERRO LOGIN 500:", resLogin.body);
    }
    expect(resLogin.statusCode).toBe(200);
    const loginBody = resLogin.json();
    expect(loginBody.token).toBeDefined();
    expect(loginBody.cliente.nome).toBe("Rodrigo Gonçalves");

    const token = loginBody.token;

    // 2. Obter resumo do cliente (com auto-provisionamento dos dados completos)
    const resResumo = await app.inject({
      method: "GET",
      url: "/api/cliente/resumo",
      headers: {
        authorization: `Bearer ${token}`,
      },
    });
    expect(resResumo.statusCode).toBe(200);
    const resumo = resResumo.json();

    // Contratos
    expect(resumo.contratos).toHaveLength(2);
    expect(resumo.contratos[0].referencia).toBe("CTR-2026-TARUMA-01");

    // Cobranças (7 no total: 2 pendentes/em aberto, 1 vencida e 4 pagas)
    expect(resumo.cobrancas).toHaveLength(7);
    const pagas = resumo.cobrancas.filter((c: any) => c.situacao === "paga");
    expect(pagas).toHaveLength(4);

    // Documentos PDF
    expect(resumo.documentos).toHaveLength(5);
    const docId = resumo.documentos[0].id;

    // 3. Download de Documento PDF
    const resDoc = await app.inject({
      method: "GET",
      url: `/api/cliente/documentos/${docId}`,
      headers: {
        authorization: `Bearer ${token}`,
      },
    });
    expect(resDoc.statusCode).toBe(200);
    expect(resDoc.headers["content-type"]).toContain("application/pdf");
    expect(resDoc.rawPayload.subarray(0, 4).toString("ascii")).toBe("%PDF");
  });

  it("permite ao app cliente listar vistorias antes/depois e baixar fotos periciais JPEG", async () => {
    const repo = new RegistrosMemoria();
    const portal = new ServicoPortal(repo, false);
    const servicoUsuarios = new ServicoUsuarios(repo);
    await servicoUsuarios.garantirUsuariosMestres(TENANT_GUIMARAES, "guimaraes");

    const app = Fastify();
    await registrarPortal(app, {
      portal,
      producao: false,
      habilitado: () => true,
      resolverSite: async (chave) =>
        chave === "guimaraes" ? { tenantId: TENANT_GUIMARAES, empresaId: EMPRESA_GUIMARAES, chave: "guimaraes" } : null,
      sessaoEquipe: async () => null,
      autenticarUsuario: (t, s, l, p) => servicoUsuarios.autenticar(t, s, l, p),
    });

    let sessaoAtual: { tenant: string; empresa: string; clienteId: string } | null = null;
    await registrarOperacaoImobiliaria(app, {
      sessao: async () => null,
      sessaoCliente: async () => sessaoAtual,
      site: async () => ({ tenantId: TENANT_GUIMARAES, empresaId: EMPRESA_GUIMARAES }),
      imobiliaria: {} as any,
      usuarios: async () => [],
      crm: repo,
      portal: repo,
      carteiraLocacao: async () => [],
      push: { chavePublica: "pub", chavePrivada: "priv", assunto: "mailto:teste@kytto.com.br" },
      enviarPush: async () => {},
      segredoWebhookPortais: "segredo",
      variacoesIndice: async () => ({}),
      alertasPld: async () => 0,
    });

    // 1. Login
    const resLogin = await app.inject({
      method: "POST",
      url: "/api/cliente/entrar",
      headers: { "x-portal-request": "1" },
      payload: { site: "guimaraes", login: "rodrigo.goncalves@kytto.com.br", senha: SENHA_OFICIAL },
    });
    expect(resLogin.statusCode).toBe(200);
    const token = resLogin.json().token;
    const clienteId = resLogin.json().cliente.id;
    sessaoAtual = { tenant: TENANT_GUIMARAES, empresa: EMPRESA_GUIMARAES, clienteId };

    // 2. Listar Vistorias do Cliente
    const resVist = await app.inject({
      method: "GET",
      url: "/api/cliente/vistorias",
      headers: { authorization: `Bearer ${token}` },
    });
    expect(resVist.statusCode).toBe(200);
    const bodyVist = resVist.json();
    expect(bodyVist.ok).toBe(true);
    const vistorias = bodyVist.vistorias;
    expect(vistorias.length).toBeGreaterThanOrEqual(2);

    const vEntrada = vistorias.find((v: any) => v.tipoVistoria === "entrada" || v.status === "concluida");
    expect(vEntrada).toBeDefined();
    expect(vEntrada.comodos.length).toBe(5);

    const fotoEntrada = vEntrada.comodos[0].fotos[0];
    expect(fotoEntrada).toBeDefined();

    // 3. Baixar Foto Pericial da Vistoria
    const resFoto = await app.inject({
      method: "GET",
      url: `/api/cliente/vistorias/${vEntrada.id}/fotos/${fotoEntrada.id}`,
      headers: { authorization: `Bearer ${token}` },
    });
    expect(resFoto.statusCode).toBe(200);
    expect(resFoto.headers["content-type"]).toBe("image/jpeg");
    expect(resFoto.rawPayload[0]).toBe(0xff);
    expect(resFoto.rawPayload[1]).toBe(0xd8);
    expect(resFoto.rawPayload[2]).toBe(0xff);
  });
});
