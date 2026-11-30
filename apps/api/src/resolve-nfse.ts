/**
 * NFS-e da ordem da Resolve pelo módulo Fiscal (item 16 da auditoria v37).
 *
 * Antes, a rota montava um "rascunho RPS" com `transmitida: false` e a tela mostrava uma "última NFS-e emitida"
 * escrita no código. Agora a emissão é a do módulo Fiscal (`ServicoNfse` de `@plataforma/mod-fiscal`, provedor
 * Focus NFe), injetada aqui por interface: o documento é criado com chave idempotente por ordem e transmitido;
 * número e código de verificação só aparecem quando o provedor autoriza. Sem provedor ou sem os dados fiscais da
 * empresa, a resposta diz o que falta (503/409) e nada é inventado.
 */
import type { RepositorioRegistros } from "@plataforma/db";
import type { FastifyInstance } from "fastify";
import { z } from "zod";
import { criarProtecao, type DepsProtecao } from "./ia-onda33.ts";
import { ErroHttp } from "./imobiliaria-operacao-tipos.ts";
import type { ServicoParametrosResolve } from "./resolve-financeiro.ts";
import type { ServicoResolve } from "./resolve-servidor.ts";

const TIPO = "resolve_nfse";

/** Documento devolvido pelo emissor fiscal (subconjunto do `Nfse` do módulo Fiscal). */
export interface NfseEmitida {
  id: string;
  estado: "rascunho" | "enviando" | "processando" | "autorizada" | "rejeitada" | "incerta" | "cancelada";
  numero: string | null;
  verificacao: string | null;
  mensagem: string | null;
  ambiente: "homologacao" | "producao";
}

/** Emissor de NFS-e do módulo Fiscal (`fiscal.notas`), injetado. */
export interface EmissorNfseResolve {
  criar(
    tenant: string,
    empresa: string,
    autor: string,
    entrada: {
      chave: string;
      emitente: { nome: string; cnpj: string };
      inscricaoMunicipal: string;
      codigoMunicipio: string;
      tomador: { nome: string; documento: string; email?: string };
      discriminacao: string;
      valorCentavos: number;
      itemListaServico: string;
      codigoTributarioMunicipio: string;
      aliquotaIss: number;
      issRetido: boolean;
      optanteSimples: boolean;
      naturezaOperacao: number;
      dataEmissao: string;
    },
  ): Promise<NfseEmitida>;
  enviar(tenant: string, empresa: string, autor: string, id: string): Promise<NfseEmitida>;
  consultar(tenant: string, empresa: string, autor: string, id: string): Promise<NfseEmitida>;
}

export interface DepsNfseResolve extends DepsProtecao {
  repositorio: RepositorioRegistros;
  servico: ServicoResolve;
  parametros: ServicoParametrosResolve;
  nfse?: EmissorNfseResolve;
  agora?: () => Date;
}

const PERMISSOES = ["fiscal.rascunho.gravar", "fiscal.configurar", "acesso.gerenciar", "portal.gerenciar"];

const resumo = (n: NfseEmitida) => ({
  id: n.id,
  estado: n.estado,
  numero: n.numero,
  verificacao: n.verificacao,
  mensagem: n.mensagem,
  ambiente: n.ambiente,
});

