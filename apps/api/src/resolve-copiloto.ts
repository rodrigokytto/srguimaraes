/**
 * Copiloto de diagnóstico da Resolve com o histórico gravado (item 11 da auditoria v37).
 *
 * Antes, `/api/erp/resolve/copilot-patologias` devolvia três modelos fixos escolhidos por palavra-chave, com
 * materiais, horas e valores escritos no código. Agora:
 * - os casos parecidos vêm das ordens concluídas da empresa (itens, observação e laudo do técnico);
 * - o Cérebro recebe só esses casos (sem nome, telefone ou endereço) e sugere causa, procedimento e serviços do
 *   catálogo; códigos fora do catálogo são descartados;
 * - sem IA, a resposta é a regra rotulada (`origem: "regra"`): os serviços mais usados nos casos parecidos;
 * - valor de referência só da média real dos casos parecidos; sem histórico, diz que não há base.
 */
import type { RepositorioRegistros } from "@plataforma/db";
import type { FastifyInstance } from "fastify";
import { z } from "zod";
import { criarProtecao, type DepsProtecao, extrairJson, type IaOnda33 } from "./ia-onda33.ts";
import type { ExecucaoOrdem } from "./resolve-operacao.ts";
import type { ItemCatalogoResolve, OrdemResolve, ServicoResolve } from "./resolve-servidor.ts";
import { PERMISSOES_RESOLVE_EQUIPE } from "./resolve-sinapi.ts";

const PERMISSOES = [...PERMISSOES_RESOLVE_EQUIPE, "erp.catalogo.gravar"];

const semAcento = (t: string) => t.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "");
const palavras = (t: string) =>
  new Set(
    semAcento(t)
      .split(/[^a-z0-9]+/)
      .filter((p) => p.length >= 4)
      .map((p) => p.replace(/(oes|aes|es|s)$/, "")),
  );

export interface CasoHistorico {
  protocolo: string;
  servicos: { codigo: string | null; nome: string }[];
  laudo: { diagnostico: string; solucao: string } | null;
  valorCentavos: number | null;
  concluidaEm: string;
  semelhanca: number;
}

/** Casos parecidos: ordens concluídas com palavras em comum com o sintoma (itens, observação e laudo). */
export function casosParecidos(
  sintoma: string,
  ordens: OrdemResolve[],
  execucoes: Map<string, Pick<ExecucaoOrdem, "laudo">>,
  limite = 5,
): CasoHistorico[] {
  const alvo = palavras(sintoma);
  return ordens
    .filter((o) => o.status === "concluida")
    .map((o) => {
      const laudo = execucoes.get(o.protocolo)?.laudo ?? null;
      const texto = `${o.itens.map((i) => i.nome).join(" ")} ${o.observacao} ${laudo ? `${laudo.diagnostico} ${laudo.solucao}` : ""}`;
      const p = palavras(texto);
      let n = 0;
      for (const x of alvo) if (p.has(x)) n++;
      return {
        protocolo: o.protocolo,
        servicos: o.itens.map((i) => ({ codigo: i.codigo, nome: i.nome })),
        laudo: laudo ? { diagnostico: laudo.diagnostico, solucao: laudo.solucao } : null,
        valorCentavos: o.valorCombinadoCentavos ?? (o.estimativaCentavos || null),
        concluidaEm: o.atualizadaEm,
        semelhanca: alvo.size ? n / alvo.size : 0,
      };
    })
    .filter((c) => c.semelhanca > 0)
    .sort((a, b) => b.semelhanca - a.semelhanca || b.concluidaEm.localeCompare(a.concluidaEm))
    .slice(0, limite);
}

export function promptCopiloto(
  sintoma: string,
  ambiente: string,
  casos: CasoHistorico[],
  catalogo: ItemCatalogoResolve[],
) {
  return `Você ajuda a equipe técnica da Resolve (reparos residenciais) a diagnosticar um problema.
Use os casos já atendidos pela própria empresa como base. Não invente preço. Sugira serviços só com códigos do catálogo.
Catálogo (código | serviço):
${catalogo.map((c) => `${c.codigo} | ${c.nome}`).join("\n")}
Casos parecidos já concluídos:
${casos.length ? casos.map((c) => `- ${c.servicos.map((s) => s.nome).join(", ")}${c.laudo ? ` | laudo: ${c.laudo.diagnostico} → ${c.laudo.solucao}` : ""}`).join("\n") : "(nenhum)"}
Sintoma relatado: """${sintoma.slice(0, 1500)}"""${ambiente ? `\nAmbiente: ${ambiente.slice(0, 200)}` : ""}
Responda somente com JSON: {"causaProvavel": "frase", "procedimento": ["passo"], "servicos": ["código do catálogo"], "perguntas": ["o que conferir na visita"], "confianca": "baixa" | "media" | "alta"}`;
}

interface RespostaCopiloto {
  causaProvavel: string;
  procedimento: string[];
  servicos: string[];
  perguntas: string[];
  confianca: "baixa" | "media" | "alta";
}

