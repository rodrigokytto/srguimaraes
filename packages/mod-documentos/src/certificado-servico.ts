/**
 * Certificado ICP-Brasil da empresa enviado pela própria plataforma (tela Documentos → Certificado ICP).
 *
 * - O .pfx/.p12 e a senha são conferidos ao enviar (abre, tem chave privada, está no prazo) e guardados
 *   CIFRADOS (AES-256-GCM, chave derivada do segredo do serviço) no banco do módulo; nunca voltam para a tela,
 *   para log, evento ou resposta de API. A tela só vê titular, documento, emissor, validade e quem enviou.
 * - Trocar o certificado (renovação anual do A1) é enviar o novo: o anterior sai e fica só no histórico (metadados).
 * - Sem certificado na plataforma, vale o do ambiente (DOCUMENTOS_CERT_P12_B64/SENHA), se houver.
 */
import { createHash } from "node:crypto";
import type { RepositorioRegistros } from "@plataforma/db";
import { verificarCadeiaIcp } from "./cadeia-icp.ts";
import { type CertificadoCarregado, carregarCertificado, ErroCertificado, type InfoCertificado } from "./selo-icp.ts";
import { ErroDocumentos } from "./servico.ts";

export interface CofreSegredos {
  readonly disponivel: boolean;
  cifrar(texto: string): string;
  decifrar(valor: string): string;
}

interface RegistroCertificado {
  pfxCifrado: string;
  senhaCifrada: string;
  sha256: string;
  info: InfoCertificado;
  enviadoPor: string;
  enviadoEm: string;
}
export interface EventoCertificado {
  acao: "enviado" | "substituido" | "removido";
  titular: string;
  documentoTitular: string | null;
  validoAte: string;
  por: string;
  em: string;
  motivo: string | null;
  sequencia?: number;
}

/** 20 dias antes de vencer a tela avisa (o A1 dura 1 ano e a renovação leva alguns dias). */
export const DIAS_AVISO_VENCIMENTO = 20;
export const LIMITE_PFX_BYTES = 64 * 1024;

export class ServicoCertificados {
  private readonly repo: RepositorioRegistros;
  private readonly cofre: CofreSegredos;
  private readonly ambiente: (tenant: string) => CertificadoCarregado | null | Promise<CertificadoCarregado | null>;
  private readonly exigirIcp: boolean;
  private readonly agora: () => Date;
  private readonly cache = new Map<string, { sha256: string; c: CertificadoCarregado }>();
  constructor(d: {
    repositorio: RepositorioRegistros;
    cofre: CofreSegredos;
    /** Certificado do ambiente (Secret Manager), usado só quando a plataforma não tem um. */
    ambiente?: (tenant: string) => CertificadoCarregado | null | Promise<CertificadoCarregado | null>;
    /** Em produção, só aceita certificado emitido na cadeia ICP-Brasil. */
    exigirIcp?: boolean;
    agora?: () => Date;
  }) {
    this.repo = d.repositorio;
    this.cofre = d.cofre;
    this.ambiente = d.ambiente ?? (() => null);
    this.exigirIcp = d.exigirIcp ?? true;
    this.agora = d.agora ?? (() => new Date());
  }

  private ler(tenant: string) {
    return this.repo.transacao(tenant, (tx) => tx.obter<RegistroCertificado>("certificado_icp", "ativo"));
  }

  /** Certificado em uso (plataforma primeiro, depois ambiente), aberto e em cache; null se não há ou venceu. */
  async carregar(tenant: string): Promise<CertificadoCarregado | null> {
    const reg = await this.ler(tenant);
    if (reg) {
      const emCache = this.cache.get(tenant);
      if (
        emCache?.sha256 === reg.sha256 &&
        [emCache.c.certificado, ...emCache.c.cadeia].every(
          (cert) =>
            Date.parse(cert.validFrom) <= this.agora().getTime() && Date.parse(cert.validTo) > this.agora().getTime(),
        )
      )
        return emCache.c;
      try {
        const c = carregarCertificado(
          this.cofre.decifrar(reg.pfxCifrado),
          this.cofre.decifrar(reg.senhaCifrada),
          this.agora(),
        );
        if (this.exigirIcp && !verificarCadeiaIcp(c, this.agora())) return null;
        this.cache.set(tenant, { sha256: reg.sha256, c });
        return c;
      } catch {
        return null;
      }
    }
    try {
      const c = await this.ambiente(tenant);
      return c &&
        Date.parse(c.info.validoAte) > this.agora().getTime() &&
        (!this.exigirIcp || verificarCadeiaIcp(c, this.agora()))
        ? c
        : null;
    } catch {
      return null;
    }
  }

