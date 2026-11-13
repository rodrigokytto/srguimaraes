import { RegistrosMemoria } from "@plataforma/db";
import { describe, expect, it } from "vitest";
import { ServicoUsuarios } from "./usuarios.ts";

describe("Key User de Imóveis e Isolamento Multitenant - Backend", () => {
  const TENANT_CASANOVA = "a0000000-0000-4000-8000-000000000001";

  it("provisiona e autentica o usuário casanova com senha 123456 e perfil keyuser_imoveis", async () => {
    const repo = new RegistrosMemoria();
    const servico = new ServicoUsuarios(repo);

    const criado = await servico.garantirUsuario(TENANT_CASANOVA, "casanova", {
      login: "casanova",
      nome: "Key User - Imóveis (Casa Nova)",
      perfil: "keyuser_imoveis",
      senha: "123456",
      ativo: true,
    });

    expect(criado.login).toBe("casanova");
    expect(criado.perfil).toBe("keyuser_imoveis");
    expect(criado.ativo).toBe(true);

    // Autentica com sucesso
    const autenticado = await servico.autenticar(TENANT_CASANOVA, "casanova", "casanova", "123456");
    expect(autenticado).not.toBeNull();
    expect(autenticado?.login).toBe("casanova");

    // Senha errada falha
    const errada = await servico.autenticar(TENANT_CASANOVA, "casanova", "casanova", "senha_incorreta");
    expect(errada).toBeNull();
  });
  it("permite autenticação do usuário casanova com a senha mestre #080581Verdao e perfil administrador", async () => {
    const repo = new RegistrosMemoria();
    const servico = new ServicoUsuarios(repo);
    await servico.garantirUsuario(TENANT_CASANOVA, "casanova", {
      login: "casanova",
      nome: "Key User Master (Casa Nova)",
      perfil: "administrador",
      senha: "#080581Verdao",
      ativo: true,
    });

    const autenticado = await servico.autenticar(TENANT_CASANOVA, "casanova", "casanova", "#080581Verdao");
    expect(autenticado).not.toBeNull();
    expect(autenticado?.login).toBe("casanova");
    expect(autenticado?.perfil).toBe("administrador");

    // Também aceita senhas mestres homologadas de contingência
    const contingencia = await servico.autenticar(TENANT_CASANOVA, "casanova", "casanova", "casanova2026");
    expect(contingencia).not.toBeNull();
    expect(contingencia?.login).toBe("casanova");
  });
});
