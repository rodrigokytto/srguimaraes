import { randomUUID } from "node:crypto";
import { expect, type Page, test } from "@playwright/test";

const _dia = () => new Date().toISOString().slice(0, 10);
const futuro = () => new Date(Date.now() + 7 * 86400000).toISOString().slice(0, 10);
async function entrar(page: Page) {
  await page.goto("/plataforma/negocios");
  await page.getByRole("textbox", { name: "Usuário", exact: true }).fill("admin");
  await page.getByRole("textbox", { name: "Senha", exact: true }).fill("Senha-equipe-ficticia-E2E");
  await page.getByRole("button", { name: "Entrar", exact: true }).click();
  await expect(page.getByRole("heading", { name: "Central de negócios", exact: true })).toBeVisible();
}
async function criar(page: Page, titulo: string, frente: string) {
  await page.getByRole("button", { name: "Registrar oportunidade", exact: true }).click();
  const form = page.getByRole("region", { name: "Registrar oportunidade", exact: true });
  await form.getByLabel("Frente comercial", { exact: true }).selectOption(frente);
  await form.getByLabel("Título da oportunidade", { exact: true }).fill(titulo);
  await form.getByLabel("Cidade", { exact: true }).fill("Tangará da Serra");
  await form.getByLabel("Referência da evidência", { exact: true }).fill("Registro fictício da jornada local");
  await form
    .getByLabel("Descrição e motivo comercial", { exact: true })
    .fill("Oportunidade fictícia para verificar o fluxo completo sem dados reais.");
  await form.getByRole("button", { name: "Salvar sinal de oportunidade", exact: true }).click();
  const card = page.locator("article").filter({ has: page.getByRole("heading", { name: titulo, exact: true }) });
  await expect(card).toHaveCount(1);
  await card.getByRole("button", { name: "Abrir oportunidade", exact: true }).click();
  return page.getByRole("region", { name: "Trabalhar oportunidade", exact: true });
}
async function qualificar(page: Page, nomes: string[]) {
  const editor = page.getByRole("region", { name: "Trabalhar oportunidade", exact: true });
  await editor.getByRole("button", { name: "Qualificar", exact: true }).click();
  for (const nome of nomes)
    await editor.getByLabel(nome, { exact: true }).fill("Conferência fictícia documentada na jornada local.");
  await editor.getByRole("button", { name: "Confirmar qualificação", exact: true }).click();
  await expect(page.getByRole("status").filter({ hasText: "Qualificação conferida" })).toBeVisible();
}
test.afterEach(async ({ page }) => {
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(
    (page.viewportSize()?.width ?? 0) + 2,
  );
});
test("imobiliária: sinal chega a contrato, recebimento, custo e estorno com histórico", async ({ page }, info) => {
  const erros: string[] = [];
  page.on("pageerror", (e) => erros.push(e.message));
  await entrar(page);
  const titulo = `Negócio fictício ${info.project.name} ${randomUUID().slice(0, 8)}`;
  let editor = await criar(page, titulo, "recuperar_carteira");
  await expect(page.getByRole("region", { name: "Próximas ações comerciais", exact: true })).toContainText(titulo);
  await qualificar(page, ["Interesse confirmado", "Oferta disponível"]);
  await editor.getByRole("button", { name: "Preparar proposta", exact: true }).click();
  await editor.getByLabel("Referência da proposta", { exact: true }).fill("Proposta fictícia 001");
  await editor.getByLabel("Validade da proposta", { exact: true }).fill(futuro());
  await editor.getByLabel("Receita própria estimada (R$)", { exact: true }).fill("1000");
  await editor.getByLabel("Custo estimado para realizar o negócio (R$)", { exact: true }).fill("100");
  await editor
    .getByLabel("Evidência da conferência", { exact: true })
    .fill("Proposta fictícia conferida pela equipe local.");
  await editor.getByRole("button", { name: "Registrar proposta", exact: true }).click();
  await expect(page.getByRole("status").filter({ hasText: "Proposta registrada" })).toBeVisible();
  await editor.getByRole("button", { name: "Confirmar contrato", exact: true }).click();
  await editor
    .getByLabel("Referência do contrato", { exact: true })
    .fill(`Contrato fictício ${randomUUID().slice(0, 8)}`);
  await editor
    .getByLabel("Evidência de confirmação do contrato", { exact: true })
    .fill("Documento fictício assinado e conferido localmente.");
  await editor.getByRole("button", { name: "Registrar contrato confirmado", exact: true }).click();
  await expect(page.getByRole("status").filter({ hasText: "Contrato confirmado" })).toBeVisible();
  for (const [tipo, valor] of [
    ["recebimento", "1000"],
    ["custo", "100"],
    ["estorno", "100"],
  ]) {
    await editor.getByRole("button", { name: "Recebimentos e custos", exact: true }).click();
    await editor.getByLabel("Tipo de movimento", { exact: true }).selectOption(tipo!);
    await editor.getByLabel("Valor do movimento (R$)", { exact: true }).fill(valor!);
    if (tipo === "estorno") await editor.getByLabel("Movimento a estornar", { exact: true }).selectOption({ index: 1 });
    await editor
      .getByLabel("Evidência do movimento", { exact: true })
      .fill("Comprovante fictício para a jornada local auditada.");
    await editor.getByRole("button", { name: "Registrar movimento", exact: true }).click();
    await expect(page.getByRole("status").filter({ hasText: "Movimento financeiro registrado" })).toBeVisible();
  }
  await page.reload();
  await expect(page.getByRole("heading", { name: titulo, exact: true })).toBeVisible();
  const card = page.locator("article").filter({ has: page.getByRole("heading", { name: titulo, exact: true }) });
  await card.getByRole("button", { name: "Abrir oportunidade", exact: true }).click();
  editor = page.getByRole("region", { name: "Trabalhar oportunidade", exact: true });
  await editor.getByRole("button", { name: "Recebimentos e custos", exact: true }).click();
  await expect(editor.getByText(/R\$\s*900,00/).first()).toBeVisible();
  await expect(editor.getByText(/R\$\s*800,00/).first()).toBeVisible();
  expect(erros).toEqual([]);
  await page.screenshot({ path: `output/negocios/${info.project.name}-financeiro.png`, fullPage: false });
});
test("construtora: atualiza fontes e confere economia sem lançar receita de venda", async ({ page }, info) => {
  await entrar(page);
  await page.getByLabel("Empresa da oportunidade", { exact: true }).selectOption({ label: "Construtora do grupo" });
  await expect(page.getByRole("button", { name: "Atualizar oportunidades", exact: true })).toBeVisible();
  await page.getByRole("button", { name: "Atualizar oportunidades", exact: true }).click();
  await expect(page.getByRole("status").filter({ hasText: "Atualização concluída" })).toBeVisible();
  const titulo = `Margem fictícia ${info.project.name} ${randomUUID().slice(0, 8)}`;
  const editor = await criar(page, titulo, "margem_obra");
  await qualificar(page, ["Orçamento e viabilidade", "Custos e documentos conferidos"]);
  await editor.getByRole("button", { name: "Conferir economia", exact: true }).click();
  await editor.getByLabel("Custo documentado anterior (R$)", { exact: true }).fill("1000");
  await editor.getByLabel("Custo documentado novo (R$)", { exact: true }).fill("900");
  await editor.getByRole("checkbox").check();
  await editor
    .getByLabel("Documentos comparados e evidência da redução", { exact: true })
    .fill("Documentos fictícios com mesmo escopo, prazo e frete conferidos.");
  await editor.getByRole("button", { name: "Concluir melhoria de custo", exact: true }).click();
  await expect(page.getByRole("status").filter({ hasText: "Comparação de custos conferida" })).toBeVisible();
  await expect(editor.getByText(/Economia de custo declarada pela equipe:/)).toBeVisible();
  await page.screenshot({ path: `output/negocios/${info.project.name}-construtora.png`, fullPage: false });
});
test("terreno: guarda premissas, cenários e diligências sem inventar viabilidade aprovada", async ({ page }, info) => {
  await entrar(page);
  const titulo = `Terreno fictício ${info.project.name} ${randomUUID().slice(0, 8)}`;
  const editor = await criar(page, titulo, "terreno_permuta");
  await editor.getByRole("button", { name: "Estudo de viabilidade", exact: true }).click();
  for (const [rotulo, valor] of [
    ["Área construível considerada (m²)", "100"],
    ["Custo considerado por m² (R$)", "1000"],
    ["Custo do terreno ou contrapartida da permuta (R$)", "20000"],
    ["Projetos e serviços complementares (R$)", "1000"],
    ["Licenças e regularização (R$)", "1000"],
    ["Infraestrutura adicional (R$)", "1000"],
    ["Tributos e comercialização (R$)", "1000"],
    ["Reserva de contingência e demais custos (R$)", "5000"],
    ["Receita bruta estimada do empreendimento (R$)", "150000"],
  ])
    await editor.getByLabel(rotulo!, { exact: true }).fill(valor!);
  await editor
    .getByLabel("Fontes e premissas do estudo", { exact: true })
    .fill("Premissas fictícias para testar aritmética; não é laudo urbanístico.");
  await editor.getByRole("button", { name: "Calcular e guardar estudo", exact: true }).click();
  await expect(page.getByRole("status").filter({ hasText: "Estudo salvo" })).toBeVisible();
  await expect(editor.getByText(/R\$\s*21.000,00/).first()).toBeVisible();
  await editor.getByRole("button", { name: "Qualificar", exact: true }).click();
  for (const nome of [
    "Titularidade conferida",
    "Parâmetros urbanísticos",
    "Condições ambientais",
    "Orçamento e viabilidade",
    "Demanda comprovada",
  ])
    await expect(editor.getByLabel(nome, { exact: true })).toBeVisible();
  await page.screenshot({ path: `output/negocios/${info.project.name}-terreno.png`, fullPage: false });
});
