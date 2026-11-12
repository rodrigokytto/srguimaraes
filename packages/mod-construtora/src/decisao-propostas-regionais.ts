import { createHash, randomUUID } from "node:crypto";
import type { RepositorioRegistros, TransacaoRegistros } from "@plataforma/db";
import { z } from "zod";
import { confrontarItens } from "./comparacao-itens-propostas.ts";
import {
  confrontarEvidencias,
  type ExtratorProposta,
  interpretarEvidencias,
  type LeituraProposta,
} from "./evidencias-propostas.ts";
import type { criarPortalFornecedores } from "./portal-fornecedores.ts";

type Dados = Awaited<ReturnType<ReturnType<typeof criarPortalFornecedores>["listar"]>>;
type Convite = Dados["convites"][number];
type Solicitacao = Dados["solicitacoes"][number];
export const criteriosDecisaoRegional = z
  .object({
    solicitacaoId: z.uuid(),
    pesos: z
      .object({
        custo: z.number().int().min(1).max(100),
        prazo: z.number().int().min(0).max(100),
        anexos: z.number().int().min(0).max(100),
      })
      .strict()
      .refine((p) => p.custo + p.prazo + p.anexos === 100, "Os pesos devem somar 100."),
  })
  .strict();
export const aprovacaoDecisaoRegional = z
  .object({
    analiseId: z.string().min(1),
    conviteId: z.string().min(1),
    justificativa: z.string().trim().min(10).max(1500),
    documentosConferidos: z.literal(true),
    equivalenciaConfirmada: z.literal(true),
    freteConfirmado: z.literal(true),
  })
  .strict();
type Pesos = z.infer<typeof criteriosDecisaoRegional>["pesos"];
const respostaModelo = z
  .object({
    recomendado: z.string(),
    evidencias: z
      .array(z.enum(["custo_total", "prazo", "anexos"]))
      .min(1)
      .max(3),
  })
  .strict();
