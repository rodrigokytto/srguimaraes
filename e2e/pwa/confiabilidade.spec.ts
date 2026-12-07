import { expect, type Page, test } from "@playwright/test";

const senha = "Senha-ficticia-cofre-123";
async function registros(page: Page) {
  return page.evaluate(
    () =>
      new Promise<{ id: string; revisao: number; cifra: string }[]>((resolve, reject) => {
        const r = indexedDB.open("casanova-cofre", 2);
        r.onsuccess = () => {
          const db = r.result,
            tx = db.transaction("rascunhos", "readonly"),
            q = tx.objectStore("rascunhos").getAll();
          q.onsuccess = () => resolve(q.result);
          q.onerror = () => reject(q.error);
          tx.oncomplete = () => db.close();
        };
        r.onerror = () => reject(r.error);
      }),
  );
}
async function entrar(page: Page) {
  await page.goto("/plataforma/captacao");
  await page.getByRole("button", { name: "Cadastrar cliente / interessado", exact: true }).click();
  const cofre = page.locator("details.pwa-painel");
  await cofre.locator("summary").click();
  return cofre;
}
test.beforeEach(async ({ page, request }) => {
  const r = await request.post("/painel/entrar", {
    data: { site: "casanova", usuario: "admin", senha: "Senha-equipe-ficticia-E2E" },
  });
  expect(r.ok()).toBe(true);
  await page.addInitScript((s) => sessionStorage.setItem("painel-token", JSON.stringify(s)), await r.json());
});
test("múltiplos rascunhos, salvamento automático e exclusão confirmada", async ({ page }) => {
  const c = await entrar(page);
  await page.getByLabel("Nome do cliente", { exact: true }).fill("Fictício A");
  await c.getByLabel("Senha exclusiva do rascunho (mínimo 12 caracteres)").fill(senha);
  await c.getByRole("button", { name: "Ativar proteção automática", exact: true }).click();
  await expect(c.getByRole("status")).toContainText("Proteção automática ativa");
  await page.getByLabel("Nome do cliente", { exact: true }).fill("Fictício A atualizado");
  await expect.poll(async () => (await registros(page))[0]?.revisao).toBeGreaterThan(1);
  await c.getByRole("button", { name: "Guardar e bloquear proteção automática", exact: true }).click();
  await c.getByLabel("Senha exclusiva do rascunho (mínimo 12 caracteres)").fill(senha);
  await c.getByRole("button", { name: "Guardar como outro rascunho independente", exact: true }).click();
  await expect.poll(async () => (await registros(page)).length).toBe(2);
  expect(JSON.stringify(await registros(page))).not.toContain("Fictício");
  page.once("dialog", (d) => d.dismiss());
  await c.getByRole("button", { name: "Apagar este rascunho", exact: true }).click();
  expect((await registros(page)).length).toBe(2);
  page.once("dialog", (d) => d.accept());
  await c.getByRole("button", { name: "Apagar este rascunho", exact: true }).click();
  await expect.poll(async () => (await registros(page)).length).toBe(1);
});
test("navegação pode ser cancelada sem perder digitação", async ({ page }) => {
  await entrar(page);
  await page.getByLabel("Nome do cliente", { exact: true }).fill("Fictício preservado");
  const cancelado = page.waitForEvent("dialog").then((d) => d.dismiss());
  await page.getByRole("link", { name: "Abrir Cliente 360", exact: true }).click();
  await cancelado;
  await expect(page).toHaveURL(/\/captacao$/);
  await expect(page.getByLabel("Nome do cliente", { exact: true })).toHaveValue("Fictício preservado");
  const aceito = page.waitForEvent("dialog").then((d) => d.accept());
  await page.getByRole("link", { name: "Abrir Cliente 360", exact: true }).click();
  await aceito;
  await expect(page).toHaveURL(/\/cliente-360$/);
});
test("novo interessado offline retorna ao usuário correto para revisão", async ({ page, context }) => {
  await entrar(page);
  await expect(page.getByText("Área offline preparada neste navegador.", { exact: false })).toBeVisible();
  await context.setOffline(true);
  await page.goto("/campo-offline.html");
  await page.getByLabel("Senha do rascunho", { exact: true }).fill(senha);
  await page.getByRole("button", { name: "Novo interessado sem internet", exact: true }).click();
  await page.getByLabel("Nome do cliente", { exact: true }).fill("Fictício Novo Offline");
  await page.getByRole("button", { name: "Guardar alterações protegidas", exact: true }).click();
  await expect(page.getByRole("status").filter({ hasText: "Alterações protegidas guardadas" })).toBeVisible();
  await context.setOffline(false);
  const c = await entrar(page);
  await c.getByLabel("Senha exclusiva do rascunho (mínimo 12 caracteres)").fill(senha);
  await c.getByRole("button", { name: "Recuperar rascunho para revisar", exact: true }).click();
  await expect(page.getByLabel("Nome do cliente", { exact: true })).toHaveValue("Fictício Novo Offline");
});