  async situacao(tenant: string) {
    const reg = await this.ler(tenant);
    const historico = await this.repo.transacao(tenant, (tx) =>
      tx.listar<EventoCertificado>("certificado_icp_historico"),
    );
    const carregado = await this.carregar(tenant);
    const utilizavel = !!carregado;
    let info: InfoCertificado | null = reg?.info ?? null;
    let origem: "plataforma" | "ambiente" | null = reg ? "plataforma" : null;
    if (!reg) {
      try {
        info = (await this.ambiente(tenant))?.info ?? null;
        origem = info ? "ambiente" : null;
      } catch {
        info = null;
      }
    }
    const dias = info ? Math.floor((Date.parse(info.validoAte) - this.agora().getTime()) / 86_400_000) : null;
    return {
      origem,
      utilizavel,
      cadeiaIcpVerificada: carregado ? verificarCadeiaIcp(carregado, this.agora()) : false,
      revogacao: "nao_verificada" as const,
      certificado: info ? { ...info, diasParaVencer: dias ?? 0 } : null,
      enviadoPor: reg?.enviadoPor ?? null,
      enviadoEm: reg?.enviadoEm ?? null,
      situacao: !info
        ? ("ausente" as const)
        : dias !== null && dias < 0
          ? ("vencido" as const)
          : dias !== null && dias <= DIAS_AVISO_VENCIMENTO
            ? ("vencendo" as const)
            : ("valido" as const),
      cofreDisponivel: this.cofre.disponivel,
      exigeIcp: this.exigirIcp,
      historico: historico
        .sort((a, b) => (b.sequencia ?? 0) - (a.sequencia ?? 0) || b.em.localeCompare(a.em))
        .slice(0, 20),
    };
  }

  /** Recebe o .pfx e a senha, confere e guarda cifrado. A senha errada ou o arquivo inválido não grava nada. */
  async enviar(tenant: string, autor: string, pfx: Uint8Array, senha: string) {
    if (!this.cofre.disponivel)
      throw new ErroDocumentos("O serviço está sem o segredo do cofre: não é possível guardar certificados.");
    if (!pfx.length || pfx.length > LIMITE_PFX_BYTES)
      throw new ErroDocumentos("Envie o arquivo .pfx ou .p12 do certificado A1 (até 64 KB).");
    if (!senha) throw new ErroDocumentos("Informe a senha do certificado.");
    const base64 = Buffer.from(pfx).toString("base64");
    let c: CertificadoCarregado;
    try {
      c = carregarCertificado(base64, senha, this.agora());
    } catch (e) {
      throw new ErroDocumentos(e instanceof ErroCertificado ? e.message : "Não foi possível abrir o certificado.");
    }
    if (this.exigirIcp && !verificarCadeiaIcp(c, this.agora()))
      throw new ErroDocumentos(
        "Não foi possível verificar a cadeia ICP-Brasil até uma raiz confiável. Envie o e-CNPJ A1 com a cadeia completa; raízes novas ainda não cadastradas exigem atualização da lista de confiança.",
      );
    const agora = this.agora().toISOString();
    const sha256 = createHash("sha256").update(pfx).digest("hex");
    return this.repo.transacao(tenant, async (tx) => {
      const anterior = await tx.obter<RegistroCertificado>("certificado_icp", "ativo");
      await tx.salvar("certificado_icp", "ativo", null, {
        pfxCifrado: this.cofre.cifrar(base64),
        senhaCifrada: this.cofre.cifrar(senha),
        sha256,
        info: c.info,
        enviadoPor: autor,
        enviadoEm: agora,
      } satisfies RegistroCertificado);
      const evento: EventoCertificado = {
        acao: anterior ? "substituido" : "enviado",
        titular: c.info.titular,
        documentoTitular: c.info.documentoTitular,
        validoAte: c.info.validoAte,
        por: autor,
        em: agora,
        motivo: anterior
          ? `substituiu o de ${anterior.info.titular} (válido até ${anterior.info.validoAte.slice(0, 10)})`
          : null,
      };
      evento.sequencia = (await tx.listar("certificado_icp_historico")).length + 1;
      await tx.salvar("certificado_icp_historico", `${agora}-${sha256.slice(0, 8)}`, null, evento);
      this.cache.delete(tenant);
      return c.info;
    });
  }

  async remover(tenant: string, autor: string, motivo: string) {
    if (motivo.trim().length < 5) throw new ErroDocumentos("Informe o motivo da remoção.");
    return this.repo.transacao(tenant, async (tx) => {
      const reg = await tx.obter<RegistroCertificado>("certificado_icp", "ativo");
      if (!reg) throw new ErroDocumentos("Não há certificado enviado pela plataforma.", "nao_encontrado");
      // O registro é sobrescrito sem o arquivo e a senha (o repositório não apaga linhas).
      await tx.salvar("certificado_icp", "ativo", null, null);
      const agora = this.agora().toISOString();
      await tx.salvar("certificado_icp_historico", `${agora}-removido`, null, {
        acao: "removido",
        titular: reg.info.titular,
        documentoTitular: reg.info.documentoTitular,
        validoAte: reg.info.validoAte,
        por: autor,
        em: agora,
        motivo: motivo.trim(),
        sequencia: (await tx.listar("certificado_icp_historico")).length + 1,
      } satisfies EventoCertificado);
      this.cache.delete(tenant);
      return { removido: true };
    });
  }
}
