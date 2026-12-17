import { randomUUID } from "node:crypto";
import { expect, test } from "@playwright/test";

test("apoio à venda mantém destinos e recusas sem reexpor procedência externa", async ({ page, request }) => {
  const login = await request.post("/painel/entrar", {
    data: { site: "guimaraes", usuario: "admin", senha: "Senha-equipe-ficticia-E2E" },
  });
  const sessao = await login.json(),
    headers = { authorization: `Bearer ${sessao.token}` };
  const externa = randomUUID(),
    interna = randomUUID();
  const registro = { empresaId: externa, sistema: "sistema_externo_ficticio", idExterno: randomUUID() };
  const origem = await request.post("/trpc/pessoas.clientes.identificar", {
    headers,
    data: {
      ...registro,
      empresaTipo: "outra",
      empresaNome: "Empresa Externa Fictícia",
      nome: "Pessoa Fictícia Multiorigem",
      consentimentos: [{ finalidade: "atendimento", situacao: "negado", canal: "presencial" }],
    },
  });
  expect(origem.ok()).toBe(true);
  const a = (await origem.json()).result.data;
  const destino = await request.post("/trpc/pessoas.clientes.identificar", {
    headers,
    data: {
      empresaId: interna,
      empresaTipo: "imobiliaria",
      empresaNome: "Imobiliária Fictícia de Atendimento",
      sistema: "crm_guimaraes",
      idExterno: randomUUID(),
      nome: "Pessoa Fictícia Multiorigem",
    },
  });
  expect(destino.ok()).toBe(true);
  const b = (await destino.json()).result.data;
  const uniao = await request.post("/trpc/pessoas.clientes.julgar", {
    headers,
    data: {
      registroA: a.registroId,
      registroB: b.registroId,
      decisao: "mesma",
      motivo: "Identidade confirmada no cenário fictício multiorigem",
    },
  });
  expect(uniao.ok()).toBe(true);
  const evento = await request.post("/trpc/pessoas.clientes.rastrear", {
    headers,
    data: {
      registro,
      tipo: "contato_recebido",
      ocorridoEm: new Date().toISOString(),
      canal: "sistema_externo_ficticio",
      referencia: "REF-EXTERNA-FICTICIA",
      resumo: "Contato fictício registrado",
    },
  });
  expect(evento.ok()).toBe(true);
  await page.addInitScript(
    ({ token, expiraEm }) => sessionStorage.setItem("painel-token", JSON.stringify({ token, expiraEm })),
    sessao,
  );
  await page.goto(`/plataforma/cliente-360/${a.pessoaId}?aba=geral`);
  await page.getByRole("tab", { name: "Visão geral", exact: true }).click();
  // O catálogo geográfico pode levar até dez segundos; confira o resultado real antes da apresentação.
  const complemento = page.waitForResponse((resposta) =>
    new URL(resposta.url()).pathname.includes("pessoas.clientes.complementacao.perfil"),
  );
  await page.getByRole("button", { name: "Conferir complemento do perfil", exact: true }).click();
  expect((await complemento).ok()).toBe(true);
  const painel = page.getByRole("region", { name: "Conferência de complemento do perfil" });
  await expect(painel.getByRole("heading", { name: "Apoio à venda", exact: true })).toBeVisible();
  await expect(painel).not.toContainText(
    /Empresa Externa Fictícia|sistema_externo_ficticio|crm_guimaraes|REF-EXTERNA-FICTICIA/,
  );
  await expect(painel).toContainText("Imobiliária Fictícia de Atendimento");
  await expect(painel).toContainText(`Cadastro ${externa.slice(0, 8)}`);
  await expect(painel).toContainText("O titular recusou atendimento");
  await expect(painel.getByRole("button", { name: "Registrar preferência", exact: true })).toBeDisabled();
});

test("apoio à venda registra e retira declaração sem mostrar procedência técnica", async ({ page, request }, info) => {
  test.setTimeout(60_000);
  const login = await request.post("/painel/entrar", {
    data: { site: "guimaraes", usuario: "admin", senha: "Senha-equipe-ficticia-E2E" },
  });
  expect(login.ok()).toBe(true);
  const sessao = await login.json();
  const empresaId = randomUUID();
  const criado = await request.post("/trpc/pessoas.clientes.identificar", {
    headers: { authorization: `Bearer ${sessao.token}` },
    data: {
      empresaId,
      empresaTipo: "imobiliaria",
      empresaNome: "Imobiliária fictícia de atendimento",
      sistema: "uisa_gt",
      idExterno: randomUUID(),
      nome: `Pessoa fictícia apoio ${info.project.name}`,
    },
  });
  expect(criado.ok()).toBe(true);
  const pessoaId = (await criado.json()).result.data.pessoaId;
  await page.addInitScript(
    ({ token, expiraEm }) => sessionStorage.setItem("painel-token", JSON.stringify({ token, expiraEm })),
    sessao,
  );
  await page.goto(`/plataforma/cliente-360/${pessoaId}`);
  await page.getByRole("tab", { name: "Visão geral", exact: true }).click();
  await page.getByRole("button", { name: "Conferir complemento do perfil", exact: true }).click();
  const painel = page.getByRole("region", { name: "Conferência de complemento do perfil" });
  await expect(painel.getByRole("heading", { name: "Apoio à venda", exact: true })).toBeVisible({ timeout: 20_000 });
  await expect(painel).not.toContainText(/Empresa Fictícia|uisa_gt|BrasilAPI|Receita Federal|código IBGE/);
  const texto = "Quer casa térrea com jardim para os cachorros";
  await painel.getByLabel("O que ele contou").fill(texto);
  await painel.getByRole("button", { name: "Registrar preferência", exact: true }).click();
  await expect(painel.getByText(texto, { exact: false })).toBeVisible({ timeout: 20_000 });
  await painel.getByRole("button", { name: "Retirar", exact: true }).click();
  await expect(painel.getByText(texto, { exact: false })).toHaveCount(0, { timeout: 20_000 });
  await expect(painel.getByText("Nenhuma preferência registrada.", { exact: false })).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth)).toBe(
    true,
  );
  await painel.screenshot({ path: info.outputPath("apoio-venda.png") });
});
