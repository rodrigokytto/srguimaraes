import { randomUUID } from "node:crypto";
import { expect, type Locator, test } from "@playwright/test";

test.afterEach(async ({ page }, info) => {
  if (info.status === info.expectedStatus) return;
  console.log("Diagnóstico de tela:", {
    alertas: await page.getByRole("alert").allTextContents(),
    titulos: await page.getByRole("heading").allTextContents(),
    resumos: await page.locator("details.portal-documento > summary").allTextContents(),
    invalidos: await page
      .locator(":invalid")
      .evaluateAll((elementos) =>
        elementos
          .filter((e): e is HTMLInputElement => e instanceof HTMLInputElement)
          .map((e) => ({ campo: e.name, motivo: e.validationMessage })),
      ),
  });
});

test("jornada real do portal: ativação, contrato, pagamento, extrato, chamado e crédito", async ({
  page,
  request,
  browserName,
}, testInfo) => {
  const login = `ficticio-${randomUUID().slice(0, 8)}`;
  const resposta = await request.post("/painel/entrar", {
    data: { site: "casanova", usuario: "admin", senha: "Senha-equipe-ficticia-E2E" },
  });
  expect(resposta.ok()).toBeTruthy();
  const equipe = (await resposta.json()).token;
  const headers = { authorization: `Bearer ${equipe}`, "x-portal-request": "1" };
  async function admin(caminho: string, data: unknown) {
    const r = await request.post(`/api/gestao-portal${caminho}?site=casanova`, { headers, data });
    expect(r.ok(), await r.text()).toBeTruthy();
    return r.json();
  }
  async function conferirAnexo(link: Locator, nome: string, tipo: string, trecho: string) {
    await expect(link).toBeVisible();
    const endereco = await link.getAttribute("href");
    expect(endereco).toBeTruthy();
    const resposta = await page.request.get(endereco!);
    expect(resposta.ok()).toBe(true);
    expect(resposta.headers()["content-type"]).toContain(tipo);
    expect(resposta.headers()["content-disposition"]).toMatch(/^attachment;/);
    expect(resposta.headers()["content-disposition"]).toContain(nome);
    expect(await resposta.text()).toContain(trecho);
    // A configuração móvel do WebKit no CI não emitiu o evento para o CSV.
    // A resposta autenticada acima também é a que a casca iOS entrega ao WKDownload.
    if (browserName !== "webkit") {
      const download = page.waitForEvent("download");
      await link.click();
      expect((await download).suggestedFilename()).toBe(nome);
    }
  }
  const c = await admin("/clientes", { nome: "Cliente fictício do portal", login, papel: "locatario" });
  const contrato = await admin("/contratos", {
    clienteId: c.cliente.id,
    referencia: `LOC-${login}`,
    titulo: "Locação fictícia E2E",
    inicio: "2026-10-01",
    fim: "2027-09-30",
    texto: "Condições de contrato fictício para teste de ponta a ponta.",
  });
  await admin("/documentos", {
    clienteId: c.cliente.id,
    contratoId: contrato.id,
    nome: "documento-ficticio-e2e.pdf",
    base64: Buffer.from("%PDF-1.4\n% Documento ficticio E2E\n%%EOF").toString("base64"),
  });
  const cobranca = await admin("/cobrancas", {
    clienteId: c.cliente.id,
    contratoId: contrato.id,
    descricao: "Aluguel fictício de novembro",
    valorCentavos: 150000,
    vencimento: "2026-11-01",
    natureza: "receber",
  });
  await admin(`/cobrancas/${cobranca.id}/conciliar`, {
    tipo: "liquidacao",
    valorCentavos: 150000,
    data: "2026-10-21",
    referencia: `E2E-${login}`,
    evidencia: "Conferência bancária fictícia do teste de ponta a ponta",
  });
  await page.goto("/cliente");
  await expect(page.getByRole("heading", { name: "Acesse sua conta" })).toBeVisible();
  await page.getByRole("button", { name: "Primeiro acesso ou código de recuperação" }).click();
  await page.getByLabel("Código de ativação").fill(c.codigo);
  await page.getByLabel("Crie sua senha").fill("Senha-cliente-ficticia-E2E");
  await page.getByRole("button", { name: "Ativar meu acesso", exact: true }).click();
  await expect(page.getByRole("heading", { name: "Acesse sua conta" })).toBeVisible();
  await page.getByLabel("Login", { exact: true }).fill(login);
  await page.getByLabel("Senha", { exact: true }).fill("Senha-cliente-ficticia-E2E");
  await page.getByRole("button", { name: "Entrar", exact: true }).click();
  await expect(page.getByRole("heading", { name: "Seu portal", exact: true })).toBeVisible();
  await expect(page.getByText("Aluguel fictício de novembro")).toBeVisible();
  await expect(page.getByText("Liquidada", { exact: true })).toBeVisible();
  await page.screenshot({ path: `/tmp/nossacasa-resumo-${testInfo.project.name}.png`, fullPage: false });
  const secoes = page.getByRole("navigation", { name: "Seções do portal" });
  await secoes.getByRole("button", { name: /Extrato & Recibos/ }).click();
  await expect(page.getByRole("cell", { name: "Liquidação", exact: true })).toBeVisible();
  await conferirAnexo(
    page.getByRole("link", { name: "Baixar CSV" }),
    "extrato-cliente.csv",
    "text/csv",
    "Aluguel fictício de novembro",
  );
  // Caminho de entrada do iOS, seguido do botão Contratos da barra inferior.
  await page.goto("/cliente?aba=vistorias");
  const navegacaoRapida = page.getByRole("navigation", {
    name: "Navegação rápida do App do Cliente",
  });
  await navegacaoRapida.getByRole("button", { name: /Contratos/ }).click();
  await expect(page.getByRole("heading", { name: "Seus contratos e documentos" })).toBeVisible();
  await page.getByText(`LOC-${login} · Locação fictícia E2E`).click();
  await expect(page.getByText("Condições de contrato fictício para teste de ponta a ponta.")).toBeVisible();
  await conferirAnexo(
    page.getByRole("link", { name: "Baixar PDF", exact: true }),
    "documento-ficticio-e2e.pdf",
    "application/pdf",
    "%PDF-1.4",
  );

  await navegacaoRapida.getByRole("button", { name: "Abrir menu lateral completo" }).click();
  const menu = page.getByRole("dialog", { name: "Menu Lateral do Cliente" });
  await expect(menu.getByText("Locação fictícia E2E", { exact: true })).toBeVisible();
  await expect(menu.getByText(`Ref. do contrato: LOC-${login}`, { exact: true })).toBeVisible();
  await expect(menu.getByText(/Rua dos Ipês|Vencimento: Dia 10|● Regular/)).toHaveCount(0);
  await expect(menu.getByRole("button", { name: /Copiar Pix/ })).toHaveCount(0);
  await menu.getByRole("button", { name: /Consultar boletos e Pix/ }).click();
  await expect(page.getByRole("heading", { name: "Boletos e pagamentos" })).toBeVisible();

  await secoes.getByRole("button", { name: /Atendimento/ }).click();
  await page.getByLabel("Assunto", { exact: true }).fill("Reparo fictício na torneira");
  await page.getByLabel("Categoria").selectOption("manutencao");
  await page
    .getByLabel("Descreva sua solicitação")
    .fill("Solicito análise de um reparo fictício para validar o atendimento.");
  const envioChamado = page.waitForResponse(
    (r) => r.url().endsWith("/api/cliente/chamados") && r.request().method() === "POST",
  );
  await page.getByRole("button", { name: "Enviar solicitação", exact: true }).click();
  const chamadoHttp = await envioChamado;
  expect(chamadoHttp.ok(), await chamadoHttp.text()).toBeTruthy();
  await expect(page.getByText("Reparo fictício na torneira · Aberto")).toBeVisible();
  const resumo = await request.get("/api/gestao-portal/resumo?site=casanova", { headers });
  const ch = (await resumo.json()).chamados.find((x: { clienteId: string }) => x.clienteId === c.cliente.id);
  await admin(`/chamados/${ch.id}/responder`, {
    mensagem: "Recebemos sua solicitação fictícia e vamos acompanhar.",
    encerrar: false,
  });
  await page.getByRole("button", { name: "Atualizar informações" }).click();
  await expect(page.getByText("Reparo fictício na torneira · Respondido")).toBeVisible();
  for (const [banco, bancoNome, taxa] of [
    ["caixa", "Instituição fictícia", 10],
    ["bb", "Outra instituição fictícia", 12],
  ] as const) {
    const cadastroTaxa = await request.post("/api/financiamento/taxas?site=casanova", {
      headers,
      data: {
        banco,
        bancoNome,
        linha: "SBPE",
        taxaNominalAa: taxa,
        taxaEfetivaAa: taxa,
        prazoMaximoMeses: 420,
        cotaMaximaPct: 80,
        vigenciaInicio: "2020-01-01",
        fonteOficial: "Fonte fictícia E2E",
      },
    });
    expect(cadastroTaxa.ok(), await cadastroTaxa.text()).toBeTruthy();
  }
  await secoes.getByRole("button", { name: /Financiamento Corban/ }).click();
  await page.getByLabel("Valor do imóvel (R$)").fill("300000");
  await page.getByLabel("Entrada (R$)").fill("60000");
  await page.getByLabel("Prazo em meses").fill("360");
  await page.getByLabel("Amortização").selectOption("sac");
  await expect(
    page.getByLabel("Instituição financeira").getByRole("option", { name: "Instituição fictícia", exact: true }),
  ).toBeAttached();
  await expect(page.getByLabel("Instituição financeira")).toHaveValue("todas");
  await page.getByRole("button", { name: "Comparar cenários" }).click();
  await expect(page.getByRole("heading", { name: "Outra instituição fictícia", exact: true })).toBeVisible();
  await page.getByLabel("Instituição financeira").selectOption("caixa");
  await expect(page.getByRole("heading", { name: "Outra instituição fictícia", exact: true })).toHaveCount(0);
  await page.getByRole("button", { name: "Comparar cenários" }).click();
  await expect(page.getByRole("heading", { name: "Instituição fictícia", exact: true })).toBeVisible();
  // Confere o cálculo retornado pela API real após o envio pela interface.
  const principal = 240000;
  const meses = 360;
  const juros = 1.1 ** (1 / 12) - 1;
  for (const sistema of ["price", "sac"] as const) {
    await page.getByLabel("Amortização").selectOption(sistema);
    const retorno = page.waitForResponse(
      (r) => r.url().includes("/api/cliente/financiamento/simular") && r.request().method() === "POST",
    );
    await page.getByRole("button", { name: "Comparar cenários" }).click();
    const respostaSimulacao = await retorno;
    expect(respostaSimulacao.ok()).toBe(true);
    const { cenarios } = await respostaSimulacao.json();
    expect(cenarios).toHaveLength(1);
    const parcelaPrice = (principal * juros) / (1 - (1 + juros) ** -meses);
    const primeira = sistema === "sac" ? principal / meses + principal * juros : parcelaPrice;
    const ultima = sistema === "sac" ? (principal / meses) * (1 + juros) : parcelaPrice;
    expect(cenarios[0].primeiraParcela).toBeCloseTo(primeira, 2);
    expect(cenarios[0].ultimaParcela).toBeCloseTo(ultima, 2);
    expect(cenarios[0].totalPago).toBeGreaterThan(principal);
    const cartao = page.getByRole("article").filter({
      has: page.getByRole("heading", { name: "Instituição fictícia", exact: true }),
    });
    await expect(cartao).toContainText("Primeira parcela:");
    await expect(cartao).toContainText("Fonte fictícia E2E");
  }
  await page.getByLabel("Entrada (R$)").fill("0");
  await page.getByRole("button", { name: "Comparar cenários" }).click();
  await expect(page.getByText(/Financia até 80% do imóvel. Aumente a entrada./)).toBeVisible();
  await expect(page.getByRole("button", { name: "Solicitar atendimento deste cenário" })).toHaveCount(0);
  await page.getByLabel("Entrada (R$)").fill("300000");
  await page.getByRole("button", { name: "Comparar cenários" }).click();
  await expect(page.getByText("A entrada deve ser menor que o imóvel.", { exact: true })).toBeVisible();
  await page.getByLabel("Entrada (R$)").fill("60000");
  await page.getByLabel("Linha de financiamento").selectOption("MCMV_FAIXA1");
  await page.getByRole("button", { name: "Comparar cenários" }).click();
  await expect(
    page.getByText("Nenhuma taxa vigente disponível para a instituição e linha selecionadas.", { exact: true }),
  ).toBeVisible();
  await page.getByLabel("Linha de financiamento").selectOption("SBPE");
  await page.getByRole("button", { name: "Comparar cenários" }).click();
  await expect(page.getByRole("heading", { name: "Instituição fictícia", exact: true })).toBeVisible();
  await page.getByRole("button", { name: "Solicitar atendimento deste cenário" }).click();
  await expect(page.getByText("Instituição fictícia · Solicitada")).toBeVisible();
  const rodape = page.getByRole("navigation", { name: "Navegação rápida do App do Cliente" });
  if (await rodape.isVisible()) {
    for (const [botao, aba] of [
      ["Boletos Pix", "cobrancas"],
      ["Contratos", "contratos"],
      ["Vistorias", "vistorias"],
      ["Resolve O.S.", "ordens_servico"],
    ]) {
      await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
      await rodape.getByRole("button", { name: new RegExp(botao.replaceAll(".", "\\.")) }).click();
      await expect(page).toHaveURL(new RegExp(`aba=${aba}`));
      await expect
        .poll(() =>
          page.getByLabel("Conteúdo da seção", { exact: true }).evaluate((el) => el.getBoundingClientRect().top),
        )
        .toBeLessThan(180);
    }
  }
  await page.screenshot({ path: `/tmp/nossacasa-portal-${testInfo.project.name}.png`, fullPage: true });
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
  await page.getByRole("button", { name: "Sair", exact: true }).click();
  await expect(page.getByRole("heading", { name: "Acesse sua conta" })).toBeVisible();
});

