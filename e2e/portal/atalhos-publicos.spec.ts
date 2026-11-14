import { expect, test } from "@playwright/test";

test("atalho do Tour preserva código, consulta e âncora", async ({ page }) => {
  await page.goto("/tours/CA2235?origem=teste#video");
  await expect(page).toHaveURL(/\/tour\/CA2235\?origem=teste#video$/);
});

test("Tour abre o vídeo principal e alterna para a versão completa no mesmo player", async ({ page }) => {
  const principal = "/videos/CasaNova_WhatsApp_Curto_23s.mp4";
  const completa = "/videos/CasaNova_Tour_Longo_Completo_76s.mp4";
  let temCompleta = true;
  await page.route("**/trpc/*", async (route) => {
    const url = new URL(route.request().url());
    const rotas = decodeURIComponent(url.pathname.split("/").at(-1) ?? "").split(",");
    if (!rotas.includes("imobiliaria.publico.detalhe")) return route.continue();
    const detalhe = {
      result: {
        data: {
          imovel: {
            codigo: "CA2235",
            slug: "casa-ficticia",
            titulo: "Casa fictícia para o Tour",
            bairro: "Centro",
            cidade: "Tangará da Serra",
            finalidades: ["venda"],
            fotos: [],
            videoUrl: principal,
            videos: temCompleta ? [{ url: completa, titulo: "Versão completa · Vídeo de teste", ordem: 1 }] : [],
          },
        },
      },
    };
    if (rotas.length === 1) {
      return route.fulfill({ status: 200, json: url.searchParams.has("batch") ? [detalhe] : detalhe });
    }
    const resposta = await route.fetch();
    const corpo = await resposta.json();
    const json = Array.isArray(corpo)
      ? corpo.map((item, indice) => (rotas[indice] === "imobiliaria.publico.detalhe" ? detalhe : item))
      : detalhe;
    await route.fulfill({ status: 200, json });
  });

  await page.goto("/tour/CA2235");
  const player = page.locator("video");
  const botaoCompleta = page.getByRole("button", { name: "Ver versão completa", exact: true });
  const botaoPrincipal = page.getByRole("button", { name: "Vídeo Tour", exact: true });
  await expect(player).toHaveAttribute("src", principal);
  await botaoCompleta.click();
  await expect(player).toHaveAttribute("src", completa);
  await expect(botaoCompleta).toHaveAttribute("aria-pressed", "true");
  await botaoPrincipal.click();
  await expect(player).toHaveAttribute("src", principal);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(
    (page.viewportSize()?.width ?? 0) + 2,
  );

  temCompleta = false;
  await page.reload();
  await expect(player).toHaveAttribute("src", principal);
  await expect(botaoCompleta).toHaveCount(0);
});

test("atalho do Sentinela abre os alertas da coleta real", async ({ page, request }) => {
  const login = await request.post("/painel/entrar", {
    data: { site: "casanova", usuario: "admin", senha: "Senha-equipe-ficticia-E2E" },
  });
  expect(login.ok()).toBe(true);
  await page.addInitScript((s) => sessionStorage.setItem("painel-token", JSON.stringify(s)), await login.json());
  await page.goto("/sentinela");
  await expect(page).toHaveURL(/\/plataforma\/mercado-regiao\?aba=sentinela$/);
  await expect(page.getByRole("heading", { name: "Alertas da coleta real", exact: true })).toBeVisible();
});
