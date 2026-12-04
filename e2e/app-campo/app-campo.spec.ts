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
  await expect(page.getByRole("heading", { name: "Entrar" })).toBeVisible();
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
  await expect(page.locator("#status-pendencias")).toHaveText("3 a enviar");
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
  await expect(page.locator("#status-pendencias")).toHaveText("3 a enviar");

  // Volta a internet: o app envia sozinho a fila (sem tocar em nada) e a plataforma confirma cada registro.
  await context.setOffline(false);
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

// ---------- Avaliação do APK 5.5.0: critérios de aceite dos itens P0 e P1 ----------

const resumoAdmin = async (request: import("@playwright/test").APIRequestContext, token: string) =>
  (
    await request.get(`${API}/api/imobiliaria/app-campo/resumo`, { headers: { authorization: `Bearer ${token}` } })
  ).json();

/** Imagens sintéticas (ruído) geradas no próprio navegador: sem foto real de pessoa ou imóvel. */
async function fotosRuido(page: Page, qtd: number, largura = 900, altura = 675) {
  const lista = await page.evaluate(
    ({ qtd, largura, altura }) =>
      Array.from({ length: qtd }, (_, n) => {
        const c = document.createElement("canvas");
        c.width = largura;
        c.height = altura;
        const ctx = c.getContext("2d") as CanvasRenderingContext2D;
        const img = ctx.createImageData(largura, altura);
        for (let i = 0; i < img.data.length; i++) img.data[i] = (Math.imul(i + 1, 2654435761 + n * 97) >>> 24) & 255;
        ctx.putImageData(img, 0, 0);
        return c.toDataURL("image/png").split(",")[1] as string;
      }),
    { qtd, largura, altura },
  );
  return lista.map((b64, i) => ({ name: `ruido-${i}.png`, mimeType: "image/png", buffer: Buffer.from(b64, "base64") }));
}

test("P0 · no mesmo aparelho, a conta B não vê nem descarta os dados da conta A", async ({ browser, request }) => {
  const a = await criarCorretor(request);
  const b = await criarCorretor(request);
  const context = await browser.newContext({ permissions: ["geolocation"], geolocation: GPS, locale: "pt-BR" });
  await prepararRotas(context);
  const page = await context.newPage();

  await entrar(page, a.login, a.senha, "7351");
  await checkinLivre(page, "CN-ISOLA-A");
  await expect(page.locator("#lista-checkins li")).toHaveCount(1);
  await expect(page.locator("#status-pendencias")).toHaveText("1 a enviar");
  page.once("dialog", (d) => d.accept());
  await sair(page);

  await entrar(page, b.login, b.senha, "8264");
  await expect(page.locator("#lista-checkins")).toContainText("Nenhum check-in ainda.");
  await expect(page.locator("#status-pendencias")).toHaveText("Tudo enviado");
  await page.getByRole("tab", { name: "Enviar" }).click();
  await expect(page.locator("#sinc-fila")).toContainText("Nada na fila.");
  await expect(page.locator("#sinc-recusados")).toContainText("Nenhum.");
  await expect(page.locator("#sinc-situacao")).toContainText("1 registro(s) de outra pessoa");
  await expect(page.locator("#aba-sincronizacao")).not.toContainText("CN-ISOLA-A");

  // B sem internet (com o PIN dele) também não vê nada de A.
  await sair(page);
  await context.setOffline(true);
  await page.reload();
  await page.getByRole("button", { name: "Trabalhar sem internet (com PIN)" }).click();
  await page.locator("#offline-usuario").selectOption({ index: 1 }); // A entrou primeiro; B é o segundo.
  await page.getByLabel("PIN", { exact: true }).fill("8264");
  await page.getByRole("button", { name: "Continuar sem internet" }).click();
  await expect(page.locator("#banner-offline")).toBeVisible();
  await expect(page.locator("#lista-checkins")).toContainText("Nenhum check-in ainda.");
  await expect(page.locator("#status-pendencias")).toHaveText("Tudo enviado");
  await context.close();
});

