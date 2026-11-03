import { createHash, createHmac, randomBytes, randomUUID, timingSafeEqual } from "node:crypto";
import { Readable } from "node:stream";
import type { RepositorioRegistros } from "@plataforma/db";
import { z } from "zod";
import { criarCofre } from "./avisos-equipe.ts";
import { type ArquivosEstudio, chaveArquivo } from "./estudio-arquivos.ts";
import type { Projeto } from "./estudio-modelo.ts";
import {
  type AplicativoSocial,
  type CredencialSocial,
  criarProvedoresSociais,
  ErroPublicacaoSocial,
  type PreferenciasTikTok,
  type RedeSocial,
} from "./estudio-redes-provedores.ts";

const contaTipo = "imobiliaria.estudio.rede.conta",
  jobTipo = "imobiliaria.estudio.rede.publicacao",
  configTipo = "imobiliaria.estudio.rede.config";
export const regrasRedesSchema = z.object({
  automatico: z.boolean(),
  contas: z.array(z.string().regex(/^[a-f0-9]{64}$/)).max(12),
  maximoPorDia: z.number().int().min(1).max(15),
  intervaloMinutos: z.number().int().min(10).max(1440),
  republicarVersoes: z.boolean(),
  modeloLegenda: z.string().max(1800),
});
export type RegrasRedes = z.infer<typeof regrasRedesSchema>;
export const preferenciasTikTokSchema = z.object({
  privacidade: z.string().min(1).max(60),
  comentarios: z.boolean(),
  dueto: z.boolean(),
  costura: z.boolean(),
  marcaPropria: z.boolean(),
  parceria: z.boolean(),
  conteudoIA: z.boolean(),
  aceitouMusica: z.literal(true),
});
interface Conta extends Omit<CredencialSocial, "token" | "refresh"> {
  id: string;
  tokenCifrado: string;
  refreshCifrado?: string;
  ativo: boolean;
  atualizadoEm: string;
}
export type PublicacaoRede = {
  id: string;
  projetoId: string;
  renderId: string;
  arquivo: string;
  tamanho: number;
  duracao: number;
  contaId: string;
  rede: RedeSocial;
  legenda: string;
  estado:
    | "pendente"
    | "aguardando_usuario"
    | "enviando"
    | "processando"
    | "publicado"
    | "falhou"
    | "incerto"
    | "cancelado";
  fase: string;
  externo?: string;
  post?: string;
  url?: string;
  tiktok?: PreferenciasTikTok;
  criadoEm: string;
  atualizadoEm: string;
  ator: string;
  proximoEm: number;
  leaseAte?: number;
  erro?: string;
};
interface Config {
  regras: RegrasRedes;
  apps: Partial<Record<"meta" | "tiktok", AplicativoSocial>>;
}
const padrao: RegrasRedes = {
  automatico: true,
  contas: [],
  maximoPorDia: 3,
  intervaloMinutos: 60,
  republicarVersoes: false,
  modeloLegenda: "{titulo}\n{chamada}",
};
const hash = (s: string) => createHash("sha256").update(s).digest("hex");
export function criarRedesEstudio(c: {
  repo: RepositorioRegistros;
  arquivos?: ArquivosEstudio;
  segredo?: string;
  origem: string;
  env?: NodeJS.ProcessEnv;
  buscar?: typeof fetch;
  agora?: () => number;
}) {
  const cofre = criarCofre(c.segredo, "estudio-redes"),
    p = criarProvedoresSociais(c.buscar),
    agora = c.agora ?? Date.now;
  const origem = new URL(c.origem);
  if (origem.protocol !== "https:" || origem.username || origem.password)
    throw Error("Publicação exige endereço HTTPS.");
  const ler = <T>(tenant: string, empresa: string, tipo: string, id: string) =>
    c.repo.transacao(tenant, (tx) => tx.obter<T>(tipo, id, empresa));
  const gravar = <T>(tenant: string, empresa: string, tipo: string, id: string, r: T) =>
    c.repo.transacao(tenant, (tx) => tx.salvar(tipo, id, empresa, r));
  async function config(tenant: string, empresa: string) {
    return (await ler<Config>(tenant, empresa, configTipo, empresa)) ?? { regras: { ...padrao }, apps: {} };
  }
  async function aplicativo(tenant: string, empresa: string, provedor: "meta" | "tiktok") {
    const cfg = (await config(tenant, empresa)).apps[provedor];
    if (cfg) return { ...cfg, segredo: cofre.decifrar(cfg.segredo) };
    const e = c.env ?? {};
    if (provedor === "meta" && e.META_APP_ID && e.META_APP_SECRET && e.META_SOCIAL_GRAPH_VERSAO)
      return { id: e.META_APP_ID, segredo: e.META_APP_SECRET, versao: e.META_SOCIAL_GRAPH_VERSAO };
    if (provedor === "tiktok" && e.TIKTOK_CLIENT_KEY && e.TIKTOK_CLIENT_SECRET)
      return {
        id: e.TIKTOK_CLIENT_KEY,
        segredo: e.TIKTOK_CLIENT_SECRET,
        auditado: e.TIKTOK_APP_AUDITADO === "1",
        dominioVerificado: e.TIKTOK_DOMINIO_VERIFICADO === "1",
      };
    return null;
  }
  const redirect = (provedor: "meta" | "tiktok") =>
    new URL(`/api/estudio/redes/oauth/${provedor}/retorno`, origem).toString();
  function assinar(d: object) {
    if (!cofre.disponivel || !c.segredo) throw Error("Cofre da integração não configurado.");
    const b = Buffer.from(JSON.stringify(d)).toString("base64url");
    return `${b}.${createHmac("sha256", c.segredo)
      .update("redes:" + b)
      .digest("base64url")}`;
  }
  function verificar(token: string) {
    if (!c.segredo || token.length > 4000) throw Error("Autorização inválida.");
    const [b, s] = token.split(".");
    if (!b || !s) throw Error("Autorização inválida.");
    const a = Buffer.from(s, "base64url"),
      e = createHmac("sha256", c.segredo)
        .update("redes:" + b)
        .digest();
    if (a.length !== e.length || !timingSafeEqual(a, e)) throw Error("Autorização inválida.");
    return z
      .object({
        tenant: z.uuid(),
        empresa: z.uuid(),
        ate: z.number(),
        nonce: z.string().optional(),
        provedor: z.enum(["meta", "tiktok"]).optional(),
        ator: z.string().optional(),
        projeto: z.uuid().optional(),
        job: z.string().optional(),
      })
      .parse(JSON.parse(Buffer.from(b, "base64url").toString()));
  }
  async function credencial(tenant: string, empresa: string, id: string) {
    const a = await ler<Conta>(tenant, empresa, contaTipo, id);
    if (!a?.ativo) throw new ErroPublicacaoSocial("Conecte a conta antes de publicar.");
    let token = cofre.decifrar(a.tokenCifrado),
      refresh = a.refreshCifrado ? cofre.decifrar(a.refreshCifrado) : undefined;
    if (a.expiraEm < agora() + 60000) {
      if (a.rede !== "tiktok" || !refresh) throw new ErroPublicacaoSocial("A conexão expirou. Reconecte a conta.");
      const app = await aplicativo(tenant, empresa, "tiktok");
      if (!app) throw new ErroPublicacaoSocial("Aplicativo TikTok não configurado.");
      const n = await p.renovarTikTok(app, refresh);
      if (n.externo !== a.externo) throw Error("Conta diferente na renovação.");
      token = n.token;
      refresh = n.refresh;
      Object.assign(a, {
        tokenCifrado: cofre.cifrar(token),
        refreshCifrado: cofre.cifrar(refresh),
        expiraEm: n.expiraEm,
      });
      await gravar(tenant, empresa, contaTipo, id, a);
    }
    return {
      conta: a,
      credencial: { rede: a.rede, nome: a.nome, externo: a.externo, token, refresh, expiraEm: a.expiraEm },
    };
  }
  const servico = {
    async visao(tenant: string, empresa: string) {
      const cfg = await config(tenant, empresa),
        contas = await c.repo.transacao(tenant, (tx) => tx.listar<Conta>(contaTipo, empresa)),
        jobs = await c.repo.transacao(tenant, (tx) => tx.listar<PublicacaoRede>(jobTipo, empresa));
      return {
        cofre: cofre.disponivel,
        persistente: c.repo.modo === "postgres",
        agendador: c.env?.ESTUDIO_REDES_AGENDADAS === "1" && c.repo.modo === "postgres",
        regras: cfg.regras,
        aplicativos: {
          meta: { configurado: !!(await aplicativo(tenant, empresa, "meta")), retorno: redirect("meta") },
          tiktok: {
            configurado: !!(await aplicativo(tenant, empresa, "tiktok")),
            retorno: redirect("tiktok"),
            dominioMidia: new URL("/api/estudio/redes/midia", origem).toString(),
          },
        },
        contas: contas.filter((a) => a.ativo).map(({ id, rede, nome, expiraEm }) => ({ id, rede, nome, expiraEm })),
        publicacoes: jobs.sort((a, b) => b.criadoEm.localeCompare(a.criadoEm)).slice(0, 50),
      };
    },
    async salvarAplicativo(
      tenant: string,
      empresa: string,
      provedor: "meta" | "tiktok",
      dados: AplicativoSocial,
      ator: string,
    ) {
      z.string().min(4).max(300).parse(dados.id);
      z.string().min(10).max(4096).parse(dados.segredo);
      if (provedor === "meta")
        z.string()
          .regex(/^v\d{1,3}\.0$/)
          .parse(dados.versao);
      const cifrado = cofre.cifrar(dados.segredo);
      await c.repo.transacao(tenant, async (tx) => {
        const cfg = (await tx.obter<Config>(configTipo, empresa, empresa)) ?? { regras: { ...padrao }, apps: {} };
        cfg.apps[provedor] = { ...dados, segredo: cifrado };
        await tx.salvar(configTipo, empresa, empresa, cfg);
        await tx.salvar("imobiliaria.estudio.rede.auditoria", randomUUID(), empresa, {
          ator,
          acao: "configurou_aplicativo",
          provedor,
          em: new Date(agora()).toISOString(),
        });
      });
    },
    async salvarRegras(tenant: string, empresa: string, dados: RegrasRedes, ator: string) {
      const regras = regrasRedesSchema.parse(dados);
      await c.repo.transacao(tenant, async (tx) => {
        const cfg = (await tx.obter<Config>(configTipo, empresa, empresa)) ?? { regras: { ...padrao }, apps: {} };
        for (const id of regras.contas) {
          const a = await tx.obter<Conta>(contaTipo, id, empresa);
          if (!a?.ativo) throw Error("Uma conta selecionada não pertence a esta empresa.");
        }
        cfg.regras = regras;
        await tx.salvar(configTipo, empresa, empresa, cfg);
        await tx.salvar("imobiliaria.estudio.rede.auditoria", randomUUID(), empresa, {
          ator,
          acao: "salvou_regras",
          regras,
          em: new Date(agora()).toISOString(),
        });
      });
    },
    async conectar(tenant: string, empresa: string, provedor: "meta" | "tiktok", ator: string, projeto?: string) {
      const app = await aplicativo(tenant, empresa, provedor);
      if (!app) throw Error("Configure o aplicativo oficial desta rede na integração.");
      const nonce = randomBytes(32).toString("hex"),
        ate = agora() + 10 * 60000;
      await gravar(tenant, empresa, "imobiliaria.estudio.rede.oauth", nonce, { provedor, ator, ate, usado: false });
      const state = assinar({ tenant, empresa, provedor, ator, nonce, ate, projeto });
      const u = new URL(
        provedor === "meta"
          ? `https://www.facebook.com/${app.versao}/dialog/oauth`
          : "https://www.tiktok.com/v2/auth/authorize/",
      );
      u.searchParams.set(provedor === "meta" ? "client_id" : "client_key", app.id);
      u.searchParams.set("redirect_uri", redirect(provedor));
      u.searchParams.set("response_type", "code");
      u.searchParams.set("state", state);
      u.searchParams.set(
        "scope",
        provedor === "meta"
          ? "pages_show_list,pages_read_engagement,pages_manage_posts,instagram_basic,instagram_content_publish"
          : "user.info.basic,video.publish",
      );
      return { url: u.toString() };
    },
    async retorno(provedor: "meta" | "tiktok", code: string, state: string) {
      const d = verificar(state);
      if (d.provedor !== provedor || !d.nonce || d.ate < agora()) throw Error("Conexão expirada.");
      await c.repo.transacao(d.tenant, async (tx) => {
        const r = await tx.obter<{ usado: boolean; ate: number }>(
          "imobiliaria.estudio.rede.oauth",
          d.nonce!,
          d.empresa,
        );
        if (!r || r.usado || r.ate < agora()) throw Error("Conexão já utilizada ou expirada.");
        await tx.salvar("imobiliaria.estudio.rede.oauth", d.nonce!, d.empresa, { ...r, usado: true });
      });
      const app = await aplicativo(d.tenant, d.empresa, provedor);
      if (!app) throw Error("Aplicativo não configurado.");
      const contas = await p.trocarCodigo(provedor, app, z.string().min(1).max(4000).parse(code), redirect(provedor));
      for (const a of contas) {
        // IDs antigos continuam válidos somente para a empresa que já os possui.
        // Novas autorizações incluem os dois escopos para não substituir outra conexão.
        const legado = hash(`${a.rede}:${a.externo}`);
        const anterior = await ler<Conta>(d.tenant, d.empresa, contaTipo, legado);
        const id =
          anterior?.rede === a.rede && anterior.externo === a.externo
            ? legado
            : hash(`${d.tenant}:${d.empresa}:${a.rede}:${a.externo}`);
        const conta: Conta = {
          id,
          rede: a.rede,
          externo: a.externo,
          nome: a.nome.slice(0, 120),
          expiraEm: a.expiraEm,
          ativo: true,
          tokenCifrado: cofre.cifrar(a.token),
          refreshCifrado: a.refresh ? cofre.cifrar(a.refresh) : undefined,
          atualizadoEm: new Date(agora()).toISOString(),
        };
        await gravar(d.tenant, d.empresa, contaTipo, id, conta);
      }
      const u = new URL("/plataforma/estudio-videos", origem);
      if (d.projeto) u.searchParams.set("projeto", d.projeto);
      u.searchParams.set("redes", "conectadas");
      return u.toString();
    },
    async desconectar(tenant: string, empresa: string, id: string) {
      const a = await ler<Conta>(tenant, empresa, contaTipo, id);
      if (!a) throw Error("Conta não encontrada.");
      await gravar(tenant, empresa, contaTipo, id, { ...a, ativo: false, tokenCifrado: "", refreshCifrado: undefined });
    },
    async enfileirar(tenant: string, empresa: string, projeto: Projeto) {
      if (!cofre.disponivel || projeto.render?.estado !== "pronto" || !projeto.render.arquivo) return;
      const r = (await config(tenant, empresa)).regras;
      if (!r.automatico) return;
      await c.repo.transacao(tenant, async (tx) => {
        const anteriores = await tx.listar<PublicacaoRede>(jobTipo, empresa);
        for (const contaId of r.contas) {
          const conta = await tx.obter<Conta>(contaTipo, contaId, empresa);
          if (!conta?.ativo) continue;
          const id = hash(`${projeto.id}:${projeto.render!.id}:${contaId}`);
          if (await tx.obter(jobTipo, id, empresa)) continue;
          if (
            !r.republicarVersoes &&
            anteriores.some(
              (j) => j.projetoId === projeto.id && j.contaId === contaId && !["cancelado", "falhou"].includes(j.estado),
            )
          )
            continue;
          const texto = r.modeloLegenda
            .replaceAll("{titulo}", projeto.titulo)
            .replaceAll("{chamada}", projeto.chamada)
            .slice(0, 2200);
          const agoraIso = new Date(agora()).toISOString();
          const job: PublicacaoRede = {
            id,
            projetoId: projeto.id,
            renderId: projeto.render!.id,
            arquivo: projeto.render!.arquivo!,
            tamanho: projeto.render!.tamanho ?? 0,
            duracao: projeto.duracao,
            contaId,
            rede: conta.rede,
            legenda: texto,
            estado: conta.rede === "tiktok" ? "aguardando_usuario" : "pendente",
            fase: "novo",
            criadoEm: agoraIso,
            atualizadoEm: agoraIso,
            ator: "regra_automatica",
            proximoEm: agora(),
          };
          await tx.salvar(jobTipo, id, empresa, job);
        }
      });
    },
    async prepararTikTok(tenant: string, empresa: string, id: string) {
      const j = await ler<PublicacaoRede>(tenant, empresa, jobTipo, id);
      if (j?.rede !== "tiktok" || j.estado !== "aguardando_usuario")
        throw Error("Publicação TikTok não disponível para revisão.");
      const a = await credencial(tenant, empresa, j.contaId);
      return {
        criador: await p.criador(a.credencial.token),
        publicacao: j,
        aplicativo: await aplicativo(tenant, empresa, "tiktok").then((a) => ({
          auditado: !!a?.auditado,
          dominioVerificado: !!a?.dominioVerificado,
        })),
      };
    },
    async confirmarTikTok(
      tenant: string,
      empresa: string,
      id: string,
      op: PreferenciasTikTok,
      legenda: string,
      ator: string,
    ) {
      const d = await this.prepararTikTok(tenant, empresa, id);
      const prefs = preferenciasTikTokSchema.parse(op);
      if (!d.criador.privacy_level_options.includes(prefs.privacidade))
        throw Error("Privacidade não disponível nesta conta.");
      const j = d.publicacao;
      await gravar(tenant, empresa, jobTipo, id, {
        ...j,
        estado: "pendente",
        tiktok: prefs,
        legenda: z.string().max(2200).parse(legenda),
        ator,
        atualizadoEm: new Date(agora()).toISOString(),
      });
    },
    async cancelar(tenant: string, empresa: string, id: string) {
      await c.repo.transacao(tenant, async (tx) => {
        const j = await tx.obter<PublicacaoRede>(jobTipo, id, empresa);
        if (!j || !["pendente", "aguardando_usuario", "falhou"].includes(j.estado))
          throw Error("Um envio iniciado na rede não pode ser cancelado nesta tela.");
        await tx.salvar(jobTipo, id, empresa, {
          ...j,
          estado: "cancelado",
          atualizadoEm: new Date(agora()).toISOString(),
        });
      });
    },
    async processar(tenant: string, empresa: string) {
      const cfg = await config(tenant, empresa);
      if (!cfg.regras.automatico) return false;
      const job = await c.repo.transacao(tenant, async (tx) => {
        const lista = await tx.listar<PublicacaoRede>(jobTipo, empresa);
        for (const j of lista) {
          if (j.estado === "enviando" && (j.leaseAte ?? 0) < agora()) {
            j.estado = "incerto";
            j.atualizadoEm = new Date(agora()).toISOString();
            j.erro = "Um envio foi interrompido. Confira a rede antes de criar outra publicação.";
            await tx.salvar(jobTipo, j.id, empresa, j);
          }
        }
        for (const j of lista) {
          if (j.estado === "processando" && Date.parse(j.criadoEm) < agora() - 86400000) {
            j.estado = "incerto";
            j.erro = "A rede não finalizou o envio em 24 horas. Confira o status antes de repetir.";
            j.atualizadoEm = new Date(agora()).toISOString();
            await tx.salvar(jobTipo, j.id, empresa, j);
          }
        }
        const j = lista
          .filter((j) => ["pendente", "processando"].includes(j.estado) && j.proximoEm <= agora())
          .sort((a, b) => a.criadoEm.localeCompare(b.criadoEm))[0];
        if (!j) return null;
        if (j.estado === "pendente") {
          const recentes = lista.filter(
            (p) =>
              p.contaId === j.contaId &&
              p.id !== j.id &&
              ["publicado", "enviando", "processando", "incerto"].includes(p.estado) &&
              Date.parse(p.atualizadoEm) > agora() - 86400000,
          );
          if (
            recentes.length >= cfg.regras.maximoPorDia ||
            recentes.some((p) => Date.parse(p.atualizadoEm) > agora() - cfg.regras.intervaloMinutos * 60000)
          ) {
            j.proximoEm = agora() + cfg.regras.intervaloMinutos * 60000;
            await tx.salvar(jobTipo, j.id, empresa, j);
            return null;
          }
        }
        j.estado = "enviando";
        j.leaseAte = agora() + 120000;
        await tx.salvar(jobTipo, j.id, empresa, j);
        return j;
      });
      if (!job) return false;
      try {
        const a = await credencial(tenant, empresa, job.contaId),
          app = await aplicativo(tenant, empresa, job.rede === "tiktok" ? "tiktok" : "meta");
        if (!app) throw new ErroPublicacaoSocial("Aplicativo da rede não configurado.");
        const token = assinar({ tenant, empresa, job: job.id, ate: agora() + 6 * 3600000 });
        const midia = new URL("/api/estudio/redes/midia", origem);
        midia.searchParams.set("autorizacao", token);
        const etapa = await p.etapa(app, a.credencial, {
          fase: job.fase,
          externo: job.externo,
          post: job.post,
          urlMidia: midia.toString(),
          legenda: job.legenda,
          duracao: job.duracao,
          tiktok: job.tiktok,
        });
        Object.assign(job, etapa, {
          estado: etapa.pronto ? "publicado" : "processando",
          proximoEm: agora() + 30000,
          atualizadoEm: new Date(agora()).toISOString(),
          leaseAte: undefined,
          erro: undefined,
        });
        await gravar(tenant, empresa, jobTipo, job.id, job);
      } catch (e) {
        const erro =
          e instanceof ErroPublicacaoSocial
            ? e
            : new ErroPublicacaoSocial("A operação não pôde ser confirmada. Confira a conexão antes de repetir.", true);
        Object.assign(job, {
          estado: erro.retomarEm ? "processando" : erro.incerto ? "incerto" : "falhou",
          proximoEm: erro.retomarEm ?? agora() + 900000,
          erro: erro.message,
          leaseAte: undefined,
          atualizadoEm: new Date(agora()).toISOString(),
        });
        await gravar(tenant, empresa, jobTipo, job.id, job);
      }
      return true;
    },
    async preview(tenant: string, empresa: string, id: string) {
      const j = await ler<PublicacaoRede>(tenant, empresa, jobTipo, id);
      if (!j || !c.arquivos) throw Error("Vídeo não encontrado.");
      const chave = chaveArquivo(tenant, empresa, j.projetoId, j.arquivo);
      return c.arquivos.abrir ? c.arquivos.abrir(chave) : Readable.from(await c.arquivos.ler(chave));
    },
    async midia(token: string) {
      const d = verificar(token);
      if (d.ate < agora() || !d.job) throw Error("Acesso ao vídeo expirado.");
      const j = await ler<PublicacaoRede>(d.tenant, d.empresa, jobTipo, d.job);
      if (!j || j.estado === "cancelado" || !c.arquivos) throw Error("Vídeo não disponível.");
      const conta = await ler<Conta>(d.tenant, d.empresa, contaTipo, j.contaId);
      if (!conta?.ativo) throw Error("Conexão removida.");
      const chave = chaveArquivo(d.tenant, d.empresa, j.projetoId, j.arquivo);
      return {
        tamanho: j.tamanho,
        abrir: () =>
          c.arquivos!.abrir ? c.arquivos!.abrir(chave) : c.arquivos!.ler(chave).then((b) => Readable.from(b)),
      };
    },
  };
  return servico;
}
export type ServicoRedesEstudio = ReturnType<typeof criarRedesEstudio>;
