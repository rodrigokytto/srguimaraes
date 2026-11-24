import { renderToString } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { ErroPainel } from "../painel/Resumo";
import { Erro } from "./comum";

describe("Componentes de Erro e Tratamento de Sessão (comum.tsx e Resumo.tsx)", () => {
  it("trata erro de permissão sem mascarar como 'sessão expirou' em Erro (plataforma)", () => {
    const html = renderToString(<Erro mensagem="Permissão necessária: imoveis.criar" />);
    expect(html).toContain("Acesso restrito: seu perfil de usuário não tem permissão");
    expect(html).toContain("Permissão necessária: imoveis.criar");
    expect(html).not.toContain("Sua sessão expirou");
    expect(html).not.toContain("Entrar novamente");
  });

  it("trata erro de tenant sem mascarar como 'sessão expirou' em Erro (plataforma)", () => {
    const html = renderToString(<Erro mensagem="Tenant não identificado." />);
    expect(html).toContain("Tenant da organização não identificado");
    expect(html).not.toContain("Sua sessão expirou");
    expect(html).not.toContain("Entrar novamente");
  });

  it("exibe 'Sua sessão expirou' apenas quando o erro for real de sessão em Erro (plataforma)", () => {
    const html = renderToString(<Erro mensagem="Sua sessão expirou ou não foi identificada. Entre novamente." />);
    expect(html).toContain("Sua sessão expirou. Entre novamente para continuar.");
    expect(html).toContain("Entrar novamente");
  });

  it("trata erro de permissão sem mascarar como 'sessão expirou' em ErroPainel (painel)", () => {
    const html = renderToString(<ErroPainel mensagem="Permissão necessária: financeiro.extrato" />);
    expect(html).toContain("Acesso restrito: seu perfil de usuário não possui permissão");
    expect(html).toContain("Permissão necessária: financeiro.extrato");
    expect(html).not.toContain("Sua sessão expirou");
    expect(html).not.toContain("Entrar de novo");
  });

  it("exibe 'Sua sessão expirou' em ErroPainel apenas para autenticação inválida", () => {
    const html = renderToString(<ErroPainel mensagem="Sessão expirada. Entre de novo." />);
    expect(html).toContain("Sua sessão expirou. Entre de novo.");
    expect(html).toContain("Entrar de novo");
  });
});
