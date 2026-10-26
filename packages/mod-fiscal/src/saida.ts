import { createHash, randomUUID } from "node:crypto";
import type { RepositorioRegistros, TransacaoRegistros } from "@plataforma/db";
import { z } from "zod";
import { FalhaTransporteEmail } from "./falha-email.ts";

export const destinatarioSchema = z.object({
  pessoaId: z.string().uuid().optional(),
  contatoId: z.string().uuid().optional(),
  nome: z.string().trim().min(2).max(160),
  email: z.string().trim().toLowerCase().email().max(254).optional(),
});
export type DestinatarioFiscal = z.infer<typeof destinatarioSchema>;
export type AnexoFiscal = { nome: string; tipo: "application/pdf" | "application/xml"; base64: string };
export type MensagemFiscal = { assunto: string; texto: string; anexos: AnexoFiscal[] };
export type ReferenciaEntrega = {
  empresaId: string;
  tipo: "recibo" | "nfse" | "documento";
  documentoId: string;
  destinatario?: DestinatarioFiscal;
  autor: string;
};
export type EntregaFiscal = ReferenciaEntrega & {
  id: string;
  estado:
    | "pendente"
    | "preparando"
    | "enviando"
    | "aceito"
    | "incerto"
    | "falhou"
    | "bloqueado"
    | "sem_email"
    | "entregue"
    | "devolvido"
    | "reclamado"
    | "atrasado";
  criadoEm: string;
  atualizadoEm: string;
  tentativas: number;
  proximaEm: number;
  reserva?: string;
  reservaAte?: number;
  mensagem?: MensagemFiscal;
  hashAnexos?: string;
  provedorId?: string;
  detalhe?: string;
  reenvioDe?: string;
  motivo?: string;
  transporte?: "smtp" | "resend";
  transporteId?: string;
  primeiroEnvioEm?: number;
  ultimoEvento?: { id: string; em: string };
};
export interface TransporteEmailFiscal {
  readonly nome?: "smtp" | "resend";
  readonly identidade?: string;
  readonly janelaIdempotenciaMs?: number;
  disponivel(tenant: string, empresa: string): boolean;
  enviar(entrega: EntregaFiscal, mensagem: MensagemFiscal): Promise<{ id: string }>;
}

/** Executar dentro da mesma transação da confirmação/autorização do documento. */
export async function enfileirarDocumento(tx: TransacaoRegistros, ref: ReferenciaEntrega, em = new Date()) {
  const id = `${ref.empresaId}:${ref.tipo}:${ref.documentoId}:original`;
  const anterior = await tx.obter<EntregaFiscal>("entrega", id);
  if (anterior) return anterior;
  const d: EntregaFiscal = {
    ...ref,
    id,
    estado: ref.destinatario?.email ? "pendente" : "sem_email",
    criadoEm: em.toISOString(),
    atualizadoEm: em.toISOString(),
    tentativas: 0,
    proximaEm: 0,
    ...(!ref.destinatario?.email ? { detalhe: "Selecione um contato fiscal válido para enviar este documento." } : {}),
  };
  await tx.salvar("entrega", id, ref.empresaId, d);
  return d;
}

type ConfigCaixaSaida = {
  preparar: (tenant: string, entrega: EntregaFiscal) => Promise<MensagemFiscal>;
  validar?: (tenant: string, entrega: EntregaFiscal) => Promise<boolean>;
  transporte?: TransporteEmailFiscal;
  agora?: () => Date;
};

