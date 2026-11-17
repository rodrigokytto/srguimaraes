import { describe, expect, it } from "vitest";
import { type CadastroOrigem, unificarCadastros } from "./unificacao.ts";

const id = (ids: string[]) => `g:${ids[0]}`;

describe("unificação de cadastros entre empresas", () => {
  it("junta o mesmo CPF vindo de empresas diferentes", () => {
    const cadastros: CadastroOrigem[] = [
      { id: "otica:1", empresaId: "otica", nome: "Mariana Alves", documento: "529.982.247-25" },
      { id: "imob:9", empresaId: "imobiliaria", nome: "MARIANA A. ALVES", documento: "52998224725" },
    ];
    const r = unificarCadastros(cadastros, id);
    expect(r.grupos).toHaveLength(1);
    expect(r.grupos[0]).toMatchObject({
      empresas: ["imobiliaria", "otica"],
      documento: "52998224725",
      regras: ["documento"],
    });
  });

  it("junta por telefone + primeiro nome quando falta documento", () => {
    const r = unificarCadastros(
      [
        { id: "otica:2", empresaId: "otica", nome: "José Ribeiro", telefones: ["(65) 99999-1234"] },
        { id: "emp:4", empresaId: "empreiteira", nome: "Jose Ribeiro Neto", telefones: ["+55 65 9999-1234"] },
      ],
      id,
    );
    expect(r.grupos).toHaveLength(1);
    expect(r.grupos[0]!.regras).toEqual(["telefone_nome"]);
    expect(r.semDocumento).toEqual(["otica:2", "emp:4"]);
  });

  it("não junta pessoas diferentes que dividem o telefone da família", () => {
    const r = unificarCadastros(
      [
        { id: "otica:3", empresaId: "otica", nome: "Ana Lima", telefones: ["65999990000"] },
        { id: "otica:4", empresaId: "otica", nome: "Pedro Lima", telefones: ["65999990000"] },
      ],
      id,
    );
    expect(r.grupos).toHaveLength(2);
  });

  it("vira conflito quando o mesmo e-mail aparece com CPFs diferentes", () => {
    const r = unificarCadastros(
      [
        {
          id: "imob:1",
          empresaId: "imobiliaria",
          nome: "Carlos Souza",
          documento: "529.982.247-25",
          email: "familia@exemplo.com",
        },
        {
          id: "emp:1",
          empresaId: "empreiteira",
          nome: "Carla Souza",
          documento: "111.444.777-35",
          email: "Familia@Exemplo.com",
        },
      ],
      id,
    );
    expect(r.grupos).toHaveLength(2);
    expect(r.conflitos).toHaveLength(1);
    expect(r.conflitos[0]!.motivo).toMatch(/e-mail/);
  });

  it("encadeia regras: e-mail liga um cadastro sem CPF a um grupo com CPF", () => {
    const r = unificarCadastros(
      [
        {
          id: "otica:1",
          empresaId: "otica",
          nome: "Mariana Alves",
          documento: "52998224725",
          email: "mari@exemplo.com",
        },
        { id: "imob:9", empresaId: "imobiliaria", nome: "Mariana", email: "mari@exemplo.com" },
        { id: "emp:3", empresaId: "empreiteira", nome: "Mariana Alves", telefones: ["65 99876-5432"] },
        {
          id: "imob:10",
          empresaId: "imobiliaria",
          nome: "Mariana Alves",
          email: "mari@exemplo.com",
          telefones: ["65 99876-5432"],
        },
      ],
      id,
    );
    expect(r.grupos).toHaveLength(1);
    expect(r.grupos[0]!.empresas).toEqual(["empreiteira", "imobiliaria", "otica"]);
    expect(r.grupos[0]!.regras).toEqual(["email", "telefone_nome"]);
    expect(r.semDocumento).toEqual([]);
  });
});
