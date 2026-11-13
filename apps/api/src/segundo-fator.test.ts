import { RegistrosMemoria } from "@plataforma/db";
import { beforeEach, describe, expect, it } from "vitest";
import { codigoTemporal, ServicoSegundoFator } from "./segundo-fator.ts";
import { ServicoUsuarios } from "./usuarios.ts";

const tenant = "00000000-0000-4000-8000-000000000071";
const outro = "00000000-0000-4000-8000-000000000072";
const senha = "senha-inteiramente-ficticia";
let agora: number;
let repo: RegistrosMemoria;
let mfa: ServicoSegundoFator;
let usuarios: ServicoUsuarios;
let ctx: { tenant: string; site: string; usuarioId: string; versao: number };
// Decodificador apenas do teste; o serviço conserva bytes cifrados, não faz parsing de URI.
function decodificar(base32: string) {
  const alfabeto = "ABCDEFGHIJKLMNOPQRSTUVWXYZ234567";
  let bits = "";
  for (const c of base32) bits += alfabeto.indexOf(c).toString(2).padStart(5, "0");
  return Buffer.from(bits.match(/.{8}/g)!.map((b) => Number.parseInt(b, 2)));
}
const codigo = (chave: string) => codigoTemporal(decodificar(chave), Math.floor(agora / 30_000));
it("confere os vetores SHA1 de oito dígitos do RFC6238, inclusive além de 2038", () => {
  const segredo = Buffer.from("12345678901234567890");
  for (const [segundos, esperado] of [
    [59, "94287082"],
    [1111111109, "07081804"],
    [1111111111, "14050471"],
    [1234567890, "89005924"],
    [2000000000, "69279037"],
    [20000000000, "65353130"],
  ] as const)
    expect(codigoTemporal(segredo, Math.floor(segundos / 30), 8)).toBe(esperado);
});

it("confere os vetores HOTP e preserva seis dígitos inclusive zeros à esquerda", () => {
  const segredo = Buffer.from("12345678901234567890");
  ["755224", "287082", "359152", "969429", "338314", "254676", "287922", "162583", "399871", "520489"].forEach(
    (v, i) => {
      expect(codigoTemporal(segredo, i)).toBe(v);
    },
  );
});

