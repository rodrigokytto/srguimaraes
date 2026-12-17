import { randomUUID } from "node:crypto";
import { expect, test } from "@playwright/test";

test("oportunidade identificada chega ao contrato e à receita sem contar terceiros", async ({
  page,
  request,
  baseURL,
}, info) => {
  test.skip(
    process.env.E2E_PRD_LOCAL_CONFIRMADO !== "1",
    "O fechamento SQL exige PostgreSQL real; a instância de demonstração usa memória.",
  );
  if (!baseURL || new URL(baseURL).hostname !== "localhost") throw Error("Use somente a instância local isolada.");
  const login = await request.post("/painel/entrar", {
    data: { site: "guimaraes", usuario: "admin", senha: "Senha-equipe-ficticia-E2E" },
  });
  expect(login.ok()).toBe(true);
  const sessao = await login.json();
  await page.addInitScript(
    ({ token, expiraEm }) => sessionStorage.setItem("painel-token", JSON.stringify({ token, expiraEm })),
    sessao,
  );
  const headers = { authorization: `Bearer ${sessao.token}`, "x-portal-request": "1" };
  const id = randomUUID().slice(0, 8);
  const nome = `Pessoa fictícia fechamento ${id}`;
  const resumo = await request.get("/api/gestao-portal/resumo?site=guimaraes", { headers });
  expect(resumo.ok()).toBe(true);
  const empresaId = (await resumo.json()).empresaId;
  async function listar() {
    const r = await request.get(
      `/trpc/crm.fechamento.listar?input=${encodeURIComponent(JSON.stringify({ empresaId }))}`,
      { headers },
    );
    expect(r.ok()).toBe(true);
    return (await r.json()).result.data as { id: string }[];
  }
  const anteriores = new Set((await listar()).map((o) => o.id));
  const pedido = await request.post("/trpc/imobiliaria.publico.enviarPedido", {
    data: {
      site: "guimaraes",
      tipo: "contato",
      nome,
      telefone: `659${String(Date.now()).slice(-8)}`,
      consentimentoContato: true,
      consentimentoGrupo: false,
    },
  });
  expect(pedido.ok()).toBe(true);
  const novas = (await listar()).filter((o) => !anteriores.has(o.id));
  expect(novas).toHaveLength(1);
  const oportunidade = novas[0]!;
  await page.goto("/plataforma/portal-clientes");
  const nav = page.getByRole("navigation", { name: "Gestão do portal" });
  await nav.getByRole("button", { name: "Fechamentos", exact: true }).click();
  await page.getByLabel("Oportunidade comercial", { exact: true }).selectOption(oportunidade.id);
  await page.getByText("Criar acesso do cliente desta oportunidade", { exact: true }).click();
  await page.getByLabel("Nome conferido do cliente").fill(nome);
  await page.getByLabel("Login do novo acesso").fill(`fechamento-${id}`);
  await page.getByLabel("Relacionamento com a empresa").selectOption("comprador");
  await page.getByRole("button", { name: "Gerar acesso vinculado à oportunidade" }).click();
  await expect(page.getByRole("heading", { name: "Código pessoal de ativação" })).toBeVisible();
  await page.getByRole("button", { name: "Ocultar código" }).click();
  await nav.getByRole("button", { name: "Contratos", exact: true }).click();
  const form = page.getByRole("form", { name: "Publicar para o cliente", exact: true });
  await form.getByLabel("Cliente", { exact: true }).selectOption({ label: `${nome} · fechamento-${id}` });
  await form.getByLabel("Referência", { exact: true }).fill(`FECH-${id}`);
  await form.getByLabel("Título", { exact: true }).fill("Contrato fictício integrado");
  await form.getByLabel("Início", { exact: true }).fill("2026-10-01");
  await form
    .getByLabel("Conteúdo do contrato/documento")
    .fill("Condições fictícias para o ensaio integrado em banco local.");
  await form.getByRole("button", { name: "Publicar para o cliente" }).click();
  await expect(page.getByText(`FECH-${id} · Contrato fictício integrado`)).toBeVisible();
  await nav.getByRole("button", { name: "Fechamentos", exact: true }).click();
  await page.getByLabel("Oportunidade comercial", { exact: true }).selectOption(oportunidade.id);
  await page.getByLabel("Contrato da mesma pessoa e empresa").selectOption({ label: `FECH-${id} · ${nome}` });
  await page.getByRole("button", { name: "Vincular oportunidade ao contrato", exact: true }).click();
  await expect(page.getByText("Contrato vinculado.", { exact: true })).toBeVisible();
  await expect(page.getByText("Pendente", { exact: true })).toBeVisible();
  await expect(
    page.getByRole("region", { name: "Fechamentos comerciais", exact: true }).getByText(/R\$\s*0,00/, { exact: true }),
  ).toBeVisible();
  await nav.getByRole("button", { name: "Contratos", exact: true }).click();
  const contrato = page
    .locator("details")
    .filter({ has: page.getByText(`FECH-${id} · Contrato fictício integrado`, { exact: true }) })
    .first();
  await contrato.locator(":scope > summary").click();
  await contrato.getByText("Registrar conferência do contrato", { exact: true }).click();
  await contrato.getByLabel("Data da conferência").fill("2026-10-23");
  await contrato.getByLabel("Evidência da conferência").fill("Documento fictício conferido no ensaio local.");
  await contrato.getByRole("button", { name: "Registrar conferência administrativa", exact: true }).click();
  await expect(contrato.getByText(/Conferência administrativa registrada/)).toBeVisible();
  // A liquidação é preparada pela API local: não depende de banco externo nem movimenta dinheiro.
  const dados = await (await request.get("/api/gestao-portal/resumo?site=guimaraes", { headers })).json();
  const c = dados.contratos.find((c: { referencia: string }) => c.referencia === `FECH-${id}`);
  for (const classificacao of ["comissao", "terceiros"]) {
    const r = await request.post("/api/gestao-portal/cobrancas?site=guimaraes", {
      headers,
      data: {
        clienteId: c.clienteId,
        contratoId: c.id,
        descricao: `Ensaio ${classificacao}`,
        natureza: "receber",
        classificacao,
        valorCentavos: 125000,
        vencimento: "2026-10-23",
        chave: `${id}-${classificacao}`,
      },
    });
    expect(r.ok()).toBe(true);
    const cobranca = await r.json();
    const liquidacao = await request.post(`/api/gestao-portal/cobrancas/${cobranca.id}/conciliar?site=guimaraes`, {
      headers,
      data: {
        tipo: "liquidacao",
        valorCentavos: 125000,
        data: "2026-10-23",
        referencia: `${id}-${classificacao}-liquidacao`,
        evidencia: "Liquidação fictícia conferida no ensaio local.",
      },
    });
    expect(liquidacao.ok()).toBe(true);
  }
  await nav.getByRole("button", { name: "Fechamentos", exact: true }).click();
  await page.getByLabel("Oportunidade comercial", { exact: true }).selectOption(oportunidade.id);
  await expect(page.getByText("Registrada", { exact: true })).toBeVisible();
  await expect(
    page
      .getByRole("region", { name: "Fechamentos comerciais", exact: true })
      .getByText(/R\$\s*1\.250,00/, { exact: true }),
  ).toBeVisible();
  await page.screenshot({ path: info.outputPath("fechamento.png"), fullPage: true });
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
});
