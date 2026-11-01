import { expect, test } from "@playwright/test";

test.use({ serviceWorkers: "block" });
test("grafo: documento com evidência e navegação por teclado", async ({ page, request, baseURL }) => {
  if (!baseURL || new URL(baseURL).hostname !== "localhost") throw Error("Ensaio mutável somente local.");
  const login = await request.post("/painel/entrar", {
    data: { site: "casanova", usuario: "admin", senha: "Senha-equipe-ficticia-E2E" },
  });
  expect(login.ok()).toBe(true);
  const sessao = await login.json();
  const post = async (rota: string, data: object) => {
    const r = await request.post(`/trpc/${rota}`, { headers: { authorization: `Bearer ${sessao.token}` }, data });
    expect(r.ok()).toBe(true);
    return (await r.json()).result.data;
  };
  const p = await post("construtora.projetosPrivados.salvar", {
    nome: "Projeto fictício grafo",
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
  await page.addInitScript((s) => sessionStorage.setItem("painel-token", JSON.stringify(s)), sessao);
  await page.goto("/plataforma/construtora/inteligencia");
  await page.getByRole("button", { name: "Grafo da construtora", exact: true }).click();
  const seletor = page.getByRole("combobox", { name: "Selecionar nó do grafo" });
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
