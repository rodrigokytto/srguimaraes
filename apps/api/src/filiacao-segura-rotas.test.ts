import Fastify from "fastify";
import { describe, expect, it } from "vitest";
import {
  FONTES_SEGURAS_HOMOLOGADAS,
  obterFiliacaoSegura,
  registrarRotasFiliacaoSegura,
  salvarValidacaoFiliacaoSegura,
} from "./filiacao-segura-rotas.ts";

describe("Busca e Validação Segura de Filiação (Fontes Seguras & Registro Notarial)", () => {
  it("deve listar o catálogo de fontes seguras oficiais", () => {
    expect(FONTES_SEGURAS_HOMOLOGADAS.length).toBeGreaterThanOrEqual(5);
    const crc = FONTES_SEGURAS_HOMOLOGADAS.find((f) => f.tipo === "CRC_NACIONAL_REGISTRO_CIVIL");
    expect(crc).toBeDefined();
    expect(crc?.nivelConfiabilidade).toBe("MAXIMO_NOTARIAL");

    const certNasc = FONTES_SEGURAS_HOMOLOGADAS.find((f) => f.tipo === "CERTIDAO_NASCIMENTO_LIVRO_A");
    expect(certNasc).toBeDefined();

    const rg = FONTES_SEGURAS_HOMOLOGADAS.find((f) => f.tipo === "RG_SECRETARIA_SEGURANCA_PUBLICA");
    expect(rg).toBeDefined();
  });

  it("deve validar e homologar a filiação com hash SHA-256 e proveniência documental", () => {
    const reg = salvarValidacaoFiliacaoSegura({
      cpf: "11787998754",
      nomeTitular: "RODRIGO RIBEIRO GONÇALVES",
      nomeMae: "NOME REAL DA MAE AUDITADA",
      nomePai: "NOME REAL DO PAI AUDITADO",
      fonteSegura: "CERTIDAO_NASCIMENTO_LIVRO_A",
      tipoDocumento: "Certidão de Nascimento de Inteiro Teor (Livro A)",
      numeroDocumento: "Termo nº 12.840, Livro A-44, Folha 120",
      orgaoCartorioEmissor: "1º Ofício de Registro Civil das Pessoas Naturais de Tangará da Serra/MT",
      operadorDpo: "Rodrigo Gonçalves (DPO / Key User)",
    });

    expect(reg.id).toBeDefined();
    expect(reg.status).toBe("VALIDADO_DOCUMENTALMENTE");
    expect(reg.hashSha256Auditoria).toContain("SHA256-");
    expect(reg.nomeMae).toBe("NOME REAL DA MAE AUDITADA");
    expect(reg.nomePai).toBe("NOME REAL DO PAI AUDITADO");
    expect(reg.fonteSegura).toBe("CERTIDAO_NASCIMENTO_LIVRO_A");

    const obtido = obterFiliacaoSegura("11787998754");
    expect(obtido).toEqual(reg);
  });

  it("deve proteger as rotas com autenticação 401 e permitir validação e consulta via API", async () => {
    const app = Fastify();
    await registrarRotasFiliacaoSegura(app, async (auth) => {
      if (auth === "Bearer token-corban-valido") {
        return { usuarioId: "dpo-rodrigo", permissoes: ["*"] };
      }
      return null;
    });

    // 1. Sem login -> 401
    const res401 = await app.inject({
      method: "GET",
      url: "/api/cpf-360/filiacao-segura/fontes",
    });
    expect(res401.statusCode).toBe(401);

    // 2. Com login -> Lista de Fontes
    const resFontes = await app.inject({
      method: "GET",
      url: "/api/cpf-360/filiacao-segura/fontes",
      headers: { authorization: "Bearer token-corban-valido" },
    });
    expect(resFontes.statusCode).toBe(200);
    expect(resFontes.json().ok).toBe(true);
    expect(resFontes.json().fontes.length).toBeGreaterThanOrEqual(5);

    // 3. Consulta CPF não cadastrado -> PENDENTE_DE_DOCUMENTO_OFICIAL
    const resPendente = await app.inject({
      method: "GET",
      url: "/api/cpf-360/filiacao-segura/00011122233",
      headers: { authorization: "Bearer token-corban-valido" },
    });
    expect(resPendente.statusCode).toBe(200);
    expect(resPendente.json().status).toBe("PENDENTE_DE_DOCUMENTO_OFICIAL");

    // 4. Submissão de Validação com RG oficial
    const resValidar = await app.inject({
      method: "POST",
      url: "/api/cpf-360/validar-filiacao-segura",
      headers: { authorization: "Bearer token-corban-valido" },
      payload: {
        cpf: "06988722661",
        nomeTitular: "Lucas dos Passos Silva",
        nomeMae: "Aparecida dos Passos Silva",
        nomePai: "Marcos Silva",
        paiDeclarado: true,
        fonteSegura: "RG_SECRETARIA_SEGURANCA_PUBLICA",
        tipoDocumento: "Carteira de Identidade (RG)",
        numeroDocumento: "RG 2.891.042-SSP/MT",
        orgaoCartorioEmissor: "SSP-MT / Politec Tangará da Serra",
        operadorDpo: "Rodrigo Gonçalves (DPO / Key User)",
      },
    });
    expect(resValidar.statusCode).toBe(200);
    expect(resValidar.json().ok).toBe(true);
    expect(resValidar.json().registro.status).toBe("VALIDADO_DOCUMENTALMENTE");

    // 5. Consulta após validação -> VALIDADO_DOCUMENTALMENTE
    const resConsultar = await app.inject({
      method: "GET",
      url: "/api/cpf-360/filiacao-segura/06988722661",
      headers: { authorization: "Bearer token-corban-valido" },
    });
    expect(resConsultar.statusCode).toBe(200);
    expect(resConsultar.json().status).toBe("VALIDADO_DOCUMENTALMENTE");
    expect(resConsultar.json().registro.nomeMae).toBe("Aparecida dos Passos Silva");
    expect(resConsultar.json().registro.numeroDocumento).toBe("RG 2.891.042-SSP/MT");
  });
});
