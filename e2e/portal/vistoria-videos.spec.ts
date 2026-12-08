import { randomUUID } from "node:crypto";
import { expect, test } from "@playwright/test";

const VIDEO =
  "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";
test.use({ serviceWorkers: "block" });
test("vídeos de vistoria completos e por ambiente entre cliente e corretor", async ({ page, request, baseURL }) => {
  test.setTimeout(120000);
  if (!baseURL || new URL(baseURL).hostname !== "localhost") throw Error("Somente teste local.");
  const login = `video-${randomUUID().slice(0, 8)}`;
  const senha = "Senha-ficticia-video-E2E";
  const equipe = await request.post("/painel/entrar", {
    data: { site: "casanova", usuario: "admin", senha: "Senha-equipe-ficticia-E2E" },
  });
  expect(equipe.ok()).toBeTruthy();
  const sessao = await equipe.json();
  const headers = { authorization: `Bearer ${sessao.token}`, "x-portal-request": "1" };
  const c = await request.post("/api/gestao-portal/clientes?site=casanova", {
    headers,
    data: { nome: "Cliente fictício vídeo", login, papel: "locatario" },
  });
  const cliente = await c.json();
  const contrato = await request.post("/api/gestao-portal/contratos?site=casanova", {
    headers,
    data: {
      clienteId: cliente.cliente.id,
      referencia: login,
      titulo: "Vistoria fictícia",
      inicio: "2026-01-01",
      fim: "2027-12-31",
      texto: "Contrato fictício de teste de vídeos.",
    },
  });
  expect(contrato.ok()).toBeTruthy();
  const ativar = await request.post("/api/cliente/ativar", {
    headers: { "x-portal-request": "1" },
    data: { site: "casanova", codigo: cliente.codigo, senha },
  });
  expect(ativar.ok()).toBeTruthy();
  const entrar = await request.post("/api/cliente/entrar", {
    headers: { "x-portal-request": "1" },
    data: { site: "casanova", login, senha },
  });
  expect(entrar.ok()).toBeTruthy();
  const token = (await entrar.json()).token;
  const nova = await request.post("/api/cliente/vistorias/iniciar", {
    headers: { authorization: `Bearer ${token}`, "x-portal-request": "1" },
    data: { contratoId: (await contrato.json()).id, tipoVistoria: "entrada", imovelCodigo: login },
  });
  expect(nova.ok(), await nova.text()).toBeTruthy();
  const vistoriaId = (await nova.json()).vistoria.id;
  await page.addInitScript(
    ({ token, sessao }) => {
      localStorage.setItem("nossacasa_cliente_token", token);
      sessionStorage.setItem("painel-token", JSON.stringify(sessao));
    },
    { token, sessao },
  );
  await page.goto("/cliente?aba=vistorias");
  const painel = page.locator(`[data-vistoria-id="${vistoriaId}"]`);
  await expect(painel.getByLabel("Tipo de registro")).toBeVisible();
  async function anexar(titulo: string) {
    await painel.getByLabel("Título do vídeo").fill(titulo);
    await painel
      .getByLabel("Observações detalhadas")
      .fill("Condição registrada em vídeo fictício. Conferir pintura, piso e funcionamento.");
    await painel
      .getByLabel("Ou escolher vídeo da galeria")
      .setInputFiles({ name: "vistoria.mp4", mimeType: "video/mp4", buffer: Buffer.from(VIDEO, "base64") });
    await painel.getByRole("button", { name: "Salvar vídeo na vistoria", exact: true }).click();
    await expect(painel.getByRole("heading", { name: titulo, exact: true })).toBeVisible();
  }
  await anexar("Percurso completo do cliente");
  await painel.getByRole("button", { name: "Reproduzir: Percurso completo do cliente", exact: true }).click();
  await expect(painel.locator("video")).toBeVisible();
  await expect
    .poll(() => painel.locator("video").evaluate((v: HTMLVideoElement) => v.readyState))
    .toBeGreaterThanOrEqual(1);
  await page.goto(`/plataforma/vistorias?imovel=${login}`);
  await expect(painel.getByRole("heading", { name: "Percurso completo do cliente" })).toBeVisible();
  await painel.getByLabel("Tipo de registro").selectOption("parte");
  await painel.getByLabel("Ambiente", { exact: true }).selectOption({ index: 1 });
  await painel.getByLabel("Item inspecionado").selectOption("piso");
  await anexar("Detalhe do piso pelo corretor");
  await page.goto("/cliente?aba=vistorias");
  await expect(painel.getByRole("heading", { name: "Detalhe do piso pelo corretor" })).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 2)).toBe(true);
});
