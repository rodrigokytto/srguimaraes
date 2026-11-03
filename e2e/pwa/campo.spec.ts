import { expect, type Page, test } from "@playwright/test";

const senha = "Senha-ficticia-rascunho-123";
test.beforeEach(async ({ page, request }) => {
  const r = await request.post("/painel/entrar", {
    data: { site: "casanova", usuario: "admin", senha: "Senha-equipe-ficticia-E2E" },
  });
  expect(r.ok()).toBe(true);
  await page.addInitScript(
    ({ token, expiraEm }) => sessionStorage.setItem("painel-token", JSON.stringify({ token, expiraEm })),
    await r.json(),
  );
});
test("manifesto instalável, ícones reais e cache sem informações privadas", async ({ page, request }) => {
  await page.goto("/plataforma/captacao");
  await expect(page.getByText("Área offline preparada neste navegador.", { exact: false })).toBeVisible({
    timeout: 30000,
  });
  const manifesto = await request.get("/manifest.webmanifest");
  expect(manifesto.headers()["content-type"]).toContain("application/manifest+json");
  const m = await manifesto.json();
  expect(m.display).toBe("standalone");
  expect(m.start_url).toBe("/plataforma/captacao");
  for (const i of m.icons) {
    const r = await request.get(i.src);
    expect(r.headers()["content-type"]).toContain("image/png");
    expect((await r.body()).subarray(1, 4).toString()).toBe("PNG");
  }
  await page.getByRole("button", { name: "Cadastrar cliente / interessado", exact: true }).click();
  await expect(page.getByLabel("Nome do cliente", { exact: true })).toBeVisible();
  const chaves = await page.evaluate(async () => {
    const todas: string[] = [];
    for (const k of await caches.keys())
      for (const r of await (await caches.open(k)).keys()) todas.push(new URL(r.url).pathname);
    return todas;
  });
  expect(chaves).toContain("/campo-offline.html");
  expect(chaves.some((k) => /trpc|painel|api\//.test(k))).toBe(false);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 2)).toBe(true);
});
test("rascunho cifrado sobrevive offline, exige senha e volta para revisão sem gravar no CRM", async ({
  page,
  context,
}, info) => {
  await page.goto("/plataforma/captacao");
  await expect(page.getByText("Área offline preparada neste navegador.", { exact: false })).toBeVisible({
    timeout: 30000,
  });
  await page.getByRole("button", { name: "Cadastrar cliente / interessado", exact: true }).click();
  await page.getByLabel("Nome do cliente", { exact: true }).fill("Pessoa Fictícia Offline");
  const painel = page
    .locator("details")
    .filter({ has: page.getByText("Rascunho protegido para trabalhar sem internet", { exact: true }) });
  await painel.locator("summary").click();
  await painel.getByLabel("Senha exclusiva do rascunho (mínimo 12 caracteres)").fill(senha);
  await painel.getByRole("button", { name: "Guardar rascunho no aparelho", exact: true }).click();
  await expect(painel.getByRole("status")).toContainText("Rascunho protegido salvo");
  expect(await page.evaluate(() => JSON.stringify(localStorage))).not.toContain("Pessoa Fictícia Offline");
  await context.setOffline(true);
  await page.goto("/campo-offline.html");
  await expect(page.getByRole("heading", { name: "Casa Nova · campo sem internet" })).toBeVisible();
  await page.getByLabel("Senha do rascunho", { exact: true }).fill("Senha-errada-ficticia");
  await page.getByRole("button", { name: /^Abrir rascunho 1/ }).click();
  await expect(page.getByRole("status")).toContainText("Confira a senha");
  await page.getByLabel("Senha do rascunho", { exact: true }).fill(senha);
  await page.getByRole("button", { name: /^Abrir rascunho 1/ }).click();
  await expect(page.getByLabel("Nome do cliente", { exact: true })).toHaveValue("Pessoa Fictícia Offline");
  await page.getByLabel("Nome do cliente", { exact: true }).fill("Pessoa Fictícia Revisada");
  await page.screenshot({ path: info.outputPath("campo-offline.png"), fullPage: true });
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 2)).toBe(true);
  await page.getByRole("button", { name: "Guardar alterações protegidas", exact: true }).click();
  await expect(page.getByRole("status")).toContainText("Alterações protegidas guardadas");
  await page.goto("/plataforma/captacao"); // Navegação sem rede devolve somente a página offline, sem CRM em cache.
  await expect(page.getByRole("heading", { name: "Casa Nova · campo sem internet" })).toBeVisible();
  await context.setOffline(false);
  await page.goto("/plataforma/captacao");
  await page.getByRole("button", { name: "Cadastrar cliente / interessado", exact: true }).click();
  await painel.locator("summary").click();
  await painel.getByLabel("Senha exclusiva do rascunho (mínimo 12 caracteres)").fill(senha);
  await painel.getByRole("button", { name: "Recuperar rascunho para revisar", exact: true }).click();
  await expect(page.getByLabel("Nome do cliente", { exact: true })).toHaveValue("Pessoa Fictícia Revisada");
  await expect(
    page.getByRole("checkbox", { name: /Cliente autorizou contato para este atendimento/ }),
  ).not.toBeChecked();
  page.once("dialog", (d) => d.accept());
  await painel.getByRole("button", { name: "Apagar este rascunho", exact: true }).click();
  expect(await quantidadeRascunhos(page)).toBe(0);
});

