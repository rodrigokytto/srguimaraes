import { randomUUID } from "node:crypto";
import { expect, type Route, test } from "@playwright/test";

test("mesa: cadastro, simulação, documentos, revisão independente e liberação registrada", async ({
  page,
  request,
}, testInfo) => {
  const chave = randomUUID().slice(0, 8);
  const acesso = await request.post("/painel/entrar", {
    data: { site: "guimaraes", usuario: "admin", senha: "Senha-equipe-ficticia-E2E" },
  });
  expect(acesso.ok()).toBeTruthy();
  const sessao = await acesso.json();
  const headers = { authorization: `Bearer ${sessao.token}`, "x-portal-request": "1" };
  const convidar = await request.post("/api/gestao-portal/clientes?site=guimaraes", {
    headers,
    data: { nome: `Cliente fictício mesa ${chave}`, login: `mesa-${chave}`, papel: "comprador" },
  });
  expect(convidar.ok()).toBeTruthy();
  const cliente = (await convidar.json()).cliente;
  const usuario = await request.post("/painel/usuarios?site=guimaraes", {
    headers,
    data: {
      login: `revisor-${chave}`,
      nome: "Revisor fictício",
      perfil: "financeiro",
      senha: "Senha-revisor-ficticia-E2E",
    },
  });
  expect(usuario.ok(), await usuario.text()).toBeTruthy();
  const consulta = await request.post("/painel/usuarios?site=guimaraes", {
    headers,
    data: {
      login: `consulta-${chave}`,
      nome: "Consulta fictícia",
      perfil: "consulta",
      senha: "Senha-consulta-ficticia-E2E",
    },
  });
  expect(consulta.ok()).toBeTruthy();
  const consultaLogin = await request.post("/painel/entrar", {
    data: { site: "guimaraes", usuario: `consulta-${chave}`, senha: "Senha-consulta-ficticia-E2E" },
  });
  const consultaToken = (await consultaLogin.json()).token;
  expect(
    (
      await request.get("/api/gestao-portal/credito?site=guimaraes", {
        headers: { authorization: `Bearer ${consultaToken}` },
      })
    ).status(),
  ).toBe(403);
  await page.addInitScript(
    ({ token, expiraEm }) => sessionStorage.setItem("painel-token", JSON.stringify({ token, expiraEm })),
    sessao,
  );
  await page.goto("/plataforma/credito");
  await expect(page.getByRole("heading", { name: "Mesa de crédito", exact: true })).toBeVisible();
  await page.getByText("Novo dossiê", { exact: true }).click();
  const cadastro = page.getByRole("form", { name: "Criar dossiê", exact: true });
  await cadastro.getByLabel("Cliente", { exact: true }).selectOption(cliente.id);
  await cadastro.getByLabel("Produto", { exact: true }).selectOption("imobiliario");
  const referencia = `Imóvel fictício ${chave}`;
  await cadastro.getByLabel("Referência do imóvel ou operação").fill(referencia);
  await cadastro.getByLabel("Responsável pela operação").fill("Equipe fictícia");
  await cadastro.getByLabel("Prazo de acompanhamento").fill("2026-12-20");
  await cadastro.getByLabel("Valor do bem ou crédito solicitado (R$)", { exact: true }).fill("300000");
  await cadastro.getByLabel("Entrada (R$)", { exact: true }).fill("60000");
  await cadastro.getByLabel("Renda mensal comprovada (R$)").fill("10000");
  await cadastro.getByLabel("Compromissos mensais existentes (R$)").fill("500");
  await cadastro.getByRole("button", { name: "Criar dossiê", exact: true }).click();
  await expect(page.getByRole("heading", { name: referencia, exact: true })).toBeVisible();
  await page.getByText("Simulação e capacidade de pagamento", { exact: true }).click();
  const sim = page.getByRole("form", { name: "Calcular capacidade", exact: true });
  await sim.getByLabel("Taxa efetiva anual (%)", { exact: true }).fill("10");
  await sim.getByRole("button", { name: "Calcular capacidade", exact: true }).click();
  await expect(page.getByText(/Comprometimento total/)).toBeVisible();
  const listaCredito = (url: URL) => url.pathname === "/api/gestao-portal/credito";
  const semReleitura = async (rota: Route) => (rota.request().method() === "GET" ? rota.abort() : rota.continue());
  await page.route(listaCredito, semReleitura);
  for (const tipo of [
    "Identificação",
    "Comprovação de renda",
    "Documentação do bem",
    "Autorização para encaminhamento",
  ]) {
    await page.getByText(`${tipo} · Pendente`, { exact: true }).click();
    const f = page.getByRole("form", { name: `Atualizar ${tipo}`, exact: true });
    await f.getByLabel("Conferência", { exact: true }).selectOption("conferido");
    await f.getByLabel("Justificativa e evidência").fill("Documentação fictícia conferida no ambiente de teste.");
    await f.getByRole("button", { name: `Atualizar ${tipo}`, exact: true }).click();
    await expect(page.getByText(`${tipo} · Conferido`, { exact: true })).toBeVisible();
  }
  await page.unroute(listaCredito, semReleitura);
  const parecer = page.getByRole("form", { name: "Encaminhar parecer para revisão", exact: true });
  await parecer.getByLabel("Justificativa e evidência").fill("Parecer fictício favorável para encaminhamento externo.");
  await parecer.getByRole("button", { name: "Encaminhar parecer para revisão", exact: true }).click();
  await expect(page.locator("summary").filter({ hasText: "Revisão independente" })).toBeVisible();
  const lista = await request.get("/api/gestao-portal/credito?site=guimaraes", { headers });
  let d = (await lista.json()).find((x: { referencia: string }) => x.referencia === referencia);
  const cmd = {
    versao: d.versao,
    acao: "revisar",
    resultado: "aprovar",
    evidencia: "Revisão fictícia independente favorável.",
  };
  expect(
    (await request.post(`/api/gestao-portal/credito/${d.id}?site=guimaraes`, { headers, data: cmd })).status(),
  ).toBe(400);
  const revisor = await request.post("/painel/entrar", {
    data: { site: "guimaraes", usuario: `revisor-${chave}`, senha: "Senha-revisor-ficticia-E2E" },
  });
  const tokenRevisor = (await revisor.json()).token;
  expect(
    (
      await request.post(`/api/gestao-portal/credito/${d.id}?site=guimaraes`, {
        headers: { ...headers, authorization: `Bearer ${tokenRevisor}` },
        data: cmd,
      })
    ).ok(),
  ).toBeTruthy();
  await page.reload();
  await page.getByRole("button", { name: new RegExp(referencia) }).click();
  await expect(page.getByRole("heading", { name: referencia, exact: true })).toBeVisible();
  await page.getByText("Registrar envio ou retorno externo", { exact: true }).click();
  const retorno = page.getByRole("form", { name: "Registrar operação externa", exact: true });
  const canais = page.getByRole("region", { name: "Canais oficiais do dossiê" });
  const caixa = canais.getByRole("link", { name: "Caixa · canal oficial", exact: true });
  await expect(caixa).toHaveAttribute(
    "href",
    "https://www.caixa.gov.br/voce/habitacao/financiamento-de-imoveis/Paginas/default.aspx",
  );
  await expect(caixa).toHaveAttribute("rel", "noreferrer");
  await canais.getByRole("button", { name: "Usar Caixa no registro" }).click();
  await expect(retorno.getByLabel("Instituição ou parceiro")).toHaveValue("Caixa");
  await expect(retorno.getByLabel("Situação externa")).toHaveValue("");
  await expect(retorno.getByLabel("Protocolo ou contrato da instituição")).toHaveValue("");
  const bancoA = "Banco fictício E2E";
  const bancoB = "Banco fictício Alternativo";
  const quadro = page.getByRole("region", { name: "Comparação de propostas registradas" });
  for (const [banco, situacao] of [
    [bancoA, "enviada"],
    [bancoA, "aprovada"],
    [bancoB, "enviada"],
    [bancoB, "aprovada"],
    [bancoA, "contratada"],
    [bancoA, "liberada"],
  ] as const) {
    await retorno.getByLabel("Instituição ou parceiro").fill(banco);
    await retorno.getByLabel("Situação externa").selectOption(situacao);
    await retorno.getByLabel("Protocolo ou contrato da instituição").fill(`FICT-${chave}`);
    await retorno.getByLabel("Justificativa e evidência").fill(`Operação ${situacao} fictícia conferida manualmente.`);
    if (situacao === "aprovada") {
      await retorno.getByLabel("Validade da aprovação").fill("2026-12-31");
      await retorno.getByLabel("Valor aprovado (R$)").fill("240000");
      await retorno.getByLabel("Parcela informada (R$)").fill("2500");
      await retorno.getByLabel("Taxa efetiva anual (%)", { exact: true }).fill("10");
      await retorno.getByLabel("CET anual informado (%)").fill(banco === bancoA ? "12" : "12,50");
      await retorno.getByLabel("Indexador da proposta").selectOption("prefixado");
      await retorno.getByLabel("Sistema de amortização da proposta").selectOption("sac");
      await retorno.getByLabel("Prazo aprovado (meses)").fill("360");
    }
    const operacao = page.waitForResponse(
      (r) => r.url().includes(`/credito/${d.id}?`) && r.request().method() === "POST",
    );
    await retorno.getByRole("button", { name: "Registrar operação externa", exact: true }).click();
    expect((await operacao).ok()).toBeTruthy();
    const etapas: Record<string, string> = {
      enviada: "Envio externo registrado",
      aprovada: "Aprovação externa registrada",
      contratada: "Contratação externa registrada",
      liberada: "Liberação externa registrada",
    };
    await expect(page.getByRole("heading", { name: `${banco} · ${etapas[situacao]}`, exact: true })).toBeVisible();
    await expect(retorno.getByRole("button", { name: "Registrar operação externa", exact: true })).toBeEnabled();
    const r = await request.get("/api/gestao-portal/credito?site=guimaraes", { headers });
    d = (await r.json()).find((x: { referencia: string }) => x.referencia === referencia);
    expect(d.instituicoes.find((i: { instituicao: string }) => i.instituicao === banco).situacao).toBe(situacao);
    if (banco === bancoB && situacao === "aprovada") {
      await expect(
        quadro.getByRole("article").filter({ has: page.getByRole("heading", { name: new RegExp(bancoA) }) }),
      ).toContainText("Menor CET do grupo comparável");
      await expect(
        quadro.getByRole("article").filter({ has: page.getByRole("heading", { name: new RegExp(bancoB) }) }),
      ).toContainText("12,5% a.a.");
      await expect(quadro).toContainText("R$ 240.000,00");
      await quadro.scrollIntoViewIfNeeded();
      await page.screenshot({ path: testInfo.outputPath("quadro-propostas.png") });
    }
    if (situacao === "contratada") await expect(quadro).not.toContainText("Menor CET do grupo comparável");
  }
  await expect(page.getByRole("heading", { name: "Banco fictício E2E · Liberação externa registrada" })).toBeVisible();
  await page.evaluate(() => window.scrollTo(0, 0));
  await page.screenshot({ path: `/tmp/nossaguimaraes-mesa-${testInfo.project.name}.png`, fullPage: false });
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
});
