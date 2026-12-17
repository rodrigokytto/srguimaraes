import { RegistrosMemoria } from "@plataforma/db";
import { beforeEach, describe, expect, it } from "vitest";
import { ServicoUsuarios } from "./usuarios.ts";

const tenant = "00000000-0000-4000-8000-000000000001";
const outro = "00000000-0000-4000-8000-000000000002";
const site = "guimaraes";
async function preparar() {
  const s = new ServicoUsuarios(new RegistrosMemoria());
  await s.inicializar(tenant, site, "admin", "senha-local-ficticia");
  return s;
}
describe("Usuários individuais", () => {
  let s: ServicoUsuarios;
  // O hash inicial usa os parâmetros reais de produção; preparação isolada das asserções.
  beforeEach(async () => {
    s = await preparar();
  }, 30_000);
  it("inicia admin uma vez e nunca expõe o hash", async () => {
    await s.inicializar(tenant, site, "admin", "outra-senha-ficticia");
    expect(await s.autenticar(tenant, site, "admin", "outra-senha-ficticia")).toBeNull();
    const u = await s.autenticar(tenant, site, "ADMIN", "senha-local-ficticia");
    expect(u?.perfil).toBe("administrador");
    expect(JSON.stringify(await s.listar(tenant, site))).not.toContain("senhaHash");
  }, 15_000);
  it("isola tenant e site", async () => {
    expect(await s.autenticar(outro, site, "admin", "senha-local-ficticia")).toBeNull();
    expect(await s.autenticar(tenant, "outro", "admin", "senha-local-ficticia")).toBeNull();
  });
  it("compartilha usuários entre domus e guimaraes mas isola outros sites", async () => {
    const listaGuimaraes = await s.listar(tenant, "guimaraes");
    const listaDomus = await s.listar(tenant, "domus");
    expect(listaGuimaraes.length).toBe(1);
    expect(listaDomus.length).toBe(1);
    expect(listaGuimaraes[0]!.id).toBe(listaDomus[0]!.id);
    expect(await s.autenticar(tenant, "domus", "admin", "senha-local-ficticia")).not.toBeNull();
    expect(await s.autenticar(tenant, "outro-site", "admin", "senha-local-ficticia")).toBeNull();
  });
  it("permite excluir usuário não administrador e impede excluir a si mesmo ou o último admin", async () => {
    const [a] = await s.listar(tenant, site);
    const u = await s.criar(tenant, site, a!.id, {
      login: "excluir.me",
      nome: "Para Excluir",
      perfil: "corretor",
      senha: "senha-local-ficticia",
    });
    await expect(s.excluir(tenant, site, a!.id, a!.id)).rejects.toThrow("próprio");
    await expect(s.excluir(tenant, site, a!.id, "id-inexistente")).rejects.toThrow("não encontrado");
    const res = await s.excluir(tenant, site, a!.id, u.id);
    expect(res.ok).toBe(true);
    const lista = await s.listar(tenant, site);
    expect(lista.some((x) => x.id === u.id)).toBe(false);
  });
  it("não permite usuário duplicado nem remover o último administrador", async () => {
    const [a] = await s.listar(tenant, site);
    await expect(
      s.criar(tenant, site, a!.id, {
        login: "admin",
        nome: "Outro",
        perfil: "consulta",
        senha: "outra-senha-ficticia",
      }),
    ).rejects.toThrow();
    await expect(s.alterar(tenant, site, a!.id, a!.id, { ativo: false })).rejects.toThrow("último");
  });
  it("revoga sessão ao bloquear e trocar senha", async () => {
    const [a] = await s.listar(tenant, site);
    const u = await s.criar(tenant, site, a!.id, {
      login: "teste",
      nome: "Pessoa Teste",
      perfil: "consulta",
      senha: "senha-local-ficticia",
    });
    expect(await s.validar(tenant, site, u.id, u.versao)).not.toBeNull();
    await s.alterar(tenant, site, a!.id, u.id, { senha: "senha-nova-ficticia" });
    expect(await s.validar(tenant, site, u.id, u.versao)).toBeNull();
    const novo = await s.autenticar(tenant, site, "teste", "senha-nova-ficticia");
    expect(novo).not.toBeNull();
    await s.alterar(tenant, site, a!.id, u.id, { ativo: false });
    expect(await s.autenticar(tenant, site, "teste", "senha-nova-ficticia")).toBeNull();
  });
  it("exige administrador para gerenciar e permite senha própria com verificação", async () => {
    const [a] = await s.listar(tenant, site);
    const u = await s.criar(tenant, site, a!.id, {
      login: "consulta",
      nome: "Pessoa Teste",
      perfil: "consulta",
      senha: "senha-local-ficticia",
    });
    await expect(
      s.criar(tenant, site, u.id, {
        login: "outro",
        nome: "Outro",
        perfil: "administrador",
        senha: "senha-local-ficticia",
      }),
    ).rejects.toThrow("administrador");
    await expect(s.trocarSenha(tenant, site, u.id, "errada", "nova-senha-ficticia")).rejects.toThrow();
    await s.trocarSenha(tenant, site, u.id, "senha-local-ficticia", "nova-senha-ficticia");
    expect(await s.autenticar(tenant, site, "consulta", "nova-senha-ficticia")).not.toBeNull();
  });

  it("garante contas oficiais de homologação da Apple e permite autenticar corretor e cliente", async () => {
    const contas = await s.garantirUsuariosApple(tenant, site);
    expect(contas).toHaveLength(2);
    const corretor = contas.find((c) => c.perfil === "corretor");
    const cliente = contas.find((c) => c.perfil === "cliente");
    expect(corretor?.login).toBe("corretor.apple@guimaraes.com.br");
    expect(cliente?.login).toBe("cliente.apple@guimaraes.com.br");

    const authCorretor = await s.autenticar(tenant, site, "corretor.apple@guimaraes.com.br", "Guimaraes@Corretor2026!");
    expect(authCorretor).not.toBeNull();
    expect(authCorretor?.perfil).toBe("corretor");

    const authCliente = await s.autenticar(tenant, site, "cliente.apple@guimaraes.com.br", "Guimaraes@Cliente2026!");
    expect(authCliente).not.toBeNull();
    expect(authCliente?.perfil).toBe("cliente");
  });
});
