import { Readable } from "node:stream";
import { deflateRawSync } from "node:zlib";
import { describe, expect, it } from "vitest";
import {
  camposCsv,
  coletorConstrutoras,
  lerCatalogoLorenzetti,
  lerSintetico,
  lerSubsidiado,
  linhasZip,
  linksBasesMcmv,
} from "./fonte-construtoras.ts";

/** ZIP de um arquivo, com descritor de dados (tamanhos zerados no cabeçalho, como os do ministério). */
function zip(nome: string, conteudo: string) {
  const dados = deflateRawSync(Buffer.from(conteudo, "utf8"));
  const cab = Buffer.alloc(30);
  cab.writeUInt32LE(0x04034b50, 0);
  cab.writeUInt16LE(20, 4);
  cab.writeUInt16LE(8, 6);
  cab.writeUInt16LE(8, 8);
  cab.writeUInt16LE(Buffer.byteLength(nome), 26);
  // Depois do deflate vem lixo (descritor e diretório central), que a leitura deve ignorar.
  return Buffer.concat([cab, Buffer.from(nome), dados, Buffer.from("PK\x07\x08diretorio-central")]);
}
const fluxo = (b: Buffer, pedaco = 7) =>
  Readable.from(
    (function* () {
      for (let i = 0; i < b.length; i += pedaco) yield b.subarray(i, i + pedaco);
    })(),
  );
const coletar = async (it: AsyncIterable<string>) => {
  const l: string[] = [];
  for await (const x of it) l.push(x);
  return l;
};

const SUBSIDIADO = [
  `"data_referencia";"cod_ibge";"txt_nome_municipio";"txt_sigla_uf";"txt_regiao";"dt_assinatura";"cod_operacao";"txt_nome_empreendimento";"txt_nome_agente_financeiro";"txt_modalidade";"txt_situacao_empreendimento";"qtd_uh";"qtd_uh_entregues";"qtd_uh_vigentes";"qtd_uh_distratadas";"val_contratado_total";"val_desembolsado";"txt_cnpj_construtora_entidade";"txt_nome_construtora_entidade";"txt_endereco";"txt_cep"`,
  `"30/06/2026";510.795;Tangará da Serra;MT;Centro-Oeste;"23/10/2024";"111";EDIFICIO EXEMPLO;CAIXA;FAR;Não Concluído;192;0;192;0;31.363.200,00;0;"00000000000191";CONSTRUTORA EXEMPLO LTDA;RUA FICTÍCIA, 1;"78300000"`,
  `"30/06/2026";510.780;Sapezal;MT;Centro-Oeste;"08/05/2025";"333";UNIDADES FNHIS;CAIXA;FNHIS;Não Concluído;50;0;50;0;6.500.000;0;"";;;""`,
  `"30/06/2026";520.140;Aparecida de Goiânia;GO;Centro-Oeste;"05/08/2009";"222";FORA DA REGIAO;CAIXA;FAR;Concluído;10;10;0;0;1.000,00;0;"1";X;Y;"1"`,
].join("\r\n");
const SINTETICO = [
  `"data_referencia";"cod_ibge";"txt_municipio";"mcmv_fgts_txt_uf";"txt_regiao";"num_ano";"num_mes";"qtd_uh_financiadas";"vlr_financiamento";"vlr_subsidio";"txt_compatibilidade_faixa_renda"`,
  `"24/07/2026";"510795";TANGARÁ DA SERRA;MT;CENTRO-OESTE;2026;3;2;480000.0;0.0;"3"`,
  `"24/07/2026";"510795";TANGARÁ DA SERRA;MT;CENTRO-OESTE;2026;3;1;150000.5;20000.0;"3"`,
  `"24/07/2026";"510795";TANGARÁ DA SERRA;MT;CENTRO-OESTE;2026;3;1;600000.0;0.0;""`,
  `"24/07/2026";"510250";CÁCERES;MT;CENTRO-OESTE;2026;3;9;900000.0;0.0;"2"`,
].join("\n");

