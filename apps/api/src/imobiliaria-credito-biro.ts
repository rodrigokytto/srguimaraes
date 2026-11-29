/**
 * Análise de crédito do pretendente à locação (item 34), ligada ao mesmo birô da Consulta CPF.
 *
 * - Birô: o `ClienteBiro` de @plataforma/mod-credito que o dossiê de crédito já usa (Quod ou Boa Vista pela conta
 *   da Direct Data: `BIRO_DIRECTD=quod|boavista` com `DIRECTD_TOKEN`). Sem birô configurado, a rota responde 503
 *   e nada é gravado: não há score, protocolo nem pendência montados aqui.
 * - Consentimento: sem o aceite do pretendente registrado (finalidade `analise_locaticia`, data e canal), 422.
 * - Por proposta: cada análise fica gravada com a proposta (pedido do funil) a que pertence; o CPF não é gravado,
 *   só o SHA-256 dele e os dois últimos dígitos (para a equipe conferir a pessoa).
 * - Parecer: regras explícitas e versionadas (comprometimento de renda, pendências, restrições, cheques, score),
 *   cada uma com o motivo; `origem: "regra"`, nunca IA.
 */
import { createHash, createHmac, randomUUID } from "node:crypto";
import type { CursorRegistros, RepositorioRegistros } from "@plataforma/db";
import type { ClienteBiro, ResultadoBiro } from "@plataforma/mod-credito";
import type { FastifyInstance, FastifyReply, FastifyRequest } from "fastify";
import { z } from "zod";
import { criarClientesDirectd } from "./diligencia-fornecedores.ts";
import { jsonCanonico } from "./imobiliaria-exclusivas-2-regras.ts";

const TIPO = "analise_credito_locacao";
const LER = "imobiliaria.lead.ler";
const GRAVAR = "imobiliaria.lead.gravar";
const VERSAO_REGRAS_CREDITO = "locacao-2026.11";

export type DecisaoCredito = "aprovado" | "aprovado_com_garantia" | "reprovado";
type GarantiaLocaticia = "caucao" | "fiador" | "seguro_fianca" | "titulo_capitalizacao" | "credpago_fianca";

interface ConsentimentoPretendente {
  aceite: true;
  finalidade: "analise_locaticia";
  registradoEm: string;
  canal: "presencial" | "link" | "assinatura_eletronica" | "documento_assinado";
  /** Versão do texto de consentimento apresentado ao pretendente. */
  versaoTexto: string;
  registradoPor: string;
}

export interface RegraAplicada {
  regra: string;
  resultado: "ok" | "garantia" | "reprova" | "informativo";
  motivo: string;
}

export interface AnaliseCreditoLocacao {
  id: string;
  empresaId: string;
  propostaId: string;
  imovelCodigo: string | null;
  nome: string;
  /** HMAC-SHA256 do CPF com segredo do servidor (CREDITO_CPF_SEGREDO ou PAINEL_SEGREDO); sem segredo, null. */
  cpfHmac: string | null;
  cpfFinal: string;
  rendaComprovadaCentavos: number;
  valorAluguelCentavos: number;
  valorEncargosCentavos: number;
  comprometimentoPct: number;
  garantiaEscolhida: GarantiaLocaticia;
  consentimento: ConsentimentoPretendente;
  biro: { fornecedor: string; consultadoEm: string; resultado: ResultadoBiro };
  decisao: DecisaoCredito;
  regras: RegraAplicada[];
  parecer: string;
  origem: "regra";
  versaoRegras: string;
  consultadoPor: string;
  consultadoEm: string;
  hashAuditoriaSha256: string;
}

type EscopoCredito = { tenantId: string; empresaId: string; usuarioId: string };

export interface DependenciasCreditoBiro {
  portal: RepositorioRegistros;
  /** Sessão da equipe com a permissão pedida; lança erro com `status` 401/403. */
  sessao: (req: FastifyRequest, permissao: string) => Promise<EscopoCredito>;
  /** Birô da Consulta CPF. Sem ele, 503. */
  clienteBiro?: ClienteBiro | null;
  /** Proposta (pedido do funil) da empresa; null quando não existe ou é de outra empresa. */
  proposta?: (tenantId: string, empresaId: string, id: string) => Promise<{ imovelCodigo: string | null } | null>;
  agora?: () => Date;
}

