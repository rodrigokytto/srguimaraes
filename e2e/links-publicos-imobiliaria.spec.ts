import { expect, test } from "@playwright/test";

// Páginas públicas abertas por link com token: "Guimarães, vida nova" (pós-chave) e o aceite da rede de parcerias.
// O servidor é simulado pelas rotas abaixo (page.route), como nos outros testes de tela.

const TOKEN = "A".repeat(32);
const HASH = "b".repeat(64);
const json = (corpo: unknown, status = 200) => ({
  status,
  contentType: "application/json",
  body: JSON.stringify(corpo),
});

test("Guimarães: checklist do link, marcar item e lembretes", async ({ page }) => {
  let feito = false;
  const visao = () => ({
    ok: true,
    checklist: {
      imovel: { titulo: "Casa de teste", bairro: "Bairro Teste", cidade: "Cidade Teste" },
      tipoNegocio: "venda",
      entregaEm: "2026-11-20",
      itens: [
        {
          id: "luz",
          grupo: "contas",
          titulo: "Transferir a conta de luz",
          instrucao: "Peça a troca de titularidade na distribuidora.",
          prazoSugerido: "2026-11-27",
          link: null,
          feito,
        },
      ],
      lembretes: [{ id: "l1", titulo: "Caixa d'água", texto: "Limpeza a cada 6 meses.", data: "2027-05-20" }],
      pedidosResolve: [],
      ofertaResolve: null,
      aviso: "Lembretes respeitam o limite de contato do grupo.",
    },
  });
  await page.route("**/api/publico/pos-chave/**", async (route) => {
    if (route.request().method() === "POST") {
      expect(route.request().postDataJSON()).toEqual({ feito: !feito });
      feito = !feito;
    }
    await route.fulfill(json(visao()));
  });

  await page.goto(`/casa-nova/${TOKEN}?site=guimaraes`);
  await expect(page.getByRole("heading", { name: "Guimarães, vida nova" })).toBeVisible();
  await expect(page.getByText("0 de 1 itens feitos")).toBeVisible();
  const item = page.getByRole("checkbox", { name: /Transferir a conta de luz/ });
  await item.click();
  await expect(page.getByText("1 de 1 itens feitos")).toBeVisible();
  await expect(item).toBeChecked();
  await expect(page.getByText(/Caixa d'água/)).toBeVisible();
  // Sem consentimento de compartilhamento no grupo, nada de oferta da Resolve.
  await expect(page.getByText(/Serviços da Resolve/)).toHaveCount(0);
});

test("Guimarães: link inválido mostra a mensagem do servidor", async ({ page }) => {
  await page.route("**/api/publico/pos-chave/**", (route) =>
    route.fulfill(json({ ok: false, erro: "Link inválido ou expirado." }, 404)),
  );
  await page.goto(`/casa-nova/${TOKEN}?site=guimaraes`);
  await expect(page.getByText("Link inválido ou expirado.")).toBeVisible();
});

test("parceria: lê o termo, aceita com o nome e abre a área da parceira", async ({ page }) => {
  let corpoAceite: Record<string, unknown> | null = null;
  let acessoUsado = "";
  await page.route(`**/api/publico/parcerias/convites/${TOKEN}/aceitar**`, async (route) => {
    corpoAceite = route.request().postDataJSON();
    await route.fulfill(
      json({
        ok: true,
        parceiroId: "p1",
        aceite: { hashTermoSha256: HASH, aceitoEm: "2026-11-27T15:00:00.000Z", tipoAssinatura: "eletronica_simples" },
        tokenAcesso: "C".repeat(32),
      }),
    );
  });
  await page.route(`**/api/publico/parcerias/convites/${TOKEN}?**`, (route) =>
    route.fulfill(
      json({
        ok: true,
        convite: {
          nomeImobiliaria: "Imobiliária Parceira Teste",
          creci: "J-0000",
          percentualComissaoPadrao: 6,
          splitCaptadorPct: 60,
          splitParceiraPct: 40,
          validoAte: "2026-12-12T12:00:00.000Z",
        },
        termo: { versao: "co-corretagem-v1", texto: "TERMO DE PARCERIA E CO-CORRETAGEM IMOBILIÁRIA", hashSha256: HASH },
      }),
    ),
  );
  await page.route("**/api/publico/parcerias/imoveis**", async (route) => {
    acessoUsado = route.request().headers()["x-acesso-parceira"] ?? "";
    await route.fulfill(json({ ok: true, imoveis: [], total: 0 }));
  });

  await page.goto(`/parcerias/aceitar/${TOKEN}?site=guimaraes`);
  await expect(page.getByRole("heading", { name: "Convite para a rede de parcerias" })).toBeVisible();
  await expect(page.getByText("60% para a imobiliária captadora")).toBeVisible();
  await expect(page.getByText("TERMO DE PARCERIA E CO-CORRETAGEM IMOBILIÁRIA")).toBeVisible();

  const aceitar = page.getByRole("button", { name: "Aceitar o termo" });
  await expect(aceitar).toBeDisabled();
  await page.getByLabel("Nome do responsável").fill("Responsável Teste");
  await page.getByLabel("CPF ou CNPJ do responsável").fill("00000000000");
  await page.getByRole("checkbox", { name: /Li e concordo/ }).check();
  await aceitar.click();

  await expect(page.getByText(/Aceite registrado em/)).toBeVisible();
  expect(corpoAceite).toMatchObject({ nomeResponsavel: "Responsável Teste", hashTermo: HASH, concordo: true });

  await page.getByRole("link", { name: "Abrir a área da parceira" }).click();
  await expect(page.getByText("Nenhum imóvel liberado para parceria no momento.")).toBeVisible();
  expect(acessoUsado).toBe("C".repeat(32));
  // O token de acesso nunca vai na URL.
  expect(page.url()).not.toContain("C".repeat(32));
});

test("parceria: convite vencido mostra a recusa do servidor", async ({ page }) => {
  await page.route(`**/api/publico/parcerias/convites/${TOKEN}?**`, (route) =>
    route.fulfill(json({ ok: false, erro: "Convite inválido ou expirado." }, 404)),
  );
  await page.goto(`/parcerias/aceitar/${TOKEN}?site=guimaraes`);
  await expect(page.getByRole("alert")).toHaveText("Convite inválido ou expirado.");
});
