import { randomUUID } from "node:crypto";
import { expect, test } from "@playwright/test";
import { confirmarLocalColeta, permitirColetaFicticia } from "../fixtures/coleta";

test("captação móvel: câmera, OCR real de imagem e ficha completa no Cliente 360", async ({ page, request }, info) => {
  test.setTimeout(120000);
  const r = await request.post("/painel/entrar", {
    data: { site: "guimaraes", usuario: "admin", senha: "Senha-equipe-ficticia-E2E" },
  });
  expect(r.ok()).toBeTruthy();
  const sessao = await r.json();
  await page.addInitScript(
    ({ token, expiraEm }) => sessionStorage.setItem("painel-token", JSON.stringify({ token, expiraEm })),
    sessao,
  );
  const externos: string[] = [];
  page.on("request", (r) => {
    const u = new URL(r.url());
    if (
      ["http:", "https:"].includes(u.protocol) &&
      u.origin !== new URL(page.url() === "about:blank" ? r.url() : page.url()).origin
    )
      externos.push(u.origin);
  });
  await permitirColetaFicticia(page);
  await page.goto("/plataforma/captacao");
  await expect(page.getByRole("heading", { name: "Captação pelo celular", exact: true })).toBeVisible();
  await page.getByRole("button", { name: "Cadastrar cliente / interessado" }).click();
  await page
    .getByLabel("Nome do cliente", { exact: true })
    .fill(`Cliente fictício captação ${randomUUID().slice(0, 6)}`);
  await page.getByRole("button", { name: "Salvar cliente e abrir ficha 360" }).click();
  await expect(page).toHaveURL(/captacao\?cliente=/);
  await page.getByRole("button", { name: "Nova demanda ou captação" }).click();
  const camera = page.getByLabel("Fotografar documento", { exact: true });
  await expect(camera).toHaveAttribute("capture", "environment");
  const png = await page.evaluate(() => {
    const c = document.createElement("canvas");
    c.width = 1800;
    c.height = 1300;
    const ctx = c.getContext("2d")!;
    ctx.fillStyle = "white";
    ctx.fillRect(0, 0, c.width, c.height);
    ctx.fillStyle = "black";
    ctx.font = "42px Arial";
    [
      "CHECKLIST IMOVEL PARA LOCACAO",
      "Nome do proprietario: Proprietario Ficticio",
      "UC Energisa: UC123456",
      "UC SAMAE: SA654321",
      "Cidade: Tangara da Serra",
    ].forEach((s, i) => {
      ctx.fillText(s, 80, 150 + i * 130);
    });
    return c.toDataURL("image/png").split(",")[1]!;
  });
  await confirmarLocalColeta(page);
  await camera.setInputFiles({
    name: "documento-ficticio.png",
    mimeType: "image/png",
    buffer: Buffer.from(png, "base64"),
  });
  await expect(page.getByRole("region", { name: "Prévia da importação" })).toContainText("UC123456", {
    timeout: 90000,
  });
  await page.getByRole("button", { name: "Aplicar campos revisados ao formulário" }).click();
  await expect(page.getByRole("combobox", { name: "Objetivo", exact: true })).toHaveValue("locar");
  await expect(page.getByLabel("UC Energisa", { exact: true })).toHaveValue("UC123456");
  await page.getByLabel("CPF informado", { exact: true }).fill("CPF FICTICIO");
  await page.getByLabel("Nome do cônjuge", { exact: true }).fill("Cônjuge fictício");
  await page
    .getByLabel("Descrição completa do imóvel", { exact: true })
    .fill("Descrição fictícia para testar cadastro por documento.");
  await page.getByLabel("Banco", { exact: true }).fill("Banco fictício");
  await page.getByRole("button", { name: "Salvar ficha revisada" }).click();
  await expect(page.getByRole("heading", { name: /Disponibilizar para locação/ })).toBeVisible();
  await page.reload();
  await page.getByRole("button", { name: "Editar ficha e próxima ação" }).click();
  await expect(page.getByLabel("Nome do cônjuge", { exact: true })).toHaveValue("Cônjuge fictício");
  await expect(page.getByLabel("Banco", { exact: true })).toHaveValue("Banco fictício");
  expect(externos).toEqual([]);
  await page.screenshot({ path: info.outputPath("captacao-ocr.png"), fullPage: true });
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(
    (page.viewportSize()?.width ?? 0) + 2,
  );
});

