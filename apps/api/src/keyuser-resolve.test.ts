import { fakerPT_BR } from "@faker-js/faker";
import { RegistrosMemoria } from "@plataforma/db";
import { describe, expect, it } from "vitest";
import { ServicoUsuarios } from "./usuarios.ts";

describe("Key User Resolve - Isolamento de Acesso e Permissões", () => {
  const TENANT_GUIMARAES = "a0000000-0000-4000-8000-000000000001";
  const login = "valoliane@gmail.com";
  const senha = fakerPT_BR.internet.password({ length: 16 });

  it("cria e autentica o usuário exclusivo da Resolve com sucesso", async () => {
    const repo = new RegistrosMemoria();
    const servico = new ServicoUsuarios(repo);

    const usuario = await servico.garantirUsuario(TENANT_GUIMARAES, "guimaraes", {
      login,
      nome: "Valdenir Oliane (Resolve)",
      perfil: "keyuser_resolve",
      senha,
      ativo: true,
    });

    expect(usuario.login).toBe(login);
    expect(usuario.perfil).toBe("keyuser_resolve");
    expect(usuario.ativo).toBe(true);

    const autenticado = await servico.autenticar(TENANT_GUIMARAES, "guimaraes", login, senha);
    expect(autenticado).not.toBeNull();
    expect(autenticado?.login).toBe(login);
    expect(autenticado?.perfil).toBe("keyuser_resolve");

    // Senha incorreta deve ser recusada
    const errada = await servico.autenticar(TENANT_GUIMARAES, "guimaraes", login, "senha_invalida");
    expect(errada).toBeNull();
  });

  it("bloqueia o login quando o usuário estiver inativo", async () => {
    const repo = new RegistrosMemoria();
    const servico = new ServicoUsuarios(repo);

    await servico.garantirUsuario(TENANT_GUIMARAES, "guimaraes", {
      login,
      nome: "Valdenir Oliane (Resolve)",
      perfil: "keyuser_resolve",
      senha,
      ativo: false,
    });

    const autenticado = await servico.autenticar(TENANT_GUIMARAES, "guimaraes", login, senha);
    expect(autenticado).toBeNull();
  });
});