/** Birô configurado no ambiente, o mesmo do dossiê de crédito (catalogo.ts). */
export function clienteBiroDoAmbiente(
  env: Record<string, string | undefined> = process.env,
  requisitar?: typeof fetch,
): ClienteBiro | null {
  const token = env.DIRECTD_TOKEN || env.PROTESTOS_DIRECTD_TOKEN;
  if (!token || (env.BIRO_DIRECTD !== "quod" && env.BIRO_DIRECTD !== "boavista")) return null;
  const dd = criarClientesDirectd(token, requisitar);
  return env.BIRO_DIRECTD === "quod" ? dd.biroQuod : dd.biroBoaVista;
}

function limparDigitos(str: string): string {
  return str.replace(/\D/g, "");
}

function cpfValido(cpfRaw: string): boolean {
  const d = limparDigitos(cpfRaw);
  if (d.length !== 11 || /^(\d)\1{10}$/.test(d)) return false;
  for (const n of [9, 10]) {
    let soma = 0;
    for (let i = 0; i < n; i++) soma += Number(d[i]) * (n + 1 - i);
    if (((soma * 10) % 11) % 10 !== Number(d[n])) return false;
  }
  return true;
}

function formatarMoedaCentavos(centavos: number): string {
  return (centavos / 100).toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
}

const PESO: Record<RegraAplicada["resultado"], number> = { informativo: 0, ok: 0, garantia: 1, reprova: 2 };

/**
 * Parecer por regra explícita. Limites: comprometimento até 30% (ok), até 35% (garantia), acima reprova;
 * pendências acima de R$ 2.000 reprovam, abaixo pedem garantia; restrição ou cheque sem fundo pedem garantia;
 * score abaixo de 400 reprova, abaixo de 600 pede garantia. Score ausente não aprova nem reprova: fica registrado.
 */
function parecerCredito(e: {
  rendaComprovadaCentavos: number;
  totalLocacaoCentavos: number;
  biro: ResultadoBiro;
  fornecedor: string;
}): { decisao: DecisaoCredito; regras: RegraAplicada[]; comprometimentoPct: number } {
  const regras: RegraAplicada[] = [];
  const pct = Math.round((e.totalLocacaoCentavos / e.rendaComprovadaCentavos) * 1000) / 10;
  const contas = `${formatarMoedaCentavos(e.totalLocacaoCentavos)} sobre renda de ${formatarMoedaCentavos(e.rendaComprovadaCentavos)}`;
  regras.push(
    pct <= 30
      ? { regra: "comprometimento_renda", resultado: "ok", motivo: `Comprometimento de ${pct}% (até 30%): ${contas}.` }
      : pct <= 35
        ? {
            regra: "comprometimento_renda",
            resultado: "garantia",
            motivo: `Comprometimento de ${pct}% (entre 30% e 35%): ${contas}.`,
          }
        : {
            regra: "comprometimento_renda",
            resultado: "reprova",
            motivo: `Comprometimento de ${pct}% (acima de 35%): ${contas}.`,
          },
  );
  const b = e.biro;
  if (b.pendencias > 0 || b.valorPendenciasCentavos > 0) {
    regras.push({
      regra: "pendencias_financeiras",
      resultado: b.valorPendenciasCentavos > 200_000 ? "reprova" : "garantia",
      motivo: `${b.pendencias} pendência(s) no birô somando ${formatarMoedaCentavos(b.valorPendenciasCentavos)} (limite de R$ 2.000,00 para seguir com garantia).`,
    });
  } else regras.push({ regra: "pendencias_financeiras", resultado: "ok", motivo: "Sem pendências no birô." });
  if ((b.restricoes ?? 0) > 0)
    regras.push({ regra: "restricoes", resultado: "garantia", motivo: `${b.restricoes} restrição(ões) no birô.` });
  if ((b.chequesSemFundo ?? 0) > 0)
    regras.push({
      regra: "cheques_sem_fundo",
      resultado: "garantia",
      motivo: `${b.chequesSemFundo} ocorrência(s) de cheque sem fundo.`,
    });
  if ((b.acoesCiveis ?? 0) > 0)
    regras.push({
      regra: "acoes_civeis",
      resultado: "informativo",
      motivo: `${b.acoesCiveis} ação(ões) cível(eis) informada(s) pelo birô: conferir no dossiê.`,
    });
  if (b.score === null)
    regras.push({
      regra: "score",
      resultado: "informativo",
      motivo: `${e.fornecedor} não devolveu score para este CPF.`,
    });
  else
    regras.push(
      b.score < 400
        ? { regra: "score", resultado: "reprova", motivo: `Score ${b.score} (abaixo de 400) em ${e.fornecedor}.` }
        : b.score < 600
          ? { regra: "score", resultado: "garantia", motivo: `Score ${b.score} (entre 400 e 599) em ${e.fornecedor}.` }
          : { regra: "score", resultado: "ok", motivo: `Score ${b.score} (600 ou mais) em ${e.fornecedor}.` },
    );
  const pior = Math.max(...regras.map((r) => PESO[r.resultado]));
  const decisao: DecisaoCredito = pior >= 2 ? "reprovado" : pior === 1 ? "aprovado_com_garantia" : "aprovado";
  return { decisao, regras, comprometimentoPct: pct };
}

