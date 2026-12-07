import { randomUUID } from "node:crypto";
import { expect, test } from "@playwright/test";
import { codigoTemporal } from "../../apps/api/src/segundo-fator.ts";

function decodificar(chave: string) {
  const alfabeto = "ABCDEFGHIJKLMNOPQRSTUVWXYZ234567";
  let bits = "";
  for (const c of chave) bits += alfabeto.indexOf(c).toString(2).padStart(5, "0");
  return Buffer.from(bits.match(/.{8}/g)!.map((b) => Number.parseInt(b, 2)));
}

test("segundo fator: ativa, protege login, recupera uma vez e desativa a própria conta", async ({ page }, info) => {
  const login = `mfa-ficticio-${randomUUID().slice(0, 8)}`,
    senha = "Senha-individual-ficticia-E2E";
  const admin = await page.request.post("/painel/entrar", {
    data: { site: "casanova", usuario: "admin", senha: "Senha-equipe-ficticia-E2E" },
  });
  expect(admin.ok()).toBe(true);
  const criado = await page.request.post("/painel/usuarios", {
    headers: { authorization: `Bearer ${(await admin.json()).token}` },
    data: { login, nome: "Operação fictícia MFA", perfil: "operacao", senha },
  });
  expect(criado.ok()).toBe(true);
  await page.goto("/plataforma/usuarios");
  await page.getByLabel("Usuário", { exact: true }).fill(login);
  await page.getByLabel("Senha", { exact: true }).fill(senha);
  await page.getByRole("button", { name: "Entrar", exact: true }).click();
  await expect.poll(() => page.evaluate(() => sessionStorage.getItem("painel-token"))).toBeTruthy();
  await page.goto("/plataforma/usuarios");
  const area = page.getByRole("region", { name: "Proteção em duas etapas", exact: true });
  await expect(area.getByText("Ainda não ativada", { exact: true })).toBeVisible();
  const tokenAntigo = await page.evaluate(() => JSON.parse(sessionStorage.getItem("painel-token")!).token as string);
  await area.getByLabel("Senha atual para configurar", { exact: true }).fill(senha);
  await area.getByRole("button", { name: "Configurar autenticador", exact: true }).click();
  const chave = await area.getByLabel("Chave para o autenticador", { exact: true }).inputValue();
  expect(chave).toMatch(/^[A-Z2-7]{32}$/);
  await area
    .getByLabel("Código de confirmação", { exact: true })
    .fill(codigoTemporal(decodificar(chave), Math.floor(Date.now() / 30_000)));
  await area.getByRole("button", { name: "Confirmar proteção", exact: true }).click();
  await expect(area.getByText("Ativada", { exact: true })).toBeVisible();
  const codigos = (await area.getByLabel("Códigos de recuperação", { exact: true }).inputValue()).split("\n");
  expect(codigos).toHaveLength(10);
  expect(
    (await page.request.get("/painel/sessao", { headers: { authorization: `Bearer ${tokenAntigo}` } })).status(),
  ).toBe(401);
  await area.getByRole("button", { name: "Já guardei os códigos", exact: true }).click();
  await expect(area.getByLabel("Códigos de recuperação", { exact: true })).toHaveCount(0);
  await page.evaluate(() => {
    sessionStorage.removeItem("painel-token");
    localStorage.removeItem("painel-token");
  });
  await page.reload();
  await page.getByLabel("Usuário", { exact: true }).fill(login);
  await page.getByLabel("Senha", { exact: true }).fill(senha);
  await page.getByRole("button", { name: "Entrar", exact: true }).click();
  await expect(page.getByRole("alert")).toContainText("código de duas etapas");
  await page.getByText("Usar proteção em duas etapas", { exact: true }).click();
  await page.getByLabel("Código do autenticador ou de recuperação", { exact: true }).fill(codigos[0]!);
  await page.getByRole("button", { name: "Entrar", exact: true }).click();
  await expect.poll(() => page.evaluate(() => sessionStorage.getItem("painel-token"))).toBeTruthy();
  await page.goto("/plataforma/usuarios");
  await expect(area.getByText("Ativada", { exact: true })).toBeVisible();
  expect(
    (
      await page.request.post("/painel/entrar", {
        data: { site: "casanova", usuario: login, senha, codigo: codigos[0] },
      })
    ).status(),
  ).toBe(401);
  await area.getByText("Desativar ou trocar o autenticador", { exact: true }).click();
  await area.getByLabel("Senha atual para desativar", { exact: true }).fill(senha);
  await area.getByLabel("Código para desativar", { exact: true }).fill(codigos[1]!);
  await area.getByRole("button", { name: "Desativar proteção", exact: true }).click();
  await expect(area.getByText("Ainda não ativada", { exact: true })).toBeVisible();
  expect((await page.request.post("/painel/entrar", { data: { site: "casanova", usuario: login, senha } })).ok()).toBe(
    true,
  );
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(
    (page.viewportSize()?.width ?? 0) + 2,
  );
  await area.screenshot({ path: `output/segundo-fator/${info.project.name}.png` });
});
