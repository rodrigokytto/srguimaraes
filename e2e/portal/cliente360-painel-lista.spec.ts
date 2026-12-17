import { expect, test } from "@playwright/test";

test("painel do Cliente 360 leva à lista filtrada, que pagina e exporta sem contato", async ({
  page,
  request,
}, info) => {
  const login = await request.post("/painel/entrar", {
    data: { site: "guimaraes", usuario: "admin", senha: "Senha-equipe-ficticia-E2E" },
  });
  expect(login.ok()).toBe(true);
  const sessao = await login.json();
  await page.addInitScript(
    ({ token, expiraEm }) => sessionStorage.setItem("painel-token", JSON.stringify({ token, expiraEm })),
    sessao,
  );
  // Pessoas fictícias suficientes para mais de uma página.
  for (let i = 0; i < 55; i++) {
    const r = await request.post("/trpc/pessoas.clientes.identificar", {
      headers: { authorization: `Bearer ${sessao.token}` },
      data: {
        empresaId: "00000000-0000-4000-8000-00000000e2e1",
        empresaTipo: "otica",
        empresaNome: "Ótica Fictícia E2E",
        sistema: "e2e-lista",
        idExterno: `${info.project.name}-${i}`,
        nome: `Pessoa Fictícia Lista ${info.project.name} ${String(i).padStart(2, "0")}`,
        endereco: { cidade: "Cuiabá", uf: "MT" },
      },
    });
    expect(r.ok()).toBe(true);
  }
  const erros: string[] = [];
  page.on("pageerror", (e) => erros.push(String(e)));

  await page.goto("/plataforma/cliente-360/inicial");
  await expect(page.getByRole("heading", { name: "Painel do Cliente 360", exact: true })).toBeVisible();
  await expect(page.getByRole("link", { name: /Clientes no grupo/ })).toBeVisible();
  await expect(page.getByRole("heading", { name: /Clientes por empresa/ })).toBeVisible();
  await expect(page.getByRole("region", { name: "Prontos para imóvel" })).toBeVisible();
  await page.screenshot({ path: info.outputPath("painel-cliente360.png"), fullPage: true });

  // Indicador leva à lista já filtrada; o filtro aparece como etiqueta removível.
  await page.getByRole("link", { name: /Cadastros fracos/ }).click();
  await expect(page).toHaveURL(/qualidade=baixa/);
  await expect(page.getByRole("button", { name: /Qualidade: Fraca/ })).toBeVisible();
  await page.getByRole("button", { name: "Limpar filtros", exact: true }).click();

  // Filtro por cidade (sem acento) e empresa, com paginação.
  await page.getByText("Filtros e ordem", { exact: true }).click();
  await page.getByLabel("Cidade", { exact: true }).fill("cuiaba");
  await page.getByLabel("Cidade", { exact: true }).press("Enter");
  await page.getByRole("checkbox", { name: "Ótica" }).click();
  await expect(page.getByRole("checkbox", { name: "Ótica" })).toBeChecked();
  await page.getByRole("textbox", { name: /Buscar por nome/ }).fill(`Lista ${info.project.name}`);
  await page.getByRole("button", { name: "Buscar", exact: true }).click();
  await expect(page.getByText("55 pessoa(s) neste recorte")).toBeVisible();
  await expect(page.getByText("Página 1 de 2")).toBeVisible();
  // O termo (que pode ser CPF) nunca vai para o endereço da página.
  expect(page.url()).not.toContain("Lista");
  await page.getByRole("button", { name: "Próxima", exact: true }).click();
  await expect(page.getByText("Página 2 de 2")).toBeVisible();
  await expect(page.getByRole("link", { name: new RegExp(`Lista ${info.project.name} 54`) })).toBeVisible();

  const download = page.waitForEvent("download");
  await page.getByRole("button", { name: /Exportar planilha/ }).click();
  const arquivo = await download;
  const caminho = await arquivo.path();
  const { readFileSync } = await import("node:fs");
  const csv = readFileSync(caminho, "utf8");
  expect(csv.split("\r\n")).toHaveLength(56);
  expect(csv).toContain('"Nome";"Tipo";"Empresas";"Cadastros";"Qualidade";"Cidade";"Atualizado em"');
  await expect(page.getByText(/55 pessoa\(s\) exportada\(s\)/)).toBeVisible();

  expect(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth)).toBe(
    true,
  );
  expect(erros).toEqual([]);
});
