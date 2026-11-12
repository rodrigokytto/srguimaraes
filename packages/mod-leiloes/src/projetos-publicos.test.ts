import { expect, it } from "vitest";
import { coletarProjetos, lerContratos, lerPca, lerProjetoObrasgov, lerPropostas } from "./projetos-publicos.ts";

const codigo = "5107958",
  cnpj = "03788239000166";
const contrato = {
  numeroControlePNCP: `${cnpj}-2-000001/2026`,
  numeroControlePncpCompra: `${cnpj}-1-000001/2026`,
  orgaoEntidade: { cnpj, razaoSocial: "Município" },
  unidadeOrgao: { codigoIbge: codigo, ufSigla: "MT" },
  objetoContrato: "Construção de escola fictícia",
  valorGlobal: 1000,
  dataAssinatura: "2026-10-01",
  dataPublicacaoPncp: "2026-10-02T12:00:00",
  dataVigenciaFim: "2027-01-01",
  tipoPessoa: "PF",
  niFornecedor: "não persistir",
  nomeRazaoSocialFornecedor: "não persistir",
};
it("contrato exige órgão e território e não publica fornecedor pessoa física", () => {
  const r = lerContratos({ data: [contrato], totalPaginas: 1, numeroPagina: 1 }, codigo);
  expect(r.itens[0]).toMatchObject({ etapa: "Contratado", valor: 1000, naturezaValor: "Valor global do contrato" });
  expect(JSON.stringify(r)).not.toContain("não persistir");
  expect(
    lerContratos(
      {
        data: [{ ...contrato, unidadeOrgao: { codigoIbge: "9999999", ufSigla: "MT" } }],
        totalPaginas: 1,
        numeroPagina: 1,
      },
      codigo,
    ).itens,
  ).toHaveLength(0);
  expect(() => lerContratos({ data: [{}], totalPaginas: 1, numeroPagina: 1 }, codigo)).toThrow();
});
it.each([
  ["Construção de salas para o laboratório de metodologia científica", 1],
  ["Manutenção predial no campus", 1],
  ["Construção de uma metodologia administrativa", 0],
  ["Construção de fluxo de atendimento", 0],
])("classifica o escopo físico de %s", (objetoContrato, quantidade) => {
  const r = lerContratos({ data: [{ ...contrato, objetoContrato }], totalPaginas: 1, numeroPagina: 1 }, codigo);
  expect(r.itens).toHaveLength(quantidade);
});
it("PCA identifica itens separadamente sem transformar plano em contrato", () => {
  const r = lerPca(
    {
      data: [
        {
          idPcaPncp: `${cnpj}-0-000001/2026`,
          orgaoEntidadeCnpj: cnpj,
          orgaoEntidadeRazaoSocial: "Município",
          anoPca: 2026,
          itens: [
            { numeroItem: 1, descricaoItem: "Projeto de drenagem", valorTotal: 10, dataDesejada: "2026-12-01" },
            { numeroItem: 2, descricaoItem: "Reforma de escola", valorTotal: 20, dataDesejada: "2026-01-01" },
            { numeroItem: 3, descricaoItem: "Café", valorTotal: 5, dataDesejada: null },
          ],
        },
      ],
      totalPaginas: 7,
      numeroPagina: 1,
    },
    codigo,
  );
  expect(r.itens).toHaveLength(2);
  expect(new Set(r.itens.map((i) => i.id)).size).toBe(2);
  expect(r.paginas).toBe(7);
  expect(r.itens.every((i) => i.etapa === "Planejado")).toBe(true);
});
it("Obrasgov mantém situação declarada mesmo com percentual divergente e deduplica municípios", () => {
  const r = lerProjetoObrasgov(
    {
      data: [
        {
          id_projeto_investimento: "1234.56-78",
          desc_nome: "Escola fictícia",
          situacao: "Paralisada",
          dt_cadastro: "2022-01-01",
          organizacao_resp: "Órgão",
          investimentos_previstos: [{ vl_investimento_previsto: 100 }],
          pins: [{ latitude: "-14.6", longitude: "-57.5" }],
          areas_restricao: [{ area_restricao: "não inferir interseção" }],
        },
      ],
    },
    {
      data: [
        {
          id_projeto_investimento: "1234.56-78",
          percentual_execucao_fisica: 100,
          dt_atualizacao_execucao: "2026-01-01",
        },
      ],
    },
    "1234.56-78",
    [codigo, codigo],
  );
  expect(r.etapa).toBe("Paralisada");
  expect(r.execucaoPct).toBe(100);
  expect(r.municipios).toHaveLength(1);
  expect(JSON.stringify(r)).not.toContain("interseção");
  expect(() => lerProjetoObrasgov({ data: [] }, { data: [] }, "1234.56-78", [codigo])).toThrow();
});
it("proposta rejeitada continua proposta rejeitada sem inferir repasse", () => {
  const r = lerPropostas(
    {
      data: [
        {
          id_proposta: 1,
          cd_ibge_recebedor: Number(codigo),
          nm_ente_recebedor: "Município",
          ds_objeto: "Construção de praça",
          situacao_proposta: "Rejeitada",
          nr_vlr_total: 200,
          dt_proposta: "2025-01-01",
        },
      ],
      total_pages: 1,
      page_number: 1,
    },
    codigo,
  );
  expect(r.itens[0]).toMatchObject({ etapa: "Proposta · Rejeitada", naturezaValor: "Valor proposto" });
});
it("PCA aceita descrição vazia publicada, mas não a classifica como engenharia", () => {
  expect(
    lerPca(
      {
        data: [
          {
            idPcaPncp: `${cnpj}-0-000001/2026`,
            orgaoEntidadeCnpj: cnpj,
            orgaoEntidadeRazaoSocial: "Município",
            anoPca: 2026,
            itens: [{ numeroItem: 1, descricaoItem: "", valorTotal: 1, dataDesejada: null }],
          },
        ],
        totalPaginas: 1,
        numeroPagina: 1,
      },
      codigo,
    ).itens,
  ).toEqual([]);
});
it("coletor Obrasgov deduplica geometrias e mantém os oito vínculos territoriais", async () => {
  let chamadas = 0;
  const r = await coletarProjetos(
    "obrasgov",
    async (url) => {
      chamadas++;
      const u = new URL(url);
      if (u.pathname.endsWith("/geometria"))
        return {
          data: [
            { id_projeto_investimento: "1234.56-78", cod_ibge: u.searchParams.get("cod_ibge") },
            { id_projeto_investimento: "1234.56-78", cod_ibge: u.searchParams.get("cod_ibge") },
          ],
          total_pages: 1,
          page_number: 1,
        };
      if (u.pathname.endsWith("/execucao-fisica")) return { data: [], total_pages: 1, page_number: 1 };
      if (u.pathname.endsWith("/empenho"))
        return {
          data: [
            {
              id_projeto_investimento: "1234.56-78",
              ug_emitente: 12,
              nr_empenho: "2026NE000001",
              valor_empenho: 100,
              liquidado: null,
              pago: 20,
              credor: "não persistir",
            },
          ],
          total_pages: 1,
          page_number: 1,
        };
      return {
        data: [
          {
            id_projeto_investimento: "1234.56-78",
            desc_nome: "Escola fictícia",
            situacao: "Cadastrada",
            organizacao_resp: "Órgão",
          },
        ],
      };
    },
    new Date("2026-10-26"),
  );
  expect(r.dados).toHaveLength(1);
  expect(r.dados[0]?.municipios).toHaveLength(8);
  expect(chamadas).toBe(11);
  expect(r.dados[0]?.financeiro).toMatchObject({ estado: "disponivel", empenhado: 100, liquidado: null, pago: 20 });
  expect(JSON.stringify(r.dados[0])).not.toContain("não persistir");
  expect(r.parcial).toBe(false);
});
it("PCA limita páginas sem declarar cobertura completa", async () => {
  let chamadas = 0;
  const r = await coletarProjetos(
    "pca",
    async (url) => {
      chamadas++;
      return { data: [], totalPaginas: 10, numeroPagina: Number(new URL(url).searchParams.get("pagina")) };
    },
    new Date("2026-10-26"),
  );
  expect(chamadas).toBe(24);
  expect(r.parcial).toBe(true);
});
it("triagem descarta construção figurada, pneus e compras de informática", () => {
  const objetos = [
    "Construção, organização e implantação do fluxo e protocolo de atendimento",
    "PNEU CONSTRUÇÃO RADIAL 265/65",
    "Aquisição de licença do software para serviços de engenharia",
    "COMPUTADOR COMPLETO COM PLACA DE VÍDEO (ENGENHARIA)",
    "Engenharia de segurança e medicina do trabalho",
    "Construção de vestiário",
    "Materiais de construção civil",
  ];
  const r = lerPca(
    {
      data: [
        {
          idPcaPncp: `${cnpj}-0-000001/2026`,
          orgaoEntidadeCnpj: cnpj,
          orgaoEntidadeRazaoSocial: "Município",
          anoPca: 2026,
          itens: objetos.map((descricaoItem, i) => ({
            numeroItem: i + 1,
            descricaoItem,
            valorTotal: 10,
            dataDesejada: null,
          })),
        },
      ],
      totalPaginas: 1,
      numeroPagina: 1,
    },
    codigo,
  );
  expect(r.itens.map((x) => x.objeto)).toEqual(["Construção de vestiário", "Materiais de construção civil"]);
});
it("continuação Obrasgov coleta o restante sem repetir o primeiro lote", async () => {
  const detalhes: string[] = [];
  const baixar = async (url: string) => {
    const u = new URL(url),
      id = u.searchParams.get("id_projeto_investimento");
    if (u.pathname.endsWith("/geometria"))
      return {
        data:
          u.searchParams.get("cod_ibge") === codigo
            ? Array.from({ length: 100 }, (_, i) => ({ id_projeto_investimento: String(i + 1000), cod_ibge: codigo }))
            : [],
        total_pages: 1,
        page_number: 1,
      };
    if (u.pathname.endsWith("/execucao-fisica") || u.pathname.endsWith("/empenho"))
      return { data: [], total_pages: 1, page_number: 1 };
    detalhes.push(id!);
    return {
      data: [
        { id_projeto_investimento: id, desc_nome: "Obra fictícia", situacao: "Cadastrada", organizacao_resp: "Órgão" },
      ],
    };
  };
  const primeira = await coletarProjetos("obrasgov", baixar, new Date("2026-10-26"));
  expect(primeira.dados).toHaveLength(96);
  expect(primeira.progresso).toMatchObject({ tipo: "projetos", concluidos: 96, pendentes: 4 });
  const segunda = await coletarProjetos("obrasgov", baixar, new Date("2026-10-27"), primeira);
  expect(segunda.dados).toHaveLength(100);
  expect(segunda.parcial).toBe(false);
  expect(segunda.progresso?.pendentes).toBe(0);
  expect(new Set(detalhes).size).toBe(detalhes.length);
  expect(segunda.dados.find((p) => p.id === "1000")?.observadoEm).toBe("2026-10-26T00:00:00.000Z");
});
it.each(["contratos", "transferegov"] as const)(
  "continuação de %s retoma somente o município pendente",
  async (fonte) => {
    const urls: URL[] = [];
    const baixar = async (url: string) => {
      const u = new URL(url);
      urls.push(u);
      const pagina = Number(u.searchParams.get("pagina"));
      const municipioPendente =
        fonte === "contratos"
          ? u.searchParams.get("cnpjOrgao") === cnpj
          : u.searchParams.get("cd_ibge_recebedor") === codigo;
      const paginas = municipioPendente ? 4 : 1;
      return fonte === "contratos"
        ? { data: [], numeroPagina: pagina, totalPaginas: paginas }
        : { data: [], page_number: pagina, total_pages: paginas };
    };
    const primeira = await coletarProjetos(fonte, baixar, new Date("2026-10-26"));
    expect(primeira.parcial).toBe(true);
    expect(primeira.progresso?.paginas).toEqual({ [codigo]: 4 });
    const antes = urls.length;
    const segunda = await coletarProjetos(fonte, baixar, new Date("2026-10-27"), primeira);
    expect(urls.length - antes).toBe(1);
    expect(urls.at(-1)?.searchParams.get("pagina")).toBe("4");
    if (fonte === "contratos") expect(urls.at(-1)?.searchParams.get("dataFinal")).toBe("20261026");
    expect(segunda.parcial).toBe(false);
    expect(segunda.progresso?.pendentes).toBe(0);
  },
);

it("continuação PCA usa a janela original e avança páginas sem perder itens", async () => {
  const urls: string[] = [];
  const baixar = async (url: string) => {
    urls.push(url);
    const u = new URL(url),
      pagina = Number(u.searchParams.get("pagina"));
    return { data: [], numeroPagina: pagina, totalPaginas: u.searchParams.get("cnpj") === cnpj ? 4 : 1 };
  };
  const primeira = await coletarProjetos("pca", baixar, new Date("2026-10-26"));
  expect(primeira.progresso?.paginas).toEqual({ [codigo]: 4 });
  const antes = urls.length;
  const segunda = await coletarProjetos("pca", baixar, new Date("2026-10-27"), primeira);
  expect(urls.length - antes).toBe(1);
  expect(new URL(urls.at(-1)!).searchParams.get("dataFim")).toBe("20261026");
  expect(segunda.parcial).toBe(false);
  expect(segunda.progresso?.pendentes).toBe(0);
});
