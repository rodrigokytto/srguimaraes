// Mesa de crédito do Corban: 1º e 2º votos gravados na proposta, com quem votou vindo da sessão,
// e o 2º voto obrigatoriamente de outra pessoa (dupla conferência).
import { fakerPT_BR as faker } from "@faker-js/faker";
import { RegistrosMemoria } from "@plataforma/db";
import { criarPropostaCorban } from "@plataforma/mod-credito/corban";
import { ServicoPortal } from "@plataforma/mod-portal";
import Fastify from "fastify";
import { describe, expect, it } from "vitest";
import { registrarPortal } from "./portal.ts";

const tenant = "00000000-0000-4000-8000-000000000001";
const empresa = "00000000-0000-4000-8000-000000000011";

async function preparar() {
  const portal = new ServicoPortal(new RegistrosMemoria(), false);
  const app = Fastify();
  await registrarPortal(app, {
    portal,
    producao: false,
    habilitado: () => true,
    resolverSite: async (s) =>
      s === "guimaraes" ? { tenantId: tenant, empresaId: empresa, chave: "guimaraes" } : null,
    // Cada token é um usuário diferente da equipe financeira.
    sessaoEquipe: async (h) =>
      h?.startsWith("Bearer usuario-")
        ? {
            tenantId: tenant,
            usuarioId: h.slice("Bearer ".length),
            site: "guimaraes",
            permissoes: ["portal.gerenciar", "portal.financeiro"],
            expiraEm: Date.now() + 3600000,
          }
        : null,
  });
  const proposta = criarPropostaCorban({
    nomeProponente: faker.person.fullName(),
    cpfProponente: "000.000.001-91",
    dataNascimento: "1990-05-10",
    telefoneWhatsApp: "",
    email: "",
    rendaBrutaMensalCentavos: 1500000,
    fgtsDisponivelCentavos: 0,
    codigoImovel: "",
    tituloImovel: "Casa de teste",
    bairroImovel: "",
    valorImovelCentavos: 40000000,
    valorEntradaCentavos: 8000000,
    prazoMeses: 360,
    bancoEscolhido: "caixa",
    sistemaAmortizacao: "SAC",
  });
  await portal.repositorio.transacao(tenant, (tx) => tx.salvar("corban_proposta", proposta.id, empresa, proposta));
  const enviar = (usuario: string, url: string, payload: Record<string, unknown>) =>
    app.inject({
      method: "POST",
      url: `/api/gestao-portal/corban/${url}`,
      headers: { "x-portal-request": "1", authorization: `Bearer ${usuario}` },
      payload,
    });
  return { app, proposta, enviar };
}

describe("mesa de crédito do Corban", () => {
  it("1º voto grava o analista da sessão; 2º voto exige outra pessoa e parecer próprio", async () => {
    const { app, proposta, enviar } = await preparar();
    try {
      const parecer1 = "Renda comprovada por holerite e DTI dentro do limite do banco.";
      // o nome digitado na tela não substitui quem está logado
      const v1 = await enviar("usuario-analista", "aprovar-credito", {
        propostaId: proposta.id,
        analistaResponsavel: "Outra Pessoa Qualquer",
        parecerTecnico: parecer1,
      });
      expect(v1.statusCode).toBe(200);
      expect(v1.json().proposta.aprovacaoCredito.primeiroVoto.responsavel).toBe("usuario-analista");

      // o mesmo usuário não pode dar o 2º voto
      const mesmo = await enviar("usuario-analista", "segundo-voto", {
        propostaId: proposta.id,
        decisao: "favoravel",
        parecer: "Garantia suficiente e documentação conferida.",
      });
      expect(mesmo.statusCode).toBe(409);

      // parecer curto é recusado
      expect(
        (
          await enviar("usuario-gestor", "segundo-voto", {
            propostaId: proposta.id,
            decisao: "favoravel",
            parecer: "ok",
          })
        ).statusCode,
      ).toBe(400);

      const v2 = await enviar("usuario-gestor", "segundo-voto", {
        propostaId: proposta.id,
        decisao: "ressalvas",
        parecer: "Aprovar com a condição de averbar a construção antes do registro.",
      });
      expect(v2.statusCode).toBe(200);
      const credito = v2.json().proposta.aprovacaoCredito;
      expect(credito.segundoVoto.responsavel).toBe("usuario-gestor");
      expect(credito.segundoVoto.decisao).toBe("ressalvas");
      expect(credito.colegiadoAprovado).toBe(false);
      expect(credito.segundoVoto.hashSha256Voto).toMatch(/^[0-9a-f]{64}$/);

      // não vota duas vezes
      expect(
        (
          await enviar("usuario-terceiro", "segundo-voto", {
            propostaId: proposta.id,
            decisao: "favoravel",
            parecer: "Tentativa de sobrescrever o voto já registrado.",
          })
        ).statusCode,
      ).toBe(409);

      // sem login, nada
      expect(
        (
          await app.inject({
            method: "POST",
            url: "/api/gestao-portal/corban/segundo-voto",
            headers: { "x-portal-request": "1" },
            payload: { propostaId: proposta.id, decisao: "favoravel", parecer: "Parecer sem sessão nenhuma." },
          })
        ).statusCode,
      ).toBe(401);
    } finally {
      await app.close();
    }
  });

  it("2º voto sem o 1º é recusado", async () => {
    const { app, proposta, enviar } = await preparar();
    try {
      const r = await enviar("usuario-gestor", "segundo-voto", {
        propostaId: proposta.id,
        decisao: "favoravel",
        parecer: "Garantia suficiente e documentação conferida.",
      });
      expect(r.statusCode).toBe(400);
      expect(r.json().erro).toMatch(/1º voto/);
    } finally {
      await app.close();
    }
  });
});
