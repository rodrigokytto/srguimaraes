import { z } from "zod";
import { assinaturaImovel } from "./assinatura-imovel.ts";
import { normalizarTexto } from "./regras.ts";
import { type Imovel, type Lead, type SiteImobiliaria, statusImovel } from "./tipos.ts";
import type { RegistroAuditoria } from "./titular.ts";

const DIA = 86400000;
export const fontesConferencia = z.enum(["proprietario", "vistoria_equipe", "sistema_origem"]);
const comprovante = z.object({ assinatura: z.string().regex(/^[a-f0-9]{64}$/), fonte: fontesConferencia }).strict();
const doEscopo = (site: SiteImobiliaria, x: { tenantId: string; empresaId: string }) =>
  site.tenantId === x.tenantId && site.empresaId === x.empresaId;
/** Uma edição ou visualização não cria prova de disponibilidade. Conferência é declaração da equipe, não certificação. */
export function diagnosticarEstoque(e: {
  site: SiteImobiliaria;
  imoveis: Imovel[];
  auditoria: RegistroAuditoria[];
  agora: Date;
}) {
  const imoveis = e.imoveis.filter((i) => doEscopo(e.site, i) && ["publicado", "reservado"].includes(i.status));
  const provas = new Map<string, RegistroAuditoria>();
  for (const p of [...e.auditoria].sort((a, b) => +b.criadoEm - +a.criadoEm))
    if (
      doEscopo(e.site, p) &&
      p.acao === "estoque.conferido" &&
      Number.isFinite(+p.criadoEm) &&
      +p.criadoEm <= +e.agora &&
      !provas.has(p.alvo)
    )
      provas.set(p.alvo, p);
  const enderecos = new Map<string, string[]>();
  for (const i of imoveis) {
    const endereco = i.enderecoPrivado?.trim();
    if (!endereco) continue;
    const k = JSON.stringify([normalizarTexto(i.cidade), normalizarTexto(endereco), i.tipo]);
    enderecos.set(k, [...(enderecos.get(k) ?? []), i.id]);
  }
  const duplicados = new Set([...enderecos.values()].filter((g) => g.length > 1).flat());
  const itens = imoveis
    .map((i) => {
      const assinatura = assinaturaImovel(i),
        p = provas.get(i.id);
      let prova: z.infer<typeof comprovante> | null = null;
      try {
        prova = comprovante.parse(JSON.parse(p?.detalhe ?? "null"));
      } catch {
        /* Histórico legado ou inválido não confirma estoque. */
      }
      const estado: "sem_conferencia" | "alterado" | "vencida" | "recente" =
        !prova || !p
          ? "sem_conferencia"
          : prova.assinatura !== assinatura
            ? "alterado"
            : +e.agora - +p.criadoEm > 7 * DIA
              ? "vencida"
              : "recente";
      const pendencias: string[] = [];
      for (const f of i.finalidades)
        if (
          !Number.isFinite(f === "venda" ? i.precoVenda : i.precoAluguel) ||
          (f === "venda" ? i.precoVenda : i.precoAluguel)! <= 0
        )
          pendencias.push(`Preço de ${f === "venda" ? "venda" : "locação"} ausente ou inválido`);
      if (!i.fotos.length) pendencias.push("Sem fotos");
      if (!(i.areaConstruida! > 0) && !(i.areaTerreno! > 0)) pendencias.push("Sem área positiva informada");
      if (i.valorCondominio === undefined) pendencias.push("Condomínio não informado; confirmar aplicabilidade");
      if (i.iptuAnual === undefined) pendencias.push("IPTU não informado; confirmar aplicabilidade");
      if (duplicados.has(i.id))
        pendencias.push("Possível duplicidade por endereço e tipo; conferir unidade e finalidades");
      return {
        id: i.id,
        codigo: i.codigo,
        titulo: i.titulo,
        cidade: i.cidade,
        bairro: i.bairro,
        status: i.status,
        assinatura,
        pendencias,
        possivelDuplicado: duplicados.has(i.id),
        conferencia: { estado, em: prova && p ? p.criadoEm : null, fonte: prova?.fonte ?? null },
        prioridade: estado !== "recente" ? 0 : pendencias.length ? 1 : 2,
      };
    })
    .sort(
      (a, b) =>
        a.prioridade - b.prioridade || b.pendencias.length - a.pendencias.length || a.codigo.localeCompare(b.codigo),
    );
  return {
    calculadoEm: e.agora,
    validadeDias: 7,
    resumo: {
      total: itens.length,
      publicados: itens.filter((i) => i.status === "publicado").length,
      confirmados: itens.filter((i) => i.conferencia.estado === "recente" && i.status === "publicado").length,
      pendentesConferencia: itens.filter((i) => i.conferencia.estado !== "recente").length,
      possiveisDuplicados: duplicados.size,
      comVideos: imoveis.filter((i) => (i.videos?.length ?? 0) > 0 || !!i.videoUrl).length,
      comAmbientes: imoveis.filter((i) => (i.fichaDetalhada?.ambientes?.length ?? 0) > 0).length,
      comConservacao: imoveis.filter((i) => !!i.fichaDetalhada?.conservacao).length,
      comAcessibilidadeInformada: imoveis.filter((i) => i.fichaDetalhada?.acessibilidade !== undefined).length,
      comPendencias: itens.filter((i) => i.pendencias.length).length,
    },
    itens,
  };
}
const linhaSchema = z
  .object({
    codigo: z
      .string()
      .trim()
      .regex(/^[A-Za-z0-9-]{1,30}$/)
      .transform((v) => v.toUpperCase()),
    status: statusImovel,
    precoVenda: z.string().max(35).optional(),
    precoAluguel: z.string().max(35).optional(),
  })
  .strict();