test("P0 · vistoria com 10 fotos: envio interrompido retoma e conclui sem duplicar", async ({ browser, request }) => {
  const { login, senha, adminToken } = await criarCorretor(request);
  const antes = await resumoAdmin(request, adminToken);
  const context = await browser.newContext({ locale: "pt-BR" });
  await prepararRotas(context);
  const page = await context.newPage();
  await entrar(page, login, senha);

  await page.getByRole("tab", { name: "Vistoria" }).click();
  const vistoria = page.locator("#form-vistoria");
  await vistoria.getByLabel("Imóvel (código ou endereço)").fill("CN-FOTOS-10");
  await page.getByRole("button", { name: "+ Quarto" }).click();
  const fotos = await fotosRuido(page, 10);
  await vistoria.locator('[name="amb-fotos"]').nth(0).setInputFiles(fotos.slice(0, 5));
  await vistoria.locator('[name="amb-fotos"]').nth(1).setInputFiles(fotos.slice(5));
  await vistoria.locator('[name="registrarPosicao"]').uncheck();
  await page.getByRole("button", { name: "Salvar vistoria" }).click();
  await expect(page.locator("#aviso")).toContainText("Vistoria salva no aparelho");

  // A 4ª foto cai (queda de rede) uma vez.
  let pedidosFoto = 0;
  await page.route(`${ORIGEM}/api/imobiliaria/app-campo/anexos`, async (route) => {
    pedidosFoto++;
    if (pedidosFoto === 4) return route.abort("internetdisconnected");
    return route.fallback();
  });
  await enviar(page);
  await expect(page.locator("#aviso")).toContainText("Envio interrompido");
  await expect(page.locator("#status-pendencias")).toHaveText("1 a enviar");
  await expect(page.locator("#sinc-fila")).toContainText("CN-FOTOS-10");

  // Reconecta: as 3 que subiram não sobem de novo; a ficha vai uma vez só.
  await page.getByRole("button", { name: "Enviar agora" }).click();
  await expect(page.locator("#aviso")).toContainText("1 registro(s) enviados com sucesso");
  expect(pedidosFoto).toBe(11);
  await page.getByRole("button", { name: "Enviar agora" }).click();
  await expect(page.locator("#aviso")).toContainText("Nada pendente");
  await expect(page.locator("#sinc-enviados")).toContainText("CN-FOTOS-10");

  const depois = await resumoAdmin(request, adminToken);
  expect(depois.porTipo.vistoria - antes.porTipo.vistoria).toBe(1);
  expect(depois.fotos - antes.fotos).toBe(10);
  await context.close();
});