function pdfEscaneado(jpeg: Buffer) {
  const desenho = "q 595 0 0 430 0 206 cm /Im0 Do Q";
  const objetos: Buffer[] = [
    Buffer.from("<< /Type /Catalog /Pages 2 0 R >>"),
    Buffer.from("<< /Type /Pages /Kids [3 0 R] /Count 1 >>"),
    Buffer.from(
      "<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Resources << /XObject << /Im0 4 0 R >> >> /Contents 5 0 R >>",
    ),
    Buffer.concat([
      Buffer.from(
        `<< /Type /XObject /Subtype /Image /Width 1800 /Height 1300 /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${jpeg.length} >>\nstream\n`,
      ),
      jpeg,
      Buffer.from("\nendstream"),
    ]),
    Buffer.from(`<< /Length ${desenho.length} >>\nstream\n${desenho}\nendstream`),
  ];
  let partes = [Buffer.from("%PDF-1.4\n")],
    tamanho = partes[0]!.length;
  const offsets = [0];
  for (let i = 0; i < objetos.length; i++) {
    offsets.push(tamanho);
    const b = Buffer.concat([Buffer.from(`${i + 1} 0 obj\n`), objetos[i]!, Buffer.from("\nendobj\n")]);
    partes.push(b);
    tamanho += b.length;
  }
  partes.push(
    Buffer.from(
      `xref\n0 6\n0000000000 65535 f \n${offsets
        .slice(1)
        .map((o) => `${String(o).padStart(10, "0")} 00000 n \n`)
        .join("")}trailer\n<< /Size 6 /Root 1 0 R >>\nstartxref\n${tamanho}\n%%EOF`,
    ),
  );
  return Buffer.concat(partes);
}
test("captação móvel: documento preenche cadastro e PDF escaneado passa por OCR", async ({ page, request }, info) => {
  test.setTimeout(120000);
  const r = await request.post("/painel/entrar", {
    data: { site: "guimaraes", usuario: "admin", senha: "Senha-equipe-ficticia-E2E" },
  });
  expect(r.ok()).toBeTruthy();
  await page.addInitScript(
    ({ token, expiraEm }) => sessionStorage.setItem("painel-token", JSON.stringify({ token, expiraEm })),
    await r.json(),
  );
  await permitirColetaFicticia(page);
  await page.goto("/plataforma/captacao");
  await page.getByRole("button", { name: "Cadastrar cliente / interessado" }).click();
  const jpeg = await page.evaluate(() => {
    const c = document.createElement("canvas");
    c.width = 1800;
    c.height = 1300;
    const x = c.getContext("2d")!;
    x.fillStyle = "white";
    x.fillRect(0, 0, 1800, 1300);
    x.fillStyle = "black";
    x.font = "42px Arial";
    [
      "CHECKLIST IMOVEL PARA VENDA",
      "Nome: Cliente Digital Ficticio",
      "Telefone: (65) 99999-0000",
      "E-mail: digital@example.invalid",
      "Cidade: Tangara da Serra",
    ].forEach((s, i) => {
      x.fillText(s, 80, 150 + i * 130);
    });
    return c.toDataURL("image/jpeg", 0.95).split(",")[1]!;
  });
  await confirmarLocalColeta(page);
  await page
    .getByLabel("Importar documento do cliente", { exact: true })
    .setInputFiles({ name: "identificacao-ficticia.jpg", mimeType: "image/jpeg", buffer: Buffer.from(jpeg, "base64") });
  await expect(page.getByRole("region", { name: "Cadastro sugerido pelo documento" })).toContainText(
    "Cliente Digital Ficticio",
    { timeout: 90000 },
  );
  await page.getByRole("button", { name: "Aplicar dados conferidos do cliente" }).click();
  await expect(page.getByLabel("Nome do cliente", { exact: true })).toHaveValue("Cliente Digital Ficticio");
  await page.getByRole("button", { name: "Salvar cliente e abrir ficha 360" }).click();
  await page.getByRole("button", { name: "Nova demanda ou captação" }).click();
  await confirmarLocalColeta(page);
  await page
    .getByLabel("Importar ficha ou documento (PDF, foto, TXT ou JSON; até 10 MB)", { exact: true })
    .setInputFiles({
      name: "ficha-escaneada-ficticia.pdf",
      mimeType: "application/pdf",
      buffer: pdfEscaneado(Buffer.from(jpeg, "base64")),
    });
  await expect(page.getByRole("region", { name: "Prévia da importação" })).toContainText(
    "Modelo de captação para venda",
    { timeout: 90000 },
  );
  await page.getByRole("button", { name: "Aplicar campos revisados ao formulário" }).click();
  await expect(page.getByRole("combobox", { name: "Objetivo", exact: true })).toHaveValue("vender");
  const acao = `Conferir originais fictícios ${randomUUID()}`;
  await page.getByLabel("Próxima ação", { exact: true }).fill(acao);
  const guardaOriginais = await page
    .getByLabel("Guardar também o original privado ao salvar a ficha", { exact: true })
    .count();
  await page.getByRole("button", { name: "Salvar ficha revisada" }).click();
  await expect(page.getByRole("button", { name: "Salvar ficha revisada" })).toHaveCount(0);
  const fichaCriada = page.getByRole("article").filter({ hasText: acao });
  await expect(fichaCriada.getByRole("heading", { name: /Vender imóvel · A qualificar/ })).toBeVisible();
  await fichaCriada.getByText("Documentos privados desta ficha", { exact: true }).click();
  if (guardaOriginais) {
    await expect(fichaCriada.getByRole("button", { name: "Baixar documento privado", exact: true })).toHaveCount(2);
    await expect(
      fichaCriada.getByText("Coleta com localização registrada na versão privada.", { exact: false }),
    ).toHaveCount(2);
  } else {
    // O ensaio do runtime de produção não conecta GCS real nem finge arquivar em memória.
    await expect(fichaCriada.getByText("Armazenamento privado ainda não disponível nesta instalação.")).toBeVisible();
  }
  await page.setViewportSize({ width: 820, height: 1180 });
  await page.screenshot({ path: info.outputPath("captacao-tablet.png"), fullPage: true });
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(822);
});

