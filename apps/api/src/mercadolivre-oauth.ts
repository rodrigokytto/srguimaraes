import { createHash, createHmac, randomBytes, timingSafeEqual } from "node:crypto";
import type { RepositorioRegistros } from "@plataforma/db";
import { z } from "zod";
import { criarCofre } from "./avisos-equipe.ts";
import { requisitarHttpsPublico } from "./https-publico.ts";
export const RETORNO_MERCADO_LIVRE = "https://nossaguimaraes.kytto.com.br/integracoes/mercadolivre/callback";
const hash = (v: string) => createHash("sha256").update(v).digest("hex");
const nonce = () => randomBytes(32).toString("base64url");
const estadoEntrada = z
  .object({ tenant: z.uuid(), empresa: z.uuid(), nonce: z.string().regex(/^[\w-]{43}$/), expira: z.number().int() })
  .strict();
const respostaToken = z.object({
  access_token: z.string().min(1).max(4000),
  refresh_token: z.string().min(1).max(4000),
  expires_in: z.number().int().min(60).max(86400),
  scope: z.string().max(2000),
  user_id: z.union([z.string().regex(/^\d+$/), z.number().int().positive().max(Number.MAX_SAFE_INTEGER)]),
});
type Token = z.infer<typeof respostaToken>;
type Conexao = {
  appId: string;
  cifrado: string;
  expira: number;
  geracao: string;
  conectadoEm: string;
  reconectar?: boolean;
};
type Pedido = { verificador: string; cookieHash: string; usado: boolean; ator: string };
type MotivoOAuthMercadoLivre =
  | "expirada"
  | "navegador"
  | "substituida"
  | "utilizada"
  | "permissao"
  | "aplicacao"
  | "codigo"
  | "provedor"
  | "invalida"
  | "interna"
  | "rede"
  | "resposta";
