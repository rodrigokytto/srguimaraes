import { expect, test } from "@playwright/test";

// Loja pública Resolve: a adesão a plano vai para o atendimento da equipe (canal público do site), com
// consentimento e protocolo do servidor. Nenhum pagamento nem "contrato ativado" no navegador.
test("adesão a plano exige consentimento e devolve protocolo do servidor", async ({ page }) => {
  const pedidos: unknown[] = [];
  page.on("request", (r) => {
    if (r.url().includes("enviarPedido")) pedidos.push(r.postDataJSON());
  });
  await page.goto("/loja-resolve");
  await page.getByRole("button", { name: "Contratar Plano" }).first().click();
  const modal = page.locator("form").filter({ has: page.getByPlaceholder("Ex: João da Silva") });
  await modal.getByPlaceholder("Ex: João da Silva").fill("Cliente Fictício de Teste");
  await modal.getByPlaceholder("(65) 99999-9999").fill("(65) 90000-0000");
  await modal.getByPlaceholder("Ex: Rua Sebastião Barreto, 412 - Jardim Europa").fill("Rua Fictícia, 1 - Centro");
  await modal.getByRole("button", { name: "Enviar pedido de adesão" }).click();
  await expect(modal.getByRole("alert")).toHaveText(/autorizar o contato/);
  expect(pedidos).toHaveLength(0);

  await modal.getByRole("checkbox").check();
  await modal.getByRole("button", { name: "Enviar pedido de adesão" }).click();
  await expect(page.getByText("Pedido de adesão recebido")).toBeVisible();
  await expect(page.getByText(/Protocolo \S+/)).toBeVisible();
  await expect(page.getByText(/Adesão Confirmada|Contrato .* ativado/)).toHaveCount(0);
  expect(pedidos.length).toBeGreaterThan(0);
});

test("a loja não pede cartão nem mostra depoimentos ou técnicos inventados", async ({ page }) => {
  await page.goto("/loja-resolve");
  await expect(page.getByRole("heading", { name: "Rastrear Minha Ordem de Serviço ao Vivo" })).toBeVisible();
  await expect(page.getByText(/CVV|Código de segurança/i)).toHaveCount(0);
  await expect(page.getByText(/Casos Reais de Antes e Depois|Especialista Alocado pelo Sistema/)).toHaveCount(0);
});
