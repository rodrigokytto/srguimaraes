import { expect, test } from "@playwright/test";
import { confirmarLocalColeta, permitirColetaFicticia } from "../fixtures/coleta";

test.beforeEach(async ({ page, request }) => {
  const r = await request.post("/painel/entrar", {
    data: { site: "guimaraes", usuario: "admin", senha: "Senha-equipe-ficticia-E2E" },
  });
  expect(r.ok()).toBe(true);
  await page.addInitScript((s) => sessionStorage.setItem("painel-token", JSON.stringify(s)), await r.json());
});
test("etapas preservam campos e exigem revisão antes da gravação", async ({ page }) => {
  await page.goto("/plataforma/captacao");
  await page.getByRole("button", { name: "Cadastrar cliente / interessado", exact: true }).click();
  await page.getByLabel("Nome do cliente", { exact: true }).fill("Fictício Etapas");
  await page.getByRole("button", { name: "Salvar cliente e abrir ficha 360", exact: true }).click();
  await page.getByRole("button", { name: "Nova demanda ou captação", exact: true }).click();
  await page.getByRole("button", { name: "Preencher ficha por etapas", exact: true }).click();
  await expect(page.getByLabel("Observações do atendimento", { exact: true })).not.toBeVisible();
  await page.getByRole("button", { name: /2\. Necessidade e acompanhamento/ }).click();
  await page.getByLabel("Cidade", { exact: true }).fill("Tangará da Serra");
  await page.getByRole("button", { name: /3\. Quem atende e quando/ }).click();
  await page.getByLabel("Observações do atendimento", { exact: true }).fill("Fictício preservado entre etapas");
  let gravacoes = 0;
  page.on("request", (r) => {
    if (r.url().includes("crm.fichas.salvar")) gravacoes++;
  });
  await page.getByRole("button", { name: "Salvar ficha revisada", exact: true }).click();
  await expect(page.getByText("Confira a revisão completa", { exact: false })).toBeVisible();
  expect(gravacoes).toBe(0);
  await expect(page.getByLabel("Observações do atendimento", { exact: true })).toHaveValue(
    "Fictício preservado entre etapas",
  );
  await page.getByRole("button", { name: "Salvar ficha revisada", exact: true }).click();
  await expect(page.getByRole("heading", { name: "Nova ficha", exact: true })).not.toBeVisible();
  expect(gravacoes).toBe(1);
});
test("leitura de duas páginas mantém ambos os originais privados", async ({ page }, info) => {
  test.setTimeout(120000);
  await permitirColetaFicticia(page);
  await page.goto("/plataforma/captacao");
  await page.getByRole("button", { name: "Cadastrar cliente / interessado", exact: true }).click();
  await confirmarLocalColeta(page);
  const imagem = await page.evaluate((projeto) => {
    const c = document.createElement("canvas");
    c.width = 1600;
    c.height = 900;
    const x = c.getContext("2d")!;
    x.fillStyle = "white";
    x.fillRect(0, 0, 1600, 900);
    x.fillStyle = "black";
    x.font = "48px Arial";
    x.fillText("Nome: Cliente Ficticio Paginas", 120, 240);
    x.fillText(`REFERENCIA FICTICIA ${projeto}`, 120, 700);
    return c.toDataURL("image/png").split(",")[1]!;
  }, info.project.name);
  const conteudo = `BT /F1 24 Tf 50 700 Td (Email: paginas@example.invalid) Tj 0 -60 Td (Referencia ficticia ${info.project.name}) Tj ET`;
  const objetos = [
    "<< /Type /Catalog /Pages 2 0 R >>",
    "<< /Type /Pages /Kids [3 0 R] /Count 1 >>",
    "<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Resources << /Font << /F1 4 0 R >> >> /Contents 5 0 R >>",
    "<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>",
    `<< /Length ${Buffer.byteLength(conteudo)} >>\nstream\n${conteudo}\nendstream`,
  ];
  let pdf = "%PDF-1.4\n";
  const offsets = [0];
  objetos.forEach((o, i) => {
    offsets.push(Buffer.byteLength(pdf));
    pdf += `${i + 1} 0 obj\n${o}\nendobj\n`;
  });
  const xref = Buffer.byteLength(pdf);
  pdf += `xref\n0 6\n0000000000 65535 f \n${offsets
    .slice(1)
    .map((n) => `${String(n).padStart(10, "0")} 00000 n `)
    .join("\n")}\ntrailer\n<< /Size 6 /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF`;
  const imagens = [imagem, Buffer.from(pdf).toString("base64")];
  await page.getByLabel("Importar documento do cliente", { exact: true }).setInputFiles([
    { name: "pagina-ficticia.png", mimeType: "image/png", buffer: Buffer.from(imagem, "base64") },
    { name: "complemento-ficticio.pdf", mimeType: "application/pdf", buffer: Buffer.from(pdf) },
  ]);
  await expect(page.getByText("2 original(is) preparado(s)", { exact: false })).toBeVisible({ timeout: 90000 });
  await page.getByRole("button", { name: "Aplicar dados conferidos do cliente", exact: true }).click();
  await expect(page.getByLabel("Nome do cliente", { exact: true })).toHaveValue(/Cliente Fict[ií]cio P[aá]ginas/i);
  await expect(page.getByLabel("E-mail do cliente", { exact: true })).toHaveValue("paginas@example.invalid");
  const corpos: string[] = [];
  page.on("request", (r) => {
    if (r.url().includes("crm.fichas.anexarDocumento")) corpos.push(r.postData() ?? "");
  });
  await page.getByRole("button", { name: "Salvar cliente e abrir ficha 360", exact: true }).click();
  await page.getByRole("button", { name: "Nova demanda ou captação", exact: true }).click();
  await page.getByRole("button", { name: "Salvar ficha revisada", exact: true }).click();
  await expect(page.getByRole("heading", { name: "Nova ficha", exact: true })).not.toBeVisible();
  expect(corpos).toHaveLength(2);
  for (const b of imagens) expect(corpos.some((c) => c.includes(b))).toBe(true);
});
test("giro e recorte afetam a leitura e preservam o arquivo enviado", async ({ page }, info) => {
  test.setTimeout(120000);
  await permitirColetaFicticia(page);
  await page.goto("/plataforma/captacao");
  await page.getByRole("button", { name: "Cadastrar cliente / interessado", exact: true }).click();
  await confirmarLocalColeta(page);
  const imagem = await page.evaluate((projeto) => {
    const c = document.createElement("canvas");
    c.width = 4000;
    c.height = 2250;
    const x = c.getContext("2d")!;
    x.fillStyle = "white";
    x.fillRect(0, 0, 4000, 2250);
    x.fillStyle = "black";
    x.font = "110px Arial";
    x.fillText("Nome: Cliente Ficticio Ajustado", 300, 600);
    x.fillText(`REFERENCIA FICTICIA ${projeto}`, 300, 1700);
    const v = document.createElement("canvas");
    v.width = 2250;
    v.height = 4000;
    const z = v.getContext("2d")!;
    z.translate(1125, 2000);
    z.rotate(-Math.PI / 2);
    z.drawImage(c, -2000, -1125);
    return v.toDataURL("image/png").split(",")[1]!;
  }, info.project.name);
  await page.getByLabel("Fotografar identificação do cliente", { exact: true }).setInputFiles({
    name: "original-ficticio-virado.png",
    mimeType: "image/png",
    buffer: Buffer.from(imagem, "base64"),
  });
  await page
    .getByRole("button", { name: "Conferir e ajustar foto para leitura", exact: true })
    .click({ timeout: 90000 });
  await page.getByRole("button", { name: "Girar 90 graus", exact: true }).click();
  const margem = page.getByLabel("Margem superior (%)", { exact: true });
  await margem.focus();
  for (let i = 0; i < 5; i++) await margem.press("ArrowRight");
  await page.getByRole("button", { name: "Gerar prévia dos ajustes", exact: true }).click();
  await expect(page.getByText("Cópia de leitura ajustada", { exact: true })).toBeVisible();
  await expect
    .poll(async () =>
      page.locator(".foto-documento img").evaluate((i: HTMLImageElement) => Math.max(i.naturalWidth, i.naturalHeight)),
    )
    .toBeLessThanOrEqual(2400);
  await page.getByRole("button", { name: "Usar ajustes e repetir leitura", exact: true }).click();
  await expect(page.getByRole("region", { name: "Cadastro sugerido pelo documento", exact: true })).toContainText(
    /Cliente Fict[ií]cio Ajustado/i,
    { timeout: 90000 },
  );
  await page.getByRole("button", { name: "Aplicar dados conferidos do cliente", exact: true }).click();
  const corpos: string[] = [];
  page.on("request", (r) => {
    if (r.url().includes("crm.fichas.anexarDocumento")) corpos.push(r.postData() ?? "");
  });
  await page.getByRole("button", { name: "Salvar cliente e abrir ficha 360", exact: true }).click();
  await page.getByRole("button", { name: "Nova demanda ou captação", exact: true }).click();
  await page.getByRole("button", { name: "Salvar ficha revisada", exact: true }).click();
  await expect(page.getByRole("heading", { name: "Nova ficha", exact: true })).not.toBeVisible();
  expect(corpos).toHaveLength(1);
  expect(corpos[0]).toContain(imagem);
  expect(corpos[0]).toContain("original-ficticio-virado.png");
});
