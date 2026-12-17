import { fakerPT_BR } from "@faker-js/faker";
import { RegistrosMemoria } from "@plataforma/db";
import { ServicoPortal } from "@plataforma/mod-portal";
import Fastify from "fastify";
import { describe, expect, it } from "vitest";
import { registrarPortal } from "./portal.ts";

const tenant = "00000000-0000-4000-8000-0000000000c1";
const empresaA = "00000000-0000-4000-8000-0000000000d1";
const empresaB = "00000000-0000-4000-8000-0000000000d2";
const cab = (h: string) => ({ "x-portal-request": "1", authorization: h });

async function montar(repositorio = new RegistrosMemoria()) {
  const app = Fastify();
  await registrarPortal(app, {
    portal: new ServicoPortal(repositorio, false),
    producao: true,
    habilitado: () => true,
    resolverSite: async (s) =>
      s === "site-a"
        ? { tenantId: tenant, empresaId: empresaA, chave: "site-a" }
        : s === "site-b"
          ? { tenantId: tenant, empresaId: empresaB, chave: "site-b" }
          : null,
    sessaoEquipe: async (h) =>
      h === "Bearer a" || h === "Bearer b"
        ? {
            tenantId: tenant,
            usuarioId: "usuario-teste",
            site: h === "Bearer a" ? "site-a" : "site-b",
            permissoes: ["portal.gerenciar", "portal.financeiro"],
            expiraEm: Date.now() + 3600000,
          }
        : null,
  });
  return app;
}

