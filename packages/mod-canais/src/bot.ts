/**
 * Bot do atendimento: passa a conversa pelo Cérebro (rota `atendimento_whatsapp`, moderada) e deixa o modelo
 * consultar ferramentas declaradas pelos módulos, só de leitura, com as permissões do "agente atendente".
 * Qualquer dúvida (moderação, aprovação, ferramenta não permitida, pedido de ação) vai para a fila humana.
 */
import type { ContextoPlataforma, FerramentaAgente } from "@plataforma/modulo-sdk";
import { z } from "zod";
import { casitoBrain } from "./casito-brain-orchestrator.ts";
import type { Canal, Conversa, Mensagem } from "./tipos.ts";

const TAREFA_ATENDIMENTO = "atendimento_whatsapp";
export const AGENTE_ATENDENTE = "agente-atendente";

/** Ferramentas que o bot pode consultar sozinho — todas sem efeito colateral. */
export const FERRAMENTAS_ATENDENTE = [
  "imobiliaria_buscar_imoveis",
  "otica_status_os",
  "oportunidades_listar_novas",
  "oportunidades_resumir",
  "canais_status_protocolo",
] as const;
/** Permissões do agente atendente: só leitura. Receita oftalmológica, nunca. */
export const PERMISSOES_AGENTE_ATENDENTE = ["imobiliaria.ler", "otica.ler", "leiloes.ler", "canais.ler"] as const;

export type MensagemModelo =
  | { role: "system"; content: string }
  | { role: "user"; content: string }
  | { role: "assistant"; content: string };

/** O mínimo do CerebroIA (mod-ia) que o atendimento usa. */
export interface CerebroAtendimento {
  executar(pedido: { tenantId: string; tarefa: string; mensagens: MensagemModelo[] }): Promise<{
    texto: string;
    exigeAprovacao: boolean;
    bloqueado?: boolean;
  }>;
}

export type DecisaoBot = { tipo: "responder"; texto: string } | { tipo: "fila"; motivo: string; sugestao?: string };

const MAX_RODADAS = 3;

function esquema(f: FerramentaAgente): string {
  try {
    return JSON.stringify(z.toJSONSchema(f.entrada, { unrepresentable: "any" }));
  } catch {
    return "(veja a descrição)";
  }
}

function instrucoesContexto(canal: Canal, conversa: Conversa, ferramentas: FerramentaAgente[]): string {
  return [
    `Você atende pelo WhatsApp da empresa "${canal.empresaNome}" (${canal.empresaTipo}), número "${canal.nome}".`,
    `Protocolo deste atendimento: ${conversa.protocolo}.`,
    canal.siteChave ? `Chave do site da imobiliária para as ferramentas: "${canal.siteChave}".` : "",
    "Responda em português do Brasil, com mensagens curtas e cordiais. Não invente dados: use só as ferramentas.",
    "Nunca peça nem comente receita oftalmológica, graus ou dados de saúde; nunca peça CPF, senha ou dados de cartão.",
    'Para consultar uma ferramenta, responda APENAS com uma linha: FERRAMENTA {"nome": "...", "entrada": {...}}',
    "Se o cliente pedir algo que exige uma pessoa (agendar visita, negociar, reclamar, comprar, cancelar), responda APENAS: HUMANO <motivo curto>",
    "Ferramentas disponíveis (somente consulta):",
    ...ferramentas.map((f) => `- ${f.nome}: ${f.descricao} Entrada: ${esquema(f)}`),
  ]
    .filter(Boolean)
    .join("\n");
}

/** Histórico enviado ao modelo: só texto, sem notas internas e sem nada marcado como dado de saúde. */
function historicoModelo(mensagens: Mensagem[], limite = 12): MensagemModelo[] {
  return mensagens
    .filter((m) => (m.direcao === "entrada" || m.direcao === "saida") && m.texto && !m.sensivel && !m.expurgada)
    .slice(-limite)
    .map((m) =>
      m.direcao === "entrada"
        ? { role: "user", content: m.texto ?? "" }
        : { role: "assistant", content: m.texto ?? "" },
    );
}