test("P0 · recusado: Corrigir preserva as fotos e reenvia o mesmo registro", async ({ browser, request }) => {
  const { login, senha, adminToken } = await criarCorretor(request);
  const antes = await resumoAdmin(request, adminToken);
  const context = await browser.newContext({ locale: "pt-BR" });
  await prepararRotas(context);
  const page = await context.newPage();
  await entrar(page, login, senha);

  await page.getByRole("tab", { name: "Cadastrar" }).click();
  const f = page.locator("#form-captacao");
  await f.getByLabel("Nome do proprietário").fill(nomeFicticio());
  await f.getByLabel("Telefone do proprietário (com DDD)").fill("(65) 99999-0000");
  await f.getByLabel("Endereço do imóvel").fill(`Rua Fictícia ${randomUUID().slice(0, 4)}, 10`);
  await f.getByLabel("Bairro").fill("Bairro errado");
  await f.getByLabel("Tipo").selectOption("casa");
  await f.getByLabel("Finalidade").selectOption("venda");
  await f.locator('[name="fotos"]').setInputFiles(await fotosRuido(page, 1, 300, 200));
  await f.locator('[name="registrarPosicao"]').uncheck();
  await f.getByLabel("O proprietário autorizou").check();
  await page.getByRole("button", { name: "Salvar captação" }).click();
  await expect(page.locator("#aviso")).toContainText("Captação salva no aparelho");

  // A plataforma recusa uma vez (simulado), apontando o campo.
  const idsEnviados: string[] = [];
  let recusar = true;
  await page.route(`${ORIGEM}/api/imobiliaria/app-campo/sincronizar`, async (route) => {
    const corpo = route.request().postDataJSON();
    idsEnviados.push(...corpo.registros.map((r: { id: string }) => r.id));
    if (!recusar) return route.fallback();
    recusar = false;
    await route.fulfill({
      json: {
        ok: true,
        resultados: corpo.registros.map((r: { id: string }) => ({
          id: r.id,
          situacao: "rejeitado",
          motivo: "Campo inválido: bairro.",
        })),
      },
    });
  });
  await enviar(page);
  await expect(page.locator("#aviso")).toContainText("1 recusado(s)");
  await expect(page.locator("#sinc-recusados")).toContainText("Campo inválido: bairro.");
  await expect(page.locator("#status-pendencias")).toHaveText("1 para corrigir");
  await expect(page.locator("#contador-pendentes")).toHaveText("1");

  await page.locator("#sinc-recusados").getByRole("button", { name: "Corrigir" }).click();
  await expect(page.locator("#faixa-correcao")).toBeVisible();
  await expect(f.getByLabel("Bairro")).toHaveValue("Bairro errado");
  await expect(f.locator(".botao-arquivo-texto").first()).toContainText("1 foto(s) guardada(s)");
  await expect(f.locator('[data-previas="fotos"] .previa')).toHaveCount(1);
  await f.getByLabel("Bairro").fill("Centro");
  await page.getByRole("button", { name: "Salvar captação" }).click();
  await expect(page.locator("#aviso")).toContainText("Correção salva");
  await expect(page.locator("#faixa-correcao")).toBeHidden();

  await enviar(page);
  await expect(page.locator("#aviso")).toContainText("1 registro(s) enviados com sucesso");
  expect(idsEnviados).toHaveLength(2);
  expect(idsEnviados[0]).toBe(idsEnviados[1]);
  const depois = await resumoAdmin(request, adminToken);
  expect(depois.porTipo.captacao - antes.porTipo.captacao).toBe(1);
  expect(depois.fotos - antes.fotos).toBe(1);
  await context.close();
});

test("P1 · HTML no lugar do JSON não é 'conectada' e resposta incompleta mantém na fila", async ({
  browser,
  request,
}) => {
  const { login, senha } = await criarCorretor(request);
  const context = await browser.newContext({ permissions: ["geolocation"], geolocation: GPS, locale: "pt-BR" });
  await prepararRotas(context);
  const page = await context.newPage();
  await entrar(page, login, senha);
  await checkinLivre(page, "CN-RESPOSTA-01");

  // Resposta sem confirmação por registro: nada sai da fila.
  await page.route(`${ORIGEM}/api/imobiliaria/app-campo/sincronizar`, (route) => route.fulfill({ json: { ok: true } }));
  await enviar(page);
  await expect(page.locator("#aviso")).toContainText("sem confirmação");
  await expect(page.locator("#status-pendencias")).toHaveText("1 a enviar");
  await page.unroute(`${ORIGEM}/api/imobiliaria/app-campo/sincronizar`);

  // Portal de Wi-Fi: /saude responde 200 com HTML.
  await page.route(`${ORIGEM}/saude`, (route) =>
    route.fulfill({ status: 200, contentType: "text/html", body: "<html><body>Entre no Wi-Fi</body></html>" }),
  );
  await page.getByRole("button", { name: "Enviar agora" }).click();
  await expect(page.locator("#status-conexao")).toHaveText("Plataforma fora do ar");
  await expect(page.locator("#faixa-conexao")).toBeVisible();
  await expect(page.locator("#status-pendencias")).toHaveText("1 a enviar");
  await context.close();
});

