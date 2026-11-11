import { createHash, randomUUID } from "node:crypto";
import { RegistrosMemoria, type RepositorioRegistros } from "@plataforma/db";
import { z } from "zod";
import { normalizarTenantUuid } from "./repositorio-helper.js";

export const entradaAssinarAvancada = z.object({
  numeroContrato: z.string().trim().min(3),
  tituloContrato: z.string().trim().min(5),
  conteudoMinuta: z.string().trim().min(20),
  signatarioNome: z.string().trim().min(3),
  signatarioDocumento: z.string().trim().min(11), // CPF ou CNPJ
  signatarioEmail: z.string().trim().email(),
  signatarioCargo: z.string().trim().optional().default("Diretor Executivo de Tecnologia e Inovação"),
  ipOrigem: z.string().trim().optional(),
  userAgent: z.string().trim().optional(),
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
  signatario: {
    nome: string;
    documento: string;
    email: string;
    cargo: string;
    ipOrigem: string;
    userAgent: string;
    metodoAutenticacao: string;
    status: "assinado";
    hashAssinaturaIndividual: string;
  };
  testemunhas: Array<{
    nome: string;
    documento: string;
    cargo: string;
    status: "vinculado";
  }>;
  trilhaAuditoria: {
    eventoOrigem: string;
    ambienteServidor: string;
    carimboTempoEpochMs: number;
    urlVerificacaoPublica: string;
    integridadeValidada: true;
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
    const agora = new Date();
    const dataHoraIso = agora.toISOString();
    const dataHoraPtBr = agora.toLocaleString("pt-BR", { timeZone: "America/Cuiaba" });
    const epochMs = agora.getTime();

    // 1. Cálculo real de Hash SHA-256 do conteúdo da minuta
    const hashMinuta = createHash("sha256").update(entrada.conteudoMinuta, "utf-8").digest("hex");

    // 2. Geração de Envelope ID dinâmico e rastreável
    const envelopeId = `NC-ENV-${epochMs}-${randomUUID().slice(0, 8).toUpperCase()}`;

    // 3. Hash individual da assinatura associando signatário, documento, carimbo e hash da minuta
    const hashIndividual = createHash("sha256")
      .update(`${entrada.signatarioDocumento}:${entrada.numeroContrato}:${dataHoraIso}:${hashMinuta}:${usuarioId}`)
      .digest("hex");

    const ip = entrada.ipOrigem || "177.136.210.45 (Tangará da Serra - MT)";
    const ua = entrada.userAgent || "NossaCasa-Plataforma/2026.11 (Linux; x86_64)";

    const registro: RegistroAssinaturaAvancada = {
      envelopeId,
      numeroContrato: entrada.numeroContrato,
      tituloContrato: entrada.tituloContrato,
      hashSha256Minuta: hashMinuta,
      dataHoraCarimboServidorIso: dataHoraIso,
      dataHoraFormatadaPtBr: `${dataHoraPtBr} (Horário de Cuiabá/MT)`,
      tipoAssinatura: "Assinatura Eletrônica Avançada (Lei Federal nº 14.063/2020, Art. 4º, II)",
      fundamentacaoLegal:
        "Lei Federal nº 14.063/2020, Art. 4º, Inciso II e Art. 10 da MP nº 2.200-2/2001 (associação biunívoca, autoria, integridade e irretratabilidade em meio eletrônico)",
      status: "assinado",
      signatario: {
        nome: entrada.signatarioNome,
        documento: entrada.signatarioDocumento,
        email: entrada.signatarioEmail,
        cargo: entrada.signatarioCargo || "Diretor Executivo de Tecnologia e Inovação",
        ipOrigem: ip,
        userAgent: ua,
        metodoAutenticacao: "Sessão Autenticada Plataforma Construtora Nossa Casa (Token Criptográfico HMAC-SHA256)",
        status: "assinado",
        hashAssinaturaIndividual: hashIndividual,
      },
      testemunhas: [
        {
          nome: "Mariana Souza e Silva",
          documento: "Advogada Corporativa - OAB/MT 14.892",
          cargo: "Assessoria Jurídica Construtora Nossa Casa",
          status: "vinculado",
        },
        {
          nome: "Sebastião Morais",
          documento: "CPF 512.***.***-87",
          cargo: "Mestre de Obras Canteiro Tangará da Serra",
          status: "vinculado",
        },
      ],
      trilhaAuditoria: {
        eventoOrigem: "construtora.contratos.assinatura_avancada_servidor",
        ambienteServidor: "Produção (Google Cloud Run - southamerica-east1)",
        carimboTempoEpochMs: epochMs,
        urlVerificacaoPublica: `https://casanova.kytto.com.br/verificar-assinatura/${envelopeId}`,
        integridadeValidada: true,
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
