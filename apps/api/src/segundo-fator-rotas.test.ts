import Fastify from "fastify";
import { expect, it, vi } from "vitest";
import type { ServicoSegundoFator } from "./segundo-fator.ts";
import { registrarSegundoFator } from "./segundo-fator-rotas.ts";
import type { ServicoUsuarios } from "./usuarios.ts";

it("exige sessão, rejeita escolha de outro contexto e renova somente a versão confirmada", async () => {
  const app = Fastify();
  const preparar = vi.fn(async () => ({ chave: "CHAVE-FICTICIA", expiraEm: 123 }));
  const confirmar = vi.fn(async () => ({ versao: 2, codigosRecuperacao: ["codigo-ficticio"] }));
  const emitir = vi.fn(async () => ({ token: "sessao-ficticia", expiraEm: 999 }));
  registrarSegundoFator(app, {
    sessao: async (cabecalho) =>
      cabecalho === "Bearer teste"
        ? {
            tenantId: "tenant-ficticio",
            site: "teste",
            usuarioId: "usuario-ficticio",
            versaoUsuario: 1,
            permissoes: [],
            expiraEm: 999,
          }
        : null,
    usuarios: { prepararSegundoFator: preparar } as unknown as ServicoUsuarios,
    fator: {
      disponivel: true,
      confirmar,
      estado: async () => ({ disponivel: true, ativo: false, recuperacoesRestantes: 0 }),
    } as unknown as ServicoSegundoFator,
    renovar: emitir,
  });
  try {
    expect((await app.inject({ url: "/painel/segundo-fator" })).statusCode).toBe(401);
    const headers = { authorization: "Bearer teste" };
    const proibida = await app.inject({
      method: "POST",
      url: "/painel/segundo-fator/preparar",
      headers,
      payload: { senhaAtual: "senha-ficticia", usuarioId: "outro" },
    });
    expect(proibida.statusCode).toBe(400);
    expect(preparar).not.toHaveBeenCalled();
    const p = await app.inject({
      method: "POST",
      url: "/painel/segundo-fator/preparar",
      headers,
      payload: { senhaAtual: "senha-ficticia" },
    });
    expect(p.statusCode).toBe(200);
    expect(p.headers["cache-control"]).toBe("no-store");
    expect(preparar).toHaveBeenCalledWith(
      { tenant: "tenant-ficticio", site: "teste", usuarioId: "usuario-ficticio", versao: 1 },
      "senha-ficticia",
    );
    const r = await app.inject({
      method: "POST",
      url: "/painel/segundo-fator/confirmar",
      headers,
      payload: { codigo: "123456" },
    });
    expect(r.statusCode).toBe(200);
    expect(emitir).toHaveBeenCalledWith(expect.objectContaining({ usuarioId: "usuario-ficticio" }), 2);
    const estado = await app.inject({ url: "/painel/segundo-fator", headers });
    expect(estado.body).not.toContain("CHAVE");
    expect(estado.body).not.toContain("codigo-ficticio");
  } finally {
    await app.close();
  }
});

it("indisponibilidade do cofre não consome código nem inicia alteração", async () => {
  const app = Fastify(),
    confirmar = vi.fn();
  registrarSegundoFator(app, {
    sessao: async () => ({
      tenantId: "tenant-ficticio",
      site: "teste",
      usuarioId: "usuario-ficticio",
      versaoUsuario: 1,
      permissoes: [],
      expiraEm: 999,
    }),
    usuarios: {} as ServicoUsuarios,
    fator: { disponivel: false, confirmar } as unknown as ServicoSegundoFator,
    renovar: async () => ({ token: "ficticio", expiraEm: 999 }),
  });
  try {
    const r = await app.inject({
      method: "POST",
      url: "/painel/segundo-fator/confirmar",
      payload: { codigo: "123456" },
    });
    expect(r.statusCode).toBe(503);
    expect(confirmar).not.toHaveBeenCalled();
  } finally {
    await app.close();
  }
});
