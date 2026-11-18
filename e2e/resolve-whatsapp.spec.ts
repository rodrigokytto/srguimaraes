import { expect, test } from "@playwright/test";

test.use({ serviceWorkers: "block" });
const id = "00000000-0000-4000-8000-000000000031";
const conversa = {
  id,
  empresa: "resolve",
  clienteNome: "Cliente de Teste Resolve",
  telefone: "+5565000000001",
  status: "humano",
  responsavelId: "atendente-ficticio",
  isMine: true,
  naoLidas: 0,
  horarioUltimaMensagem: "2026-11-18T16:00:00.000Z",
  mensagens: [
    {
      id: "mensagem-ficticia",
      remetente: "equipe",
      texto: "Lembrete registrado no histórico",
      horario: "12:00",
      statusEnvio: "enviado",
    },
  ],
};

test.beforeEach(async ({ page, request, baseURL }) => {
  if (!baseURL || new URL(baseURL).hostname !== "localhost") throw Error("Ensaio exclusivo do servidor local.");
  const login = await request.post("/painel/entrar", {
    data: { site: "casanova", usuario: "admin", senha: "Senha-equipe-ficticia-E2E" },
  });
  expect(login.ok()).toBe(true);
  await page.addInitScript(
    (sessao) => sessionStorage.setItem("painel-token", JSON.stringify(sessao)),
    await login.json(),
  );
  await page.route("**/api/erp/resolve/atendimento/**", async (route) => {
    const url = new URL(route.request().url());
    if (route.request().method() !== "GET")
      return route.fulfill({ status: 503, json: { ok: false, erro: "Nenhum envio real neste ensaio" } });
    return route.fulfill({
      json: url.pathname.endsWith(`/conversas/${id}`)
        ? { ok: true, conversa, mensagens: conversa.mensagens, envios: [] }
        : { ok: true, empresa: "resolve", conversas: [conversa] },
    });
  });
});

test("fila Resolve abre atendimento interno e apresenta histórico confirmado", async ({ page }) => {
  await page.goto(`/plataforma/whatsapp-fila?empresa=resolve&conversaId=${id}`);
  await expect(page.getByRole("heading", { name: "Fila de Atendimento WhatsApp · Resolve Casa Nova" })).toBeVisible();
  const drawer = page.getByRole("dialog").first();
  await expect(drawer).toBeVisible();
  await expect(drawer.getByText("Lembrete registrado no histórico", { exact: true })).toBeVisible();
  await expect(drawer.getByText("Enviado ao WhatsApp", { exact: true })).toBeVisible();
  await expect(drawer.getByRole("button", { name: /Cadastro/ })).toBeHidden();
  expect(new URL(page.url()).origin).toBe("http://localhost:4193");
  expect(new URL(page.url()).searchParams.has("phone")).toBe(false);
});

test("falha de envio fica visível, preserva o texto e repete a chave sem novo disparo cego", async ({ page }) => {
  const chaves: string[] = [];
  await page.route(`**/api/erp/resolve/atendimento/conversas/${id}/enviar`, async (route) => {
    chaves.push(route.request().postDataJSON().chave);
    await route.fulfill({
      status: 502,
      json: { sucesso: false, erro: "Resultado incerto: concilie antes de reenviar." },
    });
  });
  await page.goto(`/plataforma/whatsapp-fila?empresa=resolve&conversaId=${id}`);
  const composer = page.getByPlaceholder("Digite sua resposta manual para enviar no WhatsApp oficial do cliente...");
  await expect(composer).toBeVisible();
  await composer.fill("Mensagem fictícia ainda não confirmada");
  const enviar = page.locator(".wa-drawer-conteudo footer button.primary");
  await enviar.click();
  await expect(page.getByRole("alert")).toContainText("Resultado incerto");
  await expect(composer).toHaveValue("Mensagem fictícia ainda não confirmada");
  await enviar.click();
  await expect.poll(() => chaves.length).toBe(2);
  expect(chaves[0]).toBe(chaves[1]);
  expect(chaves[0]).toBeTruthy();
  await expect(
    page.locator(".wa-balao").getByText("Mensagem fictícia ainda não confirmada", { exact: true }),
  ).toHaveCount(0);
});

test("fila indisponível mostra bloqueio de configuração em vez de sucesso ou lista fictícia", async ({ page }) => {
  await page.route("**/api/erp/resolve/atendimento/conversas?**", (route) =>
    route.fulfill({
      status: 503,
      json: { ok: false, erro: "Canal WhatsApp oficial da Resolve não configurado." },
    }),
  );
  await page.goto("/plataforma/whatsapp-fila?empresa=resolve");
  await expect(page.getByRole("alert")).toContainText("Resolve não configurado");
  await expect(page.locator(".wa-trex-card")).toHaveCount(0);
});
