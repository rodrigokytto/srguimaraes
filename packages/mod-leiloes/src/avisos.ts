import { z } from "zod";
import type { ResultadoEnvio } from "./rotina-mercado.ts";

/*
 * Configuração dos avisos à equipe feita pela própria plataforma (tela /plataforma/integracoes):
 * e-mails e WhatsApps da equipe, SMTP, servidor WAHA (com pareamento por QR code), regras de alertas
 * operacionais (Certificado A1, Índices de construção e Pedidos LGPD) e a chave geral de envio.
 * Chave do WAHA e senha do SMTP vão cifradas para o banco e nunca voltam para a tela.
 * Só números e e-mails da EQUIPE: o WAHA não fala com cliente (decisão de 23/10/2026, CLAUDE.md).
 */

const email = z.string().trim().toLowerCase().email().max(160);
const numero = z
  .string()
  .transform((s) => s.replace(/\D/g, ""))
  .refine((s) => /^\d{12,13}$/.test(s), "Use DDI + DDD + número, ex.: 5565999990000.");
/**
 * Endereço interno não pode ser destino: o servidor da plataforma faria a chamada de dentro da rede
 * (loopback, rede privada, link-local/metadados, CGNAT, nomes .local/.internal).
 */
export function enderecoInterno(host: string): boolean {
  let h = host.trim().toLowerCase();
  // Mesma normalização do cliente HTTP: "127.1", "2130706433" e "0x7f.1" viram 127.0.0.1.
  try {
    h = new URL(`http://${h.includes(":") && !h.startsWith("[") ? `[${h}]` : h}`).hostname;
  } catch {
    // Mantém o texto original; a validação abaixo segue conservadora.
  }
  h = h.replace(/^\[|\]$/g, "").replace(/\.$/, "");
  if (!h || h === "localhost" || h.endsWith(".localhost") || h.endsWith(".local") || h.endsWith(".internal"))
    return true;
  const v4 = h.match(/^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/);
  if (v4) {
    const [a, b] = [Number(v4[1]), Number(v4[2])];
    return (
      a === 0 ||
      a === 10 ||
      a === 127 ||
      (a === 100 && b >= 64 && b <= 127) ||
      (a === 169 && b === 254) ||
      (a === 172 && b >= 16 && b <= 31) ||
      (a === 192 && b === 168) ||
      a >= 224
    );
  }
  if (h.includes(":"))
    return h === "::" || h === "::1" || /^f[cd]/.test(h) || /^fe[89ab]/.test(h) || h.startsWith("::ffff:");
  return false;
}
const urlHttps = z
  .string()
  .trim()
  .url()
  .max(300)
  .refine((s) => {
    const u = new URL(s);
    return u.protocol === "https:" && !u.username && !u.password && !u.search && !u.hash;
  }, "Use o endereço HTTPS do servidor, sem usuário, senha ou parâmetros.")
  .refine((s) => !enderecoInterno(new URL(s).hostname), "Use um endereço público; rede interna não é aceita.");

export const regrasAlertasEquipe = z
  .object({
    certificadoA1: z
      .object({
        ativo: z.boolean().default(true),
        /** Quantos dias antes do vencimento real do certificado no cofre fiscal o alerta passa a ser disparado. */
        diasAntecedencia: z.number().int().min(1).max(90).default(30),
      })
      .default({ ativo: true, diasAntecedencia: 30 }),
    indicesConstrucao: z
      .object({
        ativo: z.boolean().default(true),
        /** Limiar absoluto de variação mensal (%) a partir do qual o alerta de índice (INCC/CUB-MT/SINAPI) é disparado. */
        limiarVariacaoPct: z.number().min(0.05).max(50).default(0.5),
      })
      .default({ ativo: true, limiarVariacaoPct: 0.5 }),
    pedidosLgpd: z
      .object({
        ativo: z.boolean().default(true),
        /** Dias restantes para o prazo legal (Art. 19, II) que geram alerta de acompanhamento (além do alerta no protocolo). */
        diasPrazoAlerta: z.number().int().min(1).max(15).default(15),
      })
      .default({ ativo: true, diasPrazoAlerta: 15 }),
  })
  .strict();

export type RegrasAlertasEquipe = z.output<typeof regrasAlertasEquipe>;

export const REGRAS_ALERTAS_PADRAO: RegrasAlertasEquipe = {
  certificadoA1: { ativo: true, diasAntecedencia: 30 },
  indicesConstrucao: { ativo: true, limiarVariacaoPct: 0.5 },
  pedidosLgpd: { ativo: true, diasPrazoAlerta: 15 },
};

export const entradaAvisos = z
  .object({
    emails: z.array(email).max(30),
    whatsapp: z.array(numero).max(30),
    smtp: z
      .object({
        host: z
          .string()
          .trim()
          .min(3)
          .max(160)
          .regex(/^[a-z0-9.-]+$/i)
          .refine((h) => !enderecoInterno(h), "Use um servidor SMTP público; rede interna não é aceita."),
        porta: z.number().int().min(1).max(65535).default(465),
        usuario: z.string().trim().min(3).max(160),
        remetente: email,
        /** Em branco: mantém a senha já guardada. */
        senha: z.string().min(1).max(300).optional(),
      })
      .nullable(),
    waha: z
      .object({
        url: urlHttps,
        sessao: z
          .string()
          .trim()
          .regex(/^[A-Za-z0-9_-]{1,60}$/)
          .default("default"),
        /** Em branco: mantém a chave já guardada. */
        chave: z.string().min(1).max(300).optional(),
      })
      .nullable(),
    regrasAlertas: regrasAlertasEquipe.optional(),
  })
  .strict();
