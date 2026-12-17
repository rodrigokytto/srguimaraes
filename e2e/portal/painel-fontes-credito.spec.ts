import { expect, test } from "@playwright/test";

// page.route não intercepta requisições tomadas pelo SW. O PWA tem suíte própria com SW ativo.
test.use({ serviceWorkers: "block" });

test("painel consulta fontes por GET, distingue pendências e repete apenas as necessárias", async ({
  page,
  request,
}) => {
  const login = await request.post("/painel/entrar", {
    data: { site: "guimaraes", usuario: "admin", senha: "Senha-equipe-ficticia-E2E" },
  });
  expect(login.ok()).toBeTruthy();
  const sessao = await login.json();
  await page.addInitScript(
    ({ token, expiraEm }) => sessionStorage.setItem("painel-token", JSON.stringify({ token, expiraEm })),
    sessao,
  );
  const consultas: string[] = [];
  let pendencias = true;
  await page.route("**/api/gestao-portal/credito/catalogos-publicos/*?site=*", async (rota) => {
    expect(["guimaraes", "localhost"]).toContain(new URL(rota.request().url()).searchParams.get("site"));
    expect(rota.request().method()).toBe("GET");
    expect(rota.request().postData()).toBe(null);
    const banco = new URL(rota.request().url()).pathname.split("/").at(-1)!;
    consultas.push(banco);
    const completo = {
      fonte: "https://fonte-ficticia.example/catalogo",
      estado: "consultado",
      total: 2,
      amostra: 2,
      tipos: ["FINANCIAMENTO_IMOBILIARIO_SISTEMA_FINANCEIRO_HABITACAO_SFH"],
    };
    let financiamentos: object = completo;
    if (pendencias && banco === "bb")
      financiamentos = { fonte: completo.fonte, estado: "indisponivel", motivo: "acesso_recusado" };
    if (pendencias && banco === "sicoob") financiamentos = { ...completo, amostra: 1 };
    if (pendencias && ["guanabara", "unicred"].includes(banco))
      financiamentos = { ...completo, total: null, totalDeclarado: 1, revalidado: true };
    await rota.fulfill({
      json: { banco, consultadoEm: "2026-11-10T12:00:00Z", financiamentos, emprestimos: completo },
    });
  });
  await page.goto("/plataforma/credito");
  await page.getByRole("button", { name: "Conexões bancárias", exact: true }).click();
  await page.getByRole("button", { name: "Conferir conexões de crédito", exact: true }).click();
  const painel = page.getByRole("region", { name: "Visão de todas as fontes" });
  await expect(painel).toContainText("Nenhuma fonte consultada nesta tela.");
  await painel.getByRole("button", { name: "Consultar todas as fontes", exact: true }).click();
  await expect(painel).toContainText("13 de 13 fontes verificadas");
  await expect(painel).toContainText("9 completas");
  await expect(painel).toContainText("4 com pendências");
  expect(new Set(consultas).size).toBe(13);
  await expect(painel).toContainText("Revalidado · divergência confirmada na fonte");
  const evidencia = page.waitForEvent("download");
  await painel.getByRole("button", { name: "Baixar evidências públicas", exact: true }).click();
  const arquivo = await evidencia;
  const relatorio = JSON.parse(await (await import("node:fs/promises")).readFile((await arquivo.path())!, "utf8"));
  expect(relatorio.resultados).toHaveLength(13);
  expect(
    relatorio.resultados.find((r: { banco: string }) => r.banco === "unicred").dados.financiamentos.totalDeclarado,
  ).toBe(1);
  await expect(painel).toContainText("Acesso recusado pela fonte");
  await expect(painel).toContainText("Lista parcial");
  await expect(painel).toContainText("Total divergente");
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(
    (page.viewportSize()?.width ?? 0) + 2,
  );
  await painel.scrollIntoViewIfNeeded();
  await painel.screenshot({ path: test.info().outputPath("painel-fontes.png") });
  pendencias = false;
  consultas.length = 0;
  await painel.getByRole("button", { name: "Repetir fontes com pendências", exact: true }).click();
  await expect(painel).toContainText("13 completas");
  await expect(painel.getByRole("button", { name: "Repetir fontes com pendências", exact: true })).toBeDisabled();
  expect(consultas.sort()).toEqual(["bb", "guanabara", "sicoob", "unicred"]);
});

