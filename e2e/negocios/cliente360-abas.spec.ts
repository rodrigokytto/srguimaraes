import { randomUUID } from "node:crypto";
import { expect, test } from "@playwright/test";
import { confirmarLocalColeta, imagemDocumentoFicticio, permitirColetaFicticia } from "../fixtures/coleta";

test.describe("Consulta cadastral sem acesso comercial", () => {
  // Este cenário altera a resposta de permissão: o Service Worker não pode interceptar a fixture.
  // A jornada PWA com Service Worker ativo permanece no runner dedicado.
  test.use({ serviceWorkers: "block" });

  test("visão geral preserva vínculo e consentimento da ótica sem exigir acesso ao CRM", async ({ page, request }) => {
    const login = await request.post("/painel/entrar", {
      data: { site: "guimaraes", usuario: "admin", senha: "Senha-equipe-ficticia-E2E" },
    });
    const sessao = await login.json();
    const cadastro = await request.post("/trpc/pessoas.clientes.identificar", {
      headers: { authorization: `Bearer ${sessao.token}` },
      data: {
        empresaId: randomUUID(),
        empresaTipo: "otica",
        empresaNome: "Ótica Fictícia Homologação",
        sistema: "pdv_ficticio",
        idExterno: randomUUID(),
        nome: "Pessoa Fictícia Ótica",
        vinculos: ["cliente_otica"],
        consentimentos: [{ finalidade: "marketing_proprio", situacao: "concedido", canal: "presencial" }],
      },
    });
    expect(cadastro.ok()).toBe(true);
    const { pessoaId, registroId } = (await cadastro.json()).result.data;
    const imobiliaria = await request.post("/trpc/pessoas.clientes.identificar", {
      headers: { authorization: `Bearer ${sessao.token}` },
      data: {
        empresaId: randomUUID(),
        empresaTipo: "imobiliaria",
        empresaNome: "Imobiliária Fictícia Homologação",
        sistema: "crm_ficticio",
        idExterno: randomUUID(),
        nome: "Pessoa Fictícia Ótica",
      },
    });
    expect(imobiliaria.ok()).toBe(true);
    const uniao = await request.post("/trpc/pessoas.clientes.julgar", {
      headers: { authorization: `Bearer ${sessao.token}` },
      data: {
        registroA: registroId,
        registroB: (await imobiliaria.json()).result.data.registroId,
        decisao: "mesma",
        motivo: "Identidade confirmada apenas neste cenário fictício local",
      },
    });
    expect(uniao.ok()).toBe(true);
    await page.addInitScript(
      ({ token, expiraEm }) => sessionStorage.setItem("painel-token", JSON.stringify({ token, expiraEm })),
      sessao,
    );
    await page.route("**/trpc/**", async (route) => {
      const rotas = new URL(route.request().url()).pathname.slice("/trpc/".length).split(",");
      if (!rotas.includes("pessoas.clientes.resumo")) return route.continue();
      const resposta = await route.fetch();
      const corpo = await resposta.json();
      const respostas = Array.isArray(corpo) ? corpo : [corpo];
      const resumos = respostas.filter((r) => r.result?.data?.podeConsentimento !== undefined);
      expect(resumos.length).toBeGreaterThan(0);
      for (const resumo of resumos) resumo.result.data.podeConsultarCrm = false;
      await route.fulfill({ response: resposta, json: corpo });
    });
    const consultasCrm: string[] = [];
    page.on("request", (r) => {
      if (r.url().includes("crm.fichas.empresasAtendimento")) consultasCrm.push(r.method());
    });
    await page.goto(`/plataforma/cliente-360/${pessoaId}`);
    const visaoGeral = page.getByRole("tab", { name: "Visão geral", exact: true });
    await expect(visaoGeral).toHaveAttribute("aria-selected", "true", { timeout: 15_000 });
    const vinculos = page
      .locator("article")
      .filter({ has: page.getByRole("heading", { name: "Empresas e vínculos", exact: true }) });
    await expect(vinculos.getByText(/Cliente da ótica em Ótica Fictícia Homologação/)).toBeVisible();
    const consentimento = page.getByRole("row").filter({ hasText: "Ótica Fictícia Homologação" });
    await expect(consentimento).toContainText("Ofertas da própria empresa");
    await expect(consentimento).toContainText("Concedido");
    await expect(consentimento.getByRole("button", { name: "Revogar", exact: true })).toBeVisible();
    await expect(page.getByRole("heading", { name: "Atendimento no CRM", exact: true })).toHaveCount(0);
    await expect(page.getByRole("tab", { name: "Ficha e oportunidades", exact: true })).toHaveCount(0);
    await page.goto(`/plataforma/cliente-360/${pessoaId}?aba=ficha`);
    await expect(visaoGeral).toHaveAttribute("aria-selected", "true", { timeout: 15_000 });
    await expect(consentimento).toBeVisible();
    expect(consultasCrm).toEqual([]);
  });
});