export type EntradaAvisos = z.input<typeof entradaAvisos>;
export type EntradaAvisosValida = z.output<typeof entradaAvisos>;

export interface VisaoAvisos {
  /** De onde vem a configuração em uso: tela da plataforma, variáveis do serviço ou nenhuma. */
  origem: "plataforma" | "ambiente" | "vazia";
  ligado: boolean;
  emails: string[];
  whatsapp: string[];
  smtp: { host: string; porta: number; usuario: string; remetente: string; senhaGuardada: boolean } | null;
  /** doServidor: endereço e chave vêm do serviço (Secret Manager), já prontos para parear. */
  waha: { url: string; sessao: string; chaveGuardada: boolean; doServidor: boolean } | null;
  canaisProntos: ("email" | "whatsapp")[];
  cofreDisponivel: boolean;
  regrasAlertas: RegrasAlertasEquipe;
  atualizadoEm: string | null;
  atualizadoPor: string | null;
}

export type AcaoWaha = "status" | "iniciar" | "qr" | "codigo";
export interface RespostaWaha {
  status: string;
  /** Número do aparelho pareado (o da empresa), quando conectado. */
  conectadoComo: string | null;
  /** QR code em data URL (status SCAN_QR_CODE). */
  qr: string | null;
  /** Código de pareamento por número, alternativa ao QR. */
  codigo: string | null;
  detalhe: string | null;
}

export type CategoriaAlertaEquipe = "certificado_a1" | "indices_construcao" | "pedido_lgpd";
export type SeveridadeAlertaEquipe = "critica" | "alta" | "preventiva";
export type StatusEntregaAlertaEquipe = "entregue" | "falhou" | "desligado" | "sem_canal";

export interface AlertaEquipeRegistrado {
  id: string;
  chave: string;
  categoria: CategoriaAlertaEquipe;
  severidade: SeveridadeAlertaEquipe;
  titulo: string;
  resumo: string;
  /** Destinatários da equipe (mascarados para exibição) para os quais o envio foi direcionado. */
  destinatarios: string[];
  /** Status da entrega no WAHA: "entregue" somente quando o servidor WAHA confirma HTTP 2xx. */
  statusEntrega: StatusEntregaAlertaEquipe;
  detalheEntrega: string;
  criadoEm: string;
  entregueEm: string | null;
}

export interface DiagnosticoFontesAlertasEquipe {
  certificadoA1: {
    situacao: "ausente" | "vencido" | "vencendo" | "valido";
    origem: "plataforma" | "ambiente" | null;
    titular: string | null;
    emissor: string | null;
    validoAte: string | null;
    diasParaVencer: number | null;
    dentroDaJanela: boolean;
  };
  indicesConstrucao: {
    incc: {
      referencia: string;
      variacaoMensalPct: number;
      acumulado12mPct: number;
      fonte: string;
      atualizadoEm: string;
    } | null;
    cubMt: {
      referencia: string;
      padraoR1NormalM2: number;
      padraoR1AltoM2: number;
      variacaoMensalPct: number;
      fonte: string;
      atualizadoEm: string;
    } | null;
    sinapi: {
      referencia: string;
      custoMedioM2Mt: number;
      variacaoMensalPct: number | null;
      desoneracao: string;
      fonte: string;
      atualizadoEm: string;
    } | null;
  };
  pedidosLgpd: {
    totalGravados: number;
    emAnalise: number;
    protocolosEmAnalise: {
      protocolo: string;
      tipoDireito: string;
      artigoLgpd: string;
      dataSolicitacao: string;
      prazoLegalDias: number;
    }[];
  };
}

export interface ResultadoAvaliacaoAlertasEquipe {
  avaliadoEm: string;
  fontes: DiagnosticoFontesAlertasEquipe;
  disparados: AlertaEquipeRegistrado[];
  ultimosAlertas: AlertaEquipeRegistrado[];
}

/** Porta implementada pela API (cofre, banco, SMTP e WAHA ficam fora do módulo). */
export interface ServicoAvisos {
  consultar(tenant: string, empresa: string): Promise<VisaoAvisos>;
  salvar(tenant: string, empresa: string, e: EntradaAvisosValida, ator: string): Promise<VisaoAvisos>;
  ligar(tenant: string, empresa: string, ligado: boolean, ator: string): Promise<VisaoAvisos>;
  testar(tenant: string, empresa: string, ator: string): Promise<ResultadoEnvio[]>;
  waha(tenant: string, empresa: string, acao: AcaoWaha, numero?: string): Promise<RespostaWaha>;
  ultimosAlertas(
    tenant: string,
    empresa: string,
    limite?: number,
  ): Promise<{
    ligado: boolean;
    canaisProntos: ("email" | "whatsapp")[];
    regras: RegrasAlertasEquipe;
    itens: AlertaEquipeRegistrado[];
  }>;
  avaliarAlertas(tenant: string, empresa: string, ator: string): Promise<ResultadoAvaliacaoAlertasEquipe>;
}
