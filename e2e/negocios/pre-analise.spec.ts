import { expect, test } from "@playwright/test";

test("interesse no imóvel conduz à triagem e ao cadastro sem prometer aprovação ou upload público", async ({
  page,
}) => {
  await page.goto("/imovel/casa-venda-parque-do-bosque-tangara-da-serra-ca2615");
  const acao = page.getByRole("link", { name: "Gostei! Quero analisar meu financiamento" });
  await expect(acao).toBeVisible();
  const aviso = page.getByRole("button", { name: "Entendi", exact: true });
  if (await aviso.isVisible()) await aviso.click();
  await acao.click();
  const jornada = page.getByRole("region", { name: "Gostou deste imóvel? Veja como começar seu financiamento" });
  await expect(jornada).toBeVisible();
  await jornada.getByLabel("Renda mensal bruta dos proponentes (R$)").fill("R$ 40.000,00");
  await jornada.getByLabel("Parcelas e compromissos mensais existentes (R$)").fill("R$ 1.000,00");
  await jornada.getByRole("checkbox").check();
  await jornada.getByRole("button", { name: "Verificar meu enquadramento" }).click();
  await expect(
    jornada.getByRole("heading", { name: "Seu cenário atende às premissas desta pré-análise" }),
  ).toBeVisible();
  await expect(jornada).toContainText("Não é aprovação, reserva ou oferta bancária");
  await jornada.scrollIntoViewIfNeeded();
  await page.screenshot({ path: `../credito-pre-analise-${test.info().project.name}.png`, fullPage: false });
  await jornada.getByLabel("Renda mensal bruta dos proponentes (R$)").fill("R$ 100,00");
  await expect(jornada.getByRole("heading", { name: "Cadastre seu interesse neste imóvel" })).toHaveCount(0);
  await jornada.getByRole("button", { name: "Verificar meu enquadramento" }).click();
  await expect(jornada.getByRole("heading", { name: "Seu cenário precisa de ajustes" })).toBeVisible();
  await jornada.getByLabel("Seu nome").fill("Cliente Fictício de Teste");
  await jornada.getByLabel("WhatsApp com DDD").fill("(65) 99999-7654");
  await jornada.getByRole("checkbox", { name: /Autorizo a Guimarães/ }).check();
  await jornada.getByRole("button", { name: "Cadastrar interesse e solicitar análise" }).click();
  await expect(jornada).toContainText("Protocolo");
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(
    (page.viewportSize()?.width ?? 0) + 2,
  );
  await jornada.scrollIntoViewIfNeeded();
  await page.screenshot({ path: `../credito-jornada-${test.info().project.name}.png`, fullPage: false });
});
