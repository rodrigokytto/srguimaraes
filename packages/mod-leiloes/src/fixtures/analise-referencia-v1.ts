// Oráculo congelado da revisão publicada 048146b3. Alterações de regra exigem outra versão.
// Usado exclusivamente nos testes diferenciais, sem importação pelo runtime.
import { createHash } from "node:crypto";
import type { AnaliseMercado, AnuncioMercado } from "../mercado.ts";

const chaveAnuncio = (a: AnuncioMercado) => `${a.fonte}:${a.referencia}`;
const hash = (s: string) => createHash("sha256").update(s).digest("hex");
const normalizar = (s: string) =>
  s
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .toLowerCase()
    .trim()
    .replace(/\s+/g, " ");
export function analiseReferenciaV1(entradas: AnuncioMercado[], agora: Date): AnaliseMercado[] {
  const unicos = [...new Map(entradas.map((a) => [chaveAnuncio(a), a])).values()];
  const recente = (a: AnuncioMercado) => {
    const idade = agora.getTime() - Date.parse(a.observadoEm);
    return idade >= 0 && idade <= 30 * 86_400_000;
  };
  return unicos.map((a) => {
    const candidatos = unicos.filter(
      (b) =>
        chaveAnuncio(b) !== chaveAnuncio(a) &&
        b.url !== a.url &&
        b.fonte === "acervo" &&
        a.operacao !== "leilao" &&
        b.operacao === a.operacao &&
        b.tipo === a.tipo &&
        b.uf === a.uf &&
        normalizar(b.cidade) === normalizar(a.cidade) &&
        normalizar(a.bairro).length > 0 &&
        normalizar(b.bairro) === normalizar(a.bairro) &&
        !!a.area &&
        !!b.area &&
        a.baseArea !== null &&
        b.baseArea === a.baseArea &&
        b.area >= a.area * 0.7 &&
        b.area <= a.area * 1.3 &&
        recente(b),
    );
    const paginas = [
      ...new Map(
        [...candidatos].sort((a, b) => Date.parse(a.observadoEm) - Date.parse(b.observadoEm)).map((b) => [b.url, b]),
      ).values(),
    ];
    const pares = [...new Map(paginas.map((b) => [`${b.preco}|${b.area}`, b])).values()];
    const valores = pares.map((b) => b.preco / b.area!).sort((a, b) => a - b);
    const meio = Math.floor(valores.length / 2);
    const medianaM2 =
      valores.length >= 3 ? (valores.length % 2 ? valores[meio]! : (valores[meio - 1]! + valores[meio]!) / 2) : null;
    const precoM2 = a.area && a.baseArea ? a.preco / a.area : null;
    const diferencaReal = medianaM2 && precoM2 ? (precoM2 / medianaM2 - 1) * 100 : null;
    const diferencaPct = diferencaReal === null ? null : Math.round(diferencaReal * 10) / 10;
    const possiveisDuplicados = unicos
      .filter(
        (b) =>
          chaveAnuncio(b) !== chaveAnuncio(a) &&
          b.baseArea === a.baseArea &&
          b.tipo === a.tipo &&
          b.operacao === a.operacao &&
          normalizar(b.cidade) === normalizar(a.cidade) &&
          normalizar(a.bairro).length > 0 &&
          normalizar(b.bairro) === normalizar(a.bairro) &&
          a.area !== null &&
          b.area === a.area &&
          b.preco === a.preco,
      )
      .map(chaveAnuncio);
    const oportunidade =
      recente(a) &&
      a.fonte !== "acervo" &&
      a.operacao !== "leilao" &&
      diferencaReal !== null &&
      diferencaReal <= -15 &&
      possiveisDuplicados.length === 0;
    const datas = [a, ...pares].map((p) => Date.parse(p.observadoEm));
    const limiteRecencia = Math.min(...datas) + 7 * 86_400_000;
    const vermelho =
      oportunidade &&
      a.operacao === "venda" &&
      pares.length >= 5 &&
      diferencaReal !== null &&
      diferencaReal <= -25 &&
      diferencaReal >= -60 &&
      limiteRecencia > agora.getTime() &&
      valores[valores.length - 1]! / valores[0]! <= 1.5;
    const alerta: AnaliseMercado["alerta"] = {
      nivel: vermelho ? "vermelho" : oportunidade ? "amarelo" : "nenhum",
      motivo: vermelho
        ? "Prioridade de revisão: 25% a 60% abaixo da mediana anunciada, cinco ou mais comparáveis recentes e consistentes. Conferir existência, estado, documentação e custos antes de negociar."
        : oportunidade
          ? "Sinal para revisão; não atende à evidência adicional do alerta vermelho. Preços extremos exigem verificação."
          : "Sem sinal de prioridade suficiente neste recorte.",
      avaliadoEm: agora.toISOString(),
      validoAte: new Date(
        vermelho ? Math.min(agora.getTime() + 86_400_000, limiteRecencia) : agora.getTime() + 86_400_000,
      ).toISOString(),
      versao: "prioridade_regional_v1",
    };
    return {
      alerta,
      anuncio: a,
      precoM2: precoM2 === null ? null : Math.round(precoM2 * 100) / 100,
      amostra: pares.length,
      medianaM2: medianaM2 === null ? null : Math.round(medianaM2 * 100) / 100,
      diferencaPct,
      comparaveis: pares.map(chaveAnuncio),
      versaoComparaveis: hash(
        JSON.stringify(pares.map((p) => [chaveAnuncio(p), p.preco, p.area, p.baseArea, p.observadoEm])),
      ),
      oportunidade,
      possiveisDuplicados,
      motivo: !recente(a)
        ? "Referência com mais de 30 dias ou data futura; não sinaliza oportunidade."
        : possiveisDuplicados.length
          ? "Possível republicação ou unidade com a mesma assinatura de preço e área; revisar antes de considerar oportunidade."
          : a.operacao === "leilao"
            ? "Leilão exige análise própria; não misturar com venda convencional."
            : pares.length < 3
              ? "Amostra insuficiente: exige três anúncios comparáveis do acervo, mesmo bairro, operação, tipo e base de área (±30%)."
              : oportunidade
                ? "Preço por m² pelo menos 15% abaixo da mediana anunciada do acervo. Revisar documentação, estado e duplicidade antes de agir."
                : "Comparação com preços anunciados do acervo; não comprova valor de venda efetivada.",
    };
  });
}
