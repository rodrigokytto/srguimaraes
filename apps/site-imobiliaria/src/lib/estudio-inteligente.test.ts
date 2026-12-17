import { describe, expect, it } from "vitest";
import {
  inferirAmbienteOuEtapa,
  ordenarCenasPorAmbiente,
  type Projeto,
  roteiroInicial,
  sugerirRoteiroInteligente,
} from "./estudio";
import { extrairBadgeFidedigna } from "./estudio-composicao";

describe("Geração Inteligente e Fidedigna de Vídeos a partir de Fotos", () => {
  it("deve inferir corretamente os ambientes e etapas técnicas da obra a partir dos nomes das fotos", () => {
    const resFachada = inferirAmbienteOuEtapa("foto_fachada_frontal.jpg");
    expect(resFachada.ambiente).toBe("Fachada Principal");
    expect(resFachada.legenda).toContain("Fachada contemporânea");

    const resFundacao = inferirAmbienteOuEtapa("fundacao_estacas_baldrame.png");
    expect(resFundacao.ambiente).toBe("Canteiro de Obras");
    expect(resFundacao.legenda).toContain("rigoroso controle tecnológico");

    const resLiving = inferirAmbienteOuEtapa("sala_estar_pe_direito_duplo.webp");
    expect(resLiving.ambiente).toBe("Living & Estar");
    expect(resLiving.legenda).toContain("Living integrado");

    const resGourmet = inferirAmbienteOuEtapa("varanda_gourmet_churrasqueira.jpg");
    expect(resGourmet.ambiente).toBe("Espaço Gourmet");

    const resSuite = inferirAmbienteOuEtapa("suite_master_closet.jpg");
    expect(resSuite.ambiente).toBe("Suíte Master");
  });

  it("deve gerar storyboard inteligente com narração sincronizada e alternância cinemática de câmeras", () => {
    const projetoFake: Projeto = {
      ...roteiroInicial,
      empresaId: "empresa-teste",
      autorId: "autor-teste",
      atualizadoEm: "2026-01-01T00:00:00.000Z",
      comentarios: [],
      geracoes: [],
      id: "proj-teste-01",
      titulo: "Residencial Tarumã Prime",
      chamada: "Solidez que constrói. Confiança que realiza.",
      duracao: 23,
      formato: "vertical",
      trilha: "sem",
      revisao: 1,
      cenas: [
        { id: "c1", ativoId: "a1", legenda: "", prompt: "", enquadramento: "inteiro", movimento: "fixo" },
        { id: "c2", ativoId: "a2", legenda: "", prompt: "", enquadramento: "inteiro", movimento: "fixo" },
        { id: "c3", ativoId: "a3", legenda: "", prompt: "", enquadramento: "inteiro", movimento: "fixo" },
      ],
      ativos: [
        { id: "a1", nome: "01_fachada_imponente.jpg", tipo: "imagem", mime: "image/jpeg", tamanho: 1024 },
        { id: "a2", nome: "02_living_integrado.jpg", tipo: "imagem", mime: "image/jpeg", tamanho: 1024 },
        { id: "a3", nome: "03_piscina_gourmet.jpg", tipo: "imagem", mime: "image/jpeg", tamanho: 1024 },
      ],
    };

    const resultado = sugerirRoteiroInteligente(projetoFake, "Guimarães Construtora");

    expect(resultado.cenas).toHaveLength(3);
    // Cada cena deve ter recebido legenda e movimento alternado
    expect(resultado.cenas[0]!.movimento).toBe("aproximar");
    expect(resultado.cenas[0]!.legenda).toContain("Fachada contemporânea");
    expect(resultado.cenas[1]!.movimento).toBe("panorama");
    expect(resultado.cenas[1]!.legenda).toContain("Living integrado");
    expect(resultado.cenas[2]!.movimento).toBe("subir");
    expect(resultado.cenas[2]!.legenda).toContain("Espaço gourmet");

    // Narração deve ser sincronizada e citar o projeto e ambientes reais
    expect(resultado.narracao).toContain("Fachada contemporânea");
    expect(resultado.narracao).toContain("Living integrado");
    expect(resultado.narracao).toContain("Espaço gourmet privativo");
    expect(resultado.narracao).toContain("Solidez que constrói. Confiança que realiza.");
  });

  it("extrairBadgeFidedigna deve retornar selos técnicos e fidedignos e nunca inventar dados genéricos falsos", () => {
    const projetoFake: Projeto = {
      ...roteiroInicial,
      empresaId: "empresa-teste",
      autorId: "autor-teste",
      atualizadoEm: "2026-01-01T00:00:00.000Z",
      comentarios: [],
      geracoes: [],
      id: "proj-teste-badge",
      titulo: "Residencial Tarumã",
      chamada: "Solidez que constrói",
      duracao: 20,
      formato: "vertical",
      trilha: "sem",
      revisao: 1,
      cenas: [
        { id: "c1", ativoId: "a1", legenda: "", prompt: "", enquadramento: "inteiro", movimento: "fixo" },
        { id: "c2", ativoId: "a2", legenda: "", prompt: "", enquadramento: "inteiro", movimento: "fixo" },
      ],
      ativos: [
        { id: "a1", nome: "obra_fundacao_estacas.jpg", tipo: "imagem", mime: "image/jpeg", tamanho: 1024 },
        { id: "a2", nome: "varanda_gourmet_churrasqueira.jpg", tipo: "imagem", mime: "image/jpeg", tamanho: 1024 },
      ],
    };

    const siteObjFake = {
      empresaId: "empresa-guimaraes-01",
      marca: { nome: "Guimarães Construtora", slogan: "Solidez que constrói." },
    } as any;

    const badgeObra = extrairBadgeFidedigna(projetoFake.cenas[0]!, 0, projetoFake, siteObjFake);
    expect(badgeObra).toBe("CANTEIRO DE OBRAS & FUNDAÇÃO");

    const badgeGourmet = extrairBadgeFidedigna(projetoFake.cenas[1]!, 1, projetoFake, siteObjFake);
    expect(badgeGourmet).toBe("ESPAÇO GOURMET");
  });

  it("ordenarCenasPorAmbiente deve reordenar fotos na sequência lógica do tour arquitetônico", () => {
    const projetoDesordenado: Projeto = {
      ...roteiroInicial,
      empresaId: "empresa-teste",
      autorId: "autor-teste",
      atualizadoEm: "2026-01-01T00:00:00.000Z",
      comentarios: [],
      geracoes: [],
      id: "proj-desordenado",
      titulo: "Tour Residencial",
      chamada: "Solidez que constrói",
      duracao: 25,
      formato: "vertical",
      trilha: "sem",
      revisao: 1,
      cenas: [
        { id: "c-noturna", ativoId: "a-noturna", legenda: "", prompt: "", enquadramento: "inteiro", movimento: "fixo" },
        { id: "c-suite", ativoId: "a-suite", legenda: "", prompt: "", enquadramento: "inteiro", movimento: "fixo" },
        { id: "c-fachada", ativoId: "a-fachada", legenda: "", prompt: "", enquadramento: "inteiro", movimento: "fixo" },
        { id: "c-living", ativoId: "a-living", legenda: "", prompt: "", enquadramento: "inteiro", movimento: "fixo" },
      ],
      ativos: [
        {
          id: "a-noturna",
          nome: "foto_fachada_noite_iluminacao.jpg",
          tipo: "imagem",
          mime: "image/jpeg",
          tamanho: 1024,
        },
        { id: "a-suite", nome: "suite_master_com_closet.jpg", tipo: "imagem", mime: "image/jpeg", tamanho: 1024 },
        { id: "a-fachada", nome: "fachada_frontal_diurna.jpg", tipo: "imagem", mime: "image/jpeg", tamanho: 1024 },
        { id: "a-living", nome: "living_estar_integrado.jpg", tipo: "imagem", mime: "image/jpeg", tamanho: 1024 },
      ],
    };

    const ordenado = ordenarCenasPorAmbiente(projetoDesordenado);
    const ordemAtivos = ordenado.cenas.map((c) => c.ativoId);

    // Sequência esperada: Fachada (1) -> Living (2) -> Suíte (4) -> Noturna (8)
    expect(ordemAtivos).toEqual(["a-fachada", "a-living", "a-suite", "a-noturna"]);
  });
});
