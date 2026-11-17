import { expect, test } from "@playwright/test";

test("ordem Resolve: pedido público, equipe agenda e cliente rastreia", async ({ page, request }) => {
  const criada = await request.post("/api/publico/resolve/ordens", {
    data: {
      site: "casanova",
      nome: "Cliente Fictício",
      telefone: "(65) 90000-4321",
      bairro: "Jardim Itália",
      servicoCodigo: "ELE-01",
      servicoDescricao: "Troca de tomada",
      valorTabelaCentavos: 9000,
      dataPreferida: "2026-12-01",
      periodoPreferido: "manha",
      consentimento: true,
    },
  });
  expect(criada.ok()).toBeTruthy();
  const o = await criada.json();
  const acesso = await request.post("/painel/entrar", {
    data: { site: "casanova", usuario: "admin", senha: "Senha-equipe-ficticia-E2E" },
  });
  const sessao = await acesso.json();
  const h = { authorization: `Bearer ${sessao.token}` };
  const ag = await request.post(`/api/gestao-portal/resolve/ordens/${o.protocolo}/agendar?site=casanova`, {
    headers: h,
    data: { data: "2026-12-01", faixa: "08:00-10:00", tecnicoNome: "Técnico Fictício", valorCentavos: 12000 },
  });
  expect(ag.ok()).toBeTruthy();
  const cb = await request.post(`/api/gestao-portal/resolve/ordens/${o.protocolo}/cobranca?site=casanova`, {
    headers: h,
    data: { url: "https://sandbox.asaas.com/i/exemplo", forma: "Pix, boleto ou cartão" },
  });
  expect(cb.ok()).toBeTruthy();
  const semLogin = await request.get("/api/gestao-portal/resolve/ordens?site=casanova");

  expect(semLogin.status()).toBe(401);
  await page.goto("/loja-resolve#rastreamento");
  const f = page.getByRole("form", { name: "Rastrear ordem de serviço" });
  await f.getByLabel("Protocolo").fill(o.protocolo);
  await f.getByLabel("4 últimos dígitos do seu telefone").fill("4321");
  await f.getByRole("button", { name: /Rastrear/ }).click();
  await expect(page.getByText("Agendada", { exact: true }).first()).toBeVisible();
  await expect(page.getByRole("link", { name: /Pagar online agora/ })).toBeVisible();

  await page.addInitScript(({ token, expiraEm }) => {
    sessionStorage.setItem("painel-token", JSON.stringify({ token, expiraEm }));
  }, sessao);
  await page.goto("/plataforma/resolve/ordens");
  await expect(page.getByRole("heading", { name: /Ordens de serviço Resolve/ })).toBeVisible();
  await page.getByText(o.protocolo).click();
});
