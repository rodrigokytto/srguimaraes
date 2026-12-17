import { createHash } from "node:crypto";
import type { RepositorioRegistros, TransacaoRegistros } from "@plataforma/db";
import { z } from "zod";
import type { ModeloDecisaoRegional } from "./decisao-propostas-regionais.ts";
import type { criarPortalFornecedores } from "./portal-fornecedores.ts";

type Portal = ReturnType<typeof criarPortalFornecedores>;
type Versao = Awaited<ReturnType<Portal["historico"]>>["versoes"][number];
type Convite = Awaited<ReturnType<Portal["listar"]>>["convites"][number];
export const entradaComparacaoVersoes = z
  .object({
    conviteId: z.string().regex(/^[a-f0-9]{64}$/),
    anterior: z.number().int().positive(),
    atual: z.number().int().positive(),
  })
  .strict();
export const entradaAprovacaoVersoes = entradaComparacaoVersoes.extend({
  analiseId: z.string().regex(/^[a-f0-9]{64}$/),
  justificativa: z.string().trim().min(10).max(1500),
  confirmado: z.literal(true),
});
type Entrada = z.infer<typeof entradaComparacaoVersoes>;
type Valor = string | number | null;
type Alteracao = {
  codigo: string;
  campo: string;
  anterior: Valor;
  atual: Valor;
  delta: number | null;
  unidade: "centavos" | "dias" | "numero" | "texto";
};
type Analise = {
  id: string;
  assinatura: string;
  destaques: string[];
  modeloId: string;
  provedorId: string;
  custoCentavos: number | null;
  duracaoMs: number;
  em: string;
  autor: string;
};
type Aprovacao = {
  id: string;
  analiseId: string;
  assinatura: string;
  justificativa: string;
  autor: string;
  em: string;
};
const hash = (d: unknown) => createHash("sha256").update(JSON.stringify(d)).digest("hex");
const formatoIa = z.object({ destaques: z.array(z.string().min(1).max(120)).max(8) }).strict();

function diferencas(a: Versao, b: Versao) {
  const campos: Alteracao[] = [];
  function incluir(
    codigo: string,
    campo: string,
    anterior: Valor | undefined,
    atual: Valor | undefined,
    unidade: Alteracao["unidade"] = "texto",
  ) {
    const x = anterior ?? null,
      y = atual ?? null;
    campos.push({
      codigo,
      campo,
      anterior: x,
      atual: y,
      unidade,
      delta: typeof x === "number" && typeof y === "number" ? y - x : null,
    });
  }
  for (const [chave, rotulo] of [
    ["totalCentavos", "Total da proposta"],
    ["freteCentavos", "Frete"],
    ["descargaCentavos", "Descarga"],
    ["adicionaisCentavos", "Adicionais"],
    ["descontoCentavos", "Desconto"],
  ] as const)
    incluir(chave, rotulo, a[chave], b[chave], "centavos");
  incluir("prazoDias", "Prazo de entrega", a.prazoDias, b.prazoDias, "dias");
  for (const [chave, rotulo] of [
    ["tipoFrete", "Modalidade de frete"],
    ["validadeAte", "Validade"],
    ["pagamento", "Condições de pagamento"],
    ["observacoes", "Observações"],
  ] as const)
    incluir(chave, rotulo, a[chave], b[chave]);
  for (let n = 0; n < Math.max(a.itens.length, b.itens.length); n++) {
    const x = a.itens[n],
      y = b.itens[n];
    for (const [chave, rotulo, unidade] of [
      ["precoUnitarioCentavos", "Preço unitário", "centavos"],
      ["quantidade", "Quantidade", "numero"],
      ["unidade", "Unidade", "texto"],
      ["marca", "Marca", "texto"],
    ] as const)
      incluir(`item.${n + 1}.${chave}`, `Item ${n + 1} · ${rotulo}`, x?.[chave], y?.[chave], unidade);
    const tributos = { incluidos: "Incluídos", acrescidos: "Acrescidos", nao_informado: "Não informados" };
    incluir(
      `item.${n + 1}.tributacao.situacao`,
      `Item ${n + 1} · Impostos`,
      x?.tributacao ? tributos[x.tributacao.situacao] : null,
      y?.tributacao ? tributos[y.tributacao.situacao] : null,
    );
    incluir(
      `item.${n + 1}.tributacao.valorCentavos`,
      `Item ${n + 1} · Valor dos impostos`,
      x?.tributacao?.valorCentavos,
      y?.tributacao?.valorCentavos,
      "centavos",
    );
  }
  const anexos = [
    ...a.anexos.map((x) => {
      const y = b.anexos.find((v) => v.id === x.id);
      return {
        codigo: `anexo.${x.id}`,
        anterior: x,
        atual: y ?? null,
        estado: y ? (y.hash === x.hash ? "mantido" : "alterado") : "retirado",
      };
    }),
    ...b.anexos
      .filter((y) => !a.anexos.some((x) => x.id === y.id))
      .map((y) => ({ codigo: `anexo.${y.id}`, anterior: null, atual: y, estado: "adicionado" })),
  ];
  return { campos, alteracoes: campos.filter((c) => c.anterior !== c.atual), anexos };
}

