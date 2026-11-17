import { z } from "zod";

/**
 * Módulo do Portal do Cliente da Obra e Assistência Técnica Pós-Entrega
 * Casa Nova Engenharia & Construção
 *
 * Funcionalidades:
 * - Timeline interativa com porcentagem de avanço físico por disciplina;
 * - Galeria de fotos e relatórios mensais de evolução da obra;
 * - Extrato financeiro do cliente da planta (parcelas, reajustes INCC e 2ª via);
 * - Módulo de Assistência Técnica Pós-Entrega conforme NBR 15575 (Edificações Habitacionais - Desempenho):
 *   - Abertura de chamado de assistência com envio de fotos;
 *   - Classificação do prazo de garantia legal e contratual;
 *   - Agendamento e parecer de vistoria técnica.
 */

export const DisciplinaAvancoObraSchema = z.object({
  id: z.string(),
  nome: z.string(), // "Fundação", "Estrutura", "Alvenaria", "Instalações", "Acabamentos"
  percentualConcluido: z.number().min(0).max(100),
  pesoNoGeral: z.number().positive(),
  status: z.enum(["nao_iniciado", "em_andamento", "concluido"]),
  previsaoTermino: z.string().optional(),
});
export type DisciplinaAvancoObra = z.infer<typeof DisciplinaAvancoObraSchema>;

export const ChamadoAssistenciaTecnicaSchema = z.object({
  id: z.string(),
  protocolo: z.string(), // Ex: "AST-2026-0042"
  unidadeId: z.string(),
  unidadeDescricao: z.string(),
  clienteNome: z.string(),
  clienteTelefone: z.string(),
  dataAbertura: z.string(),
  tipoPatologia: z.enum([
    "infiltracao_umidade",
    "fissura_trinca",
    "eletrica_curto",
    "hidraulica_vazamento",
    "revestimento_descolamento",
    "esquadria_fechamento",
    "outros",
  ]),
  descricaoProblema: z.string(),
  fotosUrls: z.array(z.string()),
  prazoGarantiaNbr15575Meses: z.number(),
  dentroDaGarantia: z.boolean(),
  status: z.enum(["aberto", "vistoria_agendada", "em_reparo", "concluido_com_termo", "improcedente"]),
  dataVistoriaAgendada: z.string().optional(),
  engenheiroResponsavel: z.string().optional(),
  parecerTecnico: z.string().optional(),
});
export type ChamadoAssistenciaTecnica = z.infer<typeof ChamadoAssistenciaTecnicaSchema>;

/**
 * Prazos de garantia NBR 15575 / Código Civil (Artigo 618)
 */
export const PRAZOS_GARANTIA_NBR15575: Record<string, { meses: number; descricao: string }> = {
  infiltracao_umidade: { meses: 60, descricao: "Impermeabilização e estanqueidade (5 anos)" },
  fissura_trinca: { meses: 60, descricao: "Estrutura e solidez da edificação (5 anos)" },
  revestimento_descolamento: { meses: 36, descricao: "Aderência de revestimentos cerâmicos e azulejos (3 anos)" },
  hidraulica_vazamento: { meses: 36, descricao: "Instalações hidrossanitárias embutidas (3 anos)" },
  eletrica_curto: { meses: 36, descricao: "Instalações elétricas embutidas (3 anos)" },
  esquadria_fechamento: { meses: 12, descricao: "Fechaduras, dobradiças e vedação de esquadrias (1 ano)" },
  outros: { meses: 12, descricao: "Itens gerais de acabamento (1 ano)" },
};

/**
 * Calcula o avanço físico global da obra a partir das disciplinas
 */
export function calcularAvancoGlobalObra(disciplinas: DisciplinaAvancoObra[]): number {
  if (disciplinas.length === 0) return 0;

  let somaPonderada = 0;
  let somaPesos = 0;

  for (const d of disciplinas) {
    somaPonderada += d.percentualConcluido * d.pesoNoGeral;
    somaPesos += d.pesoNoGeral;
  }

  return Number((somaPonderada / (somaPesos || 1)).toFixed(1));
}

/**
 * Registra novo chamado de assistência técnica com validação do prazo de garantia
 */
export function abrirChamadoAssistenciaTecnica(params: {
  unidadeId: string;
  unidadeDescricao: string;
  clienteNome: string;
  clienteTelefone: string;
  tipoPatologia: ChamadoAssistenciaTecnica["tipoPatologia"];
  descricaoProblema: string;
  fotosUrls: string[];
  dataEntregaChaves: string; // AAAA-MM-DD
  dataAberturaChamado?: string; // AAAA-MM-DD
}): ChamadoAssistenciaTecnica {
  const dataAbertura = params.dataAberturaChamado || new Date().toISOString().split("T")[0]!;
  const entrega = new Date(params.dataEntregaChaves);
  const abertura = new Date(dataAbertura);

  // Calcula meses decorridos desde a entrega das chaves
  const mesesDecorridos =
    (abertura.getFullYear() - entrega.getFullYear()) * 12 + (abertura.getMonth() - entrega.getMonth());

  const regraGarantia = PRAZOS_GARANTIA_NBR15575[params.tipoPatologia] || {
    meses: 12,
    descricao: "Garantia padrão 1 ano",
  };
  const dentroDaGarantia = mesesDecorridos <= regraGarantia.meses;

  const protocolo = `AST-${new Date().getFullYear()}-${Math.floor(1000 + Math.random() * 9000)}`;

  return {
    id: `ast-${Date.now()}`,
    protocolo,
    unidadeId: params.unidadeId,
    unidadeDescricao: params.unidadeDescricao,
    clienteNome: params.clienteNome,
    clienteTelefone: params.clienteTelefone,
    dataAbertura,
    tipoPatologia: params.tipoPatologia,
    descricaoProblema: params.descricaoProblema,
    fotosUrls: params.fotosUrls,
    prazoGarantiaNbr15575Meses: regraGarantia.meses,
    dentroDaGarantia,
    status: dentroDaGarantia ? "aberto" : "improcedente",
    parecerTecnico: dentroDaGarantia
      ? "Chamado recebido dentro da garantia NBR 15575. Agendando vistoria técnica presencial."
      : `Chamado improcedente: prazo de garantia de ${regraGarantia.meses} meses expirou (${mesesDecorridos} meses decorridos da entrega).`,
  };
}
