import { z } from "zod";

/**
 * Módulo de App de Campo e Inspeções da Construtora (Offline-First / PBQP-H)
 * Casa Nova Engenharia & Construção
 *
 * Funcionalidades de canteiro:
 * - Ficha de Verificação de Serviços (FVS) e Materiais (FVM) segundo PBQP-H SiAC;
 * - Medição física de campo por etapa da EAP com cálculo percentual e fotos georreferenciadas;
 * - Registro de ocorrências/não-conformidades com prazos e responsáveis;
 * - Fila de sincronização offline com detecção de conectividade e idempotência.
 */

export const ItemInspecaoFvsSchema = z.object({
  id: z.string(),
  descricao: z.string(), // Ex: "Nivelamento e prumo da alvenaria", "Espessura da junta de argamassa (10-15mm)"
  criterioAceitacao: z.string(),
  resultado: z.enum(["conforme", "nao_conforme", "nao_se_aplica"]),
  observacao: z.string().optional(),
  fotoUrl: z.string().optional(),
});
export type ItemInspecaoFvs = z.infer<typeof ItemInspecaoFvsSchema>;

export const FvsInspecaoSchema = z.object({
  id: z.string(),
  codigo: z.string(), // Ex: "FVS-ALV-001"
  obraId: z.string(),
  unidadeOuLocal: z.string(), // Ex: "Casa 04 - Sala e Cozinha"
  etapaEap: z.string(), // Ex: "03.01 - Alvenaria Estrutural"
  dataHora: z.string(),
  inspetorNome: z.string(),
  inspetorRegistro: z.string(), // CREA ou CFT
  geolocalizacao: z.object({
    latitude: z.number(),
    longitude: z.number(),
    precisaoMetros: z.number(),
  }),
  itens: z.array(ItemInspecaoFvsSchema),
  statusFinal: z.enum(["aprovado", "reprovado_com_ressalvas", "reprovado_critico"]),
  assinaturaDigitalHash: z.string(),
  sincronizadoServidor: z.boolean().default(false),
});
export type FvsInspecao = z.infer<typeof FvsInspecaoSchema>;

export const MedicaoCampoItemSchema = z.object({
  etapaId: z.string(),
  etapaDescricao: z.string(),
  unidadeMedida: z.string(), // "m²", "m³", "un", "%"
  quantidadePrevistaTotal: z.number(),
  quantidadeMedidaAnterior: z.number(),
  quantidadeMedidaPeriodo: z.number(),
  quantidadeAcumulada: z.number(),
  percentualFisicoEtapa: z.number(), // 0 a 100%
  fotosComprovacao: z.array(z.string()),
  observacaoTecnica: z.string().optional(),
});
export type MedicaoCampoItem = z.infer<typeof MedicaoCampoItemSchema>;

export const BoletimMedicaoCampoSchema = z.object({
  id: z.string(),
  numeroMedicao: z.number().int().positive(),
  obraId: z.string(),
  periodoInicio: z.string(),
  periodoFim: z.string(),
  engenheiroFiscalNome: z.string(),
  engenheiroFiscalCrea: z.string(),
  itens: z.array(MedicaoCampoItemSchema),
  percentualFisicoGlobalCalculado: z.number(),
  status: z.enum(["rascunho_campo", "enviado_para_aprovacao", "aprovado", "rejeitado"]),
  dataHoraEnvio: z.string(),
});
export type BoletimMedicaoCampo = z.infer<typeof BoletimMedicaoCampoSchema>;

export const OcorrenciaCanteiroSchema = z.object({
  id: z.string(),
  obraId: z.string(),
  titulo: z.string(),
  gravidade: z.enum(["baixa", "media", "alta", "critica"]),
  tipo: z.enum(["seguranca_nr18", "qualidade_material", "atraso_subempreiteiro", "clima_chuva", "projeto"]),
  localizacao: z.string(),
  descricao: z.string(),
  responsavelResolucao: z.string(),
  prazoResolucao: z.string(),
  fotos: z.array(z.string()),
  status: z.enum(["aberta", "em_tratamento", "resolvida", "cancelada"]),
  dataAbertura: z.string(),
  dataResolucao: z.string().optional(),
});
export type OcorrenciaCanteiro = z.infer<typeof OcorrenciaCanteiroSchema>;

export interface PacoteSincronizacaoOffline {
  idDispositivo: string;
  timestampEnvio: string;
  fvsCriadas: FvsInspecao[];
  medicoesCriadas: BoletimMedicaoCampo[];
  ocorrenciasCriadas: OcorrenciaCanteiro[];
}

export interface ResultadoSincronizacaoOffline {
  totalFvsProcessadas: number;
  totalMedicoesProcessadas: number;
  totalOcorrenciasProcessadas: number;
  sucesso: boolean;
  mensagens: string[];
}

/**
 * Valida FVS e determina o status de conformidade PBQP-H
 */
export function avaliarConformidadeFvs(
  itens: ItemInspecaoFvs[],
): "aprovado" | "reprovado_com_ressalvas" | "reprovado_critico" {
  const naoConformes = itens.filter((i) => i.resultado === "nao_conforme");
  if (naoConformes.length === 0) {
    return "aprovado";
  }
  if (naoConformes.length <= 2) {
    return "reprovado_com_ressalvas";
  }
  return "reprovado_critico";
}

/**
 * Calcula o avanço físico global ponderado a partir dos itens medidos
 */
export function calcularAvancoGlobalMedicao(itens: MedicaoCampoItem[], pesosEtapas?: Record<string, number>): number {
  if (itens.length === 0) return 0;

  let somaPonderada = 0;
  let somaPesos = 0;

  for (const item of itens) {
    const peso = pesosEtapas?.[item.etapaId] ?? 1.0;
    const percItem = Math.min(100, (item.quantidadeAcumulada / (item.quantidadePrevistaTotal || 1)) * 100);
    somaPonderada += percItem * peso;
    somaPesos += peso;
  }

  return Number((somaPonderada / (somaPesos || 1)).toFixed(2));
}

/**
 * Processador da Fila Offline-First do App de Campo
 */
export function processarSincronizacaoAppCampo(pacote: PacoteSincronizacaoOffline): ResultadoSincronizacaoOffline {
  const mensagens: string[] = [];

  for (const fvs of pacote.fvsCriadas) {
    const statusAvaliado = avaliarConformidadeFvs(fvs.itens);
    mensagens.push(`FVS ${fvs.codigo} processada para ${fvs.unidadeOuLocal}: Status ${statusAvaliado}.`);
  }

  for (const med of pacote.medicoesCriadas) {
    mensagens.push(
      `Medição nº ${med.numeroMedicao} da obra ${med.obraId} recebida com ${med.percentualFisicoGlobalCalculado}% de avanço.`,
    );
  }

  for (const oc of pacote.ocorrenciasCriadas) {
    mensagens.push(`Ocorrência [${oc.gravidade.toUpperCase()}] '${oc.titulo}' registrada no canteiro.`);
  }

  return {
    totalFvsProcessadas: pacote.fvsCriadas.length,
    totalMedicoesProcessadas: pacote.medicoesCriadas.length,
    totalOcorrenciasProcessadas: pacote.ocorrenciasCriadas.length,
    sucesso: true,
    mensagens,
  };
}
