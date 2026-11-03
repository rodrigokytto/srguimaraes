import { expect, test } from "@playwright/test";
import { confirmarLocalColeta, imagemDocumentoFicticio, permitirColetaFicticia } from "../fixtures/coleta";

test("fichas de venda e locação completam modelo, geram minuta e isolam anexos", async ({
  page,
  request,
  browserName,
}, info) => {
  const login = await request.post("/painel/entrar", {
    data: { site: "casanova", usuario: "admin", senha: "Senha-equipe-ficticia-E2E" },
  });
  expect(login.ok()).toBe(true);
  const sessao = await login.json();
  const ambienteResposta = await request.get("/painel/ambiente", {
    headers: { authorization: `Bearer ${sessao.token}` },
  });
  const documentosHabilitados = (await ambienteResposta.json()).modulos.includes("documentos");
  await page.addInitScript(
    ({ token, expiraEm }) => sessionStorage.setItem("painel-token", JSON.stringify({ token, expiraEm })),
    sessao,
  );
  await permitirColetaFicticia(page);
  await page.goto("/plataforma/cliente-360");
  await page.getByRole("button", { name: "Cadastrar cliente / interessado", exact: true }).click();
  const empresa = page.getByRole("combobox", { name: "Empresa", exact: true });
  await empresa.selectOption({
    label: (await empresa.locator("option").allTextContents()).find((x) => /Casa Nova/.test(x))!,
  });
  const nome = `Pessoa fictícia captação ${info.project.name}`;
  await page.getByLabel("Nome do cliente", { exact: true }).fill(nome);
  await page.getByRole("button", { name: "Salvar cliente e abrir ficha 360" }).click();
  for (const objetivo of ["locar", "vender"]) {
    await page.getByRole("button", { name: "Nova demanda ou captação", exact: true }).click();
    await page.getByRole("combobox", { name: "Objetivo", exact: true }).selectOption(objetivo);
    await page.getByRole("button", { name: "Preencher dados disponíveis do cadastro 360" }).click();
    await expect(page.getByLabel("Nome do proprietário", { exact: true })).toHaveValue(nome);
    await page.getByLabel("CPF informado", { exact: true }).fill("00000000000");
    await page.getByLabel("RG informado", { exact: true }).fill("Identificação fictícia");
    await page.getByLabel("Bairro do proprietário", { exact: true }).fill("Bairro residencial fictício");
    await page
      .getByLabel("Referência da residência do proprietário", { exact: true })
      .fill("Referência residencial fictícia");
    await page.getByLabel("Endereço privado do imóvel", { exact: true }).fill("Endereço fictício, Tangará da Serra");
    await page.getByLabel("Valor pretendido (R$)", { exact: true }).fill(objetivo === "locar" ? "1500" : "300000");
    await page.getByText("Remuneração e autorização", { exact: true }).click();
    await page.getByRole("button", { name: "Aplicar dados do modelo Casa Nova para revisão", exact: true }).click();
    await expect(
      page.getByRole("textbox", { name: "Qualificação da intermediadora para a autorização", exact: true }),
    ).toHaveValue(/RAYANNA/);
    await expect(
      page.getByRole("textbox", { name: "Cláusula de tratamento de dados revisada", exact: true }),
    ).toHaveValue(/180 dias/);
    await expect(
      page.getByLabel("Conferi a intermediadora, as comissões e o texto da autorização para esta captação", {
        exact: true,
      }),
    ).not.toBeChecked();
    if (objetivo === "locar") {
      await page.getByLabel("Remuneração do primeiro aluguel (%)", { exact: true }).fill("100");
      await page.getByLabel("Administração mensal (%)", { exact: true }).fill("10");
      await page.getByLabel("Renovação contratual (%)", { exact: true }).fill("5");
    } else {
      await page.getByLabel("Comissão de venda acordada (%)", { exact: true }).fill("5");
      await page.getByRole("checkbox", { name: "À vista", exact: true }).check();
    }
    await page
      .getByRole("textbox", { name: "Qualificação da intermediadora para a autorização", exact: true })
      .fill("Empresa fictícia para homologação local");
    await page
      .getByRole("textbox", { name: "Cláusula de tratamento de dados revisada", exact: true })
      .fill("Cláusula fictícia para testar o preenchimento, sem efeito jurídico.");
    await page
      .getByLabel("Conferi a intermediadora, as comissões e o texto da autorização para esta captação", { exact: true })
      .check();
    await page
      .getByRole("textbox", { name: "Qualificação da intermediadora para a autorização", exact: true })
      .fill("Empresa fictícia revisada para homologação local");
    const revisao = page.getByRole("checkbox", {
      name: "Conferi a intermediadora, as comissões e o texto da autorização para esta captação",
      exact: true,
    });
    await expect(revisao).not.toBeChecked();
    await revisao.check();
    await page.getByRole("button", { name: "Preencher ficha por etapas", exact: true }).click();
    await expect(page.getByLabel("Bairro do proprietário", { exact: true })).not.toBeVisible();
    await page.getByRole("button", { name: /\d+\. Qualificação e condições do modelo de captação/ }).click();
    await expect(page.getByLabel("Bairro do proprietário", { exact: true })).toBeVisible();
    await page.getByRole("button", { name: "Mostrar ficha inteira", exact: true }).click();
    await page.getByRole("button", { name: "Salvar ficha revisada", exact: true }).click();
    const ficha = page.getByRole("article").filter({
      has: page.getByRole("heading", {
        name: objetivo === "locar" ? /Disponibilizar para locação/ : /Vender imóvel/,
      }),
    });
    // A seção usa título interno; delimitar pelo bloco de ficha preserva a distinção das duas operações.
    const gerar = ficha.getByRole("button", { name: "Preparar autorização preenchida", exact: true });
    await ficha.getByRole("button", { name: "Conferir / imprimir ficha completa", exact: true }).click();
    const copia = page.getByRole("dialog");
    await expect(copia).toContainText("USO INTERNO");
    await expect(copia).toContainText("Bairro residencial fictício");
    await expect(copia).toContainText("Referência residencial fictícia");
    await expect(copia).toContainText("Pendências desta versão");
    await expect(copia.getByRole("img", { name: "Logo Casa Nova Imóveis", exact: true })).toBeVisible();
    await expect(copia).toContainText("Critérios do CRM");
    await copia.getByText("Análise assistida", { exact: true }).click();
    const organizar = copia.getByRole("button", { name: "Atualizar análise assistida", exact: true });
    await organizar.click();
    await expect(organizar).toBeEnabled();
    expect(await copia.evaluate((e) => e.scrollWidth <= e.clientWidth + 1)).toBe(true);
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth),
    ).toBe(true);
    await copia.getByText("Análise assistida", { exact: true }).click();
    await page.emulateMedia({ media: "print" });
    await expect(page.locator("#raiz")).not.toBeVisible();
    if (browserName === "chromium")
      await page.pdf({ path: info.outputPath(`ficha-essencial-${objetivo}.pdf`), format: "A4", printBackground: true });
    await page.emulateMedia({ media: "screen" });
    await copia.getByRole("button", { name: "Completa", exact: true }).click();
    await expect(copia).toContainText("VISÃO COMPLETA");
    await page.emulateMedia({ media: "print" });
    if (browserName === "chromium")
      await page.pdf({ path: info.outputPath(`ficha-completa-${objetivo}.pdf`), format: "A4", printBackground: true });
    await page.emulateMedia({ media: "screen" });
    await copia.screenshot({ path: info.outputPath(`ficha-completa-${objetivo}.png`) });
    await copia.getByRole("button", { name: "Fechar ficha completa", exact: true }).click();
    await expect(gerar).toBeEnabled();
    await gerar.click();
    const dialog = page.getByRole("dialog");
    await expect(dialog).toContainText(objetivo === "locar" ? "1.500,00" : "300.000,00");
    await expect(dialog).toContainText("MINUTA PARA CONFERÊNCIA");
    await dialog.screenshot({ path: info.outputPath(`minuta-${objetivo}.png`) });
    await dialog.getByRole("button", { name: "Fechar minuta", exact: true }).click();
    const atendimentos = page
      .locator("details")
      .filter({ has: page.locator("summary").filter({ hasText: /^Registrar ou consultar atendimentos/ }) })
      .first();
    await atendimentos.locator("summary").first().click();
    const demanda = page.getByRole("combobox", { name: "Demanda ou captação deste atendimento", exact: true });
    const opcao = (await demanda.locator("option").allTextContents()).find((o) =>
      o.includes(objetivo === "locar" ? "Disponibilizar para locação" : "Vender imóvel"),
    )!;
    await demanda.selectOption({ label: opcao });
    await page
      .getByLabel("Resumo da conversa", { exact: true })
      .fill(`Conversa fictícia vinculada à captação de ${objetivo}.`);
    await page.getByRole("button", { name: "Registrar atendimento", exact: true }).click();
    await expect(
      page.getByText(`Conversa fictícia vinculada à captação de ${objetivo}.`, { exact: true }),
    ).toBeVisible();
    await atendimentos.locator("summary").first().click();
    await ficha.getByText("Documentos desta captação", { exact: true }).click();
    if (!documentosHabilitados) {
      await expect(ficha.getByText(/Documentos indisponíveis nesta instalação/)).toBeVisible();
      continue;
    }
    await expect(ficha.getByText("nenhum arquivo vinculado", { exact: false }).first()).toBeVisible();
    await ficha.getByRole("combobox", { name: "Tipo do anexo da captação", exact: true }).selectOption("foto_imovel");
    await confirmarLocalColeta(ficha);
    await ficha.getByLabel("Arquivo desta captação", { exact: true }).setInputFiles({
      name: "foto-ficticia.png",
      mimeType: "image/png",
      buffer: await imagemDocumentoFicticio(page),
    });
    await ficha.getByRole("button", { name: "Enviar anexo da captação", exact: true }).click();
    await expect(ficha.getByText(/Arquivo vinculado à ficha/)).toBeVisible();
    await expect(ficha.getByRole("link", { name: /Abrir conferência/ })).toHaveCount(1);
    await expect(ficha.getByRole("button", { name: "Solicitar assinatura do proprietário", exact: true })).toHaveCount(
      0,
    );
  }
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth)).toBe(
    true,
  );
  await page.screenshot({ path: info.outputPath("captacoes.png"), fullPage: true });
});
