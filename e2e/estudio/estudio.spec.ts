import { execFileSync } from "node:child_process";
import { readFile } from "node:fs/promises";
import { createRequire } from "node:module";
import { resolve } from "node:path";
import { expect, type Page, test } from "@playwright/test";

const requireApi = createRequire(resolve("apps/api/package.json"));
const { createCanvas } = requireApi("@napi-rs/canvas");
function foto(cor: string, texto: string) {
  const cv = createCanvas(1080, 1080),
    c = cv.getContext("2d");
  c.fillStyle = cor;
  c.fillRect(0, 0, 1080, 1080);
  c.fillStyle = "#d8c9a8";
  c.fillRect(100, 300, 880, 550);
  c.fillStyle = "#13333e";
  c.fillRect(250, 450, 250, 400);
  c.fillStyle = "white";
  c.font = "40px sans-serif";
  c.fillText(texto, 120, 180);
  return cv.encodeSync("png");
}
async function criarFilme(page: Page) {
  const novoFilme = page.getByRole("button", { name: "Novo filme", exact: true });
  await expect(novoFilme).toBeEnabled();
  const [resposta] = await Promise.all([
    page.waitForResponse(
      (r) => new URL(r.url()).pathname === "/api/estudio/projetos" && r.request().method() === "POST",
    ),
    novoFilme.click(),
  ]);
  expect(resposta.ok(), await resposta.text()).toBeTruthy();
  const { id, titulo, confirmados } = await resposta.json();
  expect(titulo).toEqual(expect.stringMatching(/\S/));
  expect(confirmados).toEqual([]);
  await expect(page).toHaveURL((url) => url.searchParams.get("projeto") === id);
  await expect(page.getByLabel("Nome do projeto")).toHaveValue(titulo);
}
async function criarManual(page: Page) {
  await criarFilme(page);
  const automatico = page.getByLabel("Gerar filme automaticamente ao concluir a importação");
  await expect(automatico).toBeChecked();
  await automatico.uncheck();
  await expect(automatico).not.toBeChecked();
  await page.getByRole("button", { name: "Salvar alterações" }).click();
  await expect(page.getByText("Versão salva para a equipe.")).toBeVisible();
}
test.beforeEach(async ({ page, request, baseURL }) => {
  if (!baseURL || new URL(baseURL).hostname !== "localhost") throw Error("Teste somente local.");
  const r = await request.post("/painel/entrar", {
    data: { site: "guimaraes", usuario: "admin", senha: "Senha-equipe-ficticia-E2E" },
  });
  expect(r.ok()).toBeTruthy();
  await page.addInitScript((sessao) => sessionStorage.setItem("painel-token", JSON.stringify(sessao)), await r.json());
  await page.goto("/plataforma/estudio-videos");
  await expect(page.getByRole("heading", { name: "Seu projeto, em movimento." })).toBeVisible();
});
test.afterEach(async ({ page }) => {
  // Consultas simuladas precisam terminar antes de fechar o contexto do teste.
  if (!page.isClosed()) await page.unrouteAll({ behavior: "wait" });
});
test("organiza seis vozes e envia a seleção regional da amostra sem salvar o roteiro", async ({ page }, info) => {
  await page.route("**/api/estudio/capacidades?*", async (route) => {
    const resposta = await route.fetch();
    await route.fulfill({ json: { ...(await resposta.json()), locucaoNeural: true } });
  });
  await page.route("**/previa-locucao?*", async (route) => {
    expect(route.request().postDataJSON()).toMatchObject({
      voz: "mato-grosso-masculina",
      texto: "Conheça o projeto em Tangará da Serra.",
      velocidade: 0.9,
    });
    const pcm = Buffer.alloc(48044);
    pcm.write("RIFF", 0);
    pcm.writeUInt32LE(pcm.length - 8, 4);
    pcm.write("WAVEfmt ", 8);
    pcm.writeUInt32LE(16, 16);
    pcm.writeUInt16LE(1, 20);
    pcm.writeUInt16LE(1, 22);
    pcm.writeUInt32LE(24000, 24);
    pcm.writeUInt32LE(48000, 28);
    pcm.writeUInt16LE(2, 32);
    pcm.writeUInt16LE(16, 34);
    pcm.write("data", 36);
    pcm.writeUInt32LE(pcm.length - 44, 40);
    await route.fulfill({ body: pcm, contentType: "audio/wav" });
  });
  await page.reload();
  await criarManual(page);
  await page.getByLabel("Locução", { exact: true }).selectOption("automatica");
  const vozes = page.getByLabel("Voz da narração");
  await expect(vozes.locator("option")).toHaveCount(6);
  await vozes.selectOption("mato-grosso-masculina");
  await page.getByLabel("Velocidade da Narração").selectOption("0.9");
  await page.getByLabel("Roteiro da locução", { exact: true }).fill("Conheça o projeto em Tangará da Serra.");
  await page.getByRole("button", { name: "Gerar amostra da voz" }).click();
  await expect(page.getByLabel("Amostra da voz selecionada")).toBeVisible();
  await page
    .getByRole("heading", { name: "Áudio do vídeo" })
    .locator("..")
    .screenshot({
      path: info.outputPath("audio-e-vozes.png"),
    });
  await expect(page.getByRole("button", { name: "Salvar alterações" })).toBeEnabled();
  await vozes.selectOption("mato-grosso-feminina");
  await expect(page.getByLabel("Amostra da voz selecionada")).toHaveCount(0);
  const entrega = page.getByRole("region", { name: "Gerar e aprovar o filme" });
  await expect(entrega.getByRole("button", { name: "Gerar filme completo" })).toBeDisabled();
  await expect(entrega.getByRole("button", { name: "Aprovar filme" })).toBeDisabled();
  await entrega.screenshot({ path: info.outputPath("rodape-geracao.png") });
});
test("criação, cocriação, áudio, exportação real e proteção do resultado", async ({ page, request }, info) => {
  const erros: string[] = [];
  page.on("pageerror", (e) => erros.push(e.message));
  await criarManual(page);
  await expect(page.getByLabel("Nome do projeto")).toBeVisible();
  await page.getByLabel("Nome do projeto").fill(`Filme de homologação ${info.project.name}`);
  await page.getByLabel("Duração total").selectOption("20");
  await page.getByRole("button", { name: "Salvar alterações" }).click();
  await expect(page.getByText("Versão salva para a equipe.")).toBeVisible();
  await page.locator('input[accept^=".jpg"]').setInputFiles([
    { name: "fachada.png", mimeType: "image/png", buffer: foto("#397a8b", "Projeto de demonstração") },
    { name: "obra.png", mimeType: "image/png", buffer: foto("#777a81", "Evolução ilustrativa") },
    { name: "detalhe.png", mimeType: "image/png", buffer: foto("#657575", "Detalhe fictício") },
  ]);
  await expect(page.getByText("Arquivos importados. Revise cenas, enquadramentos e legendas.")).toBeVisible();
  await expect(page.locator(".ev-timeline > button")).toHaveCount(4);
  await page.getByRole("button", { name: "Preparar direção Cinema", exact: true }).click();
  await expect(page.getByText("Direção Cinema ativa", { exact: true })).toBeVisible();
  await expect(page.getByLabel("Gerar filme automaticamente ao concluir a importação")).not.toBeChecked();
  await page.getByLabel("Ritmo da cena", { exact: true }).selectOption("breve");
  await expect(page.getByLabel("Tratamento da referência", { exact: true })).toHaveValue("preservar");
  await page.getByRole("button", { name: "Sugerir roteiro" }).click();
  await expect(page.getByLabel("Roteiro da locução")).not.toBeEmpty();
  await page.getByLabel("Legenda na tela").fill("Um novo olhar para o projeto.");
  await page.getByRole("button", { name: "Salvar alterações" }).click();
  await page
    .getByLabel("Comentário", { exact: true })
    .fill("Fachada e encerramento revisados pela equipe de homologação.");
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(
    (page.viewportSize()?.width ?? 0) + 2,
  );
  await page.getByRole("button", { name: "Adicionar comentário" }).click();
  await expect(page.getByText("Fachada e encerramento revisados pela equipe de homologação.")).toBeVisible();
  await page.reload();
  await expect(page.getByLabel("Nome do projeto")).toHaveValue(`Filme de homologação ${info.project.name}`);
  await expect(page.getByLabel("Legenda na tela")).toHaveValue("Um novo olhar para o projeto.");
  await expect(page.getByLabel("Ritmo da cena", { exact: true })).toHaveValue("breve");
  await expect(page.getByText("Direção Cinema ativa", { exact: true })).toBeVisible();
  await page.locator("summary").filter({ hasText: "Animar esta imagem com IA" }).click();
  await expect(page.getByRole("button", { name: "Gerar clipe com IA" })).toBeDisabled();
  await expect(page.getByRole("option", { name: /Motor próprio.*tratamento arquitetônico/ })).toBeAttached();
  await page.getByLabel("Ferramenta de geração").selectOption("comfyui_archviz");
  await expect(page.getByRole("button", { name: "Tratar perspectiva com IA" })).toBeDisabled();
  await page.getByRole("button", { name: "Usar direção visual Guimarães" }).click();
  await expect(page.getByLabel("Direção da câmera e fidelidade")).toHaveValue(/Fotografia arquitetônica editorial/);
  await page.getByRole("button", { name: "Salvar alterações" }).click();
  await expect(page.getByText("Versão salva para a equipe.")).toBeVisible();
  await page.screenshot({ path: info.outputPath("estudio-roteiro.png"), fullPage: true });
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(
    (page.viewportSize()?.width ?? 0) + 2,
  );
  await page.getByRole("button", { name: "Gerar filme completo", exact: true }).click();
  await expect(page.getByText("Filme pronto. Confira a reprodução antes de publicar.")).toBeVisible({
    timeout: 180000,
  });
  const arquivoExportado = page.waitForResponse(
    (r) =>
      /\/api\/estudio\/projetos\/[^/]+\/arquivos\//.test(new URL(r.url()).pathname) &&
      r.ok() &&
      r.headers()["content-type"]?.startsWith("video/mp4"),
  );
  await page.getByRole("button", { name: "Revisar última exportação" }).click();
  const urlExportada = (await arquivoExportado).url();
  await expect(page.locator("video.ev-result")).toBeVisible();
  await expect
    .poll(() => page.locator("video.ev-result").evaluate((v: HTMLVideoElement) => v.readyState))
    .toBeGreaterThanOrEqual(2);
  const entrega = page.getByRole("region", { name: "Gerar e aprovar o filme" });
  await entrega.getByRole("button", { name: "Aprovar filme", exact: true }).click();
  await expect(entrega.getByText("Filme aprovado para divulgação.")).toBeVisible();
  await expect(entrega.getByRole("button", { name: /Publicar no anúncio|Publicado no anúncio/ })).toHaveCount(0);
  await expect(page.getByRole("link", { name: /Ver no anúncio/i })).toHaveCount(0);
  // A prévia já carregada não pode seguir para o próximo projeto.
  const projetoOriginal = new URL(page.url()).searchParams.get("projeto")!;
  await page.getByRole("button", { name: "Novo filme", exact: true }).click();
  await expect(page.getByLabel("Nome do projeto")).toHaveValue(/^Novo Filme · Guimarães/);
  await expect(page.locator("video.ev-result")).toHaveCount(0);
  await expect(page.locator("video.ev-reference")).toHaveCount(0);
  await expect(page.locator(".ev-cinema-theater video")).toHaveCount(0);
  await expect(page.locator(".ev-cinema-theater")).toContainText("PROJETO EM EDIÇÃO");
  await expect(page.getByRole("button", { name: "Aprovar filme", exact: true })).toBeDisabled();
  await expect(page.getByRole("button", { name: /1. Res. Fabiano/ })).toHaveCount(0);
  await expect(page.getByText("Assistente de Produção Automática IA", { exact: false })).toHaveCount(0);
  let falhouUmaVez = false;
  await page.route(
    urlExportada,
    (rota) => {
      falhouUmaVez = true;
      return rota.fulfill({ status: 503 });
    },
    { times: 1 },
  );
  await page.getByLabel("Projeto compartilhado", { exact: true }).selectOption(projetoOriginal);
  await expect(page.getByLabel("Nome do projeto")).toHaveValue(`Filme de homologação ${info.project.name}`);
  await expect(page.locator("video.ev-result")).toBeVisible({ timeout: 15000 });
  expect(falhouUmaVez).toBe(true);
  const download = page.waitForEvent("download");
  await page.getByRole("complementary").getByRole("button", { name: "Baixar MP4", exact: true }).click();
  const f = await download;
  const destino = info.outputPath("filme-homologacao.mp4");
  await f.saveAs(destino);
  const bytes = await readFile(destino);
  expect(bytes.length).toBeGreaterThan(200000);
  const meta = JSON.parse(
    execFileSync("ffprobe", ["-v", "quiet", "-show_format", "-show_streams", "-of", "json", destino], {
      encoding: "utf8",
    }),
  );
  expect(Number(meta.format.duration)).toBeCloseTo(20, 1);
  const v = meta.streams.find((s: { codec_type: string }) => s.codec_type === "video"),
    a = meta.streams.find((s: { codec_type: string }) => s.codec_type === "audio");
  expect(v.codec_name).toBe("h264");
  expect(v.width).toBe(1080);
  expect(v.height).toBe(1920);
  expect(v.avg_frame_rate).toBe("30/1");
  expect(a.codec_name).toBe("aac");
  const id = new URL(page.url()).searchParams.get("projeto")!;
  expect((await request.get(`/api/estudio/projetos/${id}?site=guimaraes`)).status()).toBe(401);
  await page.screenshot({ path: info.outputPath("estudio-filme-pronto.png"), fullPage: true });
  expect(erros).toEqual([]);
});