test("captação busca clientes somente pelo termo digitado e limpa os resultados antigos", async ({ page, request }) => {
  const login = await request.post("/painel/entrar", {
    data: { site: "guimaraes", usuario: "admin", senha: "Senha-equipe-ficticia-E2E" },
  });
  expect(login.ok()).toBe(true);
  const sessao = await login.json();
  const sufixo = randomUUID().slice(0, 8);
  const nomes = [`Aurora Fictícia ${sufixo}`, `Boreal Fictícia ${sufixo}`];
  const email = `aurora-${sufixo}@example.invalid`;
  const empresaId = randomUUID();
  for (const [i, nome] of nomes.entries()) {
    const cadastro = await request.post("/trpc/pessoas.clientes.identificar", {
      headers: { authorization: `Bearer ${sessao.token}` },
      data: {
        empresaId,
        empresaTipo: "imobiliaria",
        empresaNome: "Imobiliária Fictícia",
        sistema: "crm_ficticio",
        idExterno: randomUUID(),
        nome,
        emails: i === 0 ? [email] : [],
      },
    });
    expect(cadastro.ok()).toBe(true);
  }
  await page.addInitScript(
    ({ token, expiraEm }) => sessionStorage.setItem("painel-token", JSON.stringify({ token, expiraEm })),
    sessao,
  );
  const consultas: string[] = [];
  page.on("request", (r) => {
    if (r.url().includes("pessoas.clientes.pesquisar")) consultas.push(r.postData() ?? "");
  });
  await page.goto("/plataforma/captacao");
  const secao = page.getByRole("region", { name: "Cliente já cadastrado", exact: true });
  const busca = page.getByLabel("Buscar cliente pelo nome ou contato", { exact: true });
  const botao = page.getByRole("button", { name: "Buscar cliente", exact: true });
  await expect(botao).toBeDisabled();
  await expect(secao.getByRole("list")).toHaveCount(0);
  await busca.fill("   ");
  await expect(botao).toBeDisabled();
  await busca.fill("---");
  await expect(botao).toBeDisabled();
  expect(consultas).toEqual([]);

  await busca.fill(nomes[0]!);
  const aurora = secao.getByRole("button", { name: nomes[0], exact: true });
  await expect(aurora).toBeVisible();
  await expect(secao.getByRole("button", { name: nomes[1], exact: true })).toHaveCount(0);
  await busca.fill(`Inexistente ${sufixo}`);
  await expect(aurora).toHaveCount(0);
  await expect(secao.getByText("Nenhum cliente encontrado.")).toBeVisible();
  await busca.clear();
  await expect(secao.getByRole("list")).toHaveCount(0);
  await expect(secao.getByText("Nenhum cliente encontrado.")).toHaveCount(0);

  const respostaContato = page.waitForResponse(
    (r) => r.url().includes("pessoas.clientes.pesquisar") && (r.request().postData() ?? "").includes(email),
  );
  await busca.fill(email);
  await botao.click();
  expect((await respostaContato).url()).not.toContain("example.invalid");
  await aurora.click();
  await expect(page.getByRole("heading", { name: `Atendimento de ${nomes[0]}`, exact: true })).toBeVisible();
  await page.getByRole("button", { name: "Trocar cliente", exact: true }).click();
  await expect(busca).toBeEmpty();
  await expect(secao.getByRole("list")).toHaveCount(0);
  expect(consultas).toHaveLength(3);
});

