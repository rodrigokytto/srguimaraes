import type { RepositorioRegistros } from "@plataforma/db";
import { z } from "zod";
import { gerarUuid as randomUUID } from "./sha256.ts";

const valor = z.number().int().nonnegative().max(1_000_000_000_000);
export const propostaEntradaPortal = z
  .object({
    idOrigem: z.string().uuid(),
    clientePortalId: z.string().uuid(),
    origem: z.enum(["proposta", "mesa_portal"]),
    versao: z.number().int().positive(),
    produto: z.string().min(2).max(40),
    valorBemCentavos: valor,
    entradaCentavos: valor,
    rendaCentavos: valor,
    compromissosCentavos: valor,
  })
  .strict();
export type PropostaEntradaPortal = z.infer<typeof propostaEntradaPortal>;
export type DossieEntradaPortal = PropostaEntradaPortal & {
  id: string;
  empresaId: string;
  situacao: "aguardando_vinculo_pessoa" | "vinculado" | "revisao_pendente";
  dossieId?: string;
  recebidoEm: string;
  atualizadoEm: string;
};
/** Contrato declarado de entrada: não presume identidade, consentimento, documentos ou aprovação. */
export class EntradaCreditoPortal {
  private repo: RepositorioRegistros;
  constructor(repo: RepositorioRegistros) {
    this.repo = repo;
  }
  async receber(tenant: string, empresa: string, bruto: unknown) {
    const p = propostaEntradaPortal.parse(bruto),
      chave = `${empresa}:${p.origem}:${p.idOrigem}`;
    return this.repo.transacao(tenant, async (tx) => {
      const anterior = await tx.obter<DossieEntradaPortal>("dossie_entrada_portal", chave, empresa);
      if (anterior && anterior.versao >= p.versao) return anterior;
      const agora = new Date().toISOString();
      const d: DossieEntradaPortal = {
        ...p,
        id: anterior?.id ?? randomUUID(),
        empresaId: empresa,
        situacao: anterior?.dossieId ? "revisao_pendente" : "aguardando_vinculo_pessoa",
        ...(anterior?.dossieId ? { dossieId: anterior.dossieId } : {}),
        recebidoEm: anterior?.recebidoEm ?? agora,
        atualizadoEm: agora,
      };
      await tx.salvar("dossie_entrada_portal", chave, empresa, d);
      return d;
    });
  }
  listar(tenant: string, empresa: string) {
    return this.repo.transacao(tenant, (tx) => tx.listar<DossieEntradaPortal>("dossie_entrada_portal", empresa));
  }
  async vincular(tenant: string, empresa: string, id: string, dossieId: string) {
    return this.repo.transacao(tenant, async (tx) => {
      const d = (await tx.listar<DossieEntradaPortal>("dossie_entrada_portal", empresa)).find((d) => d.id === id);
      if (!d) throw Error("Entrada não disponível para esta empresa.");
      if (d.dossieId && d.dossieId !== dossieId) throw Error("Entrada já vinculada a outro dossiê.");
      d.dossieId = dossieId;
      d.situacao = "vinculado";
      d.atualizadoEm = new Date().toISOString();
      await tx.salvar("dossie_entrada_portal", `${empresa}:${d.origem}:${d.idOrigem}`, empresa, d);
      return d;
    });
  }
}