test("PDF, locução importada, filme de 2 minutos e adaptação para site", async ({ page }, info) => {
  test.skip(info.project.name !== "estudio-computador", "Limites e formatos adicionais conferidos no computador.");
  const erros: string[] = [];
  page.on("pageerror", (e) => erros.push(e.message));
  const PDFDocument = createRequire(resolve("packages/mod-fiscal/package.json"))("pdfkit");
  const pdf = await new Promise<Buffer>((ok) => {
    const partes: Buffer[] = [],
      doc = new PDFDocument({ size: [600, 600] });
    doc.on("data", (b: Buffer) => partes.push(b));
    doc.on("end", () => ok(Buffer.concat(partes)));
    doc.fontSize(24).text("Planta ilustrativa de teste");
    doc.rect(100, 180, 400, 300).stroke();
    doc.addPage().fontSize(24).text("Perspectiva de teste");
    doc.rect(50, 180, 500, 300).fill("#236879");
    doc.end();
  });
  const hz = 48000,
    som = Buffer.alloc(44 + hz * 2);
  som.write("RIFF");
  som.writeUInt32LE(som.length - 8, 4);
  som.write("WAVEfmt ", 8);
  som.writeUInt32LE(16, 16);
  som.writeUInt16LE(1, 20);
  som.writeUInt16LE(1, 22);
  som.writeUInt32LE(hz, 24);
  som.writeUInt32LE(hz * 2, 28);
  som.writeUInt16LE(2, 32);
  som.writeUInt16LE(16, 34);
  som.write("data", 36);
  som.writeUInt32LE(hz * 2, 40);
  for (let i = 0; i < hz; i++) som.writeInt16LE(Math.round(Math.sin((i / hz) * Math.PI * 2 * 440) * 10000), 44 + i * 2);
  await criarManual(page);
  await page.locator('input[accept^=".jpg"]').setInputFiles([
    { name: "projeto.pdf", mimeType: "application/pdf", buffer: pdf },
    { name: "locucao-teste.wav", mimeType: "audio/wav", buffer: som },
  ]);
  await expect(page.getByText("Arquivos importados. Revise cenas, enquadramentos e legendas.")).toBeVisible({
    timeout: 30000,
  });
  await expect(page.getByText(/^2 cenas · \d+s de história/)).toBeVisible();
  await page.getByRole("combobox", { name: /^Locução/ }).selectOption({ label: "Arquivo: locucao-teste.wav" });
  await page.getByLabel("Duração total").selectOption("120");
  await page.getByLabel("Formato").selectOption("quadrado");
  await page.getByRole("button", { name: "Salvar alterações" }).click();
  await page.getByRole("button", { name: "Gerar filme completo", exact: true }).click();
  await expect(page.getByText("Filme pronto. Confira a reprodução antes de publicar.")).toBeVisible({
    timeout: 180000,
  });
  const baixar = page.waitForEvent("download");
  await page.getByRole("complementary").getByRole("button", { name: "Baixar MP4", exact: true }).click();
  const video = await baixar,
    destino = info.outputPath("filme-120-quadrado.mp4");
  await video.saveAs(destino);
  const meta = JSON.parse(
    execFileSync("ffprobe", ["-v", "quiet", "-show_format", "-show_streams", "-of", "json", destino], {
      encoding: "utf8",
    }),
  );
  expect(Number(meta.format.duration)).toBeCloseTo(120, 1);
  expect(meta.streams[0].width).toBe(1080);
  expect(meta.streams[0].height).toBe(1080);
  await page
    .locator('input[accept^=".jpg"]')
    .setInputFiles({ name: "clipe-validado.mp4", mimeType: "video/mp4", buffer: await readFile(destino) });
  await expect(page.getByText("Arquivos importados. Revise cenas, enquadramentos e legendas.")).toBeVisible();
  await page.getByLabel("Imagem ou clipe").selectOption({ label: "clipe-validado.mp4" });
  await page.getByLabel("Duração total").selectOption("20");
  await page.getByLabel("Formato").selectOption("horizontal");
  await page.getByRole("button", { name: "Salvar alterações" }).click();
  await page.getByRole("button", { name: "Gerar filme completo", exact: true }).click();
  await expect(page.getByText("Filme pronto. Confira a reprodução antes de publicar.")).toBeVisible({
    timeout: 180000,
  });
  const baixar2 = page.waitForEvent("download");
  await page.getByRole("complementary").getByRole("button", { name: "Baixar MP4", exact: true }).click();
  const v2 = await baixar2,
    destino2 = info.outputPath("filme-horizontal.mp4");
  await v2.saveAs(destino2);
  const m2 = JSON.parse(
    execFileSync("ffprobe", ["-v", "quiet", "-show_format", "-show_streams", "-of", "json", destino2], {
      encoding: "utf8",
    }),
  );
  expect(Number(m2.format.duration)).toBeCloseTo(20, 1);
  expect(m2.streams[0].width).toBe(1920);
  expect(m2.streams[0].height).toBe(1080);
  expect(erros).toEqual([]);
});

