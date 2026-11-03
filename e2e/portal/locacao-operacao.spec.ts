import { randomUUID } from "node:crypto";
import { expect, test } from "@playwright/test";

test("locação integra cadastro publicado, recebimento e fechamento com estorno", async ({
  page,
  request,
  baseURL,
}, info) => {
  if (!baseURL || new URL(baseURL).hostname !== "localhost") throw Error("Somente teste local.");
  const login = await request.post("/painel/entrar", {
    data: { site: "casanova", usuario: "admin", senha: "Senha-equipe-ficticia-E2E" },
  });
  const sessao = await login.json();
  await page.addInitScript(
    ({ token, expiraEm }) => sessionStorage.setItem("painel-token", JSON.stringify({ token, expiraEm })),
    sessao,
  );
  const headers = { authorization: `Bearer ${sessao.token}`, "x-portal-request": "1" };
  async function admin(caminho: string, data: unknown) {
    const r = await request.post(`/api/gestao-portal${caminho}?site=casanova`, { headers, data });
    expect(r.ok(), await r.text()).toBe(true);
    return r.json();
  }
  const pessoas: { nome: string; id: string }[] = [];
  for (let i = 0; i < 2; i++) {
    const nome = `Pessoa fictícia operação ${randomUUID().slice(0, 8)}`;
    await page.goto("/plataforma/cliente-360");
    await page.getByRole("button", { name: "Cadastrar cliente / interessado", exact: true }).click();
    await page.getByLabel("Nome do cliente", { exact: true }).fill(nome);
    await page.getByLabel("E-mail do cliente", { exact: true }).fill(`operacao-${randomUUID()}@example.invalid`);
    await page.getByRole("button", { name: "Salvar cliente e abrir ficha 360" }).click();
    await expect(page).toHaveURL(/cliente-360\/[0-9a-f-]{36}$/);
    pessoas.push({ nome, id: page.url().split("/").at(-1)! });
  }
  await admin("/clientes", {
    nome: pessoas[0]!.nome,
    login: `operacao-${randomUUID()}`,
    papel: "locatario",
    pessoaId: pessoas[0]!.id,
  });
  await page.goto("/plataforma/portal-clientes");
  await page.getByRole("button", { name: "Contratos", exact: true }).click();
  const c = page.getByRole("region", { name: "Cadastro locatício integrado" });
  await c.getByRole("button", { name: "Novo rascunho de locação" }).click();
  const referencia = `LOC-INT-${randomUUID().slice(0, 8)}`;
  await c.getByLabel("Referência da locação", { exact: true }).fill(referencia);
  await c.getByLabel("Buscar imóvel da locação por nome", { exact: true }).fill("casa");
  const imovel = c.getByLabel("Imóvel da locação", { exact: true });
  await expect(imovel.locator("option")).not.toHaveCount(1);
  await imovel.selectOption({ index: 1 });
  for (let i = 0; i < 2; i++) {
    await c.getByRole("button", { name: "Adicionar parte", exact: true }).click();
    await c.getByLabel(`Buscar pessoa da parte ${i + 1} por nome`, { exact: true }).fill(pessoas[i]!.nome);
    const select = c.getByLabel(`Pessoa da parte ${i + 1}`, { exact: true });
    await expect(select.locator(`option[value="${pessoas[i]!.id}"]`)).toHaveCount(1);
    await select.selectOption(pessoas[i]!.id);
  }
  await c.getByRole("combobox", { name: "Papel da parte 2", exact: true }).selectOption("locador");
  await c.getByLabel("Participação no repasse (%)", { exact: true }).fill("100");
  await c.getByLabel("Início da locação", { exact: true }).fill("2026-01-01");
  await c.getByLabel("Término da locação", { exact: true }).fill("2027-12-31");
  await c.getByLabel("Aluguel (R$)", { exact: true }).fill("100,01");
  await c.getByLabel("Dia de vencimento", { exact: true }).fill("31");
  await c.getByText("Reajuste, garantia e administração", { exact: true }).click();
  await c.getByRole("combobox", { name: "Índice de reajuste", exact: true }).selectOption("FIXO");
  await c.getByLabel("Mês de reajuste (1 a 12)", { exact: true }).fill("1");
  await c.getByRole("combobox", { name: "Garantia declarada", exact: true }).selectOption("sem_garantia");
  await c.getByRole("combobox", { name: "Tipo da taxa de administração", exact: true }).selectOption("percentual");
  await c.getByLabel("Taxa (percentual ou R$, conforme tipo)", { exact: true }).fill("10");
  await c.getByLabel("Taxa da primeira locação (R$)", { exact: true }).fill("0");
  await c.getByRole("button", { name: "Salvar rascunho de locação" }).click();
  await expect(c.getByText("Rascunho salvo · revisão 1")).toBeVisible();
  await c.getByText("Publicar cópia do contrato no portal", { exact: true }).click();
  await c.getByLabel("Primeira competência contratada", { exact: true }).fill("2026-02");
  await c
    .getByLabel("Texto contratual revisado", { exact: true })
    .fill("Texto fictício revisado para teste local, sem efeito contratual real.");
  await c.getByRole("button", { name: "Publicar cópia para conferência" }).click();
  await expect(c.getByRole("status").filter({ hasText: "publicada. Confira" })).toBeVisible();
  const resumo = await request.get("/api/gestao-portal/resumo?site=casanova", { headers });
  const contrato = (await resumo.json()).contratos.find((x: { referencia: string }) => x.referencia === referencia);
  expect(contrato.locacaoOrigem.revisao).toBe(1);
  await admin(`/contratos/${contrato.id}/confirmar`, {
    revisao: 1,
    data: "2026-01-01",
    evidencia: "Conferência fictícia para teste local.",
  });
  const [cobranca] = await admin("/locacao/gerar", {
    contratoId: contrato.id,
    revisaoContrato: 1,
    competenciaInicial: "2026-02",
    quantidade: 1,
    diaVencimento: 31,
    valorCentavos: 10001,
  });
  await admin(`/cobrancas/${cobranca.id}/conciliar`, {
    referencia: `rec-${randomUUID()}`,
    valorCentavos: 10001,
    data: "2026-02-28",
    evidencia: "Recibo fictício de teste local.",
    tipo: "liquidacao",
  });
  await page.reload();
  await page.getByRole("button", { name: "Cobranças", exact: true }).click();
  const f = page.getByRole("region", { name: "Fechamento locatício" });
  await f.getByRole("combobox", { name: "Contrato vinculado" }).selectOption(contrato.id);
  await f.getByLabel("Competência para fechamento").fill("2026-02");
  await f.getByRole("button", { name: "Apurar recebimentos" }).click();
  await expect(f).toContainText("90,01");
  await expect(f).toContainText("origem manual");
  await f.getByRole("button", { name: "Registrar fechamento preliminar" }).click();
  await expect(f.getByRole("status")).toContainText("Nenhum pagamento");
  await admin(`/cobrancas/${cobranca.id}/conciliar`, {
    referencia: `est-${randomUUID()}`,
    valorCentavos: 1,
    data: "2026-03-01",
    evidencia: "Estorno fictício de teste local.",
    tipo: "estorno",
  });
  await f.getByRole("button", { name: "Apurar recebimentos" }).click();
  await expect(f.getByRole("alert")).toContainText("Fechamento desatualizado");
  await expect(f.getByRole("button", { name: "Registrar fechamento preliminar" })).toHaveCount(0);
  await f.screenshot({ path: `/tmp/operacao-${info.project.name}.png` });
});
