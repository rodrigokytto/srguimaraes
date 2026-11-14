import { RegistrosMemoria } from "@plataforma/db";
import { describe, expect, it } from "vitest";
import { ServicoUsuarios } from "./usuarios.ts";

describe("Key User de Imóveis e Isolamento Multitenant - Backend", () => {
  const TENANT_CASANOVA = "a0000000-0000-4000-8000-000000000001";

  it("provisiona e autentica o usuário casanova com senha cadastrada e perfil keyuser_imoveis", async () => {
    const repo = new RegistrosMemoria();
    const servico = new ServicoUsuarios(repo);

    const criado = await servico.garantirUsuario(TENANT_CASANOVA, "casanova", {
      login: "casanova",
      nome: "Key User - Imóveis (Casa Nova)",
      perfil: "keyuser_imoveis",
      senha: "Senha-ficticia-para-o-teste",
      ativo: true,
    });

    expect(criado.login).toBe("casanova");
    expect(criado.perfil).toBe("keyuser_imoveis");
    expect(criado.ativo).toBe(true);

    // Autentica com sucesso
    const autenticado = await servico.autenticar(
      TENANT_CASANOVA,
      "casanova",
      "casanova",
      "Senha-ficticia-para-o-teste",
    );
    expect(autenticado).not.toBeNull();
    expect(autenticado?.login).toBe("casanova");
    expect(autenticado?.perfil).toBe("keyuser_imoveis");
    expect(await servico.autenticar(TENANT_CASANOVA, "casanova", "admin", "123456")).toBeNull();
    expect(await servico.autenticar(TENANT_CASANOVA, "casanova", "casanova", "123456")).toBeNull();

    // Senha errada falha
    const errada = await servico.autenticar(TENANT_CASANOVA, "casanova", "casanova", "senha_incorreta");
    expect(errada).toBeNull();
  });
});
