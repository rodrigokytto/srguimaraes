import { expect, test } from "@playwright/test";

test("compara propostas e baixa o anexo correto sem misturar solicitações", async ({ page }, testInfo) => {
  await page.goto("/plataforma/construtora/comprador-inteligente");
  await page.getByLabel(/Usuário/i).fill("admin");
  await page.getByLabel("Senha", { exact: true }).fill("Senha-equipe-ficticia-E2E");
  await page.getByRole("button", { name: "Entrar", exact: true }).click();
  await expect(page.getByRole("heading", { name: "Comprador Inteligente", exact: true })).toBeVisible();
  const proposta = {
    versao: 1,
    itens: [{ precoUnitarioCentavos: 10000, marca: "Marca fictícia" }],
    freteCentavos: 2500,
    descargaCentavos: 500,
    adicionaisCentavos: 0,
    descontoCentavos: 1000,
    totalCentavos: 22000,
    prazoDias: 3,
    validadeAte: "2099-12-01",
    pagamento: "Sem cobrança",
    tipoFrete: "CIF",
    observacoes: "Sem valor comercial",
    confirmado: true,
    recebidaEm: "2026-11-12T13:29:00Z",
  };
  const convite = (id: string, extra: Record<string, unknown> = {}) => ({
    id,
    solicitacaoId: "teste",
    fornecedorNome: `Fornecedor fictício ${id}`,
    estado: "enviado",
    anexos: [],
    proposta,
    ...extra,
  });
  const dados = {
    solicitacoes: [
      {
        id: "teste",
        titulo: "Comparação fictícia",
        destino: "Local fictício",
        prazoResposta: "2099-12-01",
        itens: [{ descricao: "Material de teste", quantidade: 2, unidade: "un" }],
      },
    ],
    convites: [
      convite("A", { anexos: [{ id: "anexo-a", nome: "proposta-a.pdf", mime: "application/pdf", bytes: 10 }] }),
      convite("B", {
        proposta: {
          ...proposta,
          totalCentavos: 23000,
          freteCentavos: 3500,
          prazoDias: 5,
          tipoFrete: "FOB",
          validadeAte: "2020-01-01",
        },
        estado: "revogado",
      }),
      convite("C", { proposta: null }),
      convite("OUTRA", { solicitacaoId: "outra" }),
    ],
  };
  let baixou = false;
  await page.route("**/trpc/**", async (route) => {
    const chamadas = new URL(route.request().url()).pathname.split("/").pop()!.split(",");
    if (!chamadas.some((c) => c.includes("solicitacoesRegionais") || c.includes("baixarAnexoFornecedor")))
      return route.continue();
    const resposta = chamadas.map((c) => {
      if (c.includes("baixarAnexoFornecedor")) {
        const entrada = route.request().postData() ?? "";
        expect(entrada).toContain("anexo-a");
        expect(entrada).toContain('"conviteId":"A"');
        baixou = true;
        return {
          result: {
            data: {
              nome: "proposta-a.pdf",
              mime: "application/pdf",
              conteudoBase64: Buffer.from("PDF fictício de teste").toString("base64"),
            },
          },
        };
      }
      if (c.includes("solicitacoesRegionais")) return { result: { data: dados } };
      if (c.includes("fornecedoresRegionais")) return { result: { data: [] } };
      throw new Error(`Chamada não prevista: ${c}`);
    });
    await route.fulfill({ json: resposta });
  });
  await page.getByRole("button", { name: "Cotações e propostas", exact: true }).click();
  await expect(page.getByRole("heading", { name: "Comparação fictícia", exact: true })).toBeVisible();
  await page.getByText("Comparar propostas · 2 recebidas de 3 fornecedores convidados", { exact: true }).click();
  const quadro = page.getByRole("region", { name: "Comparação de propostas desta solicitação", exact: true });
  await expect(quadro).toContainText("220,00");
  await expect(quadro).toContainText("230,00");
  await expect(quadro).toContainText("3 dias corridos");
  await expect(quadro).toContainText("5 dias corridos");
  await expect(quadro).toContainText("Proposta vencida");
  await expect(quadro).toContainText("Acesso revogado");
  await expect(quadro).toContainText("Aguardando proposta");
  await expect(quadro).not.toContainText("Fornecedor fictício OUTRA");
  await quadro.focus();
  await expect(quadro).toBeFocused();
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  const download = page.waitForEvent("download");
  await quadro.getByRole("button", { name: "Baixar proposta-a.pdf — Fornecedor fictício A", exact: true }).click();
  expect((await download).suggestedFilename()).toBe("proposta-a.pdf");
  expect(baixou).toBe(true);
  await expect(page.getByRole("status")).toContainText("Anexo preparado");
  await quadro.screenshot({ path: testInfo.outputPath("comparacao.png") });
});
