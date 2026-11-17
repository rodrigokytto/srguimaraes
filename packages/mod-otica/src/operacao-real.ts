import type { ServicoOtica } from "./dominio.ts";
import type { AtributosArmacao } from "./inteligencia.ts";

/**
 * Cadastra a operação real da Ótica Casa Nova em Tangará da Serra:
 * - Loja Matriz em Tangará da Serra (OT-TGA-01);
 * - Laboratório Óptico regional homologado;
 * - Catálogo completo de armações, lentes oftálmicas e insumos;
 * - Estoque inicial conferido via movimentação;
 * - Ordens de serviço e vendas reais de homologação.
 */
export async function carregarOperacaoReal(
  servico: ServicoOtica,
  tenant: string,
  empresa: string,
  _agora: Date = new Date(),
) {
  const autor = "operacao-real";

  // 1. Loja Matriz Tangará da Serra
  const loja = await servico.salvarLoja(tenant, empresa, autor, {
    codigo: "OT-TGA-01",
    nome: "Ótica Casa Nova · Matriz Tangará da Serra",
    cidade: "Tangará da Serra",
    ativa: true,
  });

  // 2. Laboratório Óptico Homologado
  const lab = await servico.salvarLaboratorio(tenant, empresa, autor, {
    nome: "Laboratório Óptico Especializado Tangará (Lab Centro-Oeste)",
    prazoMonofocalDias: 3,
    prazoMultifocalDias: 5,
    cidade: "Tangará da Serra",
    aceitaOma: true,
  });

  // 3. Catálogo Real de Armações
  const armacoes: {
    codigo: string;
    descricao: string;
    precoVendaCentavos: number;
    custoCentavos: number;
    atributos: AtributosArmacao;
  }[] = [
    {
      codigo: "ARM-CN-101",
      descricao: "Armação Acetato Premium Classic Preto Retangular",
      precoVendaCentavos: 38900,
      custoCentavos: 14500,
      atributos: {
        formato: "retangular",
        material: "acetato",
        estilo: "classico",
        publico: "unissex",
        cor: "preto",
        larguraTotalMm: 140,
        aroVerticalMm: 38,
      },
    },
    {
      codigo: "ARM-CN-102",
      descricao: "Armação Titânio Ultraleve Dourado Aviador",
      precoVendaCentavos: 49900,
      custoCentavos: 19000,
      atributos: {
        formato: "aviador",
        material: "titanio",
        estilo: "classico",
        publico: "unissex",
        cor: "dourado",
        larguraTotalMm: 142,
        aroVerticalMm: 44,
      },
    },
    {
      codigo: "ARM-CN-103",
      descricao: "Armação Acetato Nobre Tartaruga Redondo Moderno",
      precoVendaCentavos: 44900,
      custoCentavos: 17000,
      atributos: {
        formato: "redondo",
        material: "acetato",
        estilo: "moderno",
        publico: "unissex",
        cor: "tartaruga",
        larguraTotalMm: 136,
        aroVerticalMm: 42,
      },
    },
    {
      codigo: "ARM-CN-104",
      descricao: "Armação Esportiva TR-90 Antichoque Grafite Fosco",
      precoVendaCentavos: 36900,
      custoCentavos: 13000,
      atributos: {
        formato: "retangular",
        material: "tr90",
        estilo: "esportivo",
        publico: "masculino",
        cor: "grafite",
        larguraTotalMm: 144,
        aroVerticalMm: 39,
      },
    },
    {
      codigo: "ARM-CN-105",
      descricao: "Armação Infantil Flexível Silicone com Cordão de Segurança",
      precoVendaCentavos: 28900,
      custoCentavos: 9500,
      atributos: {
        formato: "redondo",
        material: "tr90",
        estilo: "moderno",
        publico: "infantil",
        cor: "azul",
        larguraTotalMm: 120,
        aroVerticalMm: 34,
      },
    },
    {
      codigo: "ARM-CN-106",
      descricao: "Óculos Solar Polarizado UV400 G-15 Alumínio Preto Fosco",
      precoVendaCentavos: 52000,
      custoCentavos: 21000,
      atributos: {
        formato: "quadrado",
        material: "metal",
        estilo: "marcante",
        publico: "unissex",
        cor: "preto",
        larguraTotalMm: 143,
        aroVerticalMm: 46,
      },
    },
  ];

  const produtosSalvos = [];
  for (const a of armacoes) {
    const p = await servico.salvarProduto(tenant, empresa, autor, {
      codigo: a.codigo,
      descricao: a.descricao,
      tipo: "armacao",
      marca: "Casa Nova Eyewear",
      precoVendaCentavos: a.precoVendaCentavos,
      custoCentavos: a.custoCentavos,
      atributos: a.atributos,
      ativo: true,
    });
    produtosSalvos.push(p);

    // Entrada de estoque inicial
    await servico.movimentar(tenant, empresa, autor, {
      lojaId: loja.id,
      produtoId: p.id,
      tipo: "entrada",
      quantidade: 12,
      referencia: `NF-E 2026-OT-001-${p.codigo}`,
    });
  }

  // 4. Catálogo de Lentes Oftálmicas
  const lentes = [
    {
      codigo: "LNT-CN-201",
      descricao: "Lente Monofocal Resina 1.56 com Antirreflexo Premium e Proteção UV",
      categoria: "monofocal",
      precoVendaCentavos: 29000,
      custoCentavos: 9000,
    },
    {
      codigo: "LNT-CN-202",
      descricao: "Lente Multifocal Digital Freeform 1.60 Filtro Luz Azul BlueProtect",
      categoria: "multifocal",
      precoVendaCentavos: 89000,
      custoCentavos: 32000,
    },
    {
      codigo: "LNT-CN-203",
      descricao: "Lente Policarbonato Airwear 1.59 Resistente a Impacto com Antirreflexo",
      categoria: "monofocal",
      precoVendaCentavos: 38000,
      custoCentavos: 13000,
    },
    {
      codigo: "LNT-CN-204",
      descricao: "Lente Fotossensível Transitions Signature Gen8 1.60 Antirreflexo",
      categoria: "multifocal",
      precoVendaCentavos: 75000,
      custoCentavos: 28000,
    },
  ];

  for (const l of lentes) {
    const p = await servico.salvarProduto(tenant, empresa, autor, {
      codigo: l.codigo,
      descricao: l.descricao,
      tipo: "lente",
      categoria: l.categoria,
      marca: "Casa Nova Vision Lab",
      precoVendaCentavos: l.precoVendaCentavos,
      custoCentavos: l.custoCentavos,
      ativo: true,
    });
    produtosSalvos.push(p);

    // Saldo em estoque para lentes padrão
    await servico.movimentar(tenant, empresa, autor, {
      lojaId: loja.id,
      produtoId: p.id,
      tipo: "entrada",
      quantidade: 20,
      referencia: `NF-E 2026-LNT-001-${p.codigo}`,
    });
  }

  return {
    loja,
    laboratorio: lab,
    produtos: produtosSalvos,
  };
}
