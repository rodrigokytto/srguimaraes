import { expect, test } from "@playwright/test";

test.use({ serviceWorkers: "block" });
test("comparação privada: áreas e custos, recusa com motivo e retorno ao atendimento", async ({
  page,
  request,
  baseURL,
}, info) => {
  if (!baseURL || new URL(baseURL).hostname !== "localhost") throw Error("Ensaio mutável somente local.");
  const login = await request.post("/painel/entrar", {
    data: { site: "guimaraes", usuario: "admin", senha: "Senha-equipe-ficticia-E2E" },
  });
  expect(login.ok()).toBe(true);
  const sessao = await login.json(),
    headers = { authorization: `Bearer ${sessao.token}` };
  const post = async (rota: string, data: object) => {
    const r = await request.post(`/trpc/${rota}`, { headers, data });
    expect(r.ok()).toBe(true);
    return (await r.json()).result.data;
  };
  const imoveis = [];
  for (const [indice, custos] of [{ valorCondominio: 0, iptuAnual: 1200 }, {}].entries()) {
    const { imovel } = await post("imobiliaria.admin.imoveis.salvar", {
      site: "guimaraes",
      dados: {
        tipo: "terreno",
        finalidades: ["venda"],
        titulo: `Terreno fictício comparação ${indice} ${info.project.name}`,
        descricao:
          "Terreno fictício para ensaio de comparação e resposta do cliente no ambiente local isolado. Nenhum anúncio real.",
        bairro: "Centro",
        cidade: "Tangará da Serra",
        uf: "MT",
        areaTerreno: 300,
        precoVenda: 150000,
        fotos: [{ url: "https://example.com/terreno-ficticio.jpg", ordem: 0 }],
        ...custos,
      },
    });
    await post("imobiliaria.admin.imoveis.alterarStatus", { site: "guimaraes", id: imovel.id, status: "publicado" });
    imoveis.push(imovel);
  }
  const pedido = await post("imobiliaria.publico.enviarPedido", {
    site: "guimaraes",
    tipo: "contato",
    nome: "Pessoa fictícia comparação",
    telefone: "(65) 99999-0029",
    mensagem: `Comparar ${crypto.randomUUID()}`,
    consentimentoContato: true,
  });
  const r = await request.get(
    `/trpc/imobiliaria.admin.pedidos.listar?input=${encodeURIComponent(JSON.stringify({ site: "guimaraes" }))}`,
    { headers },
  );
  const registro = (await r.json()).result.data.find((p: { protocolo: string }) => p.protocolo === pedido.protocolo);
  const id = crypto.randomUUID(),
    segredo = "e".repeat(64);
  await post("crm.selecoes.criar", {
    site: "guimaraes",
    id,
    segredo,
    pedidoId: registro.id,
    imovelIds: imoveis.map((i) => i.id),
  });
  await page.goto(`/selecao#${id}.${segredo}`);
  const avisoCookies = page.getByRole("button", { name: "Entendi", exact: true });
  if (await avisoCookies.isVisible()) await avisoCookies.click();
  await page.getByRole("button", { name: "Comparar 2 imóveis", exact: true }).click();
  const comparacao = page.getByRole("region", { name: "Comparação da seleção", exact: true });
  await expect(comparacao).toContainText("Área do terreno");
  await expect(comparacao).toContainText("Não informado");
  await expect(comparacao).toContainText("Documentos não disponibilizados nesta seleção");
  await comparacao.getByRole("button", { name: "Ver em tabela", exact: true }).click();
  await expect(comparacao.getByRole("table")).toContainText("300");
  await expect(comparacao.getByRole("table")).toContainText("500");
  const tabela = comparacao.getByRole("table");
  await expect(
    tabela
      .getByRole("row")
      .filter({ has: page.getByRole("rowheader", { name: "Condomínio mensal", exact: true }) })
      .getByRole("cell")
      .first(),
  ).toContainText("0,00");
  await expect(
    tabela
      .getByRole("row")
      .filter({ has: page.getByRole("rowheader", { name: "Condomínio + IPTU por mês", exact: true }) })
      .getByRole("cell")
      .first(),
  ).toContainText("100,00");
  await comparacao.locator(".selecao-comparacao-rolagem").focus();
  await expect(comparacao.locator(".selecao-comparacao-rolagem")).toBeFocused();
  await comparacao.getByRole("button", { name: "Ver por imóvel", exact: true }).click();
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 2)).toBe(true);
  await comparacao.screenshot({ path: info.outputPath("comparacao.png") });
  const item = page.locator(".selecao-privada-item").first();
  await item.getByRole("button", { name: "Não atende", exact: true }).click();
  await item
    .getByRole("textbox", { name: "Motivo da recusa (opcional)", exact: true })
    .fill("Prefiro terreno em outro bairro");
  await item.getByRole("button", { name: "Confirmar resposta", exact: true }).press("Enter");
  await expect(item.getByRole("button", { name: "Não atende", exact: true })).toHaveAttribute("aria-pressed", "true");
  await page.reload();
  await expect(item).toContainText("Prefiro terreno em outro bairro");
  await page.screenshot({ path: info.outputPath("comparacao-selecao.png"), fullPage: true });
  await page.addInitScript((s) => sessionStorage.setItem("painel-token", JSON.stringify(s)), sessao);
  await page.goto(`/plataforma/pedidos?id=${registro.id}`);
  await page.getByText("Seleção privada e preferências do cliente", { exact: true }).click();
  await expect(page.getByText("Prefiro terreno em outro bairro", { exact: false })).toBeVisible();
});