test("parar a consulta limita a fila e libera o botão para nova consulta", async ({ page, request }) => {
  const login = await request.post("/painel/entrar", {
    data: { site: "guimaraes", usuario: "admin", senha: "Senha-equipe-ficticia-E2E" },
  });
  expect(login.ok()).toBeTruthy();
  await page.addInitScript(
    ({ token, expiraEm }) => sessionStorage.setItem("painel-token", JSON.stringify({ token, expiraEm })),
    await login.json(),
  );
  let recebidas = 0;
  let liberar!: () => void;
  const espera = new Promise<void>((resolve) => {
    liberar = resolve;
  });
  await page.route("**/api/gestao-portal/credito/catalogos-publicos/*?site=*", async (rota) => {
    expect(["guimaraes", "localhost"]).toContain(new URL(rota.request().url()).searchParams.get("site"));
    recebidas++;
    await espera;
    await rota.abort();
  });
  await page.goto("/plataforma/credito");
  await page.getByRole("button", { name: "Conexões bancárias", exact: true }).click();
  await page.getByRole("button", { name: "Conferir conexões de crédito", exact: true }).click();
  const painel = page.getByRole("region", { name: "Visão de todas as fontes" });
  await painel.getByRole("button", { name: "Consultar todas as fontes", exact: true }).click();
  try {
    await expect.poll(() => recebidas).toBe(2);
    await painel.getByRole("button", { name: "Parar consulta", exact: true }).click();
    await expect(painel).toContainText("Consulta interrompida");
    await expect(painel.getByRole("button", { name: "Consultar todas as fontes", exact: true })).toBeEnabled();
    await expect(painel.getByRole("button", { name: "Repetir fontes com pendências", exact: true })).toBeDisabled();
  } finally {
    liberar();
  }
  await expect(painel.getByRole("button", { name: "Parar consulta", exact: true })).toHaveCount(0);
  expect(recebidas).toBe(2);
});

test("perda de permissão interrompe a fila e apresenta a mensagem de acesso", async ({ page, request }) => {
  const login = await request.post("/painel/entrar", {
    data: { site: "guimaraes", usuario: "admin", senha: "Senha-equipe-ficticia-E2E" },
  });
  expect(login.ok()).toBeTruthy();
  await page.addInitScript(
    ({ token, expiraEm }) => sessionStorage.setItem("painel-token", JSON.stringify({ token, expiraEm })),
    await login.json(),
  );
  let recebidas = 0;
  await page.route("**/api/gestao-portal/credito/catalogos-publicos/*?site=*", async (rota) => {
    expect(["guimaraes", "localhost"]).toContain(new URL(rota.request().url()).searchParams.get("site"));
    recebidas++;
    await rota.fulfill({ status: 403, json: { erro: "Permissão financeira necessária." } });
  });
  await page.goto("/plataforma/credito");
  await page.getByRole("button", { name: "Conexões bancárias", exact: true }).click();
  await page.getByRole("button", { name: "Conferir conexões de crédito", exact: true }).click();
  const painel = page.getByRole("region", { name: "Visão de todas as fontes" });
  await painel.getByRole("button", { name: "Consultar todas as fontes", exact: true }).click();
  await expect(painel.getByRole("status").filter({ hasText: "Permissão financeira necessária." })).toBeVisible();
  await expect(painel.getByRole("button", { name: "Consultar todas as fontes", exact: true })).toBeEnabled();
  expect(recebidas).toBeGreaterThan(0);
  expect(recebidas).toBeLessThanOrEqual(2);
});

test("homologação prioriza Santander e exporta roteiro sem habilitar envio", async ({ page, request }) => {
  const login = await request.post("/painel/entrar", {
    data: { site: "guimaraes", usuario: "admin", senha: "Senha-equipe-ficticia-E2E" },
  });
  await page.addInitScript(
    ({ token, expiraEm }) => sessionStorage.setItem("painel-token", JSON.stringify({ token, expiraEm })),
    await login.json(),
  );
  await page.goto("/plataforma/credito");
  await page.getByRole("button", { name: "Conexões bancárias", exact: true }).click();
  await page.getByRole("button", { name: "Conferir conexões de crédito", exact: true }).click();
  const roteiro = page.getByRole("region", { name: "Homologação dos canais bancários" });
  await expect(roteiro).toContainText("8 canais em preparação");
  await expect(roteiro).toContainText("Santander como primeiro piloto");
  await roteiro.getByText("Santander · primeiro piloto", { exact: true }).click();
  await expect(roteiro).toContainText("código de parceiro PGCom");
  await expect(roteiro).toContainText("CRM e Cliente 360");
  const aguardando = page.waitForEvent("download");
  await roteiro.getByRole("button", { name: "Baixar roteiro Santander", exact: true }).click();
  const download = await aguardando;
  expect(download.suggestedFilename()).toBe("homologacao-santander.json");
  const texto = await (await import("node:fs/promises")).readFile((await download.path())!, "utf8");
  const dados = JSON.parse(texto);
  expect(dados.envioHabilitado).toBe(false);
  expect(dados.ensaios).toEqual(expect.arrayContaining([expect.stringContaining("CRM e Cliente 360")]));
  await roteiro.screenshot({ path: test.info().outputPath("homologacao.png") });
});
