import { createHash, randomUUID } from "node:crypto";
import type { Movimento, OrdemServico, Produto, ServicoOtica, Venda } from "./dominio.ts";
import type { AtributosArmacao } from "./inteligencia.ts";

/**
 * Dados de exemplo para o modo em memória (sem banco): quatro lojas, catálogo com atributos de armação,
 * dois laboratórios e um ano de vendas fictícias para mostrar estoque inteligente, recompra e métricas.
 * Tudo identificado como exemplo. Não contém receita nem dado pessoal: clientes são só ids estáveis.
 */
export async function carregarExemplo(servico: ServicoOtica, tenant: string, empresa: string, agora: Date) {
  const autor = "exemplo";
  const dia = 86_400_000;
  const lojas = [];
  for (const [codigo, nome] of [
    ["OT-01", "Loja Centro (exemplo)"],
    ["OT-02", "Loja Shopping (exemplo)"],
    ["OT-03", "Loja Avenida (exemplo)"],
    ["OT-04", "Loja Bairro (exemplo)"],
  ] as const)
    lojas.push(await servico.salvarLoja(tenant, empresa, autor, { codigo, nome, cidade: "Mato Grosso" }));

  const armacoes: {
    codigo: string;
    descricao: string;
    categoria: string;
    preco: number;
    custo: number;
    atributos: AtributosArmacao;
  }[] = [
    {
      codigo: "ARM-001",
      descricao: "Armação acetato preta retangular (exemplo)",
      categoria: "acetato",
      preco: 32000,
      custo: 14000,
      atributos: {
        formato: "retangular",
        material: "acetato",
        estilo: "classico",
        publico: "unissex",
        cor: "preto",
        larguraTotalMm: 140,
        aroVerticalMm: 36,
      },
    },
    {
      codigo: "ARM-002",
      descricao: "Armação metal dourada aviador (exemplo)",
      categoria: "metal",
      preco: 45000,
      custo: 19000,
      atributos: {
        formato: "aviador",
        material: "metal",
        estilo: "classico",
        publico: "unissex",
        cor: "dourado",
        larguraTotalMm: 142,
        aroVerticalMm: 44,
      },
    },
    {
      codigo: "ARM-003",
      descricao: "Armação infantil flexível redonda (exemplo)",
      categoria: "infantil",
      preco: 22000,
      custo: 9000,
      atributos: {
        formato: "redondo",
        material: "tr90",
        estilo: "moderno",
        publico: "infantil",
        cor: "azul",
        larguraTotalMm: 118,
        aroVerticalMm: 32,
      },
    },
    {
      codigo: "ARM-004",
      descricao: "Armação acetato tartaruga redonda (exemplo)",
      categoria: "acetato",
      preco: 38000,
      custo: 15500,
      atributos: {
        formato: "redondo",
        material: "acetato",
        estilo: "moderno",
        publico: "unissex",
        cor: "tartaruga",
        larguraTotalMm: 136,
        aroVerticalMm: 40,
      },
    },
    {
      codigo: "ARM-005",
      descricao: "Armação gatinho vinho (exemplo)",
      categoria: "acetato",
      preco: 41000,
      custo: 16800,
      atributos: {
        formato: "gatinho",
        material: "acetato",
        estilo: "marcante",
        publico: "feminino",
        cor: "vinho",
        larguraTotalMm: 138,
        aroVerticalMm: 38,
      },
    },
    {
      codigo: "ARM-006",
      descricao: "Armação titânio quadrada grafite (exemplo)",
      categoria: "titanio",
      preco: 69000,
      custo: 29000,
      atributos: {
        formato: "quadrado",
        material: "titanio",
        estilo: "minimalista",
        publico: "masculino",
        cor: "grafite",
        larguraTotalMm: 144,
        aroVerticalMm: 34,
      },
    },
  ];
  const lentes = [
    {
      codigo: "LEN-001",
      descricao: "Lente monofocal 1.56 antirreflexo (exemplo)",
      categoria: "monofocal",
      preco: 18000,
      custo: 6000,
    },
    {
      codigo: "LEN-002",
      descricao: "Lente multifocal 1.67 (exemplo)",
      categoria: "multifocal",
      preco: 98000,
      custo: 41000,
    },
    {
      codigo: "LEN-003",
      descricao: "Lente filtro azul 1.59 (exemplo)",
      categoria: "monofocal",
      preco: 26000,
      custo: 9500,
    },
  ];
  const produtos: Produto[] = [];
  for (const a of armacoes)
    produtos.push(
      await servico.salvarProduto(tenant, empresa, autor, {
        codigo: a.codigo,
        descricao: a.descricao,
        marca: "Marca de exemplo",
        tipo: "armacao",
        categoria: a.categoria,
        precoVendaCentavos: a.preco,
        custoCentavos: a.custo,
        atributos: a.atributos,
      }),
    );
  for (const l of lentes)
    produtos.push(
      await servico.salvarProduto(tenant, empresa, autor, {
        codigo: l.codigo,
        descricao: l.descricao,
        marca: "Marca de exemplo",
        tipo: "lente",
        categoria: l.categoria,
        precoVendaCentavos: l.preco,
        custoCentavos: l.custo,
      }),
    );
  await servico.salvarLaboratorio(tenant, empresa, autor, {
    nome: "Laboratório Regional (exemplo)",
    cidade: "Cuiabá",
    prazoMonofocalDias: 4,
    prazoMultifocalDias: 9,
    aceitaOma: true,
    canalPedido: "Portal do laboratório",
  });
  await servico.salvarLaboratorio(tenant, empresa, autor, {
    nome: "Laboratório Capital (exemplo)",
    cidade: "São Paulo",
    prazoMonofocalDias: 6,
    prazoMultifocalDias: 12,
    aceitaOma: false,
  });

  // Estoque inicial: a Loja Centro com pouco do ARM-001 (que vende muito), a Loja Bairro com sobra dele.
  const inicial: Record<string, number[]> = {
    "ARM-001": [12, 6, 5, 14],
    "ARM-002": [6, 5, 4, 3],
    "ARM-003": [5, 4, 4, 6],
    "ARM-004": [6, 6, 4, 3],
    "ARM-005": [5, 6, 3, 2],
    "ARM-006": [3, 2, 2, 1],
    "LEN-001": [30, 26, 20, 16],
    "LEN-002": [10, 8, 6, 4],
    "LEN-003": [20, 16, 12, 10],
  };
  for (const [i, loja] of lojas.entries())
    for (const produto of produtos)
      await servico.movimentar(tenant, empresa, autor, {
        lojaId: loja.id,
        produtoId: produto.id,
        tipo: "entrada",
        quantidade: inicial[produto.codigo]?.[i] ?? 5,
        referencia: "Estoque inicial de exemplo",
      });
  const p = (codigo: string) => produtos.find((x) => x.codigo === codigo)!;
  const [l1, l2, l3, l4] = lojas;
  if (!l1 || !l2 || !l3 || !l4) return;

  // Clientes de exemplo: ids estáveis derivados do tenant, sem nome nem contato.
  const cliente = (n: number) => {
    const h = createHash("sha256").update(`exemplo-cliente:${tenant}:${n}`).digest("hex");
    return `${h.slice(0, 8)}-${h.slice(8, 12)}-4${h.slice(13, 16)}-8${h.slice(17, 20)}-${h.slice(20, 32)}`;
  };
  const datadas: { vendaId: string; quando: number }[] = [];
  const vender = async (
    lojaId: string,
    itens: { produtoId: string; quantidade: number }[],
    pagar: boolean,
    pessoa: number,
    diasAtras = 0,
  ) => {
    const { venda } = await servico.registrarVenda(tenant, empresa, autor, {
      chave: `exemplo-${randomUUID()}`,
      lojaId,
      pessoaId: cliente(pessoa),
      itens,
      formaPagamento: "pix",
    });
    if (pagar) await servico.pagar(tenant, empresa, autor, venda.id);
    if (diasAtras) datadas.push({ vendaId: venda.id, quando: agora.getTime() - diasAtras * dia });
    return venda;
  };
  // Um ano de vendas: ARM-001 gira na Loja Centro; ARM-003 não vende (vira parado); clientes que voltam.
  const historico: [number, string, string[], number][] = [
    [300, "l1", ["ARM-001", "LEN-001"], 1],
    [280, "l1", ["ARM-001", "LEN-003"], 2],
    [250, "l2", ["ARM-002", "LEN-001"], 3],
    [230, "l1", ["ARM-004", "LEN-001"], 4],
    [210, "l1", ["ARM-001", "LEN-001"], 5],
    [200, "l3", ["ARM-005", "LEN-003"], 6],
    [180, "l1", ["ARM-001", "LEN-001"], 7],
    [160, "l2", ["ARM-004", "LEN-003"], 8],
    [150, "l1", ["ARM-001", "LEN-003"], 9],
    [130, "l1", ["ARM-006", "LEN-001"], 10],
    [120, "l2", ["ARM-002", "LEN-001"], 11],
    [100, "l1", ["ARM-001", "LEN-001"], 12],
    [90, "l3", ["ARM-004", "LEN-001"], 13],
    [80, "l1", ["ARM-001", "LEN-001"], 14],
    [70, "l2", ["ARM-005", "LEN-003"], 15],
    [60, "l1", ["ARM-001", "LEN-003"], 1],
    [50, "l1", ["ARM-004", "LEN-001"], 16],
    [42, "l2", ["ARM-002", "LEN-001"], 17],
    [35, "l1", ["ARM-001", "LEN-001"], 18],
    [28, "l3", ["ARM-006", "LEN-003"], 19],
    [21, "l1", ["ARM-001", "LEN-001"], 20],
    [14, "l2", ["ARM-004", "LEN-001"], 21],
    [9, "l1", ["ARM-005", "LEN-003"], 22],
    [5, "l1", ["ARM-001", "LEN-001"], 23],
  ];
  const lojaDe = { l1, l2, l3, l4 } as const;
  for (const [atras, loja, codigos, pessoa] of historico)
    await vender(
      lojaDe[loja as keyof typeof lojaDe].id,
      codigos.map((c) => ({ produtoId: p(c).id, quantidade: c.startsWith("LEN") ? 2 : 1 })),
      true,
      pessoa,
      atras,
    );
  // Cliente que comprou há 430 dias e não voltou: aparece na régua por tempo sem compra.
  await vender(l3.id, [{ produtoId: p("ARM-002").id, quantidade: 1 }], true, 30, 430);

  const medidas = { aroHorizontalMm: 52, aroVerticalMm: 38, ponteMm: 18, diagonalMaiorMm: 55 };
  const hoje = servico.hoje();
  const regional = (await servico.listarLaboratorios(tenant, empresa)).find((l) =>
    l.nome.startsWith("Laboratório Regional"),
  );
  const v1 = await vender(
    l1.id,
    [
      { produtoId: p("ARM-001").id, quantidade: 1 },
      { produtoId: p("LEN-001").id, quantidade: 2 },
    ],
    true,
    24,
  );
  const os1 = await servico.abrirOs(tenant, empresa, autor, {
    chave: `exemplo-${randomUUID()}`,
    vendaId: v1.id,
    laboratorioId: regional?.id,
    laboratorio: regional ? undefined : "Laboratório de exemplo",
    prazoPrometido: regional ? undefined : hoje,
    medidas,
  });
  await servico.avancarOs(tenant, empresa, autor, os1.os.id, "enviada_laboratorio");
  const v2 = await vender(
    l2.id,
    [
      { produtoId: p("ARM-002").id, quantidade: 1 },
      { produtoId: p("LEN-003").id, quantidade: 2 },
    ],
    true,
    25,
  );
  const os2 = await servico.abrirOs(tenant, empresa, autor, {
    chave: `exemplo-${randomUUID()}`,
    vendaId: v2.id,
    laboratorio: "Laboratório Capital (exemplo)",
    prazoPrometido: hoje,
    medidas,
  });
  await vender(l3.id, [{ produtoId: p("ARM-001").id, quantidade: 1 }], false, 26);

  // Ajustes diretos só no exemplo: datas no passado para vendas e movimentos, uma OS atrasada,
  // uma OS no laboratório há dias e estoque inicial antigo (para mostrar itens parados).
  await servico.repo.transacao(tenant, async (tx) => {
    for (const d of datadas) {
      const v = await tx.obter<Venda>("venda", d.vendaId);
      if (!v) continue;
      const em = new Date(d.quando).toISOString();
      await tx.salvar("venda", v.id, empresa, { ...v, criadaEm: em, pagaEm: v.pagaEm ? em : null });
    }
    const quando = new Map(datadas.map((d) => [`venda:${d.vendaId}`, new Date(d.quando).toISOString()]));
    // Estoque inicial há 320 dias (antes do histórico de vendas); a armação infantil e a multifocal nunca venderam
    // nas lojas do exemplo e aparecem como paradas. As demais lojas receberam reposição recente.
    const antigo = new Date(agora.getTime() - 320 * dia).toISOString();
    const recente = new Date(agora.getTime() - 40 * dia).toISOString();
    const codigoDe = new Map(produtos.map((x) => [x.id, x.codigo]));
    for (const m of await tx.listar<Movimento>("movimento", empresa)) {
      const antigoParado = ["ARM-003", "LEN-002"].includes(codigoDe.get(m.produtoId) ?? "") || m.lojaId === l4.id;
      const em =
        quando.get(m.referencia) ??
        (m.tipo === "entrada" ? (antigoParado || m.lojaId === l1.id ? antigo : recente) : null);
      if (em) await tx.salvar("movimento", m.id, empresa, { ...m, em });
    }
    const os = await tx.obter<OrdemServico>("os", os2.os.id);
    if (os)
      await tx.salvar("os", os.id, empresa, {
        ...os,
        prazoPrometido: new Date(agora.getTime() - 4 * dia).toISOString().slice(0, 10),
      });
    const os1Salva = await tx.obter<OrdemServico>("os", os1.os.id);
    if (os1Salva)
      await tx.salvar("os", os1Salva.id, empresa, {
        ...os1Salva,
        historico: os1Salva.historico.map((h) =>
          h.acao === "enviada_laboratorio" ? { ...h, em: new Date(agora.getTime() - 12 * dia).toISOString() } : h,
        ),
      });
  });
}
