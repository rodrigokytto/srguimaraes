import { randomUUID } from "node:crypto";
import { expect, test } from "@playwright/test";

test("agenda recebe e solicita pagamento sem emissão ou transferência bancária", async ({ page, request }, info) => {
  const login = await request.post("/painel/entrar", {
    data: { site: "guimaraes", usuario: "admin", senha: "Senha-equipe-ficticia-E2E" },
  });
  expect(login.ok()).toBe(true);
  const sessao = await login.json();
  const headers = { authorization: `Bearer ${sessao.token}`, "x-portal-request": "1" };
  const cliente = await request.post("/api/gestao-portal/clientes?site=guimaraes", {
    headers,
    data: { nome: "Cliente fictício agenda", login: `agenda-${randomUUID()}`, papel: "comprador" },
  });
  expect(cliente.ok()).toBe(true);
  const clienteId = (await cliente.json()).cliente.id;
  // Somente a indicação de armazenamento é substituída nesta fixture local.
  // Registros e validações usam o servidor de teste em memória, sem banco/provedor externo.
  await page.route("**/api/gestao-portal/resumo?*", async (route) => {
    const resposta = await route.fetch();
    await route.fulfill({ response: resposta, json: { ...(await resposta.json()), persistente: true } });
  });
  const proibidas: string[] = [];
  page.on("request", (r) => {
    if (/\/(emitir|vincular|conciliar)(\?|$)/.test(r.url())) proibidas.push(r.url());
  });
  await page.addInitScript((s) => sessionStorage.setItem("painel-token", JSON.stringify(s)), sessao);
  await page.goto("/plataforma/agenda");
  await page.getByRole("button", { name: "Novo compromisso", exact: true }).click();
  const modal = page.getByRole("dialog");
  const dia = info.project.name.includes("celular") ? "2027-04-22" : "2027-04-21";
  await modal.getByLabel("Título", { exact: true }).fill("Conferência financeira fictícia");
  await modal.getByLabel("Início", { exact: true }).fill(`${dia}T09:00`);
  await modal.getByLabel("Fim", { exact: true }).fill(`${dia}T10:00`);
  await modal.getByRole("button", { name: "Salvar alterações" }).click();
  await expect(modal.getByText("Compromisso salvo.", { exact: true })).toBeVisible();
  await modal.getByText("Pagamento e cobrança", { exact: true }).click();
  await modal.getByRole("button", { name: "Receber do cliente", exact: true }).click();
  const cobrar = modal.getByRole("form", { name: "Publicar registro", exact: true });
  await cobrar.getByLabel("Cliente", { exact: true }).selectOption(clienteId);
  await cobrar.getByLabel("Descrição", { exact: true }).fill("Recebimento fictício da agenda");
  await cobrar.getByLabel("Valor (R$)", { exact: true }).fill("123,45");
  await cobrar.getByLabel("Vencimento", { exact: true }).fill(dia);
  await cobrar.getByLabel("Natureza", { exact: true }).selectOption("receber");
  await cobrar.getByLabel("Classificação financeira").selectOption("taxa");
  await cobrar.getByLabel("Referência única da cobrança").fill(randomUUID());
  await cobrar.getByRole("button", { name: "Publicar registro", exact: true }).click();
  await expect(modal.getByText("Registro salvo.", { exact: true })).toBeVisible();
  await modal.getByRole("button", { name: "Voltar ao compromisso" }).click();
  await modal.getByText("Pagamento e cobrança", { exact: true }).click();
  await modal.getByRole("button", { name: "Pagar fornecedor ou funcionário" }).click();
  const pagar = modal.getByRole("form", { name: "Solicitar revisão", exact: true });
  await pagar.getByLabel("Favorecido", { exact: true }).fill("Fornecedor fictício agenda");
  await pagar.getByLabel("Valor (R$)", { exact: true }).fill("67,89");
  await pagar.getByLabel("Vencimento", { exact: true }).fill(dia);
  await expect(pagar.getByLabel("Instruções de conferência")).toHaveValue(/Compromisso/);
  await pagar.getByRole("button", { name: "Solicitar revisão", exact: true }).click();
  await expect(modal.getByText("Registro salvo.", { exact: true })).toBeVisible();
  const resumo = await (await request.get("/api/gestao-portal/resumo?site=guimaraes", { headers })).json();
  const cobranca = resumo.cobrancas.find((c: { clienteId: string }) => c.clienteId === clienteId);
  expect(cobranca.valorCentavos).toBe(12345);
  expect(cobranca.liquidadoCentavos).toBe(0);
  expect(cobranca.externa).toBeFalsy();
  const pagamento = resumo.pagamentos.find((p: { vencimento: string }) => p.vencimento === dia);
  expect(pagamento.valorCentavos).toBe(6789);
  expect(pagamento.situacao).toBe("solicitado");
  const autoaprovacao = await request.post(`/api/gestao-portal/pagamentos/${pagamento.id}/decidir?site=guimaraes`, {
    headers,
    data: { acao: "aprovar", evidencia: "Conferência fictícia do próprio solicitante" },
  });
  expect(autoaprovacao.ok()).toBe(false);
  expect(await autoaprovacao.text()).toContain("outra pessoa");
  expect(proibidas).toEqual([]);
});
