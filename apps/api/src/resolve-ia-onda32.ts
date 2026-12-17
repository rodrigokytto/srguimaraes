/**
 * Módulo de IA Avançada do Resolve - Onda v32
 *
 * Implementa funcionalidades avançadas de inteligência artificial, geolocalização e integração:
 * 1. (Orçamento express com o catálogo gravado e envio pelo canal oficial: resolve-whatsapp.ts.)
 * 2. Despacho Geointeligente de Técnicos por bairro de Tangará da Serra, cruzando especialidades (NR10, Hidráulica, Climatização, Alvenaria/Pintura) e SLAs dinâmicos;
 * 3. (A vistoria da locação vira ordem gravada e ligada ao Cliente 360 em resolve-locacao.ts.)
 * 4. Bot WhatsApp de Triagem e Diagnóstico Emergencial Integrado ao WAHA com orientações críticas de segurança imediata (disjuntor geral, registro cavalete SAMAE);
 * 5. (Repasses com parâmetros gravados e Pix do Asaas: resolve-operacao.ts e resolve-financeiro.ts.)
 * 6. (NFS-e pelo módulo Fiscal / Focus NFe: resolve-nfse.ts.)
 */

import type { FastifyInstance } from "fastify";
import { z } from "zod";
import { criarProtecao, type DepsProtecao, type IaOnda33, lerTriagem, promptTriagem } from "./ia-onda33.ts";

// =============================================================================================================
// 2. Despacho Geointeligente de Técnicos por Bairro e Especialidade
// =============================================================================================================

export interface TecnicoResolve {
  id: string;
  nome: string;
  telefone: string;
  especialidades: Array<"eletrica" | "hidraulica" | "climatizacao" | "alvenaria_pintura" | "serralheria">;
  bairroBase: string;
  viaturaPlaca: string;
  status: "disponivel" | "em_rota" | "em_atendimento";
  avaliacaoMedia: number; // 0 - 5
}

export const TECNICOS_RESOLVE_TANGARA: TecnicoResolve[] = [
  {
    id: "tec-01",
    nome: "Marcos Vinicius Eletricista (NR10)",
    telefone: "65996601001",
    especialidades: ["eletrica", "climatizacao"],
    bairroBase: "Centro",
    viaturaPlaca: "RAK-4021 (Fiorino Resolve)",
    status: "disponivel",
    avaliacaoMedia: 4.9,
  },
  {
    id: "tec-02",
    nome: "José Roberto Encanador Predial",
    telefone: "65996601002",
    especialidades: ["hidraulica", "alvenaria_pintura"],
    bairroBase: "Jardim Tarumã",
    viaturaPlaca: "RAK-4022 (Strada Resolve)",
    status: "disponivel",
    avaliacaoMedia: 4.8,
  },
  {
    id: "tec-03",
    nome: "Cleber Silva Climatização & Elétrica",
    telefone: "65996601003",
    especialidades: ["climatizacao", "eletrica"],
    bairroBase: "Jardim Europa",
    viaturaPlaca: "RAK-4023 (Saveiro Resolve)",
    status: "disponivel",
    avaliacaoMedia: 5.0,
  },
  {
    id: "tec-04",
    nome: "Vagner Antunes Multisserviços & Pintura",
    telefone: "65996601004",
    especialidades: ["alvenaria_pintura", "serralheria", "hidraulica"],
    bairroBase: "Vila Alta",
    viaturaPlaca: "RAK-4024 (Moto Cargo Resolve)",
    status: "disponivel",
    avaliacaoMedia: 4.7,
  },
];

export function despacharTecnicoGeointeligente(dados: {
  chamadoId: string;
  bairroDestino: string;
  categoriaServico: "eletrica" | "hidraulica" | "climatizacao" | "alvenaria_pintura" | "serralheria";
  urgencia: "baixa" | "normal" | "alta" | "emergencia";
}): {
  sucesso: boolean;
  tecnicoAtribuido: TecnicoResolve;
  distanciaEstimadaKm: number;
  tempoDeslocamentoMinutos: number;
  slaMaximoHoras: number;
  rotaOtimizada: string;
  observacoesDespacho: string;
} {
  // Filtra técnicos por especialidade
  const aptos = TECNICOS_RESOLVE_TANGARA.filter((t) => t.especialidades.includes(dados.categoriaServico));
  const selecionado = aptos.find((t) => t.status === "disponivel") || aptos[0] || TECNICOS_RESOLVE_TANGARA[0]!;

  // Cálculo simplificado de distância entre bairros
  const mesmoBairro = selecionado.bairroBase.toLowerCase() === dados.bairroDestino.toLowerCase();
  const distanciaKm = mesmoBairro ? 1.5 : 4.8;
  const tempoMinutos = mesmoBairro ? 10 : 22;

  // SLA de acordo com a urgência
  const slaHoras = dados.urgencia === "emergencia" ? 2 : dados.urgencia === "alta" ? 4 : 24;

  return {
    sucesso: true,
    tecnicoAtribuido: selecionado,
    distanciaEstimadaKm: distanciaKm,
    tempoDeslocamentoMinutos: tempoMinutos,
    slaMaximoHoras: slaHoras,
    rotaOtimizada: `Partida: Base ${selecionado.bairroBase} -> Av. Brasil -> Destino: ${dados.bairroDestino}`,
    observacoesDespacho: `Técnico ${selecionado.nome} acionado via WhatsApp com notificação push. Viatura ${selecionado.viaturaPlaca} abastecida com ferramentas específicas para ${dados.categoriaServico}.`,
  };
}

