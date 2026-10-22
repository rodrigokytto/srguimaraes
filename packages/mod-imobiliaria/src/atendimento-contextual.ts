import { normalizarTelefoneBR } from "@plataforma/mod-pessoas";
import { atendeFiltros, normalizarTexto, precoReferencia } from "./regras.ts";
import type { Imovel, Lead } from "./tipos.ts";

/** Contexto do mesmo negócio. Igualdade de telefone não comprova identidade civil. */
export function prepararAtendimento(pedido: Lead, leads: Lead[], imoveis: Imovel[], agora: Date) {
  const noEscopo = (r: { tenantId: string; empresaId: string }) =>
    r.tenantId === pedido.tenantId && r.empresaId === pedido.empresaId;
  const telefone = normalizarTelefoneBR(pedido.telefone);
  const anteriores = telefone
    ? leads
        .filter((l) => noEscopo(l) && normalizarTelefoneBR(l.telefone) === telefone)
        .sort((a, b) => b.criadoEm.getTime() - a.criadoEm.getTime() || a.id.localeCompare(b.id))
    : [];
  const referencia = imoveis.find((i) => noEscopo(i) && i.id === pedido.imovelId);
  const disponiveis = imoveis.filter((i) => noEscopo(i) && i.status === "publicado" && i.id !== pedido.imovelId);
  const porPerfil =
    pedido.tipo === "encomenda" &&
    pedido.encomenda &&
    Object.entries(pedido.encomenda).some(([chave, valor]) => {
      if (["ordem", "pagina", "porPagina"].includes(chave)) return false;
      if (Array.isArray(valor)) return valor.length > 0;
      if (typeof valor === "string") return valor.trim().length > 0;
      return typeof valor === "number" || valor === true;
    });
  const rotulos: Record<string, string> = {
    finalidade: "Finalidade",
    tipos: "Tipos",
    bairros: "Bairros",
    cidade: "Cidade",
    precoMin: "Preço mínimo",
    precoMax: "Preço máximo",
    quartosMin: "Quartos mínimos",
    suitesMin: "Suítes mínimas",
    vagasMin: "Vagas mínimas",
    areaMin: "Área mínima (m²)",
    aceitaFinanciamento: "Aceita financiamento",
    mcmv: "Minha Casa, Minha Vida",
    caracteristicas: "Características obrigatórias",
    texto: "Texto procurado",
  };
  const requisitos = porPerfil
    ? Object.entries(pedido.encomenda!).flatMap(([chave, valor]) => {
        if (
          !rotulos[chave] ||
          valor === undefined ||
          valor === false ||
          valor === "" ||
          (Array.isArray(valor) && !valor.length)
        )
          return [];
        const exibido =
          chave === "precoMin" || chave === "precoMax"
            ? Number(valor).toLocaleString("pt-BR", { style: "currency", currency: "BRL" })
            : Array.isArray(valor)
              ? valor.join(", ")
              : valor === true
                ? "Sim"
                : String(valor);
        return [`${rotulos[chave]}: ${exibido}`];
      })
    : [];
  let criterio: string;
  let compativeis: Imovel[];
  if (porPerfil) {
    criterio =
      "Todos os filtros cadastrados na encomenda são obrigatórios. Ordenação: atualização mais recente e código. Nenhum critério é relaxado.";
    compativeis = disponiveis.filter((i) => atendeFiltros(i, pedido.encomenda!));
    compativeis.sort((a, b) => b.atualizadoEm.getTime() - a.atualizadoEm.getTime() || a.codigo.localeCompare(b.codigo));
  } else if (referencia) {
    criterio =
      "Mesmo tipo, cidade, UF e finalidade em comum com o imóvel do pedido. Ordenação: mesmo bairro, diferença de quartos e atualização mais recente. Orçamento não informado: confirme antes de oferecer.";
    compativeis = disponiveis.filter(
      (i) =>
        i.tipo === referencia.tipo &&
        normalizarTexto(i.cidade) === normalizarTexto(referencia.cidade) &&
        i.uf === referencia.uf &&
        i.finalidades.some((f) => referencia.finalidades.includes(f)),
    );
    const mesmoBairro = (i: Imovel) => (normalizarTexto(i.bairro) === normalizarTexto(referencia.bairro) ? 1 : 0);
    compativeis.sort(
      (a, b) =>
        mesmoBairro(b) - mesmoBairro(a) ||
        Math.abs(a.quartos - referencia.quartos) - Math.abs(b.quartos - referencia.quartos) ||
        b.atualizadoEm.getTime() - a.atualizadoEm.getTime() ||
        a.codigo.localeCompare(b.codigo),
    );
  } else {
    criterio =
      "Informe finalidade, região, orçamento e características desejadas para preparar opções. Este pedido não tem perfil nem imóvel de referência utilizável.";
    compativeis = [];
  }
  const opcoes = compativeis.slice(0, 3).map((i) => {
    const fin = pedido.encomenda?.finalidade ?? i.finalidades.find((f) => referencia?.finalidades.includes(f));
    return {
      id: i.id,
      codigo: i.codigo,
      titulo: i.titulo,
      bairro: i.bairro,
      finalidade: fin ?? null,
      preco: fin ? precoReferencia(i, fin) : null,
      atualizadoEm: i.atualizadoEm,
      motivos: porPerfil
        ? ["Atende a todos os filtros cadastrados na encomenda."]
        : [
            "Mesmo tipo, cidade, UF e finalidade em comum.",
            ...(referencia && normalizarTexto(i.bairro) === normalizarTexto(referencia.bairro)
              ? ["Mesmo bairro do imóvel consultado."]
              : []),
            `${i.quartos} quartos cadastrados.`,
          ],
    };
  });
  const primeiroNome = pedido.nome.trim().split(/\s+/)[0] || "";
  const rascunho = opcoes.length
    ? `Olá, ${primeiroNome}! Sobre o pedido ${pedido.protocolo}, separei estas opções para avaliarmos: ${opcoes.map((i) => `${i.codigo} — ${i.titulo}`).join("; ")}. Vou confirmar disponibilidade e condições antes de agendarmos. Qual opção você gostaria de conhecer?`
    : `Olá, ${primeiroNome}! Sobre o pedido ${pedido.protocolo}, pode confirmar a finalidade, a região, o orçamento e as características que procura? Assim consigo conferir opções adequadas no nosso acervo.`;
  return {
    calculadoEm: agora,
    pedido: {
      id: pedido.id,
      protocolo: pedido.protocolo,
      nome: pedido.nome,
      status: pedido.status,
      responsavel: pedido.responsavelId,
    },
    criterio,
    requisitos,
    totalCompativeis: compativeis.length,
    opcoes,
    totalHistorico: anteriores.length,
    historico: anteriores.slice(0, 20).map((l) => ({
      id: l.id,
      protocolo: l.protocolo,
      tipo: l.tipo,
      status: l.status,
      imovelCodigo: l.imovelCodigo,
      criadoEm: l.criadoEm,
      atualizadoEm: l.atualizadoEm,
    })),
    rascunho,
  };
}
