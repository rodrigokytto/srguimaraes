import { randomUUID } from "node:crypto";
import { expect, test } from "@playwright/test";

test("complementação 360 diagnostica lacunas sem pesquisar pessoas ou alterar cadastros", async ({
  page,
  request,
}, info) => {
  const login = await request.post("/painel/entrar", {
    data: { site: "guimaraes", usuario: "admin", senha: "Senha-equipe-ficticia-E2E" },
  });
  expect(login.ok()).toBe(true);
  const sessao = await login.json();
  const nome = `Pessoa fictícia complemento ${info.project.name}`;
  const criado = await request.post("/trpc/pessoas.clientes.identificar", {
    headers: { authorization: `Bearer ${sessao.token}` },
    data: {
      empresaId: randomUUID(),
      empresaTipo: "outra",
      empresaNome: "Operação fictícia",
      sistema: "uisa_gt",
      idExterno: randomUUID(),
      nome,
      endereco: { cidade: "Tangará da Serra", uf: "MT" },
    },
  });
  expect(criado.ok(), await criado.text()).toBe(true);
  const id = (await criado.json()).result.data.pessoaId;
  await page.addInitScript(
    ({ token, expiraEm }) => sessionStorage.setItem("painel-token", JSON.stringify({ token, expiraEm })),
    sessao,
  );
  await page.goto("/plataforma/cliente-360");
  const abrir = page.getByRole("button", { name: "Completar perfis", exact: true });
  await expect(page.getByRole("heading", { name: "Completar perfis com evidências" })).not.toBeVisible();
  await abrir.click();
  const painel = page.getByRole("region", { name: "Diagnóstico de complementação cadastral" });
  await expect(painel).not.toContainText(/Empresa Fictícia|uisa_gt|Próxima fonte|cadastros de origem/i);
  await expect(painel).toContainText("Contato e documentos dependem de confirmação");
  await page.getByRole("button", { name: "Atualizar diagnóstico", exact: true }).click();
  await expect(painel).toContainText("Nenhum contato ou dado pessoal é enviado a buscadores");
  for (const width of [390, 820, 1280]) {
    await page.setViewportSize({ width, height: 900 });
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth),
    ).toBe(true);
    await expect(abrir).toBeEnabled();
    if (width === 390) await painel.screenshot({ path: info.outputPath("diagnostico-celular.png") });
  }
  await page.screenshot({ path: info.outputPath("diagnostico-complementacao.png"), fullPage: true });
  await page.goto(`/plataforma/cliente-360/${id}`);
  // A aparência da falha é testada sem depender de rede externa. Permissões e integração são testadas no servidor.
  await page.route("**/trpc/pessoas.clientes.complementacao.perfil*", (route) =>
    route.fulfill({
      json: {
        result: {
          data: {
            pessoaId: id,
            ausentes: ["telefone", "email"],
            conflitos: [],
            operacionalUisa: true,
            sugestoes: [],
            fonte: null,
            estadoFonte: "indisponivel",
          },
        },
      },
    }),
  );
  await expect(page.getByRole("heading", { name: "Dados cadastrais", exact: true })).toBeVisible();
  await expect(page.locator(".c360-cabecalho")).not.toContainText(
    /Operação fictícia|uisa_gt|regra mais recente|Dados consolidados e origem/,
  );
  await page.getByRole("button", { name: "Conferir complemento do perfil", exact: true }).click();
  const individual = page.getByRole("region", { name: "Conferência de complemento do perfil" });
  await expect(individual).toContainText("Conferência geográfica indisponível");
  await expect(individual).toContainText("Telefone, E-mail");
  await expect(individual).not.toContainText(/Empresa Fictícia|uisa_gt|Origem operacional/);
  await expect(page.getByRole("heading", { name: nome, exact: true })).toBeVisible();
  await page.screenshot({ path: info.outputPath("perfil-complementacao.png"), fullPage: true });
  await page.unroute("**/trpc/pessoas.clientes.complementacao.perfil*");
  await page.route("**/trpc/pessoas.clientes.complementacao.perfil*", (route) =>
    route.fulfill({
      json: {
        result: {
          data: {
            pessoaId: id,
            ausentes: ["telefone"],
            conflitos: [],
            operacionalUisa: true,
            sugestoes: [
              {
                registroId: "origem-ficticia",
                municipioId: 5107958,
                municipio: "Tangará da Serra",
                uf: "MT",
                fonte: "IBGE",
                exigeConfirmacao: true,
              },
            ],
            fonte: {
              nome: "IBGE · municípios de Mato Grosso",
              url: "https://servicodados.ibge.gov.br/api/v1/localidades/estados/MT/municipios",
              coletadoEm: "2026-10-30T12:00:00Z",
            },
            estadoFonte: "disponivel",
          },
        },
      },
    }),
  );
  await individual.getByRole("button", { name: "Conferir novamente" }).click();
  await expect(individual).toContainText("Tangará da Serra/MT.");
  await expect(individual).toContainText("Confirme o endereço com o titular");
  await individual.screenshot({ path: info.outputPath("sugestao-geografica.png") });
});
