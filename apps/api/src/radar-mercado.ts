import { createHash } from "node:crypto";
import { type CerebroDados, type EntradaEntidade, identidadeEntidade } from "@plataforma/mod-dados";
import { DEMO_EMPRESA_GUIMARAES, DEMO_TENANT, type Imovel, ofertasMercado } from "@plataforma/mod-imobiliaria";
import {
  type AnaliseMercado,
  type AnuncioMercado,
  ErroFonteMercado,
  type FonteMercado,
} from "@plataforma/mod-integracoes";
import { type Importacao, lerListaCaixa, type Oportunidade, tipoDaDescricao } from "@plataforma/mod-leiloes";
import { requisitarPublico } from "./leitura-publica.ts";

const sha = (s: string) => createHash("sha256").update(s).digest("hex");
export const classificarTipoMercado = (s: string): AnuncioMercado["tipo"] =>
  /terreno|lote/i.test(s)
    ? "terreno"
    : /casa|sobrado/i.test(s)
      ? "casa"
      : /apartamento/i.test(s)
        ? "apartamento"
        : /fazenda|sitio|sítio|chacara|chácara|rural/i.test(s)
          ? "rural"
          : /galpao|galpão|barracao|barracão/i.test(s)
            ? "galpao"
            : /comercial|sala/i.test(s)
              ? "comercial"
              : "outro";
export function anunciosAcervo(imoveis: Imovel[], origem: string, agora: Date): AnuncioMercado[] {
  return imoveis
    .filter((i) => i.status === "publicado")
    .flatMap((i) =>
      i.finalidades.flatMap((f) => {
        const preco = f === "venda" ? i.precoVenda : i.precoAluguel;
        if (!preco || i.uf !== "MT") return [];
        const t = classificarTipoMercado(i.tipo),
          base = t === "terreno" || t === "rural" ? "terreno" : "construida";
        return [
          {
            id: i.id,
            fonte: "acervo",
            referencia: `${i.id}:${f}`,
            titulo: i.titulo,
            url: `${origem.replace(/\/$/, "")}/imovel/${i.slug}`,
            cidade: i.cidade,
            uf: "MT" as const,
            bairro: i.bairro,
            tipo: t,
            operacao: f === "venda" ? ("venda" as const) : ("locacao" as const),
            preco,
            area: (base === "terreno" ? i.areaTerreno : i.areaConstruida) || null,
            baseArea: base,
            observadoEm: agora.toISOString(),
            ...(base === "terreno"
              ? {}
              : { quartos: i.quartos, suites: i.suites, banheiros: i.banheiros, vagas: i.vagas }),
            condominioMensal: i.valorCondominio ?? null,
            iptuAnual: i.iptuAnual ?? null,
            anunciadoDesde: i.publicadoEm ? new Date(i.publicadoEm).toISOString() : null,
          },
        ];
      }),
    );
}
/** Destino fixo e sem credenciais/cookies; bloqueio anti-robô é falha visível, sem contorno. */
export function fonteCaixaMercado(requisitar: typeof fetch = fetch): FonteMercado {
  return {
    id: "caixa",
    nome: "Caixa · lista pública MT (venda especial/leilão)",
    async coletar() {
      const r = await requisitarPublico(
        requisitar,
        "https://venda-imoveis.caixa.gov.br/listaweb/Lista_imoveis_MT.csv",
        {
          redirect: "error",
          signal: AbortSignal.timeout(25_000),
          headers: { accept: "text/csv", "user-agent": "GuimaraesRadar/1.0" },
        },
      );
      if ([401, 403].includes(r.status)) throw new ErroFonteMercado("acesso_negado");
      if (!r.ok) throw Error("Fonte Caixa indisponível.");
      const limite = 2_000_000;
      let tamanho = 0;
      const partes: Uint8Array[] = [];
      if (!r.body) throw Error("Arquivo vazio.");
      const leitor = r.body.getReader();
      try {
        while (true) {
          const { done, value } = await leitor.read();
          if (done) break;
          tamanho += value.length;
          if (tamanho > limite) {
            await leitor.cancel();
            throw Error("Arquivo excede limite.");
          }
          partes.push(value);
        }
      } finally {
        leitor.releaseLock();
      }
      const lista = lerListaCaixa(Buffer.concat(partes));
      if (lista.erros.length || !lista.dataGeracao || !lista.linhas.length)
        throw Error("Contrato Caixa inválido ou sem referência temporal.");
      const data = /^(\d{2})\/(\d{2})\/(\d{4})$/.exec(lista.dataGeracao);
      if (!data) throw Error("Data Caixa inválida.");
      // A fonte informa só o dia: início do dia em MT, sem inventar um horário futuro na coleta matinal.
      const observadoEm = `${data[3]}-${data[2]}-${data[1]}T04:00:00Z`;
      return lista.linhas.flatMap((i) => {
        if (!i.preco || !i.link || i.uf !== "MT") return [];
        const t = tipoDaDescricao(i.descricao),
          base = t === "terreno" || t === "rural" ? "terreno" : "privativa";
        const u = new URL(i.link);
        if (
          u.protocol !== "https:" ||
          u.hostname !== "venda-imoveis.caixa.gov.br" ||
          u.username ||
          u.password ||
          u.port
        )
          return [];
        // Preserva somente o identificador público; descarta rastreadores e parâmetros alheios.
        u.search = "";
        u.hash = "";
        u.pathname = "/sistema/detalhe-imovel.asp";
        u.searchParams.set("hdnimovel", i.codigoFonte);
        return [
          {
            id: i.codigoFonte,
            fonte: "caixa",
            referencia: i.codigoFonte,
            titulo: `${t} · Caixa ${i.codigoFonte}`,
            url: u.href,
            cidade: i.cidadeFonte,
            uf: "MT" as const,
            bairro: i.bairro,
            tipo: t,
            operacao: "leilao" as const,
            preco: i.preco,
            area: (() => {
              const m = (
                base === "terreno" ? /([\d.,]+)\s*de [aá]rea do terreno/i : /([\d.,]+)\s*de [aá]rea privativa/i
              ).exec(i.descricao);
              return m ? Number(m[1]!.replace(",", ".")) || null : null;
            })(),
            baseArea: base,
            observadoEm,
          },
        ];
      });
    },
  };
}
const registroAnalise = (a: AnaliseMercado) =>
  sha(
    JSON.stringify([
      "mediana_acervo_v2",
      a.anuncio,
      a.versaoComparaveis,
      a.precoM2,
      a.medianaM2,
      a.comparaveis,
      a.alerta,
    ]),
  );
