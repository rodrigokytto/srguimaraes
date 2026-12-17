import { createHash } from "node:crypto";
import type { ColetaFonteSuprimentos } from "@plataforma/mod-construtora";
import { z } from "zod";

const BASE = "https://dadosabertos.compras.gov.br";
const pagina = z.object({
  resultado: z.array(z.unknown()).max(500),
  totalRegistros: z.number().int().nonnegative(),
  totalPaginas: z.number().int().nonnegative(),
});
const catalogo = z.object({
  codigoItem: z.number().int().positive(),
  codigoGrupo: z.literal(56),
  descricaoItem: z.string().min(3),
  statusItem: z.literal(true),
});
const preco = z.object({
  codigoItemCatalogo: z.number().int().positive(),
  idCompra: z.union([z.number(), z.string()]),
  idItemCompra: z.union([z.number(), z.string()]),
  precoUnitario: z.number().positive().max(1_000_000_000),
  dataCompra: z.string(),
  marca: z.string().nullish(),
  nomeUnidadeFornecimento: z.string().nullish(),
  capacidadeUnidadeFornecimento: z.number().nullish(),
  siglaUnidadeMedida: z.string().nullish(),
  estado: z.string().nullish(),
  municipio: z.string().nullish(),
});
/** Referências iniciais verificadas no catálogo oficial, não uma recomendação de material para uma obra. */
const MATERIAIS = [454500, 441241, 216954] as const;
const limpar = (s: string, n = 1000) =>
  s
    .replace(/<[^>]*>/g, " ")
    .replace(/\b\d{3}\.?\d{3}\.?\d{3}-?\d{2}\b/g, "[documento removido]")
    .replace(/[\w.+-]+@[\w.-]+\.[a-z]{2,}/gi, "[contato removido]")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, n);
