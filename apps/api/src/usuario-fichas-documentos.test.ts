import { RegistrosMemoria } from "@plataforma/db";
import { describe, expect, it } from "vitest";
import { ServicoUsuarios } from "./usuarios.ts";

describe("Usuário Administrador Casa Nova - fichasedocumentos.cni@gmail.com", () => {
  const TENANT_CASANOVA = "a0000000-0000-4000-8000-000000000001";
  const CHAVE_SITE = "casanova";
  const SENHA_OFICIAL = "#010203Verdao";

  it("garante e autentica o usuário fichasedocumentos.cni@gmail.com com perfil administrador", async () => {
    const repo = new RegistrosMemoria();
    const servico = new ServicoUsuarios(repo);

    const criado = await servico.garantirUsuario(TENANT_CASANOVA, CHAVE_SITE, {
      login: "fichasedocumentos.cni@gmail.com",
      nome: "Fichas e Documentos CNI",
      perfil: "administrador",
      perfis: ["administrador", "gerente", "corretor", "cliente", "vendedor", "keyuser_resolve", "keyuser_imoveis"],
      perfilAtivo: "administrador",
      senha: SENHA_OFICIAL,
      ativo: true,
    });

    expect(criado.login).toBe("fichasedocumentos.cni@gmail.com");
    expect(criado.perfil).toBe("administrador");
    expect(criado.perfis).toContain("administrador");
    expect(criado.ativo).toBe(true);

    // Autentica com sucesso
    const autenticado = await servico.autenticar(
      TENANT_CASANOVA,
      CHAVE_SITE,
      "fichasedocumentos.cni@gmail.com",
      SENHA_OFICIAL,
    );
    expect(autenticado).not.toBeNull();
    expect(autenticado?.login).toBe("fichasedocumentos.cni@gmail.com");
    expect(autenticado?.perfil).toBe("administrador");

    // Senha errada é rejeitada
    const errada = await servico.autenticar(
      TENANT_CASANOVA,
      CHAVE_SITE,
      "fichasedocumentos.cni@gmail.com",
      "senhaIncorreta123",
    );
    expect(errada).toBeNull();
  });

  it("permite autenticação pelo alias fichasedocumentos.cni", async () => {
    const repo = new RegistrosMemoria();
    const servico = new ServicoUsuarios(repo);

    await servico.garantirUsuario(TENANT_CASANOVA, CHAVE_SITE, {
      login: "fichasedocumentos.cni",
      nome: "Fichas e Documentos CNI",
      perfil: "administrador",
      perfis: ["administrador", "gerente", "corretor", "cliente", "vendedor"],
      perfilAtivo: "administrador",
      senha: SENHA_OFICIAL,
      ativo: true,
    });

    const autenticado = await servico.autenticar(TENANT_CASANOVA, CHAVE_SITE, "fichasedocumentos.cni", SENHA_OFICIAL);
    expect(autenticado).not.toBeNull();
    expect(autenticado?.login).toBe("fichasedocumentos.cni");
    expect(autenticado?.perfil).toBe("administrador");
  });
});
