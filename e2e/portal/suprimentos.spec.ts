import { expect, test } from "@playwright/test";

const dia = (dias: number) => {
  const d = new Date();
  d.setUTCDate(d.getUTCDate() + dias);
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "America/Cuiaba",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(d);
};
test("suprimentos: menor custo entregue, pendência de frete e resultado invalidado", async ({
  page,
  request,
}, info) => {
  const resposta = await request.post("/painel/entrar", {
    data: { site: "guimaraes", usuario: "admin", senha: "Senha-equipe-ficticia-E2E" },
  });
  expect(resposta.ok()).toBe(true);
  await page.addInitScript(
    ({ token, expiraEm }) => sessionStorage.setItem("painel-token", JSON.stringify({ token, expiraEm })),
    await resposta.json(),
  );
  const erros: string[] = [];
  page.on("pageerror", (e) => erros.push(String(e)));
  await page.goto("/plataforma/construtora");
  await page.getByRole("link", { name: /Compras planejadas: comparar/ }).click();
  await expect(page.getByRole("heading", { name: "Quanto custa chegar à obra?" })).toBeVisible();
  const form = page.getByRole("form", { name: "Comparar materiais entregues" });
  for (const [nome, valor] of Object.entries({
    referencia: "PISO-TESTE",
    marca: "Marca fictícia",
    modelo: "Modelo fictício",
    quantidade: "10",
    cep: "78300000",
    necessidade: dia(15),
  }))
    await form.locator(`[name="${nome}"]`).fill(valor);
  for (const id of [1, 2]) {
    for (const [nome, valor] of Object.entries({
      fornecedor: id === 1 ? "Fornecedor local fictício" : "Fornecedor nacional fictício",
      cidade: id === 1 ? "Tangará da Serra" : "São Paulo",
      evidencia: `Cotação fictícia ${id}`,
      conteudo: "2",
      preco: id === 1 ? "100" : "90",
      frete: id === 1 ? "10" : "120",
      descarga: "0",
      adicionais: "0",
      estoque: "100",
      cotada: dia(0),
      validade: dia(7),
      entrega: dia(10),
    }))
      await form.locator(`[name="q${id}-${nome}"]`).fill(valor);
    await form.locator(`[name="q${id}-custos"]`).check();
    await form.locator(`[name="q${id}-prazo"]`).check();
  }
  await form.getByRole("button", { name: "Comparar custo entregue", exact: true }).click();
  const resultado = page.getByRole("region", { name: "Resultado das cotações" });
  await expect(resultado.locator("ol > li").first()).toContainText("Fornecedor local fictício");
  await expect(resultado.locator("ol > li").first()).toContainText(/510,00/);
  await form.locator('[name="q1-frete"]').fill("");
  await expect(resultado).toHaveCount(0);
  await form.getByRole("button", { name: "Comparar custo entregue", exact: true }).click();
  await expect(resultado.locator("ol > li")).toHaveCount(1);
  await expect(resultado).toContainText("Custos de frete, descarga ou adicionais não confirmados");
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth)).toBe(
    true,
  );
  expect(erros).toEqual([]);
  await resultado.screenshot({ path: info.outputPath("suprimentos-resultado.png") });
});

