import { expect, test } from "@playwright/test";

test("fila comercial: lead local chega, decisão é auditada e pausa preserva a empresa", async ({
  page,
  request,
  baseURL,
}, info) => {
  if (!baseURL || !["localhost", "127.0.0.1"].includes(new URL(baseURL).hostname))
    throw Error("Este teste só aceita instância local isolada.");
  const login = await request.post("/painel/entrar", {
    data: { site: "guimaraes", usuario: "admin", senha: "Senha-equipe-ficticia-E2E" },
  });
  expect(login.ok()).toBe(true);
  const sessao = await login.json();
  await page.addInitScript(
    ({ token, expiraEm }) => sessionStorage.setItem("painel-token", JSON.stringify({ token, expiraEm })),
    sessao,
  );
  const headers = { authorization: `Bearer ${sessao.token}` };
  const empresas = await request.get("/trpc/crm.comercial.empresas", { headers });
  expect(empresas.ok()).toBe(true);
  const empresa = (await empresas.json()).result.data.find((e: { origem: string }) => e.origem === "imobiliaria");
  const ativar = await request.post("/trpc/crm.comercial.configurar", {
    headers,
    data: { empresaId: empresa.id, ativa: true, confirmado: true },
  });
  expect(ativar.ok()).toBe(true);

  const novo = await request.post("/trpc/imobiliaria.publico.enviarPedido", {
    data: {
      site: "guimaraes",
      tipo: "contato",
      nome: "Cliente Teste UX",
      telefone: "(65) 99999-0000",
      consentimentoContato: true,
      consentimentoGrupo: false,
    },
  });
  expect(novo.ok()).toBe(true);
  const protocolo = (await novo.json()).result.data.protocolo;
  const lista = await request.get(
    `/trpc/imobiliaria.admin.pedidos.listar?input=${encodeURIComponent(JSON.stringify({ site: "guimaraes" }))}`,
    { headers },
  );
  expect(lista.ok()).toBe(true);
  const pedido = (await lista.json()).result.data.find((p: { protocolo: string }) => p.protocolo === protocolo);
  expect(pedido?.id).toBeTruthy();
  const erros: string[] = [];
  page.on("pageerror", (e) => erros.push(e.message));
  await page.goto("/plataforma?locale=pt-BR");
  const fila = page.getByRole("region", { name: "Próximas ações do grupo", exact: true });
  await expect(fila).toBeVisible();
  await fila.getByRole("button", { name: "Reavaliar fontes", exact: true }).click();
  const item = fila
    .locator(".plat-decisoes-lista > li")
    .filter({ has: page.locator(`a[href="/plataforma/pedidos?id=${pedido.id}"]`) });
  await expect(item).toBeVisible();
  await expect(item.getByRole("heading", { name: "Responder ao novo interesse" })).toBeVisible();
  await page.screenshot({ path: info.outputPath("acoes-comerciais.png"), fullPage: true });
  await item.getByRole("button", { name: "Concluir ação", exact: true }).click();
  await expect(item).toHaveCount(0);
  const automacao = fila.getByRole("checkbox", { name: "Reavaliação automática desta empresa" });
  await automacao.uncheck();
  await expect(fila.getByText("Automação comercial pausada. O histórico foi preservado.")).toBeVisible();
  await automacao.check();
  await expect(fila.getByText("Automação comercial pausada. O histórico foi preservado.")).toHaveCount(0);
  const largura = await page.evaluate(() => ({
    janela: document.documentElement.clientWidth,
    conteudo: document.documentElement.scrollWidth,
  }));
  expect(largura.conteudo).toBeLessThanOrEqual(largura.janela);
  expect(erros).toEqual([]);
});
