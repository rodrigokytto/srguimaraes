import { randomUUID } from "node:crypto";
import { readFileSync } from "node:fs";
import { extname, resolve } from "node:path";
import { type BrowserContext, expect, type Page, test } from "@playwright/test";

/**
 * Roteiro do relatório de testes do app tablet (01/12/2026), refeito contra a v5.4:
 * 00 abertura · 01/02 check-in com e sem permissão de GPS · 03/04 captação · 05/06 simulador ·
 * 07 perfil · 08 sincronizar sem internet. A API é a real (em memória); o app é servido na origem https
 * da plataforma, como a casca Android faz, e as demais rotas vão para o servidor local.
 * Navegação da v5.5: menu inferior (Agenda, Vistoria, Cadastrar, Simulador, Enviar) e "Minha conta" no topo.
 */
const ORIGEM = "https://casanova.kytto.com.br";
const API = "http://localhost:4196";
const WWW = resolve("apps/android/campo-tablet/www");
const TIPOS: Record<string, string> = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css" };
const SENHA_ADMIN = "Senha-equipe-ficticia-E2E";
/** Nome inventado para o teste (sem dado pessoal real). */
const nomeFicticio = () => `Pessoa Fictícia ${randomUUID().slice(0, 6)}`;
const GPS = { latitude: -14.6229, longitude: -57.4933, accuracy: 9 };

async function prepararRotas(context: BrowserContext) {
  await context.route(`${ORIGEM}/**`, async (route) => {
    const url = new URL(route.request().url());
    if (url.pathname.startsWith("/app-campo/")) {
      const arquivo = url.pathname.slice("/app-campo/".length) || "index.html";
      await route.fulfill({
        status: 200,
        contentType: TIPOS[extname(arquivo)] ?? "application/octet-stream",
        body: readFileSync(resolve(WWW, arquivo)),
      });
      return;
    }
    const req = route.request();
    const resposta = await route.fetch({
      url: `${API}${url.pathname}${url.search}`,
      headers: req.headers(),
      postData: req.postDataBuffer() ?? undefined,
    });
    await route.fulfill({ response: resposta });
  });
}

async function criarCorretor(request: import("@playwright/test").APIRequestContext) {
  const admin = await (
    await request.post(`${API}/painel/entrar`, { data: { site: "casanova", usuario: "admin", senha: SENHA_ADMIN } })
  ).json();
  const login = `corretor-${randomUUID().slice(0, 8)}`;
  const senha = `Teste-ficticio-${randomUUID()}`;
  const r = await request.post(`${API}/painel/usuarios`, {
    headers: { authorization: `Bearer ${admin.token}` },
    data: { login, senha, perfil: "corretor", nome: nomeFicticio() },
  });
  expect(r.ok()).toBe(true);
  return { login, senha, adminToken: admin.token as string };
}

/** Check-in sem visita agendada: fica recolhido em "Check-in em outro imóvel". */
async function checkinLivre(page: Page, referencia: string) {
  const bloco = page.locator("#bloco-checkin-livre");
  if (!(await bloco.evaluate((d) => (d as HTMLDetailsElement).open))) await bloco.locator("summary").click();
  await page.getByLabel("Referência (código do imóvel ou endereço)").fill(referencia);
  await page.getByRole("button", { name: "Fazer check-in com GPS" }).click();
}

async function enviar(page: Page) {
  await page.getByRole("tab", { name: "Enviar" }).click();
  await page.getByRole("button", { name: "Enviar agora" }).click();
}

async function sair(page: Page) {
  await page.getByRole("button", { name: "Minha conta" }).click();
  await page.getByRole("button", { name: "Sair" }).click();
}

