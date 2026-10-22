import { createHash } from "node:crypto";
import type { RepositorioRegistros } from "@plataforma/db";
import { TRPCError } from "@trpc/server";
import { z } from "zod";

export const evidenciasHarvey = z.object({
  setor: z.boolean(),
  regiao: z.boolean(),
  necessidade: z.boolean(),
  fonte: z.boolean(),
});
const prospecto = z.object({
  id: z.string().trim().min(1).max(120),
  company: z.string().trim().min(2).max(180),
  industry: z.string().trim().max(180).default(""),
  source_url: z.string().trim().max(1000).default(""),
  status: z.enum(["new", "contacted", "replied", "meeting", "closed", "lost"]).default("new"),
});
export const loteHarvey = z.array(prospecto).min(1).max(100);
const criterios = [
  ["setor", 25, "Setor compatível confirmado"],
  ["regiao", 25, "Região de atuação confirmada"],
  ["necessidade", 30, "Necessidade comercial confirmada"],
  ["fonte", 20, "Fonte revisada pela equipe"],
] as const;
export interface ProspectoComercial {
  id: string;
  empresaId: string;
  externoId: string;
  nome: string;
  setor: string;
  fonte: string;
  estadoOrigem: z.infer<typeof prospecto>["status"];
  versao: number;
  pontuacao: number;
  evidencias: z.infer<typeof evidenciasHarvey>;
  motivos: string[];
  texto: string;
  aprovacao: { por: string; em: string; versao: number } | null;
  historico: { acao: string; por: string; em: string }[];
}
function fontePublica(bruto: string) {
  try {
    const u = new URL(bruto);
    if (u.protocol !== "https:" || u.username || u.password) return "";
    // Reter origem, sem query, fragmento ou caminho que possa conter dados pessoais.
    return u.origin;
  } catch {
    return "";
  }
}
const erro = (code: "NOT_FOUND" | "CONFLICT" | "BAD_REQUEST", message: string) => new TRPCError({ code, message });
/** Ponte de dados, sem chamadas ao runtime Python ou a canais externos. */
export class ComercialHarvey {
  private repo: RepositorioRegistros;
  constructor(repo: RepositorioRegistros) {
    this.repo = repo;
  }
  listar(tenant: string, empresa: string) {
    return this.repo.transacao(tenant, (tx) => tx.listar<ProspectoComercial>("harvey_prospecto", empresa));
  }
  async importar(tenant: string, empresa: string, entrada: unknown, ator: string) {
    const itens = loteHarvey.parse(entrada);
    return this.repo.transacao(tenant, async (tx) => {
      let importados = 0,
        repetidos = 0;
      for (const item of itens) {
        const id = createHash("sha256")
          .update(JSON.stringify([empresa, item.id]))
          .digest("hex");
        const anterior = await tx.obter<ProspectoComercial>("harvey_prospecto", id);
        if (anterior) {
          repetidos++;
          // Estado externo mais restritivo invalida aprovação sem apagar revisão local.
          if (item.status !== "new" && item.status !== anterior.estadoOrigem) {
            anterior.estadoOrigem = item.status;
            anterior.aprovacao = null;
            anterior.versao++;
            anterior.historico.push({ acao: "estado_origem_atualizado", por: ator, em: new Date().toISOString() });
            await tx.salvar("harvey_prospecto", id, empresa, anterior);
          }
          continue;
        }
        if ((await tx.listar<ProspectoComercial>("harvey_prospecto", empresa)).length >= 1000)
          throw erro("BAD_REQUEST", "Limite do piloto: 1.000 empresas. Revise os registros antes de importar mais.");
        const valor: ProspectoComercial = {
          id,
          empresaId: empresa,
          externoId: item.id,
          nome: item.company,
          setor: item.industry,
          fonte: fontePublica(item.source_url),
          estadoOrigem: item.status,
          versao: 1,
          pontuacao: 0,
          evidencias: { setor: false, regiao: false, necessidade: false, fonte: false },
          motivos: [],
          texto: "",
          aprovacao: null,
          historico: [{ acao: "importado_harvey", por: ator, em: new Date().toISOString() }],
        };
        await tx.salvar("harvey_prospecto", id, empresa, valor);
        importados++;
      }
      return { importados, repetidos };
    });
  }
  private alterar(tenant: string, empresa: string, id: string, versao: number, fn: (r: ProspectoComercial) => void) {
    return this.repo.transacao(tenant, async (tx) => {
      const r = await tx.obter<ProspectoComercial>("harvey_prospecto", id);
      if (!r || r.empresaId !== empresa) throw erro("NOT_FOUND", "Empresa prospectada não encontrada.");
      if (r.versao !== versao) throw erro("CONFLICT", "Este registro mudou. Atualize a lista antes de revisar.");
      fn(r);
      r.versao++;
      r.historico = r.historico.slice(-100);
      await tx.salvar("harvey_prospecto", id, empresa, r);
      return r;
    });
  }
  revisar(
    tenant: string,
    empresa: string,
    id: string,
    versao: number,
    entrada: z.infer<typeof evidenciasHarvey>,
    texto: string,
    ator: string,
  ) {
    const evidencias = evidenciasHarvey.parse(entrada);
    const mensagem = z.string().trim().min(10).max(2000).parse(texto);
    return this.alterar(tenant, empresa, id, versao, (r) => {
      if (evidencias.fonte && !r.fonte)
        throw erro("BAD_REQUEST", "A origem HTTPS precisa estar disponível para confirmar a fonte.");
      r.evidencias = evidencias;
      r.pontuacao = criterios.reduce((s, [chave, peso]) => s + (evidencias[chave] ? peso : 0), 0);
      r.motivos = criterios.filter(([chave]) => evidencias[chave]).map(([, , motivo]) => motivo);
      r.texto = mensagem;
      r.aprovacao = null;
      r.historico.push({ acao: "revisado", por: ator, em: new Date().toISOString() });
    });
  }
  aprovar(tenant: string, empresa: string, id: string, versao: number, ator: string) {
    return this.alterar(tenant, empresa, id, versao, (r) => {
      if (r.estadoOrigem !== "new" || !r.evidencias.fonte || !r.evidencias.necessidade || r.pontuacao < 70 || !r.texto)
        throw erro(
          "BAD_REQUEST",
          "Confirme fonte e necessidade, pontuação mínima 70 e texto. Contatos já abordados ficam bloqueados.",
        );
      r.aprovacao = { por: ator, em: new Date().toISOString(), versao: r.versao + 1 };
      r.historico.push({ acao: "texto_aprovado_sem_envio", por: ator, em: new Date().toISOString() });
    });
  }
}