test("duas abas não sobrescrevem revisões silenciosamente", async ({ page, context }) => {
  const a = await entrar(page);
  await page.getByLabel("Nome do cliente", { exact: true }).fill("Fictício inicial");
  await a.getByLabel("Senha exclusiva do rascunho (mínimo 12 caracteres)").fill(senha);
  await a.getByRole("button", { name: "Guardar rascunho no aparelho", exact: true }).click();
  await expect.poll(async () => (await registros(page)).length).toBe(1);
  const bpage = await context.newPage();
  await bpage.addInitScript(
    (s) => sessionStorage.setItem("painel-token", s!),
    await page.evaluate(() => sessionStorage.getItem("painel-token")),
  );
  const b = await entrar(bpage);
  await b.getByLabel("Senha exclusiva do rascunho (mínimo 12 caracteres)").fill(senha);
  await b.getByRole("button", { name: "Recuperar rascunho para revisar", exact: true }).click();
  await expect(bpage.getByLabel("Nome do cliente", { exact: true })).toHaveValue("Fictício inicial");
  await page.getByLabel("Nome do cliente", { exact: true }).fill("Fictício revisão A");
  await a.getByLabel("Senha exclusiva do rascunho (mínimo 12 caracteres)").fill(senha);
  await a.getByRole("button", { name: "Guardar rascunho no aparelho", exact: true }).click();
  await expect.poll(async () => (await registros(page))[0]?.revisao).toBe(2);
  await bpage.getByLabel("Nome do cliente", { exact: true }).fill("Fictício revisão B");
  await b.getByLabel("Senha exclusiva do rascunho (mínimo 12 caracteres)").fill(senha);
  await b.getByRole("button", { name: "Guardar rascunho no aparelho", exact: true }).click();
  await expect(b.getByRole("status")).toContainText("Outra janela alterou");
  expect((await registros(page))[0].revisao).toBe(2);
  await bpage.close();
});

test("migra rascunho anterior cifrado sem perder conteúdo", async ({ page }) => {
  const c = await entrar(page);
  await page.getByLabel("Nome do cliente", { exact: true }).fill("Fictício atual");
  await c.getByLabel("Senha exclusiva do rascunho (mínimo 12 caracteres)").fill(senha);
  await c.getByRole("button", { name: "Guardar rascunho no aparelho", exact: true }).click();
  await expect.poll(async () => (await registros(page)).length).toBe(1);
  await page.evaluate(async (senha) => {
    const db = await new Promise<IDBDatabase>((resolve) => {
      const r = indexedDB.open("casanova-cofre", 2);
      r.onsuccess = () => resolve(r.result);
    });
    const registros = await new Promise<{ contexto: string }[]>((resolve) => {
      const q = db.transaction("rascunhos").objectStore("rascunhos").getAll();
      q.onsuccess = () => resolve(q.result);
    });
    db.close();
    const contexto = registros[0].contexto,
      criado = Date.now(),
      expira = criado + 86400000,
      salt = crypto.getRandomValues(new Uint8Array(16)),
      iv = crypto.getRandomValues(new Uint8Array(12)),
      enc = new TextEncoder();
    const base = await crypto.subtle.importKey("raw", enc.encode(senha), "PBKDF2", false, ["deriveKey"]),
      chave = await crypto.subtle.deriveKey(
        { name: "PBKDF2", salt, iterations: 310000, hash: "SHA-256" },
        base,
        { name: "AES-GCM", length: 256 },
        false,
        ["encrypt"],
      );
    const cifra = await crypto.subtle.encrypt(
      { name: "AES-GCM", iv, additionalData: enc.encode(`${contexto}:${criado}:${expira}`) },
      chave,
      enc.encode(JSON.stringify({ nome: "Fictício Legado", telefone: "", email: "" })),
    );
    const b64 = (a: Uint8Array) => btoa(String.fromCharCode(...a));
    localStorage.setItem(
      `casanova-rascunho-v1:${contexto}`,
      JSON.stringify({
        v: 1,
        contexto,
        criado,
        expira,
        salt: b64(salt),
        iv: b64(iv),
        cifra: b64(new Uint8Array(cifra)),
      }),
    );
  }, senha);
  await page.reload();
  await page.getByRole("button", { name: "Cadastrar cliente / interessado", exact: true }).click();
  await c.locator("summary").click();
  await expect.poll(async () => (await registros(page)).length).toBe(2);
  await c
    .getByLabel("Rascunho para recuperar")
    .selectOption({ label: (await c.getByRole("option", { name: /revisão 0/ }).textContent()) ?? "" });
  await c.getByLabel("Senha exclusiva do rascunho (mínimo 12 caracteres)").fill(senha);
  await c.getByRole("button", { name: "Recuperar rascunho para revisar", exact: true }).click();
  await expect(page.getByLabel("Nome do cliente", { exact: true })).toHaveValue("Fictício Legado");
  expect(await page.evaluate(() => Object.keys(localStorage).some((k) => k.startsWith("casanova-rascunho-v1:")))).toBe(
    false,
  );
});

