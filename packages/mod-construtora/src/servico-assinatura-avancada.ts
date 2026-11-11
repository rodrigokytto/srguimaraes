import { createHash, randomUUID } from "node:crypto";
import { RegistrosMemoria, type RepositorioRegistros } from "@plataforma/db";
import { z } from "zod";
import { executarCarimboTempoIcpServidor, type ResultadoCarimboTempoIcp } from "./carimbo-tempo-icp.ts";
import { normalizarTenantUuid } from "./repositorio-helper.ts";

function validarCpfMod11(cpf: string): boolean {
  const d = cpf.replace(/\D/g, "");
  if (d.length !== 11 || /^(\d)\1{10}$/.test(d)) return false;
  const calc = (base: string, pesoInicial: number) => {
    let s = 0;
    for (let i = 0; i < base.length; i++) s += Number(base[i]) * (pesoInicial - i);
    const r = (s * 10) % 11;
    return r === 10 ? 0 : r;
  };
  return calc(d.slice(0, 9), 10) === Number(d[9]) && calc(d.slice(0, 10), 11) === Number(d[10]);
}

function validarCnpjMod11(cnpj: string): boolean {
  const d = cnpj.replace(/\D/g, "");
  if (d.length !== 14 || /^(\d)\1{13}$/.test(d)) return false;
  const calc = (base: string, pesos: number[]) => {
    let s = 0;
    for (let i = 0; i < base.length; i++) s += Number(base[i]) * (pesos[i] ?? 0);
    const r = s % 11;
    return r < 2 ? 0 : 11 - r;
  };
  const d1 = calc(d.slice(0, 12), [5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2]);
  const d2 = calc(d.slice(0, 13), [6, 5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2]);
  return d1 === Number(d[12]) && d2 === Number(d[13]);
}

export const entradaAssinarAvancada = z.object({
  numeroContrato: z.string().trim().min(3),
  tituloContrato: z.string().trim().min(5),
  conteudoMinuta: z.string().trim().min(20),
  signatarioNome: z.string().trim().min(3),
  signatarioDocumento: z.string().trim().min(11), // CPF ou CNPJ
  signatarioEmail: z.string().trim().email(),
  signatarioCargo: z.string().trim().optional(),
  /** Testemunhas informadas por quem assina. Nenhuma é incluída automaticamente. */
  testemunhas: z
    .array(
      z.object({
        nome: z.string().trim().min(3),
        documento: z.string().trim().min(5),
        cargo: z.string().trim().optional(),
      }),
    )
    .max(4)
    .default([]),
  ipOrigem: z.string().trim().optional(),
  userAgent: z.string().trim().optional(),
  envelopeCodigoPublico: z.string().trim().optional(),
  sha256PdfFinal: z.string().trim().optional(),
});
export type EntradaAssinarAvancada = z.input<typeof entradaAssinarAvancada>;

export interface RegistroAssinaturaAvancada {
  envelopeId: string;
  numeroContrato: string;
  tituloContrato: string;
  hashSha256Minuta: string;
  dataHoraCarimboServidorIso: string;
  dataHoraFormatadaPtBr: string;
  tipoAssinatura: "Assinatura Eletrônica Avançada (Lei Federal nº 14.063/2020, Art. 4º, II)";
  fundamentacaoLegal: string;
  status: "assinado";
  carimboIcp?: ResultadoCarimboTempoIcp;
  signatario: {
    nome: string;
    documento: string;
    email: string;
    cargo: string | null;
    ipOrigem: string | null;
    userAgent: string | null;
    metodoAutenticacao: string;
    status: "assinado";
    hashAssinaturaIndividual: string;
  };
  /** Só as testemunhas informadas na assinatura; ficam "indicada" até assinarem elas mesmas. */
  testemunhas: Array<{
    nome: string;
    documento: string;
    cargo: string | null;
    status: "indicada";
  }>;
  trilhaAuditoria: {
    eventoOrigem: string;
    ambienteServidor: string;
    carimboTempoEpochMs: number;
    integridadeValidada: boolean;
    autoridadeCarimboTempo: string | null;
    tokenCarimboTempoBase64?: string;
    assinaturaDigitalCmsBase64?: string;
  };
}

export class ServicoAssinaturaAvancada {
  private static repo: RepositorioRegistros = new RegistrosMemoria();

  public static configurarRepositorio(repo: RepositorioRegistros | null) {
    if (repo) {
      ServicoAssinaturaAvancada.repo = repo;
    }
  }

