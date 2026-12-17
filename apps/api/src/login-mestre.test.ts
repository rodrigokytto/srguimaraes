import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { destinoAposLogin, perfilPermitido, perfisDoUsuario, provisaoPorSegredo } from "./login-mestre.ts";

const ambiente = { IMOB_SENHA_PAINEL: "segredo-do-cofre", RESOLVE_SENHA_USUARIO: "segredo-resolve" };

describe("login por segredo do ambiente", () => {
  it("aceita login mestre só com a senha do Secret Manager", () => {
    expect(provisaoPorSegredo("admin", "segredo-do-cofre", ambiente, "guimaraes")?.perfil).toBe("administrador");
    expect(provisaoPorSegredo("rodrigo.goncalves", "segredo-do-cofre", ambiente, "guimaraes")?.nome).toBe(
      "Rodrigo Gonçalves",
    );
    expect(provisaoPorSegredo("admin", "outra", ambiente, "guimaraes")).toBeNull();
  });

  it("ggamas entra com os 4 perfis da homologação; rodrigo com os 5", () => {
    const g = provisaoPorSegredo("ggamas@gmail.com", "segredo-do-cofre", ambiente, "domus");
    expect(g?.perfil).toBe("gerente");
    expect(g?.perfis).toEqual(["corretor", "cliente", "vendedor", "gerente"]);
    const r = provisaoPorSegredo("rodrigo.goncalves@kytto.com.br", "segredo-do-cofre", ambiente, "guimaraes");
    expect(r?.perfis).toContain("corretor");
    expect(provisaoPorSegredo("admin", "segredo-do-cofre", ambiente, "domus")?.nome).toBe("Administrador Domus");
  });

  it("sem segredo no ambiente, nenhuma senha abre a conta mestre", () => {
    expect(provisaoPorSegredo("admin", "", {}, "guimaraes")).toBeNull();
    expect(provisaoPorSegredo("admin", "guimaraes2026", {}, "guimaraes")).toBeNull();
  });

  it("key user da Resolve só entra com RESOLVE_SENHA_USUARIO definido", () => {
    expect(provisaoPorSegredo("valoliane@gmail.com", "segredo-resolve", ambiente, "guimaraes")?.perfil).toBe(
      "keyuser_resolve",
    );
    expect(provisaoPorSegredo("valoliane@gmail.com", "segredo-resolve", {}, "guimaraes")).toBeNull();
  });

  it("login fora da lista não ganha conta por segredo", () => {
    expect(provisaoPorSegredo("rodrigo.silva", "segredo-do-cofre", ambiente, "guimaraes")).toBeNull();
  });
});

describe("perfis e troca de perfil", () => {
  it("perfis vêm do cadastro, nunca do texto do login", () => {
    expect(perfisDoUsuario({ login: "rodrigo.silva", perfil: "corretor" })).toEqual(["corretor"]);
    expect(perfisDoUsuario({ login: "x", perfil: "gerente", perfis: ["corretor", "gerente"] })).toEqual([
      "corretor",
      "gerente",
    ]);
  });

  it("só troca para perfil que o usuário tem", () => {
    expect(perfilPermitido({ login: "c", perfil: "cliente" }, "administrador")).toBe(false);
    expect(perfilPermitido({ login: "gerente", perfil: "gerente", perfis: ["gerente"] }, "administrador")).toBe(false);
    expect(perfilPermitido({ login: "admin", perfil: "administrador" }, "corretor")).toBe(true);
    expect(perfilPermitido({ login: "g", perfil: "gerente", perfis: ["corretor", "gerente"] }, "corretor")).toBe(true);
  });

  it("destino depende do perfil, não do login", () => {
    expect(destinoAposLogin("keyuser_resolve")).toBe("/plataforma/resolve");
    expect(destinoAposLogin("administrador")).toBe("/plataforma/vistorias");
    expect(destinoAposLogin("corretor")).toBe("/painel");
  });
});

describe("nenhuma senha escrita no servidor", () => {
  it("servidor.ts não compara senha com texto fixo", () => {
    const fonte = readFileSync(fileURLToPath(new URL("./servidor.ts", import.meta.url)), "utf8");
    expect(fonte).not.toMatch(/senha\w*\s*===\s*["'`]/i);
    expect(fonte).not.toMatch(/senha:\s*["'`][^"'`]+["'`]/);
    expect(fonte).not.toMatch(/\?\?\s*["'`]guimaraes2026["'`]/);
    expect(fonte).not.toMatch(/Verdao/);
  });
});
