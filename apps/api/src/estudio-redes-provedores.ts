import { z } from "zod";

export type RedeSocial = "instagram" | "facebook" | "tiktok";
export type AplicativoSocial = {
  id: string;
  segredo: string;
  versao?: string;
  auditado?: boolean;
  dominioVerificado?: boolean;
};
export type CredencialSocial = {
  rede: RedeSocial;
  externo: string;
  nome: string;
  token: string;
  refresh?: string;
  expiraEm: number;
};
export type PreferenciasTikTok = {
  privacidade: string;
  comentarios: boolean;
  dueto: boolean;
  costura: boolean;
  marcaPropria: boolean;
  parceria: boolean;
  conteudoIA: boolean;
  aceitouMusica: boolean;
};
export type EtapaPublicacao = { fase: string; externo?: string; post?: string; url?: string; pronto?: boolean };
export class ErroPublicacaoSocial extends Error {
  readonly incerto: boolean;
  readonly retomarEm?: number;
  constructor(m: string, incerto = false, retomarEm?: number) {
    super(m);
    this.incerto = incerto;
    this.retomarEm = retomarEm;
  }
}
const id = z.string().regex(/^\d{3,40}$/);
const dadosTikTokSchema = z.object({
  user: z.object({ display_name: z.string(), open_id: z.string().optional() }).optional(),
  creator_nickname: z.string().optional(),
  privacy_level_options: z.array(z.string()).optional(),
  comment_disabled: z.boolean().optional(),
  duet_disabled: z.boolean().optional(),
  stitch_disabled: z.boolean().optional(),
  max_video_post_duration_sec: z.number().optional(),
  publish_id: z.string().optional(),
  status: z.string().optional(),
  publicaly_available_post_id: z.array(z.union([z.string(), z.number()])).optional(),
});
const paginaSchema = z.object({
  id: z.string(),
  name: z.string(),
  access_token: z.string(),
  tasks: z.array(z.string()).optional(),
  instagram_business_account: z.object({ id: z.string() }).optional(),
});
const respostaSchema = z.object({
  error: z.object({ code: z.union([z.string(), z.number()]).optional() }).optional(),
  access_token: z.string().optional(),
  refresh_token: z.string().optional(),
  expires_in: z.number().positive().optional(),
  open_id: z.string().optional(),
  scope: z.string().optional(),
  id: z.string().optional(),
  video_id: z.string().optional(),
  username: z.string().optional(),
  permalink: z.string().optional(),
  status_code: z.string().optional(),
  success: z.boolean().optional(),
  status: z
    .object({
      video_status: z.string().optional(),
      publishing_phase: z.object({ status: z.string().optional() }).optional(),
    })
    .optional(),
  data: z.union([z.array(paginaSchema), dadosTikTokSchema]).optional(),
});
function linkInstagram(v: unknown) {
  if (typeof v !== "string") return undefined;
  try {
    const u = new URL(v);
    return u.protocol === "https:" &&
      !u.username &&
      !u.password &&
      !u.port &&
      ["www.instagram.com", "instagram.com"].includes(u.hostname)
      ? u.toString()
      : undefined;
  } catch {
    return undefined;
  }
}
export function criarProvedoresSociais(buscar: typeof fetch = fetch) {
  async function json(url: string, init: RequestInit = {}, somenteConsulta = false) {
    let r: Response;
    try {
      r = await buscar(url, { ...init, redirect: "error", signal: AbortSignal.timeout(30000) });
    } catch {
      throw new ErroPublicacaoSocial(
        "A rede não confirmou a operação. Confira a publicação antes de repetir.",
        init.method === "POST" && !somenteConsulta,
        init.method !== "POST" || somenteConsulta ? Date.now() + 30000 : undefined,
      );
    }
    if (r.status === 429) {
      const seg = Number(r.headers.get("retry-after"));
      throw new ErroPublicacaoSocial(
        "A rede solicitou uma pausa.",
        false,
        Date.now() + (Number.isFinite(seg) && seg > 0 ? seg : 900) * 1000,
      );
    }
    if (r.status >= 500)
      throw new ErroPublicacaoSocial(
        "A rede não confirmou a operação. Consulte o status antes de repetir.",
        init.method === "POST" && !somenteConsulta,
        init.method !== "POST" || somenteConsulta ? Date.now() + 30000 : undefined,
      );
    if (!r.ok)
      throw new ErroPublicacaoSocial(
        r.status === 401 || r.status === 403
          ? "Reconecte a conta e confira as permissões de publicação."
          : "A rede recusou a operação. Confira os requisitos da conta e do vídeo.",
        false,
      );
    if (Number(r.headers.get("content-length")) > 1024 * 1024)
      throw new ErroPublicacaoSocial("Resposta da rede acima do limite.");
    if (!r.body) throw new ErroPublicacaoSocial("Resposta vazia da rede.", init.method === "POST" && !somenteConsulta);
    const blocos: Uint8Array[] = [];
    let total = 0;
    const leitor = r.body.getReader();
    try {
      while (true) {
        const v = await leitor.read();
        if (v.done) break;
        total += v.value.length;
        if (total > 1024 * 1024) {
          await leitor.cancel();
          throw new ErroPublicacaoSocial("Resposta da rede acima do limite.");
        }
        blocos.push(v.value);
      }
    } finally {
      leitor.releaseLock();
    }

    const j = respostaSchema.parse(JSON.parse(Buffer.concat(blocos).toString("utf8")));
    if (j.error && j.error.code !== "ok")
      throw new ErroPublicacaoSocial(
        "A rede não autorizou a operação. Confira a conexão e a aprovação do aplicativo.",
        init.method === "POST" && !somenteConsulta,
      );
    if (j.success === false) throw new ErroPublicacaoSocial("A rede não confirmou o envio.");
    return j;
  }
  const form = (body: Record<string, string>) => ({
    "content-type": "application/x-www-form-urlencoded",
    body: new URLSearchParams(body),
  });
  async function graph(app: AplicativoSocial, token: string, path: string, body?: Record<string, string>) {
    if (!/^v\d{1,3}\.0$/.test(app.versao ?? "") || !/^([0-9]{3,40}|me)(\/[a-z_]+)?$/.test(path))
      throw Error("Referência Meta inválida.");
    const url = new URL(`https://graph.facebook.com/${app.versao}/${path}`);

    return json(url.toString(), {
      method: body ? "POST" : "GET",
      headers: {
        authorization: `Bearer ${token}`,
        ...(body ? { "content-type": "application/x-www-form-urlencoded" } : {}),
      },
      body: body ? new URLSearchParams(body) : undefined,
    });
  }
  async function consultaGraph(app: AplicativoSocial, token: string, externo: string, fields: string) {
    if (!id.safeParse(externo).success) throw Error("Identificador Meta inválido.");
    const url = new URL(`https://graph.facebook.com/${app.versao}/${externo}`);
    url.searchParams.set("fields", fields);
    return json(url.toString(), { headers: { authorization: `Bearer ${token}` } });
  }
  async function tik(token: string, path: string, body: unknown) {
    const r = await json(
      `https://open.tiktokapis.com/v2/${path}/`,
      {
        method: "POST",
        headers: { authorization: `Bearer ${token}`, "content-type": "application/json" },
        body: JSON.stringify(body),
      },
      path.endsWith("/query") || path.endsWith("/fetch"),
    );
    return { ...r, data: !Array.isArray(r.data) ? r.data : undefined };
  }
  return {
    async trocarCodigo(
      provedor: "meta" | "tiktok",
      app: AplicativoSocial,
      code: string,
      redirect: string,
    ): Promise<CredencialSocial[]> {
      if (provedor === "meta") {
        const f = form({ client_id: app.id, client_secret: app.segredo, redirect_uri: redirect, code });
        const token = await json(`https://graph.facebook.com/${app.versao}/oauth/access_token`, {
          method: "POST",
          headers: { "content-type": f["content-type"] },
          body: f.body,
        });
        if (typeof token.access_token !== "string") throw Error("A Meta não confirmou a conexão.");
        const longForm = form({
          grant_type: "fb_exchange_token",
          client_id: app.id,
          client_secret: app.segredo,
          fb_exchange_token: token.access_token,
        });
        const longo = await json(`https://graph.facebook.com/${app.versao}/oauth/access_token`, {
          method: "POST",
          headers: { "content-type": longForm["content-type"] },
          body: longForm.body,
        });
        if (typeof longo.access_token !== "string") throw Error("A Meta não confirmou a validade da conexão.");
        const url = new URL(`https://graph.facebook.com/${app.versao}/me/accounts`);
        url.searchParams.set("fields", "id,name,access_token,tasks,instagram_business_account");
        url.searchParams.set("limit", "100");
        const paginas = await json(url.toString(), { headers: { authorization: `Bearer ${longo.access_token}` } }),
          contas: CredencialSocial[] = [];
        for (const p of (Array.isArray(paginas.data) ? paginas.data : []).slice(0, 100)) {
          if (!id.safeParse(p.id).success || typeof p.access_token !== "string" || typeof p.name !== "string") continue;
          if (
            !Array.isArray(p.tasks) ||
            !p.tasks.some((t: string) =>
              ["CREATE_CONTENT", "MANAGE", "PROFILE_PLUS_CREATE_CONTENT", "PROFILE_PLUS_FULL_CONTROL"].includes(t),
            )
          )
            continue;
          const expiraEm = Date.now() + Math.min(Number(longo.expires_in) || 5184000, 5184000) * 1000;
          contas.push({ rede: "facebook", externo: p.id, nome: p.name, token: p.access_token, expiraEm });
          if (p.instagram_business_account && id.safeParse(p.instagram_business_account.id).success) {
            const ig = await consultaGraph(app, p.access_token, p.instagram_business_account.id, "id,username");
            contas.push({
              rede: "instagram",
              externo: p.instagram_business_account.id,
              nome: ig.username ?? p.name,
              token: p.access_token,
              expiraEm,
            });
          }
        }
        if (!contas.length) throw Error("Nenhuma página com permissão de criar conteúdo foi autorizada.");
        return contas;
      }
      const f = form({
        client_key: app.id,
        client_secret: app.segredo,
        code,
        grant_type: "authorization_code",
        redirect_uri: redirect,
      });
      const t = await json("https://open.tiktokapis.com/v2/oauth/token/", {
        method: "POST",
        headers: { "content-type": f["content-type"] },
        body: f.body,
      });
      if (
        typeof t.access_token !== "string" ||
        typeof t.open_id !== "string" ||
        !String(t.scope).split(",").includes("video.publish")
      )
        throw Error("TikTok: autorização video.publish pendente.");
      const perfil = await json("https://open.tiktokapis.com/v2/user/info/?fields=open_id,display_name", {
        headers: { authorization: `Bearer ${t.access_token}` },
      });
      return [
        {
          rede: "tiktok",
          externo: t.open_id,
          nome: (!Array.isArray(perfil.data) ? perfil.data?.user?.display_name : undefined) ?? "Conta TikTok",
          token: t.access_token,
          refresh: t.refresh_token,
          expiraEm: Date.now() + Number(t.expires_in ?? 3600) * 1000,
        },
      ];
    },
    async renovarTikTok(app: AplicativoSocial, refresh: string) {
      const f = form({
        client_key: app.id,
        client_secret: app.segredo,
        refresh_token: refresh,
        grant_type: "refresh_token",
      });
      const t = await json("https://open.tiktokapis.com/v2/oauth/token/", {
        method: "POST",
        headers: { "content-type": f["content-type"] },
        body: f.body,
      });
      if (typeof t.access_token !== "string" || typeof t.refresh_token !== "string") throw Error("Reconecte o TikTok.");
      return {
        token: t.access_token as string,
        refresh: t.refresh_token as string,
        externo: t.open_id as string,
        expiraEm: Date.now() + Number(t.expires_in ?? 3600) * 1000,
      };
    },
    async criador(token: string) {
      const j = await tik(token, "post/publish/creator_info/query", {});
      return z
        .object({
          creator_nickname: z.string(),
          privacy_level_options: z.array(z.string()),
          comment_disabled: z.boolean(),
          duet_disabled: z.boolean(),
          stitch_disabled: z.boolean(),
          max_video_post_duration_sec: z.number().positive(),
        })
        .parse(j.data);
    },
    async etapa(
      app: AplicativoSocial,
      conta: CredencialSocial,
      p: {
        fase: string;
        externo?: string;
        post?: string;
        urlMidia: string;
        legenda: string;
        duracao: number;
        tiktok?: PreferenciasTikTok;
      },
    ): Promise<EtapaPublicacao> {
      if (conta.rede === "instagram") {
        if (!p.externo) {
          const r = await graph(app, conta.token, `${conta.externo}/media`, {
            media_type: "REELS",
            video_url: p.urlMidia,
            caption: p.legenda,
            share_to_feed: "true",
          });
          return { fase: "preparando", externo: id.parse(r.id) };
        }
        const status = await consultaGraph(app, conta.token, p.externo, "status_code");
        if (status.status_code === "PUBLISHED") return { fase: "publicado", externo: p.externo, pronto: true };
        if (status.status_code === "ERROR" || status.status_code === "EXPIRED")
          throw new ErroPublicacaoSocial("O Instagram recusou o processamento do vídeo.");
        if (status.status_code !== "FINISHED") return { fase: "preparando", externo: p.externo };
        const r = await graph(app, conta.token, `${conta.externo}/media_publish`, { creation_id: p.externo });
        const post = id.parse(r.id),
          m = await consultaGraph(app, conta.token, post, "permalink").catch(() => null);
        const url = linkInstagram(m?.permalink);
        return { fase: "publicado", externo: p.externo, post, url, pronto: true };
      }
      if (conta.rede === "facebook") {
        if (p.duracao > 90)
          throw new ErroPublicacaoSocial("Para este conector de Reels, exporte uma versão de até 90 segundos.");
        if (!p.externo) {
          const r = await graph(app, conta.token, `${conta.externo}/video_reels`, { upload_phase: "start" });
          return { fase: "criado", externo: id.parse(r.video_id) };
        }
        if (p.fase === "criado") {
          await json(`https://rupload.facebook.com/video-upload/${app.versao}/${id.parse(p.externo)}`, {
            method: "POST",
            headers: { authorization: `OAuth ${conta.token}`, file_url: p.urlMidia },
          });
          return { fase: "enviado", externo: p.externo };
        }
        if (p.fase === "enviado") {
          await graph(app, conta.token, `${conta.externo}/video_reels`, {
            upload_phase: "finish",
            video_id: p.externo,
            video_state: "PUBLISHED",
            description: p.legenda,
          });
          return { fase: "processando", externo: p.externo };
        }
        const r = await consultaGraph(app, conta.token, p.externo, "status");
        if (r.status?.publishing_phase?.status === "complete")
          return {
            fase: "publicado",
            externo: p.externo,
            post: p.externo,
            url: `https://www.facebook.com/reel/${p.externo}`,
            pronto: true,
          };
        if (r.status?.video_status === "error")
          throw new ErroPublicacaoSocial("O Facebook recusou o processamento do vídeo.");
        return { fase: "processando", externo: p.externo };
      }
      if (!p.externo) {
        const info = await this.criador(conta.token),
          op = p.tiktok;
        if (op && !op.marcaPropria && !op.parceria)
          throw new ErroPublicacaoSocial("Identifique a divulgação comercial antes de enviar.");
        if (!op?.aceitouMusica || !op.privacidade || !info.privacy_level_options.includes(op.privacidade))
          throw new ErroPublicacaoSocial("Escolha a privacidade e confirme o envio na tela do TikTok.");
        if (!app.auditado && op.privacidade !== "SELF_ONLY")
          throw new ErroPublicacaoSocial("Publicação pública aguarda auditoria do aplicativo no TikTok.");
        if (!app.dominioVerificado)
          throw new ErroPublicacaoSocial("Verifique o domínio de mídia no TikTok antes de enviar.");
        if (p.duracao > info.max_video_post_duration_sec)
          throw new ErroPublicacaoSocial("O vídeo ultrapassa a duração permitida nesta conta TikTok.");
        if (
          (op.comentarios && info.comment_disabled) ||
          (op.dueto && info.duet_disabled) ||
          (op.costura && info.stitch_disabled) ||
          (op.parceria && op.privacidade === "SELF_ONLY")
        )
          throw new ErroPublicacaoSocial("As opções não são permitidas pela conta TikTok.");
        const r = await tik(conta.token, "post/publish/video/init", {
          post_info: {
            title: p.legenda,
            privacy_level: op.privacidade,
            disable_comment: !op.comentarios,
            disable_duet: !op.dueto,
            disable_stitch: !op.costura,
            brand_content_toggle: op.parceria,
            brand_organic_toggle: op.marcaPropria,
            is_aigc: op.conteudoIA,
          },
          source_info: { source: "PULL_FROM_URL", video_url: p.urlMidia },
        });
        if (typeof r.data?.publish_id !== "string")
          throw new ErroPublicacaoSocial("TikTok não confirmou o envio.", true);
        return { fase: "processando", externo: r.data.publish_id };
      }
      const r = await tik(conta.token, "post/publish/status/fetch", { publish_id: p.externo });
      if (r.data?.status === "PUBLISH_COMPLETE")
        return {
          fase: "publicado",
          externo: p.externo,
          post: String(r.data.publicaly_available_post_id?.[0] ?? p.externo),
          pronto: true,
        };
      if (r.data?.status === "FAILED")
        throw new ErroPublicacaoSocial(
          "O TikTok recusou o processamento. Confira a conta e os requisitos do conteúdo.",
        );
      return { fase: "processando", externo: p.externo };
    },
  };
}
