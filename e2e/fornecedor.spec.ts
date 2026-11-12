import { expect, test } from "@playwright/test";

// Marca fictícia local: os testes da página do fornecedor não dependem do catálogo imobiliário.
test.beforeEach(async ({ page }) => {
  await page.route("**/trpc/imobiliaria.publico.site*", (route) => {
    const respostas = new URL(route.request().url()).pathname
      .split("/")
      .pop()!
      .split(",")
      .map(() => ({
        result: {
          data: {
            marca: {
              cores: {
                primaria: "#0080a9",
                primariaEscura: "#00506a",
                grafite: "#17211d",
                fundo: "#f4f6f4",
                destaque: "#ffc857",
              },
            },
          },
        },
      }));
    return route.fulfill({ json: respostas });
  });
});

test("convite do fornecedor exige acesso individual", async ({ page }) => {
  await page.goto("/fornecedor/cotacao");
  await expect(page.getByRole("heading", { name: "Proposta para a Casa Nova" })).toBeVisible();
  await expect(page.getByRole("alert")).toContainText("link individual");
  await expect(page.getByRole("button", { name: "Enviar proposta", exact: true })).toHaveCount(0);
});

test("fornecedor informa custos e prazo, anexa documento e envia proposta", async ({ page }, testInfo) => {
  let proposta: Record<string, unknown> | null = null;
  const painel = {
    fornecedor: "Fornecedor fictício",
    solicitacao: {
      titulo: "Insumos da obra fictícia",
      destino: "Endereço de teste",
      prazoResposta: "2026-12-01",
      itens: [{ descricao: "Material de teste", quantidade: 2, unidade: "un" }],
    },
    proposta: null as unknown,
    anexos: [] as { id: string; nome: string; bytes: number }[],
    anexosDisponiveis: true,
  };
  await page.route("**/api/fornecedor/**", async (route) => {
    expect(route.request().headers().authorization).toBe("Bearer convite-ficticio-e2e");
    const url = route.request().url();
    if (url.endsWith("/proposta")) {
      proposta = route.request().postDataJSON();
      painel.proposta = { ...proposta, versao: 1, totalCentavos: 2500 };
    }
    if (url.endsWith("/anexo")) {
      const d = route.request().postDataJSON();
      painel.anexos = [{ id: "arquivo-ficticio", nome: d.nome, bytes: 20 }];
    }
    await route.fulfill({ json: url.endsWith("/acessar") ? painel : { ok: true } });
  });
  await page.goto("/fornecedor/cotacao#acesso=convite-ficticio-e2e");
  await expect(page.getByText("Insumos da obra fictícia", { exact: true })).toBeVisible();
  expect(page.url()).not.toContain("convite-ficticio");
  await page.getByLabel("Quantidade ofertada", { exact: true }).fill("2");
  await page.getByLabel("Unidade ofertada", { exact: true }).fill("un");
  await page.getByRole("combobox", { name: "Impostos deste item", exact: true }).selectOption("incluidos");
  await page.getByLabel("Valor total dos impostos do item (R$)").fill("2");
  await page.getByLabel("Preço unitário (R$)").fill("10");
  await page.getByLabel("Marca, modelo ou especificação ofertada").fill("Marca de teste");
  await page.getByLabel("Frete (R$)", { exact: true }).fill("5");
  await page.getByLabel("Descarga (R$)").fill("0");
  await page.getByLabel("Outros adicionais não inclusos (sem repetir impostos dos itens) (R$)").fill("0");
  await page.getByLabel("Desconto (R$)").fill("0");
  await page.getByLabel("Modalidade de frete").selectOption("CIF");
  await page.getByLabel("Prazo de entrega em dias corridos após aprovação").fill("3");
  await page.getByLabel("Validade da proposta").fill("2026-12-01");
  await page.getByLabel("Condições de pagamento").fill("À vista");
  await page.getByLabel("Anexar proposta, especificações ou condições de entrega").setInputFiles({
    name: "proposta-ficticia.pdf",
    mimeType: "application/pdf",
    buffer: Buffer.from("arquivo fictício para teste de interface"),
  });
  await expect(page.getByText(/proposta-ficticia.pdf —/)).toBeVisible();
  await page.getByLabel("Confirmo os valores, prazos e condições informados.").check();
  await page.getByRole("button", { name: "Enviar proposta", exact: true }).click();
  await expect(page.getByRole("status")).toContainText("Proposta recebida");
  expect(proposta).toMatchObject({
    freteCentavos: 500,
    prazoDias: 3,
    confirmado: true,
    itens: [
      {
        precoUnitarioCentavos: 1000,
        marca: "Marca de teste",
        quantidade: 2,
        unidade: "un",
        tributacao: { situacao: "incluidos", valorCentavos: 200 },
      },
    ],
  });
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  await page.screenshot({ path: testInfo.outputPath("proposta-recebida.png"), fullPage: true });
});

