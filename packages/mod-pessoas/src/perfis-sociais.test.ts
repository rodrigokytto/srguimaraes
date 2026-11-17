import { describe, expect, it } from "vitest";
import { montarGrafoRelacionamento } from "./grafo-relacionamento.ts";
import { CANAL_PERFIL_SOCIAL, lerPerfisSociais, normalizarUsuario, referenciaPerfilSocial } from "./perfis-sociais.ts";
import type { Evento360, RegistroFonte } from "./tipos.ts";

const ev = (id: string, resumo: string | null, rede = "instagram"): Evento360 => ({
  id,
  tenantId: "t",
  registroId: "r1",
  empresaId: "e1",
  tipo: "atendimento",
  ocorridoEm: "2026-11-17T10:00:00Z",
  valorCentavos: null,
  canal: CANAL_PERFIL_SOCIAL,
  referencia: referenciaPerfilSocial(rede as never, "corretor"),
  resumo,
  chave: null,
  recebidoEm: "2026-11-17T10:00:00Z",
});

describe("Perfis sociais informados pelo titular", () => {
  it("normaliza @usuario e URL da própria rede; recusa texto que não é usuário", () => {
    expect(normalizarUsuario("instagram", "@fulano.ficticio")).toBe("fulano.ficticio");
    expect(normalizarUsuario("instagram", "https://www.instagram.com/fulano.ficticio/?hl=pt")).toBe("fulano.ficticio");
    expect(normalizarUsuario("linkedin", "linkedin.com/in/fulano-ficticio")).toBe("fulano-ficticio");
    expect(() => normalizarUsuario("instagram", "meu perfil é fulano")).toThrow();
  });

  it("lê os perfis dos eventos; perfil retirado (resumo apagado) some", () => {
    const perfis = lerPerfisSociais([
      ev("a", "fulano.ficticio"),
      ev("b", null),
      ev("c", "fulano-ficticio", "linkedin"),
    ]);
    expect(perfis.map((p) => p.url).sort()).toEqual([
      "https://instagram.com/fulano.ficticio",
      "https://www.linkedin.com/in/fulano-ficticio",
    ]);
  });

  it("aparece no grafo como canal informado pelo titular, mascarado sem permissão", () => {
    const registro = {
      id: "r1",
      tenantId: "t",
      pessoaId: "p1",
      empresaId: "e1",
      empresaTipo: "imobiliaria",
      empresaNome: "Casa Nova",
      sistema: "crm",
      idExterno: "1",
      tipo: "PF",
      nome: "Pessoa Fictícia",
      nomeNormalizado: "",
      chaveFonetica: "",
      chaveBloco: "",
      documento: null,
      nascimento: null,
      emails: [],
      telefones: [],
      endereco: null,
      anonimizadoEm: null,
    } as unknown as RegistroFonte;
    const base = {
      titularId: "p1",
      titularNome: "Pessoa Fictícia",
      registros: [registro],
      eventos: [ev("a", "fulano.ficticio")],
      vinculos: [],
      consentimentos: [],
      agora: new Date("2026-11-17T12:00:00Z"),
    };
    const mascarado = montarGrafoRelacionamento({ ...base, completo: false });
    const no = mascarado.nos.find((n) => n.id === "rs:a");
    expect(no?.rotulo).toBe("Instagram: @fu***");
    expect(no?.detalhe).toBe("informado pelo titular");
    expect(montarGrafoRelacionamento({ ...base, completo: true }).nos.find((n) => n.id === "rs:a")?.rotulo).toBe(
      "Instagram: @fulano.ficticio",
    );
  });
});