test("P1 · captação recusa número negativo no campo e não grava duas vezes", async ({ browser, request }) => {
  const { login, senha } = await criarCorretor(request);
  const context = await browser.newContext({ locale: "pt-BR" });
  await prepararRotas(context);
  const page = await context.newPage();
  await entrar(page, login, senha);
  await page.getByRole("tab", { name: "Cadastrar" }).click();
  const f = page.locator("#form-captacao");
  await f.getByLabel("Nome do proprietário").fill(nomeFicticio());
  await f.getByLabel("Telefone do proprietário (com DDD)").fill("(65) 99999-0000");
  await f.getByLabel("Endereço do imóvel").fill("Rua Fictícia, 20");
  await f.getByLabel("Bairro").fill("Centro");
  await f.getByLabel("Tipo").selectOption("casa");
  await f.getByLabel("Finalidade").selectOption("venda");
  await f.getByText("Mais detalhes (opcional)").click();
  await f.getByLabel("Valor pretendido (R$)").fill("-100");
  await f.getByLabel("Quartos").fill("2,5");
  await f.getByLabel("Área (m²)").fill("abc");
  await f.locator('[name="registrarPosicao"]').uncheck();
  await f.getByLabel("O proprietário autorizou").check();
  await page.getByRole("button", { name: "Salvar captação" }).click();
  const erros = page.locator("#erros-captacao");
  await expect(erros).toContainText("Valor pretendido");
  await expect(erros).toContainText("Quartos");
  await expect(erros).toContainText("Área");
  // Nada foi perdido do formulário.
  await expect(f.getByLabel("Bairro")).toHaveValue("Centro");
  await f.getByLabel("Valor pretendido (R$)").fill("450.000");
  await f.getByLabel("Quartos").fill("3");
  await f.getByLabel("Área (m²)").fill("120");
  // Toque duplo: grava uma vez só.
  await page.getByRole("button", { name: "Salvar captação" }).dblclick();
  await expect(page.locator("#aviso")).toContainText("Captação salva no aparelho");
  await expect(page.locator("#status-pendencias")).toHaveText("1 a enviar");
  await context.close();
});

// ---------- v5.7: busca na base, fluxo da visita, rascunho, duplicidade, documentos, ficha e aparelhos ----------

/** Visita fictícia (sem dado real) que a agenda devolve para o teste do fluxo. */
const VISITA_FICTICIA = {
  id: "visita-ficticia-01",
  protocolo: "CN-TESTE-VISITA",
  clientePrimeiroNome: "Fulano",
  imovelCodigo: "CN-FICT-01",
  imovelTitulo: "Casa fictícia de teste",
  bairro: "Centro",
  cidade: "Cidade Fictícia",
  inicio: "2026-12-10T13:00:00.000Z",
  fim: "2026-12-10T14:00:00.000Z",
  data: "2026-12-10",
  periodo: "tarde",
};

test("v5.7 · busca o imóvel na base e a vistoria sai vinculada ao código", async ({ browser, request }) => {
  const { login, senha, adminToken } = await criarCorretor(request);
  const base = await (
    await request.get(`${API}/api/imobiliaria/app-campo/base`, { headers: { authorization: `Bearer ${adminToken}` } })
  ).json();
  const imovel = base.imoveis[0];
  expect(imovel?.codigo).toBeTruthy();
  const context = await browser.newContext({ locale: "pt-BR" });
  await prepararRotas(context);
  const page = await context.newPage();
  await entrar(page, login, senha);

  await page.getByRole("tab", { name: "Vistoria" }).click();
  const f = page.locator("#form-vistoria");
  await f.getByLabel("Imóvel (código ou endereço)").pressSequentially(imovel.codigo, { delay: 20 });
  const sugestao = page.locator("#sug-vistoria .sugestao").first();
  await expect(sugestao).toContainText(imovel.codigo);
  await sugestao.click();
  await expect(f.getByLabel("Imóvel (código ou endereço)")).toHaveValue(new RegExp(`^${imovel.codigo} · `));
  await expect(f.locator('[name="imovelCodigo"]')).toHaveValue(imovel.codigo);
  // Digitar de novo desfaz o vínculo (referência solta).
  await f.getByLabel("Imóvel (código ou endereço)").press("End");
  await f.getByLabel("Imóvel (código ou endereço)").pressSequentially(" x");
  await expect(f.locator('[name="imovelCodigo"]')).toHaveValue("");
  await context.close();
});

