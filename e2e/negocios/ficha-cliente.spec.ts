import { randomUUID } from "node:crypto";
import { expect, test } from "@playwright/test";
import { confirmarLocalColeta, imagemDocumentoFicticio, permitirColetaFicticia } from "../fixtures/coleta";

// O menu lateral recolhido abre no hover; o ponteiro do Playwright nasce em (0,0), sobre a faixa.
async function afastarPonteiroDoMenu(page: import("@playwright/test").Page) {
  const vp = page.viewportSize();
  if (vp && vp.width >= 1024) await page.mouse.move(Math.round(vp.width * 0.7), Math.round(vp.height * 0.6));
}

function pdfFicha() {
  const linhas = ["Objetivo: alugar", "Cidade: Tangara da Serra", "Orcamento maximo: R$ 2.200,00", "Quartos: 2"];
  const conteudo = `BT /F1 12 Tf 40 780 Td ${linhas.map((s, i) => `${i ? "0 -24 Td " : ""}(${s}) Tj`).join("\n")} ET`;
  const objs = [
    "<< /Type /Catalog /Pages 2 0 R >>",
    "<< /Type /Pages /Kids [3 0 R] /Count 1 >>",
    "<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Resources << /Font << /F1 4 0 R >> >> /Contents 5 0 R >>",
    "<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>",
    `<< /Length ${Buffer.byteLength(conteudo)} >>\nstream\n${conteudo}\nendstream`,
  ];
  let pdf = "%PDF-1.4\n";
  const offsets = [0];
  for (let i = 0; i < objs.length; i++) {
    offsets.push(Buffer.byteLength(pdf));
    pdf += `${i + 1} 0 obj\n${objs[i]}\nendobj\n`;
  }
  const x = Buffer.byteLength(pdf);
  pdf += `xref\n0 6\n0000000000 65535 f \n${offsets
    .slice(1)
    .map((o) => `${String(o).padStart(10, "0")} 00000 n \n`)
    .join("")}trailer\n<< /Size 6 /Root 1 0 R >>\nstartxref\n${x}\n%%EOF`;
  return Buffer.from(pdf);
}
test("CRM 360: cadastra cliente, importa PDF, salva demanda e captação privada e registra conversa", async ({
  page,
  request,
}, info) => {
  const login = await request.post("/painel/entrar", {
    data: { site: "guimaraes", usuario: "admin", senha: "Senha-equipe-ficticia-E2E" },
  });
  expect(login.ok()).toBeTruthy();
  const sessao = await login.json();
  await page.addInitScript(
    ({ token, expiraEm }) => sessionStorage.setItem("painel-token", JSON.stringify({ token, expiraEm })),
    sessao,
  );
  const erros: string[] = [];
  page.on("pageerror", (e) => erros.push(e.message));
  await permitirColetaFicticia(page);
  await page.goto("/plataforma/cliente-360");
  await afastarPonteiroDoMenu(page);
  await page.getByRole("button", { name: "Cadastrar cliente / interessado", exact: true }).click();
  const nome = `Cliente fictício CRM ${randomUUID().slice(0, 8)}`;
  await page.getByLabel("Nome do cliente", { exact: true }).fill(nome);
  await page
    .getByLabel("Telefone do cliente", { exact: true })
    .fill(`(65) 9${randomUUID().replace(/\D/g, "").padEnd(8, "0").slice(0, 8)}`);
  await page.getByLabel("E-mail do cliente", { exact: true }).fill(`cliente-ficticio-${randomUUID()}@example.invalid`);
  await page.getByLabel("Cliente autorizou contato para este atendimento, confirmado pela equipe").check();
  await page.getByRole("button", { name: "Salvar cliente e abrir ficha 360" }).click();
  await expect(page).toHaveURL(/cliente-360\/[0-9a-f-]{36}$/);
  await page.getByRole("tab", { name: "Ficha e oportunidades", exact: true }).click();
  await page.getByRole("button", { name: "Nova demanda ou captação" }).click();
  await confirmarLocalColeta(page);
  await page
    .getByLabel("Importar ficha ou documento (PDF, foto, TXT ou JSON; até 10 MB)", { exact: true })
    .setInputFiles({ name: "demanda-ficticia.pdf", mimeType: "application/pdf", buffer: pdfFicha() });
  await expect(page.getByRole("region", { name: "Prévia da importação" })).toContainText("2.200,00");
  await page.getByRole("button", { name: "Aplicar campos revisados ao formulário" }).click();
  await expect(page.getByRole("combobox", { name: "Objetivo", exact: true })).toHaveValue("alugar");
  await expect(page.getByLabel("Teto mensal com condomínio e IPTU (R$)", { exact: true })).toHaveValue("2200");
  await page.getByRole("combobox", { name: "Tipo principal", exact: true }).selectOption("casa");
  await page.getByLabel("Próxima ação", { exact: true }).fill("Conferir opções fictícias");
  await page.getByRole("button", { name: "Salvar ficha revisada" }).click();
  await expect(page.getByRole("heading", { name: /Alugar · A qualificar/ })).toBeVisible();
  await page.getByText(/^Registrar ou consultar atendimentos \(/).click();
  await page.getByLabel("Resumo da conversa").fill("Cliente confirmou preferência por dois quartos e visita futura.");
  await page.getByRole("button", { name: "Registrar atendimento", exact: true }).click();
  await expect(
    page.getByRole("listitem").filter({ hasText: "Cliente confirmou preferência por dois quartos e visita futura." }),
  ).toBeVisible();
  await page.reload();
  await page.getByRole("tab", { name: "Ficha e oportunidades", exact: true }).click();
  await page.getByText(/^Registrar ou consultar atendimentos \(/).click();
  await expect(
    page
      .getByRole("listitem")
      .filter({ hasText: "Cliente confirmou preferência por dois quartos e visita futura." })
      .first(),
  ).toBeVisible();
  await expect(page.getByText("Conferir opções fictícias", { exact: false }).first()).toBeVisible();
  await page.getByRole("button", { name: "Nova demanda ou captação" }).click();
  await page.getByRole("combobox", { name: "Objetivo", exact: true }).selectOption("locar");
  await page.getByLabel("Nome do proprietário", { exact: true }).fill("Proprietário fictício interno");
  await page.getByLabel("UC Energisa", { exact: true }).fill("UC-ENERGIA-PRIVADA-FICTICIA");
  await page.getByLabel("UC SAMAE", { exact: true }).fill("UC-SAMAE-PRIVADA-FICTICIA");
  await page.getByLabel("Endereço privado do imóvel", { exact: true }).fill("Endereço fictício restrito à equipe");
  await page.getByRole("button", { name: "Salvar ficha revisada" }).click();
  await expect(page.getByRole("heading", { name: /Disponibilizar para locação/ })).toBeVisible();
  await page
    .locator("article")
    .filter({ has: page.getByRole("heading", { name: /Disponibilizar para locação/ }) })
    .getByRole("button", { name: "Editar ficha e próxima ação" })
    .click();
  await expect(page.getByLabel("UC Energisa", { exact: true })).toHaveValue("UC-ENERGIA-PRIVADA-FICTICIA");
  await page.getByRole("button", { name: "Cancelar edição" }).click();
  if (info.project.name.startsWith("dossie-")) {
    const urlFicha = page.url();
    await page.getByRole("button", { name: "Continuar captação no dossiê", exact: true }).click();
    const abrirDossie = page.getByRole("link", { name: "Abrir dossiê documental", exact: true });
    await expect(abrirDossie).toBeVisible();
    const hrefDossie = await abrirDossie.getAttribute("href");
    await abrirDossie.click();
    await expect(page.getByRole("heading", { name: /^Dossiê nº [1-9]\d* · Captação CRM/ })).toBeVisible();
    await page.getByRole("button", { name: "Editar", exact: true }).click();
    await expect(page.getByLabel("Nome completo", { exact: true }).first()).toHaveValue(
      "Proprietário fictício interno",
    );
    await expect(page.getByLabel("UC de energia (Energisa)", { exact: true })).toHaveValue(
      "UC-ENERGIA-PRIVADA-FICTICIA",
    );
    await page.getByRole("button", { name: "Cancelar", exact: true }).click();
    await page.getByRole("tab", { name: /^Documentos \(/ }).click();
    const camera = page.getByLabel("Fotografar documento", { exact: true });
    await expect(camera).toBeDisabled();
    await page.getByRole("button", { name: "Confirmar localização", exact: true }).click();
    await expect(camera).toBeEnabled();
    await expect(camera).toHaveAttribute("capture", "environment");
    await camera.setInputFiles({
      name: "CNH proprietario.png",
      mimeType: "image/png",
      buffer: await imagemDocumentoFicticio(page),
    });
    await expect(page.locator(".dossie-resultado")).toContainText("importado");
    await expect(camera).toBeDisabled();
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(
      (page.viewportSize()?.width ?? 0) + 2,
    );
    await page.screenshot({ path: info.outputPath("dossie-coleta-com-gps.png"), fullPage: true });
    await page.getByRole("tab", { name: "Parecer e decisão", exact: true }).click();
    await page.getByRole("button", { name: "Enviar para assinatura", exact: true }).click();
    await page.getByRole("button", { name: "Signatário", exact: true }).click();
    await page.getByRole("textbox", { name: "Nome", exact: true }).fill("Signatário fictício de teste");
    await page.getByRole("textbox", { name: "CPF", exact: true }).fill("78897717624");
    await page.getByRole("button", { name: "Enviar", exact: true }).click();
    await page.getByRole("button", { name: "Cancelar envio", exact: true }).click();
    await expect(page.getByRole("textbox", { name: "Motivo do cancelamento", exact: true })).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(
      (page.viewportSize()?.width ?? 0) + 2,
    );
    await page.getByRole("button", { name: "Manter envio", exact: true }).click();
    await expect(page.getByText("Aguardando assinaturas", { exact: true })).toBeVisible();
    await page.getByRole("button", { name: "Cancelar envio", exact: true }).click();
    await page
      .getByRole("textbox", { name: "Motivo do cancelamento", exact: true })
      .fill("Cancelamento da homologação fictícia; sem contato real.");
    await page.getByRole("button", { name: "Confirmar cancelamento", exact: true }).click();
    await expect(page.getByText("Cancelado", { exact: true })).toBeVisible();
    await page.getByRole("button", { name: "Excluir", exact: true }).click();
    await expect(page.getByRole("textbox", { name: "Motivo do arquivamento", exact: true })).toBeVisible({
      timeout: 5000,
    });
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(
      (page.viewportSize()?.width ?? 0) + 2,
    );
    await page.getByRole("button", { name: "Manter dossiê", exact: true }).click();
    await expect(page.getByRole("heading", { name: /^Dossiê nº/ })).toBeVisible();
    await page.getByRole("button", { name: "Excluir", exact: true }).click();
    await page
      .getByRole("textbox", { name: "Motivo do arquivamento", exact: true })
      .fill("Homologação fictícia concluída; arquivamento recuperável.");
    // A lista e a sequência são atualizadas após arquivar. Conclua essas leituras antes
    // de uma navegação completa, que cancela requests pendentes no WebKit/iPad.
    const atualizacoesDossies = ["documentos.dossies.listar", "documentos.dossies.numeracao"].map((rota) =>
      page.waitForResponse((resposta) => resposta.url().includes("/trpc/") && resposta.url().includes(rota)),
    );
    await page.getByRole("button", { name: "Confirmar arquivamento", exact: true }).click();
    for (const resposta of await Promise.all(atualizacoesDossies)) {
      expect(resposta.ok()).toBeTruthy();
      expect(await resposta.finished()).toBeNull();
    }
    await expect(page.getByRole("button", { name: "Novo dossiê", exact: true })).toBeVisible();
    await page.goto(urlFicha);
    await page.getByRole("tab", { name: "Ficha e oportunidades", exact: true }).click();
    await page.getByRole("button", { name: "Continuar captação no dossiê", exact: true }).click();
    await expect(page.getByRole("link", { name: "Abrir dossiê documental", exact: true })).toHaveAttribute(
      "href",
      hrefDossie!,
    );
  }
  const pessoaId = page.url().split("/").pop()!;
  const empresaId = await page.getByRole("combobox", { name: "Empresa do atendimento", exact: true }).inputValue();
  const publico = await request.get(
    `/trpc/crm.fichas.painel?input=${encodeURIComponent(JSON.stringify({ empresaId, pessoaId }))}`,
  );
  expect(publico.ok()).toBe(false);
  expect(await publico.text()).not.toContain("UC-ENERGIA-PRIVADA-FICTICIA");
  await page.screenshot({ path: info.outputPath("crm-ficha-360.png"), fullPage: true });
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(
    (page.viewportSize()?.width ?? 0) + 2,
  );
  expect(erros).toEqual([]);
});
