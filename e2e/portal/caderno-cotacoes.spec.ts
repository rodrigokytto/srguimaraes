import { expect, test } from "@playwright/test";

const dia = (n: number) => {
  const d = new Date();
  d.setUTCDate(d.getUTCDate() + n);
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "America/Cuiaba",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(d);
};
const arquivo = () => {
  const demanda = {
    referenciaTecnica: "CIMENTO-TESTE",
    marca: "Marca fictícia",
    modelo: "Linha fictícia",
    unidade: "kg",
    quantidade: 100,
    destinoCep: "78300000",
    necessariaEm: dia(20),
    condicaoPagamento: "avista",
  };
  return {
    versao: 1,
    rotulo: `Cotação fictícia ${Date.now()}`,
    demanda,
    cotacoes: [
      {
        id: "local",
        fornecedor: "Loja fictícia local",
        cidadeOrigem: "Tangará da Serra",
        referenciaTecnica: demanda.referenciaTecnica,
        marca: demanda.marca,
        modelo: demanda.modelo,
        unidade: demanda.unidade,
        conteudoEmbalagem: 50,
        minimoEmbalagens: 1,
        precoEmbalagemCentavos: 4000,
        freteCentavos: 1000,
        descargaCentavos: 0,
        adicionaisCentavos: 0,
        descontoCentavos: 0,
        custosConfirmados: true,
        estoqueEmbalagens: 10,
        entregaEm: dia(10),
        prazoConfirmado: true,
        cotadaEm: dia(0),
        validaAte: dia(7),
        destinoCep: demanda.destinoCep,
        condicaoPagamento: "avista",
        evidencia: "Proposta fictícia E2E",
        natureza: "cotacao_fornecedor",
      },
    ],
  };
};
test("caderno: importa, exige conferência, compara, persiste, evita duplicata e arquiva", async ({
  page,
  request,
}, info) => {
  const resposta = await request.post("/painel/entrar", {
    data: { site: "guimaraes", usuario: "admin", senha: "Senha-equipe-ficticia-E2E" },
  });
  expect(resposta.ok()).toBe(true);
  await page.addInitScript(
    ({ token, expiraEm }) => sessionStorage.setItem("painel-token", JSON.stringify({ token, expiraEm })),
    await resposta.json(),
  );
  await page.goto("/plataforma/construtora/suprimentos");
  await page
    .getByRole("navigation", { name: "Seções de suprimentos" })
    .getByRole("link", { name: "Caderno de cotações", exact: true })
    .click();
  const c = page.getByRole("region", { name: "Caderno de cotações de fornecedores", exact: true });
  const dados = arquivo();
  const importar = c.getByRole("form", { name: "Importar propostas de fornecedores" });
  const subir = async () => {
    await importar.getByLabel(/Arquivo de propostas/).setInputFiles({
      name: "propostas.json",
      mimeType: "application/json",
      buffer: Buffer.from(JSON.stringify(dados)),
    });
    await importar.getByRole("checkbox").check();
    await importar.getByRole("button", { name: "Importar propostas", exact: true }).click();
    await expect(c.getByRole("heading", { name: dados.rotulo, exact: true })).toBeVisible();
  };
  await subir();
  const conferir = c.getByRole("form", { name: "Conferir Loja fictícia local", exact: true });
  await expect(conferir.locator('[name="custos"]')).not.toBeChecked();
  await expect(conferir.locator('[name="prazo"]')).not.toBeChecked();
  await c.getByRole("button", { name: "Comparar propostas salvas" }).click();
  const resultado = c.getByRole("region", { name: "Comparação de propostas salvas" });
  await expect(resultado).toContainText("Nenhuma proposta atende");
  await conferir.locator('[name="custos"]').check();
  await conferir.locator('[name="prazo"]').check();
  await conferir.locator('[name="estoque"]').check();
  await conferir.getByLabel("Referência da conferência").fill("Conferido com fornecedor fictício");
  await conferir.getByLabel("Confirmo esta revisão das condições recebidas.").check();
  await conferir.getByRole("button").click();
  await expect(c).toContainText("Conferência registrada");
  await c.getByRole("button", { name: "Comparar propostas salvas" }).click();
  await expect(resultado).toContainText("90,00");
  const proposta = c.getByRole("article", { name: "Proposta Loja fictícia local" });
  await proposta.locator("summary").filter({ hasText: "Completar ou corrigir condições recebidas" }).click();
  const complemento = proposta.getByRole("form", { name: "Completar Loja fictícia local" });
  await complemento.getByLabel("Frete do lote (R$)", { exact: true }).fill("20");
  await complemento.getByLabel("Referência das condições recebidas").fill("Novo frete fictício do fornecedor");
  await complemento.getByRole("checkbox").check();
  await complemento.getByRole("button").click();
  await expect(c).toContainText("conferência anterior foi invalidada");
  await expect(conferir.locator('[name="custos"]')).not.toBeChecked();
  for (const n of ["custos", "prazo", "estoque"]) await conferir.locator(`[name="${n}"]`).check();
  await conferir.getByLabel("Referência da conferência").fill("Conferência após alteração fictícia");
  await conferir.getByLabel("Confirmo esta revisão das condições recebidas.").check();
  await conferir.getByRole("button").click();
  await c.getByRole("button", { name: "Comparar propostas salvas" }).click();
  await expect(resultado).toContainText("100,00");
  await page.reload();
  await c.getByRole("button", { name: `Abrir ${dados.rotulo}`, exact: true }).click();
  await expect(c.getByRole("form", { name: "Conferir Loja fictícia local" }).locator('[name="custos"]')).toBeChecked();
  await subir();
  await expect(c.getByRole("button", { name: `Abrir ${dados.rotulo}`, exact: true })).toHaveCount(1);
  await c.locator("summary").filter({ hasText: "Arquivar este caderno" }).click();
  await c.getByRole("button", { name: "Confirmar arquivamento", exact: true }).click();
  await expect(c.getByRole("button", { name: "Comparar propostas salvas" })).toHaveCount(0);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth)).toBe(
    true,
  );
  await c.screenshot({ path: info.outputPath("caderno.png") });
});
test("CSV e Central: importa modelo tabular e registra andamento sem ativar a integração", async ({
  page,
  request,
}) => {
  const r = await request.post("/painel/entrar", {
    data: { site: "guimaraes", usuario: "admin", senha: "Senha-equipe-ficticia-E2E" },
  });
  await page.addInitScript(
    ({ token, expiraEm }) => sessionStorage.setItem("painel-token", JSON.stringify({ token, expiraEm })),
    await r.json(),
  );
  await page.goto("/plataforma/construtora/suprimentos?painel=caderno");
  const c = page.getByRole("region", { name: "Caderno de cotações de fornecedores" });
  const a = arquivo();
  const campos = {
    ...Object.fromEntries(Object.entries(a.demanda).map(([k, v]) => [`demanda.${k}`, v])),
    ...Object.fromEntries(Object.entries(a.cotacoes[0]!).map(([k, v]) => [`cotacao.${k}`, v])),
  };
  const csv = `${Object.keys(campos).join(";")}\n${Object.values(campos)
    .map((v) => `"${String(v).replaceAll('"', '""')}"`)
    .join(";")}`;
  const f = c.getByRole("form", { name: "Importar propostas de fornecedores" });
  await f
    .getByLabel(/Arquivo de propostas/)
    .setInputFiles({ name: "propostas.csv", mimeType: "text/csv", buffer: Buffer.from(csv) });
  await f.getByRole("checkbox").check();
  await f.getByRole("button", { name: "Importar propostas", exact: true }).click();
  await expect(c.getByRole("heading", { name: "Propostas importadas de CSV", exact: true })).toBeVisible();
  await page.goto("/plataforma/integracoes");
  const central = page.getByRole("region", { name: "Habilitação de fontes para compras" });
  await central
    .locator("summary")
    .filter({ hasText: /^Magalu Empresas/ })
    .click();
  const andamento = central.getByRole("form", { name: "Andamento Magalu Empresas" });
  await andamento.getByLabel("Etapa declarada pela equipe").selectOption("solicitado");
  await andamento
    .getByLabel("Referência do andamento (sem credenciais)")
    .fill("Solicitação fictícia de teste, sem envio externo");
  await andamento.getByRole("checkbox").check();
  await andamento.getByRole("button").click();
  await expect(central).toContainText("Nenhuma conexão ou coleta foi ativada");
  await page.reload();
  await expect(central.locator("summary").filter({ hasText: /^Magalu Empresas/ })).toContainText(
    "Solicitação registrada",
  );
});
