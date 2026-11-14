import type { LancamentoRegistro } from "../razao/servico.ts";
import type { TransacaoOfx } from "./ofx.ts";

export interface SugestaoConciliacao {
  fitid: string;
  linhaDescricao: string;
  linhaValor: number;
  linhaData: string;
  linhaTipo: "DEBIT" | "CREDIT";
  lancamentoId: string;
  lancamentoDescricao: string;
  lancamentoValor: number;
  lancamentoVencimento: string;
  scoreConfianca: number; // 0.0 a 1.0
  motivoMatch: string;
}

export function sugerirConciliacao(
  linhasExtrato: TransacaoOfx[],
  lancamentosPendentes: LancamentoRegistro[],
): SugestaoConciliacao[] {
  const sugestoes: SugestaoConciliacao[] = [];
  const lancamentosUsados = new Set<string>();

  for (const linha of linhasExtrato) {
    const tipoEsperado = linha.tipo === "CREDIT" ? "receita" : "despesa";

    let melhorMatch: { lancamento: LancamentoRegistro; score: number; motivo: string } | null = null;

    for (const lanc of lancamentosPendentes) {
      if (lancamentosUsados.has(lanc.id)) continue;
      if (lanc.tipo !== tipoEsperado) continue;
      if (lanc.status !== "pendente") continue;

      const diffValor = Math.abs(Number(lanc.valor) - linha.valor);
      if (diffValor > 0.02) continue; // valor diferente

      // Diferença em dias
      const dLinha = new Date(linha.data).getTime();
      const dLanc = new Date(lanc.vencimento).getTime();
      const diffDias = Math.abs(Math.round((dLinha - dLanc) / (1000 * 60 * 60 * 24)));

      if (diffDias > 5) continue; // Mais de 5 dias de tolerância

      let score = 0.8;
      let motivo = "Valor idêntico e vencimento próximo";

      if (diffDias === 0) {
        score += 0.1;
        motivo = "Valor e data exatos";
      }

      // Comparação textual na descrição ou documento
      const descLinha = linha.descricao.toLowerCase();
      const descLanc = lanc.descricao.toLowerCase();
      const contraparte = (lanc.contraparteNome || "").toLowerCase();

      if (linha.documento && lanc.documento && linha.documento === lanc.documento) {
        score = 1.0;
        motivo = "Documento bancário coincidente";
      } else if (contraparte && descLinha.includes(contraparte)) {
        score = Math.min(1.0, score + 0.1);
        motivo += ` (Favorecido ${lanc.contraparteNome} identificado no extrato)`;
      } else if (descLinha.includes(descLanc) || descLanc.includes(descLinha)) {
        score = Math.min(1.0, score + 0.1);
        motivo += " (Descrição coincidente)";
      }

      if (!melhorMatch || score > melhorMatch.score) {
        melhorMatch = { lancamento: lanc, score, motivo };
      }
    }

    if (melhorMatch && melhorMatch.score >= 0.7) {
      lancamentosUsados.add(melhorMatch.lancamento.id);
      sugestoes.push({
        fitid: linha.fitid,
        linhaDescricao: linha.descricao,
        linhaValor: linha.valor,
        linhaData: linha.data,
        linhaTipo: linha.tipo,
        lancamentoId: melhorMatch.lancamento.id,
        lancamentoDescricao: melhorMatch.lancamento.descricao,
        lancamentoValor: Number(melhorMatch.lancamento.valor),
        lancamentoVencimento: melhorMatch.lancamento.vencimento,
        scoreConfianca: Math.round(melhorMatch.score * 100) / 100,
        motivoMatch: melhorMatch.motivo,
      });
    }
  }

  return sugestoes;
}
