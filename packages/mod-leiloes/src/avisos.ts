import { z } from "zod";
import type { ResultadoEnvio } from "./rotina-mercado.ts";

/*
 * Configuração dos avisos à equipe feita pela própria plataforma (tela /plataforma/mercado):
 * e-mails e WhatsApps da equipe, SMTP, servidor WAHA (com pareamento por QR code) e a chave geral de envio.
 * Chave do WAHA e senha do SMTP vão cifradas para o banco e nunca voltam para a tela.
 * Só números e e-mails da EQUIPE: o WAHA não fala com cliente (decisão de 23/10/2026, CLAUDE.md).
 */

const email = z.string().trim().toLowerCase().email().max(160);
const numero = z
  .string()
  .transform((s) => s.replace(/\D/g, ""))
  .refine((s) => /^\d{12,13}$/.test(s), "Use DDI + DDD + número, ex.: 5565999990000.");
const urlHttps = z
  .string()
  .trim()
  .url()
  .max(300)
  .refine((s) => {
    const u = new URL(s);
    return u.protocol === "https:" && !u.username && !u.password && !u.search && !u.hash;
  }, "Use o endereço HTTPS do servidor, sem usuário, senha ou parâmetros.");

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
          .regex(/^[a-z0-9.-]+$/i),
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

/** Porta implementada pela API (cofre, banco, SMTP e WAHA ficam fora do módulo). */
export interface ServicoAvisos {
  consultar(tenant: string, empresa: string): Promise<VisaoAvisos>;
  salvar(tenant: string, empresa: string, e: EntradaAvisosValida, ator: string): Promise<VisaoAvisos>;
  ligar(tenant: string, empresa: string, ligado: boolean, ator: string): Promise<VisaoAvisos>;
  testar(tenant: string, empresa: string, ator: string): Promise<ResultadoEnvio[]>;
  waha(tenant: string, empresa: string, acao: AcaoWaha, numero?: string): Promise<RespostaWaha>;
}
