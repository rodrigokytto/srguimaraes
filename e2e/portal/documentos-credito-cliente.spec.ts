import { randomUUID } from "node:crypto";
import { expect, test } from "@playwright/test";

test("cliente autenticado envia documento privado ao próprio dossiê e acompanha pendências", async ({
  page,
  request,
}, info) => {
  const chave = randomUUID().slice(0, 8),
    login = `doc-${chave}`;
  const acesso = await request.post("/painel/entrar", {
    data: { site: "casanova", usuario: "admin", senha: "Senha-equipe-ficticia-E2E" },
  });
  expect(acesso.ok()).toBeTruthy();
  const sessaoEquipe = await acesso.json();
  const token = sessaoEquipe.token;
  const headers = { authorization: `Bearer ${token}`, "x-portal-request": "1" };
  const gestao = await request.get("/api/gestao-portal/resumo?site=casanova", { headers });
  expect(gestao.ok(), await gestao.text()).toBeTruthy();
  const empresaId = (await gestao.json()).empresaId;
  const cadastro = await request.post("/trpc/pessoas.clientes.identificar", {
    headers,
    data: {
      empresaId,
      empresaTipo: "imobiliaria",
      empresaNome: "Casa Nova",
      sistema: "teste-e2e",
      idExterno: chave,
      tipo: "PF",
      nome: `Pessoa Fictícia Anexos ${chave}`,
      vinculos: ["comprador"],
    },
  });
  expect(cadastro.ok(), await cadastro.text()).toBeTruthy();
  const pessoaId = (await cadastro.json()).result.data.pessoaId;
  expect(pessoaId).toBeTruthy();
  const convite = await request.post("/api/gestao-portal/clientes?site=casanova", {
    headers,
    data: { nome: `Cliente Fictício Documentos ${chave}`, login, papel: "comprador", pessoaId },
  });
  expect(convite.ok(), await convite.text()).toBeTruthy();
  const c = await convite.json();
  const criar = await request.post("/api/gestao-portal/credito?site=casanova", {
    headers,
    data: {
      clienteId: c.cliente.id,
      produto: "imobiliario",
      referencia: `Processo fictício ${chave}`,
      responsavel: "Equipe de teste",
      prazo: "2026-12-20",
      valorBemCentavos: 30000000,
      entradaCentavos: 6000000,
      rendaCentavos: 1000000,
      compromissosCentavos: 50000,
      limiteComprometimento: 30,
    },
  });
  expect(criar.ok(), await criar.text()).toBeTruthy();
  const d = await criar.json();
  await page.goto("/cliente");
  await page.getByRole("button", { name: "Primeiro acesso ou código de recuperação" }).click();
  await page.getByLabel("Código de ativação").fill(c.codigo);
  await page.getByLabel("Crie sua senha").fill("Senha-cliente-ficticia-E2E");
  await page.getByRole("button", { name: "Ativar meu acesso", exact: true }).click();
  await expect(page.getByRole("heading", { name: "Acesse sua conta" })).toBeVisible();
  await page.getByLabel("Login", { exact: true }).fill(login);
  await page.getByLabel("Senha", { exact: true }).fill("Senha-cliente-ficticia-E2E");
  await page.getByRole("button", { name: "Entrar", exact: true }).click();
  await expect(page.getByRole("heading", { name: "Seu portal", exact: true })).toBeVisible();
  await test.step("A equipe converte a solicitação já autenticada em dossiê com origem preservada", async () => {
    const proposta = await page.request.post("/api/cliente/propostas", {
      headers: { "x-portal-request": "1" },
      data: {
        instituicao: `Instituição fictícia do portal ${chave}`,
        valorImovelCentavos: 27500050,
        entradaCentavos: 5500025,
        prazoMeses: 360,
        taxaAnual: 10.75,
        sistema: "sac",
      },
    });
    expect(proposta.ok(), await proposta.text()).toBeTruthy();
    const mesa = await page.context().newPage();
    await mesa.addInitScript(
      ({ token, expiraEm }) => sessionStorage.setItem("painel-token", JSON.stringify({ token, expiraEm })),
      sessaoEquipe,
    );
    // Um dossiê legado sem prazo não pode impedir a equipe de preparar novas solicitações.
    await mesa.route("**/api/gestao-portal/credito?*", async (route) => {
      if (route.request().method() !== "GET") return route.continue();
      const resposta = await route.fetch();
      const dossies = await resposta.json();
      await route.fulfill({
        response: resposta,
        json: dossies.map((item: { id: string }) => (item.id === d.id ? { ...item, prazo: null } : item)),
      });
    });
    const respostaFila = mesa.waitForResponse((r) => r.url().includes("/api/gestao-portal/credito/fila-unificada?"));
    const respostaResumo = mesa.waitForResponse((r) => r.url().includes("/api/gestao-portal/resumo?"));
    await mesa.goto("/plataforma/credito");
    const filaHttp = await respostaFila;
    expect(filaHttp.ok(), await filaHttp.text()).toBeTruthy();
    expect((await filaHttp.json()).entradas).toEqual(
      expect.arrayContaining([expect.objectContaining({ id: (await proposta.json()).id })]),
    );
    const resumoHttp = await respostaResumo;
    expect(resumoHttp.ok(), await resumoHttp.text()).toBeTruthy();
    expect((await resumoHttp.json()).propostas).toEqual(
      expect.arrayContaining([expect.objectContaining({ id: (await proposta.json()).id, situacao: "solicitada" })]),
    );
    await expect(mesa.getByRole("button").filter({ hasText: d.referencia })).toContainText("Data não informada");
    const fila = mesa.getByRole("region", { name: "Fila unificada de crédito" });
    await fila
      .getByRole("article")
      .filter({ hasText: `Instituição fictícia do portal ${chave}` })
      .getByRole("button", { name: "Preparar dossiê" })
      .click();
    const formulario = mesa.getByRole("form", { name: "Criar dossiê" });
    await expect(formulario.getByLabel("Produto")).toHaveValue("imobiliario");
    await expect(formulario.getByLabel("Valor do bem ou crédito solicitado (R$)")).toHaveValue(/R\$\s275\.000,50/);
    await expect(formulario.getByLabel("Entrada (R$)")).toHaveValue(/R\$\s55\.000,25/);
    await expect(formulario.getByLabel("Renda mensal comprovada (R$)")).toHaveValue("");
    await formulario.getByLabel("Referência do imóvel ou operação").fill(`Solicitação vinculada ${chave}`);
    await formulario.getByLabel("Responsável pela operação").fill("Equipe fictícia");
    await formulario.getByLabel("Prazo de acompanhamento").fill("2030-01-15");
    await formulario.getByLabel("Renda mensal comprovada (R$)").fill("R$ 9.500,50");
    await formulario.getByLabel("Compromissos mensais existentes (R$)").fill("0");
    await formulario.getByLabel("Limite interno de comprometimento (%)").fill("30,25");
    await formulario.getByRole("button", { name: "Criar dossiê" }).click();
    await expect(mesa.getByRole("heading", { name: `Solicitação vinculada ${chave}` })).toBeFocused();
    const resposta = await request.get("/api/gestao-portal/credito?site=casanova", { headers });
    expect(
      (await resposta.json()).find((x: { referencia: string }) => x.referencia === `Solicitação vinculada ${chave}`),
    ).toMatchObject({
      clienteId: c.cliente.id,
      propostaOrigemId: (await proposta.json()).id,
      valorBemCentavos: 27500050,
      entradaCentavos: 5500025,
      rendaCentavos: 950050,
      limiteComprometimento: 30.25,
    });
    await mesa.close();
  });
  await page.getByRole("button", { name: /Financiamento Corban/ }).click();
  const canal = page.getByRole("region", { name: "Documentos deste processo" });
  await canal.getByRole("button", { name: "Abrir canal de documentos" }).click();
  if (info.project.name.startsWith("prd-")) {
    // O perfil PostgreSQL local não possui bucket privado; produção deve recusar o recebimento.
    await expect(canal.getByRole("alert")).toContainText("Canal privado de documentos indisponível");
    await expect(canal.getByRole("button", { name: "Enviar pelo canal privado" })).toHaveCount(0);
    const consulta = await page.request.get(`/api/cliente/credito/${d.id}/anexos`);
    expect(consulta.status()).toBe(503);
    const envio = await page.request.post(`/api/cliente/credito/${d.id}/anexos`, {
      headers: { "x-portal-request": "1" },
      data: {
        tipo: "rg",
        nomeArquivo: "ficticio.pdf",
        mime: "application/pdf",
        conteudoBase64: "JVBERi0xLjQ=",
        consentimentoConferencia: true,
      },
    });
    expect(envio.status()).toBe(503);
    return;
  }
  await expect(canal.getByText(/Os arquivos aguardam verificação de segurança/)).toBeVisible();
  await expect(canal.getByText(/A conferência dos dados será feita pela equipe/)).toBeVisible();
  await canal.getByLabel("Arquivo PDF, JPG ou PNG").setInputFiles({
    name: "identificacao-ficticia.pdf",
    mimeType: "application/pdf",
    buffer: Buffer.from(`%PDF-1.4\nDocumento ficticio E2E ${chave}\n%%EOF`),
  });
  await canal.getByRole("checkbox").check();
  await canal.getByRole("button", { name: "Enviar pelo canal privado" }).click();
  await expect(canal.getByRole("listitem").filter({ hasText: "RG" })).toContainText("Recebido · conferência pendente");
  await expect(canal.getByRole("status")).toContainText("Arquivo recebido");
  await canal.scrollIntoViewIfNeeded();
  await page.screenshot({ path: info.outputPath("documentos-recebidos-cliente.png"), fullPage: false });
  const consulta = await request.get(
    `/trpc/documentos.listar?input=${encodeURIComponent(JSON.stringify({ pessoaId, processoId: d.id }))}`,
    { headers },
  );
  expect(consulta.ok(), await consulta.text()).toBeTruthy();
  const docs = (await consulta.json()).result.data;
  expect(docs).toHaveLength(1);
  expect(docs[0].empresaId).toBe(empresaId);
  expect(docs[0].aptoUsoDecisivo).toBe(false);
  const anexosEquipe = await request.get(`/api/gestao-portal/credito/${d.id}/anexos?site=casanova`, { headers });
  expect(anexosEquipe.ok(), await anexosEquipe.text()).toBeTruthy();
  expect((await anexosEquipe.json()).documentos).toHaveLength(1);
  const equipePagina = await page.context().newPage();
  await equipePagina.addInitScript(
    ({ token, expiraEm }) => sessionStorage.setItem("painel-token", JSON.stringify({ token, expiraEm })),
    sessaoEquipe,
  );
  await equipePagina.goto("/plataforma/credito");
  await equipePagina.getByRole("button").filter({ hasText: d.referencia }).click();
  const anexos = equipePagina.getByRole("region", { name: "Anexos privados do processo" });
  await anexos.getByRole("button", { name: "Consultar anexos do cliente" }).click();
  await expect(anexos).toContainText("Conferência pendente");
  await anexos.getByRole("link", { name: "Abrir conferência do documento" }).click();
  await expect(equipePagina.getByRole("heading", { name: "Central de documentos", exact: true })).toBeVisible();
  await expect(equipePagina.getByRole("button", { name: "Fechar documento do processo" })).toBeVisible();
  await equipePagina.screenshot({ path: info.outputPath("conferencia-documentos-equipe.png"), fullPage: false });
  await equipePagina.close();
  const cancelar = await request.post(`/api/gestao-portal/credito/${d.id}?site=casanova`, {
    headers,
    data: { acao: "cancelar", versao: d.versao, evidencia: "Encerramento fictício para testar bloqueio de anexos" },
  });
  expect(cancelar.ok(), await cancelar.text()).toBeTruthy();
  await canal.getByRole("button", { name: "Atualizar documentos" }).click();
  await expect(canal.getByText(/O envio está encerrado nesta etapa/)).toBeVisible();
  await expect(canal.getByRole("button", { name: "Enviar pelo canal privado" })).toHaveCount(0);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(
    (page.viewportSize()?.width ?? 0) + 2,
  );
  await canal.scrollIntoViewIfNeeded();
  await page.screenshot({ path: info.outputPath("documentos-credito-cliente.png"), fullPage: false });
});