test("v5.7.1 · check-in livre mantém o código sugerido até a plataforma", async ({ browser, request }) => {
  const { login, senha, adminToken } = await criarCorretor(request);
  const base = await (
    await request.get(`${API}/api/imobiliaria/app-campo/base`, { headers: { authorization: `Bearer ${adminToken}` } })
  ).json();
  const imovel = base.imoveis[0];
  expect(imovel?.codigo).toBeTruthy();
  const context = await browser.newContext({ permissions: ["geolocation"], geolocation: GPS, locale: "pt-BR" });
  await prepararRotas(context);
  const page = await context.newPage();
  await entrar(page, login, senha);

  await page.locator("#bloco-checkin-livre summary").click();
  const ref = page.getByLabel("Referência (código do imóvel ou endereço)");
  await ref.pressSequentially(imovel.codigo, { delay: 30 });
  await page.locator("#sug-checkin .sugestao").first().click();
  await page.getByRole("button", { name: "Fazer check-in com GPS" }).click();
  await expect(page.locator("#aviso")).toContainText("Check-in salvo");

  const requisicao = page.waitForRequest((r) => r.url().endsWith("/app-campo/sincronizar") && r.method() === "POST");
  await enviar(page);
  expect((await requisicao).postDataJSON().registros[0].conteudo).toMatchObject({ imovelCodigo: imovel.codigo });
  await expect(page.locator("#status-pendencias")).toHaveText("Tudo enviado");
  await context.close();
});

test("v5.7 · fluxo da visita: rota, check-in, vistoria vinculada e desfecho com reagendamento", async ({
  browser,
  request,
}) => {
  const { login, senha, adminToken } = await criarCorretor(request);
  const antes = await resumoAdmin(request, adminToken);
  const context = await browser.newContext({ permissions: ["geolocation"], geolocation: GPS, locale: "pt-BR" });
  await prepararRotas(context);
  const page = await context.newPage();
  await page.route(`${ORIGEM}/api/imobiliaria/app-campo/agenda`, (route) =>
    route.fulfill({ json: { ok: true, visitas: [VISITA_FICTICIA] } }),
  );
  await entrar(page, login, senha);

  const cartao = page.locator('#lista-visitas li[data-visita="visita-ficticia-01"]');
  await expect(cartao).toContainText("Casa fictícia de teste");
  await expect(cartao.getByRole("link", { name: "🧭 Rota" })).toHaveAttribute(
    "href",
    /^https:\/\/www\.google\.com\/maps\/search\/\?api=1&query=Casa%20fict/,
  );
  await cartao.getByRole("button", { name: "Check-in" }).click();
  await expect(page.locator("#aviso")).toContainText("Check-in salvo");
  await expect(cartao.locator(".etapas")).toContainText("✓ Check-in");

  await cartao.getByRole("button", { name: "Vistoria" }).click();
  const f = page.locator("#form-vistoria");
  await expect(f.getByLabel("Imóvel (código ou endereço)")).toHaveValue("CN-FICT-01 · Casa fictícia de teste");
  await expect(page.locator("#vinculo-vistoria")).toContainText("Vinculada à visita");
  await f.locator('[name="registrarPosicao"]').uncheck();
  await page.getByRole("button", { name: "Salvar vistoria" }).click();
  await expect(page.locator("#aviso")).toContainText("Vistoria salva");

  await page.getByRole("tab", { name: "Agenda" }).click();
  await cartao.getByRole("button", { name: "Desfecho" }).click();
  const d = page.locator("#form-desfecho");
  await d.getByLabel("O que aconteceu").selectOption("reagendar");
  await page.getByRole("button", { name: "Salvar desfecho" }).click();
  await expect(page.locator("#erros-desfecho")).toContainText("Nova data");
  await d.getByLabel("Nova data da visita").fill("2026-12-12");
  await d.getByLabel("Próximo passo (opcional)").fill("Confirmar horário com o cliente");
  await page.getByRole("button", { name: "Salvar desfecho" }).click();
  await expect(page.locator("#aviso")).toContainText("pedido de reagendamento");
  await expect(cartao.locator(".etapas")).toContainText("✓ Vistoria");
  await expect(cartao.locator(".etapas")).toContainText("✓ Reagendar");

  await enviar(page);
  await expect(page.locator("#aviso")).toContainText("3 registro(s) enviados com sucesso");
  const depois = await resumoAdmin(request, adminToken);
  expect((depois.porTipo.desfecho ?? 0) - (antes.porTipo.desfecho ?? 0)).toBe(1);
  await context.close();
});

