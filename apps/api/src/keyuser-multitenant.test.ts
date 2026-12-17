import { RegistrosMemoria } from "@plataforma/db";
import { describe, expect, it } from "vitest";
import { ServicoUsuarios } from "./usuarios.ts";

describe("Key User de Imóveis e Isolamento Multitenant - Backend", () => {
  const TENANT_GUIMARAES = "a0000000-0000-4000-8000-000000000001";

  const senha = "senha-keyuser-ficticia";

  it("mantém o perfil restrito do usuário guimaraes ao autenticar", async () => {
    const repo = new RegistrosMemoria();
    const servico = new ServicoUsuarios(repo);

    const criado = await servico.garantirUsuario(TENANT_GUIMARAES, "guimaraes", {
      login: "guimaraes",
      nome: "Key User - Imóveis (Guimarães)",
      perfil: "keyuser_imoveis",
      senha,
      ativo: true,
    });

    expect(criado.login).toBe("guimaraes");
    expect(criado.perfil).toBe("keyuser_imoveis");
    expect(criado.ativo).toBe(true);

    // Autentica com sucesso
    const autenticado = await servico.autenticar(TENANT_GUIMARAES, "guimaraes", "guimaraes", senha);
    expect(autenticado).not.toBeNull();
    expect(autenticado?.login).toBe("guimaraes");
    expect(autenticado?.perfil).toBe("keyuser_imoveis");
    expect(autenticado?.versao).toBe(criado.versao);

    // Senha errada falha
    const errada = await servico.autenticar(TENANT_GUIMARAES, "guimaraes", "guimaraes", "senha_incorreta");
    expect(errada).toBeNull();
    expect(await servico.autenticar(TENANT_GUIMARAES, "guimaraes", "admin", "123456")).toBeNull();
    expect(await servico.autenticar(TENANT_GUIMARAES, "guimaraes", "guimaraes", "123456")).toBeNull();
  });

  it("respeita o bloqueio do usuário guimaraes", async () => {
    const servico = new ServicoUsuarios(new RegistrosMemoria());
    await servico.garantirUsuario(TENANT_GUIMARAES, "guimaraes", {
      login: "guimaraes",
      nome: "Key User de teste",
      perfil: "keyuser_imoveis",
      senha,
      ativo: false,
    });

    expect(await servico.autenticar(TENANT_GUIMARAES, "guimaraes", "guimaraes", senha)).toBeNull();
    expect(await servico.listar(TENANT_GUIMARAES, "guimaraes")).toMatchObject([
      { login: "guimaraes", perfil: "keyuser_imoveis", ativo: false },
    ]);
  });
});
