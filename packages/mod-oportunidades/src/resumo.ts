import type { OportunidadeAnalisada } from "./servico.ts";

const NAO_INFORMADO = "não informado pela fonte";
const reais = (v: number | null) =>
  v === null ? NAO_INFORMADO : v.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });

/**
 * Resumo para agentes e para a tela: só o que veio da fonte e o que foi calculado a partir dela.
 * Campo ausente na fonte aparece como "não informado pela fonte" — nunca é completado ou estimado.
 */
export function resumirOportunidade(o: OportunidadeAnalisada) {
  const c = o.calculo;
  const area =
    c.areaBase === null
      ? NAO_INFORMADO
      : `${c.areaBase.toLocaleString("pt-BR")} m² (${c.tipoArea === "terreno" ? "terreno" : `área ${c.tipoArea}`})`;
  const linhas = [
    `${o.tipo ?? "Imóvel"} em ${o.bairro || NAO_INFORMADO}, ${o.cidade}/${o.uf} — fonte: ${o.fonte}, nº ${o.chave}.`,
    `Preço: ${reais(o.preco)}. Avaliação da fonte: ${reais(o.valorAvaliacao)}. Desconto: ${c.descontoPct === null ? "não calculado" : `${c.descontoPct.toLocaleString("pt-BR")}%`}.`,
    `Área: ${area}. R$/m²: ${c.precoM2 === null ? "não calculado" : reais(c.precoM2)}.`,
    `Modalidade: ${o.modalidade || NAO_INFORMADO}. Financiamento: ${o.financiamento === null ? NAO_INFORMADO : o.financiamento ? "aceita" : "não aceita"}.`,
    `Situação na lista: ${o.situacaoLista === "na_lista" ? "na lista" : `saiu da lista em ${o.saiuEm?.slice(0, 10)}`}. Análise humana: ${o.analise.status}.`,
    `Nota de prioridade ${c.nota}/100 (${c.prioridade}). Motivos: ${c.motivos.map((m) => m.texto).join(" ")}`,
    c.aviso,
  ];
  return {
    id: o.id,
    fonte: o.fonte,
    chave: o.chave,
    uf: o.uf,
    cidade: o.cidade,
    bairro: o.bairro || null,
    tipo: o.tipo,
    preco: o.preco,
    valorAvaliacao: o.valorAvaliacao,
    descontoPct: c.descontoPct,
    precoM2: c.precoM2,
    modalidade: o.modalidade || null,
    financiamento: o.financiamento,
    link: o.link,
    situacaoLista: o.situacaoLista,
    statusAnalise: o.analise.status,
    nota: c.nota,
    prioridade: c.prioridade,
    motivos: c.motivos.map((m) => m.texto),
    checklistPendente: o.analise.checklist.filter((i) => i.situacao === "pendente").map((i) => i.rotulo),
    aviso: c.aviso,
    texto: linhas.join("\n"),
  };
}