async function entrar(page: Page, usuario: string, senha: string, pin?: string) {
  await page.goto(`${ORIGEM}/app-campo/index.html`);
  await page.getByLabel("Usuário").fill(usuario);
  await page.getByLabel("Senha", { exact: true }).fill(senha);
  await page.getByRole("button", { name: "Entrar" }).click();
  // Depois do primeiro login no tablet, o app oferece criar o PIN do modo offline.
  await expect(page.getByRole("heading", { name: "PIN para trabalhar sem internet" })).toBeVisible();
  if (pin) {
    await page.getByLabel("Novo PIN").fill(pin);
    await page.getByLabel("Repita o PIN").fill(pin);
    await page.getByRole("button", { name: "Salvar PIN" }).click();
  } else {
    await page.getByRole("button", { name: "Agora não (sem modo offline)" }).click();
  }
  await expect(page.getByRole("tab", { name: "Agenda" })).toBeVisible();
}

test("roteiro completo do relatório na v5.4", async ({ browser, request }) => {
  const { login, senha, adminToken } = await criarCorretor(request);
  const context = await browser.newContext({ permissions: ["geolocation"], geolocation: GPS, locale: "pt-BR" });
  await prepararRotas(context);
  const page = await context.newPage();

  // 00 · abre pedindo login; o perfil vem do cadastro (corretor), sem troca por toque.
  await entrar(page, login, senha);
  await expect(page.getByText("Casa Nova", { exact: true })).toBeVisible();
  await expect(page.getByLabel("Perfil ativo")).toBeDisabled();
  await expect(page.locator("#aba-equipe")).toBeHidden();
  // Topo limpo: conectado, a faixa de conexão não aparece.
  await expect(page.locator("#faixa-conexao")).toBeHidden();
  await expect(page.locator("#status-conexao")).toHaveText("Plataforma conectada");

  // 01 · check-in grava a coordenada real do GPS (não um valor fixo).
  await checkinLivre(page, "CN-TESTE-01");
  await expect(page.locator("#aviso")).toContainText("-14.62290, -57.49330 (±9 m)");
  await context.setGeolocation({ latitude: -15.601, longitude: -56.097, accuracy: 15 });
  await checkinLivre(page, "CN-TESTE-02");
  await expect(page.locator("#aviso")).toContainText("-15.60100, -56.09700 (±15 m)");
  await expect(page.locator("#lista-checkins li")).toHaveCount(2);

  // 03 · menu responde e a captação vai para o contador real.
  await page.getByRole("tab", { name: "Cadastrar" }).click();
  await expect(page.getByRole("heading", { name: "Nova captação" })).toBeVisible();

  // 04 · sem campos obrigatórios e sem autorização do proprietário, não salva.
  const captacao = page.locator("#form-captacao");
  await page.getByRole("button", { name: "Salvar captação" }).click();
  await expect(page.locator("#erros-captacao")).toContainText("Autorização do proprietário");
  await captacao.getByLabel("Nome do proprietário").fill(nomeFicticio());
  await captacao.getByLabel("Telefone do proprietário (com DDD)").fill("(65) 99999-0000");
  await captacao.getByLabel("Endereço do imóvel").fill(`Rua Fictícia ${randomUUID().slice(0, 4)}, 100`);
  await captacao.getByLabel("Bairro").fill("Centro");
  await captacao.getByLabel("Tipo").selectOption("casa");
  await captacao.getByLabel("Finalidade").selectOption("venda");
  await captacao.getByText("Mais detalhes (opcional)").click();
  await captacao.getByLabel("Valor pretendido (R$)").fill("450.000");
  await captacao.getByLabel("O proprietário autorizou").check();
  await page.getByRole("button", { name: "Salvar captação" }).click();
  await expect(page.locator("#aviso")).toContainText("Captação salva no aparelho");

  await page.getByRole("tab", { name: "Enviar" }).click();
  const linha = (tipo: string) => page.locator("#sinc-tabela tr", { hasText: tipo });
  await expect(linha("Captações").locator("td").nth(1)).toHaveText("1");
  await expect(linha("Check-ins").locator("td").nth(1)).toHaveText("2");
  await expect(page.locator("#status-pendencias")).toHaveText("3 pendentes");
  await expect(page.locator("#contador-pendentes")).toHaveText("3");

  // Fechar e abrir o app: nada se perde.
  await page.reload();
  await page.getByRole("tab", { name: "Enviar" }).click();
  await expect(linha("Captações").locator("td").nth(1)).toHaveText("1");

  // 05/06 · simulador: SAC e PRICE, e entrada zero é zero (com aviso), não 20%.
  await page.getByRole("tab", { name: "Simulador" }).click();
  await page.getByLabel("Valor do imóvel (R$)").fill("400.000");
  await page.getByLabel("Entrada (R$)").fill("0");
  await page.getByLabel("Taxa de juros do banco (% ao ano)").fill("10,5");
  await page.getByRole("button", { name: "Simular" }).click();
  const resultado = page.locator("#resultado-simulacao");
  await expect(resultado).toContainText("R$ 400.000,00");
  await expect(resultado).toContainText("Entrada de 0,0%");
  await page.getByLabel("Sistema").selectOption("PRICE");
  await page.getByRole("button", { name: "Simular" }).click();
  await expect(resultado).toContainText("Resultado (PRICE)");
  await page.getByLabel("Taxa de juros do banco (% ao ano)").fill("");
  await page.getByRole("button", { name: "Simular" }).click();
  await expect(resultado).toContainText("Informe a taxa de juros");

  // 08 · sem internet: o selo diz a verdade e os registros continuam pendentes no tablet.
  await context.setOffline(true);
  await enviar(page);
  await expect(page.locator("#status-conexao")).toHaveText("Sem internet");
  await expect(page.locator("#faixa-conexao")).toBeVisible();
  await expect(page.locator("#aviso")).toContainText("Sem conexão com a plataforma");
  await expect(page.locator("#status-pendencias")).toHaveText("3 pendentes");

  // Volta a internet: sincroniza de verdade com a API.
  await context.setOffline(false);
  await page.getByRole("button", { name: "Enviar agora" }).click();
  await expect(page.locator("#aviso")).toContainText("3 registro(s) enviados com sucesso para a plataforma");
  await expect(page.locator("#status-pendencias")).toHaveText("Tudo enviado");
  await expect(page.locator("#contador-pendentes")).toBeHidden();

  // O gestor vê na plataforma o que chegou.
  const resumo = await (
    await request.get(`${API}/api/imobiliaria/app-campo/resumo`, { headers: { authorization: `Bearer ${adminToken}` } })
  ).json();
  expect(resumo.porTipo).toMatchObject({ checkin: 2, captacao: 1 });
  await context.close();
});