test("v5.7.1 · dois rascunhos e seus anexos voltam só para o autor após reabrir", async ({ browser, request }) => {
  const a = await criarCorretor(request);
  const b = await criarCorretor(request);
  const context = await browser.newContext({ locale: "pt-BR" });
  await prepararRotas(context);
  const page = await context.newPage();
  await entrar(page, a.login, a.senha);
  await page.getByRole("tab", { name: "Cadastrar" }).click();
  const f = page.locator("#form-captacao");
  await f.getByLabel("Endereço do imóvel").fill("Rua Fictícia do Rascunho, 7");
  await f.getByLabel("Bairro").fill("Centro");
  await f.locator('[name="fotos"]').setInputFiles(await fotosRuido(page, 2, 180, 120));
  await f.locator('[name="documentos"]').setInputFiles(await fotosRuido(page, 1, 180, 120));
  await f.getByLabel("Endereço do imóvel").fill("Rua Fictícia do Rascunho, 7");
  await page.getByRole("button", { name: "Cliente", exact: true }).click();
  const cliente = page.locator("#form-cliente");
  const nome = nomeFicticio();
  await cliente.getByLabel("Nome").fill(nome);
  await page.getByRole("button", { name: "Imóvel (captação)", exact: true }).click();

  // Fecha e abre o app: a sessão continua e os dois rascunhos voltam.
  await page.reload();
  await page.getByRole("tab", { name: "Cadastrar" }).click();
  await expect(f.locator(".aviso-rascunho")).toContainText("Rascunho");
  await expect(f.getByLabel("Endereço do imóvel")).toHaveValue("Rua Fictícia do Rascunho, 7");
  const fotos = f.locator('[data-previas="fotos"]');
  await expect(fotos.locator(".previa")).toHaveCount(2);
  await expect(f.locator('[data-previas="documentos"] .previa')).toHaveCount(1);
  await fotos.getByRole("button", { name: "Remover foto 1" }).click();
  await expect(fotos.locator(".previa")).toHaveCount(1);
  await page.getByRole("button", { name: "Cliente", exact: true }).click();
  await expect(cliente.getByLabel("Nome")).toHaveValue(nome);

  // Sair: o próximo usuário não vê nada do anterior (nem o rascunho).
  await sair(page);
  await entrar(page, b.login, b.senha);
  await page.getByRole("tab", { name: "Cadastrar" }).click();
  await expect(f.getByLabel("Endereço do imóvel")).toHaveValue("");
  await expect(f.locator(".aviso-rascunho")).toHaveCount(0);
  await expect(fotos.locator(".previa")).toHaveCount(0);
  await context.close();
});