test("exemplo com o SketchUp fornecido pelo responsável", async ({ page }, info) => {
  test.skip(
    !process.env.ESTUDIO_SKP_EXEMPLO || info.project.name !== "estudio-computador",
    "Exemplo usa arquivo local fornecido explicitamente.",
  );
  await criarManual(page);
  await page.getByLabel("Nome do projeto").fill("Guimarães · estudo da fachada");
  await page.getByLabel("Duração total").selectOption("20");
  await page.getByText("Encerramento e detalhes do projeto", { exact: true }).click();
  await page.getByLabel("Chamada de encerramento").fill("Seu sonho tem endereço.");
  await page.getByLabel("Gerar filme automaticamente ao concluir a importação").check();
  await page.getByRole("button", { name: "Salvar alterações" }).click();
  await page.locator('input[accept^=".jpg"]').setInputFiles({
    name: "PERSPECTIVA.skp",
    mimeType: "application/octet-stream",
    buffer: await readFile(process.env.ESTUDIO_SKP_EXEMPLO!),
  });
  await expect(page.getByText("Filme pronto. Confira a reprodução antes de publicar.")).toBeVisible({
    timeout: 180000,
  });
  await expect(page.getByRole("heading", { name: "Modelo 3D do seu documento" })).toBeVisible();
  await expect(page.getByText(/524 componentes.*176 materiais.*5 câmeras/)).toBeVisible({ timeout: 60000 });
  await page.screenshot({ path: info.outputPath("geometria-real.png"), fullPage: true });
  await expect(page.getByText("Sequência do documento pronta.", { exact: false })).toBeVisible();
  await expect(page.locator(".ev-timeline > button")).toHaveCount(4);

  await expect(page.getByText("Filme pronto. Confira a reprodução antes de publicar.")).toBeVisible({
    timeout: 180000,
  });
  const baixar = page.waitForEvent("download");
  await page.getByRole("complementary").getByRole("button", { name: "Baixar MP4", exact: true }).click();
  await (await baixar).saveAs(info.outputPath("Guimaraes-documento-3D-20s.mp4"));
  await page.screenshot({ path: info.outputPath("sketchup-estudio.png"), fullPage: true });
});