test("02 · sem permissão de localização não há check-in", async ({ browser, request }) => {
  const { login, senha } = await criarCorretor(request);
  const context = await browser.newContext({ permissions: [], locale: "pt-BR" });
  await prepararRotas(context);
  const page = await context.newPage();
  await entrar(page, login, senha);
  await checkinLivre(page, "CN-TESTE-03");
  await expect(page.locator("#aviso")).toContainText("Check-in não registrado");
  await expect(page.locator("#lista-checkins")).toContainText("Nenhum check-in ainda.");
  await context.close();
});

test("07 · gestor vê a Equipe em Enviar; a conta abre e fecha", async ({ browser }) => {
  const context = await browser.newContext({ locale: "pt-BR" });
  await prepararRotas(context);
  const page = await context.newPage();
  await entrar(page, "admin", SENHA_ADMIN);
  await page.getByRole("tab", { name: "Enviar" }).click();
  await expect(page.locator("#aba-equipe")).toBeVisible();
  await expect(page.locator("#equipe-conteudo table")).toBeVisible();
  await page.locator("#botao-atualizar-equipe").click();
  await expect(page.locator("#equipe-conteudo table")).toBeVisible();
  // O selo de pendências leva para Enviar; "Minha conta" mostra a versão e fecha.
  await page.getByRole("tab", { name: "Agenda" }).click();
  await page.locator("#status-pendencias").click();
  await expect(page.getByRole("tab", { name: "Enviar" })).toHaveAttribute("aria-selected", "true");
  await page.getByRole("button", { name: "Minha conta" }).click();
  await expect(page.locator("#dialogo-conta")).toBeVisible();
  await expect(page.locator("#versao-app")).not.toBeEmpty();
  await page.getByRole("button", { name: "Fechar" }).click();
  await expect(page.locator("#dialogo-conta")).toBeHidden();
  await context.close();
});