async function ler(url: string, buscar: typeof fetch) {
  const u = new URL(url);
  if (u.origin !== BASE || !u.pathname.startsWith("/modulo-")) throw Error("Fonte não permitida.");
  const r = await buscar(url, {
    redirect: "error",
    signal: AbortSignal.timeout(20_000),
    headers: { accept: "application/json", "user-agent": "GuimaraesRadar/1.0 (+https://guimaraes.kytto.com.br)" },
  });
  if (!r.ok) throw Error(`Fonte pública indisponível (HTTP ${r.status}).`);
  if (Number(r.headers.get("content-length") ?? 0) > 1_500_000 || !r.body)
    throw Error("Resposta excede o limite ou está vazia.");
  const leitor = r.body.getReader(),
    partes: Uint8Array[] = [];
  let tamanho = 0;
  while (true) {
    const p = await leitor.read();
    if (p.done) break;
    tamanho += p.value.byteLength;
    if (tamanho > 1_500_000) {
      await leitor.cancel();
      throw Error("Resposta excede o limite.");
    }
    partes.push(p.value);
  }
  return pagina.parse(JSON.parse(Buffer.concat(partes).toString("utf8")));
}
export async function coletarCatalogoConstrucao(buscar: typeof fetch = fetch): Promise<ColetaFonteSuprimentos> {
  const registros = new Map<string, ColetaFonteSuprimentos["registros"][number]>();
  let paginas = 0,
    totalInformado = 0,
    totalPaginas = 1,
    rejeitados = 0;
  for (let p = 1; p <= Math.min(totalPaginas, 10); p++) {
    const url = `${BASE}/modulo-material/4_consultarItemMaterial?pagina=${p}&tamanhoPagina=500&codigoGrupo=56&statusItem=true`;
    const r = await ler(url, buscar);
    paginas++;
    totalInformado = r.totalRegistros;
    totalPaginas = r.totalPaginas;
    if (r.totalRegistros === 0) throw Error("Catálogo inesperadamente vazio; retrato anterior deve ser preservado.");
    for (const bruto of r.resultado) {
      const v = catalogo.safeParse(bruto);
      if (!v.success) {
        rejeitados++;
        continue;
      }
      const d = v.data;
      registros.set(String(d.codigoItem), {
        id: `catmat:${d.codigoItem}`,
        codigo: d.codigoItem,
        descricao: limpar(d.descricaoItem),
        natureza: "catalogo_tecnico",
        url: `${BASE}/modulo-material/4_consultarItemMaterial?codigoItem=${d.codigoItem}`,
      });
    }
  }
  if (!registros.size) throw Error("Catálogo sem materiais válidos; retrato anterior deve ser preservado.");
  return {
    fonte: "suprimentos_catalogo",
    coletadoEm: new Date().toISOString(),
    registros: [...registros.values()],
    cobertura: {
      descricao:
        "CATMAT, grupo 56: materiais para construção ativos. Catálogo técnico nacional, sem preço, estoque ou entrega.",
      parcial: paginas < totalPaginas || registros.size !== totalInformado,
      paginas,
      totalInformado,
      rejeitados,
    },
  };
}
export async function coletarPrecosConstrucao(
  buscar: typeof fetch = fetch,
  agora = new Date(),
  codigos: readonly number[] = MATERIAIS,
): Promise<ColetaFonteSuprimentos> {
  const ate = new Intl.DateTimeFormat("en-CA", {
    timeZone: "America/Cuiaba",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(agora);
  const inicio = new Date(`${ate}T12:00:00Z`);
  inicio.setUTCFullYear(inicio.getUTCFullYear() - 1);
  const desde = inicio.toISOString().slice(0, 10),
    registros = new Map<string, ColetaFonteSuprimentos["registros"][number]>();
  let totalInformado = 0,
    rejeitados = 0,
    paginas = 0;
  const monitorados = z.array(z.number().int().positive().max(99_999_999)).min(1).max(10).parse(codigos);
  for (const codigo of monitorados)
    for (const uf of ["MT", "BR"]) {
      const query = new URLSearchParams({
        tipo: "codigoItemCatalogo",
        codigo: String(codigo),
        pagina: "1",
        tamanhoPagina: "50",
        dataCompraInicio: desde,
        dataCompraFim: ate,
        ...(uf === "MT" ? { estado: "MT" } : {}),
      });
      const url = `${BASE}/modulo-pesquisa-preco/1_consultarMaterial?${query}`;
      const r = await ler(url, buscar);
      totalInformado += r.totalRegistros;
      paginas++;
      for (const bruto of r.resultado) {
        const v = preco.safeParse(bruto);
        if (!v.success) {
          rejeitados++;
          continue;
        }
        const d = v.data,
          data = new Date(`${d.dataCompra}T12:00:00Z`);
        const sigla = limpar(d.siglaUnidadeMedida ?? "", 30),
          fornecimento = limpar(d.nomeUnidadeFornecimento ?? "", 60);
        const centavos = Math.round(d.precoUnitario * 100);
        if (
          d.codigoItemCatalogo !== codigo ||
          !centavos ||
          !sigla ||
          !fornecimento ||
          !d.capacidadeUnidadeFornecimento ||
          d.capacidadeUnidadeFornecimento <= 0 ||
          !Number.isFinite(data.getTime()) ||
          data.toISOString().slice(0, 10) !== d.dataCompra ||
          d.dataCompra < desde ||
          d.dataCompra > ate ||
          (uf === "MT" && d.estado !== "MT")
        ) {
          rejeitados++;
          continue;
        }
        const id = createHash("sha256")
          .update(
            JSON.stringify([
              d.idCompra,
              d.idItemCompra,
              codigo,
              d.dataCompra,
              d.precoUnitario,
              fornecimento,
              d.capacidadeUnidadeFornecimento,
              sigla,
            ]),
          )
          .digest("hex");
        registros.set(id, {
          id,
          codigo,
          descricao: `Referência contratada CATMAT ${codigo}`,
          natureza: "contrato_publico",
          valorCentavos: centavos,
          valorOriginalReais: d.precoUnitario,
          unidade: `${fornecimento || "Unidade"} · ${d.capacidadeUnidadeFornecimento ?? "capacidade não informada"} ${sigla}`,
          marca: limpar(d.marca ?? "Não informada", 160),
          dataFato: d.dataCompra,
          ...(d.estado?.length === 2 ? { uf: d.estado } : {}),
          municipio: limpar(d.municipio ?? "Não informado", 120),
          url,
        });
      }
    }
  return {
    fonte: "suprimentos_precos",
    coletadoEm: agora.toISOString(),
    registros: [...registros.values()],
    cobertura: {
      descricao: `Amostra de contratos públicos dos últimos 12 meses, MT e Brasil, códigos ${monitorados.join(", ")}. Até 50 por consulta. Não são ofertas de loja nem preço entregue em TGA. Totais das consultas têm sobreposição.`,
      parcial: true,
      paginas,
      totalInformado,
      rejeitados,
    },
  };
}
