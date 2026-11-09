import { randomUUID } from "node:crypto";
import { expect, test } from "@playwright/test";

test("agenda de campo mantém visitas, filtros e recuperação de conexão quando a busca de nomes falha", async ({
  page,
  request,
  context,
}, info) => {
  const login = await request.post("/painel/entrar", {
    data: { site: "casanova", usuario: "admin", senha: "Senha-equipe-ficticia-E2E" },
  });
  expect(login.ok()).toBe(true);
  const sessao = await login.json();
  await page.addInitScript((s) => sessionStorage.setItem("painel-token", JSON.stringify(s)), sessao);
  const headers = { authorization: `Bearer ${sessao.token}` };
  const dia = new Intl.DateTimeFormat("en-CA", {
    timeZone: "America/Cuiaba",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date(Date.now() + 86_400_000));
  const nome = `Visita fictícia de campo ${info.project.name}`;
  const resposta = await request.post("/trpc/imobiliaria.admin.pedidos.criar", {
    headers,
    data: {
      site: "casanova",
      chave: randomUUID(),
      tipo: "visita",
      origem: "painel",
      nome,
      telefone: "(65) 99999-0000",
      consentimentoContato: true,
      visita: { data: dia, periodo: "tarde" },
    },
  });
  expect(resposta.ok()).toBe(true);
  const { id } = (await resposta.json()).result.data;
  await page.route("**/trpc/pessoas.clientes.pesquisar?*", (rota) => rota.abort("failed"));

  await page.goto("/plataforma/captacao?painel=agenda");
  await expect(page.getByRole("heading", { name: "Agenda de ações", exact: true })).toBeVisible();
  const agenda = page.getByRole("region", { name: "Visitas da Casa Nova", exact: true });
  await expect(agenda.getByRole("link", { name: nome, exact: true })).toBeVisible();
  await expect(agenda.getByText("Solicitada · sem horário reservado", { exact: true }).first()).toBeVisible();
  await expect(page.getByRole("link", { name: "Agenda de ações", exact: true })).toHaveAttribute(
    "aria-current",
    "page",
  );
  await page.getByLabel("Dia da ação (Cuiabá)", { exact: true }).fill(dia);
  await expect(page).toHaveURL(new RegExp(`[?&]dia=${dia}(?:&|$)`));
  await expect(agenda.getByRole("link", { name: nome, exact: true })).toBeVisible();
  await page.getByRole("button", { name: "Semana seguinte", exact: true }).click();
  await expect(agenda.getByRole("link", { name: nome, exact: true })).toHaveCount(0);
  await expect(agenda.getByText("Nenhuma visita para a data selecionada.", { exact: true })).toBeVisible();
  await page.getByRole("button", { name: "Próximas datas", exact: true }).click();
  await expect(agenda.getByRole("link", { name: nome, exact: true })).toBeVisible();
  await context.setOffline(true);
  try {
    await expect(
      page.getByText("Sem conexão. Você pode consultar a agenda já carregada nesta aba.", { exact: false }),
    ).toBeVisible();
    await expect(agenda.getByRole("link", { name: nome, exact: true })).toBeVisible();
    const consulta = page.waitForResponse((r) => r.url().includes("imobiliaria.admin.pedidos.listar") && r.ok());
    await context.setOffline(false);
    await consulta;
  } finally {
    await context.setOffline(false);
  }
  await expect(
    page.getByText("Sem conexão. Você pode consultar a agenda já carregada nesta aba.", { exact: false }),
  ).toHaveCount(0);
  await expect(agenda.getByRole("link", { name: nome, exact: true })).toBeVisible();
  expect(await page.evaluate((valor) => JSON.stringify(localStorage).includes(valor), nome)).toBe(false);
  const identidade = await request.get("/painel/sessao", { headers });
  expect(identidade.ok()).toBe(true);
  const responsavelId = (await identidade.json()).usuario.id;
  const formatos = ["computador", "android-smartphone", "android-tablet", "ipad-retrato", "ipad-paisagem", "iphone"];
  const minutos = Math.max(0, formatos.indexOf(info.project.name)) * 10;
  const hora = (m: number) => `14:${String(m).padStart(2, "0")}`;
  const reserva = await request.post("/trpc/imobiliaria.admin.pedidos.agendarVisita", {
    headers,
    data: {
      site: "casanova",
      id,
      responsavelId,
      inicio: `${dia}T${hora(minutos)}:00-04:00`,
      fim: `${dia}T${hora(minutos + 5)}:00-04:00`,
    },
  });
  expect(reserva.ok()).toBe(true);
  await agenda.getByRole("button", { name: "Atualizar visitas", exact: true }).click();
  const compromisso = agenda.getByRole("listitem").filter({ hasText: nome });
  await expect(compromisso).toContainText("Horário reservado pela equipe");
  await expect(compromisso).toContainText(hora(minutos));
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 2)).toBe(true);
  await page.getByRole("heading", { name: "Agenda de ações", exact: true }).scrollIntoViewIfNeeded();
  await page.screenshot({ path: info.outputPath("agenda-campo.png") });
});