describe("contas com segundo fator e custo real de scrypt", () => {
  beforeEach(async () => {
    agora = 1_800_000_000_000;
    repo = new RegistrosMemoria();
    mfa = new ServicoSegundoFator({
      repositorio: repo,
      segredo: "chave-de-teste-ficticia-com-mais-de-32-caracteres",
      permitirMemoria: true,
      agora: () => agora,
    });
    usuarios = new ServicoUsuarios(repo, mfa);
    await usuarios.inicializar(tenant, "teste", "admin", senha);
    const [u] = await usuarios.listar(tenant, "teste");
    ctx = { tenant, site: "teste", usuarioId: u!.id, versao: u!.versao };
  }, 20_000);

  it("preserva conta sem fator; ativa só com senha e código, revogando sessões antigas", async () => {
    expect(await usuarios.autenticar(tenant, "teste", "admin", senha)).not.toBeNull();
    await expect(usuarios.prepararSegundoFator(ctx, "senha-errada")).rejects.toThrow();
    const p = await usuarios.prepararSegundoFator(ctx, senha);
    const r = await mfa.confirmar(ctx, codigo(p.chave));
    expect(r.codigosRecuperacao).toHaveLength(10);
    expect(new Set(r.codigosRecuperacao).size).toBe(10);
    expect(await usuarios.validar(tenant, "teste", ctx.usuarioId, ctx.versao)).toBeNull();
    expect(await usuarios.autenticar(tenant, "teste", "admin", senha)).toBeNull();
    agora += 30_000;
    expect(await usuarios.autenticar(tenant, "teste", "admin", senha, codigo(p.chave))).not.toBeNull();
    expect(await usuarios.autenticar(tenant, "teste", "admin", senha, codigo(p.chave))).toBeNull();
  }, 20_000);

  it("não substitui segundo fator já ativo somente com a senha primária", async () => {
    const p = await usuarios.prepararSegundoFator(ctx, senha);
    await mfa.confirmar(ctx, codigo(p.chave));
    const u = (await usuarios.listar(tenant, "teste"))[0]!;
    await expect(usuarios.prepararSegundoFator({ ...ctx, versao: u.versao }, senha)).rejects.toThrow("Desative");
    agora += 30_000;
    expect(await usuarios.autenticar(tenant, "teste", "admin", senha, codigo(p.chave))).not.toBeNull();
  }, 20_000);

  it("persiste bloqueio por conta e impede que outra instância ou rede reinicie as tentativas", async () => {
    const p = await usuarios.prepararSegundoFator(ctx, senha);
    await mfa.confirmar(ctx, codigo(p.chave));
    const u = (await usuarios.listar(tenant, "teste"))[0]!;
    for (let i = 0; i < 5; i++)
      expect(await mfa.verificarEntrada(tenant, "teste", u.id, u.versao, "invalido")).toBe(false);
    const outraInstancia = new ServicoSegundoFator({
      repositorio: repo,
      segredo: "chave-de-teste-ficticia-com-mais-de-32-caracteres",
      permitirMemoria: true,
      agora: () => agora,
    });
    agora += 30_000;
    expect(await outraInstancia.verificarEntrada(tenant, "teste", u.id, u.versao, codigo(p.chave))).toBe(false);
    agora += 15 * 60_000;
    expect(await outraInstancia.verificarEntrada(tenant, "teste", u.id, u.versao, codigo(p.chave))).toBe(true);
  }, 20_000);

  it("códigos de recuperação são uso único, concorrentes e só existem em hash no armazenamento", async () => {
    const p = await usuarios.prepararSegundoFator(ctx, senha),
      r = await mfa.confirmar(ctx, codigo(p.chave));
    const u = (await usuarios.listar(tenant, "teste"))[0]!;
    const entrada = () => mfa.verificarEntrada(tenant, "teste", u.id, u.versao, r.codigosRecuperacao[0]!);
    expect((await Promise.all([entrada(), entrada()])).filter(Boolean)).toHaveLength(1);
    const estado = await mfa.estado({ ...ctx, versao: u.versao });
    expect(estado.recuperacoesRestantes).toBe(9);
    const armazenado = await repo.transacao(tenant, (tx) => tx.obter("segundo_fator", u.id));
    const texto = JSON.stringify(armazenado);
    expect(texto).not.toContain(p.chave);
    for (const c of r.codigosRecuperacao) expect(texto).not.toContain(c);
    expect(JSON.stringify(await usuarios.listar(tenant, "teste"))).not.toContain("segredo");
    expect(JSON.stringify(estado)).not.toContain("Cifrado");
  }, 20_000);

  it("isola contexto, expira preparação e falha fechado quando perde a chave", async () => {
    const p = await usuarios.prepararSegundoFator(ctx, senha);
    await expect(mfa.confirmar({ ...ctx, tenant: outro }, codigo(p.chave))).rejects.toThrow();
    await expect(mfa.confirmar({ ...ctx, site: "outro" }, codigo(p.chave))).rejects.toThrow();
    agora += 10 * 60_000 + 1;
    await expect(mfa.confirmar(ctx, codigo(p.chave))).rejects.toThrow();
    const nova = await usuarios.prepararSegundoFator(ctx, senha);
    await mfa.confirmar(ctx, codigo(nova.chave));
    const u = (await usuarios.listar(tenant, "teste"))[0]!;
    const semCofre = new ServicoSegundoFator({ repositorio: repo, permitirMemoria: true, agora: () => agora });
    expect(await semCofre.verificarEntrada(tenant, "teste", u.id, u.versao, codigo(nova.chave))).toBe(false);
    const semVerificador = new ServicoUsuarios(repo);
    expect(await semVerificador.autenticar(tenant, "teste", "admin", senha)).toBeNull();
  }, 20_000);

  it("desativação exige senha e fator, não expõe códigos novamente e revoga versões", async () => {
    const p = await usuarios.prepararSegundoFator(ctx, senha),
      r = await mfa.confirmar(ctx, codigo(p.chave));
    const u = (await usuarios.listar(tenant, "teste"))[0]!,
      atual = { ...ctx, versao: u.versao };
    await expect(usuarios.desativarSegundoFator(atual, "senha-errada", r.codigosRecuperacao[0]!)).rejects.toThrow();
    await expect(usuarios.desativarSegundoFator(atual, senha, "errado")).rejects.toThrow();
    await expect(mfa.preparar(atual)).rejects.toThrow();
    await usuarios.desativarSegundoFator(atual, senha, r.codigosRecuperacao[0]!);
    expect(await usuarios.validar(tenant, "teste", u.id, u.versao)).toBeNull();
    const nova = (await usuarios.listar(tenant, "teste"))[0]!;
    expect(await mfa.estado({ ...ctx, versao: nova.versao })).toEqual({
      disponivel: true,
      ativo: false,
      recuperacoesRestantes: 0,
    });
    expect(await usuarios.autenticar(tenant, "teste", "admin", senha)).not.toBeNull();
  }, 20_000);

  it("tolera somente um passo de relógio e nunca volta para um passo já consumido", async () => {
    const p = await usuarios.prepararSegundoFator(ctx, senha);
    const r = await mfa.confirmar(ctx, codigo(p.chave));
    agora += 60_000;
    const passo = Math.floor(agora / 30_000),
      bytes = decodificar(p.chave);
    expect(await mfa.verificarEntrada(tenant, "teste", ctx.usuarioId, r.versao, codigoTemporal(bytes, passo - 2))).toBe(
      false,
    );
    expect(await mfa.verificarEntrada(tenant, "teste", ctx.usuarioId, r.versao, codigoTemporal(bytes, passo - 1))).toBe(
      true,
    );
    expect(await mfa.verificarEntrada(tenant, "teste", ctx.usuarioId, r.versao, codigoTemporal(bytes, passo + 1))).toBe(
      true,
    );
    expect(await mfa.verificarEntrada(tenant, "teste", ctx.usuarioId, r.versao, codigoTemporal(bytes, passo))).toBe(
      false,
    );
    expect(await mfa.verificarEntrada(tenant, "teste", ctx.usuarioId, r.versao, codigoTemporal(bytes, passo + 2))).toBe(
      false,
    );
  }, 20_000);

  it("cinco senhas erradas na inscrição persistem bloqueio e não se apagam por rollback", async () => {
    for (let i = 0; i < 5; i++) await expect(usuarios.prepararSegundoFator(ctx, "senha-errada")).rejects.toThrow();
    await expect(usuarios.prepararSegundoFator(ctx, senha)).rejects.toThrow();
    agora += 15 * 60_000 + 1;
    await expect(usuarios.prepararSegundoFator(ctx, senha)).resolves.toHaveProperty("chave");
  }, 20_000);

  it("limita senha primária por conta entre instâncias e libera ao terminar o bloqueio", async () => {
    const um = new ServicoUsuarios(repo, mfa, () => agora);
    const dois = new ServicoUsuarios(repo, mfa, () => agora);
    for (let i = 0; i < 8; i++) expect(await um.autenticar(tenant, "teste", "admin", "senha-incorreta")).toBeNull();
    expect(await dois.autenticar(tenant, "teste", "admin", senha)).toBeNull();
    agora += 15 * 60_000 + 1;
    expect(await dois.autenticar(tenant, "teste", "admin", senha)).not.toBeNull();
  }, 20_000);
});
