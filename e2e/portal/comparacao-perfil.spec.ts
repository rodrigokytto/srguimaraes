import { expect, test } from "@playwright/test";

test("comparação por perfil reordena sem nova consulta e compartilha só os imóveis públicos", async ({
  page,
  request,
  baseURL,
}, info) => {
  if (!baseURL || new URL(baseURL).hostname !== "localhost") throw Error("Somente ambiente local isolado.");
  const login = await request.post("/painel/entrar", {
    data: { site: "guimaraes", usuario: "admin", senha: "Senha-equipe-ficticia-E2E" },
  });
  expect(login.ok()).toBeTruthy();
  const { token } = await login.json();
  const headers = { authorization: `Bearer ${token}` };
  const base = {
    tipo: "apartamento",
    finalidades: ["venda", "aluguel"],
    descricao:
      "Imóvel fictício para testar escolhas por perfil, despesas conhecidas, acessibilidade e vídeos no ambiente local isolado.",
    bairro: "Centro",
    cidade: "Tangará da Serra",
    uf: "MT",
    quartos: 2,
    vagas: 1,
    areaConstruida: 60,
    precoVenda: 400000,
    precoAluguel: 1500,
    fotos: [{ url: "https://example.com/foto-ficticia.jpg", ordem: 0 }],
  };
  async function criar(titulo: string, extra: object, publicar = true) {
    const r = await request.post("/trpc/imobiliaria.admin.imoveis.salvar", {
      headers,
      data: { site: "guimaraes", dados: { ...base, titulo, ...extra } },
    });
    expect(r.ok()).toBeTruthy();
    const imovel = (await r.json()).result.data.imovel;
    if (publicar)
      expect(
        (
          await request.post("/trpc/imobiliaria.admin.imoveis.alterarStatus", {
            headers,
            data: { site: "guimaraes", id: imovel.id, status: "publicado" },
          })
        ).ok(),
      ).toBeTruthy();
    return imovel;
  }
  const conhecido = await criar(`Apartamento completo fictício ${info.project.name}`, {
    valorCondominio: 0,
    iptuAnual: 0,
    fichaDetalhada: { elevador: true, acessibilidade: "sim", andar: 0 },
    videos: [{ titulo: "Visita fictícia", url: "https://example.com/visita-ficticia.mp4", ordem: 0 }],
  });
  const pendente = await criar(`Apartamento pendente fictício ${info.project.name}`, {});
  const privado = await criar(`Apartamento rascunho fictício ${info.project.name}`, {}, false);
  const chamadas: string[] = [];
  page.on("request", (r) => {
    if (r.url().includes("/trpc/")) chamadas.push(r.url());
  });
  await page.goto(`/favoritos?imoveis=${pendente.codigo},${conhecido.codigo},${privado.codigo}`);
  await expect(page.getByRole("heading", { name: "Seleção compartilhada", exact: true })).toBeVisible();
  const consentimento = page.getByRole("button", { name: "Entendi", exact: true });
  if (await consentimento.isVisible()) await consentimento.click();
  const tabela = page.getByRole("table", { name: "Comparação dos anúncios pelas suas prioridades", exact: true });
  await expect(tabela).toBeVisible();
  await expect(tabela).not.toContainText(privado.titulo);
  await page.getByLabel("O que você procura", { exact: true }).selectOption("aluguel");
  await page.getByLabel("Limite mensal com condomínio e IPTU", { exact: true }).fill("2.000,00");
  await page.getByLabel("Elevador", { exact: true }).check();
  await page.getByLabel("Vídeo para conhecer o imóvel", { exact: true }).check();
  await expect(tabela.locator("thead th").nth(1)).toContainText(conhecido.codigo);
  const conhecidoPerfil = tabela
    .getByRole("row")
    .filter({ has: page.getByRole("rowheader", { name: "Seu perfil: critérios e pendências", exact: true }) })
    .locator("td")
    .first();
  await expect(conhecidoPerfil).toContainText("0 a confirmar");
  await expect(page.getByRole("region", { name: "Resumo da seleção", exact: true })).toContainText(conhecido.codigo);
  const antes = chamadas.length;
  await page.getByLabel("Acessibilidade informada como completa", { exact: true }).check();
  await conhecidoPerfil.getByText(`Ver motivos de ${conhecido.codigo}`, { exact: true }).click();
  await expect(conhecidoPerfil).toContainText("Acessibilidade: Atende");
  expect(chamadas.length).toBe(antes);
  await page.getByRole("button", { name: "Compartilhar seleção", exact: true }).click();
  const endereco = await page.getByLabel("Link da seleção", { exact: true }).inputValue();
  const u = new URL(endereco);
  expect([...u.searchParams.keys()]).toEqual(["imoveis"]);
  expect(u.searchParams.get("imoveis")).not.toContain(privado.codigo);
  expect(endereco).not.toContain("2000");
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(
    (page.viewportSize()?.width ?? 0) + 2,
  );
  await page.screenshot({ path: info.outputPath("comparacao-perfil.png"), fullPage: true });
  await page.goto(endereco);
  await expect(page.getByRole("heading", { name: "Seleção compartilhada", exact: true })).toBeVisible();
  await expect(tabela).toContainText(conhecido.codigo);
});