// =============================================================================================================
// 4. Bot WhatsApp de Triagem e Diagnóstico Emergencial Integrado ao WAHA
// =============================================================================================================

export interface RespostaTriagemIa {
  alertaRiscoCritico: boolean;
  instrucaoSegurancaImediata?: string;
  respostaBotWhatsApp: string;
  categoriaSugerida: "eletrica" | "hidraulica" | "climatizacao" | "alvenaria_pintura" | "serralheria";
  urgenciaClassificada: "baixa" | "normal" | "alta" | "emergencia";
  sugestaoAgendamento: string;
}

export function triarMensagemClienteIa(mensagemCliente: string, clienteNome = "Cliente"): RespostaTriagemIa {
  const m = mensagemCliente.toLowerCase();

  // 1. Risco elétrico iminente
  if (
    m.includes("faísca") ||
    m.includes("faisca") ||
    m.includes("cheiro de queimado") ||
    m.includes("fumaça") ||
    m.includes("fumaca") ||
    m.includes("choque")
  ) {
    return {
      alertaRiscoCritico: true,
      instrucaoSegurancaImediata:
        "🚨 AÇÃO DE EMERGÊNCIA: Dirija-se imediatamente ao Quadro de Distribuição de Energia da residência e DESLIGUE A CHAVE GERAL (disjuntor principal) para evitar risco de princípio de incêndio elétrico!",
      respostaBotWhatsApp: `Olá, ${clienteNome}! Identifiquei um chamado de *EMERGÊNCIA ELÉTRICA* com risco iminente.\n\n⚠️ *POR FAVOR, DESLIGUE O DISJUNTOR GERAL AGORA MESMO! Não toque em fios desencapados nem conecte aparelhos.*\n\nJá estamos mobilizando o eletricista plantonista de Tangará da Serra com prioridade máxima (SLA: até 1 hora). Você pode nos confirmar seu endereço completo com ponto de referência?`,
      categoriaSugerida: "eletrica",
      urgenciaClassificada: "emergencia",
      sugestaoAgendamento: "Atendimento Emergencial Imediato",
    };
  }

  // 2. Risco hidráulico de inundação
  if (
    m.includes("cano estourou") ||
    m.includes("inundando") ||
    m.includes("alagando") ||
    m.includes("jorrando") ||
    m.includes("vazando muito")
  ) {
    return {
      alertaRiscoCritico: true,
      instrucaoSegurancaImediata:
        "🚨 AÇÃO DE EMERGÊNCIA: Feche imediatamente o registro geral de água localizado no cavalete da calçada ou na entrada da residência para cessar o vazamento!",
      respostaBotWhatsApp: `Olá, ${clienteNome}! Identifiquei um chamado de *EMERGÊNCIA HIDRÁULICA*.\n\n⚠️ *AÇÃO IMEDIATA: Feche o registro geral no cavalete de água (próximo ao hidrômetro SAMAE) para interromper o fluxo.*\n\nEstamos acionando o encanador plantonista da Resolve Tangará. Por favor, envie uma foto ou vídeo curto do local afetado para levarmos as conexões corretas!`,
      categoriaSugerida: "hidraulica",
      urgenciaClassificada: "emergencia",
      sugestaoAgendamento: "Atendimento Emergencial Imediato",
    };
  }

  // 3. Atendimento Normal / Preventivo
  return {
    alertaRiscoCritico: false,
    respostaBotWhatsApp: `Olá, ${clienteNome}! Tudo bem? Sou o assistente de triagem inteligente da *Resolve Guimarães* 🛠️.\n\nCompreendi perfeitamente sua necessidade. Para gerarmos seu orçamento sem compromisso e alocarmos o técnico ideal em Tangará da Serra, você poderia nos informar:\n1. O seu bairro;\n2. Se possível, uma foto ou descrição rápida da avaria;\n3. Qual período você prefere para a visita (Manhã ou Tarde)?`,
    categoriaSugerida: m.includes("ar") ? "climatizacao" : m.includes("pint") ? "alvenaria_pintura" : "hidraulica",
    urgenciaClassificada: "normal",
    sugestaoAgendamento: "Visita Técnica Programada",
  };
}