test("coletas: fonte pendente não habilita e alteração disponível exige confirmação", async ({ page, request }) => {
  const resposta = await request.post("/painel/entrar", {
    data: { site: "guimaraes", usuario: "admin", senha: "Senha-equipe-ficticia-E2E" },
  });
  expect(resposta.ok()).toBe(true);
  await page.addInitScript(
    ({ token, expiraEm }) => sessionStorage.setItem("painel-token", JSON.stringify({ token, expiraEm })),
    await resposta.json(),
  );
  await page.goto("/plataforma/integracoes");
  const central = page.getByRole("region", { name: "Controle dos agentes de coleta" });
  await central
    .locator("summary")
    .filter({ hasText: /^Configurar os/ })
    .click();
  const pendente = central
    .locator("article")
    .filter({ has: page.getByRole("heading", { name: "Nota MT · preços observados", exact: true }) });
  await expect(pendente).toContainText("Aguardando conexão");
  await expect(pendente.getByRole("button")).toBeDisabled();
  const fonte = central.locator("article").filter({
    has: page.getByRole("heading", {
      name: "Compras.gov.br · catálogo técnico de materiais de construção",
      exact: true,
    }),
  });
  await expect(fonte).toContainText("Habilitado");
  await fonte.getByRole("button").click();
  const confirmacao = central.getByRole("region", { name: "Confirmar ação de coleta" });
  await confirmacao.getByRole("button", { name: "Cancelar", exact: true }).click();
  await expect(fonte).toContainText("Habilitado");
  await fonte.getByRole("button").click();
  await confirmacao.getByRole("button", { name: "Confirmar ação", exact: true }).click();
  await expect(fonte).toContainText("Desabilitado");
  await central.getByRole("button", { name: "Habilitar todos disponíveis", exact: true }).click();
  await expect(confirmacao).toContainText("Compras.gov.br · catálogo técnico de materiais de construção");
  await expect(fonte).toContainText("Desabilitado");
  await confirmacao.getByRole("button", { name: "Cancelar", exact: true }).click();
  await expect(fonte).toContainText("Desabilitado");
  await fonte.getByRole("button").click();
  await confirmacao.getByRole("button", { name: "Confirmar ação", exact: true }).click();
  await expect(fonte).toContainText("Habilitado");
  await page.goto("/plataforma/construtora/suprimentos?painel=inteligencia");
  await expect(page.getByText(/Análise com IA aguarda modelo e moderação/)).toBeVisible();
  await expect(page.getByRole("heading", { name: "Materiais monitorados diariamente" })).toBeVisible();
  await expect(page.getByRole("region", { name: "Materiais monitorados", exact: true })).toContainText(
    "454500, 441241, 216954",
  );
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth)).toBe(
    true,
  );
});

test("marketplaces: prepara anúncios com confirmação e mantém conexões pendentes", async ({ page, request }) => {
  const r = await request.post("/painel/entrar", {
    data: { site: "guimaraes", usuario: "admin", senha: "Senha-equipe-ficticia-E2E" },
  });
  expect(r.ok()).toBe(true);
  await page.addInitScript(
    ({ token, expiraEm }) => sessionStorage.setItem("painel-token", JSON.stringify({ token, expiraEm })),
    await r.json(),
  );
  await page.goto("/plataforma/construtora/suprimentos?mercadolivre=erro&motivo=__proto__");
  await expect(page.getByRole("heading", { name: "Conectar a conta Mercado Livre", exact: true })).toBeVisible();
  await expect(page.getByRole("alert")).toHaveCount(0);
  await page.goto(
    "/plataforma/construtora/suprimentos?mercadolivre=erro&motivo=navegador&referencia=00000000-0000-4000-8000-000000000099",
  );
  await expect(page.getByRole("alert")).toContainText("O cookie da autorização não chegou ou não confere");
  await expect(page.getByRole("alert")).toContainText("00000000-0000-4000-8000-000000000099");
  const area = page.getByRole("region", { name: "Cotações automáticas em lojas e marketplaces" });
  await expect(area).toContainText("coleta automática ainda não homologada");
  await expect(area.getByRole("heading", { name: "Conectar a conta Mercado Livre", exact: true })).toBeVisible();
  await expect(area.getByRole("button", { name: "Autorizar no Mercado Livre", exact: true })).toBeDisabled();
  const form = area.getByRole("form", { name: "Configurar monitoramentos de marketplaces" });
  await form.getByRole("button", { name: "Adicionar anúncio monitorado" }).waitFor({ state: "visible" });
  while (await form.getByRole("button", { name: /^Remover monitoramento/ }).count())
    await form
      .getByRole("button", { name: /^Remover monitoramento/ })
      .last()
      .click();
  await form.getByRole("button", { name: "Adicionar anúncio monitorado" }).click();
  await form.getByLabel("Nome para a equipe").fill("Material fictício para teste");
  await form.getByLabel("Código do anúncio / SKU").fill("MLB123456");
  await form.getByLabel("CEP de destino (8 números)").fill("78300000");
  await form.getByRole("checkbox").check();
  await form.getByRole("button", { name: "Salvar monitoramentos", exact: true }).click();
  await expect(area.getByRole("status")).toContainText("Monitoramentos salvos");
  await page.reload();
  await expect(page.getByLabel("Código do anúncio / SKU")).toHaveValue("MLB123456");
  await page.goto("/plataforma/integracoes");
  const central = page.getByRole("region", { name: "Controle dos agentes de coleta" });
  await central
    .locator("summary")
    .filter({ hasText: /^Configurar os/ })
    .click();
  const ml = central
    .locator("article")
    .filter({ has: page.getByRole("heading", { name: "Mercado Livre · itens e estimativa de frete", exact: true }) });
  await expect(ml).toContainText("Aguardando conexão");
  await expect(ml.getByRole("button")).toBeDisabled();
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth)).toBe(
    true,
  );
});