const ROTULO: Record<DecisaoCredito, string> = {
  aprovado: "Aprovado",
  aprovado_com_garantia: "Aprovado com garantia",
  reprovado: "Reprovado",
};

const corpoAnalise = z.object({
  propostaId: z.string().trim().min(1, "Informe a proposta (pedido) do pretendente.").max(80),
  cpf: z.string().trim().max(18),
  nome: z.string().trim().min(3).max(150),
  rendaComprovadaCentavos: z.number().int().positive(),
  valorAluguelCentavos: z.number().int().positive(),
  valorEncargosCentavos: z.number().int().nonnegative().default(0),
  garantiaEscolhida: z.enum(["caucao", "fiador", "seguro_fianca", "titulo_capitalizacao", "credpago_fianca"]),
  consentimento: z.object({
    aceite: z.literal(true),
    finalidade: z.literal("analise_locaticia"),
    registradoEm: z.string().datetime({ offset: true }),
    canal: z.enum(["presencial", "link", "assinatura_eletronica", "documento_assinado"]),
    versaoTexto: z.string().trim().min(1).max(40),
  }),
});
const MSG_CONSENTIMENTO =
  "Consentimento do pretendente obrigatório (finalidade analise_locaticia, data e canal) antes de consultar o birô (LGPD art. 7º e CDC art. 43).";

