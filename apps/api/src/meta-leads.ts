import { createHash, createHmac, randomUUID, timingSafeEqual } from "node:crypto";
import type { RepositorioRegistros } from "@plataforma/db";
import { z } from "zod";
import { requisitarHttpsPublico } from "./https-publico.ts";

const codigo = z.string().regex(/^\d{5,30}$/);
const rotaSchema = z
  .object({
    tenantId: z.uuid(),
    empresaId: z.uuid(),
    empresaNome: z.string().min(2).max(120),
    negocio: z.enum(["otica", "imobiliaria", "construtora", "resolve", "outra"]),
    paginaId: codigo,
    formularioId: codigo,
    ativo: z.boolean(),
    tokenRef: z.string().regex(/^META_[A-Z0-9_]{1,80}$/),
    campoConsentimento: z.string().regex(/^[a-zA-Z0-9_]{1,80}$/),
    valorConsentimento: z.string().min(1).max(100),
    politicaUrl: z
      .url()
      .refine((u) => new URL(u).protocol === "https:" && !new URL(u).username && !new URL(u).password),
    politicaVersao: z.string().min(1).max(80),
  })
  .strict();
export type RotaLeadMeta = z.infer<typeof rotaSchema>;
export function lerRotasLeadsMeta(texto: string | undefined): RotaLeadMeta[] {
  if (!texto) return [];
  if (Buffer.byteLength(texto) > 64000) throw Error("Configuração Meta fora do limite.");
  return z.array(rotaSchema).max(50).parse(JSON.parse(texto));
}
export type LeadMeta = Pick<RotaLeadMeta, "tenantId" | "empresaId" | "empresaNome" | "negocio"> & {
  leadId: string;
  nome: string;
  telefone: string | null;
  email: string | null;
  origem: "facebook" | "instagram";
};
export class ErroAssinaturaMeta extends Error {}
class ErroPausaMeta extends Error {
  readonly retomarEm: number;
  constructor(retomarEm: number) {
    super("Provedor solicitou pausa.");
    this.retomarEm = retomarEm;
  }
}
type Entrada = {
  id: string;
  paginaId: string;
  formularioId: string;
  leadExternoId: string;
  estado: "pendente" | "processando" | "entregue" | "sem_consentimento" | "falha";
  tentativas: number;
  tentarEm: number;
  atualizadoEm: string;
};
const igual = (a: string, b: string) => {
  const x = Buffer.from(a),
    y = Buffer.from(b);
  return x.length === y.length && timingSafeEqual(x, y);
};
export function criarEntradaLeadsMeta(c: {
  repo: RepositorioRegistros;
  rotas: RotaLeadMeta[];
  appSecret: string;
  verifyToken: string;
  versao: string;
  segredo: (ref: string) => string | undefined;
  entregar: (lead: LeadMeta) => Promise<void>;
  buscar?: typeof fetch;
  agora?: () => number;
}) {
  const rotas = z.array(rotaSchema).max(50).parse(c.rotas);
  if (!/^v\d{1,3}\.0$/.test(c.versao) || !c.appSecret || !c.verifyToken) throw Error("Configuração Meta incompleta.");
  const chaves = rotas.map((r) => `${r.paginaId}:${r.formularioId}`);
  if (new Set(chaves).size !== chaves.length) throw Error("Formulário Meta associado a mais de uma empresa.");
  const agora = c.agora ?? Date.now,
    buscar = c.buscar ?? requisitarHttpsPublico;
  const ativo = (r: RotaLeadMeta) => r.ativo && !!c.segredo(r.tokenRef);
  const localizar = (p: string, f: string) => rotas.find((r) => r.paginaId === p && r.formularioId === f && ativo(r));
  async function lerLead(r: RotaLeadMeta, id: string) {
    const token = c.segredo(r.tokenRef);
    if (!token) throw Error("Conexão indisponível.");
    const url = new URL(`https://graph.facebook.com/${c.versao}/${id}`);
    url.searchParams.set("fields", "id,form_id,platform,field_data");
    url.searchParams.set("appsecret_proof", createHmac("sha256", c.appSecret).update(token).digest("hex"));
    const res = await buscar(url.toString(), {
      method: "GET",
      redirect: "error",
      signal: AbortSignal.timeout(10000),
      headers: { authorization: `Bearer ${token}`, accept: "application/json" },
    });
    if (res.status === 429) {
      const prazo = res.headers.get("retry-after");
      const data = prazo && /^\d+$/.test(prazo) ? agora() + Number(prazo) * 1000 : prazo ? Date.parse(prazo) : NaN;
      throw new ErroPausaMeta(Number.isFinite(data) && data > agora() ? data : agora() + 3600000);
    }
    if (!res.ok || !res.body || Number(res.headers.get("content-length") ?? 0) > 128000)
      throw Error("Leitura Meta não homologada.");
    const leitor = res.body.getReader(),
      partes: Uint8Array[] = [];
    let tamanho = 0;
    while (true) {
      const p = await leitor.read();
      if (p.done) break;
      tamanho += p.value.length;
      if (tamanho > 128000) {
        await leitor.cancel();
        throw Error("Resposta Meta fora do limite.");
      }
      partes.push(p.value);
    }
    return z
      .object({
        id: codigo,
        form_id: codigo,
        platform: z.enum(["facebook", "instagram"]).optional(),
        field_data: z
          .array(z.object({ name: z.string().max(100), values: z.array(z.string().max(1000)).max(5) }))
          .max(50),
      })
      .parse(JSON.parse(Buffer.concat(partes).toString("utf8")));
  }
  return {
    async configurar(tenantId: string, empresaId: string, habilitado: boolean, versao: number, ator: string) {
      z.uuid().parse(tenantId);
      z.uuid().parse(empresaId);
      z.number().int().nonnegative().parse(versao);
      if (!rotas.some((r) => r.tenantId === tenantId && r.empresaId === empresaId && (!habilitado || ativo(r))))
        throw Error("Página, formulário e credencial autorizados pendentes.");
      return c.repo.transacao(tenantId, async (tx) => {
        const atual = await tx.obter<{ versao: number }>("meta_leads_controle", empresaId, empresaId);
        if ((atual?.versao ?? 0) !== versao) throw Error("Controle alterado. Atualize a versão.");
        const controle = { versao: versao + 1, habilitado, ator, atualizadoEm: new Date(agora()).toISOString() };
        await tx.salvar("meta_leads_controle", empresaId, empresaId, controle);
        await tx.salvar("meta_leads_controle_auditoria", randomUUID(), empresaId, controle);
        return { versao: controle.versao, habilitado };
      });
    },
    async estado(tenantId: string, empresaId: string) {
      const controle = await c.repo.transacao(tenantId, (tx) =>
        tx.obter<{ habilitado: boolean; versao: number }>("meta_leads_controle", empresaId, empresaId),
      );
      return rotas
        .filter((r) => r.tenantId === tenantId && r.empresaId === empresaId)
        .map((r) => ({
          paginaId: r.paginaId,
          formularioId: r.formularioId,
          ativo: ativo(r) && controle?.habilitado !== false,
          negocio: r.negocio,
          empresaNome: r.empresaNome,
          versao: controle?.versao ?? 0,
        }));
    },
    verificar(q: Record<string, unknown>) {
      return q["hub.mode"] === "subscribe" &&
        typeof q["hub.verify_token"] === "string" &&
        igual(q["hub.verify_token"], c.verifyToken) &&
        typeof q["hub.challenge"] === "string" &&
        /^[a-zA-Z0-9_-]{1,200}$/.test(q["hub.challenge"])
        ? q["hub.challenge"]
        : null;
    },
    async receber(corpo: Buffer, assinatura?: string) {
      if (
        corpo.length > 256000 ||
        !assinatura ||
        !/^sha256=[a-f0-9]{64}$/.test(assinatura) ||
        !igual(assinatura, `sha256=${createHmac("sha256", c.appSecret).update(corpo).digest("hex")}`)
      )
        throw new ErroAssinaturaMeta("Webhook Meta recusado.");
      const d = z
        .object({
          object: z.literal("page"),
          entry: z
            .array(
              z.object({
                id: codigo,
                changes: z.array(z.object({ field: z.string().max(100), value: z.unknown() })).max(50),
              }),
            )
            .max(50),
        })
        .parse(JSON.parse(corpo.toString("utf8")));
      let aceitos = 0;
      for (const e of d.entry)
        for (const mudanca of e.changes) {
          if (mudanca.field !== "leadgen") continue;
          const v = z.object({ page_id: codigo, form_id: codigo, leadgen_id: codigo }).safeParse(mudanca.value);
          if (!v.success || e.id !== v.data.page_id) continue;
          const r = localizar(v.data.page_id, v.data.form_id);
          if (!r) continue;
          const id = createHash("sha256").update(`${r.tenantId}:${r.empresaId}:${v.data.leadgen_id}`).digest("hex");
          const novo = await c.repo.transacao(r.tenantId, async (tx) => {
            const controle = await tx.obter<{ habilitado: boolean }>("meta_leads_controle", r.empresaId, r.empresaId);
            if (controle?.habilitado === false || (await tx.obter("meta_lead_entrada", id, r.empresaId))) return false;
            await tx.salvar("meta_lead_entrada", id, r.empresaId, {
              id,
              paginaId: r.paginaId,
              formularioId: r.formularioId,
              leadExternoId: v.data.leadgen_id,
              estado: "pendente",
              tentativas: 0,
              tentarEm: 0,
              atualizadoEm: new Date(agora()).toISOString(),
            } satisfies Entrada);
            return true;
          });
          if (novo) aceitos++;
        }
      return { aceitos };
    },
    async processar(tenantId: string, empresaId: string) {
      z.uuid().parse(tenantId);
      z.uuid().parse(empresaId);
      const lista = await c.repo.transacao(tenantId, (tx) => tx.listar<Entrada>("meta_lead_entrada", empresaId));
      let processados = 0;
      for (const item of lista
        .filter(
          (i) => ["pendente", "falha", "processando"].includes(i.estado) && i.tentarEm <= agora() && i.tentativas < 5,
        )
        .slice(0, 5)) {
        const r = localizar(item.paginaId, item.formularioId);
        if (!r || r.tenantId !== tenantId || r.empresaId !== empresaId) continue;
        const adquirido = await c.repo.transacao(tenantId, async (tx) => {
          const controle = await tx.obter<{ habilitado: boolean }>("meta_leads_controle", empresaId, empresaId);
          if (controle?.habilitado === false) return false;
          const atual = await tx.obter<Entrada>("meta_lead_entrada", item.id, empresaId);
          if (!atual || atual.tentarEm > agora() || atual.estado === "entregue" || atual.estado === "sem_consentimento")
            return false;
          await tx.salvar("meta_lead_entrada", item.id, empresaId, {
            ...atual,
            estado: "processando",
            tentarEm: agora() + 60000,
            tentativas: atual.tentativas + 1,
          });
          return true;
        });
        if (!adquirido) continue;
        let estado: Entrada["estado"] = "falha";
        let tentarEm = agora() + 600000;
        try {
          const d = await lerLead(r, item.leadExternoId);
          if (d.id !== item.leadExternoId || d.form_id !== r.formularioId) throw Error("Origem incompatível.");
          const campo = (nome: string) => {
            const encontrados = d.field_data.filter((f) => f.name === nome);
            return encontrados.length === 1 && encontrados[0]?.values.length === 1
              ? encontrados[0].values[0]
              : undefined;
          };
          if (campo(r.campoConsentimento) !== r.valorConsentimento) estado = "sem_consentimento";
          else {
            const nome = z.string().trim().min(2).max(200).parse(campo("full_name"));
            const email = z.email().max(254).nullish().parse(campo("email")) ?? null;
            const telefone =
              z
                .string()
                .regex(/^\+?[\d ()-]{8,30}$/)
                .nullish()
                .parse(campo("phone_number")) ?? null;
            if (!email && !telefone) throw Error("Contato mínimo ausente.");
            const hash = item.id.slice(0, 32);
            const leadId = `${hash.slice(0, 8)}-${hash.slice(8, 12)}-4${hash.slice(13, 16)}-8${hash.slice(17, 20)}-${hash.slice(20, 32)}`;
            await c.entregar({
              tenantId,
              empresaId,
              empresaNome: r.empresaNome,
              negocio: r.negocio,
              leadId,
              nome,
              telefone,
              email,
              origem: d.platform ?? "facebook",
            });
            estado = "entregue";
          }
        } catch (e) {
          if (e instanceof ErroPausaMeta) tentarEm = e.retomarEm;
          /* Resposta, token, texto e contatos não integram o diagnóstico. */
        }
        await c.repo.transacao(tenantId, async (tx) => {
          const atual = await tx.obter<Entrada>("meta_lead_entrada", item.id, empresaId);
          if (!atual) throw Error("Entrada não encontrada.");
          await tx.salvar("meta_lead_entrada", item.id, empresaId, {
            ...atual,
            estado,
            atualizadoEm: new Date(agora()).toISOString(),
            tentarEm,
          });
          if (estado === "entregue")
            await tx.salvar("meta_lead_evidencia", item.id, empresaId, {
              formularioId: r.formularioId,
              politicaUrl: r.politicaUrl,
              politicaVersao: r.politicaVersao,
              finalidade: "atendimento",
              registradoEm: new Date(agora()).toISOString(),
            });
        });
        processados++;
      }
      return { processados };
    },
  };
}
