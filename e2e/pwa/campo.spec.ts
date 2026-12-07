import { expect, type Page, test } from "@playwright/test";

const senha = "Senha-ficticia-rascunho-123";
test.beforeEach(async ({ page, request }) => {
  const r = await request.post("/painel/entrar", {
    data: { site: "casanova", usuario: "admin", senha: "Senha-equipe-ficticia-E2E" },
  });
  expect(r.ok()).toBe(true);
  await page.addInitScript(
    ({ token, expiraEm }) => sessionStorage.setItem("painel-token", JSON.stringify({ token, expiraEm })),
    await r.json(),
  );
});
test("manifesto instalável, ícones reais e cache sem informações privadas", async ({ page, request }) => {
  await page.goto("/plataforma/captacao");
  await expect(page.getByText("Área offline preparada neste navegador.", { exact: false })).toBeVisible({
    timeout: 30000,
  });
  const manifesto = await request.get("/manifest.webmanifest");
  expect(manifesto.headers()["content-type"]).toContain("application/manifest+json");
  const m = await manifesto.json();
  expect(m.display).toBe("standalone");
  expect(m.start_url).toBe("/plataforma/captacao");
  for (const i of m.icons) {
    const r = await request.get(i.src);
    expect(r.headers()["content-type"]).toContain("image/png");
    expect((await r.body()).subarray(1, 4).toString()).toBe("PNG");
  }
  await page.getByRole("button", { name: "Cadastrar cliente / interessado", exact: true }).click();
  await expect(page.getByLabel("Nome do cliente", { exact: true })).toBeVisible();
  const chaves = await page.evaluate(async () => {
    const todas: string[] = [];
    for (const k of await caches.keys())
      for (const r of await (await caches.open(k)).keys()) todas.push(new URL(r.url).pathname);
    return todas;
  });
  expect(chaves).toContain("/campo-offline.html");
  expect(chaves.some((k) => /trpc|painel|api\//.test(k))).toBe(false);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 2)).toBe(true);
});
test("rascunho cifrado sobrevive offline, exige senha e volta para revisão sem gravar no CRM", async ({
  page,
  context,
}, info) => {
  await page.goto("/plataforma/captacao");
  await expect(page.getByText("Área offline preparada neste navegador.", { exact: false })).toBeVisible({
    timeout: 30000,
  });
  await page.getByRole("button", { name: "Cadastrar cliente / interessado", exact: true }).click();
  await page.getByLabel("Nome do cliente", { exact: true }).fill("Pessoa Fictícia Offline");
  const telefone = "(00) 00000-0000";
  const email = "campo@example.invalid";
  const empresa = "Óticas do grupo";
  await page.getByLabel("Telefone do cliente", { exact: true }).fill(telefone);
  await page.getByLabel("E-mail do cliente", { exact: true }).fill(email);
  await page.getByRole("combobox", { name: "Empresa", exact: true }).selectOption({ label: empresa });
  const painel = page
    .locator("details")
    .filter({ has: page.getByText("Rascunho protegido para trabalhar sem internet", { exact: true }) });
  await painel.locator("summary").click();
  await painel.getByLabel("Senha exclusiva do rascunho (mínimo 12 caracteres)").fill(senha);
  await painel.getByRole("button", { name: "Guardar rascunho no aparelho", exact: true }).click();
  await expect(painel.getByRole("status")).toContainText("Rascunho protegido salvo");
  expect(await page.evaluate(() => JSON.stringify(localStorage))).not.toContain("Pessoa Fictícia Offline");
  await context.setOffline(true);
  await page.goto("/campo-offline.html");
  await expect(page.getByRole("heading", { name: "Atendimento em Campo · Modo Offline" })).toBeVisible();
  await page.getByLabel("Senha do rascunho", { exact: true }).fill("Senha-errada-ficticia");
  await page.getByRole("button", { name: /^Abrir rascunho 1/ }).click();
  await expect(page.getByRole("status").filter({ hasText: "Confira a senha" })).toBeVisible();
  await page.getByLabel("Senha do rascunho", { exact: true }).fill(senha);
  await page.getByRole("button", { name: /^Abrir rascunho 1/ }).click();
  await expect(page.getByLabel("Nome do cliente", { exact: true })).toHaveValue("Pessoa Fictícia Offline");
  await page.getByLabel("Nome do cliente", { exact: true }).fill("Pessoa Fictícia Revisada");
  await page.screenshot({ path: info.outputPath("campo-offline.png"), fullPage: true });
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 2)).toBe(true);
  await page.getByRole("button", { name: "Guardar alterações protegidas", exact: true }).click();
  await expect(page.getByRole("status").filter({ hasText: "Alterações protegidas guardadas" })).toBeVisible();
  await page.goto("/plataforma/captacao"); // Navegação sem rede devolve somente a página offline, sem CRM em cache.
  await expect(page.getByRole("heading", { name: "Atendimento em Campo · Modo Offline" })).toBeVisible();
  await context.setOffline(false);
  await page.goto("/plataforma/captacao");
  await page.getByRole("button", { name: "Cadastrar cliente / interessado", exact: true }).click();
  await painel.locator("summary").click();
  await painel.getByLabel("Senha exclusiva do rascunho (mínimo 12 caracteres)").fill(senha);
  await painel.getByRole("button", { name: "Recuperar rascunho para revisar", exact: true }).click();
  await expect(page.getByLabel("Nome do cliente", { exact: true })).toHaveValue("Pessoa Fictícia Revisada");
  await expect(page.getByLabel("Telefone do cliente", { exact: true })).toHaveValue(telefone);
  await expect(page.getByLabel("E-mail do cliente", { exact: true })).toHaveValue(email);
  await expect(page.getByRole("combobox", { name: "Empresa", exact: true }).locator("option:checked")).toHaveText(
    empresa,
  );
  await expect(
    page.getByRole("checkbox", { name: /Cliente autorizou contato para este atendimento/ }),
  ).not.toBeChecked();
  page.once("dialog", (d) => d.accept());
  await painel.getByRole("button", { name: "Apagar este rascunho", exact: true }).click();
  expect(await quantidadeRascunhos(page)).toBe(0);
});

