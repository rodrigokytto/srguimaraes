import { describe, expect, it } from "vitest";
import { assinaturaImovel } from "./assinatura-imovel.ts";
import { imoveisDemonstracao, siteGuimaraes } from "./demo.ts";
import { diagnosticarEstoque, medirPedidos, reconciliarEstoque } from "./operacao-confiavel.ts";
import type { Lead } from "./tipos.ts";
import type { RegistroAuditoria } from "./titular.ts";

const agora = new Date("2026-10-27T12:00:00Z"),
  site = siteGuimaraes();
const imovel = { ...imoveisDemonstracao(agora)[0]!, status: "publicado" as const };
const prova = (dias = 0): RegistroAuditoria => ({
  id: "prova",
  tenantId: site.tenantId,
  empresaId: site.empresaId,
  acao: "estoque.conferido",
  alvo: imovel.id,
  detalhe: JSON.stringify({ assinatura: assinaturaImovel(imovel), fonte: "proprietario" }),
  usuario: "equipe-ficticia",
  criadoEm: new Date(+agora - dias * 86400000),
});
describe("operação imobiliária com evidências", () => {
  it("não confunde edição com conferência, invalida mudança e expira em sete dias", () => {
    const ler = (imoveis = [imovel], auditoria: RegistroAuditoria[] = []) =>
      diagnosticarEstoque({ site, imoveis, auditoria, agora });
    expect(ler().itens[0]!.conferencia.estado).toBe("sem_conferencia");
    expect(ler([imovel], [prova()]).resumo.confirmados).toBe(1);
    expect(ler([{ ...imovel, visualizacoes: 999 }], [prova()]).resumo.confirmados).toBe(1);
    expect(ler([{ ...imovel, precoVenda: 123 }], [prova()]).itens[0]!.conferencia.estado).toBe("alterado");
    expect(ler([imovel], [prova(8)]).itens[0]!.conferencia.estado).toBe("vencida");
    expect(ler([imovel], [{ ...prova(), criadoEm: new Date(+agora + 1) }]).resumo.confirmados).toBe(0);
  });
  it("mede cobertura editorial sem confundir ausência com não possui ou misturar empresa", () => {
    const preenchido = {
      ...imovel,
      videos: [
        {
          url: "https://exemplo.com/tour.mp4",
          titulo: "Tour",
          descricao: "",
          categoria: "visita_completa" as const,
          ordem: 0,
        },
      ],
      fichaDetalhada: {
        conservacao: "boa" as const,
        acessibilidade: "nao" as const,
        ambientes: [{ nome: "Sala", descricao: "" }],
      },
    };
    const d = diagnosticarEstoque({
      site,
      agora,
      auditoria: [],
      imoveis: [preenchido, { ...preenchido, id: "outro", empresaId: "outro" }],
    });
    expect(d.resumo).toMatchObject({
      total: 1,
      comVideos: 1,
      comAmbientes: 1,
      comConservacao: 1,
      comAcessibilidadeInformada: 1,
      confirmados: 0,
    });
  });
  it("isola provas, não expõe dados pessoais e aponta possível duplicidade sem fundir", () => {
    const outro = { ...imovel, id: "outro", codigo: "OUTRO", enderecoPrivado: "Endereço fictício para teste" };
    const a = { ...imovel, enderecoPrivado: outro.enderecoPrivado };
    const d = diagnosticarEstoque({
      site,
      agora,
      imoveis: [a, outro, { ...a, id: "externo", empresaId: "outra" }],
      auditoria: [{ ...prova(), empresaId: "outra" }],
    });
    expect(d.itens).toHaveLength(2);
    expect(d.resumo.possiveisDuplicados).toBe(2);
    expect(d.resumo.confirmados).toBe(0);
    expect(JSON.stringify(d)).not.toContain("Endereço fictício");
    expect(JSON.stringify(d)).not.toContain("proprietarioPessoaId");
  });
  it("compara código/status/preço sem considerar ausência no arquivo como exclusão", () => {
    const d = reconciliarEstoque({
      site,
      imoveis: [imovel],
      linhas: [
        { codigo: imovel.codigo, status: "vendido", precoVenda: "R$ 123.456,78" },
        { codigo: "NOVO01", status: "publicado" },
      ],
    });
    expect(d.divergencias[0]!.campos).toEqual(expect.arrayContaining(["status", "precoVenda"]));
    expect(d.naoCadastrados).toEqual(["NOVO01"]);
    expect(reconciliarEstoque({ site, imoveis: [imovel], linhas: [] }).ausentesDoArquivo).toEqual([imovel.codigo]);
    expect(() =>
      reconciliarEstoque({
        site,
        imoveis: [imovel],
        linhas: [{ codigo: imovel.codigo, status: "publicado", precoVenda: "1.23" }],
      }),
    ).toThrow();
    expect(() =>
      reconciliarEstoque({
        site,
        imoveis: [imovel],
        linhas: [
          { codigo: "A1", status: "publicado" },
          { codigo: "a1", status: "vendido" },
        ],
      }),
    ).toThrow();
  });
  it("mede coorte por criação, deduplica IDs e não transforma visita agendada em realizada", () => {
    const l = {
      id: "1",
      tenantId: site.tenantId,
      empresaId: site.empresaId,
      origem: "site",
      tipo: "visita",
      status: "visita_agendada",
      criadoEm: new Date(+agora - 86400000),
      atualizadoEm: agora,
    } as Lead;
    const d = medirPedidos({
      site,
      agora,
      dias: 7,
      leads: [
        l,
        l,
        { ...l, id: "2", status: "ganho", origem: "painel" },
        { ...l, id: "3", empresaId: "outra" },
        { ...l, id: "4", criadoEm: new Date(+agora - 8 * 86400000) },
      ],
    });
    expect(d.total).toBe(2);
    expect(d.etapas.visita_agendada).toBe(1);
    expect(d.etapas.ganho).toBe(1);
    expect(d.porOrigem.find((x) => x.origem === "site")!.total).toBe(1);
    expect(d.taxaGanhosPct).toBe(50);
  });
});

it("uma busca isolada não orienta captação e falta de conferência pede verificação do estoque", async () => {
  const { orientarCaptacao } = await import("./operacao-confiavel.ts");
  expect(orientarCaptacao({ oferta: 0, ofertaConfirmada: 0, encomendasAbertas: 0, diasComSinal: 1 })).toMatch(
    /Acumular evidências/,
  );
  expect(orientarCaptacao({ oferta: 0, ofertaConfirmada: 0, encomendasAbertas: 1, diasComSinal: 1 })).toMatch(
    /Captação para validar/,
  );
  expect(orientarCaptacao({ oferta: 0, ofertaConfirmada: 0, encomendasAbertas: 0, diasComSinal: 2 })).toMatch(
    /Captação para validar/,
  );
  expect(orientarCaptacao({ oferta: 3, ofertaConfirmada: 0, encomendasAbertas: 1, diasComSinal: 2 })).toMatch(
    /Conferir o estoque/,
  );
});
