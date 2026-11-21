import type { DadosFreteLoja } from "../../../api/src/erp-loja-operacao-modelo.ts";
export interface FretePublicoResolve {
  id: string;
  versao: number;
  nome: string;
  bairros: string[];
  localidades: string[];
  faixasCep: DadosFreteLoja["faixasCep"];
  modalidade: DadosFreteLoja["modalidade"];
  prioridade: number;
}
export interface CotacaoFreteResolve {
  disponivel: boolean;
  motivo?: string;
  valorFreteCentavos: number | null;
  simulacao: true;
  freteId?: string;
  versao?: number;
}
function normalizarCobertura(texto: string) {
  return texto
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .trim()
    .toLocaleLowerCase("pt-BR")
    .replace(/\s+/g, " ");
}
export function selecionarFreteResolve(
  fretes: FretePublicoResolve[],
  bairro: string,
  cep: string,
): FretePublicoResolve | null {
  const cepLimpo = cep.replace(/\D/g, "");
  const candidatos = fretes
    .filter(
      (frete) =>
        (frete.modalidade === "ambos" || frete.modalidade === "deslocamento_tecnico") &&
        ([...frete.bairros, ...frete.localidades].some(
          (nome) => normalizarCobertura(nome) === normalizarCobertura(bairro),
        ) ||
          (/^\d{8}$/.test(cepLimpo) &&
            frete.faixasCep.some((faixa) => {
              const inicio = faixa.inicio.replace(/\D/g, "");
              const fim = faixa.fim.replace(/\D/g, "");
              return /^\d{8}$/.test(inicio) && /^\d{8}$/.test(fim) && cepLimpo >= inicio && cepLimpo <= fim;
            }))),
    )
    .sort((a, b) => b.prioridade - a.prioridade);
  if (!candidatos[0] || (candidatos[1] && candidatos[0].prioridade === candidatos[1].prioridade)) return null;
  return candidatos[0];
}
/** Somente consulta: a API confere a cobertura, vigência e dados necessários; não contrata entregas. */
export async function cotarFreteResolve(
  site: string,
  bairro: string,
  cep: string,
  valorPedidoCentavos: number,
  signal?: AbortSignal,
  fetcher: typeof fetch = fetch,
): Promise<CotacaoFreteResolve> {
  const lista = await fetcher(`/api/loja-resolve/fretes?site=${encodeURIComponent(site)}`, {
    signal,
    cache: "no-store",
  });
  const dados = (await lista.json().catch(() => ({}))) as { fretes?: FretePublicoResolve[]; erro?: string };
  if (!lista.ok) throw new Error(dados.erro || "Tabela de fretes indisponível.");
  if (!Array.isArray(dados.fretes)) throw new Error("Resposta inválida da tabela de fretes.");
  const frete = selecionarFreteResolve(dados.fretes, bairro, cep);
  const cepLimpo = cep.replace(/\D/g, "");
  if (!frete)
    return {
      disponivel: false,
      valorFreteCentavos: null,
      simulacao: true,
      motivo: "Cobertura inexistente ou sobreposta: frete sob consulta com a equipe.",
    };
  const r = await fetcher(`/api/loja-resolve/fretes/simular?site=${encodeURIComponent(site)}`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    cache: "no-store",
    signal,
    body: JSON.stringify({
      freteId: frete.id,
      bairro,
      ...(frete.localidades.some((nome) => normalizarCobertura(nome) === normalizarCobertura(bairro))
        ? { localidade: bairro }
        : {}),
      modalidade: "deslocamento_tecnico",
      valorPedidoCentavos,
      ...(/^\d{8}$/.test(cepLimpo) ? { cep: cepLimpo } : {}),
    }),
  });
  const resultado = (await r.json().catch(() => ({}))) as Partial<CotacaoFreteResolve> & { erro?: string };
  if (!r.ok) throw new Error(resultado.erro || "Não foi possível simular o frete.");
  if (
    typeof resultado.disponivel !== "boolean" ||
    resultado.simulacao !== true ||
    (resultado.disponivel &&
      (!Number.isSafeInteger(resultado.valorFreteCentavos) || Number(resultado.valorFreteCentavos) < 0))
  )
    throw new Error("Resposta inválida da cotação de frete.");
  return resultado as CotacaoFreteResolve;
}