test("ficha mantém valores e autorizações exigem nova conferência após recuperar", async ({ page }, info) => {
  await page.goto("/plataforma/captacao");
  await page.getByRole("button", { name: "Cadastrar cliente / interessado", exact: true }).click();
  await page.getByLabel("Nome do cliente", { exact: true }).fill(`Pessoa Fictícia Ficha ${info.project.name}`);
  await page.getByRole("button", { name: "Salvar cliente e abrir ficha 360", exact: true }).click();
  await page.getByRole("button", { name: "Nova demanda ou captação", exact: true }).click();
  const editor = page
    .locator(".c360-ficha-editor")
    .filter({ has: page.getByRole("heading", { name: "Nova ficha", exact: true }) });
  await editor.getByLabel("Observações do atendimento", { exact: true }).fill("Anotação fictícia de campo");
  const painel = editor
    .locator("details")
    .filter({ has: page.getByText("Rascunho protegido para trabalhar sem internet", { exact: true }) });
  await painel.locator("summary").click();
  await painel.getByLabel("Senha exclusiva do rascunho (mínimo 12 caracteres)").fill(senha);
  await painel.getByRole("button", { name: "Guardar rascunho no aparelho", exact: true }).click();
  await expect(painel.getByRole("status")).toContainText("Rascunho protegido salvo");
  await page.getByLabel("Observações do atendimento", { exact: true }).fill("Alteração a descartar");
  await editor.getByRole("checkbox", { name: /Cliente autorizou contato sobre esta demanda/ }).check();
  await painel.getByLabel("Senha exclusiva do rascunho (mínimo 12 caracteres)").fill(senha);
  await painel.getByRole("button", { name: "Recuperar rascunho para revisar", exact: true }).click();
  await expect(editor.getByLabel("Observações do atendimento", { exact: true })).toHaveValue(
    "Anotação fictícia de campo",
  );
  await expect(
    editor.getByRole("checkbox", { name: /Cliente autorizou contato sobre esta demanda/ }),
  ).not.toBeChecked();
  await editor.getByRole("button", { name: "Salvar ficha revisada", exact: true }).click();
  await expect(page.getByRole("heading", { name: "Nova ficha", exact: true })).not.toBeVisible();
  await expect(page.getByText("Revisão 1", { exact: false }).first()).toBeVisible();
});

async function quantidadeRascunhos(page: Page) {
  return page.evaluate(
    () =>
      new Promise<number>((resolve, reject) => {
        const r = indexedDB.open("casanova-cofre", 2);
        r.onsuccess = () => {
          const db = r.result,
            tx = db.transaction("rascunhos", "readonly"),
            q = tx.objectStore("rascunhos").count();
          q.onsuccess = () => resolve(q.result);
          q.onerror = () => reject(q.error);
          tx.oncomplete = () => db.close();
        };
        r.onerror = () => reject(r.error);
      }),
  );
}