test("padrão v2, diagnóstico de fonte e exportações WhatsApp e Reels", async ({ page }, info) => {
  test.skip(info.project.name !== "estudio-computador", "Exportações v2 adicionais no computador.");
  await criarManual(page);
  await page.getByLabel("Modelo de edição").selectOption("whatsapp");
  await expect(page.getByLabel("Duração total")).toHaveValue("23");
  await expect(page.getByRole("combobox", { name: "Legendas", exact: true })).toHaveValue("sem");
  await page.getByRole("button", { name: "Salvar alterações" }).click();
  await page.locator('input[accept^=".jpg"]').setInputFiles([
    { name: "fachada-maior.png", mimeType: "image/png", buffer: foto("#276878", "Projeto ilustrativo") },
    { name: "acesso-maior.png", mimeType: "image/png", buffer: foto("#245345", "Vista ilustrativa") },
  ]);
  await expect(page.getByText("Arquivos importados. Revise cenas, enquadramentos e legendas.")).toBeVisible();
  for (const [perfil, duracao] of [
    ["whatsapp", 23],
    ["reels", 47],
  ] as const) {
    await page.getByLabel("Modelo de edição").selectOption(perfil);
    await page.getByRole("button", { name: "Salvar alterações" }).click();
    await page.getByRole("button", { name: "Revisar qualidade das cenas" }).click();
    await expect(page.getByText("Revisão das fontes")).toBeVisible({ timeout: 20000 });
    // A imagem quadrada ampliada deve ser sinalizada, sem esconder a perda de nitidez.
    await expect(page.getByText(/Esta mídia precisa ser ampliada/).first()).toBeVisible();
    await page.getByRole("button", { name: "Gerar filme completo", exact: true }).click();
    await expect(page.getByText("Filme pronto. Confira a reprodução antes de publicar.")).toBeVisible({
      timeout: 180000,
    });
    const download = page.waitForEvent("download");
    await page.getByRole("complementary").getByRole("button", { name: "Baixar MP4", exact: true }).click();
    const destino = info.outputPath(`guimaraes-v2-${perfil}-${duracao}s.mp4`);
    await (await download).saveAs(destino);
    const meta = JSON.parse(
      execFileSync("ffprobe", ["-v", "quiet", "-show_format", "-show_streams", "-of", "json", destino], {
        encoding: "utf8",
      }),
    );
    expect(Number(meta.format.duration)).toBeCloseTo(duracao, 1);
    expect(meta.streams[0].width).toBe(1080);
    expect(meta.streams[0].height).toBe(1920);
    expect(meta.streams.some((s: { codec_name: string }) => s.codec_name === "aac")).toBe(true);
    if (perfil === "whatsapp") {
      await page
        .locator('input[accept^=".jpg"]')
        .setInputFiles({ name: "clipe-23s.mp4", mimeType: "video/mp4", buffer: await readFile(destino) });
      await expect(page.getByText("Arquivos importados. Revise cenas, enquadramentos e legendas.")).toBeVisible();
      await page.getByLabel("Imagem ou clipe").selectOption({ label: "clipe-23s.mp4" });
      await page.getByRole("button", { name: "Salvar alterações" }).click();
      await page.getByRole("button", { name: "Revisar qualidade das cenas" }).click();
      await expect(page.getByText("1080 × 1920 · 30 fps")).toHaveCount(2, { timeout: 20000 });
    }
  }
  await page.screenshot({ path: info.outputPath("padrao-v2.png"), fullPage: true });
});

