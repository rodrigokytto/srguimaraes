import { randomUUID } from "node:crypto";
import { expect, test } from "@playwright/test";

test("cadastra, revisa, consulta a fonte e retira documento", async ({ page }, info) => {
  const ref = randomUUID().replaceAll("-", "").slice(0, 10),
    titulo = `Manual fictício ${ref}`;
  const texto = `O repasse ${ref} deve ocorrer após a conciliação do pagamento de aluguel.`;
  await page.goto("/plataforma/conhecimento");
  await page.getByLabel("Usuário", { exact: true }).fill("admin");
  await page.getByLabel("Senha", { exact: true }).fill("Senha-ficticia-conhecimento");
  await page.getByRole("button", { name: "Entrar", exact: true }).click();
  await expect(page.getByRole("heading", { name: "Base de conhecimento", exact: true })).toBeVisible();
  await page.getByRole("button", { name: "Novo documento", exact: true }).click();
  await page.getByLabel("Título do documento", { exact: true }).fill(titulo);
  await page.getByLabel("Referência de origem", { exact: true }).fill("Manual interno fictício de repasses");
  await page.getByLabel("Quem pode consultar", { exact: true }).selectOption("equipe");
  await page.getByLabel("Número da página 1", { exact: true }).fill("7");
  await page.getByLabel("Texto da página 1", { exact: true }).fill(texto);
  await page.getByRole("button", { name: "Salvar para revisão", exact: true }).click();
  await expect(
    page.getByText("Documento salvo para revisão. Confira o conteúdo antes de aprovar.", { exact: true }),
  ).toBeVisible();
  const buscar = async () => {
    await page.getByLabel("Pesquisar nos documentos", { exact: true }).fill(`repasse ${ref}`);
    const requisicao = page.waitForRequest((r) => r.url().includes("ia.conhecimento.buscar"));
    const resposta = page.waitForResponse((r) => r.url().includes("ia.conhecimento.buscar"));
    await page.getByRole("button", { name: "Pesquisar", exact: true }).click();
    const r = await requisicao;
    expect(r.method()).toBe("POST");
    expect(r.url()).not.toContain(ref);
    expect((await resposta).headers()["cache-control"]).toBe("no-store");
  };
  await buscar();
  await expect(page.getByText(/Nenhum trecho autorizado encontrado/)).toBeVisible();
  const cartao = page
    .getByRole("region", { name: "Documentos da base", exact: true })
    .locator("article")
    .filter({ has: page.getByRole("heading", { name: titulo, exact: true }) });
  await cartao.getByRole("button", { name: "Conferir versão", exact: true }).click();
  const revisao = page.getByRole("region", { name: "Conferir versão", exact: true });
  await expect(revisao.getByText(texto, { exact: true })).toBeVisible();
  await revisao.getByRole("button", { name: "Aprovar versão", exact: true }).click();
  await expect(page.getByText("Versão aprovada e disponível para consulta.", { exact: true })).toBeVisible();
  await buscar();
  const fontes = page.getByRole("region", { name: "Fontes encontradas", exact: true });
  await expect(fontes.getByText(texto, { exact: true })).toBeVisible();
  await expect(fontes.getByText(/Versão 1 · Página 7/)).toBeVisible();
  await page.getByRole("heading", { name: "Base de conhecimento", exact: true }).scrollIntoViewIfNeeded();
  await page.screenshot({ path: `output/conhecimento/${info.project.name}.png`, fullPage: true });
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
  await fontes.getByRole("button", { name: "Abrir fonte", exact: true }).click();
  await revisao.getByRole("button", { name: "Retirar versão", exact: true }).click();
  await expect(page.getByText("Versão retirada das novas consultas.", { exact: true })).toBeVisible();
  await buscar();
  await expect(page.getByText(/Nenhum trecho autorizado encontrado/)).toBeVisible();
});