test("gestão cria cliente, contrato, cobrança e conexão sem simular banco ativo", async ({
  page,
  request,
}, testInfo) => {
  const resposta = await request.post("/painel/entrar", {
    data: { site: "casanova", usuario: "admin", senha: "Senha-equipe-ficticia-E2E" },
  });
  expect(resposta.ok()).toBeTruthy();
  const sessao = await resposta.json();
  await page.addInitScript(
    ({ token, expiraEm }) => sessionStorage.setItem("painel-token", JSON.stringify({ token, expiraEm })),
    sessao,
  );
  const chave = randomUUID().slice(0, 8);
  const nome = `Cliente fictício gestão ${chave}`;
  await page.goto("/plataforma/portal-clientes");
  await expect(page.getByRole("heading", { name: "Portal dos clientes" })).toBeVisible();
  await page.getByLabel("Nome", { exact: true }).fill(nome);
  await page.getByLabel("Login", { exact: true }).fill(`gestao-${chave}`);
  await page.getByLabel("Relacionamento", { exact: true }).selectOption("proprietario");
  await page.getByRole("button", { name: "Gerar convite" }).click();
  await expect(page.getByRole("heading", { name: "Código pessoal de ativação" })).toBeVisible();
  await page.getByRole("button", { name: "Ocultar código" }).click();
  const nav = page.getByRole("navigation", { name: "Gestão do portal" });
  await nav.getByRole("button", { name: "Contratos", exact: true }).click();
  await page
    .getByRole("form", { name: "Publicar para o cliente", exact: true })
    .getByLabel("Cliente", { exact: true })
    .selectOption({ label: `${nome} · gestao-${chave}` });
  await page.getByLabel("Referência", { exact: true }).fill(`PROP-${chave}`);
  await page.getByLabel("Título", { exact: true }).fill("Administração fictícia");
  await page.getByLabel("Início", { exact: true }).fill("2026-10-01");
  await page
    .getByLabel("Conteúdo do contrato/documento")
    .fill("Condições fictícias de administração para teste de gestão.");
  await page.getByRole("button", { name: "Publicar para o cliente" }).click();
  await expect(page.getByText(`PROP-${chave} · Administração fictícia`)).toBeVisible();
  await nav.getByRole("button", { name: "Cobranças", exact: true }).click();
  await page.getByLabel("Cliente", { exact: true }).selectOption({ label: `${nome} · gestao-${chave}` });
  await page.getByLabel("Contrato (confira o cliente)").selectOption({ label: `PROP-${chave}` });
  await page.getByLabel("Descrição", { exact: true }).fill(`Repasse fictício ${chave}`);
  await page.getByLabel("Valor (R$)", { exact: true }).fill("1200");
  await page.getByLabel("Vencimento", { exact: true }).fill("2026-11-01");
  await page.getByLabel("Natureza", { exact: true }).selectOption("repasse");
  await page.getByLabel("Classificação financeira", { exact: true }).selectOption("terceiros");
  await page.getByLabel("Referência única da cobrança").fill(`repasse-${chave}`);
  await page.getByRole("button", { name: "Publicar registro" }).click();
  await expect(page.getByRole("heading", { name: `Repasse fictício ${chave}` })).toBeVisible();
  await nav.getByRole("button", { name: "Bancos", exact: true }).click();
  await page.getByLabel("Nome da conexão").fill(`Conta fictícia ${chave}`);
  await page.getByLabel("Instituição", { exact: true }).selectOption("inter");
  await page.getByLabel("Ambiente", { exact: true }).selectOption("homologacao");
  await page.getByLabel("Referência da credencial").fill(`PORTAL_BANCO_TESTE_${chave.toUpperCase()}_TOKEN`);
  await page.getByRole("button", { name: "Cadastrar conexão" }).click();
  await expect(page.getByRole("heading", { name: `Conta fictícia ${chave}` })).toBeVisible();
  await expect(page.getByText("Aguardando adaptador/credencial vinculada à empresa").last()).toBeVisible();
  // Registro legado sem início não pode derrubar a lista inteira (regressão observada em produção).
  await page.context().route("**/api/gestao-portal/resumo?*", async (route) => {
    const respostaResumo = await route.fetch();
    const resumo = await respostaResumo.json();
    resumo.contratos = resumo.contratos.map((c: { referencia: string; inicio?: string }) =>
      c.referencia === `PROP-${chave}` ? { ...c, inicio: null } : c,
    );
    await route.fulfill({ response: respostaResumo, json: resumo });
  });
  const respostaLegada = page.waitForResponse((r) => r.url().includes("/api/gestao-portal/resumo?"));
  await page.reload();
  const resumoLegado = await (await respostaLegada).json();
  expect(
    resumoLegado.contratos.find((c: { referencia: string }) => c.referencia === `PROP-${chave}`).inicio,
  ).toBeNull();
  await nav.getByRole("button", { name: "Contratos", exact: true }).click();
  await expect(page.getByText(`PROP-${chave} · Administração fictícia`)).toBeVisible();
  await page.getByText(`PROP-${chave} · Administração fictícia`, { exact: true }).click();
  const contratoLegado = page.locator("details.portal-documento").filter({
    has: page.getByText(`PROP-${chave} · Administração fictícia`, { exact: true }),
  });
  await expect(contratoLegado).toHaveAttribute("open", "");
  await expect(contratoLegado).toContainText(nome);
  await expect(contratoLegado.getByText(/Data não informada/)).toBeVisible();
  await expect(page.getByRole("heading", { name: "Não foi possível abrir esta tela" })).toHaveCount(0);
  await page.screenshot({ path: `/tmp/nossacasa-gestao-${testInfo.project.name}.png`, fullPage: true });
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
});