test("gera o filme automaticamente após receber as fotos", async ({ page }, info) => {
  test.skip(info.project.name !== "estudio-computador", "Fluxo automático completo no computador.");
  await criarFilme(page);
  await expect(page.getByLabel("Modelo de edição")).toHaveValue("whatsapp");
  await expect(page.getByLabel("Gerar filme automaticamente ao concluir a importação")).toBeChecked();
  await page
    .locator('input[accept^=".jpg"]')
    .setInputFiles({ name: "obra-autorizada.png", mimeType: "image/png", buffer: foto("#438075", "Obra ilustrativa") });
  const entrega = page.getByRole("region", { name: "Gerar e aprovar o filme" });
  await expect(entrega.getByRole("button", { name: "Conferir filme" })).toBeEnabled({
    timeout: 180000,
  });
  await expect(page.getByRole("complementary").getByRole("button", { name: "Baixar MP4", exact: true })).toBeEnabled();
  await page.screenshot({ path: info.outputPath("filme-automatico.png"), fullPage: true });
});

test("conexão social é explícita e não expõe os segredos do aplicativo", async ({ page, request }, info) => {
  test.skip(info.project.name !== "estudio-computador", "Configuração de integração na jornada desktop.");
  await criarManual(page);
  const painel = page.locator("#publicacao-redes");
  await expect(painel.getByRole("heading", { name: "Publicação automática nas redes" })).toBeVisible();
  await expect(painel.getByRole("button", { name: "Conectar Instagram e Facebook" })).toBeDisabled();
  await painel.locator("summary").filter({ hasText: "Configuração dos aplicativos oficiais" }).click();
  await painel.getByLabel("Identificador do aplicativo").fill("123456789");
  await painel.getByLabel("Segredo do aplicativo").fill("segredo-app-ficticio-para-teste");
  await painel.getByRole("button", { name: "Salvar aplicativo com segurança" }).click();
  await expect(painel.getByText("Aplicativo salvo. Agora conecte as contas pelas telas oficiais.")).toBeVisible();
  await expect(painel.getByLabel("Segredo do aplicativo")).toHaveValue("");
  await expect(painel.getByRole("button", { name: "Conectar Instagram e Facebook" })).toBeEnabled();
  const login = await request.post("/painel/entrar", {
      data: { site: "guimaraes", usuario: "admin", senha: "Senha-equipe-ficticia-E2E" },
    }),
    sessao = await login.json();
  const cabecalhos = { authorization: `Bearer ${sessao.token}`, "x-estudio-request": "1" };
  const estado = await request.get("/api/estudio/redes?site=guimaraes", { headers: cabecalhos });
  expect(await estado.text()).not.toContain("segredo-app-ficticio-para-teste");
  const conectar = await request.post("/api/estudio/redes/conectar/meta?site=guimaraes", {
    headers: cabecalhos,
    data: {},
  });
  expect(conectar.ok()).toBeTruthy();
  const link = new URL((await conectar.json()).url);
  expect(link.hostname).toBe("www.facebook.com");
  expect(link.searchParams.has("client_secret")).toBe(false);
  expect((await request.get("/api/estudio/redes?site=guimaraes")).status()).toBe(401);
  await page.screenshot({ path: info.outputPath("publicacao-redes.png"), fullPage: true });
});

