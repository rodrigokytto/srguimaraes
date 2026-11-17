/**
 * Cliente HTTP da API Consulta CPF do SERPRO (Receita Federal).
 *
 * Modos:
 * - "demonstracao": base pública de testes do SERPRO, com CPFs fictícios e token de demonstração publicado pelo
 *   próprio SERPRO. Não cobra e serve para homologar o fluxo antes do contrato.
 * - "producao": contrato na Loja SERPRO com e-CNPJ. Token OAuth2 (client credentials) com a Consumer Key e o
 *   Consumer Secret da Área do Cliente, guardados no Secret Manager (SERPRO_CPF_CHAVE / SERPRO_CPF_SEGREDO).
 *
 * Versão: a v3 (desde 29/05/2026) exige CPF e data de nascimento. O formato exato da URL de produção vem do manual
 * técnico que o SERPRO libera ao contratar; por isso a URL é configurável (SERPRO_CPF_URL) com {cpf} e
 * {nascimento} (AAAAMMDD ou AAAA-MM-DD conforme SERPRO_CPF_FORMATO_NASCIMENTO). Nada de CPF em log.
 */
import type { ClienteSerproCpf, RespostaSerproCpf } from "@plataforma/mod-credito";

const URL_TOKEN = "https://gateway.apiserpro.serpro.gov.br/token";
const URL_DEMONSTRACAO = "https://gateway.apiserpro.serpro.gov.br/consulta-cpf-df-trial/v1/cpf/{cpf}";
/** Token de demonstração publicado na documentação do SERPRO para a base de testes. */
const TOKEN_DEMONSTRACAO = "06aef429-a981-3ec5-a1f8-71d38d86481e"; // gitleaks:allow

export interface ConfigSerproCpf {
  modo: "demonstracao" | "producao";
  chave?: string;
  segredo?: string;
  /** URL com {cpf} e, na v3, {nascimento}. */
  url?: string;
  formatoNascimento?: "AAAAMMDD" | "AAAA-MM-DD";
  prazoMs?: number;
}

/** Data da API (DDMMAAAA, como "14111970") ou já em AAAA-MM-DD → AAAA-MM-DD. */
export function nascimentoIso(s: string | null | undefined) {
  if (!s) return null;
  const d = s.replace(/\D/g, "");
  if (d.length !== 8) return null;
  const valida = (a: string, m: string, dia: string) => {
    const t = new Date(`${a}-${m}-${dia}T12:00:00Z`);
    return Number.isFinite(t.getTime()) && t.toISOString().slice(0, 10) === `${a}-${m}-${dia}`
      ? `${a}-${m}-${dia}`
      : null;
  };
  if (/^\d{4}-/.test(s)) return valida(d.slice(0, 4), d.slice(4, 6), d.slice(6));
  return valida(d.slice(4), d.slice(2, 4), d.slice(0, 2)) ?? valida(d.slice(0, 4), d.slice(4, 6), d.slice(6));
}

export function criarClienteSerproCpf(c: ConfigSerproCpf, requisitar: typeof fetch = fetch): ClienteSerproCpf {
  if (c.modo === "producao" && (!c.chave || !c.segredo || !c.url))
    throw new Error("SERPRO em produção exige SERPRO_CPF_CHAVE, SERPRO_CPF_SEGREDO e SERPRO_CPF_URL.");
  let token: { valor: string; expira: number } | null = null;
  const prazo = c.prazoMs ?? 15_000;

  async function obterToken(forcar = false) {
    if (c.modo === "demonstracao") return TOKEN_DEMONSTRACAO;
    if (!forcar && token && token.expira > Date.now() + 30_000) return token.valor;
    const r = await requisitar(URL_TOKEN, {
      method: "POST",
      headers: {
        Authorization: `Basic ${Buffer.from(`${c.chave}:${c.segredo}`).toString("base64")}`,
        "Content-Type": "application/x-www-form-urlencoded",
      },
      body: "grant_type=client_credentials",
      signal: AbortSignal.timeout(prazo),
    });
    if (!r.ok) throw new Error(`SERPRO recusou o token (HTTP ${r.status}). Confira a chave e o segredo.`);
    const j = (await r.json()) as { access_token: string; expires_in?: number };
    token = { valor: j.access_token, expira: Date.now() + (j.expires_in ?? 3000) * 1000 };
    return token.valor;
  }

  function montarUrl(cpf: string, nascimento: string | null) {
    const base = c.url ?? URL_DEMONSTRACAO;
    if (base.includes("{nascimento}") && !nascimento)
      throw Object.assign(new Error("A consulta v3 exige a data de nascimento no cadastro."), { name: "ErroSerpro" });
    const n = nascimento ? (c.formatoNascimento === "AAAA-MM-DD" ? nascimento : nascimento.replace(/-/g, "")) : "";
    return base.replace("{cpf}", cpf).replace("{nascimento}", encodeURIComponent(n));
  }

  return {
    modo: c.modo,
    async consultar(cpf: string, nascimento: string | null): Promise<RespostaSerproCpf | null> {
      const url = montarUrl(cpf, nascimento);
      for (let tentativa = 0; tentativa < 2; tentativa++) {
        const r = await requisitar(url, {
          headers: { Authorization: `Bearer ${await obterToken(tentativa > 0)}`, Accept: "application/json" },
          signal: AbortSignal.timeout(prazo),
        });
        if (r.status === 401 && tentativa === 0 && c.modo === "producao") continue;
        if (r.status === 404) return null;
        if (r.status === 400 || r.status === 422)
          throw Object.assign(new Error("O SERPRO recusou os dados enviados (CPF ou nascimento)."), {
            name: "ErroSerpro",
          });
        if (r.status === 429)
          throw Object.assign(new Error("Limite de consultas por segundo do SERPRO: tente de novo."), {
            name: "ErroSerpro",
          });
        if (!r.ok) throw new Error(`SERPRO indisponível (HTTP ${r.status}).`);
        const j = (await r.json()) as {
          ni?: string;
          nome?: string;
          situacao?: { codigo?: string; descricao?: string };
          nascimento?: string;
          obito?: string;
        };
        if (!j.ni || !j.nome || !j.situacao) throw new Error("Resposta do SERPRO fora do formato esperado.");
        return {
          ni: j.ni,
          nome: j.nome,
          situacao: { codigo: String(j.situacao.codigo ?? ""), descricao: j.situacao.descricao ?? "" },
          nascimento: nascimentoIso(j.nascimento),
          anoObito: j.obito ?? null,
        };
      }
      throw new Error("SERPRO recusou o token renovado.");
    },
  };
}

/** Lê a configuração do ambiente. Sem SERPRO_CPF_MODO, a fonte fica desligada. */
export function configSerproDoAmbiente(env: Record<string, string | undefined>): ConfigSerproCpf | null {
  const modo = env.SERPRO_CPF_MODO;
  if (modo !== "demonstracao" && modo !== "producao") return null;
  return {
    modo,
    chave: env.SERPRO_CPF_CHAVE,
    segredo: env.SERPRO_CPF_SEGREDO,
    url: env.SERPRO_CPF_URL,
    formatoNascimento: env.SERPRO_CPF_FORMATO_NASCIMENTO === "AAAA-MM-DD" ? "AAAA-MM-DD" : "AAAAMMDD",
  };
}
