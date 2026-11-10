// Somente executor local de testes: nunca é incluído na imagem ou carregado no serviço remoto de produção.
import { modalidadesMercado } from "../../packages/mod-integracoes/src/mercado-credito.ts";

const original = globalThis.fetch;
globalThis.fetch = async (input, init) => {
  const url = new URL(typeof input === "string" ? input : input instanceof URL ? input.href : input.url);
  if (url.hostname === "opendata.api.bb.com.br" && url.pathname.endsWith("/personal-financings"))
    return Response.json({
      data: [{ type: "FINANCIAMENTO_IMOBILIARIO" }],
      meta: { totalRecords: 1, totalPages: 1 },
    });
  if (url.hostname === "opendata.api.bb.com.br" && url.pathname.endsWith("/personal-loans"))
    return new Response(null, { status: 503 });
  if (url.hostname === "openbanking.banrisul.com.br" && url.pathname.includes("/opendata-"))
    return Response.json({
      data: [
        {
          type: url.pathname.endsWith("/personal-financings")
            ? "FINANCIAMENTO_IMOBILIARIO_SISTEMA_FINANCEIRO_HABITACAO_SFH"
            : "EMPRESTIMO_HOME_EQUITY",
        },
      ],
      meta: { totalRecords: 1, totalPages: 1 },
    });
  if (url.hostname === "api-openbanking.bancopan.com.br" && url.pathname.includes("/opendata-"))
    return Response.json({
      data: [{ type: "EMPRESTIMO_CREDITO_PESSOAL_SEM_CONSIGNACAO" }, { type: "EMPRESTIMO_CREDITO_PESSOAL_CONSIGNADO" }],
      meta: { totalRecords: 1, totalPages: 1 },
    });
  if (url.hostname !== "olinda.bcb.gov.br" || !url.pathname.includes("/taxaJuros/")) return original(input, init);
  const filtro = url.searchParams.get("$filter") ?? "";
  const m = Object.values(modalidadesMercado).find((m) =>
    m.mensal ? filtro.includes(m.nome) : filtro.includes(m.codigo),
  );
  if (!m) return Response.json({ value: [] });
  const agora = new Date(),
    anterior = new Date(Date.UTC(agora.getUTCFullYear(), agora.getUTCMonth() - 1, 1));
  const fim = new Date(Date.now() - 7 * 86400000).toISOString().slice(0, 10);
  return Response.json({
    value: [0, 1].map((n) => ({
      Modalidade: m.nome,
      InstituicaoFinanceira: `Banco fictício ${n ? "B" : "A"}`,
      TaxaJurosAoMes: m.mensal ? 0.8 + n * 0.2 : 2 + n,
      TaxaJurosAoAno: m.mensal ? 10.03 + n * 2.65 : 26.82 + n * 15.76,
      cnpj8: n ? "00000002" : "00000001",
      Posicao: n + 1,
      InicioPeriodo: fim,
      FimPeriodo: fim,
      codigoSegmento: "1",
      codigoModalidade: m.codigo,
      anoMes: anterior.toISOString().slice(0, 7),
    })),
  });
};