test("dois modos preservam a opção GPU futura sem impedir a criação local", async ({ page }) => {
  await criarManual(page);
  await expect(page.getByLabel("Modo de produção")).toHaveValue("nossaguimaraes");
  await page.getByLabel("Modo de produção").selectOption("gpu");
  await expect(page.getByText("GPU aguardando configuração.", { exact: false })).toBeVisible();
  await expect(page.getByRole("button", { name: "Gerar com GPU", exact: true })).toBeDisabled();
  await page.getByRole("button", { name: "Salvar alterações" }).click();
  await expect(page.getByText("Versão salva para a equipe.")).toBeVisible();
  await page.reload();
  await expect(page.getByLabel("Modo de produção")).toHaveValue("gpu");
  await page.getByLabel("Modo de produção").selectOption("nossaguimaraes");
  await page.getByRole("button", { name: "Salvar alterações" }).click();
  await expect(page.getByText("Versão salva para a equipe.")).toBeVisible();
  await page.locator('input[accept^=".jpg"]').setInputFiles({
    name: "fachada-ficticia.png",
    mimeType: "image/png",
    buffer: foto("#507575", "Projeto fictício"),
  });
  await expect(page.getByText("Arquivos importados. Revise cenas, enquadramentos e legendas.")).toBeVisible();
  await expect(page.getByRole("button", { name: "Gerar filme completo", exact: true })).toBeEnabled();
});