test("ficha mantém valores e autorizações exigem nova conferência após recuperar", async ({ page }, info) => {
  await page.goto("/plataforma/captacao");
  await page.getByRole("button", { name: "Cadastrar cliente / interessado", exact: true }).click();
  await page.getByLabel("Nome do cliente", { exact: true }).fill(`Pessoa Fictícia Ficha ${info.project.name}`);
  await page.getByRole("button", { name: "Salvar cliente e abrir ficha 360", exact: true }).click();
  await page.getByRole("button", { name: "Nova demanda ou captação", exact: true }).click();
  const editor = page
    .locator(".c360-ficha-editor")
    .filter({ has: page.getByRole("heading", { name: "Nova ficha", exact: true }) });
  await editor.getByLabel("Observações do atendimento", { exact: true }).fill("Anotação fictícia de campo");
  const painel = editor
    .locator("details")
    .filter({ has: page.getByText("Rascunho protegido para trabalhar sem internet", { exact: true }) });
  await painel.locator("summary").click();
  await painel.getByLabel("Senha exclusiva do rascunho (mínimo 12 caracteres)").fill(senha);
  await painel.getByRole("button", { name: "Guardar rascunho no aparelho", exact: true }).click();
  await expect(painel.getByRole("status")).toContainText("Rascunho protegido salvo");
  await page.getByLabel("Observações do atendimento", { exact: true }).fill("Alteração a descartar");
  await editor.getByRole("checkbox", { name: /Cliente autorizou contato sobre esta demanda/ }).check();
  await painel.getByLabel("Senha exclusiva do rascunho (mínimo 12 caracteres)").fill(senha);
  await painel.getByRole("button", { name: "Recuperar rascunho para revisar", exact: true }).click();
  await expect(editor.getByLabel("Observações do atendimento", { exact: true })).toHaveValue(
    "Anotação fictícia de campo",
  );
  await expect(
    editor.getByRole("checkbox", { name: /Cliente autorizou contato sobre esta demanda/ }),
  ).not.toBeChecked();
  await editor.getByRole("button", { name: "Salvar ficha revisada", exact: true }).click();
  await expect(page.getByRole("heading", { name: "Nova ficha", exact: true })).not.toBeVisible();
  await expect(page.getByText("Revisão 1", { exact: false }).first()).toBeVisible();
});

async function quantidadeRascunhos(page: Page) {
  return page.evaluate(
    () =>
      new Promise<number>((resolve, reject) => {
        const r = indexedDB.open("casanova-cofre", 2);
        r.onsuccess = () => {
          const db = r.result,
            tx = db.transaction("rascunhos", "readonly"),
            q = tx.objectStore("rascunhos").count();
          q.onsuccess = () => resolve(q.result);
          q.onerror = () => reject(q.error);
          tx.oncomplete = () => db.close();
        };
        r.onerror = () => reject(r.error);
      }),
  );
}

