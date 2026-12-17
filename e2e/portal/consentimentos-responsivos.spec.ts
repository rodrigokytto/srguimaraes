import { randomUUID } from "node:crypto";
import { expect, test } from "@playwright/test";

test("perfil 360 mantém consentimentos e revogação acessíveis sem alargar a tela", async ({ page, request }) => {
  const login = await request.post("/painel/entrar", {
    data: { site: "guimaraes", usuario: "admin", senha: "Senha-equipe-ficticia-E2E" },
  });
  expect(login.ok()).toBe(true);
  const sessao = await login.json();
  const cadastro = await request.post("/trpc/pessoas.clientes.identificar", {
    headers: { authorization: `Bearer ${sessao.token}` },
    data: {
      empresaId: randomUUID(),
      empresaTipo: "outra",
      empresaNome: "Empresa Fictícia (NossaGente)",
      sistema: "teste-responsivo",
      idExterno: randomUUID(),
      nome: "Perfil fictício de consentimento",
      consentimentos: [{ finalidade: "atendimento", situacao: "concedido", canal: "teste-local" }],
    },
  });
  expect(cadastro.ok(), await cadastro.text()).toBe(true);
  const pessoaId = (await cadastro.json()).result.data.pessoaId;
  await page.addInitScript(
    ({ token, expiraEm }) => sessionStorage.setItem("painel-token", JSON.stringify({ token, expiraEm })),
    sessao,
  );
  await page.goto(`/plataforma/cliente-360/${pessoaId}`);
  await expect(page.getByRole("heading", { name: "Perfil fictício de consentimento", exact: true })).toBeVisible();
  await expect(page.getByText(/Empresa Fictícia|NossaGente|teste-responsivo/)).toHaveCount(0);
  await expect(page.getByRole("row").filter({ hasText: /^Cadastro [a-f0-9]{8}/ })).toContainText("Atendimento");
  for (const width of [390, 820, 1280]) {
    await page.setViewportSize({ width, height: 900 });
    await expect
      .poll(() => page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth))
      .toBe(true);
    const revogar = page.getByRole("button", { name: "Revogar", exact: true });
    await revogar.focus();
    await expect(revogar).toBeFocused();
    const posicao = await revogar.boundingBox();
    expect(posicao).not.toBeNull();
    expect(posicao!.height).toBeGreaterThanOrEqual(44);
    expect(posicao!.x).toBeGreaterThanOrEqual(0);
    expect(posicao!.x + posicao!.width).toBeLessThanOrEqual(width);
    await expect(page.getByText("Concedido", { exact: true })).toBeVisible();
  }
  page.once("dialog", (dialog) => dialog.accept());
  await page.getByRole("button", { name: "Revogar", exact: true }).click();
  await expect(page.getByText("Revogado", { exact: true })).toBeVisible();
  await expect(page.getByRole("button", { name: "Revogar", exact: true })).toHaveCount(0);
});
