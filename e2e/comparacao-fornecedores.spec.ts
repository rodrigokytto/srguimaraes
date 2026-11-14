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
  let correcaoEnviada = false;
  await page.route("**/trpc/**", async (route) => {
    const chamadas = new URL(route.request().url()).pathname.split("/").pop()!.split(",");
    if (
      !chamadas.some(
        (c) =>
          c.includes("solicitacoesRegionais") ||
          c.includes("baixarAnexoFornecedor") ||
          c.includes("solicitarCorrecaoFornecedor") ||
          c.includes("historicoPropostaFornecedor"),
      )
    )
      return route.continue();
    const resposta = chamadas.map((c, indice) => {
      if (c.includes("solicitarCorrecaoFornecedor")) {
        expect(route.request().postData()).toContain("Corrigir frete conforme documento");
        correcaoEnviada = true;
        return { result: { data: { envio: "enviado" } } };
      }
      if (c.includes("historicoPropostaFornecedor")) {
        const entrada = JSON.parse(
          route.request().postData() ?? new URL(route.request().url()).searchParams.get("input") ?? "{}",
        );
        const filtros = entrada[String(indice)] ?? entrada;
        const versao = filtros.cursorVersoes || filtros.versao === 1 ? 1 : 2;
        return {
          result: {
            data: {
              correcoes: [],
              versoes: filtros.versao === 999 ? [] : [{ ...proposta, versao, conviteId: "A", anexos: [] }],
              proximaVersoes:
                versao === 2 && !filtros.versao
                  ? { id: "A:2", ordem: "2026-11-12T13:29:00.000Z", contexto: "a".repeat(64) }
                  : null,
              proximaCorrecoes: null,
              limite: 20,
            },
          },
        };
      }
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
  await expect(page.getByRole("status").filter({ hasText: "Anexo preparado" })).toBeVisible();
  await quadro.screenshot({ path: testInfo.outputPath("comparacao.png") });
  await page.getByText("Correções e histórico das versões", { exact: true }).first().click();
  await page.getByLabel("Correções solicitadas", { exact: true }).first().fill("Corrigir frete conforme documento");
  await page.getByLabel("Prazo para reenviar", { exact: true }).first().fill("2099-12-01");
  await page.getByLabel("Conferi as divergências e autorizo enviar esta solicitação ao fornecedor.").first().check();
  await page.getByRole("button", { name: "Solicitar correção por e-mail", exact: true }).first().click();
  await expect(page.getByRole("status").filter({ hasText: "Correção registrada e aceita" })).toBeVisible();
  expect(correcaoEnviada).toBe(true);
  await expect(
    page.getByRole("button", { name: "Consultar histórico das propostas", exact: true }).first(),
  ).toBeEnabled();
  await page
    .locator("summary")
    .filter({ hasText: /^Versão 2 · R/ })
    .first()
    .click();
  await expect(
    page.getByText("Prazo: 3 dias · Validade: 2099-12-01 · Pagamento: Sem cobrança", { exact: true }),
  ).toBeVisible();
  await page.getByRole("button", { name: "Próxima página de versões", exact: true }).click();
  await expect(page.getByRole("status").filter({ hasText: "Página 2 · 1 versões" })).toBeVisible();
  await expect(page.locator("summary").filter({ hasText: /^Versão 1 · R/ })).toBeVisible();
  await page.getByRole("button", { name: "Página anterior de versões", exact: true }).click();
  await expect(page.locator("summary").filter({ hasText: /^Versão 2 · R/ })).toBeVisible();
  await page
    .getByRole("form", { name: "Filtros do histórico" })
    .getByLabel("Número da versão", { exact: true })
    .fill("999");
  await page.getByRole("button", { name: "Aplicar filtros", exact: true }).click();
  await expect(page.getByText("Nenhuma versão encontrada para os filtros aplicados.", { exact: true })).toBeVisible();
  await page.getByRole("button", { name: "Limpar filtros", exact: true }).click();
  await expect(
    page.getByRole("form", { name: "Filtros do histórico" }).getByLabel("Número da versão", { exact: true }),
  ).toHaveValue("");
  await expect(page.locator("summary").filter({ hasText: /^Versão 2 · R/ })).toBeVisible();
  await expect(page.getByRole("button", { name: "Página anterior de versões", exact: true })).toBeDisabled();
});

test("IA só permite pedido depois da aprovação explícita da equipe", async ({ page }) => {
  await page.goto("/plataforma/construtora/comprador-inteligente");
  await page.getByLabel(/Usuário/i).fill("admin");
  await page.getByLabel("Senha", { exact: true }).fill("Senha-equipe-ficticia-E2E");
  await page.getByRole("button", { name: "Entrar", exact: true }).click();
  await expect(page.getByRole("heading", { name: "Comprador Inteligente", exact: true })).toBeVisible();
  const estado = {
    iaDisponivel: true,
    assinaturaAtual: "hash",
    analises: [] as Record<string, unknown>[],
    aprovacoes: [] as Record<string, unknown>[],
    pedidos: [] as Record<string, unknown>[],
  };
  let aprovou = false,
    pediu = false;
  await page.route("**/trpc/**", async (route) => {
    const chamadas = new URL(route.request().url()).pathname.split("/").pop()!.split(",");
    const alvo =
      /solicitacoesRegionais|decisaoRegional|analisarComparacaoRegional|aprovarComparacaoRegional|gerarPedidoRegional/;
    if (!chamadas.some((c) => alvo.test(c))) return route.continue();
    const respostas = chamadas.map((c) => {
      let data: unknown;
      if (c.includes("solicitacoesRegionais"))
        data = {
          solicitacoes: [
            { id: "teste", titulo: "Cotação fictícia IA", destino: "Teste", prazoResposta: "2099-01-01", itens: [] },
          ],
          convites: [],
        };
      else if (c.includes("fornecedoresRegionais")) data = [];
      else if (c.includes("listarEventosSincronizacao") || c.includes("listarCopiasSeguras")) data = [];
      else if (c.includes("metricasSincronizacao")) data = {};
      else if (c.includes("decisaoRegional")) data = estado;
      else if (c.includes("analisarComparacaoRegional")) {
        estado.analises = [
          {
            id: "analise",
            assinatura: "hash",
            recomendadoId: "a",
            pesos: { custo: 60, prazo: 25, anexos: 15 },
            modeloId: "modelo-simulado-e2e",
            provedorId: "teste",
            duracaoMs: 100,
            custoCentavos: 1,
            linhas: [
              {
                conviteId: "a",
                fornecedorNome: "Fornecedor fictício",
                elegivel: true,
                nota: 100,
                totalCentavos: 22000,
                prazoDias: 3,
                anexos: 1,
                pendencias: [],
              },
            ],
          },
        ];
        data = estado.analises[0];
      } else if (c.includes("aprovarComparacaoRegional")) {
        const payload = route.request().postData()!;
        expect(payload).toContain('"documentosConferidos":true');
        expect(payload).toContain('"freteConfirmado":true');
        expect(payload).toContain('"equivalenciaConfirmada":true');
        aprovou = true;
        estado.aprovacoes = [
          {
            id: "aprovacao",
            assinatura: "hash",
            autor: "Equipe de teste",
            aprovadaEm: "2026-11-12T12:00:00Z",
            justificativa: "Conferido para teste fictício",
          },
        ];
        data = estado.aprovacoes[0];
      } else if (c.includes("gerarPedidoRegional")) {
        expect(aprovou).toBe(true);
        pediu = true;
        estado.pedidos = [
          {
            id: "pedido-ficticio",
            fornecedorNome: "Fornecedor fictício",
            totalCentavos: 22000,
            proposta: { prazoDias: 3, freteCentavos: 2500, tipoFrete: "CIF", versao: 1 },
            anexos: [{}],
          },
        ];
        data = estado.pedidos[0];
      } else throw Error(c);
      return { result: { data } };
    });
    await route.fulfill({ json: respostas });
  });
  await page.getByRole("button", { name: "Cotações e propostas", exact: true }).click();
  await page.getByText("Recomendação com IA e aprovação da equipe", { exact: true }).click();
  await page.getByRole("button", { name: "Analisar propostas com IA", exact: true }).click();
  await expect(page.getByRole("region", { name: "Recomendação validada da IA" })).toContainText("modelo-simulado-e2e");
  await expect(page.getByRole("button", { name: "Gerar pedido interno aprovado" })).toHaveCount(0);
  await page.getByLabel("Justificativa da decisão").fill("Conferido para teste fictício");
  await page.getByRole("button", { name: "Registrar aprovação da equipe" }).click();
  expect(aprovou).toBe(false);
  await page
    .getByRole("checkbox")
    .filter({ visible: true })
    .all()
    .then(async (checks) => {
      for (const check of checks) await check.check();
    });
  await page.getByRole("button", { name: "Registrar aprovação da equipe" }).click();
  await expect(page.getByRole("button", { name: "Gerar pedido interno aprovado" })).toBeVisible();
  expect(pediu).toBe(false);
  await page.getByRole("button", { name: "Gerar pedido interno aprovado" }).click();
  await expect(page.getByRole("region", { name: "Pedido interno aprovado" })).toContainText("220,00");
  expect(pediu).toBe(true);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
});

test("leitura do anexo mostra página, trecho e divergência sem aprovar", async ({ page }) => {
  await page.goto("/plataforma/construtora/comprador-inteligente");
  await page.getByLabel(/Usuário/i).fill("admin");
  await page.getByLabel("Senha", { exact: true }).fill("Senha-equipe-ficticia-E2E");
  await page.getByRole("button", { name: "Entrar", exact: true }).click();
  await expect(page.getByRole("heading", { name: "Comprador Inteligente", exact: true })).toBeVisible();
  const documento: Record<string, unknown> = {
    conviteId: "a",
    anexoId: "anexo",
    fornecedorNome: "Fornecedor fictício",
    nome: "proposta.pdf",
    leitura: null,
    confronto: null,
  };
  let leu = false;
  await page.route("**/trpc/**", async (route) => {
    const chamadas = new URL(route.request().url()).pathname.split("/").pop()!.split(",");
    if (!chamadas.some((c) => /solicitacoesRegionais|decisaoRegional|lerAnexoProposta/.test(c)))
      return route.continue();
    const resposta = chamadas.map((c) => {
      let data: unknown;
      if (c.includes("solicitacoesRegionais"))
        data = {
          solicitacoes: [
            { id: "teste", titulo: "Leitura fictícia", destino: "Teste", prazoResposta: "2099-01-01", itens: [] },
          ],
          convites: [],
        };
      else if (c.includes("fornecedoresRegionais")) data = [];
      else if (c.includes("listarEventosSincronizacao") || c.includes("listarCopiasSeguras")) data = [];
      else if (c.includes("metricasSincronizacao")) data = {};
      else if (c.includes("decisaoRegional"))
        data = {
          iaDisponivel: true,
          leituraDisponivel: true,
          assinaturaAtual: "hash",
          analises: [],
          aprovacoes: [],
          pedidos: [],
          documentos: [documento],
          itensSolicitados: [{ descricao: "Cimento", quantidade: 2, unidade: "saco" }],
          comparacaoDetalhada: leu
            ? [
                {
                  conviteId: "a",
                  fornecedorNome: "Fornecedor fictício",
                  itens: [
                    {
                      indice: 0,
                      solicitado: { descricao: "Cimento", quantidade: 2, unidade: "saco" },
                      oferta: {
                        quantidade: 2,
                        unidade: "saco",
                        marca: "Marca A",
                        precoUnitarioCentavos: 3500,
                        tributacao: { situacao: "incluidos", valorCentavos: 200 },
                      },
                      evidencias: [
                        {
                          arquivo: "proposta.pdf",
                          hash: "hash",
                          pagina: 2,
                          quantidade: 3,
                          unidade: "saco",
                          marca: "Marca B",
                          precoUnitarioCentavos: 3500,
                          trecho: "Cimento 3 saco Marca B R$ 35,00 impostos incluídos R$ 2,00",
                        },
                      ],
                      divergencias: ["quantidade diferente do documento", "marca/especificação diferente do documento"],
                      pendencias: [],
                    },
                  ],
                  pagamento: {
                    cadastrado: "30 dias",
                    evidencias: [
                      {
                        arquivo: "proposta.pdf",
                        hash: "hash",
                        pagina: 2,
                        texto: "à vista",
                        trecho: "Pagamento: à vista",
                      },
                    ],
                  },
                  divergencias: ["Condições de pagamento diferentes do cadastro"],
                  pendencias: [],
                },
              ]
            : [],
        };
      else if (c.includes("lerAnexoProposta")) {
        leu = true;
        expect(route.request().postData()).toContain('"anexoId":"anexo"');
        documento.leitura = {
          modeloId: "visao-simulada",
          lidaEm: "2026-11-12T12:00:00Z",
          evidencias: { campos: [{ campo: "total", valor: 25000, pagina: 2, trecho: "Total: R$ 250,00" }] },
        };
        documento.confronto = {
          divergencias: [
            {
              campo: "total",
              cadastrado: 22000,
              extraido: 25000,
              pagina: 2,
              trecho: "Total: R$ 250,00",
              motivo: "Valor diferente",
            },
          ],
          pendencias: ["frete: não identificado no documento"],
        };
        data = documento.leitura;
      } else throw Error(c);
      return { result: { data } };
    });
    await route.fulfill({ json: resposta });
  });
  await page.getByRole("button", { name: "Cotações e propostas", exact: true }).click();
  await page.getByText("Recomendação com IA e aprovação da equipe", { exact: true }).click();
  await page.getByRole("button", { name: "Consultar análise e pedidos", exact: true }).click();
  await page.getByRole("button", { name: "Ler proposta.pdf com IA", exact: true }).click();
  const evidencias = page.getByRole("region", { name: "Evidências dos anexos", exact: true });
  await expect(evidencias).toContainText("página 2");
  await expect(evidencias).toContainText("Total: R$ 250,00");
  await expect(evidencias).toContainText("Divergência de total");
  await expect(evidencias).toContainText("220,00");
  await expect(evidencias).toContainText("frete: não identificado");
  expect(leu).toBe(true);
  const detalhada = page.getByRole("region", { name: "Comparação documental por item", exact: true });
  await detalhada.getByText("Item 1: Cimento — divergência", { exact: true }).click();
  await expect(detalhada).toContainText("quantidade diferente do documento");
  await expect(detalhada).toContainText("marca/especificação diferente do documento");
  await expect(detalhada).toContainText("Impostos cadastrados: incluídos");
  await expect(detalhada).toContainText("Pagamento: à vista");
  await expect(detalhada).toContainText("página 2");
  await expect(page.getByRole("button", { name: "Gerar pedido interno aprovado" })).toHaveCount(0);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
});

test("compara versões lado a lado e registra conferência sem gerar pedido", async ({ page }) => {
  await page.goto("/plataforma/construtora/comprador-inteligente");
  await page.getByLabel(/Usuário/i).fill("admin");
  await page.getByLabel("Senha", { exact: true }).fill("Senha-equipe-ficticia-E2E");
  await page.getByRole("button", { name: "Entrar", exact: true }).click();
  await expect(page.getByRole("heading", { name: "Comprador Inteligente", exact: true })).toBeVisible();
  const conviteId = "a".repeat(64),
    solicitacaoId = "00000000-0000-4000-8000-000000000003";
  const proposta = {
    versao: 2,
    totalCentavos: 24000,
    freteCentavos: 4000,
    descargaCentavos: 0,
    adicionaisCentavos: 0,
    descontoCentavos: 0,
    prazoDias: 5,
    tipoFrete: "CIF",
    validadeAte: "2099-12-01",
    pagamento: "Sem cobrança",
    recebidaEm: "2026-11-12T12:00:00Z",
    itens: [{ marca: "Fictícia", precoUnitarioCentavos: 10000 }],
    observacoes: "Teste",
  };
  const campo = {
    codigo: "totalCentavos",
    campo: "Total da proposta",
    anterior: 22000,
    atual: 24000,
    delta: 2000,
    unidade: "centavos",
  };
  const anexo = { id: "anexo-teste", nome: "versao-2.pdf", hash: "hash-ficticio", bytes: 100 };
  let analisou = false,
    aprovou = false,
    pedidos = 0;
  const analise = {
    id: "b".repeat(64),
    destaques: ["totalCentavos"],
    modeloId: "modelo-ficticio",
    provedorId: "teste",
    em: "2026-11-12T12:00:00Z",
    assinatura: "c".repeat(64),
    duracaoMs: 10,
    custoCentavos: 0,
    autor: "usuario",
  };
  await page.route("**/trpc/**", async (route) => {
    const chamadas = new URL(route.request().url()).pathname.split("/").pop()!.split(",");
    if (chamadas.some((c) => c.includes("gerarPedido"))) pedidos++;
    if (
      !chamadas.some((c) =>
        /solicitacoesRegionais|compararVersoesProposta|analisarVersoesProposta|aprovarConferenciaVersoes/.test(c),
      )
    )
      return route.continue();
    const resposta = chamadas.map((c) => {
      if (c.includes("fornecedoresRegionais")) return { result: { data: [] } };
      if (c.includes("solicitacoesRegionais"))
        return {
          result: {
            data: {
              solicitacoes: [
                {
                  id: solicitacaoId,
                  titulo: "Versões fictícias",
                  destino: "Local fictício",
                  prazoResposta: "2099-12-01",
                  itens: [{ descricao: "Material fictício", quantidade: 2, unidade: "un" }],
                },
              ],
              convites: [
                {
                  id: conviteId,
                  solicitacaoId,
                  fornecedorNome: "Fornecedor fictício",
                  estado: "enviado",
                  anexos: [],
                  proposta,
                },
              ],
            },
          },
        };
      if (c.includes("analisarVersoesProposta")) {
        analisou = true;
        return { result: { data: analise } };
      }
      if (c.includes("aprovarConferenciaVersoes")) {
        expect(analisou).toBe(true);
        expect(route.request().postData()).toContain('"confirmado":true');
        aprovou = true;
        return { result: { data: { id: analise.id } } };
      }
      return {
        result: {
          data: {
            id: analise.id,
            assinatura: analise.assinatura,
            anterior: { ...proposta, versao: 1, totalCentavos: 22000, anexos: [] },
            atual: { ...proposta, anexos: [anexo] },
            campos: [
              campo,
              { codigo: "prazoDias", campo: "Prazo de entrega", anterior: 3, atual: 5, delta: 2, unidade: "dias" },
            ],
            alteracoes: [campo],
            anexos: [{ codigo: "anexo.anexo-teste", anterior: null, atual: anexo, estado: "adicionado" }],
            versaoVigente: 2,
            podeAprovar: true,
            iaDisponivel: true,
            analise: analisou ? analise : null,
            aprovacao: aprovou
              ? { id: analise.id, em: analise.em, justificativa: "Conferi as mudanças e os anexos" }
              : null,
          },
        },
      };
    });
    await route.fulfill({ json: resposta });
  });
  await page.reload();
  await expect(page.getByRole("heading", { name: "Versões fictícias", exact: true })).toBeVisible();
  await page.getByText("Correções e histórico das versões", { exact: true }).click();
  await page.getByText("Comparar duas versões lado a lado", { exact: true }).click();
  await page.getByRole("button", { name: "Comparar versões", exact: true }).click();
  await expect(page.getByRole("columnheader", { name: "Versão 1", exact: true })).toBeVisible();
  await expect(page.getByRole("columnheader", { name: "Versão 2", exact: true })).toBeVisible();
  await expect(page.getByText("Aumento de R$ 20,00", { exact: true })).toBeVisible();
  await expect(page.getByRole("button", { name: "Baixar V2: versao-2.pdf", exact: true })).toBeVisible();
  await page.getByRole("button", { name: "Destacar alterações com IA", exact: true }).click();
  await expect(page.getByText(/modelo-ficticio/)).toBeVisible();
  await page.getByLabel("Justificativa da conferência", { exact: true }).fill("Conferi as mudanças e os anexos");
  await expect(page.getByRole("button", { name: "Aprovar conferência das alterações", exact: true })).toBeDisabled();
  await page
    .getByLabel("Conferi as duas versões e seus anexos; esta ação não autoriza compra.", { exact: true })
    .check();
  await page.getByRole("button", { name: "Aprovar conferência das alterações", exact: true }).click();
  await expect(page.getByText(/Conferência aprovada pela equipe em/)).toBeVisible();
  expect(aprovou).toBe(true);
  expect(pedidos).toBe(0);
  await expect(page.locator("body")).toHaveJSProperty(
    "scrollWidth",
    await page.locator("body").evaluate((el) => el.clientWidth),
  );
});