test("equipe cadastra fornecedor e solicitação persistidos, sem enviar e-mail", async ({ page }, testInfo) => {
  await page.unroute("**/trpc/imobiliaria.publico.site*");
  await page.goto("/plataforma/construtora/comprador-inteligente");
  await page.getByLabel(/Usuário/i).fill("admin");
  await page.getByLabel("Senha", { exact: true }).fill("Senha-equipe-ficticia-E2E");
  await page.getByRole("button", { name: "Entrar", exact: true }).click();
  await expect(page.getByRole("heading", { name: "Comprador Inteligente", exact: true })).toBeVisible();
  await expect(page.getByText("12 / 12 Regulares", { exact: true })).toHaveCount(0);
  await page.getByRole("button", { name: "Simulações — dados de exemplo", exact: true }).click();
  await expect(
    page.getByRole("heading", { name: "Demonstração — sem validade operacional", exact: true }),
  ).toBeVisible();
  await expect(page.getByRole("button", { name: "Curva J & Gráfico de Payback", exact: true })).toBeVisible();
  await page.getByRole("button", { name: "Cotações e propostas", exact: true }).click();
  await expect(page.getByRole("heading", { name: "Demonstração — sem validade operacional", exact: true })).toHaveCount(
    0,
  );
  await page.getByRole("button", { name: "Cadastro de fornecedores", exact: true }).click();
  const nome = `Fornecedor fictício ${testInfo.project.name}`;
  await page.getByLabel("Nome da empresa", { exact: true }).fill(nome);
  await page
    .getByLabel("CNPJ", { exact: true })
    .fill(testInfo.project.name === "desktop" ? "12345678000195" : "12345678000276");
  await page.getByLabel("Cidade", { exact: true }).fill("Cidade fictícia");
  await page.getByLabel("E-mail comercial", { exact: true }).fill("fornecedor@example.test");
  await page.getByLabel("Produtos e serviços, separados por vírgula").fill("Materiais");
  await page.getByRole("button", { name: "Cadastrar fornecedor", exact: true }).click();
  await expect(page.getByRole("status")).toContainText(["Fornecedor cadastrado"]);
  await page.getByRole("button", { name: "Cotações e propostas", exact: true }).click();
  const titulo = `Cotação fictícia ${testInfo.project.name}`;
  await page.getByLabel("Título / obra", { exact: true }).fill(titulo);
  await page.getByLabel("Local completo da entrega e CEP").fill("Canteiro fictício, CEP não operacional");
  await page.getByLabel("Prazo para responder").fill(new Date(Date.now() + 5 * 86400000).toISOString().slice(0, 10));
  await page.getByLabel("Descrição e especificações").fill("Insumo de teste");
  await page.getByLabel("Quantidade", { exact: true }).fill("2");
  await page.getByLabel("Unidade", { exact: true }).fill("un");
  await page.getByRole("button", { name: "Salvar solicitação", exact: true }).click();
  await expect(page.getByRole("heading", { name: titulo, exact: true })).toBeVisible();
  await page.reload();
  await expect(page.getByRole("heading", { name: titulo, exact: true })).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  await page.screenshot({ path: testInfo.outputPath("solicitacao-equipe.png"), fullPage: true });
  await page.goto("/plataforma/construtora/suprimentos");
  await page.getByRole("button", { name: "Cotar IA", exact: true }).first().click();
  await expect(page.getByRole("heading", { name: "Comprador Inteligente", exact: true })).toBeVisible();
  await expect(page.getByLabel("Descrição e especificações")).not.toHaveValue("");
  await page.getByRole("button", { name: "Catálogo de materiais", exact: true }).click();
  await expect(page.getByRole("region", { name: "Catálogo Oficial de Materiais e Serviços MT" })).toBeVisible();
});
