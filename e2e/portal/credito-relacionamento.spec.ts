import { randomUUID } from "node:crypto";
import { expect, test } from "@playwright/test";

test("andamento de crédito integra CRM e histórico 360 sem expor finanças", async ({ page, request }, info) => {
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
      referencia: `Crédito fictício ${chave}`,
      responsavel: "Equipe fictícia",
      prazo: "2026-12-20",
      valorBemCentavos: 30000000,
      entradaCentavos: 6000000,
      rendaCentavos: 1000000,
      compromissosCentavos: 50000,
      limiteComprometimento: 30,
    },
  });
  expect(criar.ok(), await criar.text()).toBeTruthy();
  const dossie = await criar.json();
  const consulta = async (empresa: string, pessoa: string) =>
    request.get("/trpc/crm.andamentosCredito", {
      headers,
      params: { input: JSON.stringify({ empresaId: empresa, pessoaId: pessoa }) },
    });
  const contexto = await consulta(empresaId, pessoaId);
  expect(contexto.ok(), await contexto.text()).toBeTruthy();
  const itens = (await contexto.json()).result.data;
  expect(itens).toHaveLength(1);
  expect(itens[0]).toMatchObject({ dossieId: dossie.id, versao: 1, etapa: "documentacao" });
  expect(JSON.stringify(itens)).not.toContain("rendaCentavos");
  const outraEmpresa = await consulta(randomUUID(), pessoaId);
  expect(outraEmpresa.status()).toBe(403);
  const outraPessoa = await consulta(empresaId, randomUUID());
  expect(outraPessoa.status()).toBe(404);
  const anonimo = await page.request.get("/trpc/crm.andamentosCredito", {
    params: { input: JSON.stringify({ empresaId, pessoaId }) },
  });
  expect(anonimo.status()).toBe(401);
  await page.addInitScript(
    ({ token, expiraEm }) => sessionStorage.setItem("painel-token", JSON.stringify({ token, expiraEm })),
    sessaoEquipe,
  );
  await page.route("**/api/gestao-portal/corban/propostas?*", async (rota) => {
    const url = new URL(rota.request().url());
    expect(url.searchParams.get("clienteId")).toBe(pessoaId);
    expect(url.searchParams.get("site")).toBe("casanova");
    await rota.fulfill({
      json: { propostas: [{ clienteId: randomUUID(), protocoloCorban: "PROPOSTA-DE-OUTRO-CLIENTE" }] },
    });
  });
  await page.goto(`/plataforma/cliente-360/${pessoaId}`);
  await page.getByRole("tab", { name: "Visão geral", exact: true }).click();
  const painel = page.getByRole("region", { name: "Crédito no CRM", exact: true });
  await painel.getByRole("button", { name: "Consultar andamento legado no CRM", exact: true }).click();
  await expect(painel).toContainText("Orientar o envio e a conferência");
  await expect(painel).not.toContainText("R$");
  await expect(painel).not.toContainText("PROPOSTA-DE-OUTRO-CLIENTE");
  await page.screenshot({ path: info.outputPath("credito-contexto-cliente360.png"), fullPage: true });
  await page.getByRole("tab", { name: /Linha do tempo/ }).click();
  await expect(page.getByRole("tabpanel")).toContainText("Processo de crédito: reunir e conferir documentação");
  await request.post("/api/gestao-portal/credito/sincronizar-fila?site=casanova", { headers, data: {} });
  await page.reload();
  await page.getByRole("tab", { name: /Linha do tempo/ }).click();
  await expect(
    page.getByText("Processo de crédito: reunir e conferir documentação no canal privado.", { exact: true }),
  ).toHaveCount(1);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1)).toBe(true);
});