export function criarComparacaoVersoes(deps: {
  repo: RepositorioRegistros;
  empresa: (t: string) => Promise<{ id: string }>;
  modelo?: ModeloDecisaoRegional;
  agora?: () => Date;
}) {
  const agora = deps.agora ?? (() => new Date());
  const emCurso = new Map<string, Promise<Analise>>();
  async function carregar(tx: TransacaoRegistros, e: string, i: Entrada) {
    if (i.anterior >= i.atual) throw Error("Escolha duas versões distintas em ordem crescente.");
    const convite = await tx.obter<Convite>("compras_convite", i.conviteId, e);
    if (!convite) throw Error("Convite indisponível.");
    const anterior = await tx.obter<Versao>("compras_proposta_versao", `${i.conviteId}:${i.anterior}`, e);
    const atual = await tx.obter<Versao>("compras_proposta_versao", `${i.conviteId}:${i.atual}`, e);
    if (
      !anterior ||
      !atual ||
      anterior.conviteId !== i.conviteId ||
      atual.conviteId !== i.conviteId ||
      anterior.versao !== i.anterior ||
      atual.versao !== i.atual
    )
      throw Error("Uma das versões não está disponível neste convite.");
    const assinatura = hash({
      politica: 1,
      e,
      selecao: { conviteId: i.conviteId, anterior: i.anterior, atual: i.atual },
      anterior,
      atual,
      versaoVigente: convite.proposta?.versao,
      estado: convite.estado,
      correcao: convite.correcao ?? null,
    });
    const id = hash({ tipo: "comparacao_versoes", assinatura });
    return {
      anterior,
      atual,
      assinatura,
      id,
      ...diferencas(anterior, atual),
      versaoVigente: convite.proposta?.versao ?? null,
      podeAprovar:
        convite.proposta?.versao === i.atual &&
        convite.estado !== "revogado" &&
        convite.correcao?.estado !== "pendente",
    };
  }
  const conferirAtor = (ator: string) => {
    if (!ator.trim()) throw Error("Sessão individual necessária.");
  };
  return {
    async consultar(t: string, entrada: Entrada) {
      const i = entradaComparacaoVersoes.parse(entrada),
        e = await deps.empresa(t);
      return deps.repo.transacao(t, async (tx) => {
        const dados = await carregar(tx, e.id, i);
        return {
          ...dados,
          iaDisponivel: !!deps.modelo,
          analise: (await tx.obter<Analise>("compras_analise_versoes", dados.id, e.id)) ?? null,
          aprovacao: (await tx.obter<Aprovacao>("compras_aprovacao_versoes", dados.id, e.id)) ?? null,
        };
      });
    },
    async analisar(t: string, entrada: Entrada, ator: string): Promise<Analise> {
      conferirAtor(ator);
      if (!deps.modelo) throw Error("IA indisponível. A comparação manual permanece disponível.");
      const i = entradaComparacaoVersoes.parse(entrada),
        e = await deps.empresa(t);
      const dados = await deps.repo.transacao(t, (tx) => carregar(tx, e.id, i));
      const existente = await deps.repo.transacao(t, (tx) =>
        tx.obter<Analise>("compras_analise_versoes", dados.id, e.id),
      );
      if (existente) return existente;
      const chave = `${t}:${e.id}:${dados.id}`;
      const pendente = emCurso.get(chave);
      if (pendente) return pendente;
      const executar = async () => {
        const evidencias = [
          ...dados.alteracoes.map((a) => ({ codigo: a.codigo, tipo: a.unidade, delta: a.delta })),
          ...dados.anexos
            .filter((a) => a.estado !== "mantido")
            .map((a) => ({ codigo: a.codigo, tipo: a.estado, delta: null })),
        ];
        const prompt = JSON.stringify({
          instrucao:
            'Você auxilia a equipe da Guimarães a conferir mudanças entre duas versões da mesma proposta. Retorne somente JSON {"destaques":["codigo"]}. Escolha até 8 códigos existentes que merecem conferência, priorizando custo, frete, prazo e anexos. Nunca invente códigos, afirmações, aprovação ou ações. A mudança de anexo não comprova seu conteúdo. Se não houver alterações, retorne lista vazia.',
          evidencias,
        });
        const inicio = Date.now();
        let r: Awaited<ReturnType<ModeloDecisaoRegional>>;
        try {
          r = await deps.modelo!(t, e.id, prompt, AbortSignal.timeout(45000));
        } catch {
          throw Error("IA não respondeu. Compare os dados manualmente ou tente novamente.");
        }
        if (r.bloqueado || !r.modeloId || !r.provedorId) throw Error("Resposta da IA bloqueada ou sem identificação.");
        let resposta: z.infer<typeof formatoIa>;
        try {
          if (r.texto.length > 4096) throw Error();
          resposta = formatoIa.parse(
            JSON.parse(
              r.texto
                .trim()
                .replace(/^```(?:json)?\s*/, "")
                .replace(/\s*```$/, ""),
            ),
          );
        } catch {
          throw Error("Resposta da IA fora do formato verificável.");
        }
        if (
          new Set(resposta.destaques).size !== resposta.destaques.length ||
          resposta.destaques.some((c) => !evidencias.some((e) => e.codigo === c)) ||
          (evidencias.length > 0 && !resposta.destaques.length)
        )
          throw Error("IA citou evidências inválidas ou não destacou as alterações.");
        const analise: Analise = {
          id: dados.id,
          assinatura: dados.assinatura,
          destaques: resposta.destaques,
          modeloId: r.modeloId,
          provedorId: r.provedorId,
          custoCentavos: r.custoCentavos ?? null,
          duracaoMs: Date.now() - inicio,
          em: agora().toISOString(),
          autor: ator,
        };
        return deps.repo.transacao(t, async (tx) => {
          if ((await carregar(tx, e.id, i)).assinatura !== dados.assinatura)
            throw Error("A proposta mudou durante a análise. Compare novamente.");
          const salvo = await tx.obter<Analise>("compras_analise_versoes", dados.id, e.id);
          if (salvo) return salvo;
          await tx.salvar("compras_analise_versoes", dados.id, e.id, analise);
          await tx.salvar("compras_regionais_auditoria", `${dados.id}:analise`, e.id, {
            tipo: "versoes_analisadas",
            id: dados.id,
            ator,
            em: analise.em,
            conviteId: i.conviteId,
            anterior: i.anterior,
            atual: i.atual,
          });
          return analise;
        });
      };
      const tarefa = executar();
      emCurso.set(chave, tarefa);
      try {
        return await tarefa;
      } finally {
        emCurso.delete(chave);
      }
    },
    async aprovar(t: string, entrada: z.infer<typeof entradaAprovacaoVersoes>, ator: string) {
      conferirAtor(ator);
      const i = entradaAprovacaoVersoes.parse(entrada),
        e = await deps.empresa(t);
      return deps.repo.transacao(t, async (tx) => {
        const dados = await carregar(tx, e.id, i);
        // Somente campos da seleção entram na assinatura, nunca justificativa ou credencial.
        if (!dados.podeAprovar) throw Error("A versão não é vigente ou existe correção pendente/acesso revogado.");
        const analise = await tx.obter<Analise>("compras_analise_versoes", i.analiseId, e.id);
        if (!analise || analise.assinatura !== dados.assinatura)
          throw Error("Análise desatualizada. Compare e analise novamente.");
        const salvo = await tx.obter<Aprovacao>("compras_aprovacao_versoes", dados.id, e.id);
        if (salvo) return salvo;
        const aprovacao: Aprovacao = {
          id: dados.id,
          analiseId: analise.id,
          assinatura: dados.assinatura,
          justificativa: i.justificativa,
          autor: ator,
          em: agora().toISOString(),
        };
        await tx.salvar("compras_aprovacao_versoes", dados.id, e.id, aprovacao);
        await tx.salvar("compras_regionais_auditoria", `${dados.id}:aprovacao`, e.id, {
          tipo: "conferencia_versoes_aprovada",
          id: dados.id,
          ator,
          em: aprovacao.em,
          conviteId: i.conviteId,
          anterior: i.anterior,
          atual: i.atual,
        });
        return aprovacao;
      });
    },
  };
}
