import { RegistrosMemoria } from "@plataforma/db";
import { describe, expect, it } from "vitest";
import { ServicoPortal } from "./index.ts";

const tenant = "00000000-0000-4000-8000-000000000001";
const empresa = "00000000-0000-4000-8000-000000000011";
const escopo = { tenant, empresa, ator: "equipe-ficticia" };
const outro = { ...escopo, empresa: "00000000-0000-4000-8000-000000000012" };
async function preparar() {
  const repo = new RegistrosMemoria();
  const s = new ServicoPortal(repo, false, () => new Date("2026-11-01T12:00:00Z"));
  const { cliente } = await s.convidar(escopo, { nome: "Pessoa fictícia", login: "pessoa-a", papel: "locatario" });
  const contrato = await s.contrato(escopo, {
    clienteId: cliente.id,
    referencia: "LOC-TESTE",
    titulo: "Locação fictícia",
    inicio: "2026-11-01",
    texto: "Texto contratual fictício inicial.",
  });
  return { repo, s, cliente, contrato };
}
describe("Manutenção do portal com histórico e isolamento", () => {
  it("edita cadastro sem trocar papel ou vínculo e rejeita versão antiga e login duplicado", async () => {
    const { s, cliente } = await preparar();
    const d = { nome: "Nome atualizado", login: "novo-login", revisao: 1 };
    const atualizado = await s.editarCliente(escopo, cliente.id, d);
    expect(atualizado).toMatchObject({ nome: d.nome, login: d.login, revisaoCadastro: 2, papel: "locatario" });
    expect(JSON.stringify(atualizado)).not.toContain("Hash");
    await expect(s.editarCliente(escopo, cliente.id, d)).rejects.toMatchObject({ status: 409 });
    await expect(s.editarCliente(outro, cliente.id, { ...d, revisao: 2 })).rejects.toMatchObject({ status: 404 });
    await s.convidar(escopo, { nome: "Outra pessoa", login: "ocupado", papel: "cliente" });
    await expect(s.editarCliente(escopo, cliente.id, { ...d, login: "ocupado", revisao: 2 })).rejects.toThrow(/Login/);
    await expect(
      s.editarCliente(escopo, cliente.id, { ...d, papel: "comprador", revisao: 2 } as typeof d),
    ).rejects.toThrow();
  });
  it("troca de login revoga sessão anterior e preserva a senha existente", async () => {
    const { s, cliente } = await preparar();
    const convite = await s.recuperar(escopo, cliente.id);
    await s.ativar(tenant, empresa, convite.codigo, "Senha-ficticia-2026");
    const login = (await s.entrar(tenant, empresa, cliente.login, "Senha-ficticia-2026"))!;
    await s.editarCliente(escopo, cliente.id, { revisao: 1, nome: cliente.nome, login: "novo-login" });
    expect(await s.validar(login.token)).toBeNull();
    expect(await s.entrar(tenant, empresa, cliente.login, "Senha-ficticia-2026")).toBeNull();
    expect(await s.entrar(tenant, empresa, "novo-login", "Senha-ficticia-2026")).not.toBeNull();
  });
  it("reativa somente acesso desativado e exige nova ativação", async () => {
    const { s, cliente } = await preparar();
    await expect(s.reativarCliente(escopo, cliente.id)).rejects.toMatchObject({ status: 409 });
    await s.desativar(escopo, cliente.id);
    const convite = await s.reativarCliente(escopo, cliente.id);
    expect(convite.cliente.ativo).toBe(true);
    expect(convite.codigo.length).toBeGreaterThan(20);
    expect(await s.entrar(tenant, empresa, cliente.login, "Senha-ficticia-2026")).toBeNull();
    await s.ativar(tenant, empresa, convite.codigo, "Senha-ficticia-2026");
    expect(await s.entrar(tenant, empresa, cliente.login, "Senha-ficticia-2026")).not.toBeNull();
  });
  it("preserva versão anterior do contrato, bloqueia concorrência e contrato conferido", async () => {
    const { s, repo, contrato } = await preparar();
    const d = {
      revisao: 1,
      referencia: contrato.referencia,
      titulo: "Título corrigido",
      inicio: contrato.inicio,
      texto: "Texto contratual fictício corrigido.",
    };
    expect(await s.editarContrato(escopo, contrato.id, d)).toMatchObject({ revisao: 2, titulo: d.titulo });
    const versoes = await repo.transacao(tenant, (tx) =>
      tx.listar<{ contrato: { texto: string } }>("contrato.versao", empresa),
    );
    expect(versoes[0]?.contrato.texto).toBe(contrato.texto);
    await expect(s.editarContrato(escopo, contrato.id, d)).rejects.toMatchObject({ status: 409 });
    await expect(s.editarContrato(outro, contrato.id, { ...d, revisao: 2 })).rejects.toMatchObject({ status: 404 });
    await expect(
      s.confirmarContrato(escopo, contrato.id, { data: "2026-11-01", evidencia: "Conferência de versão antiga" }),
    ).rejects.toMatchObject({ status: 409 });
    expect((await s.versoesContrato(escopo, contrato.id)).total).toBe(1);
    await expect(s.versoesContrato(outro, contrato.id)).rejects.toMatchObject({ status: 404 });
    await s.confirmarContrato(escopo, contrato.id, {
      data: "2026-11-01",
      evidencia: "Conferência fictícia do contrato",
      revisao: 2,
    });
    await expect(s.editarContrato(escopo, contrato.id, { ...d, revisao: 2 })).rejects.toThrow(/conferido/);
  });
  it("exclui PDF do portal de modo recuperável, impede download e permite restaurar", async () => {
    const { s, cliente } = await preparar();
    const convite = await s.recuperar(escopo, cliente.id);
    await s.ativar(tenant, empresa, convite.codigo, "Senha-ficticia-2026");
    const login = (await s.entrar(tenant, empresa, cliente.login, "Senha-ficticia-2026"))!;
    const sessao = (await s.validar(login.token))!;
    const doc = await s.publicarDocumento(escopo, {
      clienteId: cliente.id,
      nome: "ficticio.pdf",
      base64: Buffer.from("%PDF-1.4 ficticio").toString("base64"),
    });
    await expect(s.manterDocumento(outro, doc.id, { revisao: 1, acao: "arquivar" })).rejects.toMatchObject({
      status: 404,
    });
    await s.manterDocumento(escopo, doc.id, { revisao: 1, acao: "renomear", nome: "corrigido.pdf" });
    await s.manterDocumento(escopo, doc.id, { revisao: 2, acao: "arquivar" });
    expect((await s.painel(sessao)).documentos).toHaveLength(0);
    expect((await s.resumo(escopo)).documentos[0]).toMatchObject({ arquivado: true, nome: "corrigido.pdf" });
    await expect(s.baixarDocumento(sessao, doc.id)).rejects.toMatchObject({ status: 404 });
    await expect(s.manterDocumento(escopo, doc.id, { revisao: 2, acao: "restaurar" })).rejects.toMatchObject({
      status: 409,
    });
    await s.manterDocumento(escopo, doc.id, { revisao: 3, acao: "restaurar" });
    expect((await s.baixarDocumento(sessao, doc.id)).base64).toBe(Buffer.from("%PDF-1.4 ficticio").toString("base64"));
    expect((await s.painel(sessao)).documentos).toHaveLength(1);
  });
});