describe("construtoras por dados abertos", () => {
  it("CSV com aspas e ponto e vírgula", () => {
    expect(camposCsv(`"a";b;"c ""d""";`)).toEqual(["a", "b", 'c "d"', ""]);
  });

  it("lê ZIP em fluxo, em pedaços pequenos, e ignora o que vem depois do deflate", async () => {
    expect(await coletar(linhasZip(fluxo(zip("x.csv", "um\r\ndois\ntrês"))))).toEqual(["um", "dois", "três"]);
    await expect(coletar(linhasZip(fluxo(Buffer.from("não é zip, é html"))))).rejects.toThrow(/ZIP/);
  });

  it("empreendimentos só da região, com valor por unidade e sem CNPJ", async () => {
    const e = await lerSubsidiado(linhasZip(fluxo(zip("s.csv", SUBSIDIADO), 64)));
    expect(e).toHaveLength(2);
    expect(e[1]).toMatchObject({ construtora: "Poder público ou entidade", valorPorUnidade: 130_000 });
    expect(e[0]).toMatchObject({
      id: "mcmv:111",
      construtora: "CONSTRUTORA EXEMPLO LTDA",
      cidade: "Tangará da Serra",
      unidades: 192,
      valorPorUnidade: 163_350,
      assinadoEm: "2024-10-23",
      situacao: "Não Concluído",
    });
    expect(JSON.stringify(e)).not.toMatch(/00000000000191/);
  });

  it("financiamentos somados por cidade, mês e faixa", async () => {
    const f = await lerSintetico(linhasZip(fluxo(zip("f.csv", SINTETICO), 50)));
    expect(f).toEqual([
      {
        cidade: "Tangará da Serra",
        ano: 2026,
        mes: 3,
        faixa: "3",
        unidades: 3,
        valorFinanciado: 630_001,
        valorSubsidio: 20_000,
      },
      {
        cidade: "Tangará da Serra",
        ano: 2026,
        mes: 3,
        faixa: "fora das faixas",
        unidades: 1,
        valorFinanciado: 600_000,
        valorSubsidio: 0,
      },
    ]);
    await expect(lerSintetico(linhasZip(fluxo(zip("f.csv", "a;b\n1;2"))))).rejects.toThrow(/Estrutura/);
  });

  it("acha os ZIPs atuais na página das bases", () => {
    const html = `<a href="https://www.gov.br/x/arquivos/mcmv_subsidiado_202606302.zip">a</a>
      <a href="https://www.gov.br/x/arquivos/mcmv_financ_sintetico_20260724_v2.zip/view">b</a>
      <a href="https://www.cidades.gov.br/x/mcmv_financ_analitico_20260724.zip">c</a>`;
    expect(linksBasesMcmv(html)).toEqual({
      subsidiado: "https://www.gov.br/x/arquivos/mcmv_subsidiado_202606302.zip",
      sintetico: "https://www.gov.br/x/arquivos/mcmv_financ_sintetico_20260724_v2.zip",
    });
  });

  it("catálogo da Lorenzetti: status, endereço, quartos e metragem, sem repetir", () => {
    const html = `<nav>Na Planta Em Obras Lançamento</nav><p>Reset Filters</p>
      <p>Pronto para Morar</p><p>Quadra 20, Loteamento Exemplo, Tangará da Serra - MT</p><p>2 - 3 quartos</p><p>52 - 66 Metros 2</p><p>Residencial Um</p><p>O Residencial Um é novo.</p>
      <p>Em Obras</p><p>Rua 3, Loteamento Exemplo</p><p>3 quartos</p><p>100,54 Metros 2</p><p>Edifício Dois</p>
      <p>Pronto para Morar</p><p>Quadra 20, Loteamento Exemplo, Tangará da Serra - MT</p><p>2 - 3 quartos</p><p>52 - 66 Metros 2</p><p>Residencial Um</p><p>Converse com um corretor</p>`;
    const c = lerCatalogoLorenzetti(html, "https://www.exemplo.com.br");
    expect(c.map((x) => [x.nome, x.situacao, x.quartos, x.area])).toEqual([
      ["Residencial Um", "Pronto para Morar", { min: 2, max: 3 }, { min: 52, max: 66 }],
      ["Edifício Dois", "Em Obras", { min: 3, max: 3 }, { min: 100.54, max: 100.54 }],
    ]);
    expect(c[0]?.url).toBe("https://www.exemplo.com.br/residencial-um");
  });

  it.each([200, 503])(
    "coleta preserva bases e não consulta catálogo com robots bloqueado ou indisponível (%s)",
    async (status) => {
      const pedidos: string[] = [];
      const requisitar = (async (u: string | URL | Request) => {
        const url = String(u);
        pedidos.push(url);
        if (url.includes("bases-de-dados"))
          return new Response(
            `<a href="https://www.gov.br/a/mcmv_subsidiado_20260630.zip">s</a><a href="https://www.gov.br/a/mcmv_financ_sintetico_20260724_v2.zip">f</a>`,
          );
        if (url.endsWith("mcmv_subsidiado_20260630.zip")) return new Response(zip("s.csv", SUBSIDIADO));
        if (url.endsWith("sintetico_20260724_v2.zip")) return new Response(zip("f.csv", SINTETICO));
        if (url.endsWith("robots.txt")) return new Response("User-agent: *\nDisallow: /", { status });
        return new Response("não", { status: 404 });
      }) as typeof fetch;
      const r = await coletorConstrutoras(requisitar)();
      expect(r.empreendimentos).toHaveLength(2);
      expect(r.financiamentos).toHaveLength(2);
      expect(r.referencias.map((x) => [x.fonte, x.referencia])).toEqual([
        ["mcmv_subsidiado", "2026-06-30"],
        ["mcmv_sintetico", "2026-07-24"],
      ]);
      expect(pedidos.some((p) => p.includes("encontre-o-seu-novo-lar"))).toBe(false);
    },
  );
});

// Endereço sem município nunca autoriza atribuir uma cidade por padrão.
it("catálogo não inventa Tangará quando a localização não está na fonte", () => {
  const registros = lerCatalogoLorenzetti(
    "Reset Filters Em Obras Rua fictícia 2 quartos 50 Metros 2 Empreendimento fictício Converse",
    "https://example.com",
  );
  expect(registros.length).toBe(1);
  expect(registros[0]?.cidade).toBe("Município não identificado");
});
