import { RegistrosMemoria } from "@plataforma/db";
import { expect, it } from "vitest";
import { ServicoUsuarios } from "./usuarios.ts";

it("retorno seguro não autentica por senha sozinha uma conta com fator já ativo", async () => {
  const repo = new RegistrosMemoria(),
    usuarios = new ServicoUsuarios(repo);
  const tenant = "00000000-0000-4000-8000-000000000071",
    site = "teste-retorno",
    senha = "senha-inteiramente-ficticia-retorno";
  await usuarios.inicializar(tenant, site, "admin", senha);
  const u = await usuarios.autenticar(tenant, site, "admin", senha);
  expect(u).not.toBeNull();
  await repo.transacao(tenant, (tx) =>
    tx.salvar("segundo_fator", u!.id, null, { site, usuarioId: u!.id, ativo: true }),
  );
  expect(await usuarios.autenticar(tenant, site, "admin", senha)).toBeNull();
  await repo.transacao(tenant, (tx) =>
    tx.salvar("segundo_fator", u!.id, null, { site, usuarioId: u!.id, ativo: false }),
  );
  expect(await usuarios.autenticar(tenant, site, "admin", senha)).not.toBeNull();
});
