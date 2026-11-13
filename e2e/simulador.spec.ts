import { expect, test } from "@playwright/test";

test("simulador invalida cenário, usa rádio nativo e mantém renda fora da URL", async ({ page }) => {
  const consultas: { metodo: string; url: string }[] = [];
  page.on("request", (r) => {
    if (r.url().includes("simularFinanciamento")) consultas.push({ metodo: r.method(), url: r.url() });
  });
  await page.goto("/financiamento");
  await page.getByRole("button", { name: "Ver simulação detalhada em gráfico" }).click();
  const renda = page.getByLabel("Renda familiar (opcional)");
  await expect(renda).toBeVisible();
  await renda.fill("13777");
  await expect(page.locator(".simulador-resultado")).toBeVisible();
  const anterior = await page.locator(".sim-parcela strong").textContent();
  await page.getByLabel("Juros ao ano (%)").fill("0");
  await expect(page.locator(".sim-parcela strong")).not.toHaveText(anterior!);
  await page.getByRole("radio", { name: /Price/ }).check();
  await expect(page.getByRole("radio", { name: /Price/ })).toBeChecked();
  await expect(page.locator(".simulador-resultado")).toBeVisible();
  await expect(page.locator(".simulador-resultado .nota")).toContainText("Juros de 0% ao ano neste cenário");
  expect(consultas.length).toBeGreaterThan(0);
  expect(consultas.every((r) => r.metodo === "POST" && !r.url.includes("13777"))).toBe(true);
  const largura = await page.evaluate(() => ({ janela: innerWidth, conteudo: document.documentElement.scrollWidth }));
  expect(largura.conteudo).toBeLessThanOrEqual(largura.janela);
});