// =============================================================================================================
// Registro das Rotas HTTP Fastify do Módulo Resolve IA
// =============================================================================================================

export interface DepsResolveIa extends DepsProtecao {
  ia?: IaOnda33;
}

const EQUIPE = ["portal.gerenciar", "acesso.gerenciar", "erp.catalogo.gravar"];

/**
 * Triagem da mensagem do cliente: alerta de segurança por regra fixa (sempre) + classificação e resposta pelo
 * Cérebro moderado. Usada pela tela da equipe e pela entrada do WhatsApp (resolve-whatsapp.ts).
 */
export async function triarComCerebro(
  ia: IaOnda33,
  e: { tenantId: string; empresaId: string },
  mensagemCliente: string,
) {
  const regra = triarMensagemClienteIa(mensagemCliente, "Cliente");
  const triagem = {
    alertaRiscoCritico: regra.alertaRiscoCritico,
    instrucaoSegurancaImediata: regra.instrucaoSegurancaImediata ?? null,
    categoria: regra.categoriaSugerida as string,
    urgencia: regra.urgenciaClassificada as string,
    resposta: regra.respostaBotWhatsApp,
    exigeAprovacaoHumana: false,
  };
  let motor = "regras (Cérebro não configurado)";
  const avisos: string[] = [];
  if (ia.executar) {
    try {
      const r = await ia.executar({
        tenantId: e.tenantId,
        empresaId: e.empresaId,
        tarefa: "atendimento_whatsapp",
        prompt: promptTriagem(mensagemCliente),
      });
      if (r.bloqueado) {
        motor = "Cérebro (moderação barrou)";
        avisos.push("A moderação barrou a análise do modelo; usei as regras seguras.");
        // Triagem sem mensagem de bloqueio ao cliente: preserva a resposta das regras e encaminha para a equipe.
        triagem.exigeAprovacaoHumana = true;
      } else {
        const t = lerTriagem(r.texto);
        if (t) {
          motor = "Cérebro (tarefa atendimento_whatsapp, moderada)";
          triagem.categoria = regra.alertaRiscoCritico ? triagem.categoria : t.categoria;
          triagem.urgencia = regra.alertaRiscoCritico ? "emergencia" : t.urgencia;
          triagem.resposta = regra.alertaRiscoCritico
            ? `${regra.instrucaoSegurancaImediata}\n\n${t.resposta}`
            : t.resposta;
          triagem.exigeAprovacaoHumana = r.exigeAprovacao === true;
        } else avisos.push("O modelo não devolveu uma triagem válida; usei as regras.");
      }
    } catch {
      avisos.push("Cérebro indisponível agora; usei as regras.");
    }
  }
  return { motor, iaReal: motor.startsWith("Cérebro"), triagem, avisos };
}

/**
 * Rotas de IA da Resolve. Todas exigem login de equipe. O orçamento e a triagem usam o Cérebro; preço, BDI e
 * alertas de segurança continuam em regra fixa (o modelo escolhe itens, não inventa valor).
 */
export function registrarRotasResolveIa(app: FastifyInstance, deps?: DepsResolveIa) {
  const rota = criarProtecao(deps);
  const ia: IaOnda33 = deps?.ia ?? {};

  // 1. Orçamento express: agora com o catálogo gravado, gravado e enviado pelo canal oficial (resolve-whatsapp.ts).

  // 2. Despacho por bairro e especialidade (técnicos de exemplo; o despacho real é em Resolve > Pedidos)
  app.post(
    "/api/erp/resolve/ia/despacho-geointeligente",
    rota(EQUIPE, async (_e, req, reply) => {
      const body = z
        .object({
          chamadoId: z.string().default(`CH-${Date.now()}`),
          bairroDestino: z.string().default("Centro"),
          categoriaServico: z
            .enum(["eletrica", "hidraulica", "climatizacao", "alvenaria_pintura", "serralheria"])
            .default("hidraulica"),
          urgencia: z.enum(["baixa", "normal", "alta", "emergencia"]).default("normal"),
        })
        .parse(req.body || {});
      return reply.send({
        ok: true,
        exemplo: true,
        aviso: "Simulação com técnicos de exemplo. O despacho real fica em Resolve > Pedidos.",
        despacho: despacharTecnicoGeointeligente(body),
      });
    }),
  );

  // 4. Triagem: alerta de segurança por regra fixa (sempre) + classificação e resposta pelo Cérebro moderado
  app.post(
    "/api/erp/resolve/ia/chat-diagnostico",
    rota(EQUIPE, async (e, req, reply) => {
      const body = z.object({ mensagemCliente: z.string().trim().min(2).max(2000) }).parse(req.body || {});
      const r = await triarComCerebro(ia, e, body.mensagemCliente);
      return reply.send({ ok: true, ...r });
    }),
  );
}