export type LinhaReconciliacao = z.input<typeof linhaSchema>;
function valor(s: string | undefined) {
  if (!s?.trim()) return undefined;
  const limpo = s.trim().replace(/^R\$\s*/, "");
  if (!/^(?:\d{1,3}(?:\.\d{3})+|\d+)(?:,\d{1,2})?$/.test(limpo))
    throw Error("Use valores brasileiros: 123456,78 ou 123.456,78.");
  const n = Number(limpo.replaceAll(".", "").replace(",", "."));
  if (!Number.isFinite(n) || n > 1_000_000_000) throw Error("Valor fora do limite permitido.");
  return n;
}
export function lerArquivoEstoque(texto: string): LinhaReconciliacao[] {
  if (texto.length > 300000) throw Error("Arquivo muito grande; limite de 300 mil caracteres.");
  const linhas = texto
    .replace(/^\uFEFF/, "")
    .trim()
    .split(/\r?\n/);
  if (linhas.shift() !== "codigo;status;precoVenda;precoAluguel")
    throw Error("Use exatamente o cabeçalho do modelo, separado por ponto e vírgula.");
  if (linhas.length > 2000) throw Error("Limite de 2.000 linhas por conferência.");
  return linhas
    .filter((l) => l.trim())
    .map((l) => {
      const c = l.split(";");
      if (c.length !== 4) throw Error("Cada linha deve ter quatro colunas; não inclua dados de clientes.");
      return { codigo: c[0]!, status: c[1]! as LinhaReconciliacao["status"], precoVenda: c[2], precoAluguel: c[3] };
    });
}
/** Prévia por código, sem escrita. Ausência no arquivo não comprova venda nem autoriza exclusão. */
export function reconciliarEstoque(e: { site: SiteImobiliaria; imoveis: Imovel[]; linhas: LinhaReconciliacao[] }) {
  let linhas: z.output<typeof linhaSchema>[];
  try {
    linhas = z.array(linhaSchema).max(2000).parse(e.linhas);
  } catch {
    throw Error("Confira códigos, status e as quatro colunas do modelo.");
  }
  const codigos = new Set<string>();
  const imoveis = e.imoveis.filter((i) => doEscopo(e.site, i));
  const ambiguos = new Set(
    imoveis
      .filter((i, _, a) => a.filter((j) => j.codigo.toUpperCase() === i.codigo.toUpperCase()).length > 1)
      .map((i) => i.codigo.toUpperCase()),
  );
  const divergencias: {
    codigo: string;
    campos: string[];
    statusOrigem: string;
    statusPlataforma: string;
    precoVendaOrigem: number | null;
    precoVendaPlataforma: number | null;
    precoAluguelOrigem: number | null;
    precoAluguelPlataforma: number | null;
  }[] = [];
  const naoCadastrados: string[] = [];
  for (const l of linhas) {
    if (codigos.has(l.codigo)) throw Error("Código repetido no arquivo. Confira antes de comparar.");
    codigos.add(l.codigo);
    const venda = valor(l.precoVenda),
      aluguel = valor(l.precoAluguel);
    const i = imoveis.find((i) => i.codigo.toUpperCase() === l.codigo);
    if (!i) {
      naoCadastrados.push(l.codigo);
      continue;
    }
    const campos: string[] = [];
    if (ambiguos.has(l.codigo)) campos.push("codigo_ambiguo");
    if (i.status !== l.status) campos.push("status");
    if (venda !== undefined && Math.round((i.precoVenda ?? -1) * 100) !== Math.round(venda * 100))
      campos.push("precoVenda");
    if (aluguel !== undefined && Math.round((i.precoAluguel ?? -1) * 100) !== Math.round(aluguel * 100))
      campos.push("precoAluguel");
    if (campos.length)
      divergencias.push({
        codigo: l.codigo,
        campos,
        statusOrigem: l.status,
        statusPlataforma: i.status,
        precoVendaOrigem: venda ?? null,
        precoVendaPlataforma: i.precoVenda ?? null,
        precoAluguelOrigem: aluguel ?? null,
        precoAluguelPlataforma: i.precoAluguel ?? null,
      });
  }
  return {
    linhas: linhas.length,
    divergencias,
    naoCadastrados,
    ausentesDoArquivo: imoveis.filter((i) => !codigos.has(i.codigo.toUpperCase())).map((i) => i.codigo),
    aviso:
      "Prévia sem gravação. Arquivo parcial e anúncio ausente não comprovam venda, aluguel ou indisponibilidade. Valores vazios não alteram nem conferem preços.",
  };
}
export function medirPedidos(e: { site: SiteImobiliaria; agora: Date; dias: number; leads: Lead[] }) {
  const vistos = new Set<string>();
  const leads = e.leads.filter((l) => {
    if (
      !doEscopo(e.site, l) ||
      vistos.has(l.id) ||
      !Number.isFinite(+l.criadoEm) ||
      +l.criadoEm < +e.agora - e.dias * DIA ||
      +l.criadoEm > +e.agora
    )
      return false;
    vistos.add(l.id);
    return true;
  });
  const etapas = { novo: 0, em_atendimento: 0, visita_agendada: 0, proposta: 0, ganho: 0, perdido: 0 };
  for (const l of leads) etapas[l.status]++;
  return {
    desde: new Date(+e.agora - e.dias * DIA),
    ate: e.agora,
    dias: e.dias,
    total: leads.length,
    etapas,
    taxaGanhosPct: leads.length ? Math.round((etapas.ganho / leads.length) * 10000) / 100 : null,
    porOrigem: (["site", "whatsapp", "portal", "painel"] as const).map((origem) => ({
      origem,
      total: leads.filter((l) => l.origem === origem).length,
      ganhos: leads.filter((l) => l.origem === origem && l.status === "ganho").length,
    })),
    limite:
      "Pedidos criados no período, por status atual; não são pessoas únicas nem visitas realizadas. Ganho no pedido não comprova contrato ou receita. Sem atribuição entre buscas anônimas e clientes.",
  };
}

/** Um evento isolado não sustenta uma orientação de captação. É uma regra de triagem, não previsão de demanda. */
export function orientarCaptacao(s: {
  oferta: number;
  ofertaConfirmada: number;
  encomendasAbertas: number;
  diasComSinal: number;
}) {
  if (s.oferta > 0)
    return s.ofertaConfirmada === 0
      ? "Conferir o estoque antes de prometer atendimento"
      : "Revisar opções e necessidades no atendimento autorizado";
  if (s.encomendasAbertas === 0 && s.diasComSinal < 2)
    return "Acumular evidências e conferir critérios antes de orientar captação";
  return "Captação para validar com a equipe";
}
