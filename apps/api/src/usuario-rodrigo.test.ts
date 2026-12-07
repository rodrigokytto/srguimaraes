import { RegistrosMemoria } from "@plataforma/db";
import { describe, expect, it } from "vitest";
import { provisaoPorSegredo } from "./login-mestre.ts";
import { CONTAS_HOMOLOGACAO_MESTRES, ServicoUsuarios } from "./usuarios.ts";

describe("Usuário Rodrigo Gonçalves - Acesso apps móveis e painel", () => {
  const TENANT_CASANOVA = "00000000-0000-4000-8000-000000000001";
  const CHAVE_SITE = "casanova";
  const SENHA_OFICIAL = "#010203Verdao";

  it("garante e autentica rodrigo.goncalves@kytto.com.br com todos os perfis", async () => {
    const repo = new RegistrosMemoria();
    const servico = new ServicoUsuarios(repo);

    await servico.garantirUsuariosMestres(TENANT_CASANOVA, CHAVE_SITE);

    const autenticado = await servico.autenticar(
      TENANT_CASANOVA,
      CHAVE_SITE,
      "rodrigo.goncalves@kytto.com.br",
      SENHA_OFICIAL,
    );
    expect(autenticado).not.toBeNull();
    expect(autenticado?.login).toBe("rodrigo.goncalves@kytto.com.br");
    expect(autenticado?.nome).toBe("Rodrigo Gonçalves");
    expect(autenticado?.perfil).toBe("administrador");
    expect(autenticado?.perfis).toContain("administrador");
    expect(autenticado?.perfis).toContain("gerente");
    expect(autenticado?.perfis).toContain("corretor");
    expect(autenticado?.perfis).toContain("cliente");
    expect(autenticado?.perfis).toContain("vendedor");
    expect(autenticado?.perfis).toContain("keyuser_resolve");
    expect(autenticado?.perfis).toContain("keyuser_imoveis");
    expect(autenticado?.ativo).toBe(true);

    // Senha incorreta é rejeitada
    const errada = await servico.autenticar(
      TENANT_CASANOVA,
      CHAVE_SITE,
      "rodrigo.goncalves@kytto.com.br",
      "senhaIncorreta123",
    );
    expect(errada).toBeNull();
  });

  it("permite autenticação pelo alias rodrigo.goncalves", async () => {
    const repo = new RegistrosMemoria();
    const servico = new ServicoUsuarios(repo);

    await servico.garantirUsuariosMestres(TENANT_CASANOVA, CHAVE_SITE);

    const autenticado = await servico.autenticar(TENANT_CASANOVA, CHAVE_SITE, "rodrigo.goncalves", SENHA_OFICIAL);
    expect(autenticado).not.toBeNull();
    expect(autenticado?.login).toBe("rodrigo.goncalves");
    expect(autenticado?.perfil).toBe("administrador");
  });

  it("provê perfis completos via provisaoPorSegredo com IMOB_SENHA_PAINEL ou RODRIGO_SENHA", () => {
    const ambiente = { IMOB_SENHA_PAINEL: "segredo-painel-123", RODRIGO_SENHA: SENHA_OFICIAL };

    // Com IMOB_SENHA_PAINEL
    const prov1 = provisaoPorSegredo("rodrigo.goncalves@kytto.com.br", "segredo-painel-123", ambiente, CHAVE_SITE);
    expect(prov1).not.toBeNull();
    expect(prov1?.perfil).toBe("administrador");
    expect(prov1?.perfis).toContain("corretor");
    expect(prov1?.perfis).toContain("cliente");

    // Com RODRIGO_SENHA
    const prov2 = provisaoPorSegredo("rodrigo.goncalves@kytto.com.br", SENHA_OFICIAL, ambiente, CHAVE_SITE);
    expect(prov2).not.toBeNull();
    expect(prov2?.login).toBe("rodrigo.goncalves@kytto.com.br");
    expect(prov2?.perfis).toContain("administrador");
  });

  it("garante que CONTAS_HOMOLOGACAO_MESTRES contém as contas esperadas", () => {
    const logins = CONTAS_HOMOLOGACAO_MESTRES.map((c) => c.login);
    expect(logins).toContain("rodrigo.goncalves@kytto.com.br");
    expect(logins).toContain("rodrigo.goncalves");
    expect(logins).toContain("fichasedocumentos.cni@gmail.com");
    expect(logins).toContain("fichasedocumentos.cni");
  });
});