test("captação móvel: corretor operacional cadastra ficha sem acesso bancário", async ({ page, request }) => {
  const adm = await request.post("/painel/entrar", {
    data: { site: "guimaraes", usuario: "admin", senha: "Senha-equipe-ficticia-E2E" },
  });
  expect(adm.ok()).toBeTruthy();
  const admin = await adm.json(),
    login = `corretor-${randomUUID().slice(0, 8)}`;
  const usuario = await request.post("/painel/usuarios", {
    headers: { authorization: `Bearer ${admin.token}` },
    data: { login, nome: "Corretor fictício", perfil: "operacao", senha: "Senha-corretor-ficticia-E2E" },
  });
  expect(usuario.ok()).toBeTruthy();
  const auth = await request.post("/painel/entrar", {
    data: { site: "guimaraes", usuario: login, senha: "Senha-corretor-ficticia-E2E" },
  });
  expect(auth.ok()).toBeTruthy();
  await page.addInitScript(
    ({ token, expiraEm }) => sessionStorage.setItem("painel-token", JSON.stringify({ token, expiraEm })),
    await auth.json(),
  );
  await permitirColetaFicticia(page);
  await page.goto("/plataforma/captacao");
  const buscaSegura = page.waitForRequest(
    (r) =>
      r.method() === "POST" &&
      r.url().includes("pessoas.clientes.pesquisar") &&
      (r.postData() ?? "").includes("busca-ficticia@example.invalid"),
  );
  await page.getByLabel("Buscar cliente pelo nome ou contato", { exact: true }).fill("busca-ficticia@example.invalid");
  await page.getByRole("button", { name: "Buscar cliente", exact: true }).click();
  const busca = await buscaSegura;
  expect(busca.url()).not.toContain("example.invalid");
  await page.getByRole("button", { name: "Cadastrar cliente / interessado" }).click();
  await page
    .getByLabel("Nome do cliente", { exact: true })
    .fill(`Cliente fictício corretor ${randomUUID().slice(0, 6)}`);
  await page.getByRole("button", { name: "Salvar cliente e abrir ficha 360" }).click();
  await page.getByRole("button", { name: "Nova demanda ou captação" }).click();
  await page.getByRole("combobox", { name: "Objetivo", exact: true }).selectOption("locar");
  await page.getByLabel("UC Energisa", { exact: true }).fill("UC-CORRETOR-FICTICIA");
  await expect(page.getByLabel("Banco", { exact: true })).toHaveCount(0);
  await expect(page.getByRole("combobox", { name: "Responsável", exact: true })).toContainText("Corretor fictício");
  await page.getByRole("button", { name: "Salvar ficha revisada" }).click();
  await expect(page.getByRole("heading", { name: /Disponibilizar para locação/ })).toBeVisible();
  await expect(page.getByText("UC-CORRETOR-FICTICIA", { exact: true })).toBeVisible();
});
