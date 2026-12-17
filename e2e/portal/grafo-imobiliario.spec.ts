import { randomUUID } from "node:crypto";
import { expect, test } from "@playwright/test";

test("grafo imobiliário exige contrato confirmado e consulta comprador separadamente", async ({
  page,
  request,
}, info) => {
  const login = await request.post("/painel/entrar", {
    data: { site: "guimaraes", usuario: "admin", senha: "Senha-equipe-ficticia-E2E" },
  });
  const sessao = await login.json(),
    headers = { authorization: `Bearer ${sessao.token}`, "x-portal-request": "1" };
  const marca = randomUUID().slice(0, 8),
    nome = `Comprador fictício grafo ${marca}`;
  const imovel = await request.post("/trpc/imobiliaria.admin.imoveis.salvar", {
    headers,
    data: {
      site: "guimaraes",
      dados: {
        tipo: "casa",
        finalidades: ["venda"],
        titulo: `Casa fictícia grafo ${marca}`,
        bairro: "Bairro fictício",
        cidade: "Tangará da Serra",
        uf: "MT",
        precoVenda: 300000,
        areaConstruida: 100,
      },
    },
  });
  expect(imovel.ok(), await imovel.text()).toBe(true);
  const i = (await imovel.json()).result.data.imovel;
  const cliente = await request.post("/api/gestao-portal/clientes?site=guimaraes", {
    headers,
    data: { nome, login: `grafo-${marca}`, papel: "comprador" },
  });
  expect(cliente.ok()).toBe(true);
  const c = (await cliente.json()).cliente;
  const dados = {
    clienteId: c.id,
    referencia: `COMPRA-${marca}`,
    titulo: "Compra e venda fictícia",
    inicio: "2026-10-01",
    texto: "Condições inteiramente fictícias da homologação local.",
    negocioImobiliario: { imovelId: randomUUID(), valorNegocioCentavos: 28000000 },
  };
  expect((await request.post("/api/gestao-portal/contratos?site=guimaraes", { headers, data: dados })).status()).toBe(
    400,
  );
  const contrato = await request.post("/api/gestao-portal/contratos?site=guimaraes", {
    headers,
    data: { ...dados, negocioImobiliario: { ...dados.negocioImobiliario, imovelId: i.id } },
  });
  expect(contrato.ok(), await contrato.text()).toBe(true);
  const ct = await contrato.json();
  const consulta = async () => {
    const r = await request.post("/trpc/dados.historicoImobiliario", {
      headers,
      data: { site: "guimaraes", termo: marca },
    });
    expect(r.ok()).toBe(true);
    return (await r.json()).result.data;
  };
  expect((await consulta()).imoveis[0].contratos).toEqual([]);
  expect(
    (
      await request.post(`/api/gestao-portal/contratos/${ct.id}/confirmar?site=guimaraes`, {
        headers,
        data: { data: "2026-10-01", evidencia: "Confirmação fictícia em teste local, sem cliente real." },
      })
    ).ok(),
  ).toBe(true);
  const g = await consulta();
  expect(g.imoveis[0].contratos[0].valorNegocioCentavos).toBe(28000000);
  expect(g.imoveis[0].precoAnunciadoCentavos).toBe(30000000);
  expect(JSON.stringify(g)).not.toContain(nome);
  await page.addInitScript(
    ({ token, expiraEm }) => sessionStorage.setItem("painel-token", JSON.stringify({ token, expiraEm })),
    sessao,
  );
  await page.goto("/plataforma/dados");
  await page.getByRole("button", { name: "Explorar imóveis e contratos confirmados" }).click();
  const painel = page.getByRole("region", { name: "Imóveis e compras confirmadas da operação" });
  await painel.getByLabel("Buscar imóvel, código ou bairro").fill(marca);
  await painel.getByRole("button", { name: "Buscar no grafo imobiliário" }).click();
  await expect(painel).toContainText("1 correspondem à busca · 1 exibidos");
  await expect(painel).toContainText("280.000,00");
  await expect(painel).not.toContainText(nome);
  await painel
    .getByRole("row")
    .filter({ hasText: `Casa fictícia grafo ${marca}` })
    .getByRole("button", { name: "Consultar comprador deste contrato" })
    .click();
  await expect(painel.getByRole("complementary", { name: "Comprador do contrato consultado" })).toContainText(nome);
  for (const width of [390, 820, 1280]) {
    await page.setViewportSize({ width, height: 900 });
    await expect
      .poll(async () => {
        const b = await painel.boundingBox();
        return !!b && b.x >= 0 && b.x + b.width <= width + 1;
      })
      .toBe(true);
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth),
    ).toBe(true);
  }
  await painel.getByRole("heading", { name: "Imóveis e contratos em Tangará da Serra" }).scrollIntoViewIfNeeded();
  await page.screenshot({ path: info.outputPath("grafo-imobiliario-ficticio.png") });
});