test("vistoria com foto e assinatura e cliente com consentimento chegam à plataforma", async ({ browser, request }) => {
  const { login, senha, adminToken } = await criarCorretor(request);
  const context = await browser.newContext({ permissions: ["geolocation"], geolocation: GPS, locale: "pt-BR" });
  await prepararRotas(context);
  const page = await context.newPage();
  await entrar(page, login, senha);

  await page.getByRole("tab", { name: "Vistoria" }).click();
  const vistoria = page.locator("#form-vistoria");
  await vistoria.getByLabel("Imóvel (código ou endereço)").fill("CN-TESTE-04");
  await vistoria.getByLabel("Observação").first().fill("Pintura em bom estado.");
  // Atalho de ambiente: "+ Quarto" acrescenta um ambiente já com o nome; "Remover" tira.
  await page.getByRole("button", { name: "+ Quarto" }).click();
  await expect(vistoria.locator("fieldset.ambiente")).toHaveCount(2);
  await expect(vistoria.locator('[name="amb-nome"]').nth(1)).toHaveValue("Quarto");
  await vistoria.getByRole("button", { name: "Remover ambiente" }).nth(1).click();
  await expect(vistoria.locator("fieldset.ambiente")).toHaveCount(1);
  // Foto: um PNG pequeno gerado no próprio teste (sem imagem real de pessoa ou imóvel).
  const png = Buffer.from(
    "iVBORw0KGgoAAAANSUhEUgAAAAgAAAAICAIAAABLbSncAAAAEklEQVR4nGP4z8CAFWEXHbQSACj/P8Fu7N9hAAAAAElFTkSuQmCC",
    "base64",
  );
  await vistoria.locator('[name="amb-fotos"]').setInputFiles({ name: "sala.png", mimeType: "image/png", buffer: png });
  await expect(vistoria.locator(".botao-arquivo-texto").first()).toContainText("1 foto escolhida");
  await vistoria.getByText("Quem acompanhou e assinatura (opcional)").click();
  const area = page.locator("#assinatura");
  const caixa = await area.boundingBox();
  if (!caixa) throw new Error("sem área de assinatura");
  await page.mouse.move(caixa.x + 20, caixa.y + 40);
  await page.mouse.down();
  await page.mouse.move(caixa.x + 200, caixa.y + 120, { steps: 8 });
  await page.mouse.up();
  await page.getByRole("button", { name: "Salvar vistoria" }).click();
  await expect(page.locator("#aviso")).toContainText("Vistoria salva no aparelho");

  await page.getByRole("tab", { name: "Cadastrar" }).click();
  await page.getByRole("button", { name: "Cliente", exact: true }).click();
  const cliente = page.locator("#form-cliente");
  await cliente.getByLabel("Nome").fill(nomeFicticio());
  await cliente.getByLabel("Telefone (com DDD)").fill("65988887777");
  await page.getByRole("button", { name: "Salvar cliente" }).click();
  await expect(page.locator("#erros-cliente")).toContainText("Consentimento do cliente");
  await cliente.getByLabel("O cliente autorizou ser contatado").check();
  await page.getByRole("button", { name: "Salvar cliente" }).click();
  await expect(page.locator("#aviso")).toContainText("Cliente salvo no aparelho");

  await enviar(page);
  await expect(page.locator("#aviso")).toContainText("2 registro(s) enviados com sucesso para a plataforma");
  const resumo = await (
    await request.get(`${API}/api/imobiliaria/app-campo/resumo`, { headers: { authorization: `Bearer ${adminToken}` } })
  ).json();
  expect(resumo.porTipo.vistoria).toBeGreaterThanOrEqual(1);
  expect(resumo.porTipo.cliente).toBeGreaterThanOrEqual(1);
  await context.close();
});