  /**
   * Assina digitalmente uma minuta com Assinatura Eletrônica Avançada gravada no servidor
   * conforme a Lei Federal nº 14.063/2020, Art. 4º, Inciso II.
   */
  public static async assinar(
    tenantId: string,
    usuarioId: string,
    entrada: EntradaAssinarAvancada,
  ): Promise<RegistroAssinaturaAvancada> {
    const docDigitos = entrada.signatarioDocumento.replace(/\D/g, "");
    const docValido =
      docDigitos.length === 11
        ? validarCpfMod11(docDigitos)
        : docDigitos.length === 14
          ? validarCnpjMod11(docDigitos)
          : false;
    if (!docValido) {
      throw new Error(
        `Documento do signatário inválido (falha no dígito verificador Módulo 11): ${entrada.signatarioDocumento}`,
      );
    }
    const agora = new Date();
    const dataHoraIso = agora.toISOString();
    const dataHoraPtBr = agora.toLocaleString("pt-BR", { timeZone: "America/Cuiaba" });
    const epochMs = agora.getTime();

    // 1. Cálculo real de Hash SHA-256 do conteúdo da minuta
    const hashMinuta =
      entrada.sha256PdfFinal || createHash("sha256").update(entrada.conteudoMinuta, "utf-8").digest("hex");

    // 2. Geração de Envelope ID dinâmico e rastreável
    const envelopeId = entrada.envelopeCodigoPublico || `NC-ENV-${epochMs}-${randomUUID().slice(0, 8).toUpperCase()}`;

    // 3. Hash individual da assinatura associando signatário, documento, carimbo e hash da minuta
    const hashIndividual = createHash("sha256")
      .update(`${entrada.signatarioDocumento}:${entrada.numeroContrato}:${dataHoraIso}:${hashMinuta}:${usuarioId}`)
      .digest("hex");

    const ip = entrada.ipOrigem || null;
    const ua = entrada.userAgent || null;

    const carimboIcp = executarCarimboTempoIcpServidor(hashMinuta, {
      envelopeId,
      numeroContrato: entrada.numeroContrato,
      signatarioDocumento: entrada.signatarioDocumento,
    });

    const registro: RegistroAssinaturaAvancada = {
      envelopeId,
      numeroContrato: entrada.numeroContrato,
      tituloContrato: entrada.tituloContrato,
      hashSha256Minuta: hashMinuta,
      dataHoraCarimboServidorIso: carimboIcp.registradoEmUtc,
      dataHoraFormatadaPtBr: `${dataHoraPtBr} (Horário de Cuiabá/MT)`,
      tipoAssinatura: "Assinatura Eletrônica Avançada (Lei Federal nº 14.063/2020, Art. 4º, II)",
      fundamentacaoLegal:
        "Lei Federal nº 14.063/2020, Art. 4º, Inciso II e Art. 10 da MP nº 2.200-2/2001 (associação biunívoca, autoria, integridade e irretratabilidade em meio eletrônico)",
      status: "assinado",
      carimboIcp,
      signatario: {
        nome: entrada.signatarioNome,
        documento: entrada.signatarioDocumento,
        email: entrada.signatarioEmail,
        cargo: entrada.signatarioCargo || null,
        ipOrigem: ip,
        userAgent: ua,
        metodoAutenticacao: `Sessão autenticada na plataforma (usuário ${usuarioId})`,
        status: "assinado",
        hashAssinaturaIndividual: hashIndividual,
      },
      testemunhas: (entrada.testemunhas ?? []).map((t) => ({
        nome: t.nome,
        documento: t.documento,
        cargo: t.cargo || null,
        status: "indicada" as const,
      })),
      trilhaAuditoria: {
        eventoOrigem: "construtora.contratos.assinatura_avancada_servidor",
        ambienteServidor: process.env.K_SERVICE
          ? `Cloud Run ${process.env.K_SERVICE} (${process.env.K_REVISION ?? "revisão não informada"})`
          : "Processo local",
        carimboTempoEpochMs: epochMs,
        integridadeValidada: carimboIcp.assinadoDigitalmente ? carimboIcp.verificacaoValida === true : false,
        autoridadeCarimboTempo: carimboIcp.autoridadeCarimboTempo,
        tokenCarimboTempoBase64: carimboIcp.tokenCarimboTempoDerBase64,
        assinaturaDigitalCmsBase64: carimboIcp.assinaturaDigitalCmsBase64,
      },
    };

    const tUuid = normalizarTenantUuid(tenantId || "tenant-casanova");
    await ServicoAssinaturaAvancada.repo.transacao(tUuid, async (tx) => {
      await tx.salvar("assinatura_envelope", envelopeId, null, registro);
    });
    return registro;
  }

  /**
   * Consulta um envelope assinado pelo ID público
   */
  public static async consultarEnvelope(
    envelopeId: string,
    tenantId = "tenant-casanova",
  ): Promise<RegistroAssinaturaAvancada | null> {
    const tUuid = normalizarTenantUuid(tenantId);
    return ServicoAssinaturaAvancada.repo.transacao(tUuid, async (tx) =>
      tx.obter<RegistroAssinaturaAvancada>("assinatura_envelope", envelopeId),
    );
  }
}
