import { expect, test } from "@playwright/test";

test("Resolve mantém catálogo e orçamento sem expor fluxos simulados", async ({ page }) => {
  await page.goto("/loja-resolve");
  await expect(page.getByRole("heading", { name: /Calculadora de Orçamento Resolve/ })).toBeVisible();
  const calculadora = page.locator("#calculadora");
  const contrato = calculadora.getByRole("link", { name: "Contratar via WhatsApp" });
  const antes = await contrato.getAttribute("href");
  const servico = calculadora.getByRole("checkbox").first();
  await servico.setChecked(!(await servico.isChecked()));
  await expect(contrato).not.toHaveAttribute("href", antes ?? "");
  await expect(page.getByRole("link", { name: /App do técnico|Rastrear OS/i })).toHaveCount(0);
  await expect(page.getByRole("heading", { name: /Planos de Manutenção Preventiva/i })).toHaveCount(0);
  await expect(page.getByRole("button", { name: /Pagar.*Pix|Confirmar pagamento|Confirmar assinatura/i })).toHaveCount(
    0,
  );

  await page.getByRole("button", { name: "Ver diárias", exact: true }).click();
  await expect(page.getByRole("heading", { name: /Diária Completa Marido de Aluguel/ })).toBeVisible();
  await page.getByRole("button", { name: "Ver todas as categorias" }).click();

  const campoBusca = page.getByLabel("Buscar serviços e materiais");
  await campoBusca.fill("chuveiro");
  await expect(page.locator("#resolve-sugestoes-busca option").first()).toHaveAttribute("value", /chuveiro/i);
  await campoBusca.fill("SINAPI-45333");
  const referencias = page.getByRole("region", { name: "Mais serviços e materiais" });
  await expect(referencias.getByText(/ABERTURA PARA ENCAIXE DE CUBA/)).toBeVisible();
  await referencias.getByRole("button", { name: "Solicitar orçamento sob medida" }).click();
  await expect(page.getByText("A combinar", { exact: true })).toBeVisible();

  await page.goto("/resolve/tecnico");
  await expect(page.getByRole("heading", { name: /App do técnico|Ordens de serviço/i })).toHaveCount(0);
});