export function lerCopiloto(texto: string, catalogo: ItemCatalogoResolve[]): RespostaCopiloto | null {
  const j = extrairJson<Partial<RespostaCopiloto>>(texto);
  if (!j || typeof j.causaProvavel !== "string" || !j.causaProvavel.trim()) return null;
  const codigos = new Set(catalogo.map((c) => c.codigo));
  const lista = (v: unknown, max: number) =>
    (Array.isArray(v) ? v : [])
      .filter((x): x is string => typeof x === "string")
      .map((x) => x.slice(0, 300))
      .slice(0, max);
  return {
    causaProvavel: j.causaProvavel.slice(0, 400),
    procedimento: lista(j.procedimento, 8),
    servicos: lista(j.servicos, 6).filter((c) => codigos.has(c)),
    perguntas: lista(j.perguntas, 5),
    confianca: j.confianca === "alta" || j.confianca === "media" ? j.confianca : "baixa",
  };
}

export interface DepsCopilotoResolve extends DepsProtecao {
  repositorio: RepositorioRegistros;
  servico: ServicoResolve;
  ia?: IaOnda33;
}

export function registrarCopilotoResolve(app: FastifyInstance, deps: DepsCopilotoResolve) {
  const rota = criarProtecao(deps);
  app.post(
    "/api/erp/resolve/copilot-patologias",
    rota(PERMISSOES, async (e, req) => {
      const d = z
        .object({
          descricaoSintoma: z.string().trim().min(3).max(2000),
          tipoPatologia: z.string().trim().max(80).default(""),
          localizacaoAmbiente: z.string().trim().max(200).default(""),
        })
        .parse(req.body ?? {});
      const sintoma = `${d.tipoPatologia} ${d.descricaoSintoma}`.trim();
      const [ordens, catalogo, execucoes] = await Promise.all([
        deps.servico.ordens(e.tenantId, e.empresaId, { status: "concluida" }),
        deps.servico.catalogo(e.tenantId, e.empresaId, true),
        deps.repositorio.transacao(e.tenantId, (tx) => tx.listar<ExecucaoOrdem>("resolve_execucao", e.empresaId)),
      ]);
      const casos = casosParecidos(sintoma, ordens, new Map(execucoes.map((x) => [x.protocolo, x])));
      const comValor = casos.filter((c) => c.valorCentavos);
      const referencia = comValor.length
        ? {
            mediaCentavos: Math.round(comValor.reduce((s, c) => s + (c.valorCentavos ?? 0), 0) / comValor.length),
            casos: comValor.length,
          }
        : null;
      const porCodigo = new Map(catalogo.map((c) => [c.codigo, c]));
      const servicosDe = (codigos: string[]) =>
        codigos.flatMap((c) => {
          const i = porCodigo.get(c);
          return i ? [{ codigo: c, nome: i.nome, precoCentavos: i.precoCentavos }] : [];
        });
      const avisos: string[] = [];
      if (deps.ia?.executar) {
        try {
          const r = await deps.ia.executar({
            tenantId: e.tenantId,
            empresaId: e.empresaId,
            tarefa: "copiloto",
            prompt: promptCopiloto(d.descricaoSintoma, d.localizacaoAmbiente, casos, catalogo),
          });
          if (r.bloqueado) avisos.push("A moderação barrou a análise; mostrando a regra.");
          else {
            const s = lerCopiloto(r.texto, catalogo);
            if (s)
              return {
                ok: true,
                origem: "ia",
                motor: "Cérebro (tarefa copiloto) com o histórico de ordens",
                baseHistorica: casos.length,
                diagnostico: { ...s, servicos: servicosDe(s.servicos) },
                casos,
                referenciaHistorica: referencia,
                avisos,
              };
            avisos.push("O modelo não devolveu um diagnóstico válido; mostrando a regra.");
          }
        } catch {
          avisos.push("Cérebro indisponível agora; mostrando a regra.");
        }
      } else avisos.push("Cérebro não configurado: sugestão por regra sobre o histórico.");
      // Regra (sem IA): serviços do catálogo mais usados nos casos parecidos.
      const contagem = new Map<string, number>();
      for (const c of casos)
        for (const s of c.servicos)
          if (s.codigo && porCodigo.has(s.codigo)) contagem.set(s.codigo, (contagem.get(s.codigo) ?? 0) + 1);
      const maisUsados = [...contagem.entries()].sort((a, b) => b[1] - a[1]).map(([c]) => c);
      if (casos.length === 0) avisos.push("Sem ordens concluídas parecidas no histórico desta empresa.");
      return {
        ok: true,
        origem: "regra",
        motor: "regra sobre o histórico de ordens (sem IA)",
        baseHistorica: casos.length,
        diagnostico: casos.length
          ? {
              causaProvavel: null,
              procedimento: casos.flatMap((c) => (c.laudo ? [c.laudo.solucao] : [])).slice(0, 3),
              servicos: servicosDe(maisUsados.slice(0, 3)),
              perguntas: [],
              confianca: "baixa",
            }
          : null,
        casos,
        referenciaHistorica: referencia,
        avisos,
      };
    }),
  );
}
