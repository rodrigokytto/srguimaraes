import { randomInt } from "node:crypto";
import { expect, test } from "@playwright/test";
import { confirmarLocalColeta, imagemDocumentoFicticio, permitirColetaFicticia } from "../fixtures/coleta";

// O menu lateral recolhido abre no hover; o ponteiro do Playwright nasce em (0,0), sobre a faixa.
async function afastarPonteiroDoMenu(page: import("@playwright/test").Page) {
  const vp = page.viewportSize();
  if (vp && vp.width >= 1024) await page.mouse.move(Math.round(vp.width * 0.7), Math.round(vp.height * 0.6));
}

// A espera controlada precisa passar pela interceptação; o offline é conferido na suíte PWA.
test.use({ serviceWorkers: "block" });

test("fichas de venda e locação completam modelo, geram minuta e isolam anexos", async ({
  page,
  request,
  browserName,
}, info) => {
  const login = await request.post("/painel/entrar", {
    data: { site: "guimaraes", usuario: "admin", senha: "Senha-equipe-ficticia-E2E" },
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
  await afastarPonteiroDoMenu(page);
  await page.getByRole("button", { name: "Cadastrar cliente / interessado", exact: true }).click();
  const empresa = page.getByRole("combobox", { name: "Empresa", exact: true });
  await expect(empresa.getByRole("option", { name: "Guimarães Construtora", exact: true })).toHaveCount(1);
  await empresa.selectOption({ label: "Guimarães Construtora" });
  await expect(empresa.locator("option:checked")).toHaveText("Guimarães Construtora");
  const numeros = Array.from({ length: 9 }, () => randomInt(0, 10));
  if (new Set(numeros).size === 1) numeros[0] = ((numeros[0] ?? 0) + 1) % 10;
  const digito = (n: number[]) => {
    const v = (n.reduce((s, d, i) => s + d * (n.length + 1 - i), 0) * 10) % 11;
    return v === 10 ? 0 : v;
  };
  numeros.push(digito(numeros));
  numeros.push(digito(numeros));
  const cpfFicticio = numeros.join("");
  const nome = `Pessoa fictícia captação ${info.project.name}`;
  await page.getByLabel("Nome do cliente", { exact: true }).fill(nome);
  await page.getByRole("button", { name: "Salvar cliente e abrir ficha 360" }).click();
  for (const objetivo of ["locar", "vender"]) {
    await page.getByRole("button", { name: "Nova demanda ou captação", exact: true }).click();
    await page.getByRole("combobox", { name: "Objetivo", exact: true }).selectOption(objetivo);
    await page.getByRole("button", { name: "Salvar ficha revisada", exact: true }).click();
    const rascunho = page.getByRole("article").filter({
      has: page.getByRole("heading", {
        name: objetivo === "locar" ? /Disponibilizar para locação/ : /Vender imóvel/,
      }),
    });
    await rascunho.getByRole("button", { name: "Conferir / imprimir ficha completa", exact: true }).click();
    await expect(page.getByRole("dialog")).toContainText("Rascunho");
    await page
      .getByRole("dialog")
      .getByRole("button", { name: "Completar campo: Código do imóvel", exact: true })
      .click();
    await expect(page.getByLabel("Referência do imóvel (código)", { exact: true })).toBeFocused();
    await page.getByLabel("Referência do imóvel (código)", { exact: true }).fill(`FICTICIO_${objetivo}`);
    await page.getByRole("button", { name: "Preencher dados disponíveis do cadastro 360" }).click();
    await page.getByRole("combobox", { name: "Tipo principal", exact: true }).selectOption("casa");
    await page.getByLabel("Telefone do proprietário", { exact: true }).fill("Contato fictício para teste");
    await page.getByLabel("Chaves e acesso para visita", { exact: true }).fill("Chave fictícia com a equipe");
    await page.getByLabel("Profissão", { exact: true }).fill("Profissão fictícia");
    await page.getByLabel("Estado civil", { exact: true }).fill("Solteiro(a)");
    await page.getByLabel("Endereço do proprietário", { exact: true }).fill("Residência fictícia para teste");
    await page.getByLabel("Área do terreno (m²)", { exact: true }).fill("300");
    await page.getByLabel("Área construída (m²)", { exact: true }).fill("120");
    await page
      .getByLabel("Descrição completa do imóvel", { exact: true })
      .fill("Descrição fictícia para validar a ficha completa de captação.");
    await page.getByText("Complementos do modelo e conferência", { exact: true }).click();
    await page.getByRole("combobox", { name: "Possui cônjuge ou companheiro?", exact: true }).selectOption("nao");
    if (objetivo === "locar") {
      await page.getByLabel("UC Energisa", { exact: true }).fill("UC_ENERGIA_FICTICIA");
      await page.getByLabel("UC SAMAE", { exact: true }).fill("UC_AGUA_FICTICIA");
      await page.getByLabel("Condomínio (R$)", { exact: true }).fill("0");
      await page.getByRole("combobox", { name: "Quem paga o IPTU", exact: true }).selectOption("proprietario");
      await page
        .getByRole("combobox", { name: "Proprietário declara imposto de renda", exact: true })
        .selectOption("nao");
      await page
        .getByRole("combobox", { name: "Proprietário autoriza declaração pelo inquilino", exact: true })
        .selectOption("nao");
      const pintura = page.getByRole("combobox", { name: "Será cobrada pintura do inquilino?", exact: true });
      await expect(pintura).toHaveCount(1);
      await pintura.selectOption("nao");
      await page.getByLabel("Encargos conferidos pela equipe", { exact: true }).check();
    }

    await expect(page.getByLabel("Nome do proprietário", { exact: true })).toHaveValue(nome);
    await page.getByLabel("CPF informado", { exact: true }).fill(cpfFicticio);
    await page.getByLabel("RG informado", { exact: true }).fill("Identificação fictícia");
    await page.getByLabel("Bairro do proprietário", { exact: true }).fill("Bairro residencial fictício");
    await page
      .getByLabel("Referência da residência do proprietário", { exact: true })
      .fill("Referência residencial fictícia");
    await page.getByLabel("Endereço privado do imóvel", { exact: true }).fill("Endereço fictício, Tangará da Serra");
    await page.getByLabel("Valor pretendido (R$)", { exact: true }).fill(objetivo === "locar" ? "1500" : "300000");
    await page.getByText("Remuneração e autorização", { exact: true }).click();
    await page
      .getByRole("button", { name: "Aplicar dados do modelo Guimarães Construtora para revisão", exact: true })
      .click();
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
    const privacidadeDoModelo = await page
      .getByRole("textbox", { name: "Cláusula de tratamento de dados revisada", exact: true })
      .inputValue();
    await page
      .getByRole("textbox", { name: "Cláusula de tratamento de dados revisada", exact: true })
      .fill(`DOCUMENTO FICTÍCIO DE HOMOLOGAÇÃO, SEM EFEITO JURÍDICO. ${privacidadeDoModelo}`);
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
    let liberarPainel = () => {};
    const esperaPainel = new Promise<void>((resolve) => {
      liberarPainel = resolve;
    });
    let painelInterceptado = false;
    const atrasarPainel = async (route: import("@playwright/test").Route) => {
      const nomes = decodeURIComponent(new URL(route.request().url()).pathname.slice("/trpc/".length)).split(",");
      if (nomes.includes("crm.fichas.painel")) {
        painelInterceptado = true;
        await esperaPainel;
      }
      await route.continue();
    };
    await page.route("**/trpc/**", atrasarPainel);
    try {
      await page.getByRole("button", { name: "Salvar ficha revisada", exact: true }).click();
      await expect.poll(() => painelInterceptado).toBe(true);
      const anterior = page.getByRole("article").filter({
        has: page.getByRole("heading", {
          name: objetivo === "locar" ? /Disponibilizar para locação/ : /Vender imóvel/,
        }),
      });
      await expect(
        anterior.getByRole("button", { name: "Conferir / imprimir ficha completa", exact: true }),
      ).toBeDisabled();
      await expect(anterior.getByRole("button", { name: "Editar ficha e próxima ação", exact: true })).toBeDisabled();
    } finally {
      liberarPainel();
      await page.unrouteAll({ behavior: "wait" });
    }
    const ficha = page.getByRole("article").filter({
      has: page.getByRole("heading", {
        name: objetivo === "locar" ? /Disponibilizar para locação/ : /Vender imóvel/,
      }),
    });
    // A seção usa título interno; delimitar pelo bloco de ficha preserva a distinção das duas operações.
    const gerar = ficha.getByRole("button", { name: "Preparar autorização preenchida", exact: true });
    await expect(ficha.getByRole("button", { name: "Conferir / imprimir ficha completa", exact: true })).toBeEnabled();
    // O rascunho já existe: esperar a versão salva evita imprimir a versão anterior durante a gravação.
    await expect(ficha).toContainText("Revisão 2");
    await expect(gerar).toBeEnabled();
    await ficha.getByRole("button", { name: "Conferir / imprimir ficha completa", exact: true }).click();
    const copia = page.getByRole("dialog");
    await expect(async () => {
      expect(await ficha.getByRole("alert").allTextContents()).toEqual([]);
      await expect(copia).toContainText("USO INTERNO");
    }).toPass({ timeout: 5000 });
    await expect(copia).toContainText("Bairro residencial fictício");
    await expect(copia).toContainText("Referência residencial fictícia");
    await expect(copia).toContainText("Pendências desta versão");
    await expect(copia).toContainText("Dados preenchidos");
    await expect(copia).toContainText("Os documentos e a autorização continuam sujeitos à conferência");
    await expect(copia.getByRole("button", { name: /^Completar campo:/ })).toHaveCount(0);
    await expect(copia).toContainText(`FICTICIO_${objetivo}`);
    await expect(copia.getByRole("img", { name: "Logo Guimarães Construtora", exact: true })).toBeVisible();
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
    const assinatura = ficha.getByRole("region", { name: "Assinatura própria da autorização", exact: true });
    await page.context().setOffline(true);
    await expect(
      assinatura.getByRole("button", { name: "Revisar autorização para assinatura", exact: true }),
    ).toBeDisabled();
    await expect(assinatura.getByRole("status")).toContainText("Sem conexão");
    await page.context().setOffline(false);
    await assinatura.getByRole("button", { name: "Revisar autorização para assinatura", exact: true }).click();
    await expect(assinatura.getByRole("region", { name: "Texto que será assinado", exact: true })).toContainText(
      `FICTICIO_${objetivo}`,
    );
    await assinatura.getByRole("checkbox", { name: /Conferi o texto e os signatários/ }).check();
    await assinatura.getByRole("button", { name: "Criar solicitação de assinatura", exact: true }).click();
    const linkAssinatura = await assinatura
      .getByRole("link", { name: "Abrir link individual de assinatura", exact: true })
      .getAttribute("href");
    expect(linkAssinatura).toBeTruthy();
    await assinatura.getByRole("button", { name: "Gerar código presencial", exact: true }).click();
    const textoCodigo = await assinatura.getByRole("status").filter({ hasText: "Código presencial:" }).textContent();
    const codigoAssinatura = textoCodigo!.match(/\b\d{6}\b/)![0];
    const signatario = await page.context().newPage();
    await signatario.goto(new URL(linkAssinatura!).pathname);
    await signatario.getByLabel("Seu CPF", { exact: true }).fill(cpfFicticio);
    await signatario.getByLabel("Código de 6 dígitos", { exact: true }).fill(codigoAssinatura);
    await expect(signatario.getByRole("button", { name: "Assinar o documento", exact: true })).toBeDisabled();
    await signatario.locator(".assinatura-aceite input").check();
    await signatario.getByRole("button", { name: "Assinar o documento", exact: true }).click();
    await expect(signatario.getByText(/Você já assinou este documento/)).toBeVisible();
    await signatario.screenshot({ path: info.outputPath(`assinatura-${objetivo}.png`), fullPage: true });
    await signatario.close();
    await assinatura.getByRole("button", { name: "Atualizar assinaturas da ficha", exact: true }).click();
    await expect(assinatura.getByText(/Assinado por todos/)).toBeVisible();
    const downloadAssinado = page.waitForEvent("download");
    await assinatura.getByRole("button", { name: "Baixar PDF assinado e evidências", exact: true }).click();
    await (await downloadAssinado).saveAs(info.outputPath(`autorizacao-assinada-${objetivo}.pdf`));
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