test("abas do cliente: seleção e texto livre, histórico persistido e anexos por ficha", async ({
  page,
  request,
}, info) => {
  const login = await request.post("/painel/entrar", {
    data: { site: "guimaraes", usuario: "admin", senha: "Senha-equipe-ficticia-E2E" },
  });
  const sessao = await login.json();
  await page.addInitScript(
    ({ token, expiraEm }) => sessionStorage.setItem("painel-token", JSON.stringify({ token, expiraEm })),
    sessao,
  );
  await permitirColetaFicticia(page);
  await page.goto("/plataforma/cliente-360");
  await page.getByRole("button", { name: "Cadastrar cliente / interessado", exact: true }).click();
  await page.getByLabel("Nome do cliente", { exact: true }).fill(`Pessoa fictícia abas ${randomUUID().slice(0, 6)}`);
  await page.getByLabel("E-mail do cliente", { exact: true }).fill(`abas-${randomUUID()}@example.invalid`);
  await page.getByRole("button", { name: "Salvar cliente e abrir ficha 360" }).click();
  await expect(page).toHaveURL(/cliente-360\/[0-9a-f-]{36}$/);
  await page.getByRole("tab", { name: "Anexos", exact: true }).click();
  await expect(
    page.getByText(
      "Crie uma demanda ou captação em Ficha e oportunidades para vincular os documentos ao atendimento correto.",
    ),
  ).toBeVisible();
  await page.getByRole("tab", { name: "Ficha e oportunidades", exact: true }).click();
  await expect(page.getByRole("heading", { name: "Ficha e oportunidades do cliente", exact: true })).toBeVisible();
  const empresa = page.getByRole("combobox", { name: "Empresa do atendimento", exact: true });
  const empresaId = await empresa.inputValue();
  await empresa.selectOption(empresaId);
  await expect(page).toHaveURL(new RegExp(`empresa=${empresaId}`));
  await page.getByRole("button", { name: "Nova demanda ou captação" }).click();
  await page.getByLabel("Sugestões para Cidade", { exact: true }).selectOption({ label: "Tangará da Serra" });
  await page.getByLabel("Cidade", { exact: true }).fill("Cidade digitada fictícia");
  const bairros = page.getByLabel("Bairros aceitos (separados por vírgula)", { exact: true });
  await bairros.pressSequentially("Bairro A, Bairro B");
  await expect(bairros).toHaveValue("Bairro A, Bairro B");
  await page.getByRole("combobox", { name: "Objetivo", exact: true }).selectOption("vender");
  await page.getByLabel("Sugestões para Estado civil", { exact: true }).selectOption("Casado(a)");
  await page.getByLabel("Estado civil", { exact: true }).fill("Informação revisada pela equipe");
  await page.getByLabel("À vista", { exact: true }).check();
  await page.getByLabel("Próxima ação", { exact: true }).fill("Conferir documentação fictícia");
  await page.getByRole("button", { name: "Salvar ficha revisada" }).click();
  await expect(page.getByRole("heading", { name: /Vender imóvel ·/ })).toBeVisible();
  await page.getByRole("tab", { name: "Histórico", exact: true }).click();
  await page.getByLabel("Resumo da conversa").fill("Anotação fictícia para testar histórico persistido.");
  page.once("dialog", (dialog) => dialog.dismiss());
  await page.getByRole("tab", { name: "Anexos", exact: true }).click();
  await expect(page.getByRole("tab", { name: "Histórico", exact: true })).toHaveAttribute("aria-selected", "true");
  await expect(page.getByLabel("Resumo da conversa")).toHaveValue(
    "Anotação fictícia para testar histórico persistido.",
  );
  await page.getByRole("button", { name: "Registrar atendimento", exact: true }).click();
  await expect(page.getByText("Anotação fictícia para testar histórico persistido.", { exact: true })).toBeVisible();
  await page.getByText(/Revisões da ficha · Vender imóvel/).click();
  await expect(page.getByText(/Conferir documentação fictícia/)).toBeVisible();
  await expect(page).toHaveURL(/aba=historico/);
  await page.reload();
  await expect(page.getByRole("tab", { name: "Histórico", exact: true })).toHaveAttribute("aria-selected", "true");
  await expect(page.getByText("Anotação fictícia para testar histórico persistido.", { exact: true })).toBeVisible();
  await page.screenshot({ path: `test-results/cliente360-historico-${info.project.name}.png`, fullPage: true });
  await page.getByRole("tab", { name: "Anexos", exact: true }).click();
  await expect(page.getByRole("combobox", { name: "Empresa do atendimento", exact: true })).toHaveValue(empresaId);
  await expect(page.getByLabel("Ficha dos anexos")).toHaveValue(/.+/);
  // O runner de produção local não possui bucket; o runner de negócios testa o envio completo.
  if (info.project.name.startsWith("prd-")) {
    await expect(page.getByText("Armazenamento privado ainda não disponível nesta instalação.")).toBeVisible();
    await expect(page.getByRole("combobox", { name: "Tipo de documento", exact: true })).toHaveCount(0);
    await expect(page.getByLabel("Anexar original (JPEG, PNG ou PDF; até 8 MB)", { exact: true })).toHaveCount(0);
    await page.reload();
    await expect(page.getByRole("tab", { name: "Anexos", exact: true })).toHaveAttribute("aria-selected", "true");
    await expect(page.getByText("Armazenamento privado ainda não disponível nesta instalação.")).toBeVisible();
  } else {
    await expect(page.getByText("Nenhum original anexado.")).toBeVisible();
    await page.getByRole("combobox", { name: "Tipo de documento", exact: true }).selectOption("contrato");
    await confirmarLocalColeta(page);
    await page.getByLabel("Anexar original (JPEG, PNG ou PDF; até 8 MB)", { exact: true }).setInputFiles({
      name: "contrato-ficticio-abas.png",
      mimeType: "image/png",
      buffer: await imagemDocumentoFicticio(page),
    });
    await expect(page.getByRole("listitem").filter({ hasText: "contrato-ficticio-abas.png" })).toBeVisible();
    await page.reload();
    await expect(page.getByRole("tab", { name: "Anexos", exact: true })).toHaveAttribute("aria-selected", "true");
    await expect(page.getByRole("listitem").filter({ hasText: "contrato-ficticio-abas.png" })).toBeVisible();
  }
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1)).toBeTruthy();
  const abaAnexos = await page.getByRole("tab", { name: "Anexos", exact: true }).boundingBox();
  expect(abaAnexos!.x).toBeGreaterThanOrEqual(0);
  expect(abaAnexos!.x + abaAnexos!.width).toBeLessThanOrEqual(page.viewportSize()!.width);
  await page.screenshot({ path: `test-results/cliente360-anexos-${info.project.name}.png`, fullPage: true });
});

