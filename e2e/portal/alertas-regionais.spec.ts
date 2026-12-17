import { expect, test } from "@playwright/test";

test("grafo: alerta vermelho tem evidência e perde urgência quando vence", async ({ page, request }, info) => {
  const login = await request.post("/painel/entrar", {
    data: { site: "guimaraes", usuario: "admin", senha: "Senha-equipe-ficticia-E2E" },
  });
  expect(login.ok()).toBe(true);
  await page.addInitScript(
    ({ token, expiraEm }) => sessionStorage.setItem("painel-token", JSON.stringify({ token, expiraEm })),
    await login.json(),
  );
  let vencido = false;
  await page.route("**/trpc/dados.grafo*", async (route) => {
    const resposta = await route.fetch();
    const envelope = await resposta.json();
    for (const item of Array.isArray(envelope) ? envelope : [envelope]) {
      const d = item.result?.data;
      if (!d?.nos) continue;
      d.nos = [
        {
          id: "teste-alerta",
          empresaId: "empresa-ficticia",
          tipo: "analise_mercado",
          rotulo: "Oferta fictícia para testar prioridade",
          fonte: {
            sistema: "radar_mercado",
            registroId: "teste",
            versao: "1",
            observadoEm: new Date().toISOString(),
            confianca: 1,
          },
          propriedades: {
            alertaMercado: {
              nivel: "vermelho",
              motivo: "Revisar cinco comparáveis fictícios; não é oferta real.",
              avaliadoEm: new Date(Date.now() - 3600000).toISOString(),
              validoAte: new Date(Date.now() + (vencido ? -60000 : 3600000)).toISOString(),
              versao: "prioridade_regional_v1",
            },
          },
        },
      ];
      d.arestas = [];
      d.totalNos = 1;
      d.totalArestas = 0;
    }
    await route.fulfill({ response: resposta, json: envelope });
  });
  await page.goto("/plataforma/dados?raiz=teste-alerta");
  const alerta = page.getByRole("complementary", { name: "Prioridade da oportunidade" });
  await expect(alerta).toContainText("Alerta vermelho · revisão prioritária");
  await expect(alerta).toHaveCSS("border-left-color", "rgb(180, 35, 24)");
  await expect(page.locator('circle[cx="420"]')).toHaveAttribute("fill", "#B42318");
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth)).toBe(
    true,
  );
  await alerta.screenshot({ path: info.outputPath("alerta-vermelho.png") });
  vencido = true;
  await page.reload();
  await expect(alerta).toContainText("Sinal vencido · atualizar evidências");
  await expect(page.locator('circle[cx="420"]')).toHaveAttribute("fill", "#0e6b57");
});
