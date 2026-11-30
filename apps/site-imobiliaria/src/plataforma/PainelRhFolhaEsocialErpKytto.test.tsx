import { readFileSync } from "node:fs";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import PainelRhFolhaEsocialErpKytto, { type EnvioEsocialTela, EnviosEsocial } from "./PainelRhFolhaEsocialErpKytto";

const fonte = readFileSync(new URL("./PainelRhFolhaEsocialErpKytto.tsx", import.meta.url), "utf8");

const envio = (extra: Partial<EnvioEsocialTela>): EnvioEsocialTela => ({
  id: "esoc-1",
  competencia: "2026-11",
  etapa: "remuneracao",
  ambiente: "restrita",
  estado: "processado",
  protocolo: "1.2.0000000000000000007",
  validadoXsdEm: "2026-11-30T12:00:00.000Z",
  enviadoEm: "2026-11-30T12:00:01.000Z",
  consultadoEm: "2026-11-30T12:05:00.000Z",
  certificado: { titular: "EMPRESA SINTETICA", validoAte: "2027-11-30T12:00:00.000Z" },
  retornoEnvio: { cdResposta: 201, descResposta: "Lote Recebido com Sucesso.", ocorrencias: [] },
  retornoProcessamento: null,
  eventos: [
    {
      id: "ID1",
      tipo: "S-1200",
      matricula: "0001",
      situacao: "aceito",
      recibo: "1.2.0000000000000000011",
      descResposta: null,
      ocorrencias: [],
    },
    {
      id: "ID2",
      tipo: "S-1210",
      matricula: "0001",
      situacao: "rejeitado",
      recibo: null,
      descResposta: "Rubrica não cadastrada.",
      ocorrencias: [],
    },
  ],
  totais: { eventos: 2, aceitos: 1, rejeitados: 1 },
  ...extra,
});

describe("tela da folha e do eSocial sobre o servidor", () => {
  it("consome as rotas gravadas e não tem colaborador, recibo ou valor fixo", () => {
    expect(fonte).toContain("/api/admin/erp/folha/competencias");
    expect(fonte).toContain("/api/admin/erp/esocial");
    expect(fonte).not.toMatch(
      /Math\.random|Date\.now\(\)|setTimeout|FUNCIONARIOS_FOLHA|1\.2\.202611|\d{3}\.\d{3}\.\d{3}-\d{2}/,
    );
    const html = renderToStaticMarkup(<PainelRhFolhaEsocialErpKytto />);
    expect(html).toContain("Folha e eSocial");
    expect(html).not.toMatch(/Valdir|Carlos Santana|R\$\s?\d/);
  });

  it("mostra o estado real do lote: protocolo, recibo do aceito e motivo do rejeitado", () => {
    const html = renderToStaticMarkup(<EnviosEsocial envios={[envio({})]} ocupado={false} consultar={() => {}} />);
    expect(html).toContain("Processado: todos os eventos aceitos");
    expect(html).toContain("1.2.0000000000000000007");
    expect(html).toContain("S-1200 0001: 1.2.0000000000000000011");
    expect(html).toContain("S-1210 0001: Rubrica não cadastrada.");
    expect(html).toContain("1/2 aceitos");
    const aguardando = renderToStaticMarkup(
      <EnviosEsocial envios={[envio({ estado: "enviado" })]} ocupado={false} consultar={() => {}} />,
    );
    expect(aguardando).toContain("Consultar retorno");
    expect(renderToStaticMarkup(<EnviosEsocial envios={[]} ocupado={false} consultar={() => {}} />)).toContain(
      "Nenhum lote assinado ou enviado",
    );
  });
});
