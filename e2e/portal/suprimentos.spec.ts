import { expect, test } from "@playwright/test";

const dia = (dias: number) => {
  const d = new Date();
  d.setUTCDate(d.getUTCDate() + dias);
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "America/Cuiaba",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(d);
};
test("suprimentos: menor custo entregue, pendência de frete e resultado invalidado", async ({
  page,
  request,
}, info) => {
  const resposta = await request.post("/painel/entrar", {
    data: { site: "casanova", usuario: "admin", senha: "Senha-equipe-ficticia-E2E" },
  });
  expect(resposta.ok()).toBe(true);
  await page.addInitScript(
    ({ token, expiraEm }) => sessionStorage.setItem("painel-token", JSON.stringify({ token, expiraEm })),
    await resposta.json(),
  );
  const erros: string[] = [];
  page.on("pageerror", (e) => erros.push(String(e)));
  await page.goto("/plataforma/construtora");
  await page.getByRole("link", { name: /Compras planejadas: comparar/ }).click();
  await expect(page.getByRole("heading", { name: "Quanto custa chegar à obra?" })).toBeVisible();
  const form = page.getByRole("form", { name: "Comparar materiais entregues" });
  for (const [nome, valor] of Object.entries({
    referencia: "PISO-TESTE",
    marca: "Marca fictícia",
    modelo: "Modelo fictício",
    quantidade: "10",
    cep: "78300000",
    necessidade: dia(15),
  }))
    await form.locator(`[name="${nome}"]`).fill(valor);
  for (const id of [1, 2]) {
    for (const [nome, valor] of Object.entries({
      fornecedor: id === 1 ? "Fornecedor local fictício" : "Fornecedor nacional fictício",
      cidade: id === 1 ? "Tangará da Serra" : "São Paulo",
      evidencia: `Cotação fictícia ${id}`,
      conteudo: "2",
      preco: id === 1 ? "100" : "90",
      frete: id === 1 ? "10" : "120",
      descarga: "0",
      adicionais: "0",
      estoque: "100",
      cotada: dia(0),
      validade: dia(7),
      entrega: dia(10),
    }))
      await form.locator(`[name="q${id}-${nome}"]`).fill(valor);
    await form.locator(`[name="q${id}-custos"]`).check();
    await form.locator(`[name="q${id}-prazo"]`).check();
  }
  await form.getByRole("button", { name: "Comparar custo entregue", exact: true }).click();
  const resultado = page.getByRole("region", { name: "Resultado das cotações" });
  await expect(resultado.locator("ol > li").first()).toContainText("Fornecedor local fictício");
  await expect(resultado.locator("ol > li").first()).toContainText(/510,00/);
  await form.locator('[name="q1-frete"]').fill("");
  await expect(resultado).toHaveCount(0);
  await form.getByRole("button", { name: "Comparar custo entregue", exact: true }).click();
  await expect(resultado.locator("ol > li")).toHaveCount(1);
  await expect(resultado).toContainText("Custos de frete, descarga ou adicionais não confirmados");
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth)).toBe(
    true,
  );
  expect(erros).toEqual([]);
  await resultado.screenshot({ path: info.outputPath("suprimentos-resultado.png") });
});