export function registrarNfseResolve(app: FastifyInstance, deps: DepsNfseResolve) {
  const rota = criarProtecao(deps);
  const agora = deps.agora ?? (() => new Date());
  const protocoloDe = (p: unknown) => String((p as { protocolo: string }).protocolo).toUpperCase();

  app.post(
    "/api/resolve/equipe/ordens/:protocolo/nfse",
    rota(PERMISSOES, async (e, req) => {
      if (!deps.nfse) throw new ErroHttp(503, "Emissor de NFS-e não configurado (módulo Fiscal / Focus NFe).");
      const protocolo = protocoloDe(req.params);
      const d = z
        .object({
          tomadorNome: z.string().trim().min(2).max(160).optional(),
          tomadorDocumento: z
            .string({ message: "Informe o CPF ou CNPJ do tomador." })
            .transform((v) => v.replace(/\D/g, ""))
            .refine((v) => v.length === 11 || v.length === 14, "Informe o CPF ou CNPJ do tomador."),
          tomadorEmail: z.string().email().optional(),
        })
        .parse(req.body ?? {});
      const o = await deps.servico.obter(e.tenantId, e.empresaId, protocolo);
      if (!o) throw new ErroHttp(404, "Ordem não encontrada.");
      if (!o.pagamento) throw new ErroHttp(409, "A NFS-e sai depois do pagamento confirmado.");
      const valor = o.valorCombinadoCentavos ?? o.estimativaCentavos;
      if (!valor || valor <= 0) throw new ErroHttp(409, "Ordem sem valor combinado.");
      const p = (await deps.parametros.obter(e.tenantId, e.empresaId))?.nfse;
      if (!p)
        throw new ErroHttp(
          409,
          "Cadastre os dados da NFS-e da Resolve (CNPJ, inscrição municipal e serviço) nos parâmetros.",
        );
      let n: NfseEmitida;
      try {
        n = await deps.nfse.criar(e.tenantId, e.empresaId, e.usuarioId, {
          chave: `resolve-${e.empresaId.replace(/[^a-zA-Z0-9_-]/g, "").slice(0, 40)}-${protocolo}`,
          emitente: { nome: p.razaoSocial, cnpj: p.cnpj },
          inscricaoMunicipal: p.inscricaoMunicipal,
          codigoMunicipio: p.codigoMunicipio,
          tomador: {
            nome: d.tomadorNome ?? o.cliente.nome,
            documento: d.tomadorDocumento,
            ...(d.tomadorEmail ? { email: d.tomadorEmail } : {}),
          },
          discriminacao:
            `Serviços Resolve ${protocolo}: ${o.itens.map((i) => `${i.quantidade}x ${i.nome}`).join("; ")}`.slice(
              0,
              3000,
            ),
          valorCentavos: valor,
          itemListaServico: p.itemListaServico,
          codigoTributarioMunicipio: p.codigoTributarioMunicipio,
          aliquotaIss: p.aliquotaIssPct,
          issRetido: false,
          optanteSimples: p.optanteSimples,
          naturezaOperacao: 1,
          dataEmissao: agora().toISOString(),
        });
        // Mesma ordem já transmitida: devolve o documento existente (nunca reemite).
        if (n.estado === "rascunho") n = await deps.nfse.enviar(e.tenantId, e.empresaId, e.usuarioId, n.id);
      } catch (err) {
        if (err instanceof z.ZodError) throw new ErroHttp(400, err.issues[0]?.message ?? "Dados fiscais inválidos.");
        // Pendências do emissor (provedor, credencial, homologação) voltam com o motivo, sem número inventado.
        throw new ErroHttp(503, err instanceof Error ? err.message : "Emissão fiscal indisponível.");
      }
      await deps.repositorio.transacao(e.tenantId, (tx) =>
        tx.salvar(TIPO, `${e.empresaId}:${protocolo}`, e.empresaId, {
          protocolo,
          nfseId: n.id,
          estado: n.estado,
          numero: n.numero,
          em: agora().toISOString(),
        }),
      );
      await deps.servico
        .anotar(
          e.tenantId,
          e.empresaId,
          e.usuarioId,
          protocolo,
          n.estado === "autorizada" ? `NFS-e ${n.numero} autorizada.` : `NFS-e transmitida: ${n.estado}.`,
        )
        .catch(() => undefined);
      return { ok: true, nfse: resumo(n) };
    }),
  );

  app.get(
    "/api/resolve/equipe/ordens/:protocolo/nfse",
    rota([...PERMISSOES, "fiscal.ler", "resolve.operacao"], async (e, req) => {
      const protocolo = protocoloDe(req.params);
      const reg = await deps.repositorio.transacao(e.tenantId, (tx) =>
        tx.obter<{ nfseId: string; estado: NfseEmitida["estado"] }>(TIPO, `${e.empresaId}:${protocolo}`),
      );
      if (!reg) return { ok: true, nfse: null };
      if (!deps.nfse) return { ok: true, nfse: { id: reg.nfseId, estado: reg.estado } };
      if (!["processando", "incerta", "enviando"].includes(reg.estado))
        return { ok: true, nfse: { id: reg.nfseId, estado: reg.estado } };
      try {
        const n = await deps.nfse.consultar(e.tenantId, e.empresaId, e.usuarioId, reg.nfseId);
        await deps.repositorio.transacao(e.tenantId, (tx) =>
          tx.salvar(TIPO, `${e.empresaId}:${protocolo}`, e.empresaId, {
            ...reg,
            estado: n.estado,
            numero: n.numero,
          }),
        );
        return { ok: true, nfse: resumo(n) };
      } catch (err) {
        throw new ErroHttp(503, err instanceof Error ? err.message : "Consulta fiscal indisponível.");
      }
    }),
  );
}
