import { z } from "zod";
import { calcularHashSha256Canonico } from "./hash-canonico.ts";

/**
 * Módulo de App de Campo e Inspeções da Construtora (Offline-First / PBQP-H)
 * Casa Nova Engenharia & Construção
 *
 * Funcionalidades de canteiro:
 * - Ficha de Verificação de Serviços (FVS) e Materiais (FVM) segundo PBQP-H SiAC;
 * - Medição física de campo por etapa da EAP com cálculo percentual e fotos georreferenciadas;
 * - Registro de ocorrências/não-conformidades com prazos e responsáveis;
 * - Registros do app de campo offline (FVS e não conformidades) assinados no aparelho: nome, data e
 *   SHA-256 do conteúdo canônico, conferido de novo no servidor antes de gravar.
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

// ---------- Registros do app de campo offline (assinados no aparelho) ----------

const textoCampo = (max: number) => z.string().trim().min(1).max(max);
const instante = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(:\d{2}(\.\d{1,3})?)?(Z|[+-]\d{2}:\d{2})$/, "Data e hora ISO.");

export const AssinaturaCampoSchema = z.object({
  nome: textoCampo(120),
  /** CREA/CFT ou função; opcional. Nunca CPF. */
  registro: z.string().trim().max(60).nullable().default(null),
  assinadoEm: instante,
  sha256: z.string().regex(/^[0-9a-f]{64}$/, "SHA-256 em hexadecimal."),
});

export const FvsCampoSchema = z.object({
  id: z.string().uuid(),
  obraId: textoCampo(80),
  servico: textoCampo(160),
  local: textoCampo(160),
  itens: z
    .array(
      z.object({
        descricao: textoCampo(300),
        criterio: z.string().trim().max(300).default(""),
        resultado: z.enum(["conforme", "nao_conforme", "nao_se_aplica"]),
        observacao: z.string().trim().max(500).default(""),
      }),
    )
    .min(1)
    .max(60),
  observacoes: z.string().trim().max(2000).default(""),
  inspecionadoEm: instante,
});

export const NaoConformidadeCampoSchema = z.object({
  id: z.string().uuid(),
  obraId: textoCampo(80),
  fvsId: z.string().uuid().nullable().default(null),
  titulo: textoCampo(160),
  descricao: z.string().trim().max(2000).default(""),
  gravidade: z.enum(["baixa", "media", "alta", "critica"]),
  local: textoCampo(160),
  acaoCorretiva: z.string().trim().max(1000).default(""),
  prazo: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/)
    .nullable()
    .default(null),
  registradaEm: instante,
});

export const RegistroCampoSchema = z.discriminatedUnion("tipo", [
  z.object({ tipo: z.literal("fvs"), conteudo: FvsCampoSchema, assinatura: AssinaturaCampoSchema }),
  z.object({
    tipo: z.literal("nao_conformidade"),
    conteudo: NaoConformidadeCampoSchema,
    assinatura: AssinaturaCampoSchema,
  }),
]);
export type RegistroCampo = z.infer<typeof RegistroCampoSchema>;

/**
 * SHA-256 do que foi assinado: tipo, conteúdo e assinante (nome, registro e data), em JSON canônico
 * (chaves ordenadas). O aparelho calcula o mesmo valor com a Web Crypto antes de guardar na fila.
 */
export function hashRegistroCampo(
  r: Pick<RegistroCampo, "tipo" | "conteudo"> & {
    assinatura: { nome: string; registro: string | null; assinadoEm: string };
  },
) {
  return calcularHashSha256Canonico({
    tipo: r.tipo,
    conteudo: r.conteudo,
    assinatura: { nome: r.assinatura.nome, registro: r.assinatura.registro, assinadoEm: r.assinatura.assinadoEm },
  });
}

/** Confere a assinatura do aparelho; para FVS, devolve também o status PBQP-H calculado dos itens. */
export function conferirRegistroCampo(r: RegistroCampo) {
  const sha256 = hashRegistroCampo(r);
  const statusFvs =
    r.tipo === "fvs"
      ? avaliarConformidadeFvs(
          r.conteudo.itens.map((i, n) => ({
            id: String(n + 1),
            descricao: i.descricao,
            criterioAceitacao: i.criterio,
            resultado: i.resultado,
          })),
        )
      : null;
  return { valido: sha256 === r.assinatura.sha256, sha256, statusFvs };
}