export async function decidirBot(p: {
  tenantId: string;
  canal: Canal;
  conversa: Conversa;
  mensagens: Mensagem[];
  cerebro: CerebroAtendimento;
  ferramentas: FerramentaAgente[];
  ctx: ContextoPlataforma & { tenantId: string };
}): Promise<DecisaoBot> {
  // Integração com Casito Brain Orchestrator para Casa Nova Imóveis
  if (p.canal.siteChave === "casanova" || p.canal.empresaNome.toLowerCase().includes("casa nova")) {
    const ultimaEntrada = [...p.mensagens].reverse().find((m) => m.direcao === "entrada" && m.texto);
    if (ultimaEntrada?.texto) {
      const processado = casitoBrain.processarMensagem({
        mensagem: ultimaEntrada.texto,
        telefoneCliente: p.conversa.telefone,
        nomeCliente: p.conversa.nomePerfil || undefined,
      });
      return { tipo: "responder", texto: processado.respostaTexto };
    }
  }

  const disponiveis = p.ferramentas.filter(
    (f) =>
      (FERRAMENTAS_ATENDENTE as readonly string[]).includes(f.nome) &&
      !f.efeitoColateral &&
      p.ctx.permissoes.has(f.permissao),
  );
  const conversa: MensagemModelo[] = [
    { role: "system", content: instrucoesContexto(p.canal, p.conversa, disponiveis) },
    ...historicoModelo(p.mensagens),
  ];
  for (let rodada = 0; rodada < MAX_RODADAS; rodada++) {
    let r: Awaited<ReturnType<CerebroAtendimento["executar"]>>;
    try {
      r = await p.cerebro.executar({ tenantId: p.tenantId, tarefa: TAREFA_ATENDIMENTO, mensagens: conversa });
    } catch {
      return { tipo: "fila", motivo: "IA indisponível no momento: atendimento humano." };
    }
    if (r.bloqueado) return { tipo: "fila", motivo: "A moderação barrou a conversa: atendimento humano." };
    const texto = r.texto.trim();
    const humano = /^HUMANO\b\s*(.*)$/s.exec(texto);
    if (humano)
      return { tipo: "fila", motivo: `O bot pediu atendimento humano: ${(humano[1] ?? "").slice(0, 200)}`.trim() };
    const chamada = /^FERRAMENTA\s+(\{[\s\S]*\})\s*$/.exec(texto);
    if (!chamada) {
      if (!texto) return { tipo: "fila", motivo: "O bot não produziu resposta." };
      if (r.exigeAprovacao)
        return { tipo: "fila", motivo: "Resposta do bot aguardando revisão humana.", sugestao: texto.slice(0, 4096) };
      return { tipo: "responder", texto: texto.slice(0, 4096) };
    }
    let pedido: { nome?: unknown; entrada?: unknown };
    try {
      pedido = JSON.parse(chamada[1] ?? "") as { nome?: unknown; entrada?: unknown };
    } catch {
      return { tipo: "fila", motivo: "O bot pediu uma ferramenta em formato inválido." };
    }
    const ferramenta = disponiveis.find((f) => f.nome === pedido.nome);
    if (!ferramenta)
      return { tipo: "fila", motivo: `O bot pediu uma ferramenta não permitida: ${String(pedido.nome).slice(0, 60)}` };
    const entrada = ferramenta.entrada.safeParse(pedido.entrada ?? {});
    let resultado: string;
    if (!entrada.success)
      resultado = `Entrada inválida para ${ferramenta.nome}: ${entrada.error.issues[0]?.message ?? "erro"}`;
    else {
      try {
        resultado = JSON.stringify(await ferramenta.executar(p.ctx, entrada.data)).slice(0, 4000);
        await p.ctx.eventos.publicar("agente.acao.executada", p.tenantId, {
          ator: AGENTE_ATENDENTE,
          acao: ferramenta.nome,
          alvo: p.conversa.id,
        });
      } catch (e) {
        resultado = `A ferramenta ${ferramenta.nome} falhou: ${e instanceof Error ? e.message.slice(0, 200) : "erro"}`;
      }
    }
    conversa.push(
      { role: "assistant", content: texto },
      { role: "system", content: `Resultado de ${ferramenta.nome}: ${resultado}` },
    );
  }
  return { tipo: "fila", motivo: "O bot não concluiu a resposta: atendimento humano." };
}