test("v5.7 · revisão das fotos, documentos, duplicidade e ficha em PDF", async ({ browser, request }) => {
  const { login, senha, adminToken } = await criarCorretor(request);
  const antes = await resumoAdmin(request, adminToken);
  const context = await browser.newContext({ locale: "pt-BR" });
  await prepararRotas(context);
  const page = await context.newPage();
  await entrar(page, login, senha);
  await page.getByRole("tab", { name: "Cadastrar" }).click();
  const f = page.locator("#form-captacao");
  const endereco = `Rua Fictícia ${randomUUID().slice(0, 6)}, 45`;
  const preencher = async () => {
    await f.getByLabel("Nome do proprietário").fill(nomeFicticio());
    await f.getByLabel("Telefone do proprietário (com DDD)").fill("(65) 99999-0000");
    await f.getByLabel("Endereço do imóvel").fill(endereco);
    await f.getByLabel("Bairro").fill("Centro");
    await f.getByLabel("Tipo").selectOption("casa");
    await f.getByLabel("Finalidade").selectOption("venda");
    await f.locator('[name="registrarPosicao"]').uncheck();
    await f.getByLabel("O proprietário autorizou").check();
  };
  await preencher();
  // Revisão: 2 fotos escolhidas, uma removida antes de salvar.
  await f.locator('[name="fotos"]').setInputFiles(await fotosRuido(page, 2, 320, 240));
  await expect(f.locator('[data-previas="fotos"] .previa')).toHaveCount(2);
  await f.locator('[data-previas="fotos"] .previa-remover').first().click();
  await expect(f.locator('[data-previas="fotos"] .previa')).toHaveCount(1);
  await expect(f.locator(".botao-arquivo-texto").first()).toContainText("1 foto escolhida");
  // Documentos: 2 páginas.
  await f.locator('[name="documentos"]').setInputFiles(await fotosRuido(page, 2, 300, 420));
  await page.getByRole("button", { name: "Salvar captação" }).click();
  await expect(page.locator("#aviso")).toContainText("Captação salva no aparelho");
  await enviar(page);
  await expect(page.locator("#aviso")).toContainText("1 registro(s) enviados com sucesso");
  const depois = await resumoAdmin(request, adminToken);
  expect(depois.fotos - antes.fotos).toBe(3);

  // Ficha em PDF do registro confirmado: abre por link temporário.
  const [popup] = await Promise.all([
    page.waitForEvent("popup"),
    page.locator("#sinc-enviados").getByRole("button", { name: "Ficha (PDF)" }).click(),
  ]);
  expect(popup.url()).toMatch(/\/api\/imobiliaria\/app-campo\/ficha\/[0-9a-f-]{36}\.pdf\?t=/);
  expect(popup.url()).not.toContain("Fict");
  const pdf = await request.get(`${API}${new URL(popup.url()).pathname}${new URL(popup.url()).search}`);
  expect(pdf.headers()["content-type"]).toContain("application/pdf");
  await popup.close();

  // Mesma captação de novo (endereço escrito diferente): aviso de duplicidade antes de salvar.
  await page.getByRole("tab", { name: "Cadastrar" }).click();
  await f.getByLabel("Endereço do imóvel").fill(endereco.replace("Rua", "R.").replace(", 45", " nº 45"));
  await f.getByLabel("Bairro").fill("centro");
  await f.getByLabel("Bairro").blur();
  await expect(page.locator("#aviso-duplicidade-captacao")).toContainText("já existe 1 captação neste endereço");
  await context.close();
});

test("v5.7 · o gestor vê o aparelho com registro parado", async ({ browser, request }) => {
  const { login, senha, adminToken } = await criarCorretor(request);
  const context = await browser.newContext({ permissions: ["geolocation"], geolocation: GPS, locale: "pt-BR" });
  await prepararRotas(context);
  const page = await context.newPage();
  await entrar(page, login, senha);
  await checkinLivre(page, "CN-PRESO-01");
  // A plataforma não confirma: o registro fica na fila e o aparelho informa a contagem.
  await page.route(`${ORIGEM}/api/imobiliaria/app-campo/sincronizar`, (route) => route.fulfill({ json: { ok: true } }));
  const informou = page.waitForRequest((r) => r.url().endsWith("/api/imobiliaria/app-campo/aparelho"));
  await enviar(page);
  await informou;
  await page.waitForTimeout(300);
  const resumo = await resumoAdmin(request, adminToken);
  expect(
    resumo.aparelhos.some((a: { pendentes: number; versao: string }) => a.pendentes === 1 && a.versao === "5.7.1"),
  ).toBe(true);
  await context.close();
});
