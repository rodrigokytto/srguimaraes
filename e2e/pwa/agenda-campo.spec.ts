import { randomUUID } from "node:crypto";
import { expect, test } from "@playwright/test";

test("agenda de campo mantém visitas, filtros e recuperação de conexão quando a busca de nomes falha", async ({
  page,
  request,
  context,
}, info) => {
  const login = await request.post("/painel/entrar", {
    data: { site: "guimaraes", usuario: "admin", senha: "Senha-equipe-ficticia-E2E" },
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
      site: "guimaraes",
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

  await page.goto(`/plataforma/captacao?painel=agenda&dia=${dia}`);
  await expect(page.getByRole("heading", { name: "Agenda de ações", exact: true })).toBeVisible();
  const agenda = page.getByRole("region", { name: "Compromissos da agenda", exact: true });
  await expect(agenda.getByRole("link", { name: nome, exact: true })).toBeVisible();
  await expect(agenda.getByText("Solicitada · sem horário reservado", { exact: true }).first()).toBeVisible();
  await expect(page.getByRole("link", { name: "Agenda de ações", exact: true })).toHaveAttribute(
    "aria-current",
    "page",
  );
  await expect(page.getByRole("button", { name: "Semana", exact: true })).toHaveAttribute("aria-pressed", "true");
  await page.getByRole("button", { name: "Mês", exact: true }).click();
  await expect(page.getByRole("region", { name: "Calendário do mês" })).toBeVisible();
  await page
    .getByRole("region", { name: "Calendário do mês" })
    .getByRole("button", {
      name: new RegExp(
        new Intl.DateTimeFormat("pt-BR", {
          timeZone: "UTC",
          weekday: "long",
          day: "numeric",
          month: "long",
          year: "numeric",
        }).format(new Date(`${dia}T12:00:00Z`)),
      ),
    })
    .click();
  await expect(page.getByRole("button", { name: "Dia", exact: true })).toHaveAttribute("aria-pressed", "true");
  await page.getByRole("button", { name: "Semana", exact: true }).click();
  await page.getByLabel("Dia da ação (Cuiabá)", { exact: true }).fill(dia);
  await expect(page).toHaveURL(new RegExp(`[?&]dia=${dia}(?:&|$)`));
  await expect(agenda.getByRole("link", { name: nome, exact: true })).toBeVisible();
  await page.getByRole("button", { name: "Semana seguinte", exact: true }).click();
  await expect(agenda.getByRole("link", { name: nome, exact: true })).toHaveCount(0);
  await expect(agenda.getByText("Nenhum compromisso para este período e filtros.", { exact: true })).toBeVisible();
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
      site: "guimaraes",
      id,
      responsavelId,
      inicio: `${dia}T${hora(minutos)}:00-04:00`,
      fim: `${dia}T${hora(minutos + 5)}:00-04:00`,
    },
  });
  expect(reserva.ok()).toBe(true);
  await page.getByRole("button", { name: "Atualizar agenda", exact: true }).click();
  const compromisso = agenda.getByRole("listitem").filter({ hasText: nome });
  await expect(compromisso).toContainText("Horário reservado pela equipe");
  await expect(compromisso).toContainText(hora(minutos));
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 2)).toBe(true);
  const baixar = page.waitForEvent("download");
  await page.getByRole("button", { name: "Exportar calendário (.ics)" }).click();
  const arquivo = await baixar;
  const calendario = await (await import("node:fs/promises")).readFile(await arquivo.path(), "utf8");
  expect(calendario).toContain("SUMMARY:Visita imobiliária reservada");
  expect(calendario).toContain("DTEND:");
  expect(calendario).not.toContain(nome);
  const modoSemana = page.getByRole("button", { name: "Semana", exact: true });
  await modoSemana.click();
  if (info.project.name === "computador") await modoSemana.hover();
  await expect(modoSemana).toHaveCSS("background-color", "rgb(25, 93, 73)");
  await page.getByRole("heading", { name: "Agenda de ações", exact: true }).scrollIntoViewIfNeeded();
  await page.screenshot({ path: info.outputPath("agenda-campo.png") });
  await page.getByLabel("Dia da ação (Cuiabá)", { exact: true }).fill(dia);
  await page.getByRole("link", { name: "Registrar visita", exact: true }).click();
  await expect(page.getByRole("combobox", { name: "Tipo", exact: true })).toHaveValue("visita");
  await expect(page.getByLabel("Dia solicitado")).toHaveValue(dia);
});