export const identidadeAnaliseMercado = (tenant: string, empresa: string, a: AnaliseMercado) =>
  identidadeEntidade(tenant, empresa, "analise_mercado", "radar_mercado", registroAnalise(a));
export async function projetarMercado(
  cerebro: CerebroDados,
  tenant: string,
  empresa: string,
  analises: AnaliseMercado[],
) {
  const entidades: EntradaEntidade[] = [];
  const porReferencia = new Map<string, string>();
  for (const a of analises) {
    const i = a.anuncio,
      k = `${i.fonte}:${i.referencia}`,
      registro = sha(JSON.stringify([k, i.observadoEm, i.preco, i.area, i.baseArea]));
    porReferencia.set(k, registro);
    entidades.push({
      tipo: "imovel",
      rotulo: i.titulo,
      fonte: {
        sistema: "radar_mercado",
        registroId: registro,
        observadoEm: i.observadoEm,
        confianca: i.fonte === "acervo" ? 1 : 0.8,
      },
      propriedades: {
        codigo: i.referencia.slice(0, 80),
        valorCentavos: Math.round(i.preco * 100),
        situacao: "preco_anunciado",
        evidenciaMercado: { fonte: i.fonte, referencia: i.referencia, observadoEm: i.observadoEm, url: i.url },
      },
    });
  }
  const evidencias = analises.map((a) => {
    const registro = registroAnalise(a);
    entidades.push({
      tipo: "analise_mercado",
      rotulo: `Análise · ${a.anuncio.titulo}`.slice(0, 160),
      fonte: { sistema: "radar_mercado", registroId: registro, observadoEm: a.anuncio.observadoEm, confianca: 1 },
      propriedades: {
        situacao: a.oportunidade ? "revisao_humana" : "referencia",
        alertaMercado: a.alerta,
        mercado: {
          cidade: a.anuncio.cidade,
          bairro: a.anuncio.bairro,
          operacao: a.anuncio.operacao,
          tipo: a.anuncio.tipo,
          baseArea: a.anuncio.baseArea,
          area: a.anuncio.area,
          precoM2: a.precoM2,
          medianaM2: a.medianaM2,
          amostra: a.amostra,
          diferencaPct: a.diferencaPct,
          metodo: "mediana_acervo_v2",
        },
      },
    });
    return { a, registro };
  });
  for (let n = 0; n < entidades.length; n += 500) {
    const lote = entidades.slice(n, n + 500);
    const r = await cerebro.importar(tenant, empresa, `radar-${sha(JSON.stringify(lote))}`, lote);
    if (r.rejeitados) throw Error("Projeção incompleta.");
  }
  for (const { a, registro } of evidencias) {
    const de = identidadeEntidade(tenant, empresa, "analise_mercado", "radar_mercado", registro);
    for (const [relacao, refs] of [
      ["ANALISA", [`${a.anuncio.fonte}:${a.anuncio.referencia}`]],
      ["BASEIA_SE", a.comparaveis],
    ] as const)
      for (const ref of refs) {
        const reg = porReferencia.get(ref);
        if (reg)
          await cerebro.ligar(tenant, empresa, {
            de,
            para: identidadeEntidade(tenant, empresa, "imovel", "radar_mercado", reg),
            tipo: relacao,
            fonte: "radar_mercado",
            observadoEm: a.anuncio.observadoEm,
          });
      }
  }
}