export class ErroOAuthMercadoLivre extends Error {
  readonly motivo: MotivoOAuthMercadoLivre;
  constructor(motivo: MotivoOAuthMercadoLivre, mensagem: string) {
    super(mensagem);
    this.motivo = motivo;
  }
}
class ErroProvedor extends ErroOAuthMercadoLivre {
  revogado: boolean;
  constructor(revogado: boolean, motivo: MotivoOAuthMercadoLivre = "provedor") {
    super(motivo, "Mercado Livre não autorizou a conexão. Reconecte a conta ou confira a aplicação.");
    this.revogado = revogado;
  }
}
export function criarOAuthMercadoLivre(c: {
  repo: RepositorioRegistros;
  /**
   * Empresa da conexão. `sugerida` vem da sessão (no início) ou do state assinado (no retorno); quem implementa
   * confere que ela pertence ao tenant. A conexão de compras da construtora ignora a sugestão.
   */
  empresa: (tenant: string, sugerida?: string) => Promise<{ id: string }>;
  validarAtor?: (tenant: string, ator: string) => Promise<boolean>;
  segredo?: string;
  clientId?: string;
  clientSecret?: string;
  agora?: () => number;
  requisitar?: typeof fetch;
  /** Prefixo dos registros: cada aplicação (compras, vendedor) guarda a sua conexão sem misturar. */
  prefixo?: string;
  /** URL de retorno cadastrada na aplicação do Mercado Livre. */
  retorno?: string;
}) {
  const prefixo = c.prefixo ?? "ml_oauth";
  const retorno = c.retorno ?? RETORNO_MERCADO_LIVRE;
  const tipos = {
    conexao: `${prefixo}_conexao`,
    pedido: `${prefixo}_pedido`,
    geracao: `${prefixo}_geracao`,
    refresh: `${prefixo}_refresh`,
    auditoria: `${prefixo}_auditoria`,
  };
  const cofre = criarCofre(c.segredo, prefixo === "ml_oauth" ? "mercadolivre-oauth" : `mercadolivre-${prefixo}`);
  const configurado = Boolean(
    c.clientId && /^\d+$/.test(c.clientId) && c.clientSecret && cofre.disponivel && c.validarAtor,
  );
  const agora = () => c.agora?.() ?? Date.now();
  const assinar = (v: string) =>
    createHmac("sha256", c.segredo ?? "")
      .update(`${prefixo === "ml_oauth" ? "mercadolivre" : prefixo}:${v}`)
      .digest("base64url");
  const validar = (state: string) => {
    if (!configurado || state.length > 1000)
      throw new ErroOAuthMercadoLivre(
        "invalida",
        "Autorização inválida ou expirada. Inicie novamente pela plataforma.",
      );
    const [dados, assinatura, extra] = state.split(".");
    const esperado = Buffer.from(assinar(dados ?? "")),
      recebido = Buffer.from(assinatura ?? "");
    if (extra || !dados || esperado.length !== recebido.length || !timingSafeEqual(esperado, recebido))
      throw new ErroOAuthMercadoLivre("invalida", "Autorização inválida ou expirada.");
    const e = estadoEntrada.parse(JSON.parse(Buffer.from(dados, "base64url").toString()));
    if (e.expira < agora()) throw new ErroOAuthMercadoLivre("expirada", "Autorização expirada. Inicie novamente.");
    if (e.expira > agora() + 600_000) throw new ErroOAuthMercadoLivre("invalida", "Autorização inválida.");
    return e;
  };
  const trocar = async (campos: Record<string, string>): Promise<Token> => {
    if (!configurado) throw Error("Aplicação Mercado Livre ainda não configurada no cofre.");
    const r = await (c.requisitar ?? requisitarHttpsPublico)("https://api.mercadolibre.com/oauth/token", {
      method: "POST",
      headers: { "content-type": "application/x-www-form-urlencoded", accept: "application/json" },
      body: new URLSearchParams({ ...campos, client_id: c.clientId!, client_secret: c.clientSecret! }).toString(),
      signal: AbortSignal.timeout(15_000),
      redirect: "error",
    }).catch(() => {
      throw new ErroOAuthMercadoLivre("rede", "Falha de transporte ao autorizar no provedor.");
    });
    if (!r.ok) {
      const j = (await r.json().catch(() => null)) as { error?: string } | null;
      throw new ErroProvedor(
        j?.error === "invalid_grant",
        j?.error === "invalid_client" ? "aplicacao" : j?.error === "invalid_grant" ? "codigo" : "provedor",
      );
    }
    if (Number(r.headers.get("content-length") ?? 0) > 20000)
      throw new ErroOAuthMercadoLivre("resposta", "Resposta de autorização incompatível.");
    const texto = await r.text();
    if (texto.length > 20000) throw new ErroOAuthMercadoLivre("resposta", "Resposta de autorização incompatível.");
    let dados: unknown;
    try {
      dados = JSON.parse(texto);
    } catch {
      throw new ErroOAuthMercadoLivre("resposta", "Resposta de autorização incompatível.");
    }
    const t = respostaToken.safeParse(dados);
    if (!t.success) throw new ErroOAuthMercadoLivre("resposta", "Resposta de autorização incompatível.");
    return t.data;
  };
  return {
    configurado,
    retorno,
    async estado(tenant: string, empresaId?: string) {
      const e = await c.empresa(tenant, empresaId);
      const r = await c.repo.transacao(tenant, (tx) => tx.obter<Conexao>(tipos.conexao, e.id, e.id));
      return {
        configurado,
        conectado: !!r && !r.reconectar && r.appId === c.clientId,
        reconectar: !!r && (!!r.reconectar || r.appId !== c.clientId),
        expiraEm: r ? new Date(r.expira).toISOString() : null,
        conectadoEm: r?.conectadoEm ?? null,
        retorno,
      };
    },
    async iniciar(tenant: string, ator: string, empresaId?: string) {
      if (!configurado) throw Error("Aplicação Mercado Livre ainda não configurada no cofre.");
      if (!(await c.validarAtor?.(tenant, ator))) throw Error("Permissão de conexão não está vigente.");
      const e = await c.empresa(tenant, empresaId),
        n = nonce(),
        cookie = nonce(),
        verificador = nonce();
      const dados = Buffer.from(
          JSON.stringify({ tenant, empresa: e.id, nonce: n, expira: agora() + 600_000 }),
        ).toString("base64url"),
        state = `${dados}.${assinar(dados)}`;
      await c.repo.transacao(tenant, async (tx) => {
        await tx.salvar(tipos.pedido, hash(state), e.id, {
          verificador: cofre.cifrar(verificador),
          cookieHash: hash(cookie),
          usado: false,
          ator,
        } satisfies Pedido);
        await tx.salvar(tipos.geracao, e.id, e.id, { nonce: n });
      });
      const u = new URL("https://auth.mercadolivre.com.br/authorization");
      u.search = new URLSearchParams({
        response_type: "code",
        client_id: c.clientId!,
        redirect_uri: retorno,
        state,
        code_challenge: createHash("sha256").update(verificador).digest("base64url"),
        code_challenge_method: "S256",
      }).toString();
      return { url: u.href, cookie };
    },
    async concluir(state: string, code: string, cookie: string) {
      const e = validar(state);
      if (!cookie || cookie.length > 100)
        throw new ErroOAuthMercadoLivre("navegador", "Cookie da autorização ausente ou inválido.");
      if (!code || code.length > 4000) throw new ErroOAuthMercadoLivre("invalida", "Autorização inválida.");
      const empresa = await c.empresa(e.tenant, e.empresa);
      if (empresa.id !== e.empresa) throw Error("Empresa da autorização não confere.");
      const verificador = await c.repo.transacao(e.tenant, async (tx) => {
        const p = await tx.obter<Pedido>(tipos.pedido, hash(state), e.empresa),
          g = await tx.obter<{ nonce: string }>(tipos.geracao, e.empresa, e.empresa);
        if (!p) throw new ErroOAuthMercadoLivre("invalida", "Autorização não encontrada.");
        if (p.usado) throw new ErroOAuthMercadoLivre("utilizada", "Autorização já utilizada.");
        if (p.cookieHash !== hash(cookie))
          throw new ErroOAuthMercadoLivre("navegador", "Cookie da autorização não confere.");
        if (g?.nonce !== e.nonce)
          throw new ErroOAuthMercadoLivre("substituida", "Outra tentativa substituiu esta autorização.");
        if (!(await c.validarAtor?.(e.tenant, p.ator)))
          throw new ErroOAuthMercadoLivre("permissao", "Permissão de conexão revogada.");
        await tx.salvar(tipos.pedido, hash(state), e.empresa, { ...p, usado: true, verificador: "" });
        return cofre.decifrar(p.verificador);
      });
      const token = await trocar({
        grant_type: "authorization_code",
        code,
        redirect_uri: retorno,
        code_verifier: verificador,
      });
      await c.repo.transacao(e.tenant, async (tx) => {
        const g = await tx.obter<{ nonce: string }>(tipos.geracao, e.empresa, e.empresa);
        if (g?.nonce !== e.nonce)
          throw new ErroOAuthMercadoLivre("substituida", "Uma autorização mais recente substituiu esta tentativa.");
        await tx.salvar(tipos.conexao, e.empresa, e.empresa, {
          appId: c.clientId!,
          cifrado: cofre.cifrar(JSON.stringify(token)),
          expira: agora() + token.expires_in * 1000,
          geracao: e.nonce,
          conectadoEm: new Date(agora()).toISOString(),
        } satisfies Conexao);
      });
    },
    async desconectar(tenant: string, ator: string, empresaId?: string) {
      if (!(await c.validarAtor?.(tenant, ator))) throw Error("Permissão de conexão não está vigente.");
      const e = await c.empresa(tenant, empresaId);
      await c.repo.transacao(tenant, async (tx) => {
        const r = await tx.obter<Conexao>(tipos.conexao, e.id, e.id);
        await tx.salvar(tipos.geracao, e.id, e.id, { nonce: nonce() });
        await tx.salvar(tipos.refresh, e.id, e.id, { posse: "", ate: 0 });
        if (r)
          await tx.salvar(tipos.conexao, e.id, e.id, {
            ...r,
            cifrado: "",
            expira: 0,
            geracao: nonce(),
            reconectar: true,
          });
        await tx.salvar(tipos.auditoria, nonce(), e.id, {
          acao: "desconectar",
          ator,
          em: new Date(agora()).toISOString(),
        });
      });
    },
    /** Conta (user_id) do Mercado Livre conectada à empresa, ou null. Não é segredo e nunca expõe token. */
    async conta(tenant: string, empresaId?: string) {
      if (!configurado) return null;
      const e = await c.empresa(tenant, empresaId);
      const r = await c.repo.transacao(tenant, (tx) => tx.obter<Conexao>(tipos.conexao, e.id, e.id));
      if (!r || r.reconectar || r.appId !== c.clientId || !r.cifrado) return null;
      return String(respostaToken.parse(JSON.parse(cofre.decifrar(r.cifrado))).user_id);
    },
    async credencial(tenant: string, empresaId?: string) {
      if (!configurado) throw Error("Aplicação Mercado Livre ainda não configurada no cofre.");
      const e = await c.empresa(tenant, empresaId),
        posse = nonce();
      const leitura = await c.repo.transacao(tenant, async (tx) => {
        const r = await tx.obter<Conexao>(tipos.conexao, e.id, e.id);
        if (!r || r.reconectar || r.appId !== c.clientId) throw Error("Reconecte a conta do Mercado Livre.");
        const t = respostaToken.parse(JSON.parse(cofre.decifrar(r.cifrado)));
        if (r.expira > agora() + 60000) return { token: t.access_token, registro: r };
        const lease = await tx.obter<{ ate: number }>(tipos.refresh, e.id, e.id);
        if (lease && lease.ate > agora()) throw Error("Renovação em andamento; tente novamente em instantes.");
        await tx.salvar(tipos.refresh, e.id, e.id, { posse, ate: agora() + 30000 });
        return { registro: r, renovar: t.refresh_token, conta: String(t.user_id) };
      });
      if (leitura.token) return leitura.token;
      try {
        const t = await trocar({ grant_type: "refresh_token", refresh_token: leitura.renovar! });
        if (String(t.user_id) !== leitura.conta) throw Error("A conta da renovação não confere.");
        await c.repo.transacao(tenant, async (tx) => {
          const r = await tx.obter<Conexao>(tipos.conexao, e.id, e.id),
            l = await tx.obter<{ posse: string }>(tipos.refresh, e.id, e.id);
          if (r?.geracao !== leitura.registro.geracao || l?.posse !== posse)
            throw Error("Conexão substituída; tente novamente.");
          await tx.salvar(tipos.conexao, e.id, e.id, {
            ...r,
            cifrado: cofre.cifrar(JSON.stringify(t)),
            expira: agora() + t.expires_in * 1000,
            geracao: nonce(),
          });
          await tx.salvar(tipos.refresh, e.id, e.id, { posse: "", ate: 0 });
        });
        return t.access_token;
      } catch (erro) {
        await c.repo.transacao(tenant, async (tx) => {
          const l = await tx.obter<{ posse: string }>(tipos.refresh, e.id, e.id);
          if (l?.posse !== posse) return;
          await tx.salvar(tipos.refresh, e.id, e.id, { posse: "", ate: 0 });
          const r = await tx.obter<Conexao>(tipos.conexao, e.id, e.id);
          if (erro instanceof ErroProvedor && erro.revogado && r?.geracao === leitura.registro.geracao)
            await tx.salvar(tipos.conexao, e.id, e.id, { ...r, reconectar: true });
        });
        throw Error("Não foi possível renovar a conexão. Reconecte a conta ou tente novamente mais tarde.");
      }
    },
  };
}