test("construtora: orçamento aprovado, medição de um e aprovação única de outro", async ({
  page,
  browser,
  request,
}, testInfo) => {
  const entrar = async (usuario: string, senha: string) => {
    const r = await request.post("/painel/entrar", { data: { site: "casanova", usuario, senha } });
    expect(r.ok()).toBeTruthy();
    return (await r.json()) as { token: string; expiraEm: number };
  };
  const comSessao = async (alvo: typeof page, sessao: { token: string; expiraEm: number }) =>
    alvo.addInitScript((s) => sessionStorage.setItem("painel-token", JSON.stringify(s)), sessao);
  const admin = await entrar("admin", "Senha-equipe-ficticia-E2E");
  const sufixo = randomUUID().slice(0, 6);
  const mestre = { login: `mestre.${sufixo}`, senha: `Senha-mestre-ficticia-${sufixo}` };
  const criado = await request.post("/painel/usuarios", {
    headers: { authorization: `Bearer ${admin.token}` },
    data: { login: mestre.login, nome: `Mestre fictício ${sufixo}`, perfil: "construtora_mestre", senha: mestre.senha },
  });
  expect(criado.ok()).toBeTruthy();
  page.on("dialog", (d) => void d.accept());

  // Administrador cadastra a obra e aprova o orçamento.
  await comSessao(page, admin);
  await page.goto("/plataforma/construtora");
  await expect(page.getByRole("heading", { name: "Construtora", exact: true })).toBeVisible();
  const codigo = `OB-${sufixo.toUpperCase()}`;
  const hoje = new Date();
  const dia = (d: number) => new Date(hoje.getTime() + d * 86_400_000).toISOString().slice(0, 10);
  const nova = page.locator("details", { has: page.getByText("Nova obra", { exact: true }) });
  await nova.getByText("Nova obra", { exact: true }).click();
  await nova.getByLabel("Código", { exact: true }).fill(codigo);
  await nova.getByLabel("Nome", { exact: true }).fill(`Casa fictícia ${sufixo}`);
  await nova.getByLabel("Tipo").selectOption("casa_venda");
  await nova.getByLabel("Logradouro").fill("Rua Fictícia");
  await nova.getByLabel("Número", { exact: true }).fill("100");
  await nova.getByLabel("Bairro").fill("Centro");
  await nova.getByLabel("Início previsto").fill(dia(-30));
  await nova.getByLabel("Fim previsto (prazo contratual)").fill(dia(150));
  await nova.getByLabel("Responsável técnico").fill("Engenheira fictícia");
  await nova.getByLabel("Registro (CREA/CAU)").fill("CREA-MT 000000");
  await nova.getByLabel("Registro (CREA/CAU)").press("Enter");
  await page.getByRole("button", { name: `Abrir ${codigo}` }).click();
  await expect(page.getByRole("heading", { name: new RegExp(codigo) })).toBeVisible();
  await page.getByRole("button", { name: "Começar orçamento" }).click();
  const item = page.getByRole("form", { name: "Incluir item no rascunho" });
  await item.getByLabel("Origem do preço").selectOption("cotacao");
  await item.getByLabel("Descrição", { exact: true }).fill("Concreto fictício");
  await item.getByLabel("Unidade").fill("M3");
  await item.getByLabel("Preço unitário (R$)").fill("500,00");
  await item.getByLabel("Fornecedor da cotação").fill("Fornecedor fictício");
  await item.getByLabel("Data da cotação").fill(dia(-10));
  await item.getByLabel("Quantidade").fill("20");
  await item.getByRole("button", { name: "Incluir item" }).click();
  await expect(page.getByText("Concreto fictício").first()).toBeVisible();
  await page.getByRole("button", { name: "Aprovar versão" }).click();
  await expect(page.getByText(/Versão 1 aprovada/)).toBeVisible();

  // Mestre de obras mede e envia; não pode aprovar.
  const outra = await browser.newContext({ baseURL: testInfo.project.use.baseURL, locale: "pt-BR" });
  const pMestre = await outra.newPage();
  await comSessao(pMestre, await entrar(mestre.login, mestre.senha));
  await pMestre.goto("/plataforma/construtora");
  await pMestre.getByRole("button", { name: `Abrir ${codigo}` }).click();
  await pMestre.getByRole("tab", { name: "Medições" }).click();
  await pMestre.getByLabel("Início do período").fill(dia(-30));
  await pMestre.getByLabel("Acumulado de Concreto fictício").fill("50");
  await pMestre.getByRole("button", { name: "Salvar medição" }).click();
  await expect(pMestre.getByText("Rascunho", { exact: true })).toBeVisible();
  await pMestre.getByRole("button", { name: "Enviar", exact: true }).click();
  await expect(pMestre.getByText("Enviada · aguarda aprovação")).toBeVisible();
  await expect(pMestre.getByRole("button", { name: "Aprovar", exact: true })).toHaveCount(0);
  await outra.close();

  // Administrador aprova uma vez só.
  await page.getByRole("tab", { name: "Medições" }).click();
  await page.getByRole("button", { name: "Aprovar", exact: true }).click();
  await expect(page.getByText("Aprovada", { exact: true }).first()).toBeVisible();
  await expect(page.getByRole("button", { name: "Aprovar", exact: true })).toHaveCount(0);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  await page.screenshot({ path: `/tmp/nossacasa-construtora-${testInfo.project.name}.png`, fullPage: true });
});
