import { expect, test } from "@playwright/test";

test("vídeos e ambientes persistem e aparecem na ficha pública sem antecipar player externo", async ({
  page,
  request,
  baseURL,
}, info) => {
  if (!baseURL || new URL(baseURL).hostname !== "localhost") throw Error("Somente ambiente local isolado.");
  const login = await request.post("/painel/entrar", {
    data: { site: "casanova", usuario: "admin", senha: "Senha-equipe-ficticia-E2E" },
  });
  expect(login.ok()).toBeTruthy();
  const sessao = await login.json();
  await page.addInitScript(
    ({ token, expiraEm }) => sessionStorage.setItem("painel-token", JSON.stringify({ token, expiraEm })),
    sessao,
  );
  const dados = {
    tipo: "casa",
    finalidades: ["venda"],
    titulo: `Casa fictícia com vídeo ${info.project.name}`,
    descricao:
      "Imóvel fictício criado exclusivamente no teste local, com sala integrada, suíte e área externa para validar o cadastro.",
    bairro: "Centro",
    cidade: "Tangará da Serra",
    uf: "MT",
    precoVenda: 350000,
    areaConstruida: 90,
    fotos: [{ url: "https://example.com/foto-ficticia.jpg", ordem: 0 }],
  };
  const novo = await request.post("/trpc/imobiliaria.admin.imoveis.salvar", {
    headers: { authorization: `Bearer ${sessao.token}` },
    data: { site: "casanova", dados },
  });
  expect(novo.ok()).toBeTruthy();
  const imovel = (await novo.json()).result.data.imovel;
  const erros: string[] = [];
  page.on("pageerror", (e) => erros.push(e.message));
  await page.goto(`/plataforma/imoveis/${imovel.id}`);
  await page.getByRole("button", { name: /^2\. Proprietários/ }).click();
  await expect(page.getByLabel("Nome Completo do Proprietário", { exact: true })).toHaveValue("");
  await expect(page.getByLabel("CPF / CNPJ", { exact: true })).toHaveValue("");
  await expect(page.getByRole("button", { name: "Imprimir Placa", exact: true })).toHaveCount(0);
  await expect(
    page.getByRole("link", { name: "Abrir Documentos para enviar e conferir arquivos", exact: true }),
  ).toHaveAttribute("href", "/plataforma/documentos");
  for (const botao of await page.getByRole("button", { name: "⚠ Falta", exact: true }).all()) {
    await expect(botao).toBeDisabled();
  }
  await page.getByRole("button", { name: "Salvar Dossiê Unificado", exact: true }).click();
  await expect(
    page.getByText(/Alterações preparadas\. Clique em Salvar alterações no editor para persistir\./),
  ).toBeVisible();

  await page.getByRole("button", { name: /^3\. Fotos & Vídeos/ }).click();
  await expect(page.getByRole("heading", { name: "Vídeos do imóvel", exact: true })).toBeVisible();
  await page.getByLabel("Enviar arquivo do celular ou computador", { exact: true }).setInputFiles({
    name: "video-ficticio.mp4",
    mimeType: "video/mp4",
    buffer: Buffer.from("0000ftypisom0000"),
  });
  await expect(page.getByLabel("Prévia do vídeo selecionado", { exact: true })).toBeVisible();
  await page.getByLabel("Enviar arquivo do celular ou computador", { exact: true }).setInputFiles([]);
  await expect(page.getByLabel("Prévia do vídeo selecionado", { exact: true })).toHaveCount(0);
  await page.getByLabel("Título do vídeo", { exact: true }).fill("Visita completa e detalhada");
  await page.getByLabel("O que o vídeo apresenta", { exact: true }).fill("Sala, suítes e área de lazer.");
  await page
    .getByLabel("Ou cadastrar link HTTPS de vídeo", { exact: true })
    .fill("https://www.youtube.com/watch?v=abcdefghijk");
  await page.getByRole("button", { name: "Incluir link", exact: true }).click();
  await page.getByRole("button", { name: "4. Ficha Técnica por Ambientes", exact: true }).click();
  await page.getByLabel("Conservação", { exact: true }).selectOption("boa");
  await page.getByLabel("Elevador", { exact: true }).selectOption("false");
  await page.getByLabel("Andar (0 para térreo)", { exact: true }).fill("0");
  await page.getByLabel("Nome do ambiente", { exact: true }).fill("Sala integrada");
  await page.getByLabel("Área do ambiente em m² (opcional)", { exact: true }).fill("24");
  await page.getByRole("button", { name: "Incluir ambiente", exact: true }).click();
  await page.getByRole("button", { name: "Salvar Alterações", exact: true }).click();
  await expect(page.getByText("Alterações salvas.", { exact: true })).toBeVisible();
  await page.reload();
  await page.getByRole("button", { name: /^3\. Fotos & Vídeos/ }).click();
  await expect(page.getByText("Visita completa e detalhada", { exact: true })).toBeVisible();
  await page.getByRole("button", { name: "4. Ficha Técnica por Ambientes", exact: true }).click();
  await expect(page.getByLabel("Elevador", { exact: true })).toHaveValue("false");
  await page.getByRole("button", { name: "1. Anúncio & Dados Gerais", exact: true }).click();
  await page.getByRole("button", { name: "Publicar no site e portais", exact: true }).click();
  await expect(page.getByText("Situação: No site.", { exact: true })).toBeVisible();
  await page.goto(`/imovel/${imovel.slug}`);
  await page.getByRole("link", { name: "Assistir aos vídeos do imóvel (1)", exact: true }).click();
  await expect(page.getByRole("heading", { name: "Visita completa e detalhada", exact: true })).toBeVisible();
  await expect(page.locator("#videos-imovel iframe")).toHaveCount(0);
  await expect(page.getByText("Sala integrada", { exact: true })).toBeVisible();
  await expect(page.getByText("Térreo", { exact: true })).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(
    (page.viewportSize()?.width ?? 0) + 2,
  );
  await page.screenshot({ path: info.outputPath("videos-ficha-publica.png"), fullPage: true });
  await page.getByRole("button", { name: "Assistir ao vídeo", exact: true }).click();
  await expect(page.locator("#videos-imovel iframe")).toHaveAttribute(
    "src",
    "https://www.youtube-nocookie.com/embed/abcdefghijk",
  );
  expect(erros).toEqual([]);
});