test("recuperação de rascunho preserva os dados bancários fora do cofre", async ({ page }, info) => {
  await page.goto("/plataforma/captacao");
  await page.getByRole("button", { name: "Cadastrar cliente / interessado", exact: true }).click();
  await page.getByLabel("Nome do cliente", { exact: true }).fill(`Fictício Banco ${info.project.name}`);
  await page.getByRole("button", { name: "Salvar cliente e abrir ficha 360", exact: true }).click();
  await page.getByRole("button", { name: "Nova demanda ou captação", exact: true }).click();
  await page.getByRole("combobox", { name: "Objetivo", exact: true }).selectOption("locar");
  await page.getByRole("textbox", { name: "Banco", exact: true }).fill("BANCO-FICTICIO-PRIVADO");
  const cofre = page.locator("details.pwa-painel");
  await cofre.locator("summary").click();
  await cofre.getByLabel("Senha exclusiva do rascunho (mínimo 12 caracteres)").fill(senha);
  await cofre.getByRole("button", { name: "Guardar rascunho no aparelho", exact: true }).click();
  await expect(cofre.getByRole("status")).toContainText("Rascunho protegido salvo");
  await cofre.getByLabel("Senha exclusiva do rascunho (mínimo 12 caracteres)").fill(senha);
  await cofre.getByRole("button", { name: "Recuperar rascunho para revisar", exact: true }).click();
  await expect(cofre.getByRole("status")).toContainText("Rascunho recuperado");
  await expect(page.getByRole("textbox", { name: "Banco", exact: true })).toHaveValue("BANCO-FICTICIO-PRIVADO");
  expect(JSON.stringify(await registros(page))).not.toContain("BANCO-FICTICIO-PRIVADO");
});

test("original pendente impede troca de tela mesmo sem digitação", async ({ page }) => {
  const { permitirColetaFicticia, confirmarLocalColeta, imagemDocumentoFicticio } = await import("../fixtures/coleta");
  await permitirColetaFicticia(page);
  await entrar(page);
  await confirmarLocalColeta(page);
  await page.getByLabel("Fotografar identificação do cliente", { exact: true }).setInputFiles({
    name: "original-pendente-ficticio.png",
    mimeType: "image/png",
    buffer: await imagemDocumentoFicticio(page),
  });
  await expect(page.getByText("1 original(is) preparado(s)", { exact: false })).toBeVisible({ timeout: 90000 });
  let avisos = 0;
  page.on("dialog", (d) => {
    avisos++;
    void d.dismiss();
  });
  await page.getByRole("link", { name: "Meu dia", exact: true }).click();
  await expect.poll(() => avisos).toBe(1);
  await expect(page).toHaveURL(/\/captacao$/);
  await expect(page.getByRole("heading", { name: "Novo cliente ou interessado", exact: true })).toBeVisible();
});

