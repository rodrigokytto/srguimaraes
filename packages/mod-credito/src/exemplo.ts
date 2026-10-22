import type { ServicoCredito } from "./servico.ts";

/** Mesma pessoa fictícia dos exemplos da central de documentos (só id). */
const PESSOA_EXEMPLO = "00000000-0000-4000-8000-00000000e001";
const CONJUGE_EXEMPLO = "00000000-0000-4000-8000-00000000e002";
const FIADOR_EXEMPLO = "00000000-0000-4000-8000-00000000e003";
const CLIENTE_OTICA_EXEMPLO = "00000000-0000-4000-8000-00000000e004";

/** Três dossiês fictícios (modo em memória), marcados como exemplo. */
export async function carregarExemploCredito(servico: ServicoCredito, tenant: string) {
  const autor = "exemplo";
  await servico.criar(
    tenant,
    autor,
    {
      operacao: "financiamento_imobiliario",
      participantes: [
        { pessoaId: PESSOA_EXEMPLO, papel: "titular", rendaMensalCentavos: 850_000, tipoRenda: "formal" },
        { pessoaId: CONJUGE_EXEMPLO, papel: "conjuge", rendaMensalCentavos: 420_000, tipoRenda: "autonomo" },
      ],
      valores: {
        valorBemCentavos: 42_000_000,
        entradaCentavos: 9_000_000,
        prazoMeses: 360,
        taxaAnualPercent: 10.5,
        sistema: "SAC",
        aluguelCentavos: 0,
        compromissosMensaisCentavos: 45_000,
      },
    },
    true,
  );
  await servico.criar(
    tenant,
    autor,
    {
      operacao: "locacao_fiador",
      participantes: [
        { pessoaId: PESSOA_EXEMPLO, papel: "titular", rendaMensalCentavos: 850_000, tipoRenda: "formal" },
        { pessoaId: FIADOR_EXEMPLO, papel: "fiador", rendaMensalCentavos: 1_200_000, tipoRenda: "aposentadoria" },
      ],
      valores: {
        valorBemCentavos: 0,
        entradaCentavos: 0,
        prazoMeses: 30,
        taxaAnualPercent: 0,
        sistema: "PRICE",
        aluguelCentavos: 320_000,
        compromissosMensaisCentavos: 0,
      },
    },
    true,
  );
  await servico.criar(
    tenant,
    autor,
    {
      operacao: "crediario_otica",
      participantes: [
        { pessoaId: CLIENTE_OTICA_EXEMPLO, papel: "titular", rendaMensalCentavos: 280_000, tipoRenda: "formal" },
      ],
      valores: {
        valorBemCentavos: 189_000,
        entradaCentavos: 39_000,
        prazoMeses: 10,
        taxaAnualPercent: 0,
        sistema: "PRICE",
        aluguelCentavos: 0,
        compromissosMensaisCentavos: 30_000,
      },
    },
    true,
  );
}
