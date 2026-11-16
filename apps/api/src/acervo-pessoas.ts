import { aderencia, type Imovel, precoReferencia, TIPOS_IMOVEL } from "@plataforma/mod-imobiliaria";
import type { AcervoParaPessoas, ImovelCompativel } from "@plataforma/mod-pessoas";

/**
 * Liga o perfil de busca do Cliente 360 ao acervo publicado da imobiliária. Só sai o que o site já mostra
 * (código, título, bairro, preço, foto e link do anúncio); endereço, proprietário e corretor ficam de fora.
 */
export function criarAcervoParaPessoas(listarPublicados: (tenantId: string) => Promise<Imovel[]>): AcervoParaPessoas {
  const resumo = (i: Imovel, finalidade?: "venda" | "aluguel") => ({
    imovelId: i.id,
    codigo: i.codigo,
    titulo: i.titulo,
    tipo: TIPOS_IMOVEL[i.tipo]?.nome ?? i.tipo,
    bairro: i.bairro,
    cidade: i.cidade,
    preco: precoReferencia(i, finalidade),
    quartos: i.quartos,
    area: i.areaConstruida ?? i.areaTerreno ?? null,
    foto: [...i.fotos].sort((a, b) => a.ordem - b.ordem)[0]?.url ?? null,
    url: `/imovel/${i.slug}`,
    publicadoEm: i.publicadoEm ? new Date(i.publicadoEm).toISOString() : null,
  });
  return {
    async compativeis(tenantId, criterios, limite) {
      const lista: ImovelCompativel[] = [];
      for (const i of await listarPublicados(tenantId)) {
        const a = aderencia(i, criterios);
        if (a.eliminado || a.pontos < 50) continue;
        lista.push({ ...resumo(i, criterios.finalidade), pontos: a.pontos, atende: a.atende, atencao: a.atencao });
      }
      return lista
        .sort((x, y) => y.pontos - x.pontos || (y.publicadoEm ?? "").localeCompare(x.publicadoEm ?? ""))
        .slice(0, limite);
    },
    async novosParaPerfis(tenantId, dias, perfis, minimo) {
      const desde = Date.now() - dias * 86_400_000;
      const novos = (await listarPublicados(tenantId)).filter(
        (i) => i.publicadoEm && new Date(i.publicadoEm).getTime() >= desde,
      );
      return novos
        .map((i) => ({
          imovel: resumo(i),
          clientes: perfis
            .map((p) => ({ pessoaId: p.pessoaId, a: aderencia(i, p.criterios) }))
            .filter((x) => !x.a.eliminado && x.a.pontos >= minimo)
            .map((x) => ({ pessoaId: x.pessoaId, pontos: x.a.pontos }))
            .sort((x, y) => y.pontos - x.pontos),
        }))
        .filter((x) => x.clientes.length)
        .sort((x, y) => (y.imovel.publicadoEm ?? "").localeCompare(x.imovel.publicadoEm ?? ""));
    },
  };
}
