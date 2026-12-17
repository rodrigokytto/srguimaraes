import { randomUUID } from "node:crypto";
import { expect, test } from "@playwright/test";

test("portal mantém edição de cliente e contrato e restaura PDF sem perder histórico", async ({
  page,
  request,
  baseURL,
}) => {
  if (!baseURL || new URL(baseURL).hostname !== "localhost")
    throw new Error("Jornada fictícia exclusiva da instalação local de testes.");
  const chave = randomUUID().slice(0, 8),
    nome = `Cliente manutenção ${chave}`;
  const login = await request.post("/painel/entrar", {
    data: { site: "guimaraes", usuario: "admin", senha: "Senha-equipe-ficticia-E2E" },
  });
  expect(login.ok()).toBeTruthy();
  const headers = { authorization: `Bearer ${(await login.json()).token}`, "x-portal-request": "1" };
  async function admin(caminho: string, data: unknown) {
    const r = await request.post(`/api/gestao-portal${caminho}?site=guimaraes`, { headers, data });
    expect(r.ok(), await r.text()).toBeTruthy();
    return r.json();
  }
  const { cliente } = await admin("/clientes", { nome, login: `manutencao-${chave}`, papel: "locatario" });
  const contrato = await admin("/contratos", {
    clienteId: cliente.id,
    referencia: `LOC-${chave}`,
    titulo: `Contrato ${chave}`,
    inicio: "2026-11-01",
    texto: "Texto original fictício para conferir preservação do histórico.",
  });
  const nomePdf = `documento-${chave}.pdf`;
  await admin("/documentos", {
    clienteId: cliente.id,
    contratoId: contrato.id,
    nome: nomePdf,
    base64: Buffer.from("%PDF-1.4 ficticio").toString("base64"),
  });
  await page.goto("/plataforma/portal-clientes");
  await page.getByLabel("Usuário", { exact: true }).fill("admin");
  await page.getByLabel("Senha", { exact: true }).fill("Senha-equipe-ficticia-E2E");
  await page.getByRole("button", { name: "Entrar", exact: true }).click();
  await expect(page.getByRole("heading", { name: "Portal dos clientes", exact: true })).toBeVisible();
  const abas = page.getByRole("navigation", { name: "Gestão do portal", exact: true });
  await expect(abas).toBeVisible();
  expect(
    await abas
      .getByRole("button")
      .evaluateAll((botoes) =>
        botoes.every(
          (botao) => botao.scrollWidth <= botao.clientWidth + 1 && botao.getBoundingClientRect().height >= 44,
        ),
      ),
    "Cada aba precisa conter seu texto e manter alvo de toque sem sobreposição",
  ).toBe(true);
  await page.getByRole("searchbox", { name: "Buscar cliente por nome ou login", exact: true }).fill(chave);
  await page.getByRole("button", { name: "Editar cliente", exact: true }).click();
  await page.getByLabel("Nome do cliente", { exact: true }).fill(`${nome} corrigido`);
  await page.getByRole("button", { name: "Salvar cliente", exact: true }).click();
  await expect(page.getByRole("heading", { name: `${nome} corrigido`, exact: true })).toBeVisible();
  await page.getByRole("button", { name: "Contratos", exact: true }).click();
  await page.getByRole("searchbox", { name: "Buscar contrato ou documento", exact: true }).fill(chave);
  await page.getByText(`${contrato.referencia} · ${contrato.titulo}`, { exact: true }).click();
  await page.getByRole("button", { name: "Editar contrato", exact: true }).click();
  await page.getByLabel("Título do contrato", { exact: true }).fill(`Contrato ${chave} corrigido`);
  await page.getByRole("button", { name: "Salvar contrato", exact: true }).click();
  await page.getByRole("button", { name: "Ver versões anteriores", exact: true }).click();
  await expect(
    page.getByText("1 versões anteriores preservadas. Exibindo até 10 mais recentes.", { exact: true }),
  ).toBeVisible();
  await page.getByRole("button", { name: "Editar contrato", exact: true }).click();
  await page.getByRole("button", { name: "Cancelar edição", exact: true }).click();
  await expect(page.getByRole("button", { name: "Salvar contrato", exact: true })).toHaveCount(0);
  const artigo = page.getByRole("article").filter({ has: page.getByRole("heading", { name: nomePdf, exact: true }) });
  await artigo.getByRole("button", { name: "Editar nome", exact: true }).click();
  await artigo.getByLabel("Nome do PDF", { exact: true }).fill(`corrigido-${chave}.pdf`);
  await artigo.getByRole("button", { name: "Salvar nome do documento", exact: true }).click();
  const revisado = page
    .getByRole("article")
    .filter({ has: page.getByRole("heading", { name: `corrigido-${chave}.pdf`, exact: true }) });
  await revisado.getByText("Excluir do portal", { exact: true }).click();
  await revisado.getByRole("button", { name: "Confirmar exclusão recuperável", exact: true }).click();
  await expect(revisado).toHaveCount(0);
  await page.getByRole("checkbox", { name: "Mostrar documentos excluídos para restauração", exact: true }).check();
  await revisado.getByRole("button", { name: "Restaurar documento", exact: true }).click();
  await expect(revisado.getByText(/Disponível ao cliente/)).toBeVisible();
  const resumo = await request.get("/api/gestao-portal/resumo?site=guimaraes", { headers });
  expect(resumo.ok()).toBeTruthy();
  const dados = await resumo.json();
  expect(dados.contratos.find((c: { id: string }) => c.id === contrato.id).revisao).toBe(2);
  expect(dados.documentos.find((d: { nome: string }) => d.nome === `corrigido-${chave}.pdf`).arquivado).toBe(false);
});