test("digitaliza fotografia e PDF sem rede, preserva digitação e recupera sugestões no CRM", async ({
  page,
  context,
}, info) => {
  await page.goto("/plataforma/captacao");
  await expect(page.getByText("Área offline preparada neste navegador.", { exact: false })).toBeVisible();
  await page.getByRole("button", { name: "Cadastrar cliente / interessado", exact: true }).click();
  await page.getByLabel("Nome do cliente", { exact: true }).fill(`Cliente Digitalização ${info.project.name}`);
  await page.getByRole("button", { name: "Salvar cliente e abrir ficha 360", exact: true }).click();
  await page.getByRole("button", { name: "Nova demanda ou captação", exact: true }).click();
  const endereco = page.url();
  const editor = page.locator(".c360-ficha-editor");
  await editor.getByRole("combobox", { name: "Objetivo", exact: true }).selectOption("locar");
  await editor.getByLabel("Referência do imóvel (código)", { exact: true }).fill("CODIGO-DIGITADO");
  const protegido = editor.locator("details").filter({
    has: page.getByText("Rascunho protegido para trabalhar sem internet", { exact: true }),
  });
  await protegido.locator("summary").click();
  await protegido.getByLabel("Senha exclusiva do rascunho (mínimo 12 caracteres)").fill(senha);
  await protegido.getByRole("button", { name: "Guardar rascunho no aparelho", exact: true }).click();
  await expect(protegido.getByRole("status")).toContainText("Rascunho protegido salvo");
  await page.goto("/campo-offline.html");
  const leitor = page.getByRole("region", { name: "Digitalização sem internet" });
  await leitor.getByRole("button", { name: "Preparar leitura para usar sem internet" }).click();
  await expect(leitor.getByText("Recursos de leitura disponíveis neste aparelho.")).toBeVisible({ timeout: 45000 });
  const imagem = await page.evaluate(() => {
    const canvas = document.createElement("canvas");
    canvas.width = 1200;
    canvas.height = 640;
    const ctx = canvas.getContext("2d")!;
    ctx.fillStyle = "white";
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.fillStyle = "black";
    ctx.font = "45px Arial";
    [
      "CHECKLIST IMOVEL PARA LOCACAO",
      "Codigo site: SUBSTITUIR",
      "Area do terreno: 320",
      "Nome: Proprietario Ficticio",
    ].forEach((linha, i) => {
      ctx.fillText(linha, 60, 120 + 115 * i);
    });
    return canvas.toDataURL("image/png").split(",")[1]!;
  });
  await context.setOffline(true);
  await page.reload();
  await page.getByLabel("Senha do rascunho", { exact: true }).fill(senha);
  await page.getByRole("button", { name: /^Abrir rascunho 1/ }).click();
  await expect(leitor.getByText("Recursos de leitura disponíveis neste aparelho.")).toBeVisible();
  await leitor.getByLabel("Fotografar para ler no aparelho").setInputFiles({
    name: "foto-ficticia.png",
    mimeType: "image/png",
    buffer: Buffer.from(imagem, "base64"),
  });
  const previa = leitor.getByRole("region", { name: "Prévia da importação" });
  await expect(previa.getByText(/CODIGO-DIGITADO/)).toBeVisible({ timeout: 45000 });
  await expect(previa.getByRole("checkbox", { name: /SUBSTITUIR/i })).not.toBeChecked();
  await leitor.screenshot({ path: info.outputPath("conferencia-ocr-offline.png") });
  await previa.getByRole("button", { name: "Aplicar campos revisados ao formulário" }).click();
  await expect(page.getByLabel("Código do imóvel", { exact: true })).toHaveValue("CODIGO-DIGITADO");
  await expect(page.getByLabel("Área do terreno (m²)", { exact: true })).toHaveValue("320");
  const texto = "BT /F1 18 Tf 20 120 Td (Proposta: Visita na sexta-feira) Tj ET";
  const objetos = [
    "<< /Type /Catalog /Pages 2 0 R >>",
    "<< /Type /Pages /Kids [3 0 R] /Count 1 >>",
    "<< /Type /Page /Parent 2 0 R /MediaBox [0 0 600 200] /Resources << /Font << /F1 4 0 R >> >> /Contents 5 0 R >>",
    "<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>",
    `<< /Length ${texto.length} >>\nstream\n${texto}\nendstream`,
  ];
  let pdf = "%PDF-1.4\n";
  const offsets = objetos.map((objeto, i) => {
    const offset = pdf.length;
    pdf += `${i + 1} 0 obj\n${objeto}\nendobj\n`;
    return offset;
  });
  const xref = pdf.length;
  pdf += `xref\n0 6\n0000000000 65535 f \n${offsets.map((n) => `${String(n).padStart(10, "0")} 00000 n \n`).join("")}trailer\n<< /Size 6 /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF\n`;
  await leitor.getByLabel("Importar para leitura local").setInputFiles({
    name: "ficha-ficticia.pdf",
    mimeType: "application/pdf",
    buffer: Buffer.from(pdf),
  });
  await expect(previa.getByText(/Visita na sexta-feira/)).toBeVisible({ timeout: 30000 });
  await leitor.getByLabel("Importar para leitura local").setInputFiles({
    name: "formato-incompativel.docx",
    mimeType: "application/octet-stream",
    buffer: Buffer.from("Arquivo fictício"),
  });
  await expect(leitor.getByText("Selecione PDF, foto JPEG/PNG, TXT ou JSON.", { exact: true })).toBeVisible();
  await expect(previa).toHaveCount(0);
  await leitor.getByLabel("Importar para leitura local").setInputFiles({
    name: "ficha-ficticia.pdf",
    mimeType: "application/pdf",
    buffer: Buffer.from(pdf),
  });
  await expect(previa.getByText(/Visita na sexta-feira/)).toBeVisible({ timeout: 30000 });
  await leitor.getByText("Conferir e corrigir o texto reconhecido", { exact: true }).click();
  const campoTexto = leitor.getByLabel("Texto da leitura local");
  const textoReconhecido = await campoTexto.inputValue();
  await campoTexto.clear();
  await expect(previa).toHaveCount(0);
  await expect(leitor.getByRole("button", { name: "Recalcular sugestões" })).toBeDisabled();
  await campoTexto.fill(textoReconhecido);
  await leitor.getByRole("button", { name: "Recalcular sugestões" }).click();
  await expect(previa.getByText(/Visita na sexta-feira/)).toBeVisible();
  await previa.getByRole("button", { name: "Aplicar campos revisados ao formulário" }).click();
  const largura = await page.evaluate(() => ({
    tela: innerWidth,
    conteudo: document.documentElement.scrollWidth,
    fora: Array.from(document.querySelectorAll("main *"))
      .filter((el) => el.getBoundingClientRect().right > innerWidth + 2)
      .map((el) => ({ tag: el.tagName, tipo: el.getAttribute("type"), largura: el.getBoundingClientRect().width })),
  }));
  expect(largura.conteudo, JSON.stringify(largura)).toBeLessThanOrEqual(largura.tela + 2);
  await page.getByRole("button", { name: "Guardar alterações protegidas", exact: true }).click();
  await expect(page.getByText(/Alterações protegidas guardadas/)).toBeVisible();
  await page.getByLabel("Senha do rascunho", { exact: true }).fill(senha);
  await page.getByRole("button", { name: "Novo interessado sem internet", exact: true }).click();
  await leitor.getByLabel("Importar para leitura local").setInputFiles({
    name: "cadastro-ficticio.txt",
    mimeType: "text/plain",
    buffer: Buffer.from("Nome: Interessado Fictício Offline\nE-mail: offline@example.invalid"),
  });
  await expect(previa.getByText(/Interessado Fictício Offline/)).toBeVisible();
  await previa.getByRole("button", { name: "Aplicar campos revisados ao formulário" }).click();
  await expect(page.getByRole("textbox", { name: "Nome do cliente", exact: true })).toHaveValue(
    "Interessado Fictício Offline",
  );
  await page.getByRole("button", { name: "Guardar alterações protegidas", exact: true }).click();
  await expect(page.getByRole("button", { name: /^Abrir rascunho 2/ })).toBeVisible();
  await context.setOffline(false);
  await page.goto(endereco);
  await page.getByRole("button", { name: "Nova demanda ou captação", exact: true }).click();
  await protegido.locator("summary").click();
  await protegido.getByLabel("Senha exclusiva do rascunho (mínimo 12 caracteres)").fill(senha);
  await protegido.getByRole("button", { name: "Recuperar rascunho para revisar", exact: true }).click();
  await expect(editor.getByLabel("Referência do imóvel (código)", { exact: true })).toHaveValue("CODIGO-DIGITADO");
  await expect(editor.getByRole("textbox", { name: "Proposta e condições", exact: true })).toHaveValue(
    "Visita na sexta-feira",
  );
});