export function registrarCreditoBiroRotas(app: FastifyInstance, deps: DependenciasCreditoBiro) {
  const agora = deps.agora ?? (() => new Date());
  const tratar = async (reply: FastifyReply, fn: () => Promise<unknown>) => {
    try {
      return await fn();
    } catch (e) {
      const status = (e as { status?: number }).status;
      if (typeof status === "number" && status >= 400 && status < 600)
        return reply.code(status).send({ ok: false, erro: (e as Error).message });
      if (e instanceof z.ZodError)
        return reply.code(400).send({ ok: false, erro: e.issues[0]?.message ?? "Dados inválidos." });
      throw e;
    }
  };
  const falha = (status: number, erro: string) => Object.assign(new Error(erro), { status });
  const fornecedor = () => deps.clienteBiro?.fornecedor ?? null;

  app.get("/api/credito/biros-status", (req, reply) =>
    tratar(reply, async () => {
      await deps.sessao(req, LER);
      const f = fornecedor();
      return {
        ok: true,
        configurado: !!f,
        fornecedor: f,
        mensagem: f
          ? `Birô ligado: ${f}.`
          : "Birô de crédito não configurado (BIRO_DIRECTD=quod ou boavista, com DIRECTD_TOKEN).",
        versaoRegras: VERSAO_REGRAS_CREDITO,
      };
    }),
  );

  app.post("/api/credito/analisar-locatario", (req, reply) =>
    tratar(reply, async () => {
      const s = await deps.sessao(req, GRAVAR);
      // Obrigatório no schema; a ausência responde 422 com o motivo (e não o 400 genérico da validação).
      const bruto = (req.body ?? {}) as Record<string, unknown>;
      if (bruto.consentimento == null) throw falha(422, MSG_CONSENTIMENTO);
      const d = corpoAnalise.parse(bruto);
      if (!cpfValido(d.cpf)) throw falha(400, "CPF informado é inválido.");
      const proposta = deps.proposta ? await deps.proposta(s.tenantId, s.empresaId, d.propostaId) : null;
      if (deps.proposta && !proposta) throw falha(404, "Proposta não encontrada nesta empresa.");
      const biro = deps.clienteBiro;
      if (!biro)
        throw falha(503, "Birô de crédito não configurado (BIRO_DIRECTD=quod ou boavista, com DIRECTD_TOKEN).");
      const cpf = limparDigitos(d.cpf);
      let resultado: ResultadoBiro;
      try {
        resultado = await biro.consultar(cpf);
      } catch (erro) {
        // Mensagem externa não é ecoada (pode trazer URL ou documento): registra só o tipo do erro.
        req.log.warn({ tipoErro: erro instanceof Error ? erro.name : typeof erro }, "falha ao consultar o birô");
        throw falha(502, "Falha ao consultar o birô.");
      }
      const em = agora().toISOString();
      const total = d.valorAluguelCentavos + d.valorEncargosCentavos;
      const { decisao, regras, comprometimentoPct } = parecerCredito({
        rendaComprovadaCentavos: d.rendaComprovadaCentavos,
        totalLocacaoCentavos: total,
        biro: resultado,
        fornecedor: biro.fornecedor,
      });
      regras.push({
        regra: "garantia_escolhida",
        resultado: "informativo",
        motivo: `Garantia indicada: ${d.garantiaEscolhida.replace(/_/g, " ")}.`,
      });
      // SHA-256 puro de 11 dígitos se reverte por força bruta: só HMAC com segredo do servidor, ou nada.
      const segredoCpf = process.env.CREDITO_CPF_SEGREDO || process.env.PAINEL_SEGREDO;
      const cpfHmac = segredoCpf ? createHmac("sha256", segredoCpf).update(`cpf:${cpf}`).digest("hex") : null;
      const base = {
        id: randomUUID(),
        empresaId: s.empresaId,
        propostaId: d.propostaId,
        imovelCodigo: proposta?.imovelCodigo ?? null,
        nome: d.nome,
        cpfHmac,
        cpfFinal: cpf.slice(-2),
        rendaComprovadaCentavos: d.rendaComprovadaCentavos,
        valorAluguelCentavos: d.valorAluguelCentavos,
        valorEncargosCentavos: d.valorEncargosCentavos,
        comprometimentoPct,
        garantiaEscolhida: d.garantiaEscolhida,
        consentimento: { ...d.consentimento, registradoPor: s.usuarioId },
        biro: { fornecedor: biro.fornecedor, consultadoEm: em, resultado },
        decisao,
        regras,
        parecer: `${ROTULO[decisao]} pelas regras ${VERSAO_REGRAS_CREDITO}. ${regras.map((r) => r.motivo).join(" ")}`,
        origem: "regra" as const,
        versaoRegras: VERSAO_REGRAS_CREDITO,
        consultadoPor: s.usuarioId,
        consultadoEm: em,
      };
      const analise: AnaliseCreditoLocacao = {
        ...base,
        // JSON canônico (chaves ordenadas): o hash se reconfere sem depender da ordem dos campos.
        hashAuditoriaSha256: createHash("sha256").update(jsonCanonico(base)).digest("hex"),
      };
      await deps.portal.transacao(s.tenantId, (tx) => tx.salvar(TIPO, analise.id, s.empresaId, analise));
      return reply.code(201).send({ ok: true, analise });
    }),
  );

  app.get("/api/credito/propostas/:propostaId/analises", (req, reply) =>
    tratar(reply, async () => {
      const s = await deps.sessao(req, LER);
      const id = String((req.params as { propostaId: string }).propostaId);
      // Filtra pela proposta no banco (payload->>'propostaId'), da mais recente para a mais antiga.
      const analises = await deps.portal.transacao(s.tenantId, async (tx) => {
        const itens: AnaliseCreditoLocacao[] = [];
        let antes: CursorRegistros | undefined;
        do {
          const p = await tx.paginaPorVinculo<AnaliseCreditoLocacao>(TIPO, s.empresaId, {
            vinculo: { campo: "propostaId", valor: id },
            campoOrdem: "consultadoEm",
            limite: 50,
            antes,
          });
          itens.push(...p.itens.map((i) => i.valor));
          antes = p.proximo ?? undefined;
        } while (antes);
        return itens;
      });
      return { ok: true, analises: analises.filter((a) => a.empresaId === s.empresaId) };
    }),
  );

  app.get("/api/credito/consultas/:id", (req, reply) =>
    tratar(reply, async () => {
      const s = await deps.sessao(req, LER);
      const { id } = req.params as { id: string };
      const analise = await deps.portal.transacao(s.tenantId, (tx) =>
        tx.obter<AnaliseCreditoLocacao>(TIPO, id, s.empresaId),
      );
      if (!analise || analise.empresaId !== s.empresaId) throw falha(404, "Análise de crédito não encontrada.");
      return { ok: true, analise };
    }),
  );
}
