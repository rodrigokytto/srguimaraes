import { randomUUID } from "node:crypto";
import { expect, test } from "@playwright/test";

test.afterEach(async ({ page }, info) => {
  if (info.status === "skipped") return;
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(
    (page.viewportSize()?.width ?? 0) + 2,
  );
});

test("recibo confirmado cria entrega e mantém rascunho sem envio", async ({ page }, info) => {
  const rotulo = `${info.project.name}-${randomUUID().slice(0, 8)}`;
  await page.goto("/plataforma/fiscal");
  await page.getByLabel("Usuário", { exact: true }).fill("admin");
  await page.getByLabel("Senha", { exact: true }).fill("Senha-equipe-ficticia-E2E");
  await page.getByRole("button", { name: "Entrar", exact: true }).click();
  await expect(page.getByRole("heading", { name: "NFS-e e recibos" })).toBeVisible();
  const conferencia = page.getByRole("region", { name: "Conferência fiscal", exact: true });
  await expect(conferencia).toContainText("Remetente de e-mail configurado");
  await conferencia.getByRole("button", { name: "Conferir entregas", exact: true }).click();
  await page.getByRole("button", { name: /^Recibos \(/ }).click();
  await page.getByRole("button", { name: "Novo recibo", exact: true }).click();
  await page.getByLabel("Nome / razão social do emitente", { exact: true }).fill("Empresa fictícia E2E");
  await page.getByLabel("CNPJ do emitente", { exact: true }).fill("11222333000181");
  await page.getByLabel("Pagador ou beneficiário", { exact: true }).fill(`Pessoa fictícia ${rotulo}`);
  await page.getByLabel("CPF/CNPJ do pagador ou tomador", { exact: true }).fill("00000001244");
  await page.getByLabel("E-mail para envio automático (opcional)").fill("recibo@example.invalid");
  await page.getByLabel("Valor em reais", { exact: true }).fill("125,50");
  await page.getByLabel("Competência", { exact: true }).fill("2026-10");
  await page.getByRole("combobox", { name: "Categoria", exact: true }).selectOption("outro");
  await page.getByLabel("Referência do pagamento", { exact: true }).fill(`Recibo fictício ${rotulo}`);
  await page.getByRole("button", { name: "Salvar rascunho", exact: true }).click();
  const cartao = page
    .locator("article")
    .filter({ hasText: `Pessoa fictícia ${rotulo}` })
    .first();
  await expect(cartao.getByText("Rascunho", { exact: true })).toBeVisible();
  await cartao.getByLabel("Data do pagamento").fill("2026-10-21");
  await cartao.getByLabel("Referência do comprovante").fill("COMPROVANTE-FICTICIO-E2E");
  await cartao.getByRole("button", { name: "Confirmar pagamento declarado" }).click();
  await expect(cartao.getByText("Pagamento declarado", { exact: true })).toBeVisible();
  const download = page.waitForEvent("download");
  await cartao.getByRole("button", { name: "Baixar PDF", exact: true }).click();
  expect((await download).suggestedFilename()).toMatch(/^recibo-2026-\d+\.pdf$/);
  await page.getByRole("button", { name: /^Entregas \(/ }).click();
  await expect(page.getByRole("heading", { name: new RegExp(`Pessoa fictícia ${rotulo}`) }).first()).toBeVisible();
  await expect(page.getByText("Aguardando processamento", { exact: true }).first()).toBeVisible();
  await expect(page.getByText("Envios aguardam a configuração do remetente de e-mail.")).toBeVisible();
  await page.getByRole("heading", { name: "NFS-e e recibos", exact: true }).scrollIntoViewIfNeeded();
  await page.getByRole("heading", { name: "Acompanhamento das entregas", exact: true }).scrollIntoViewIfNeeded();
  await page.screenshot({ path: `output/fiscal-automatico/${info.project.name}-entregas.png`, fullPage: false });
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
});

test("cadastro único preenche o documento e envia PDF adicional para a fila", async ({ page }, info) => {
  const rotulo = `${info.project.name}-${randomUUID().slice(0, 8)}`;
  test.skip(
    !process.env.TESTES_FISCAL_POSTGRES_URL && process.env.E2E_PRD_LOCAL_CONFIRMADO !== "1",
    "Cadastro único requer PostgreSQL de teste.",
  );
  await page.goto("/plataforma/fiscal");
  await page.getByLabel("Usuário", { exact: true }).fill("admin");
  await page.getByLabel("Senha", { exact: true }).fill("Senha-equipe-ficticia-E2E");
  await page.getByRole("button", { name: "Entrar", exact: true }).click();
  await page.getByRole("button", { name: /^Outros documentos \(/ }).click();
  await page.getByRole("button", { name: "Cadastrar pessoa", exact: true }).click();
  const cadastro = page.getByRole("group", { name: "Novo cadastro único" });
  await cadastro.getByLabel("Nome / razão social", { exact: true }).fill("Fornecedor fictício E2E");
  await cadastro.getByLabel("CPF/CNPJ", { exact: true }).fill("00000001406");
  await cadastro.getByLabel("E-mail", { exact: true }).fill("fornecedor@example.invalid");
  await cadastro.getByRole("combobox", { name: "Vínculo", exact: true }).selectOption("fornecedor");
  await cadastro.getByRole("button", { name: "Salvar cadastro", exact: true }).click();
  await expect(page.getByRole("combobox", { name: "E-mail do cadastro", exact: true })).toHaveValue(/.+/);
  await page.getByLabel("Assunto do e-mail", { exact: true }).fill(`Declaração fictícia ${rotulo}`);
  await page.getByLabel("Mensagem", { exact: true }).fill("Documento de teste sem validade operacional.");
  await page.getByLabel("Arquivo PDF (até 2 MB)").setInputFiles({
    name: "declaracao-teste.pdf",
    mimeType: "application/pdf",
    buffer: Buffer.concat([
      Buffer.from("%PDF-1.4\nDocumento fictício\n"),
      Buffer.alloc(1_999_900, 32),
      Buffer.from("\n%%EOF"),
    ]),
  });
  await page.getByRole("button", { name: "Registrar documento e envio", exact: true }).click();
  await expect(page.getByRole("heading", { name: `Declaração fictícia ${rotulo}`, exact: true })).toBeVisible();
  await page.getByRole("button", { name: /^Entregas \(/ }).click();
  await expect(page.getByText("fornecedor@example.invalid", { exact: true }).first()).toBeVisible();
  await page.getByRole("combobox", { name: "Filtrar entregas", exact: true }).selectOption("entregues");
  await expect(page.getByText("Nenhuma entrega neste filtro.", { exact: true })).toBeVisible();
  await page.getByRole("combobox", { name: "Filtrar entregas", exact: true }).selectOption("todas");
  await expect(page.getByText("fornecedor@example.invalid", { exact: true }).first()).toBeVisible();
  await page.getByRole("heading", { name: "Acompanhamento das entregas", exact: true }).scrollIntoViewIfNeeded();
  await page.screenshot({ path: `output/fiscal-automatico/${info.project.name}-entregas.png`, fullPage: false });
  await page.getByRole("heading", { name: "NFS-e e recibos", exact: true }).scrollIntoViewIfNeeded();
  await page.screenshot({ path: `output/fiscal-automatico/${info.project.name}-cadastro.png`, fullPage: true });
});

test("liquidação do portal gera recibo pelo vínculo cadastral sem duplicação", async ({ page, request }, info) => {
  test.skip(
    !process.env.TESTES_FISCAL_POSTGRES_URL && process.env.E2E_PRD_LOCAL_CONFIRMADO !== "1",
    "Automação integrada requer PostgreSQL de teste.",
  );
  const ref = randomUUID().slice(0, 8);
  const login = await request.post("/painel/entrar", {
    data: { site: "guimaraes", usuario: "admin", senha: "Senha-equipe-ficticia-E2E" },
  });
  expect(login.ok()).toBe(true);
  const headers = { authorization: `Bearer ${(await login.json()).token}`, "x-portal-request": "1" };
  const admin = async (caminho: string, data: unknown) => {
    const r = await request.post(`/api/gestao-portal${caminho}?site=guimaraes`, { headers, data });
    expect(r.ok(), await r.text()).toBe(true);
    return r.json();
  };
  const cliente = await admin("/clientes", {
    nome: `Cliente automático fictício ${ref}`,
    login: `fiscal-${ref}`,
    papel: "cliente",
  });
  const cobranca = await admin("/cobrancas", {
    clienteId: cliente.cliente.id,
    descricao: `Pagamento automático fictício ${ref}`,
    valorCentavos: 15000,
    vencimento: "2026-11-01",
    natureza: "receber",
  });
  await admin(`/cobrancas/${cobranca.id}/conciliar`, {
    tipo: "liquidacao",
    valorCentavos: 15000,
    data: "2026-10-21",
    referencia: `FISCAL-${ref}`,
    evidencia: "Conferência fictícia de liquidação para teste integrado",
  });
  await page.goto("/plataforma/fiscal");
  await page.getByLabel("Usuário", { exact: true }).fill("admin");
  await page.getByLabel("Senha", { exact: true }).fill("Senha-equipe-ficticia-E2E");
  await page.getByRole("button", { name: "Entrar", exact: true }).click();
  await page.getByRole("button", { name: "Configurar automação", exact: true }).click();
  await page.getByLabel("Nome / razão social do emitente", { exact: true }).fill("Empresa fictícia E2E");
  await page.getByLabel("CNPJ do emitente", { exact: true }).fill("11222333000181");
  await page.getByLabel("Considerar pagamentos a partir de").fill("2026-10-01");
  await page.getByRole("checkbox", { name: "Gerar recibos para liquidações conciliadas do portal" }).check();
  await page.getByRole("button", { name: "Salvar perfil e automação", exact: true }).click();
  await expect(page.getByText("Perfil e regras de automação salvos.", { exact: true })).toBeVisible();
  await page.getByRole("button", { name: "Cadastrar pessoa", exact: true }).click();
  const cadastro = page.getByRole("group", { name: "Novo cadastro único" });
  await cadastro.getByLabel("Nome / razão social", { exact: true }).fill("Cliente cadastral fictício");
  await cadastro.getByLabel("CPF/CNPJ", { exact: true }).fill("00000001244");
  await cadastro.getByLabel("E-mail", { exact: true }).fill("automatico@example.invalid");
  await cadastro.getByRole("button", { name: "Salvar cadastro", exact: true }).click();
  await expect(page.getByRole("combobox", { name: "E-mail do cadastro", exact: true })).toHaveValue(/.+/);
  await page.getByRole("combobox", { name: "Cliente do portal", exact: true }).selectOption(cliente.cliente.id);
  await page.getByRole("button", { name: "Salvar vínculo", exact: true }).click();
  await expect(page.getByText("Cliente do portal vinculado ao cadastro fiscal.", { exact: true })).toBeVisible();
  for (let i = 0; i < 2; i++) {
    await page.getByRole("button", { name: "Processar pendências", exact: true }).click();
    await expect(page.getByRole("status").filter({ hasText: /Rodada concluída/ })).toBeVisible();
  }
  const recibo = page.locator("article").filter({ hasText: `Pagamento automático fictício ${ref}` });
  await expect(recibo).toHaveCount(1);
  await expect(recibo.getByText("Pagamento declarado", { exact: true })).toBeVisible();
  await page.getByRole("button", { name: "Fechar configurações", exact: true }).click();
  await page.getByRole("heading", { name: "NFS-e e recibos", exact: true }).scrollIntoViewIfNeeded();
  await page.screenshot({ path: `output/fiscal-automatico/${info.project.name}-automacao.png`, fullPage: false });
});