test("C05 · sem internet, só quem já entrou e tem PIN usa o app, e cada registro guarda o autor", async ({
  browser,
  request,
}) => {
  const { login, senha, adminToken } = await criarCorretor(request);
  const context = await browser.newContext({ permissions: ["geolocation"], geolocation: GPS, locale: "pt-BR" });
  await prepararRotas(context);
  const page = await context.newPage();

  // Tablet novo: não há modo offline sem login.
  await page.goto(`${ORIGEM}/app-campo/index.html`);
  await expect(page.getByRole("button", { name: "Trabalhar sem internet (com PIN)" })).toBeHidden();

  // PIN fraco é recusado; depois cria um válido e sai.
  await page.getByLabel("Usuário").fill(login);
  await page.getByLabel("Senha", { exact: true }).fill(senha);
  await page.getByRole("button", { name: "Entrar" }).click();
  await page.getByLabel("Novo PIN").fill("1234");
  await page.getByLabel("Repita o PIN").fill("1234");
  await page.getByRole("button", { name: "Salvar PIN" }).click();
  await expect(page.locator("#erro-pin")).toContainText("sequência");
  await page.getByLabel("Novo PIN").fill("7351");
  await page.getByLabel("Repita o PIN").fill("7351");
  await page.getByRole("button", { name: "Salvar PIN" }).click();
  await expect(page.getByRole("tab", { name: "Agenda" })).toBeVisible();
  await sair(page);

  // Sem internet: PIN errado não entra; o certo entra identificado.
  await context.setOffline(true);
  await page.reload();
  await page.getByRole("button", { name: "Trabalhar sem internet (com PIN)" }).click();
  await page.getByLabel("PIN", { exact: true }).fill("0000");
  await page.getByRole("button", { name: "Continuar sem internet" }).click();
  await expect(page.locator("#erro-offline")).toContainText("PIN errado");
  await page.getByLabel("PIN", { exact: true }).fill("7351");
  await page.getByRole("button", { name: "Continuar sem internet" }).click();
  await expect(page.locator("#banner-offline")).toBeVisible();
  await expect(page.locator("#banner-offline-nome")).not.toBeEmpty();
  // Sem login de rede, "Enviar agora" explica o que fazer em vez de ficar mudo.
  await enviar(page);
  await expect(page.locator("#aviso")).toContainText("entre de novo com usuário e senha");
  await page.getByRole("tab", { name: "Agenda" }).click();
  await checkinLivre(page, "CN-OFFLINE-01");
  await expect(page.locator("#aviso")).toContainText("Check-in salvo");

  // Volta a internet: entra com senha e o registro vai em nome dele.
  await context.setOffline(false);
  page.once("dialog", (d) => d.accept());
  await sair(page);
  await page.getByLabel("Usuário").fill(login);
  await page.getByLabel("Senha", { exact: true }).fill(senha);
  await page.getByRole("button", { name: "Entrar" }).click();
  await expect(page.getByRole("tab", { name: "Agenda" })).toBeVisible();
  await enviar(page);
  await expect(page.locator("#aviso")).toContainText("1 registro(s) enviados com sucesso");
  const resumo = await (
    await request.get(`${API}/api/imobiliaria/app-campo/resumo`, { headers: { authorization: `Bearer ${adminToken}` } })
  ).json();
  expect(Object.values(resumo.porAutor).some((t) => (t as Record<string, number>).checkin >= 1)).toBe(true);
  await context.close();
});