test("marketplaces: diagnóstico não salva monitoramento e outras redes mostram dependências reais", async ({
  page,
  request,
}) => {
  const r = await request.post("/painel/entrar", {
    data: { site: "guimaraes", usuario: "admin", senha: "Senha-equipe-ficticia-E2E" },
  });
  expect(r.ok()).toBe(true);
  await page.addInitScript(
    ({ token, expiraEm }) => sessionStorage.setItem("painel-token", JSON.stringify({ token, expiraEm })),
    await r.json(),
  );
  let corpo: unknown;
  await page.route("**/painel/mercadolivre/testar", async (rota) => {
    corpo = rota.request().postDataJSON();
    await rota.fulfill({
      json: {
        referencia: "00000000-0000-4000-8000-000000000099",
        coletadoEm: "2026-10-25T12:00:00Z",
        registro: {
          descricao: "Material fictício",
          sku: "MLB123456",
          valorCentavos: 1000,
          unidade: "1 artigo",
          cep: "78300000",
          disponibilidade: "anunciada",
        },
      },
    });
  });
  await page.goto("/plataforma/construtora/suprimentos?painel=marketplaces");
  const f = page.getByRole("form", { name: "Testar anúncio e frete Mercado Livre" });
  await f.getByLabel("Código MLB para teste").fill("MLB123456");
  await f.getByLabel("CEP para teste").fill("78300000");
  await f.getByRole("checkbox").check();
  await f.getByRole("button", { name: "Testar leitura e frete" }).click();
  expect(corpo).toEqual({ codigo: "MLB123456", cep: "78300000", confirmado: true });
  const diagnostico = page.getByRole("region", { name: "Teste de leitura Mercado Livre" });
  await expect(diagnostico.getByRole("status")).toContainText("Leitura concluída");
  await expect(diagnostico.getByRole("status")).toContainText("Não informado");
  await expect(diagnostico).toContainText("Este teste não habilita a rotina automática.");
  await page.route("**/painel/mercadolivre/testar", async (rota) =>
    rota.fulfill({ status: 409, json: { motivo: "acesso", etapa: "frete", erro: "texto remoto não exibido" } }),
  );
  await f.getByRole("button", { name: "Testar leitura e frete" }).click();
  await expect(diagnostico.getByRole("alert")).toContainText("recusou esta consulta");
  await expect(diagnostico.getByRole("alert")).toContainText("Etapa: estimativa de frete");
  await expect(diagnostico).not.toContainText("texto remoto não exibido");
  await expect(diagnostico.getByRole("status")).toHaveCount(0);
  await page.route("**/painel/mercadolivre/diagnostico", async (rota) =>
    rota.fulfill({
      json: {
        conta: { http: 200, ativa: true },
        aplicacao: { http: 403, ativa: null, modoTeste: null, certificada: null, escopos: [] },
      },
    }),
  );
  const acesso = page.getByRole("region", { name: "Diagnóstico de acesso Mercado Livre" });
  await acesso.getByRole("checkbox").check();
  await acesso.getByRole("button", { name: "Verificar acesso da aplicação" }).click();
  await expect(acesso.getByRole("status")).toContainText("Conta: consulta HTTP 200");
  await expect(acesso.getByRole("status")).toContainText("Aplicação: consulta HTTP 403");

  await page.getByText("Conectar outras redes: requisitos e acesso oficial", { exact: true }).click();
  await expect(page.getByRole("link", { name: "Magalu Empresas", exact: true })).toHaveAttribute(
    "href",
    "https://institucional.magaluempresas.com.br/api-gateway-externo",
  );
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth)).toBe(
    true,
  );
});
