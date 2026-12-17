import { gerarSlug } from "./regras.ts";
import type { RepositorioImobiliaria } from "./repositorio.ts";
import type { Imovel, SiteImobiliaria } from "./tipos.ts";

/**
 * Leva o acervo coletado do site antigo da Guimarães (dados/guimaraes-acervo.json) para o banco.
 *
 * O carregamento inicial só grava imóveis quando o banco está vazio; depois disso, imóvel novo no site antigo
 * nunca chegava ao site novo. Regras, pensadas para não apagar o trabalho da equipe:
 * - imóvel que não existe no banco entra publicado, como está no site antigo;
 * - imóvel que existe só tem preenchido o que está VAZIO no banco (área, quartos, banheiros, vagas, preço,
 *   descrição curta e fotos); nada que a equipe já preencheu é trocado;
 * - preço diferente entre os dois sistemas não é trocado: entra na lista para a equipe conferir;
 * - imóvel listado em `saiuDoSiteAntigo` (estava na coleta anterior e sumiu da atual) fica "inativo" (sai do
 *   site, continua no painel), desde que a equipe não o tenha editado depois da importação. Imóvel cadastrado
 *   no painel nunca é tocado.
 */
export interface ResultadoSincronizacao {
  criados: string[];
  completados: { codigo: string; campos: string[] }[];
  inativados: string[];
  precoDiferente: { codigo: string; banco: number | null; siteAntigo: number | null }[];
  semMudanca: number;
}

const CAMPOS_NUMERICOS = ["areaConstruida", "areaTerreno", "quartos", "suites", "banheiros", "vagas"] as const;
const DESCRICAO_CURTA = 60;

export async function sincronizarAcervo(
  repo: RepositorioImobiliaria,
  site: Pick<SiteImobiliaria, "tenantId" | "empresaId">,
  acervo: Imovel[],
  opcoes: { aplicar: boolean; saiuDoSiteAntigo?: readonly string[]; agora?: Date },
): Promise<ResultadoSincronizacao> {
  const agora = opcoes.agora ?? new Date();
  const r: ResultadoSincronizacao = { criados: [], completados: [], inativados: [], precoDiferente: [], semMudanca: 0 };
  const banco = await repo.listarImoveis(site.tenantId, site.empresaId);
  const porCodigo = new Map(banco.map((i) => [i.codigo.toUpperCase(), i]));
  const codigosAcervo = new Set(acervo.map((i) => i.codigo.toUpperCase()));
  const sairam = new Set((opcoes.saiuDoSiteAntigo ?? []).map((c) => c.toUpperCase()));

  for (const origem of acervo) {
    const atual = porCodigo.get(origem.codigo.toUpperCase());
    if (!atual) {
      const novo: Imovel = {
        ...origem,
        tenantId: site.tenantId,
        empresaId: site.empresaId,
        status: "publicado",
        criadoEm: agora,
        atualizadoEm: agora,
        publicadoEm: origem.publicadoEm ?? agora,
      };
      novo.slug = gerarSlug(novo);
      r.criados.push(novo.codigo);
      if (opcoes.aplicar) await repo.salvarImovel(novo);
      continue;
    }

    const campos: string[] = [];
    const completo: Imovel = { ...atual };
    for (const c of CAMPOS_NUMERICOS) {
      if (!atual[c] && origem[c]) {
        (completo[c] as number | undefined) = origem[c];
        campos.push(c);
      }
    }
    for (const [c, fin] of [
      ["precoVenda", "venda"],
      ["precoAluguel", "aluguel"],
    ] as const) {
      if (!atual[c] && origem[c] && atual.finalidades.includes(fin)) {
        completo[c] = origem[c];
        campos.push(c);
      } else if (atual[c] && origem[c] && Math.abs(atual[c]! - origem[c]!) >= 1) {
        r.precoDiferente.push({ codigo: atual.codigo, banco: atual[c] ?? null, siteAntigo: origem[c] ?? null });
      }
    }
    if (
      atual.descricao.trim().length < DESCRICAO_CURTA &&
      origem.descricao.trim().length > atual.descricao.trim().length
    ) {
      completo.descricao = origem.descricao;
      campos.push("descricao");
    }
    if (atual.fotos.length < origem.fotos.length && atual.fotos.length < 3) {
      completo.fotos = origem.fotos;
      campos.push("fotos");
    }
    if (atual.caracteristicas.length === 0 && origem.caracteristicas.length > 0) {
      completo.caracteristicas = origem.caracteristicas;
      campos.push("caracteristicas");
    }
    if (campos.length) {
      completo.atualizadoEm = agora;
      r.completados.push({ codigo: atual.codigo, campos });
      if (opcoes.aplicar) await repo.salvarImovel(completo);
    } else r.semMudanca++;
  }

  // Saiu do site antigo: só os da lista e que a equipe não mexeu depois da importação.
  for (const atual of banco) {
    const codigo = atual.codigo.toUpperCase();
    if (!sairam.has(codigo) || codigosAcervo.has(codigo)) continue;
    if (atual.status !== "publicado" && atual.status !== "reservado") continue;
    const editadoDepois = atual.publicadoEm && atual.atualizadoEm.getTime() - atual.publicadoEm.getTime() > 60_000;
    if (editadoDepois) continue;
    r.inativados.push(atual.codigo);
    if (opcoes.aplicar) await repo.salvarImovel({ ...atual, status: "inativo", atualizadoEm: agora });
  }
  return r;
}
