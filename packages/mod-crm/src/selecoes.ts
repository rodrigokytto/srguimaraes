import { createHash, randomUUID, timingSafeEqual } from "node:crypto";
import type { RepositorioRegistros } from "@plataforma/db";
import { z } from "zod";

const entrada = z.object({
  id: z.string().uuid(),
  pedidoId: z.string().uuid(),
  imovelIds: z.array(z.string().uuid()).min(1).max(20),
  segredo: z.string().regex(/^[a-f0-9]{64}$/),
  dias: z.number().int().min(1).max(30).default(7),
});
export type EntradaSelecao = z.input<typeof entrada>;
export type RespostaSelecao = "favorito" | "recusado" | "pedir_visita" | "sem_decisao";
interface Selecao {
  id: string;
  pedidoId: string;
  imovelIds: string[];
  segredoHash: string;
  expiraEm: string;
  revogadaEm: string | null;
  versao: number;
  alertasAtivos?: boolean;
  respostas: Record<string, RespostaSelecao>;
  detalhesRespostas?: Record<string, { motivo: string | null; em: string }>;
  criadaPor: string;
  criadaEm: string;
}
const hash = (s: string) => createHash("sha256").update(s).digest("hex");
export class SelecoesPrivadas {
  private repo: RepositorioRegistros;
  private agora: () => Date;
  constructor(repo: RepositorioRegistros, agora: () => Date = () => new Date()) {
    this.repo = repo;
    this.agora = agora;
  }
  async criar(tenant: string, empresa: string, ator: string, dados: EntradaSelecao) {
    const d = entrada.parse(dados);
    return this.repo.transacao(tenant, async (tx) => {
      const existe = await tx.obterRegistro<Selecao>("selecao_privada", d.id);
      if (existe) {
        if (
          existe.empresaId !== empresa ||
          existe.valor.segredoHash !== hash(d.segredo) ||
          existe.valor.pedidoId !== d.pedidoId ||
          JSON.stringify(existe.valor.imovelIds) !== JSON.stringify([...new Set(d.imovelIds)])
        )
          throw Error("Chave de seleção já utilizada.");
        return { id: d.id, expiraEm: existe.valor.expiraEm };
      }
      const s: Selecao = {
        id: d.id,
        pedidoId: d.pedidoId,
        imovelIds: [...new Set(d.imovelIds)],
        segredoHash: hash(d.segredo),
        expiraEm: new Date(this.agora().getTime() + d.dias * 86400000).toISOString(),
        revogadaEm: null,
        versao: 1,
        respostas: {},
        criadaPor: ator,
        criadaEm: this.agora().toISOString(),
      };
      await tx.salvar("selecao_privada", s.id, empresa, s);
      await tx.salvar("auditoria_selecao", randomUUID(), empresa, { ator, acao: "criada", id: s.id, em: s.criadaEm });
      return { id: s.id, expiraEm: s.expiraEm };
    });
  }
  private validar(s: Selecao | null, segredo: string) {
    const a = Buffer.from(s?.segredoHash ?? "", "hex"),
      b = Buffer.from(hash(segredo), "hex");
    if (
      !s ||
      !/^[a-f0-9]{64}$/.test(segredo) ||
      a.length !== b.length ||
      !timingSafeEqual(a, b) ||
      s.revogadaEm ||
      Date.parse(s.expiraEm) <= this.agora().getTime()
    )
      throw Error("Seleção indisponível ou expirada.");
    return s;
  }
  private publico(s: Selecao) {
    return {
      id: s.id,
      imovelIds: s.imovelIds,
      expiraEm: s.expiraEm,
      versao: s.versao,
      respostas: s.respostas,
      detalhesRespostas: s.detalhesRespostas ?? {},
      alertasAtivos: !s.revogadaEm && Date.parse(s.expiraEm) > this.agora().getTime() && !!s.alertasAtivos,
    };
  }
  async abrir(t: string, e: string, id: string, segredo: string) {
    return this.repo.transacao(t, async (tx) =>
      this.publico(this.validar(await tx.obter<Selecao>("selecao_privada", id, e), segredo)),
    );
  }
  async responder(
    t: string,
    e: string,
    id: string,
    segredo: string,
    imovelId: string,
    resposta: RespostaSelecao,
    versao: number,
    motivo?: string,
  ) {
    z.enum(["favorito", "recusado", "pedir_visita", "sem_decisao"]).parse(resposta);
    const textoInformado = z.string().trim().max(500).optional().parse(motivo) || null;
    if (textoInformado && resposta !== "recusado") throw Error("O motivo pertence à resposta Não atende.");
    return this.repo.transacao(t, async (tx) => {
      const s = this.validar(await tx.obter<Selecao>("selecao_privada", id, e), segredo);
      if (!s.imovelIds.includes(imovelId)) throw Error("Imóvel fora desta seleção.");
      const texto =
        resposta === "recusado" && motivo === undefined
          ? (s.detalhesRespostas?.[imovelId]?.motivo ?? null)
          : textoInformado;
      if (s.respostas[imovelId] === resposta && (s.detalhesRespostas?.[imovelId]?.motivo ?? null) === texto)
        return this.publico(s);
      if (s.versao !== versao) throw Error("Seleção atualizada; recarregue antes de responder.");
      s.respostas[imovelId] = resposta;
      s.detalhesRespostas ??= {};
      s.detalhesRespostas[imovelId] = { motivo: texto, em: this.agora().toISOString() };
      s.versao++;
      await tx.salvar("selecao_privada", id, e, s);
      await tx.salvar("auditoria_selecao", randomUUID(), e, {
        acao: "resposta",
        id,
        imovelId,
        resposta,
        em: this.agora().toISOString(),
      });
      return this.publico(s);
    });
  }
  async preferenciaAlerta(t: string, e: string, id: string, segredo: string, ativo: boolean) {
    z.boolean().parse(ativo);
    return this.repo.transacao(t, async (tx) => {
      const s = this.validar(await tx.obter<Selecao>("selecao_privada", id, e), segredo);
      if (!!s.alertasAtivos === ativo) return this.publico(s);
      s.alertasAtivos = ativo;
      s.versao++;
      await tx.salvar("selecao_privada", id, e, s);
      await tx.salvar("auditoria_selecao", randomUUID(), e, {
        acao: ativo ? "novidades.solicitadas" : "novidades.canceladas",
        id,
        em: this.agora().toISOString(),
      });
      return this.publico(s);
    });
  }
  async listar(t: string, e: string, pedidoId: string) {
    return this.repo.transacao(t, async (tx) =>
      (await tx.listar<Selecao>("selecao_privada", e))
        .filter((s) => s.pedidoId === pedidoId)
        .map((s) => ({ ...this.publico(s), revogadaEm: s.revogadaEm })),
    );
  }
  async revogar(t: string, e: string, id: string, ator: string) {
    return this.repo.transacao(t, async (tx) => {
      const s = await tx.obter<Selecao>("selecao_privada", id, e);
      if (!s) throw Error("Seleção indisponível.");
      if (!s.revogadaEm) {
        s.revogadaEm = this.agora().toISOString();
        s.versao++;
        await tx.salvar("selecao_privada", id, e, s);
        await tx.salvar("auditoria_selecao", randomUUID(), e, { ator, acao: "revogada", id, em: s.revogadaEm });
      }
      return { revogada: true };
    });
  }
}
