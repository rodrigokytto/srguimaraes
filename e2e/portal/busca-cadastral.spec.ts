import { randomUUID } from "node:crypto";
import { expect, test } from "@playwright/test";

test("crédito busca cliente por nome e troca a seleção apenas ao escolher outro cadastro", async ({
  page,
  request,
}) => {
  const login = await request.post("/painel/entrar", {
    data: { site: "casanova", usuario: "admin", senha: "Senha-equipe-ficticia-E2E" },
  });
  const sessao = await login.json();
  const nomes = [
    `Cliente fictício Aurora ${randomUUID().slice(0, 8)}`,
    `Cliente fictício Boreal ${randomUUID().slice(0, 8)}`,
  ];
  const clientes = [];
  for (const nome of nomes) {
    const r = await request.post("/api/gestao-portal/clientes?site=casanova", {
      headers: { authorization: `Bearer ${sessao.token}`, "x-portal-request": "1" },
      data: { nome, login: `busca-${randomUUID()}`, papel: "cliente" },
    });
    expect(r.ok()).toBe(true);
    clientes.push((await r.json()).cliente);
  }
  await page.addInitScript(
    ({ token, expiraEm }) => sessionStorage.setItem("painel-token", JSON.stringify({ token, expiraEm })),
    sessao,
  );
  await page.goto("/plataforma/credito");
  await page.getByText("Novo dossiê", { exact: true }).click();
  const form = page.getByRole("form", { name: "Criar dossiê", exact: true });
  const busca = form.getByRole("searchbox", { name: "Buscar cliente por nome", exact: true });
  await busca.fill(nomes[0]!);
  await form.getByLabel("Cliente", { exact: true }).selectOption(clientes[0].id);
  await expect(form.getByLabel("Cliente", { exact: true })).toHaveValue(clientes[0].id);
  await busca.fill(nomes[1]!);
  await expect(form.getByLabel("Cliente", { exact: true })).toHaveValue(clientes[0].id);
  await form.getByLabel("Cliente", { exact: true }).selectOption(clientes[1].id);
  await expect(form.getByLabel("Cliente", { exact: true })).toHaveValue(clientes[1].id);
  for (const width of [390, 820, 1280]) {
    await page.setViewportSize({ width, height: 900 });
    await expect
      .poll(async () => {
        const b = await form.boundingBox();
        return !!b && b.x >= 0 && b.x + b.width <= width + 1;
      })
      .toBe(true);
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth),
    ).toBe(true);
  }
  await busca.scrollIntoViewIfNeeded();
  await page.screenshot({ path: test.info().outputPath("credito-busca-nome.png") });
});

test("busca de pessoa ignora resposta antiga e não cria cadastro ao selecionar", async ({ page, request }) => {
  let cadastrosCriados = 0;
  page.on("request", (r) => {
    if (r.method() === "POST" && r.url().includes("/api/gestao-portal/clientes")) cadastrosCriados++;
  });
  const login = await request.post("/painel/entrar", {
    data: { site: "casanova", usuario: "admin", senha: "Senha-equipe-ficticia-E2E" },
  });
  const sessao = await login.json();
  await page.addInitScript(
    ({ token, expiraEm }) => sessionStorage.setItem("painel-token", JSON.stringify({ token, expiraEm })),
    sessao,
  );
  let liberar!: () => void;
  const atraso = new Promise<void>((resolve) => {
    liberar = resolve;
  });
  const primeiro = randomUUID(),
    segundo = randomUUID();
  await page.route("**/trpc/pessoas.clientes.opcoes*", async (route) => {
    const termo = route.request().postDataJSON()["0"].termo;
    if (termo === "Primeiro") await atraso;
    await route.fulfill({
      json: [
        {
          result: {
            data: [
              {
                id: termo === "Primeiro" ? primeiro : segundo,
                nome: termo === "Primeiro" ? "Primeiro Fictício" : "Segundo Fictício",
                tipo: "PF",
                cidade: "Tangará da Serra/MT",
              },
            ],
          },
        },
      ],
    });
  });
  await page.route("**/trpc/pessoas.clientes.referencia*", (route) =>
    route.fulfill({ json: [{ result: { data: { id: segundo, nome: "Segundo Fictício", tipo: "PF" } } }] }),
  );
  await page.goto("/plataforma/portal-clientes");
  const busca = page.getByRole("searchbox", {
    name: "Buscar aproveitar pessoa do cliente 360 (opcional) por nome",
    exact: true,
  });
  await expect(busca).toBeVisible();
  const primeira = page.waitForRequest(
    (r) => r.url().includes("pessoas.clientes.opcoes") && r.postDataJSON()["0"].termo === "Primeiro",
  );
  await busca.fill("Primeiro");
  await primeira;
  await busca.fill("Segundo");
  const selecionar = page.getByLabel("Aproveitar pessoa do Cliente 360 (opcional)", { exact: true });
  await expect(selecionar.getByRole("option", { name: /Segundo Fictício/ })).toHaveCount(1);
  await selecionar.selectOption(segundo);
  const respostaAntiga = page.waitForResponse(
    (r) => r.url().includes("pessoas.clientes.opcoes") && r.request().postDataJSON()["0"].termo === "Primeiro",
  );
  liberar();
  await (await respostaAntiga).finished();
  await expect(selecionar).toHaveValue(segundo);
  await expect(selecionar.getByRole("option", { name: /Primeiro Fictício/ })).toHaveCount(0);
  await busca.fill("");
  await expect(selecionar).toHaveValue(segundo);
  await selecionar.selectOption("");
  await expect(selecionar).toHaveValue("");
  expect(cadastrosCriados).toBe(0);
});
