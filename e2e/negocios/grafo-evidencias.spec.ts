import { expect, test } from "@playwright/test";

test.use({ serviceWorkers: "block" });
test("grafo: documento com evidência e navegação por teclado", async ({ page, request, baseURL }, info) => {
  if (!baseURL || new URL(baseURL).hostname !== "localhost") throw Error("Ensaio mutável somente local.");
  const login = await request.post("/painel/entrar", {
    data: { site: "guimaraes", usuario: "admin", senha: "Senha-equipe-ficticia-E2E" },
  });
  expect(login.ok()).toBe(true);
  const sessao = await login.json();
  const post = async (rota: string, data: object) => {
    const r = await request.post(`/trpc/${rota}`, { headers: { authorization: `Bearer ${sessao.token}` }, data });
    expect(r.ok()).toBe(true);
    return (await r.json()).result.data;
  };
  const p = await post("construtora.projetosPrivados.salvar", {
    nome: `Projeto fictício grafo ${info.project.name} ${crypto.randomUUID()}`,
    cidade: "Tangará da Serra",
    empresaFonte: "Empresa fictícia",
    origem: "proprio",
    etapa: "Estudo",
    fonteUrl: "https://example.com/projeto",
    referencia: "2026-01-01",
  });
  const d = await post("construtora.projetosPrivados.documento", {
    projetoId: p.id,
    documento: {
      titulo: "Memorial fictício",
      tipo: "memorial",
      url: "https://example.com/memorial",
      versao: "1",
      referencia: "2026-01-01",
      conferido: false,
    },
  });
  // Mais de 80 referências exercitam o antigo corte silencioso da lista.
  for (let i = 2; i <= 81; i++)
    await post("construtora.projetosPrivados.documento", {
      projetoId: p.id,
      documento: {
        titulo: `Documento fictício ${i}`,
        tipo: "memorial",
        url: `https://example.com/memorial-${i}`,
        versao: "1",
        referencia: "2026-01-01",
        conferido: false,
      },
    });
  const { imovel: terreno } = await post("imobiliaria.admin.imoveis.salvar", {
    site: "guimaraes",
    dados: {
      tipo: "terreno",
      finalidades: ["venda"],
      titulo: "Terreno fictício estudo do projeto",
      descricao: "Terreno inteiramente fictício para testar vínculo explícito ao projeto, sem dados de cliente real.",
      bairro: "Centro",
      cidade: "Tangará da Serra",
      uf: "MT",
      areaTerreno: 300,
      precoVenda: 150000,
      fotos: [{ url: "https://example.com/terreno-ficticio.jpg", ordem: 0 }],
    },
  });
  await post("imobiliaria.admin.imoveis.alterarStatus", { site: "guimaraes", id: terreno.id, status: "publicado" });
  await page.addInitScript((s) => sessionStorage.setItem("painel-token", JSON.stringify(s)), sessao);
  await page.goto("/plataforma/construtora/inteligencia");
  await page.getByRole("button", { name: "Decisões e comparativos", exact: true }).click();
  const vinculo = page.getByRole("region", { name: `Terreno do projeto ${p.nome}`, exact: true });
  await vinculo.getByRole("combobox", { name: "Terreno do acervo público", exact: true }).selectOption(terreno.id);
  await vinculo
    .getByRole("textbox", { name: "Justificativa do vínculo ou remoção", exact: true })
    .fill("Estudo documental do terreno fictício");
  await vinculo.getByRole("button", { name: "Registrar vínculo do terreno", exact: true }).click();
  await expect(vinculo).toContainText("Estudo documental do terreno fictício");
  await vinculo.getByRole("button", { name: "Consultar histórico do vínculo", exact: true }).click();
  await expect(vinculo).toContainText("1 alterações registradas.");
  await page.getByRole("button", { name: "Grafo da construtora", exact: true }).click();
  const seletor = page.getByRole("combobox", { name: "Selecionar nó do grafo" });
  await seletor.selectOption(`terreno:guimaraes:${terreno.id}`);
  const terrenoPainel = page.locator(".plat-grafo-lado");
  await terrenoPainel
    .locator("li")
    .filter({ has: page.getByText("terreno vinculado pela equipe", { exact: true }) })
    .locator("summary")
    .press("Enter");
  await expect(terrenoPainel).toContainText("não comprova propriedade ou aprovação legal");
  await seletor.selectOption(`documento_projeto:${d.documentos[0].id}`);
  await seletor.focus();
  await expect(seletor).toBeFocused();
  const painel = page.locator(".plat-grafo-lado");
  await expect(painel).toContainText("Sem conferência");
  await painel.getByText("Sem conferência · Ver evidências", { exact: true }).press("Enter");
  await expect(painel).toContainText("Documento vinculado ao projeto, ainda sem conferência da equipe.");
  await expect(painel.getByRole("link", { name: "Abrir fonte da ligação" })).toHaveAttribute(
    "href",
    "https://example.com/memorial",
  );
  await seletor.selectOption(`projeto_privado:${p.id}`);
  await painel.getByRole("combobox", { name: "O que deseja verificar?" }).selectOption("documentos");
  await expect(painel.locator("ul.plat-linhas > li")).toHaveCount(81);
  await expect(painel.getByRole("button", { name: "Documento fictício 81", exact: true })).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 2)).toBe(true);
});