test("produção GPU completa segue no servidor e reaparece ao reabrir o módulo", async ({ page }) => {
  await criarManual(page);
  await page
    .locator('input[accept^=".jpg"]')
    .setInputFiles([
      { name: "fachada-gpu.png", mimeType: "image/png", buffer: foto("#397a8b", "Referência GPU fictícia") },
    ]);
  await expect(page.getByText("Arquivos importados. Revise cenas, enquadramentos e legendas.")).toBeVisible();
  await page.route("**/api/estudio/capacidades?*", async (route) => {
    const r = await route.fetch();
    const caps = await r.json();
    caps.producaoGpu = true;
    caps.provedores = caps.provedores.map((p: { id: string }) => ({ ...p, configurado: false }));
    await route.fulfill({ json: caps });
  });
  let iniciado = false,
    exportacoes = 0;
  const id = "11111111-1111-4111-8111-111111111111";
  await page.route("**/api/estudio/projetos/*/produzir-gpu?*", async (route) => {
    iniciado = true;
    expect(route.request().postDataJSON().simularConstrucao).toBe(true);
    const r = await page.request.get(route.request().url().replace("/produzir-gpu", ""), {
      headers: { authorization: (await route.request().allHeaders()).authorization ?? "" },
    });
    const p = await r.json();
    p.producaoGpu = { id, estado: "processando", etapa: "Animando cena 1 de 4", progresso: 35 };
    await route.fulfill({ json: p });
  });
  await page.route("**/api/estudio/projetos/*/producao-gpu/consultar?*", async (route) => {
    const r = await page.request.get(route.request().url().replace("/producao-gpu/consultar", ""), {
      headers: { authorization: (await route.request().allHeaders()).authorization ?? "" },
    });
    const p = await r.json();
    p.producaoGpu = { id, estado: "processando", etapa: "Animando cena 1 de 4", progresso: 35 };
    await route.fulfill({ json: p });
  });
  page.on("request", (r) => {
    if (r.url().includes("/renderizar?")) exportacoes++;
  });
  await page.reload();
  await page.getByLabel("Modo de produção").selectOption("gpu");
  await page.getByRole("button", { name: "Salvar alterações" }).click();
  await page.getByLabel("Incluir simulação ilustrativa da construção até a casa pronta").check();
  await page.getByRole("button", { name: "Gerar com GPU", exact: true }).click();
  await expect(page.getByText(/Você pode fechar esta página/)).toBeVisible();
  await expect(page.getByRole("status")).toContainText("Animando cena 1 de 4");
  expect(iniciado).toBe(true);
  expect(exportacoes).toBe(0);
});

