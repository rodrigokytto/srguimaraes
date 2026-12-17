import { expect, test } from "@playwright/test";

test("diretório de fontes reais mostra pendências e filtros sem disparar coleta", async ({
  page,
  request,
  baseURL,
}) => {
  if (!baseURL || new URL(baseURL).hostname !== "localhost") throw Error("Somente ambiente local isolado.");
  const r = await request.post("/painel/entrar", {
    data: { site: "guimaraes", usuario: "admin", senha: "Senha-equipe-ficticia-E2E" },
  });
  expect(r.ok()).toBeTruthy();
  const sessao = await r.json();
  const entrada = encodeURIComponent(JSON.stringify({ site: "guimaraes" }));
  const respostaAgentes = await request.get(`/trpc/integracoes.coletas.listar?input=${entrada}`, {
    headers: { authorization: `Bearer ${sessao.token}` },
  });
  expect(respostaAgentes.ok()).toBe(true);
  const agentes: { id: string; disponivel: boolean }[] = (await respostaAgentes.json()).result.data;
  expect(new Set(agentes.map((agente) => agente.id)).size).toBe(agentes.length);
  expect(agentes.find((agente) => agente.id === "potencial")?.disponivel).toBe(false);
  const respostaFontes = await request.get(`/trpc/integracoes.mercado.fontesAcompanhadas?input=${entrada}`, {
    headers: { authorization: `Bearer ${sessao.token}` },
  });
  expect(respostaFontes.ok()).toBe(true);
  const fontes: { id: string }[] = (await respostaFontes.json()).result.data;
  expect(fontes.length).toBeGreaterThan(0);
  await page.addInitScript(
    ({ token, expiraEm }) => sessionStorage.setItem("painel-token", JSON.stringify({ token, expiraEm })),
    sessao,
  );
  const coletas: string[] = [];
  page.on("request", (r) => {
    if (r.url().includes("mercado.coletar")) coletas.push(r.url());
  });
  await page.goto("/plataforma/mercado");
  await expect(
    page.getByRole("heading", {
      name: `Radar Imobiliário de Tangará da Serra · ${fontes.length} fontes cadastradas`,
      exact: true,
    }),
  ).toBeVisible();
  const filtro = page.getByLabel("Imobiliária da oferta", { exact: true });
  await expect(filtro.locator("option")).toHaveCount(fontes.length + 1);
  await page.getByText(`Conferir ${fontes.length} fontes e pendências de coleta`, { exact: true }).click();
  await expect(page.getByRole("heading", { name: "Potencial Administradora", exact: true })).toBeVisible();
  await expect(
    page.getByText("Empresa de Tangará identificada; domínio/feed oficial de anúncios não confirmado.", {
      exact: false,
    }),
  ).toBeVisible();
  expect(
    await filtro
      .locator("option")
      .evaluateAll((itens) => itens.map((item) => (item as HTMLOptionElement).value).filter(Boolean)),
  ).toEqual(fontes.map((f) => f.id));
  await filtro.selectOption("denilson");
  await page.getByLabel("Finalidade da oferta", { exact: true }).selectOption("locacao");
  await expect(
    page.getByText("Nenhuma oferta encontrada para os filtros selecionados.", { exact: false }),
  ).toBeVisible();
  expect(coletas).toHaveLength(0);
});