test("transferência do original ao Cliente 360 continua protegida", async ({ page }, info) => {
  const { permitirColetaFicticia, confirmarLocalColeta, imagemDocumentoFicticio } = await import("../fixtures/coleta");
  await permitirColetaFicticia(page);
  await entrar(page);
  await confirmarLocalColeta(page);
  await page.getByLabel("Fotografar identificação do cliente", { exact: true }).setInputFiles({
    name: "original-transferido-ficticio.png",
    mimeType: "image/png",
    buffer: await imagemDocumentoFicticio(page),
  });
  await expect(page.getByText("1 original(is) preparado(s)", { exact: false })).toBeVisible({ timeout: 90000 });
  await page.getByLabel("Nome do cliente", { exact: true }).fill(`Fictício Transferência ${info.project.name}`);
  await page.getByRole("button", { name: "Salvar cliente e abrir ficha 360", exact: true }).click();
  await expect(page.getByRole("button", { name: "Nova demanda ou captação", exact: true })).toBeVisible();
  const cancelado = page.waitForEvent("dialog").then((d) => d.dismiss());
  await page.getByRole("link", { name: "Meu dia", exact: true }).click();
  await cancelado;
  await expect(page).toHaveURL(/cliente=/);
  await page.getByRole("button", { name: "Nova demanda ou captação", exact: true }).click();
  await expect(page.getByText("Original da leitura disponível:", { exact: false })).toContainText(
    "original-transferido-ficticio.png",
  );
});

test("botão Voltar respeita cancelamento de saída da edição", async ({ page }) => {
  await page.goto("/plataforma/captacao?painel=hoje");
  await page.getByRole("link", { name: "Clientes", exact: true }).click();
  await page.getByRole("button", { name: "Cadastrar cliente / interessado", exact: true }).click();
  await page.getByLabel("Nome do cliente", { exact: true }).fill("Fictício volta protegida");
  const cancelado = page.waitForEvent("dialog").then((d) => d.dismiss());
  await page.evaluate(() => history.back());
  await cancelado;
  await expect(page).toHaveURL(/\/captacao$/);
  await expect(page.getByLabel("Nome do cliente", { exact: true })).toHaveValue("Fictício volta protegida");
  const confirmado = page.waitForEvent("dialog").then((d) => d.accept());
  await page.evaluate(() => history.back());
  await confirmado;
  await expect(page).toHaveURL(/painel=hoje/);
});

test("recuperar outro atendimento não mistura originais do cliente atual", async ({ page }) => {
  const { permitirColetaFicticia, confirmarLocalColeta, imagemDocumentoFicticio } = await import("../fixtures/coleta");
  await permitirColetaFicticia(page);
  const cofre = await entrar(page);
  await page.getByLabel("Nome do cliente", { exact: true }).fill("Fictício atendimento A");
  await cofre.getByLabel("Senha exclusiva do rascunho (mínimo 12 caracteres)").fill(senha);
  await cofre.getByRole("button", { name: "Guardar rascunho no aparelho", exact: true }).click();
  await expect.poll(async () => (await registros(page)).length).toBe(1);
  const antigo = (await registros(page))[0].id;
  await page.getByLabel("Nome do cliente", { exact: true }).fill("Fictício atendimento B");
  await cofre.getByLabel("Senha exclusiva do rascunho (mínimo 12 caracteres)").fill(senha);
  await cofre.getByRole("button", { name: "Guardar como outro rascunho independente", exact: true }).click();
  await expect.poll(async () => (await registros(page)).length).toBe(2);
  await confirmarLocalColeta(page);
  await page.getByLabel("Fotografar identificação do cliente", { exact: true }).setInputFiles({
    name: "original-cliente-B-ficticio.png",
    mimeType: "image/png",
    buffer: await imagemDocumentoFicticio(page),
  });
  await expect(page.getByText("1 original(is) preparado(s)", { exact: false })).toBeVisible({ timeout: 90000 });
  await cofre.getByRole("combobox", { name: "Rascunho para recuperar", exact: true }).selectOption(antigo);
  await cofre.getByLabel("Senha exclusiva do rascunho (mínimo 12 caracteres)").fill(senha);
  page.once("dialog", (d) => d.dismiss());
  await cofre.getByRole("button", { name: "Recuperar rascunho para revisar", exact: true }).click();
  await expect(cofre.getByRole("status")).toContainText("Recuperação cancelada");
  await expect(page.getByLabel("Nome do cliente", { exact: true })).toHaveValue("Fictício atendimento B");
  await expect(page.getByText("1 original(is) preparado(s)", { exact: false })).toBeVisible();
  page.once("dialog", (d) => d.accept());
  await cofre.getByRole("button", { name: "Recuperar rascunho para revisar", exact: true }).click();
  await expect(page.getByLabel("Nome do cliente", { exact: true })).toHaveValue("Fictício atendimento A");
  await expect(page.getByText("1 original(is) preparado(s)", { exact: false })).not.toBeVisible();
});
