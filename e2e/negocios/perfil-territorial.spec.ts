import { expect, test } from "@playwright/test";

/** Perfil do entorno pelo Censo 2022: base local do IBGE, sem chamada externa com dado de cliente. */
test.describe("perfil territorial (Censo 2022)", () => {
  test.beforeEach(async ({ page, request }) => {
    const r = await request.post("/painel/entrar", {
      data: { site: "casanova", usuario: "admin", senha: "Senha-equipe-ficticia-E2E" },
    });
    expect(r.ok()).toBeTruthy();
    const sessao = await r.json();
    await page.addInitScript(
      ({ token, expiraEm }) => sessionStorage.setItem("painel-token", JSON.stringify({ token, expiraEm })),
      sessao,
    );
  });

  test("ranking de bairros de Tangará da Serra no Mercado diário", async ({ page }, info) => {
    await page.goto("/plataforma/mercado");
    const ranking = page.getByRole("region", { name: "Bairros de Tangará da Serra pela renda (Censo 2022)" });
    await expect(ranking).toBeVisible({ timeout: 30000 });
    const linha = ranking.getByRole("row", { name: /Jardim Cidade Alta/ });
    await expect(linha).toContainText("R$ 3.000");
    await expect(ranking.getByRole("row")).toHaveCount(29); // cabeçalho + 28 bairros oficiais
    await ranking.screenshot({ path: info.outputPath("ranking-bairros.png") });
  });

  test("ficha do imóvel mostra o entorno pelo setor ou bairro", async ({ page }, info) => {
    // CA2615 (demonstração) tem coordenada: o perfil sai pelo setor censitário.
    await page.goto("/plataforma/imoveis/00000000-0000-4000-9000-000000000001");
    await page.getByRole("button", { name: /Ficha Técnica por Ambientes/ }).click();
    const cartao = page.getByRole("region", { name: "Perfil do entorno do imóvel (Censo 2022)" });
    await expect(cartao).toBeVisible({ timeout: 30000 });
    await expect(cartao).toContainText("Setor censitário");
    await expect(cartao).toContainText("Renda mediana do responsável");
    await expect(cartao).toContainText("Não é a renda, o hábito nem o consumo de nenhuma pessoa");
    await cartao.screenshot({ path: info.outputPath("entorno-imovel.png") });
  });
});