export class CaixaSaida {
  readonly repo: RepositorioRegistros;
  private config: ConfigCaixaSaida;
  constructor(repo: RepositorioRegistros, config: ConfigCaixaSaida) {
    this.repo = repo;
    this.config = config;
  }
  private agora() {
    return this.config.agora?.() ?? new Date();
  }
  disponivel(tenant: string, empresa: string) {
    return this.config.transporte?.disponivel(tenant, empresa) ?? false;
  }
  canal() {
    return this.config.transporte?.nome ?? "smtp";
  }
  identidade() {
    return this.config.transporte?.identidade;
  }
  private repeticaoSegura(d: EntregaFiscal, em: number) {
    const t = this.config.transporte;
    return (
      t?.nome === "resend" &&
      !!t.identidade &&
      d.transporteId === t.identidade &&
      d.primeiroEnvioEm !== undefined &&
      em >= d.primeiroEnvioEm &&
      em - d.primeiroEnvioEm < (t.janelaIdempotenciaMs ?? 0)
    );
  }
  async listar(tenant: string, empresa: string) {
    const lista = await this.repo.transacao(tenant, (tx) => tx.listar<EntregaFiscal>("entrega", empresa));
    // Anexos privados somente pelas rotas de download; não duplicar megabytes no resumo.
    return lista.map(({ mensagem, reserva, reservaAte, ...d }) => d);
  }
  async reenviar(
    tenant: string,
    empresa: string,
    id: string,
    autor: string,
    motivo: string,
    destinatario?: DestinatarioFiscal,
  ) {
    const texto = z.string().trim().min(10).max(500).parse(motivo);
    return this.repo.transacao(tenant, async (tx) => {
      const anterior = await tx.obter<EntregaFiscal>("entrega", id);
      if (!anterior || anterior.empresaId !== empresa) throw new Error("Entrega não encontrada.");
      if (["pendente", "preparando", "enviando"].includes(anterior.estado))
        throw new Error("Aguarde a entrega em andamento.");
      if (
        (await tx.listar<EntregaFiscal>("entrega", empresa)).some(
          (d) => d.reenvioDe === id && ["pendente", "preparando", "enviando"].includes(d.estado),
        )
      )
        throw new Error("Já existe um reenvio pendente para esta entrega.");
      const contato = destinatarioSchema.parse(destinatario ?? anterior.destinatario);
      if (anterior.destinatario?.pessoaId && contato.pessoaId !== anterior.destinatario.pessoaId)
        throw new Error("O reenvio deve permanecer vinculado à pessoa do documento.");
      if (!contato.email) throw new Error("Selecione um e-mail válido no cadastro.");
      const d: EntregaFiscal = {
        ...anterior,
        id: randomUUID(),
        autor,
        destinatario: contato,
        estado: "pendente",
        tentativas: 0,
        proximaEm: 0,
        criadoEm: this.agora().toISOString(),
        atualizadoEm: this.agora().toISOString(),
        reenvioDe: anterior.id,
        motivo: texto,
      };
      delete d.reserva;
      delete d.reservaAte;
      delete d.provedorId;
      delete d.detalhe;
      delete d.transporte;
      delete d.transporteId;
      delete d.primeiroEnvioEm;
      delete d.ultimoEvento;
      await tx.salvar("entrega", d.id, empresa, d);
      return d.id;
    });
  }
  async processarUma(tenant: string, empresa: string) {
    if (!this.disponivel(tenant, empresa)) return false;
    const em = this.agora();
    const entrega = await this.repo.transacao(tenant, async (tx) => {
      const lista = await tx.listar<EntregaFiscal>("entrega", empresa);
      for (const d of lista) {
        if (["preparando", "enviando"].includes(d.estado) && (d.reservaAte ?? 0) <= em.getTime()) {
          d.estado =
            d.estado === "enviando" && (d.tentativas >= 5 || !this.repeticaoSegura(d, em.getTime()))
              ? "incerto"
              : "pendente";
          d.detalhe =
            d.estado === "incerto"
              ? "Processamento interrompido durante envio. Confira antes de reenviar."
              : "Processamento retomado após interrupção.";
          delete d.reserva;
          delete d.reservaAte;
          d.atualizadoEm = em.toISOString();
          await tx.salvar("entrega", d.id, empresa, d);
        }
      }
      const d = lista
        .filter((d) => d.estado === "pendente" && d.proximaEm <= em.getTime())
        .sort((a, b) => a.criadoEm.localeCompare(b.criadoEm))[0];
      if (!d) return null;
      d.estado = "preparando";
      d.reserva = randomUUID();
      d.reservaAte = em.getTime() + 5 * 60_000;
      d.tentativas++;
      d.atualizadoEm = em.toISOString();
      await tx.salvar("entrega", d.id, empresa, d);
      return d;
    });
    if (!entrega) return false;
    let enviando = false;
    const atualizar = async (mudar: (d: EntregaFiscal) => void) =>
      this.repo.transacao(tenant, async (tx) => {
        const d = await tx.obter<EntregaFiscal>("entrega", entrega.id);
        if (!d || d.empresaId !== empresa || d.reserva !== entrega.reserva) return false;
        mudar(d);
        d.atualizadoEm = this.agora().toISOString();
        await tx.salvar("entrega", d.id, empresa, d);
        return true;
      });
    try {
      if (entrega.primeiroEnvioEm !== undefined && entrega.transporteId !== this.config.transporte?.identidade) {
        await atualizar((d) => {
          d.estado = "bloqueado";
          d.detalhe = "Remetente ou conta de e-mail mudou. Confira antes de autorizar um novo envio.";
          delete d.reserva;
        });
        return true;
      }
      if (
        entrega.primeiroEnvioEm !== undefined &&
        entrega.transporte === "resend" &&
        (entrega.tentativas > 5 || !this.repeticaoSegura(entrega, this.agora().getTime()))
      ) {
        await atualizar((d) => {
          d.estado = "incerto";
          d.detalhe = "Janela de repetição segura encerrada. Confira o provedor antes de reenviar.";
          delete d.reserva;
        });
        return true;
      }
      if (this.config.validar && !(await this.config.validar(tenant, entrega))) {
        await atualizar((d) => {
          d.estado = "bloqueado";
          d.detalhe = "Documento indisponível, cancelado ou sem autorização para envio.";
          delete d.reserva;
        });
        return true;
      }
      const mensagem = entrega.mensagem ?? (await this.config.preparar(tenant, entrega));
      if (!mensagem.anexos.length || mensagem.anexos.some((a) => !a.base64 || a.base64.length > 4_000_000))
        throw new Error("Anexos indisponíveis ou acima do limite.");
      // O conteúdo é congelado antes da chamada externa, inclusive em reenvios.
      const reservado = await atualizar((d) => {
        d.mensagem = mensagem;
        d.hashAnexos = createHash("sha256").update(JSON.stringify(mensagem)).digest("hex");
      });
      if (!reservado) return true;
      if (this.config.validar && !(await this.config.validar(tenant, entrega))) {
        await atualizar((d) => {
          d.estado = "bloqueado";
          d.detalhe = "Documento cancelado antes do envio.";
          delete d.reserva;
        });
        return true;
      }
      if (
        !(await atualizar((d) => {
          d.estado = "enviando";
          d.transporte = this.config.transporte?.nome ?? "smtp";
          d.transporteId = this.config.transporte?.identidade;
          d.primeiroEnvioEm ??= this.agora().getTime();
        }))
      )
        return true;
      enviando = true;
      const retorno = await this.config.transporte!.enviar(entrega, mensagem);
      await atualizar((d) => {
        d.estado = "aceito";
        d.provedorId = retorno.id;
        d.detalhe = "Aceito pelo servidor de e-mail. A chegada à caixa do destinatário não foi confirmada.";
        delete d.reserva;
        delete d.reservaAte;
      });
    } catch (erro) {
      await atualizar((d) => {
        const temporaria =
          erro instanceof FalhaTransporteEmail &&
          erro.tipo === "temporaria" &&
          d.tentativas < 5 &&
          this.repeticaoSegura(d, this.agora().getTime());
        d.estado = enviando
          ? temporaria
            ? "pendente"
            : erro instanceof FalhaTransporteEmail && erro.tipo === "definitiva"
              ? "falhou"
              : "incerto"
          : d.tentativas >= 5
            ? "falhou"
            : "pendente";
        d.proximaEm = this.agora().getTime() + Math.min(60, 2 ** d.tentativas) * 60_000;
        d.detalhe = enviando
          ? temporaria
            ? "Falha temporária no provedor. Nova tentativa programada com a mesma chave de envio."
            : d.estado === "falhou"
              ? "Envio recusado. Confira a configuração do remetente e o destinatário."
              : "Resultado do envio incerto. Confira o recebimento antes de reenviar."
          : "Não foi possível preparar os anexos. Confira os arquivos e o provedor; novas tentativas são limitadas.";
        delete d.reserva;
        delete d.reservaAte;
      });
    }
    return true;
  }
}
