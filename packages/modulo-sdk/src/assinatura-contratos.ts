import type { ContextoPlataforma } from "./trpc.ts";

/**
 * Assinatura de contratos e minutas de outros módulos (Construtora, Compras) pelo módulo Documentos.
 * O PDF final recebe o selo do certificado ICP-Brasil A1 da empresa (PAdES, CAdES destacado) quando ele está
 * configurado, e o carimbo de tempo da ACT quando a autoridade está contratada. Sem certificado, o envelope
 * continua válido como assinatura eletrônica avançada, e a situação diz isso.
 */
export const NOME_SERVICO_ASSINATURA_CONTRATOS = "documentos.assinatura-contratos";

export interface SituacaoSeloIcp {
  /** Há certificado A1 utilizável (enviado pela plataforma ou do ambiente). */
  certificadoConfigurado: boolean;
  origem: "plataforma" | "ambiente" | null;
  titular: string | null;
  emissor: string | null;
  validoAte: string | null;
  diasParaVencer: number | null;
  situacao: "ausente" | "valido" | "vencendo" | "vencido";
  /** Cadeia conferida contra as raízes ICP-Brasil fixadas no código. */
  cadeiaIcpBrasilVerificada: boolean;
  /** Autoridade de carimbo do tempo (ACT) configurada para carimbar o PDF final. */
  carimboTempoConfigurado: boolean;
  /** Assinatura eletrônica (envelopes) ligada no servidor. */
  assinaturaDisponivel: boolean;
}

export interface SignatarioContrato {
  nome: string;
  cpf: string;
  papel: string;
  canal: "email" | "presencial";
  email?: string | null;
}

export interface ResumoAssinaturaContrato {
  id: string;
  codigo: string;
  estado: string;
  pdfPronto: boolean;
  sha256Final: string | null;
  seloIcp: { titular: string; emissor: string; validoAte: string } | null;
  carimboTempoEm: string | null;
  urlVerificacao: string;
  signatarios: { nome: string; papel: string; estado: string; assinadoEm: string | null }[];
}

export interface ServicoAssinaturaContratos {
  situacao(ctx: ContextoPlataforma): Promise<SituacaoSeloIcp>;
  /** Cria o envelope a partir do texto produzido pelo servidor do módulo chamador. Links voltam uma única vez. */
  criar(
    ctx: ContextoPlataforma,
    entrada: {
      titulo: string;
      texto: string;
      empresaNome?: string;
      prazoDias?: number;
      signatarios: SignatarioContrato[];
    },
  ): Promise<{ id: string; codigo: string; links: { nome: string; link: string }[]; urlVerificacao: string }>;
  consultar(ctx: ContextoPlataforma, id: string): Promise<ResumoAssinaturaContrato>;
  /** Pede o carimbo da ACT para um PDF final já selado. */
  carimbar(ctx: ContextoPlataforma, id: string): Promise<ResumoAssinaturaContrato>;
}
