import type { AnuncioMercado } from "@plataforma/mod-leiloes";

const normalizar = (s: string) =>
  s
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .toLowerCase()
    .trim()
    .replace(/\s+/g, " ");
// Campos ausentes e títulos capturados como bairro não devem formar comparáveis.
const bairroValido = (bairro: string) => {
  const n = normalizar(bairro);
  return (
    n.length >= 2 &&
    n.length <= 65 &&
    /[a-z]/.test(n) &&
    !["nao informado", "nao informada", "sem bairro", "a definir"].includes(n) &&
    !/venda|financiamento|r\$|quadras|piscina|gourmet|m²/.test(n)
  );
};
const chave = (a: AnuncioMercado) =>
  JSON.stringify([normalizar(a.cidade), a.uf, normalizar(a.bairro), a.tipo, a.baseArea]);
/** Cobertura observada não é inventário completo da cidade; fontes e anúncios não equivalem a pessoas ou imóveis únicos. */
export function coberturaTga(anuncios: AnuncioMercado[], agora: Date) {
  const locais = [
    ...new Map(
      anuncios.filter((a) => a.uf === "MT" && normalizar(a.cidade) === "tangara da serra").map((a) => [a.url, a]),
    ).values(),
  ];
  const recente = (a: AnuncioMercado) => {
    const idade = +agora - Date.parse(a.observadoEm);
    return idade >= 0 && idade <= 30 * 86400000;
  };
  const atuais = locais.filter(recente);
  const grupos = new Map<string, AnuncioMercado[]>();
  for (const a of atuais)
    if (
      a.fonte !== "acervo" &&
      a.operacao === "venda" &&
      bairroValido(a.bairro) &&
      a.baseArea &&
      a.area &&
      a.area > 0 &&
      a.preco / a.area >= 20 &&
      a.preco / a.area <= 30000
    ) {
      const k = chave(a);
      const lista = grupos.get(k) ?? [];
      lista.push(a);
      grupos.set(k, lista);
    }
  const oportunidades = atuais
    .filter((a) => a.fonte !== "acervo" && a.operacao === "venda" && a.area && a.baseArea && bairroValido(a.bairro))
    .flatMap((a) => {
      const pares = (grupos.get(chave(a)) ?? []).filter(
        (b) => b.url !== a.url && b.area! >= a.area! * 0.7 && b.area! <= a.area! * 1.3,
      );
      // Mesmos preço e área são tratados conservadoramente como possível republicação, não como imóveis distintos.
      const unicos = [...new Map(pares.map((b) => [`${b.preco}|${b.area}`, b])).values()];
      if (unicos.length < 5 || new Set(unicos.map((b) => b.fonte)).size < 2) return [];
      const valores = unicos.map((b) => b.preco / b.area!).sort((x, y) => x - y),
        meio = Math.floor(valores.length / 2);
      const mediana = valores.length % 2 ? valores[meio]! : (valores[meio - 1]! + valores[meio]!) / 2;
      const diferenca = (a.preco / a.area! / mediana - 1) * 100;
      if (!Number.isFinite(diferenca) || diferenca > -15 || a.preco / a.area! < 20) return [];
      return [
        {
          fonte: a.fonte,
          referencia: a.referencia,
          titulo: a.titulo,
          url: a.url,
          bairro: a.bairro,
          preco: a.preco,
          area: a.area,
          baseArea: a.baseArea,
          observadoEm: a.observadoEm,
          diferencaPct: Math.round(diferenca * 10) / 10,
          medianaM2: Math.round(mediana * 100) / 100,
          amostra: unicos.length,
          fontes: new Set(unicos.map((b) => b.fonte)).size,
          comparaveis: unicos
            .slice(0, 20)
            .map((b) => ({ fonte: b.fonte, url: b.url, preco: b.preco, area: b.area, observadoEm: b.observadoEm })),
        },
      ];
    })
    .sort((a, b) => a.diferencaPct - b.diferencaPct || a.url.localeCompare(b.url));
  const resumir = (campo: "fonte" | "bairro") =>
    [
      ...new Set(
        locais.map((a) =>
          campo === "bairro" && !bairroValido(a.bairro) ? "Não informado ou inválido" : a[campo] || "Não informado",
        ),
      ),
    ]
      .map((nome) => {
        const itens = locais.filter(
          (a) =>
            (campo === "bairro" && !bairroValido(a.bairro)
              ? "Não informado ou inválido"
              : a[campo] || "Não informado") === nome,
        );
        return {
          nome,
          referencias: itens.length,
          recentes: itens.filter(recente).length,
          comCoordenadas: itens.filter((a) => a.localizacao).length,
          ultimaObservacao:
            itens
              .map((a) => a.observadoEm)
              .sort()
              .at(-1) ?? null,
        };
      })
      .sort((a, b) => b.referencias - a.referencias || a.nome.localeCompare(b.nome));
  return {
    calculadoEm: agora.toISOString(),
    municipioIbge: 5107958,
    resumo: {
      referencias: locais.length,
      recentes: atuais.length,
      antigasOuDataInvalida: locais.length - atuais.length,
      fontesObservadas: new Set(locais.filter((a) => a.fonte !== "acervo").map((a) => a.fonte)).size,
      comCoordenadas: locais.filter((a) => a.localizacao).length,
      semBairro: locais.filter((a) => !bairroValido(a.bairro)).length,
      candidatosCompra: oportunidades.length,
    },
    porFonte: resumir("fonte"),
    porBairro: resumir("bairro"),
    pontos: atuais
      .filter((a) => a.localizacao)
      .slice(0, 300)
      .map((a) => ({
        referencia: a.referencia,
        fonte: a.fonte,
        titulo: a.titulo,
        url: a.url,
        bairro: a.bairro,
        observadoEm: a.observadoEm,
        ...a.localizacao!,
      })),
    oportunidades: oportunidades.slice(0, 30),
    criterio:
      "Candidatos de venda ao menos 15% abaixo da mediana anunciada de cinco comparáveis de duas fontes externas, últimos 30 dias, mesmo bairro/tipo/base de área e área de 70% a 130%. Não inclui leilão.",
    aviso:
      "Cobertura parcial das fontes consultadas. Preços anunciados não comprovam transação, disponibilidade, documentação ou lucro. Coordenadas divulgadas não têm precisão confirmada. Valores e área iguais são deduplicação conservadora, não prova de identidade do imóvel.",
  };
}
