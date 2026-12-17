import { expect, test } from "@playwright/test";

test("construtora: inteligência navega por grafo, fontes e cidade sem inventar vendas", async ({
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
  const erros: string[] = [];
  page.on("pageerror", (e) => erros.push(String(e)));
  await page.route("**/trpc/construtora.inteligencia*", async (route) => {
    const resposta = await route.fetch();
    const envelope = await resposta.json();
    for (const item of Array.isArray(envelope) ? envelope : [envelope]) {
      const dados = item.result?.data;
      if (dados?.sinais) {
        dados.acompanhamento = [
          {
            id: "prazo:ficticio",
            registroId: "ficticio",
            tipo: "prazo",
            prioridade: "Prazo próximo",
            titulo: "Conferir edital fictício",
            cidades: ["Tangará da Serra"],
            fonte: "Editais PNCP",
            motivo: "Encerramento informado nos próximos 7 dias.",
            acao: "Conferir retificações e habilitação.",
            data: "2026-10-28T12:00:00Z",
            observadoEm: "2026-10-26T12:00:00Z",
            confirmarAtualidade: false,
            url: "https://pncp.gov.br/app/editais/00000000000000/2026/1",
          },
        ];
        const obras = dados.sinais.fontes.find((f: { id: string }) => f.id === "obrasgov");
        if (obras)
          Object.assign(obras, {
            parcial: true,
            podeContinuar: true,
            progresso: { tipo: "projetos", iniciadoEm: "2026-10-26T12:00:00Z", concluidos: 96, pendentes: 4 },
          });
        dados.sinais.projetos = [
          {
            id: "projeto-ficticio",
            fonte: "obrasgov",
            municipios: [{ cidade: "Tangará da Serra", codigoIbge: "5107958" }],
            objeto: "Pavimentação fictícia de teste",
            orgao: "Órgão fictício",
            etapa: "Em execução",
            referencia: "2026-01-01",
            previsao: null,
            valor: 123456,
            naturezaValor: "Investimento previsto",
            execucaoPct: 35,
            execucaoEm: "2026-10-01",
            url: "https://example.com/projeto",
            compraId: null,
            projetoObrasgovId: "projeto-ficticio",
          },
        ];
        dados.sinais.populacao = [
          {
            codigoIbge: "5107958",
            cidade: "Tangará da Serra",
            habitantes: 12345,
            referencia: "2022",
            url: "https://sidra.ibge.gov.br/tabela/4714",
          },
        ];
        dados.sinais.editais = [
          {
            id: "ficticio",
            cidade: "Tangará da Serra",
            codigoIbge: "5107958",
            objeto: "Reforma fictícia para teste de navegação",
            orgao: "Órgão fictício",
            modalidade: "Concorrência",
            valorEstimado: 123456,
            publicadoEm: "2026-10-20",
            encerraEm: "2026-11-20T12:00:00Z",
            url: "https://pncp.gov.br/app/editais/00000000000000/2026/1",
          },
        ];
      }
      if (dados?.empreendimentos)
        dados.empreendimentos.push({
          id: "regressao-ficticia",
          nome: "EMPREENDIMENTO-FICTICIO-COM-NOME-EXTENSO-PARA-VALIDAR-LARGURA-DA-TABELA",
          construtora: "Empresa fictícia",
          cidade: "Tangará da Serra",
          situacaoFonte: "Em estudo",
          origem: "site",
          unidades: null,
          valorPorUnidade: null,
          naturezaValor: null,
          area: null,
          quartos: null,
          assinadoEm: null,
          url: "https://example.com/empreendimento-ficticio",
        });
    }
    await route.fulfill({ response: resposta, json: envelope });
  });
  await page.goto("/plataforma/construtora");
  await page.getByRole("link", { name: /Inteligência da construtora: explorar/ }).click();
  await expect(page.getByRole("heading", { name: "Inteligência da construtora", exact: true })).toBeVisible();
  await expect(page.getByRole("heading", { name: "O que sabemos deste recorte" })).toBeVisible();
  await page.getByRole("button", { name: "Decisões e comparativos", exact: true }).click();
  const privados = page.getByRole("region", { name: "Projetos privados e documentos", exact: true });
  await privados.getByText("Cadastrar projeto privado", { exact: true }).click();
  const cadastroPrivado = privados.getByRole("form", { name: "Cadastrar projeto privado", exact: true });
  await cadastroPrivado
    .getByLabel("Nome do projeto privado", { exact: true })
    .fill(`Projeto privado E2E ${info.project.name}`);
  await cadastroPrivado.getByLabel("Empresa informada pela fonte", { exact: true }).fill("Parceiro fictício");
  await cadastroPrivado
    .getByLabel("Fonte HTTPS do projeto", { exact: true })
    .fill("https://example.com/projeto-ficticio");
  await cadastroPrivado.getByRole("button", { name: "Salvar projeto privado", exact: true }).click();
  const ficha = privados
    .getByRole("article")
    .filter({ has: page.getByRole("heading", { name: `Projeto privado E2E ${info.project.name}`, exact: true }) });
  await expect(ficha).toBeVisible();
  await ficha.getByText(`Documentos e custos de Projeto privado E2E ${info.project.name}`, { exact: true }).click();
  await ficha.getByText("Vincular documento ao projeto", { exact: true }).click();
  await ficha.getByLabel("Título do documento", { exact: true }).fill("Orçamento de teste");
  await ficha.getByLabel("Tipo do documento", { exact: true }).selectOption("orcamento");
  await ficha
    .getByLabel("Endereço HTTPS do documento", { exact: true })
    .fill("https://example.com/orcamento-ficticio.pdf");
  await ficha.getByLabel("Versão do documento", { exact: true }).fill("1");
  await ficha.getByLabel("Conferi o conteúdo e a versão desta referência", { exact: true }).check();
  await ficha.getByRole("button", { name: "Salvar referência documental", exact: true }).click();
  await expect(ficha.getByRole("link", { name: "Orçamento de teste", exact: true })).toBeVisible();
  await ficha.getByText("Registrar custo documentado", { exact: true }).click();
  await ficha.getByLabel("Descrição do custo", { exact: true }).fill("Estrutura fictícia");
  await ficha.getByLabel("Natureza do custo", { exact: true }).selectOption("orcamento");
  await ficha.getByLabel("Valor informado (R$)", { exact: true }).fill("1234.56");
  await ficha
    .getByLabel("Evidência do custo", { exact: true })
    .selectOption({ label: "Orçamento de teste · 1 (conferido)" });
  await ficha.getByLabel("Conferi o valor na evidência", { exact: true }).check();
  await ficha.getByRole("button", { name: "Salvar referência de custo", exact: true }).click();
  await expect(ficha.getByText(/Estrutura fictícia · orcamento/)).toBeVisible();
  await expect(page.getByRole("heading", { name: "O que acompanhar agora" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Conferir edital fictício" })).toBeVisible();
  await page.getByLabel("Critério de acompanhamento", { exact: true }).selectOption("execucao");
  await expect(page.getByText("Nenhum registro coletado atende a este critério.", { exact: false })).toBeVisible();
  await page.getByLabel("Critério de acompanhamento", { exact: true }).selectOption("");
  await expect(page.getByRole("button", { name: "Continuar coleta Obrasgov", exact: true })).toBeVisible();
  await expect(page.getByText("96 projetos detalhados · 4 pendentes conhecidos.", { exact: false })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Diagnóstico territorial" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Dados públicos para decisões" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "População residente · Censo 2022" })).toBeVisible();
  await expect(page.getByText("12.345", { exact: true })).toBeVisible();
  await expect(page.getByRole("link", { name: "Abrir edital", exact: true })).toHaveAttribute(
    "href",
    "https://pncp.gov.br/app/editais/00000000000000/2026/1",
  );
  await expect(page.getByRole("heading", { name: "Projetos, planejamento e execução pública" })).toBeVisible();
  await page.getByLabel("Fonte dos projetos", { exact: true }).selectOption("obrasgov");
  await expect(page.getByRole("cell", { name: /Pavimentação fictícia de teste/ })).toBeVisible();
  await expect(page.getByRole("cell", { name: /35% declarados/ })).toBeVisible();
  await page.getByLabel("Etapa do projeto", { exact: true }).selectOption("Em execução");
  await page.getByLabel("Buscar projeto ou órgão", { exact: true }).fill("inexistente");
  await expect(page.getByText("Sem registros disponíveis neste recorte.", { exact: false })).toBeVisible();
  await page.getByLabel("Buscar projeto ou órgão", { exact: true }).fill("");
  await page.screenshot({ path: info.outputPath("fontes-integradas.png"), fullPage: true });
  await page.getByLabel("Ordenar municípios").selectOption("unidades");
  const downloadPromise = page.waitForEvent("download");
  await page.getByRole("button", { name: "Exportar diagnóstico e fontes" }).click();
  expect((await downloadPromise).suggestedFilename()).toBe("diagnostico-construtora.json");
  await page.getByLabel("Período", { exact: true }).selectOption("historico");
  await expect(page.getByText("Atualizando o recorte…")).toHaveCount(0);
  await page.getByRole("button", { name: "Grafo da construtora", exact: true }).click();
  await expect(page.getByRole("heading", { name: "Grafo estratégico da construtora" })).toBeVisible();
  await expect(page.getByRole("img", { name: /Relações territoriais/ })).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth)).toBe(
    true,
  );
  await page.getByRole("button", { name: "Cartórios e território", exact: true }).click();
  await page.getByLabel("Selecionar nó do grafo").selectOption("cartorio:065482");
  await expect(page.getByText("Não consta nesta atribuição", { exact: true })).toBeVisible();
  await expect(page.getByText("Não habilitada; catálogo de referência", { exact: true })).toBeVisible();
  expect(
    await page
      .locator(".ict-detalhes > div")
      .evaluateAll((campos) => campos.every((c) => c.getBoundingClientRect().width >= 150)),
  ).toBe(true);
  await page.screenshot({ path: info.outputPath("cartorios-regionais.png"), fullPage: true });
  await page.getByRole("button", { name: "Contexto de demanda", exact: true }).click();
  await page.getByLabel("Selecionar nó do grafo").selectOption("evidencia:aeroporto-diamantino");
  await expect(
    page.getByRole("heading", { name: "Novo aeroporto · investimento estimado de R$ 26,95 milhões" }),
  ).toBeVisible();
  await expect(page.getByText("2026-10-24", { exact: true })).toBeVisible();
  await page.getByRole("button", { name: "Limpar filtros do grafo" }).click();
  await expect(page.getByRole("heading", { name: "Como ler", exact: true })).toBeVisible();
  await page.getByRole("button", { name: "Tela cheia", exact: true }).click();
  // A troca de tamanho é aplicada depois do clique; conferir pixels após esse ciclo.
  await page.waitForTimeout(200);
  await expect
    .poll(() =>
      page.locator("canvas.sigma-labels").evaluate((c: HTMLCanvasElement) => {
        const contexto = c.getContext("2d");
        return contexto
          ? contexto.getImageData(0, 0, c.width, c.height).data.some((v, i) => i % 4 === 3 && v > 0)
          : false;
      }),
    )
    .toBe(true);
  await page.screenshot({ path: info.outputPath("grafo-tela-cheia.png") });
  await page.getByRole("button", { name: "Sair da tela cheia (Esc)", exact: true }).click();
  await page.screenshot({ path: info.outputPath("construtora-grafo.png"), fullPage: true });
  await page.getByRole("button", { name: "Fontes e referências", exact: true }).click();
  await expect(page.getByRole("heading", { name: "Financiamento habitacional observado" })).toBeVisible();
  await page.getByLabel("Tema da fonte").selectOption("Contratações");
  await expect(page.getByRole("heading", { name: "PNCP · Contratações públicas" })).toBeVisible();
  await page.getByText("Dados, acesso e próximo passo", { exact: true }).first().click();
  await expect(page.getByText("API pública documentada", { exact: false }).first()).toBeVisible();
  await page.screenshot({ path: info.outputPath("fontes-estrategicas.png"), fullPage: true });
  await expect(page.getByText(/Não há ranking de bairros mais vendidos/)).toBeVisible();
  await page.getByLabel("Cidade", { exact: true }).selectOption("Sapezal");
  await expect(page.getByText("Atualizando o recorte…")).toHaveCount(0);
  await page.getByRole("button", { name: "Decisões e comparativos", exact: true }).click();
  await expect(page.getByText("Conectar o portfólio deste recorte", { exact: true })).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth)).toBe(
    true,
  );
  expect(erros).toEqual([]);
  await page.screenshot({ path: info.outputPath("construtora-celular-recorte.png"), fullPage: true });
});