test("rascunhos e comentários protegem saída e podem ser descartados sem gravar", async ({ page }) => {
  await criarManual(page);
  const original = await page.getByLabel("Nome do projeto").inputValue();
  await page.getByLabel("Nome do projeto").fill("Rascunho fictício não salvo");
  const cancelarSaida = page.waitForEvent("dialog").then((dialog) => dialog.dismiss());
  await page.getByRole("link", { name: "Voltar à operação", exact: true }).click();
  await cancelarSaida;
  await expect(page.getByLabel("Nome do projeto")).toHaveValue("Rascunho fictício não salvo");
  const confirmarDescarte = page.waitForEvent("dialog").then((dialog) => dialog.accept());
  await page.getByRole("button", { name: "Descartar edições", exact: true }).click();
  await confirmarDescarte;
  await expect(page.getByLabel("Nome do projeto")).toHaveValue(original);
  await page.getByLabel("Comentário", { exact: true }).fill("Comentário fictício ainda não enviado");
  await expect(page.getByLabel("Projeto compartilhado", { exact: true })).toBeDisabled();
  await expect(page.getByRole("button", { name: "Novo filme", exact: true })).toBeDisabled();
  const confirmarComentario = page.waitForEvent("dialog").then((dialog) => dialog.accept());
  await page.getByRole("button", { name: "Descartar edições", exact: true }).click();
  await confirmarComentario;
  await expect(page.getByLabel("Comentário", { exact: true })).toHaveValue("");
  await page.reload();
  await expect(page.getByLabel("Nome do projeto")).toHaveValue(original);
});

test("exporta um SketchUp original sem cenas no servidor e recupera o acompanhamento após fechar a aba", async ({
  page,
  request,
  context,
}) => {
  await criarManual(page);
  const importacao = page.waitForResponse(
    (r) =>
      r.request().method() === "POST" && /\/api\/estudio\/projetos\/[^/]+\/arquivos$/.test(new URL(r.url()).pathname),
  );
  await page.locator('input[accept^=".jpg"]').setInputFiles({
    name: "referencia-ficticia.png",
    mimeType: "image/png",
    buffer: foto("#34796c", "Referência fictícia"),
  });
  await expect(page.getByText("Arquivos importados. Revise cenas, enquadramentos e legendas.")).toBeVisible();
  const url = page.url();
  const baseProjeto = {
    ...((await (await importacao).json()) as Record<string, unknown>),
    cenas: [],
    ativos: [{ id: "22222222-2222-4222-8222-222222222222", nome: "casa-ficticia.skp", tipo: "original", tamanho: 48 }],
  };
  let projeto: Record<string, unknown> | undefined;
  let exportacoesLocais = 0;
  await context.route("**/api/estudio/capacidades?*", async (route) => {
    const r = await route.fetch();
    await route.fulfill({ json: { ...(await r.json()), producaoServidor: true } });
  });
  await context.route("**/api/estudio/projetos/*/produzir-servidor?*", async (route) => {
    projeto = { ...baseProjeto };
    projeto.producaoServidor = {
      id: "11111111-1111-4111-8111-111111111111",
      estado: "processando",
      etapa: "Servidor renderizando o modelo",
      progresso: 35,
    };
    await route.fulfill({ json: projeto });
  });
  await context.route("**/api/estudio/projetos/*?*", async (route) => {
    if (route.request().method() === "GET" && new URL(route.request().url()).pathname.split("/").length === 5) {
      await route.fulfill({ json: projeto ?? baseProjeto });
      return;
    }
    await route.continue();
  });
  context.on("request", (r) => {
    if (r.url().includes("/renderizar?")) exportacoesLocais++;
  });
  await page.reload();
  const exportar = page.getByRole("button", { name: "Gerar filme completo", exact: true });
  await expect(exportar).toBeEnabled();
  await exportar.click();
  await expect(
    page.getByText("Produção iniciada no servidor. Você pode fechar esta aba e voltar para acompanhar os vídeos."),
  ).toBeVisible();
  await expect(exportar).toBeDisabled();
  await page.close();
  const nova = await context.newPage();
  const login = await request.post("/painel/entrar", {
    data: { site: "guimaraes", usuario: "admin", senha: "Senha-equipe-ficticia-E2E" },
  });
  await nova.addInitScript(
    (sessao) => sessionStorage.setItem("painel-token", JSON.stringify(sessao)),
    await login.json(),
  );
  await nova.goto(url);
  await expect(nova.getByRole("region", { name: "Gerar e aprovar o filme" })).toContainText(
    "Servidor renderizando o modelo",
  );
  expect(exportacoesLocais).toBe(0);
  await context.unrouteAll({ behavior: "wait" });
  await nova.close();
});
