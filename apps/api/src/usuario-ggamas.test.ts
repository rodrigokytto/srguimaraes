import { fakerPT_BR } from "@faker-js/faker";
import { RegistrosMemoria } from "@plataforma/db";
import { describe, expect, it } from "vitest";
import { ServicoUsuarios } from "./usuarios.ts";

describe("Usuário Multiperfil Domus / Gama Patrimonial - ggamas@gmail.com", () => {
  const TENANT_DOMUS = "d1000000-0000-4000-8000-000000000001";
  const CHAVE_SITE = "domus";
  const SENHA_OFICIAL = fakerPT_BR.internet.password({ length: 16 });

  it("garante e autentica o usuário ggamas@gmail.com com a senha de teste e 4 perfis", async () => {
    const repo = new RegistrosMemoria();
    const servico = new ServicoUsuarios(repo);

    const criado = await servico.garantirUsuario(TENANT_DOMUS, CHAVE_SITE, {
      login: "ggamas@gmail.com",
      nome: "G. Gamas",
      perfil: "gerente",
      perfis: ["corretor", "cliente", "vendedor", "gerente"],
      perfilAtivo: "gerente",
      senha: SENHA_OFICIAL,
      ativo: true,
    });

    expect(criado.login).toBe("ggamas@gmail.com");
    expect(criado.perfil).toBe("gerente");
    expect(criado.perfis).toEqual(["corretor", "cliente", "vendedor", "gerente"]);
    expect(criado.ativo).toBe(true);

    // Autentica com sucesso
    const autenticado = await servico.autenticar(TENANT_DOMUS, CHAVE_SITE, "ggamas@gmail.com", SENHA_OFICIAL);
    expect(autenticado).not.toBeNull();
    expect(autenticado?.login).toBe("ggamas@gmail.com");
    expect(autenticado?.perfil).toBe("gerente");
    expect(autenticado?.perfis).toContain("corretor");
    expect(autenticado?.perfis).toContain("cliente");
    expect(autenticado?.perfis).toContain("vendedor");
    expect(autenticado?.perfis).toContain("gerente");

    // Senha errada é rejeitada
    const errada = await servico.autenticar(TENANT_DOMUS, CHAVE_SITE, "ggamas@gmail.com", "senhaIncorreta");
    expect(errada).toBeNull();
  });

  it("permite autenticação pelo alias ggamas", async () => {
    const repo = new RegistrosMemoria();
    const servico = new ServicoUsuarios(repo);

    await servico.garantirUsuario(TENANT_DOMUS, CHAVE_SITE, {
      login: "ggamas",
      nome: "G. Gamas",
      perfil: "gerente",
      perfis: ["corretor", "cliente", "vendedor", "gerente"],
      perfilAtivo: "gerente",
      senha: SENHA_OFICIAL,
      ativo: true,
    });

    const autenticado = await servico.autenticar(TENANT_DOMUS, CHAVE_SITE, "ggamas", SENHA_OFICIAL);
    expect(autenticado).not.toBeNull();
    expect(autenticado?.login).toBe("ggamas");
  });
});