test("agenda pessoal e visão de proprietários respeitam o responsável também na API", async ({
  browser,
  request,
}, info) => {
  test.skip(info.project.name !== "android-smartphone", "a regra de acesso é a mesma nos demais aparelhos");
  const entrar = async (usuario: string, senha: string) => {
    const resposta = await request.post("/painel/entrar", { data: { site: "guimaraes", usuario, senha } });
    expect(resposta.ok()).toBe(true);
    return resposta.json();
  };
  const admin = await entrar("admin", "Senha-equipe-ficticia-E2E");
  const headers = { authorization: `Bearer ${admin.token}` };
  async function conta(perfil: "operacao" | "proprietario_agenda") {
    const login = `agenda-${randomUUID()}`;
    const senha = `Teste-ficticio-${randomUUID()}`;
    const resposta = await request.post("/painel/usuarios", {
      headers,
      data: { login, senha, perfil, nome: `Usuário fictício ${perfil}` },
    });
    expect(resposta.ok()).toBe(true);
    return { id: (await resposta.json()).id as string, sessao: await entrar(login, senha) };
  }
  const primeiro = await conta("operacao");
  const segundo = await conta("operacao");
  const proprietario = await conta("proprietario_agenda");
  const nomes = [
    "Visita fictícia da minha agenda",
    "Visita fictícia de outro corretor",
    "Visita fictícia sem responsável",
  ];
  const data = new Intl.DateTimeFormat("en-CA", {
    timeZone: "America/Cuiaba",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date(Date.now() + 86_400_000));
  for (const [i, responsavelId] of [primeiro.id, segundo.id, null].entries()) {
    const resposta = await request.post("/trpc/imobiliaria.admin.pedidos.criar", {
      headers,
      data: {
        site: "guimaraes",
        chave: randomUUID(),
        tipo: "visita",
        origem: "painel",
        nome: nomes[i],
        telefone: "(65) 99999-0000",
        consentimentoContato: true,
        visita: { data, periodo: "tarde" },
        responsavelId,
      },
    });
    expect(resposta.ok()).toBe(true);
  }
  const filtro = encodeURIComponent(JSON.stringify({ site: "guimaraes", agenda: true, somenteMinhas: false }));
  const operador = { authorization: `Bearer ${primeiro.sessao.token}` };
  const lista = await request.get(`/trpc/imobiliaria.admin.pedidos.listar?input=${filtro}`, { headers: operador });
  expect(lista.ok()).toBe(true);
  expect((await lista.json()).result.data.map((item: { nome: string }) => item.nome)).toEqual([nomes[0]]);
  expect((await request.get("/painel/equipe?agenda=1", { headers: operador })).status()).toBe(403);
  expect(
    (
      await request.get("/painel/usuarios", { headers: { authorization: `Bearer ${proprietario.sessao.token}` } })
    ).status(),
  ).toBe(403);

  for (const [sessao, equipe] of [
    [primeiro.sessao, false],
    [proprietario.sessao, true],
    [admin, true],
  ] as const) {
    const contexto = await browser.newContext({
      viewport: { width: 412, height: 915 },
      isMobile: true,
      hasTouch: true,
    });
    try {
      const tela = await contexto.newPage();
      await tela.addInitScript((s) => sessionStorage.setItem("painel-token", JSON.stringify(s)), sessao);
      await tela.goto("/plataforma/captacao?painel=agenda&calendario=lista");
      const visitas = tela.getByRole("region", { name: "Compromissos da agenda", exact: true });
      await expect(visitas.getByRole("link", { name: nomes[0], exact: true })).toBeVisible();
      if (equipe) {
        await tela.getByText("Filtros da agenda", { exact: false }).click();
        await expect(visitas.getByRole("link", { name: nomes[1], exact: true })).toBeVisible();
        await expect(visitas.getByRole("link", { name: nomes[2], exact: true })).toBeVisible();
        await tela.getByLabel("Responsável da agenda").selectOption(segundo.id);
        await expect(visitas.getByRole("link", { name: nomes[0], exact: true })).toHaveCount(0);
        await expect(visitas.getByRole("link", { name: nomes[1], exact: true })).toBeVisible();
        await tela.getByLabel("Visão da agenda").selectOption("minha");
        await expect(visitas.getByRole("link", { name: nomes[0], exact: true })).toHaveCount(0);
        await tela.goto("/plataforma/agenda");
        await tela.getByRole("button", { name: "Visitas do CRM", exact: true }).click();
        await expect(tela.getByRole("heading", { name: nomes[1], exact: true })).toBeVisible();
        await tela.goto("/painel/agenda");
        await expect(tela.getByRole("heading", { name: nomes[1], exact: true })).toBeVisible();
      } else {
        await expect(tela.getByLabel("Visão da agenda")).toHaveCount(0);
        await expect(tela.getByLabel("Responsável da agenda")).toHaveCount(0);
        await expect(visitas.getByRole("link", { name: nomes[1], exact: true })).toHaveCount(0);
        await expect(visitas.getByRole("link", { name: nomes[2], exact: true })).toHaveCount(0);
        await tela.goto("/plataforma/agenda");
        await tela.getByRole("button", { name: "Visitas do CRM", exact: true }).click();
        await expect(tela.getByRole("heading", { name: nomes[0], exact: true })).toBeVisible();
        await expect(tela.getByRole("heading", { name: nomes[1], exact: true })).toHaveCount(0);
      }
    } finally {
      await contexto.close();
    }
  }
});