test("perfil importado permite inclusão explícita no CRM sem expor marcas de origem", async ({ page, request }) => {
  const login = await request.post("/painel/entrar", {
    data: { site: "guimaraes", usuario: "admin", senha: "Senha-equipe-ficticia-E2E" },
  });
  const sessao = await login.json();
  const cadastro = await request.post("/trpc/pessoas.clientes.identificar", {
    headers: { authorization: `Bearer ${sessao.token}` },
    data: {
      empresaId: randomUUID(),
      empresaTipo: "outra",
      empresaNome: "Empresa Fictícia (NossaGente)",
      sistema: "nossagente",
      idExterno: randomUUID(),
      nome: "Perfil importado fictício",
      consentimentos: [],
    },
  });
  expect(cadastro.ok()).toBe(true);
  const pessoaId = (await cadastro.json()).result.data.pessoaId;
  await page.addInitScript(
    ({ token, expiraEm }) => sessionStorage.setItem("painel-token", JSON.stringify({ token, expiraEm })),
    sessao,
  );
  await page.goto(`/plataforma/cliente-360/${pessoaId}?aba=ficha`);
  await expect(
    page.getByRole("heading", { name: "Este cadastro ainda não tem atendimento imobiliário" }),
  ).toBeVisible();
  await expect(page.getByRole("combobox", { name: "Empresa do atendimento" })).toHaveCount(0);
  await page.getByRole("link", { name: "Conferir cadastro e autorizações" }).click();
  await expect(page.getByRole("tab", { name: "Visão geral", exact: true })).toHaveAttribute("aria-selected", "true");
  await page.getByRole("tab", { name: "Visão geral", exact: true }).focus();
  await page.keyboard.press("End");
  await expect(page.getByRole("tab", { name: "Revisões cadastrais", exact: true })).toBeFocused();
  await page.keyboard.press("Home");
  await expect(page.getByRole("tab", { name: "Visão geral", exact: true })).toBeFocused();
  await page.getByRole("tab", { name: "Histórico", exact: true }).click();
  await page.getByRole("tab", { name: "Visão geral", exact: true }).click();
  await expect(page.getByText(/Empresa Fictícia|NossaGente|nossagente/)).toHaveCount(0);
  for (const nome of ["Linha do tempo", "Revisões cadastrais", "Histórico"]) {
    await page.getByRole("tab", { name: new RegExp(nome) }).click();
    await expect(page.getByRole("tab", { name: new RegExp(nome) })).toHaveAttribute("aria-selected", "true");
    await expect(page.getByText(/Empresa Fictícia|NossaGente|nossagente/)).toHaveCount(0);
  }
  await page.getByRole("tab", { name: "Visão geral", exact: true }).click();
  await expect(page.getByRole("tab", { name: "Visão geral", exact: true })).toHaveAttribute("aria-selected", "true");
  await page
    .getByRole("tabpanel", { name: "Visão geral" })
    .getByLabel("Motivo e contexto da solicitação")
    .fill("Cliente solicitou atendimento presencial para compra.");
  await expect(page.getByLabel("Motivo e contexto da solicitação")).toHaveValue(
    "Cliente solicitou atendimento presencial para compra.",
  );
  await page.getByLabel("Confirmo que o cliente solicitou este atendimento.").check();
  await page.getByRole("button", { name: "Incluir no CRM", exact: true }).click();
  await page.getByRole("link", { name: "Abrir CRM e registrar ação" }).click();
  await expect(page.getByRole("button", { name: "Nova demanda ou captação" })).toBeVisible();
  await expect(page).toHaveURL(new RegExp(pessoaId));
  await page.reload();
  await expect(page.getByRole("button", { name: "Nova demanda ou captação" })).toBeVisible();
  await page.screenshot({ path: "test-results/crm-inclusao.png", fullPage: true });
});