describe("sem dados de exemplo no caminho de produção", () => {
  it("servidor novo sem dados devolve listas vazias de boletos, propostas Corban, campanhas, visitas e clientes", async () => {
    const app = await montar();
    try {
      const boletos = await app.inject({ url: "/api/gestao-portal/boletos/listar", headers: cab("Bearer a") });
      expect(boletos.json()).toEqual({ total: 0, boletos: [], totalCentavos: 0 });
      const corban = await app.inject({ url: "/api/gestao-portal/corban/propostas", headers: cab("Bearer a") });
      expect(corban.statusCode).toBe(200);
      expect(corban.json()).toMatchObject({ total: 0, propostas: [] });
      const campanhas = await app.inject({ url: "/api/gestao-portal/atendimento/campanhas", headers: cab("Bearer a") });
      expect(campanhas.json()).toEqual({ ok: true, campanhas: [] });
      const visitas = await app.inject({ url: "/api/gestao-portal/atendimento/visitas", headers: cab("Bearer a") });
      expect(visitas.json()).toEqual({ ok: true, visitas: [] });
      const clientes = await app.inject({ url: "/api/gestao-portal/corban/buscar-clientes", headers: cab("Bearer a") });
      expect(clientes.json()).toMatchObject({ total: 0, clientes: [] });
    } finally {
      await app.close();
    }
  });

  it("não monta boleto, linha digitável nem Pix localmente", async () => {
    const repositorio = new RegistrosMemoria();
    const app = await montar(repositorio);
    try {
      const r = await app.inject({
        method: "POST",
        url: "/api/gestao-portal/boletos/emitir",
        headers: cab("Bearer a"),
        payload: {
          codigoBanco: "104",
          numeroDocumento: "DOC-TESTE",
          nossoNumero: "00000000001",
          dataVencimento: "2026-12-31",
          valorCentavos: 10000,
          tipoCobranca: "sinal_reserva",
          beneficiario: {
            nome: "Empresa sintética",
            cnpj: "",
            endereco: "",
            agencia: "0001",
            conta: "1",
            carteira: "1",
          },
          pagador: { nome: "Pagador sintético", cpfCnpj: "", endereco: "", cidade: "", uf: "MT", cep: "" },
        },
      });
      expect(r.statusCode).toBe(503);
      expect(r.body).not.toMatch(/linhaDigitavel|pixCopiaECola|codigoBarras/);
      expect(r.json().erro).toMatch(/Asaas/);
      const gravados = await repositorio.transacao(tenant, (tx) => tx.listar("boleto_febraban"));
      expect(gravados).toHaveLength(0);
      const remessa = await app.inject({
        method: "POST",
        url: "/api/gestao-portal/boletos/cnab/remessa",
        headers: cab("Bearer a"),
      });
      expect(remessa.statusCode).toBe(409);
    } finally {
      await app.close();
    }
  });

  it("boletos e visitas gravados ficam na empresa que gravou", async () => {
    const repositorio = new RegistrosMemoria();
    await repositorio.transacao(tenant, (tx) =>
      tx.salvar("boleto_febraban", `${empresaA}:BOL-SINTETICO`, empresaA, {
        id: "BOL-SINTETICO",
        nossoNumero: "00000000009",
        valorCentavos: 12345,
        dataEmissao: "2026-11-01",
        status: "registrado",
      }),
    );
    const app = await montar(repositorio);
    try {
      expect(
        (await app.inject({ url: "/api/gestao-portal/boletos/listar", headers: cab("Bearer a") })).json().total,
      ).toBe(1);
      expect(
        (await app.inject({ url: "/api/gestao-portal/boletos/listar", headers: cab("Bearer b") })).json().total,
      ).toBe(0);
      const liquidarOutra = await app.inject({
        method: "POST",
        url: "/api/gestao-portal/boletos/BOL-SINTETICO/liquidar",
        headers: cab("Bearer b"),
      });
      expect(liquidarOutra.statusCode).toBe(404);

      const visita = await app.inject({
        method: "POST",
        url: "/api/gestao-portal/atendimento/visitas/agendar",
        headers: cab("Bearer a"),
        payload: {
          clienteNome: "Cliente sintético",
          clienteTelefone: "65900000000",
          imovelCodigo: "IM-TESTE",
          dataHora: "2026-12-01T10:00",
        },
      });
      expect(visita.statusCode).toBe(200);
      expect(visita.json().visita.status).toBe("solicitada");
      expect(
        (await app.inject({ url: "/api/gestao-portal/atendimento/visitas", headers: cab("Bearer b") })).json().visitas,
      ).toHaveLength(0);
      // Sem os dados do cliente, não agenda com valores inventados.
      const incompleta = await app.inject({
        method: "POST",
        url: "/api/gestao-portal/atendimento/visitas/agendar",
        headers: cab("Bearer a"),
        payload: {},
      });
      expect(incompleta.statusCode).toBe(400);
    } finally {
      await app.close();
    }
  });

  it("campanha não finge disparo e mesa Corban exige sessão e proponente", async () => {
    const app = await montar();
    try {
      const campanha = await app.inject({
        method: "POST",
        url: "/api/gestao-portal/atendimento/campanhas/disparar",
        headers: cab("Bearer a"),
        payload: { titulo: "Campanha sintética" },
      });
      expect(campanha.statusCode).toBe(501);
      const semSessao = await app.inject({
        method: "POST",
        url: "/api/gestao-portal/encaminhar-mesa-credito",
        headers: { "x-portal-request": "1" },
        payload: {},
      });
      expect(semSessao.statusCode).toBe(401);
      const semProponente = await app.inject({
        method: "POST",
        url: "/api/gestao-portal/encaminhar-mesa-credito",
        headers: cab("Bearer a"),
        payload: { valorImovel: 300000 },
      });
      expect(semProponente.statusCode).toBe(400);
    } finally {
      await app.close();
    }
  });

  it("roleta e DIMOB de exemplo saíram: as rotas apontam para as reais", async () => {
    const app = await montar();
    try {
      for (const url of [
        "/api/gestao-portal/imobiliaria/roleta-status-distribuir",
        "/api/gestao-portal/imobiliaria/gerar-dimob-anual",
      ]) {
        expect((await app.inject({ method: "POST", url, headers: { "x-portal-request": "1" } })).statusCode).toBe(401);
        const r = await app.inject({ method: "POST", url, headers: cab("Bearer a"), payload: {} });
        expect(r.statusCode, url).toBe(410);
        expect(r.body).not.toMatch(/12\.345\.678|111\.222\.333|65999991111|Carlos Eduardo|Mariana/);
      }
    } finally {
      await app.close();
    }
  });

  it("mesa Corban grava só o que foi informado e não inventa score de birô", async () => {
    const repositorio = new RegistrosMemoria();
    const app = await montar(repositorio);
    const proponente = {
      proponenteNome: fakerPT_BR.person.fullName(),
      proponenteCpf: "52998224725",
      dataNascimento: "1991-03-04",
      rendaMensal: 15000,
      valorImovel: 400000,
      valorFinanciamento: 300000,
      prazoMeses: 360,
      banco: "caixa",
      taxaAnualPercent: 10.5,
      codigoImovel: "IM-SINTETICO",
    };
    try {
      const semData = await app.inject({
        method: "POST",
        url: "/api/gestao-portal/encaminhar-mesa-credito",
        headers: cab("Bearer a"),
        payload: { ...proponente, dataNascimento: undefined },
      });
      expect(semData.statusCode).toBe(400);
      const r = await app.inject({
        method: "POST",
        url: "/api/gestao-portal/encaminhar-mesa-credito",
        headers: cab("Bearer a"),
        payload: proponente,
      });
      expect(r.statusCode).toBe(200);
      const corpo = r.json();
      expect(corpo.avaliacao5Cs).toBeNull();
      expect(corpo.pendenciasRisco[0]).toMatch(/score/);
      expect(corpo.proposta.dataNascimento).toBe("1991-03-04");
      expect(r.body).not.toMatch(/1988-06-14|TGA-VGV-01|Manacás|895/);

      const semScore = await app.inject({
        method: "POST",
        url: "/api/gestao-portal/corban/avaliar-5cs",
        headers: cab("Bearer a"),
        payload: { propostaId: corpo.propostaId },
      });
      expect(semScore.statusCode).toBe(422);
      expect(semScore.json()).toMatchObject({ semScore: true });
      expect(semScore.json().erro).toMatch(/^Sem score/);

      const comScore = await app.inject({
        method: "POST",
        url: "/api/gestao-portal/corban/avaliar-5cs",
        headers: cab("Bearer a"),
        payload: {
          propostaId: corpo.propostaId,
          scoreBureau: 612,
          origemScore: "analista",
          possuiRestricaoBacen: false,
          protestosCartorioQtd: 0,
          tempoEmpregoMeses: 14,
        },
      });
      expect(comScore.statusCode).toBe(200);
      expect(comScore.json().fonteScore).toBe("digitado pelo analista");
      expect(JSON.stringify(comScore.json().avaliacao)).toContain("612");

      const outraEmpresa = await app.inject({
        method: "POST",
        url: "/api/gestao-portal/corban/avaliar-5cs",
        headers: cab("Bearer b"),
        payload: { propostaId: corpo.propostaId, scoreBureau: 600, origemScore: "analista" },
      });
      expect(outraEmpresa.statusCode).toBe(404);
    } finally {
      await app.close();
    }
  });

  it("dossiê documental começa vazio, grava por empresa e não aprova lote de exemplo", async () => {
    const repositorio = new RegistrosMemoria();
    const app = await montar(repositorio);
    const url = "/api/gestao-portal/documentos/dossie-cliente?clienteId=cli-1&bancoAlvo=caixa";
    try {
      expect((await app.inject({ url, headers: { "x-portal-request": "1" } })).statusCode).toBe(401);
      const vazio = (await app.inject({ url, headers: cab("Bearer a") })).json();
      expect(vazio.dossie.documentos).toEqual([]);
      expect(vazio.dossie.percentualGeral).toBe(0);
      expect(vazio.dossie.dossieUnificado.disponivel).toBe(false);

      const lote = await app.inject({
        method: "POST",
        url: "/api/gestao-portal/documentos/importar-lote",
        headers: cab("Bearer a"),
        payload: { clienteId: "cli-1" },
      });
      expect(lote.statusCode).toBe(410);

      const envio = await app.inject({
        method: "POST",
        url: "/api/gestao-portal/documentos/upload-documento",
        headers: cab("Bearer a"),
        payload: {
          clienteId: "cli-1",
          documento: {
            id: "doc-1",
            tipo: "identificacao",
            titulo: "Documento de identificação",
            nomeArquivo: "rg.pdf",
            tamanhoBytes: 1200,
            mimeType: "application/pdf",
            sha256: "a".repeat(64),
            status: "aprovado",
          },
        },
      });
      expect(envio.statusCode).toBe(200);
      expect(envio.json().dossie.documentos[0].antivirus).toBe("em_analise");
      const gravados = await repositorio.transacao(tenant, (tx) => tx.listar("dossie_bancario_cliente", empresaA));
      expect(gravados).toHaveLength(1);
      expect((await app.inject({ url, headers: cab("Bearer a") })).json().dossie.documentos).toHaveLength(1);
      expect((await app.inject({ url, headers: cab("Bearer b") })).json().dossie.documentos).toHaveLength(0);
      const evento = await app.inject({
        method: "POST",
        url: "/api/gestao-portal/documentos/sincronizar-dossie-evento",
        headers: cab("Bearer a"),
        payload: { clienteId: "cli-1" },
      });
      expect(evento.statusCode).toBe(501);
    } finally {
      await app.close();
    }
  });

  it("cérebro do Guimaraes: só interações gravadas da empresa, sem prontuários semeados", async () => {
    const repositorio = new RegistrosMemoria();
    const app = await montar(repositorio);
    const telefone = fakerPT_BR.string.numeric(11);
    try {
      expect(
        (
          await app.inject({
            url: "/api/gestao-portal/guimaraes/cerebro/prontuarios",
            headers: { "x-portal-request": "1" },
          })
        ).statusCode,
      ).toBe(401);
      const vazio = (
        await app.inject({ url: "/api/gestao-portal/guimaraes/cerebro/prontuarios", headers: cab("Bearer a") })
      ).json();
      expect(vazio.prontuarios).toEqual([]);
      const playbook = (
        await app.inject({ url: "/api/gestao-portal/guimaraes/cerebro/playbook", headers: cab("Bearer a") })
      ).json();
      expect(playbook.regras).toEqual([]);
      const aprendeu = await app.inject({
        method: "POST",
        url: "/api/gestao-portal/guimaraes/cerebro/aprender",
        headers: cab("Bearer a"),
        payload: { telefone, nome: "Cliente sintético", pergunta: "Tem casa com quintal?", resposta: "Temos duas." },
      });
      expect(aprendeu.statusCode).toBe(200);
      expect(aprendeu.json().status.totalInteracoes).toBe(1);
      const lista = (
        await app.inject({ url: "/api/gestao-portal/guimaraes/cerebro/prontuarios", headers: cab("Bearer a") })
      ).json();
      expect(lista.prontuarios).toHaveLength(1);
      expect(lista.prontuarios[0].nome).toBe("Cliente sintético");
      expect(JSON.stringify(lista)).not.toMatch(/Roberto Cavalcanti|Mariana Souza|Homologado/);
      const um = (
        await app.inject({
          url: `/api/gestao-portal/guimaraes/cerebro/prontuario/${telefone}`,
          headers: cab("Bearer a"),
        })
      ).json();
      expect(um.prontuario.totalInteracoes).toBe(1);
      const daOutra = (
        await app.inject({
          url: `/api/gestao-portal/guimaraes/cerebro/prontuario/${telefone}`,
          headers: cab("Bearer b"),
        })
      ).json();
      expect(daOutra.prontuario).toBeNull();
      for (const rota of ["simular", "emitir-os-resolve"]) {
        const r = await app.inject({
          method: "POST",
          url: `/api/gestao-portal/guimaraes/cerebro/${rota}`,
          headers: cab("Bearer a"),
          payload: { pergunta: "oi", telefoneCliente: telefone, servicos: [{ id: "x" }] },
        });
        expect(r.statusCode, rota).toBe(410);
      }
    } finally {
      await app.close();
    }
  });

  it("rotas de IA do portal exigem sessão (o erro de login não é mais engolido) e não presumem dados", async () => {
    const app = await montar();
    try {
      for (const caminho of [
        "ia/matchmaking-comprador",
        "ia/extrair-matricula",
        "ia/prospeccao-clientes",
        "ia/enriquecer-cliente-potencial",
        "ia/grafo-cliente",
        "ia/sincronizar-evento-eda",
        "integracoes/testar-conexao-ao-vivo",
      ]) {
        const r = await app.inject({
          method: "POST",
          url: `/api/gestao-portal/${caminho}`,
          headers: { "x-portal-request": "1" },
          payload: {},
        });
        expect(r.statusCode, caminho).toBe(401);
      }
      const conexao = await app.inject({
        method: "POST",
        url: "/api/gestao-portal/integracoes/testar-conexao-ao-vivo",
        headers: cab("Bearer a"),
        payload: { codigoConexao: "QUALQUER" },
      });
      expect(conexao.statusCode).toBe(501);
      expect(conexao.body).not.toMatch(/OPERACIONAL|latenciaMs/);
      const semRenda = await app.inject({
        method: "POST",
        url: "/api/gestao-portal/ia/matchmaking-comprador",
        headers: cab("Bearer a"),
        payload: {},
      });
      expect(semRenda.statusCode).toBe(400);
    } finally {
      await app.close();
    }
  });
});