const hash = (valor: unknown) => createHash("sha256").update(JSON.stringify(valor)).digest("hex");
export type ModeloDecisaoRegional = (
  t: string,
  e: string,
  prompt: string,
  sinal?: AbortSignal,
) => Promise<{ texto: string; provedorId: string; modeloId: string; bloqueado?: boolean; custoCentavos?: number }>;
type Linha = {
  conviteId: string;
  fornecedorNome: string;
  codigo: string;
  elegivel: boolean;
  pendencias: string[];
  totalCentavos: number | null;
  prazoDias: number | null;
  anexos: number;
  nota: number;
  alertasDocumentais: string[];
  documentosConferidosIa: boolean;
};
type Analise = {
  id: string;
  solicitacaoId: string;
  empresaId: string;
  assinatura: string;
  pesos: Pesos;
  linhas: Linha[];
  recomendadoId: string;
  evidencias: string[];
  modeloId: string;
  provedorId: string;
  custoCentavos: number | null;
  duracaoMs: number;
  criadaEm: string;
  autor: string;
};
type Aprovacao = z.infer<typeof aprovacaoDecisaoRegional> & {
  id: string;
  solicitacaoId: string;
  empresaId: string;
  assinatura: string;
  aprovadaEm: string;
  autor: string;
};
type Pedido = {
  id: string;
  solicitacaoId: string;
  empresaId: string;
  aprovacaoId: string;
  analiseId: string;
  conviteId: string;
  fornecedorId: string;
  fornecedorNome: string;
  totalCentavos: number;
  proposta: NonNullable<Convite["proposta"]>;
  anexos: Convite["anexos"];
  solicitacao: Solicitacao;
  estado: "pedido_interno";
  criadoEm: string;
  autor: string;
};
export function criarDecisaoPropostasRegionais(deps: {
  repo: RepositorioRegistros;
  empresa: (t: string) => Promise<{ id: string }>;
  modelo?: ModeloDecisaoRegional;
  agora?: () => Date;
  extrator?: ExtratorProposta;
  baixar?: ReturnType<typeof criarPortalFornecedores>["baixarEquipe"];
}) {
  const agora = deps.agora ?? (() => new Date());
  const hoje = () => new Intl.DateTimeFormat("sv-SE", { timeZone: "America/Sao_Paulo" }).format(agora());
  async function conjunto(tx: TransacaoRegistros, e: string, id: string) {
    const solicitacao = await tx.obter<Solicitacao>("compras_solicitacao", id, e);
    if (!solicitacao) throw Error("Solicitação não disponível.");
    const convites = (await tx.listar<Convite>("compras_convite", e))
      .filter((c) => c.solicitacaoId === id)
      .sort((a, b) => a.id.localeCompare(b.id));
    const leituras = (await tx.listar<LeituraProposta>("compras_leitura_anexo", e)).filter((l) =>
      convites.some((c) => c.id === l.conviteId && c.anexos.some((a) => a.id === l.anexoId && a.hash === l.hash)),
    );
    // Somente informações do negócio entram na assinatura, nunca segredos dos convites.
    const assinatura = hash({
      dia: hoje(),
      politica: 3,
      leituras: [...leituras].sort((a, b) => a.id.localeCompare(b.id)),
      solicitacao,
      convites: convites.map((c) => ({
        id: c.id,
        fornecedorId: c.fornecedorId,
        estado: c.estado,
        proposta: c.proposta,
        correcao: c.correcao,
        anexos: c.anexos,
      })),
    });
    const atuais = leituras.filter(
      (l) =>
        !leituras.some(
          (nova) =>
            nova.conviteId === l.conviteId && nova.anexoId === l.anexoId && (nova.politica ?? 1) > (l.politica ?? 1),
        ),
    );
    return { solicitacao, convites, assinatura, leituras: atuais };
  }
  function avaliar(convites: Convite[], s: Solicitacao, pesos: Pesos, leituras: LeituraProposta[]): Linha[] {
    const linhas = convites.map((c, n) => {
      const p = c.proposta;
      const pendencias: string[] = [];
      if (c.correcao?.estado === "pendente") pendencias.push("Correção solicitada ao fornecedor; aguarde nova versão");
      if (!p) pendencias.push("Aguardando proposta");
      if (c.estado === "revogado") pendencias.push("Acesso revogado");
      if (p && p.validadeAte < hoje()) pendencias.push("Proposta vencida");
      if (p && p.itens.length !== s.itens.length) pendencias.push("Itens divergentes");
      if (p) {
        const total =
          s.itens.reduce(
            (v, i, n) =>
              v +
              Math.round((p.itens[n]?.quantidade ?? i.quantidade) * (p.itens[n]?.precoUnitarioCentavos ?? 0)) +
              (p.itens[n]?.tributacao?.situacao === "acrescidos" ? p.itens[n]!.tributacao!.valorCentavos! : 0),
            0,
          ) +
          p.freteCentavos +
          p.descargaCentavos +
          p.adicionaisCentavos -
          p.descontoCentavos;
        if (!Number.isSafeInteger(total) || total <= 0 || total !== p.totalCentavos)
          pendencias.push("Total inconsistente");
      }
      const documentos = leituras.filter((l) => l.conviteId === c.id && !l.revisaoManual);
      const detalhada = p
        ? confrontarItens(
            s.itens,
            p,
            documentos.map((l) => ({ ...l.evidencias, nome: l.nome, hash: l.hash, vinculosItens: l.vinculosItens })),
          )
        : null;
      if (detalhada) pendencias.push(...detalhada.divergencias);
      const confronto = p
        ? confrontarEvidencias({ campos: documentos.flatMap((l) => l.evidencias.campos) }, p)
        : { divergencias: [], pendencias: [] };
      if (confronto.divergencias.length)
        pendencias.push("Divergência documental: corrija a proposta ou o anexo com o fornecedor");
      const alertasDocumentais = [...confronto.pendencias, ...(detalhada?.pendencias ?? [])];
      if (documentos.some((l) => !l.evidencias.campos.length))
        alertasDocumentais.push("Há anexo sem evidência utilizável");
      if (documentos.length < c.anexos.length) alertasDocumentais.push("Há anexos ainda não lidos pela IA");
      const documentosConferidosIa =
        c.anexos.length > 0 &&
        documentos.length === c.anexos.length &&
        !alertasDocumentais.length &&
        !confronto.divergencias.length;
      return {
        alertasDocumentais,
        documentosConferidosIa,
        conviteId: c.id,
        fornecedorNome: c.fornecedorNome,
        codigo: `P${n + 1}`,
        elegivel: pendencias.length === 0,
        pendencias,
        totalCentavos: p?.totalCentavos ?? null,
        prazoDias: p?.prazoDias ?? null,
        anexos: c.anexos.length,
        nota: 0,
      };
    });
    const validas = linhas.filter((l) => l.elegivel);
    const custo = Math.min(...validas.map((l) => l.totalCentavos!)),
      prazo = Math.min(...validas.map((l) => l.prazoDias!));
    for (const l of validas)
      l.nota =
        Math.round(
          ((pesos.custo * custo) / l.totalCentavos! +
            (pesos.prazo * (prazo + 1)) / (l.prazoDias! + 1) +
            pesos.anexos * (l.documentosConferidosIa ? 1 : 0)) *
            100,
        ) / 100;
    return linhas;
  }
  async function auditar(tx: TransacaoRegistros, e: string, tipo: string, id: string, ator: string) {
    await tx.salvar("compras_regionais_auditoria", randomUUID(), e, { tipo, id, ator, em: agora().toISOString() });
  }
  async function validarAtual(tx: TransacaoRegistros, e: string, a: Analise | Aprovacao) {
    const atual = await conjunto(tx, e, a.solicitacaoId);
    if (atual.assinatura !== a.assinatura)
      throw Error("As propostas, anexos ou a data mudaram. Analise e aprove novamente.");
    return atual;
  }
  const leiturasEmCurso = new Map<string, Promise<LeituraProposta>>();
  const emCurso = new Map<string, Promise<Analise>>();
  return {
    async vincularItem(t: string, leituraId: string, itemDocumento: number, itemSolicitado: number, ator: string) {
      if (!ator) throw Error("Sessão individual necessária.");
      const e = await deps.empresa(t);
      return deps.repo.transacao(t, async (tx) => {
        const l = await tx.obter<LeituraProposta>("compras_leitura_anexo", leituraId, e.id);
        if (!l || l.revisaoManual || !l.evidencias.itens?.[itemDocumento])
          throw Error("Item documental não disponível.");
        const c = await tx.obter<Convite>("compras_convite", l.conviteId, e.id);
        if (!c || c.estado === "revogado" || !c.anexos.some((a) => a.id === l.anexoId && a.hash === l.hash))
          throw Error("Anexo não disponível.");
        const s = await tx.obter<Solicitacao>("compras_solicitacao", c.solicitacaoId, e.id);
        if (!s?.itens[itemSolicitado]) throw Error("Item solicitado não disponível.");
        if (
          (l.vinculosItens ?? []).some((v) => v.itemSolicitado === itemSolicitado && v.itemDocumento !== itemDocumento)
        )
          throw Error("Outro item deste documento já foi associado ao item solicitado.");
        l.vinculosItens = [
          ...(l.vinculosItens ?? []).filter((v) => v.itemDocumento !== itemDocumento),
          { itemDocumento, itemSolicitado, autor: ator, em: agora().toISOString() },
        ];
        await tx.salvar("compras_leitura_anexo", l.id, e.id, l);
        await auditar(tx, e.id, "item_documental_associado", l.id, ator);
        return l;
      });
    },
    async revisarLeitura(t: string, leituraId: string, justificativa: string, ator: string) {
      const motivo = z.string().trim().min(20).max(1500).parse(justificativa);
      if (!ator) throw Error("Sessão individual necessária.");
      const e = await deps.empresa(t);
      return deps.repo.transacao(t, async (tx) => {
        const l = await tx.obter<LeituraProposta>("compras_leitura_anexo", leituraId, e.id);
        if (!l) throw Error("Leitura não disponível.");
        if (l.revisaoManual) return l;
        l.revisaoManual = { autor: ator, em: agora().toISOString(), justificativa: motivo };
        await tx.salvar("compras_leitura_anexo", l.id, e.id, l);
        await auditar(tx, e.id, "leitura_ia_encaminhada_revisao_manual", l.id, ator);
        return l;
      });
    },
    async lerAnexo(t: string, conviteId: string, anexoId: string, ator: string) {
      if (!deps.extrator || !deps.baixar)
        throw Error("Leitura privada de anexos indisponível. A conferência manual permanece disponível.");
      const e = await deps.empresa(t);
      const arquivo = await deps.baixar(t, conviteId, anexoId, ator);
      const id = hash({ conviteId, anexoId, hash: arquivo.hash, politica: 2 });
      const cache = await deps.repo.transacao(t, (tx) => tx.obter<LeituraProposta>("compras_leitura_anexo", id, e.id));
      if (cache) return cache;
      const chave = `${t}:${e.id}:${id}`;
      if (leiturasEmCurso.has(chave)) return leiturasEmCurso.get(chave)!;
      const ler = async () => {
        let r: Awaited<ReturnType<ExtratorProposta>>;
        try {
          r = await deps.extrator!(t, e.id, arquivo);
        } catch {
          throw Error(
            "Não foi possível ler o anexo. Confira o arquivo e tente novamente; nenhum dado foi substituído.",
          );
        }
        if (!r.modeloId) throw Error("Leitura sem identificação do modelo.");
        let evidencias: ReturnType<typeof interpretarEvidencias>;
        try {
          evidencias = interpretarEvidencias(r.texto);
          const paginas = arquivo.mime === "application/pdf" ? r.paginas : 1;
          if (
            paginas !== undefined &&
            [
              ...evidencias.campos,
              ...(evidencias.itens ?? []),
              ...(evidencias.pagamento ? [evidencias.pagamento] : []),
            ].some((c) => c.pagina > paginas)
          )
            throw Error("Página inexistente no arquivo.");
        } catch {
          throw Error(
            "A leitura não apresentou evidências verificáveis. Confira o documento; nenhum valor foi alterado.",
          );
        }
        const leitura: LeituraProposta = {
          id,
          conviteId,
          anexoId,
          hash: arquivo.hash,
          nome: arquivo.nome,
          modeloId: r.modeloId,
          lidaEm: agora().toISOString(),
          evidencias,
          politica: 2,
        };
        return deps.repo.transacao(t, async (tx) => {
          const c = await tx.obter<Convite>("compras_convite", conviteId, e.id);
          if (!c || c.estado === "revogado" || !c.anexos.some((a) => a.id === anexoId && a.hash === arquivo.hash))
            throw Error("O anexo ou convite mudou durante a leitura.");
          const existente = await tx.obter<LeituraProposta>("compras_leitura_anexo", id, e.id);
          if (existente) return existente;
          await tx.salvar("compras_leitura_anexo", id, e.id, leitura);
          await auditar(tx, e.id, "anexo_lido_ia", id, ator);
          return leitura;
        });
      };
      const tarefa = ler();
      leiturasEmCurso.set(chave, tarefa);
      try {
        return await tarefa;
      } finally {
        leiturasEmCurso.delete(chave);
      }
    },
    async consultar(t: string, solicitacaoId: string) {
      const e = await deps.empresa(t);
      return deps.repo.transacao(t, async (tx) => {
        const atual = await conjunto(tx, e.id, solicitacaoId);
        return {
          comparacaoDetalhada: atual.convites
            .filter((c) => c.proposta)
            .map((c) => ({
              conviteId: c.id,
              fornecedorNome: c.fornecedorNome,
              ...confrontarItens(
                atual.solicitacao.itens,
                c.proposta!,
                atual.leituras
                  .filter((l) => l.conviteId === c.id && !l.revisaoManual)
                  .map((l) => ({ ...l.evidencias, nome: l.nome, hash: l.hash, vinculosItens: l.vinculosItens })),
              ),
            })),
          itensSolicitados: atual.solicitacao.itens,
          leituraDisponivel: !!deps.extrator && !!deps.baixar,
          documentos: atual.convites.flatMap((c) =>
            c.anexos.map((a) => {
              const leitura = atual.leituras.find((l) => l.conviteId === c.id && l.anexoId === a.id);
              return {
                conviteId: c.id,
                fornecedorNome: c.fornecedorNome,
                anexoId: a.id,
                nome: a.nome,
                hash: a.hash,
                leitura: leitura ?? null,
                confronto: leitura && c.proposta ? confrontarEvidencias(leitura.evidencias, c.proposta) : null,
              };
            }),
          ),
          iaDisponivel: !!deps.modelo,
          assinaturaAtual: atual.assinatura,
          analises: (await tx.listar<Analise>("compras_analise_regional", e.id))
            .filter((a) => a.solicitacaoId === solicitacaoId)
            .sort((a, b) => b.criadaEm.localeCompare(a.criadaEm)),
          aprovacoes: (await tx.listar<Aprovacao>("compras_aprovacao_regional", e.id)).filter(
            (a) => a.solicitacaoId === solicitacaoId,
          ),
          pedidos: (await tx.listar<Pedido>("compras_pedido_regional", e.id)).filter(
            (a) => a.solicitacaoId === solicitacaoId,
          ),
        };
      });
    },
    async analisar(t: string, entrada: z.infer<typeof criteriosDecisaoRegional>, ator: string): Promise<Analise> {
      const i = criteriosDecisaoRegional.parse(entrada),
        e = await deps.empresa(t);
      if (!deps.modelo) throw Error("IA de comparação indisponível. Nenhuma recomendação foi gerada.");
      const dados = await deps.repo.transacao(t, (tx) => conjunto(tx, e.id, i.solicitacaoId));
      const id = hash({ empresa: e.id, assinatura: dados.assinatura, pesos: i.pesos, politica: 3 });
      const existente = await deps.repo.transacao(t, (tx) => tx.obter<Analise>("compras_analise_regional", id, e.id));
      if (existente) return existente;
      const chave = `${t}:${id}`;
      const pendente = emCurso.get(chave);
      if (pendente) return pendente;
      const executar = async () => {
        const linhas = avaliar(dados.convites, dados.solicitacao, i.pesos, dados.leituras),
          validas = linhas.filter((l) => l.elegivel);
        if (!validas.length) throw Error("Nenhuma proposta válida para recomendar. Confira validade e valores.");
        const melhor = [...validas].sort(
          (a, b) => b.nota - a.nota || a.totalCentavos! - b.totalCentavos! || a.prazoDias! - b.prazoDias!,
        )[0]!;
        const prompt = JSON.stringify({
          instrucao:
            "Retorne apenas JSON. recomendado é uma string com o código. evidencias é obrigatoriamente um ARRAY de strings, nunca objeto nem números. Selecione uma proposta com a maior nota fornecida. Em empate use menor custo e depois menor prazo. Evidências são somente os códigos disponíveis. Anexos são evidência somente quando documentosConferidosIa=true; isso significa campos extraídos sem divergência conhecida, nunca certificação. Evidência anexos só pode ser usada nesse caso. Não produza texto livre nem ações.",
          exemploFormato: { recomendado: "P1", evidencias: ["custo_total", "prazo", "anexos"] },
          pesos: i.pesos,
          propostas: validas.map((l) => ({
            codigo: l.codigo,
            totalCentavos: l.totalCentavos,
            prazoDias: l.prazoDias,
            anexosRecebidos: l.anexos,
            documentosConferidosIa: l.documentosConferidosIa,
            nota: l.nota,
          })),
        });
        const inicio = Date.now();
        let r: Awaited<ReturnType<ModeloDecisaoRegional>>;
        try {
          r = await deps.modelo!(t, e.id, prompt, AbortSignal.timeout(45000));
        } catch {
          throw Error("O modelo de IA não respondeu. Tente novamente; nenhuma recomendação foi salva.");
        }
        if (r.bloqueado || !r.modeloId || !r.provedorId)
          throw Error("Resposta da IA bloqueada ou sem identificação do modelo.");
        let resposta: z.infer<typeof respostaModelo>;
        try {
          if (r.texto.length > 4096) throw Error("Resposta extensa");
          resposta = respostaModelo.parse(
            JSON.parse(
              r.texto
                .trim()
                .replace(/^```(?:json)?\s*/, "")
                .replace(/\s*```$/, ""),
            ),
          );
        } catch {
          throw Error("Resposta da IA fora do formato verificável. Nenhuma recomendação foi salva.");
        }
        const escolhida = validas.find((l) => l.codigo === resposta.recomendado);
        if (
          !escolhida ||
          escolhida.nota !== melhor.nota ||
          escolhida.totalCentavos !== melhor.totalCentavos ||
          escolhida.prazoDias !== melhor.prazoDias ||
          new Set(resposta.evidencias).size !== resposta.evidencias.length ||
          (resposta.evidencias.includes("anexos") && !escolhida.documentosConferidosIa)
        )
          throw Error("A recomendação da IA não corresponde às evidências e critérios. Solicite nova análise.");
        const analise: Analise = {
          id,
          solicitacaoId: i.solicitacaoId,
          empresaId: e.id,
          assinatura: dados.assinatura,
          pesos: i.pesos,
          linhas,
          recomendadoId: escolhida.conviteId,
          evidencias: resposta.evidencias,
          modeloId: r.modeloId,
          provedorId: r.provedorId,
          custoCentavos: r.custoCentavos ?? null,
          duracaoMs: Date.now() - inicio,
          criadaEm: agora().toISOString(),
          autor: ator,
        };
        return deps.repo.transacao(t, async (tx) => {
          await validarAtual(tx, e.id, analise);
          const anterior = await tx.obter<Analise>("compras_analise_regional", id, e.id);
          if (anterior) return anterior;
          await tx.salvar("compras_analise_regional", id, e.id, analise);
          await auditar(tx, e.id, "analise_ia_validada", id, ator);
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
    async aprovar(t: string, entrada: z.infer<typeof aprovacaoDecisaoRegional>, ator: string) {
      const i = aprovacaoDecisaoRegional.parse(entrada),
        e = await deps.empresa(t);
      if (!ator) throw Error("Sessão individual necessária.");
      return deps.repo.transacao(t, async (tx) => {
        const a = await tx.obter<Analise>("compras_analise_regional", i.analiseId, e.id);
        if (!a) throw Error("Análise não disponível.");
        const atual = await validarAtual(tx, e.id, a),
          c = atual.convites.find((c) => c.id === i.conviteId);
        if (!c?.proposta || !a.linhas.find((l) => l.conviteId === c.id)?.elegivel)
          throw Error("Proposta não elegível.");
        if (!c.anexos.length) throw Error("Receba e confira ao menos um documento antes da aprovação.");
        const id = hash({ analise: a.id, convite: c.id });
        const existente = await tx.obter<Aprovacao>("compras_aprovacao_regional", id, e.id);
        if (existente) return existente;
        const ap: Aprovacao = {
          ...i,
          id,
          solicitacaoId: a.solicitacaoId,
          empresaId: e.id,
          assinatura: a.assinatura,
          aprovadaEm: agora().toISOString(),
          autor: ator,
        };
        await tx.salvar("compras_aprovacao_regional", id, e.id, ap);
        await auditar(tx, e.id, "proposta_aprovada_equipe", id, ator);
        return ap;
      });
    },
    async gerarPedido(t: string, aprovacaoId: string, ator: string) {
      const e = await deps.empresa(t);
      if (!ator) throw Error("Sessão individual necessária.");
      return deps.repo.transacao(t, async (tx) => {
        const a = await tx.obter<Aprovacao>("compras_aprovacao_regional", aprovacaoId, e.id);
        if (!a) throw Error("Aprovação da equipe obrigatória.");
        const id = hash({ empresa: e.id, solicitacao: a.solicitacaoId });
        const existente = await tx.obter<Pedido>("compras_pedido_regional", id, e.id);
        if (existente) {
          if (existente.aprovacaoId !== a.id) throw Error("Esta solicitação já possui pedido. Não será gerado outro.");
          return existente;
        }
        const atual = await validarAtual(tx, e.id, a),
          c = atual.convites.find((c) => c.id === a.conviteId);
        if (!c?.proposta) throw Error("Proposta não disponível.");
        const p: Pedido = {
          id,
          empresaId: e.id,
          solicitacaoId: a.solicitacaoId,
          analiseId: a.analiseId,
          aprovacaoId: a.id,
          conviteId: c.id,
          fornecedorId: c.fornecedorId,
          fornecedorNome: c.fornecedorNome,
          totalCentavos: c.proposta.totalCentavos,
          proposta: c.proposta,
          anexos: c.anexos,
          solicitacao: atual.solicitacao,
          estado: "pedido_interno",
          criadoEm: agora().toISOString(),
          autor: ator,
        };
        await tx.salvar("compras_pedido_regional", id, e.id, p);
        await auditar(tx, e.id, "pedido_interno_gerado", id, ator);
        return p;
      });
    },
  };
}