/** Releitura do mesmo arquivo comprova consulta; erros de conteúdo continuam impedindo uso. */
export function ultimaImportacaoCaixaMercado(
  importacoes: Pick<Importacao, "fonte" | "lidos" | "erros" | "fim" | "dataGeracaoFonte">[],
) {
  return importacoes
    .filter(
      (i) =>
        i.fonte === "caixa" &&
        i.lidos > 0 &&
        i.erros.every((erro) => erro === "Arquivo idêntico ao da importação anterior."),
    )
    .sort((a, b) => b.fim.getTime() - a.fim.getTime())[0];
}

/** Projeção da base oficial já importada: nenhuma nova chamada ao endereço regional recusado. */
export function fonteCaixaDaBase(
  ler: (tenant: string) => Promise<{
    oportunidades: Pick<
      Oportunidade,
      | "fonte"
      | "codigoFonte"
      | "ativo"
      | "uf"
      | "cidade"
      | "bairro"
      | "tipo"
      | "preco"
      | "areaPrivativa"
      | "areaTerreno"
      | "quartos"
      | "vagas"
    >[];
    importacao: Pick<Importacao, "fim" | "dataGeracaoFonte"> | undefined;
  }>,
  agora = () => new Date(),
): FonteMercado {
  return {
    id: "caixa",
    nome: "Caixa · base oficial já importada (recorte MT)",
    async coletar(tenant) {
      const base = await ler(tenant),
        fim = base.importacao?.fim.getTime(),
        momento = agora().getTime();
      if (fim === undefined || !Number.isFinite(fim) || fim > momento + 60_000 || momento - fim > 36 * 60 * 60 * 1000)
        throw Error("Base oficial Caixa precisa ser atualizada pelo radar de leilões.");
      const data = /^(\d{2})\/(\d{2})\/(\d{4})$/.exec(base.importacao?.dataGeracaoFonte ?? "");
      if (!data) throw Error("Referência da base Caixa inválida.");
      const observadoEm = `${data[3]}-${data[2]}-${data[1]}T04:00:00Z`,
        em = Date.parse(observadoEm);
      if (!Number.isFinite(em) || em > momento + 60_000 || momento - em > 3 * 86_400_000)
        throw Error("Referência da base Caixa precisa ser atualizada.");
      return base.oportunidades
        .filter(
          (o) => o.fonte === "caixa" && o.ativo && o.uf === "MT" && o.preco > 0 && /^\d{1,30}$/.test(o.codigoFonte),
        )
        .map((o) => {
          const terreno = o.tipo === "terreno" || o.tipo === "rural";
          return {
            id: o.codigoFonte,
            fonte: "caixa",
            referencia: o.codigoFonte,
            titulo: `${o.tipo} · Caixa ${o.codigoFonte}`,
            url: `https://venda-imoveis.caixa.gov.br/sistema/detalhe-imovel.asp?hdnimovel=${o.codigoFonte}`,
            cidade: o.cidade,
            uf: "MT" as const,
            bairro: o.bairro,
            tipo: o.tipo,
            operacao: "leilao" as const,
            preco: o.preco,
            area: (terreno ? o.areaTerreno : o.areaPrivativa) || null,
            baseArea: terreno ? ("terreno" as const) : ("privativa" as const),
            observadoEm,
            ...(terreno ? {} : { quartos: o.quartos, vagas: o.vagas }),
          };
        });
    },
  };
}

/** Importação idempotente de arquivo histórico; não refaz a coleta nem confirma disponibilidade. */
export function fonteOfertasArquivo(): FonteMercado {
  return {
    id: "vivareal_arquivo",
    nome: "VivaReal · arquivo de 49 ofertas observado em 31/10/2026",
    async coletar(tenant, empresa) {
      if (tenant !== DEMO_TENANT || empresa !== DEMO_EMPRESA_GUIMARAES) return [];
      const arquivo = ofertasMercado();
      return arquivo.imoveis.map((i) => ({
        id: i.codigo,
        referencia: i.codigo,
        fonte: "vivareal_arquivo",
        titulo: i.dados.titulo,
        url: i.urlOrigem,
        cidade: i.dados.cidade,
        uf: i.dados.uf,
        // O campo bairro do arquivo original contém endereços. Usa apenas o bairro explícito no título.
        bairro: / em\s+(.+),\s*Tangará da Serra\s*$/u.exec(i.dados.titulo)?.[1]?.trim() ?? "",
        tipo: classificarTipoMercado(i.dados.tipo),
        operacao: "venda" as const,
        preco: i.dados.precoVenda,
        area: i.dados.areaUtil,
        // Não sabemos se a área anunciada é construída, privativa ou de terreno.
        baseArea: null,
        observadoEm: arquivo.coletadoEm,
        anunciadoDesde: null,
      }));
    },
  };
}
