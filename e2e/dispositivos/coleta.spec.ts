import { expect, test } from "@playwright/test";
import { confirmarLocalColeta, imagemDocumentoFicticio, permitirColetaFicticia } from "../fixtures/coleta";

test.beforeEach(async ({ page, request }) => {
  const r = await request.post("/painel/entrar", {
    data: { site: "guimaraes", usuario: "admin", senha: "Senha-equipe-ficticia-E2E" },
  });
  expect(r.ok()).toBe(true);
  await page.addInitScript(
    ({ token, expiraEm }) => sessionStorage.setItem("painel-token", JSON.stringify({ token, expiraEm })),
    await r.json(),
  );
});
test("documento pela câmera exige GPS, rejeita imagem insuficiente e registra coleta privada", async ({
  page,
}, info) => {
  await permitirColetaFicticia(page);
  await page.goto("/plataforma/cliente-360");
  await page.getByRole("button", { name: "Cadastrar cliente / interessado", exact: true }).click();
  await page.getByRole("combobox", { name: "Empresa", exact: true }).selectOption({ label: "Guimarães Construtora" });
  await page.getByLabel("Nome do cliente", { exact: true }).fill(`Cliente fictício dispositivo ${info.project.name}`);
  await page.getByRole("button", { name: "Salvar cliente e abrir ficha 360", exact: true }).click();
  await page.getByRole("button", { name: "Nova demanda ou captação", exact: true }).click();
  await page.getByRole("button", { name: "Salvar ficha revisada", exact: true }).click();
  await page.getByText("Documentos privados desta ficha", { exact: true }).click();
  const camera = page.getByLabel("Fotografar original pela câmera", { exact: true });
  await expect(camera).toBeDisabled();
  await expect(camera).toHaveAttribute("capture", "environment");
  await confirmarLocalColeta(page);
  await expect(camera).toBeEnabled();
  await camera.setInputFiles({
    name: "imagem-pequena.png",
    mimeType: "image/png",
    buffer: Buffer.from(
      "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+jE0cAAAAASUVORK5CYII=",
      "base64",
    ),
  });
  await expect(page.getByRole("alert")).toContainText(/resolução insuficiente|danificada/);
  await expect(page.getByRole("button", { name: "Baixar documento privado", exact: true })).toHaveCount(0);
  await camera.setInputFiles({
    name: "documento-ficticio.png",
    mimeType: "image/png",
    buffer: await imagemDocumentoFicticio(page),
  });
  await expect(page.getByText("Coleta com localização registrada na versão privada.", { exact: false })).toBeVisible();
  await expect(page.getByRole("button", { name: "Baixar documento privado", exact: true })).toHaveCount(1);
  await expect(camera).toBeDisabled();
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth)).toBe(
    true,
  );
  await page.screenshot({ path: info.outputPath("coleta-dispositivo.png"), fullPage: true });
});
test("permissão de localização negada bloqueia câmera e arquivo sem inventar coordenadas", async ({ page }) => {
  await page.addInitScript(() => {
    Object.defineProperty(navigator, "geolocation", {
      configurable: true,
      value: { getCurrentPosition: (_ok: unknown, erro: (e: { code: number }) => void) => erro({ code: 1 }) },
    });
  });
  await page.goto("/plataforma/captacao");
  await page.getByRole("button", { name: "Cadastrar cliente / interessado", exact: true }).click();
  await confirmarLocalColeta(page, false);
  await expect(page.getByRole("alert")).toContainText("Localização negada");
  await expect(page.getByLabel("Fotografar identificação do cliente", { exact: true })).toBeDisabled();
  await expect(page.getByLabel("Importar documento do cliente", { exact: true })).toBeDisabled();
});

test("Central de Documentos abre diretamente com controles de toque e câmera protegida", async ({ page }) => {
  await page.goto("/plataforma/documentos");
  await page.getByRole("tab", { name: "Enviar documento", exact: true }).click();
  const local = page.getByRole("button", { name: "Confirmar localização para este documento", exact: true });
  await expect(local).toBeVisible();
  expect(await local.evaluate((el) => Number.parseFloat(getComputedStyle(el).minHeight))).toBeGreaterThanOrEqual(48);
  await expect(page.getByLabel("Fotografar documento na central", { exact: true })).toBeDisabled();
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth)).toBe(
    true,
  );
});
