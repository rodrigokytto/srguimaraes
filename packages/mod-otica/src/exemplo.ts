import { randomUUID } from "node:crypto";
import type { OrdemServico, ServicoOtica, Venda } from "./dominio.ts";

/**
 * Dados de exemplo para o modo em memória (sem banco): quatro lojas, catálogo e movimentos fictícios,
 * todos identificados como exemplo. Não contém receita nem dado pessoal: clientes são só ids aleatórios.
 */
export async function carregarExemplo(servico: ServicoOtica, tenant: string, empresa: string, agora: Date) {
  const autor = "exemplo";
  const lojas = [];
  for (const [codigo, nome] of [
    ["OT-01", "Loja Centro (exemplo)"],
    ["OT-02", "Loja Shopping (exemplo)"],
    ["OT-03", "Loja Avenida (exemplo)"],
    ["OT-04", "Loja Bairro (exemplo)"],
  ] as const)
    lojas.push(await servico.salvarLoja(tenant, empresa, autor, { codigo, nome, cidade: "Mato Grosso" }));
  const produtos = [];
  for (const p of [
    {
      codigo: "ARM-001",
      descricao: "Armação acetato preta (exemplo)",
      tipo: "armacao",
      categoria: "acetato",
      preco: 32000,
      custo: 14000,
    },
    {
      codigo: "ARM-002",
      descricao: "Armação metal dourada (exemplo)",
      tipo: "armacao",
      categoria: "metal",
      preco: 45000,
      custo: 19000,
    },
    {
      codigo: "ARM-003",
      descricao: "Armação infantil flexível (exemplo)",
      tipo: "armacao",
      categoria: "infantil",
      preco: 22000,
      custo: 9000,
    },
    {
      codigo: "LEN-001",
      descricao: "Lente monofocal 1.56 antirreflexo (exemplo)",
      tipo: "lente",
      categoria: "monofocal",
      preco: 18000,
      custo: 6000,
    },
    {
      codigo: "LEN-002",
      descricao: "Lente multifocal 1.67 (exemplo)",
      tipo: "lente",
      categoria: "multifocal",
      preco: 98000,
      custo: 41000,
    },
    {
      codigo: "LEN-003",
      descricao: "Lente filtro azul 1.59 (exemplo)",
      tipo: "lente",
      categoria: "monofocal",
      preco: 26000,
      custo: 9500,
    },
  ] as const)
    produtos.push(
      await servico.salvarProduto(tenant, empresa, autor, {
        codigo: p.codigo,
        descricao: p.descricao,
        marca: "Marca de exemplo",
        tipo: p.tipo,
        categoria: p.categoria,
        precoVendaCentavos: p.preco,
        custoCentavos: p.custo,
      }),
    );
  for (const [i, loja] of lojas.entries())
    for (const produto of produtos)
      await servico.movimentar(tenant, empresa, autor, {
        lojaId: loja.id,
        produtoId: produto.id,
        tipo: "entrada",
        quantidade: produto.tipo === "lente" ? 20 - i * 3 : 8 - i,
        referencia: "Estoque inicial de exemplo",
      });
  const [l1, l2, l3] = lojas;
  const [a1, a2, , n1, n2] = produtos;
  if (!l1 || !l2 || !l3 || !a1 || !a2 || !n1 || !n2) return;
  const vender = async (lojaId: string, itens: { produtoId: string; quantidade: number }[], pagar: boolean) => {
    const { venda } = await servico.registrarVenda(tenant, empresa, autor, {
      chave: `exemplo-${randomUUID()}`,
      lojaId,
      pessoaId: randomUUID(),
      itens,
      formaPagamento: "pix",
    });
    if (pagar) await servico.pagar(tenant, empresa, autor, venda.id);
    return venda;
  };
  const medidas = { aroHorizontalMm: 52, aroVerticalMm: 38, ponteMm: 18, diagonalMaiorMm: 55 };
  const hoje = servico.hoje();
  const v1 = await vender(
    l1.id,
    [
      { produtoId: a1.id, quantidade: 1 },
      { produtoId: n1.id, quantidade: 2 },
    ],
    true,
  );
  const os1 = await servico.abrirOs(tenant, empresa, autor, {
    chave: `exemplo-${randomUUID()}`,
    vendaId: v1.id,
    laboratorio: "Laboratório de exemplo",
    prazoPrometido: hoje,
    medidas,
  });
  await servico.avancarOs(tenant, empresa, autor, os1.os.id, "enviada_laboratorio");
  const v2 = await vender(
    l2.id,
    [
      { produtoId: a2.id, quantidade: 1 },
      { produtoId: n2.id, quantidade: 2 },
    ],
    true,
  );
  const os2 = await servico.abrirOs(tenant, empresa, autor, {
    chave: `exemplo-${randomUUID()}`,
    vendaId: v2.id,
    laboratorio: "Laboratório de exemplo",
    prazoPrometido: hoje,
    medidas,
  });
  await vender(l3.id, [{ produtoId: a1.id, quantidade: 1 }], false);
  const antiga = await vender(l3.id, [{ produtoId: a2.id, quantidade: 1 }], true);
  // Ajustes diretos só no exemplo: uma OS atrasada e uma compra antiga para a régua de recompra.
  const dia = 86_400_000;
  await servico.repo.transacao(tenant, async (tx) => {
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
        prazoPrometido: new Date(agora.getTime() + 6 * dia).toISOString().slice(0, 10),
      });
    const v = await tx.obter<Venda>("venda", antiga.id);
    if (v)
      await tx.salvar("venda", v.id, empresa, { ...v, criadaEm: new Date(agora.getTime() - 430 * dia).toISOString() });
  });
}
