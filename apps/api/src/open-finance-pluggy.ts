/**
 * Cliente da receptora de Open Finance Pluggy (api.pluggy.ai) para a fonte `open_finance` da mesa de crédito.
 *
 * - Autenticação: POST /auth com PLUGGY_CLIENT_ID e PLUGGY_CLIENT_SECRET (Secret Manager) → apiKey de 2 horas,
 *   guardada só em memória.
 * - Link de autorização: POST /connect_token → token curto para o widget Pluggy Connect, aberto pela própria pessoa.
 * - Leitura: contas, transações (janela informada), investimentos, empréstimos e consentimentos do item.
 * - Valores da API vêm em reais (número decimal); aqui viram centavos. Nada de CPF, conta ou descrição em log.
 * A leitura de campos é tolerante: confira os nomes na documentação vigente ao contratar (docs.pluggy.ai).
 */
import type { ClienteOpenFinance, DadosOpenFinance, TransacaoOf } from "@plataforma/mod-credito";

const BASE = "https://api.pluggy.ai";
type Obj = Record<string, unknown>;
const num = (v: unknown) => (typeof v === "number" && Number.isFinite(v) ? v : null);
const centavos = (v: unknown) => Math.round((num(v) ?? 0) * 100);
const obj = (v: unknown): Obj => (v && typeof v === "object" ? (v as Obj) : {});

export interface ConfigPluggy {
  clientId: string;
  clientSecret: string;
}
export function configPluggyDoAmbiente(env: Record<string, string | undefined>): ConfigPluggy | null {
  return env.PLUGGY_CLIENT_ID && env.PLUGGY_CLIENT_SECRET
    ? { clientId: env.PLUGGY_CLIENT_ID, clientSecret: env.PLUGGY_CLIENT_SECRET }
    : null;
}

export function criarClientePluggy(cfg: ConfigPluggy, requisitar: typeof fetch = fetch, agora = () => Date.now()) {
  let chave: { valor: string; expira: number } | null = null;
  async function apiKey(forcar = false) {
    if (!forcar && chave && chave.expira > agora() + 60_000) return chave.valor;
    const r = await requisitar(`${BASE}/auth`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ clientId: cfg.clientId, clientSecret: cfg.clientSecret }),
      signal: AbortSignal.timeout(15_000),
    });
    if (!r.ok) throw new Error(`Pluggy recusou a autenticação (HTTP ${r.status}).`);
    const j = obj(await r.json());
    if (typeof j.apiKey !== "string") throw new Error("Pluggy: resposta de autenticação sem apiKey.");
    chave = { valor: j.apiKey, expira: agora() + 110 * 60_000 };
    return chave.valor;
  }
  async function chamar(caminho: string, init: RequestInit = {}): Promise<Obj> {
    for (let tentativa = 0; tentativa < 2; tentativa++) {
      const r = await requisitar(`${BASE}${caminho}`, {
        ...init,
        headers: { "X-API-KEY": await apiKey(tentativa > 0), "Content-Type": "application/json", ...init.headers },
        signal: AbortSignal.timeout(20_000),
      });
      if (r.status === 401 && tentativa === 0) continue;
      if (r.status === 404) return {};
      if (!r.ok) throw new Error(`Pluggy indisponível (HTTP ${r.status}).`);
      return obj(await r.json());
    }
    throw new Error("Pluggy recusou a chave renovada.");
  }
  const resultados = (j: Obj) => (Array.isArray(j.results) ? (j.results as unknown[]).map(obj) : []);

  async function transacoes(contaId: string, desde: string): Promise<TransacaoOf[]> {
    const lista: TransacaoOf[] = [];
    for (let pagina = 1; pagina <= 20; pagina++) {
      const j = await chamar(
        `/transactions?accountId=${encodeURIComponent(contaId)}&from=${desde}&pageSize=500&page=${pagina}`,
      );
      for (const t of resultados(j)) {
        const valor = Math.abs(centavos(t.amount));
        const credito = t.type === "CREDIT";
        lista.push({
          data: String(t.date ?? "").slice(0, 10),
          valorCentavos: credito ? valor : -valor,
          categoria: typeof t.category === "string" ? t.category : null,
          tipo: credito ? "credito" : "debito",
          // Só para o motor achar recorrências em memória; não vai para o resumo.
          descricao: typeof t.description === "string" ? t.description.slice(0, 120) : null,
        });
      }
      if (pagina >= (num(j.totalPages) ?? 1)) break;
    }
    return lista;
  }

  const cliente: ClienteOpenFinance & {
    tokenConexao(clientUserId: string): Promise<{ token: string; expiraEm: string | null }>;
    donoDoItem(itemId: string): Promise<string | null>;
  } = {
    receptora: "Pluggy",
    async tokenConexao(clientUserId) {
      // clientUserId é o id interno da pessoa (uuid), nunca CPF.
      // clientUserId vai dentro de "options" (POST /connect_token); fora dele a Pluggy ignora e o item fica sem dono.
      const j = await chamar("/connect_token", {
        method: "POST",
        body: JSON.stringify({ options: { clientUserId, avoidDuplicates: true } }),
      });
      if (typeof j.accessToken !== "string") throw new Error("Pluggy: resposta sem token de conexão.");
      return { token: j.accessToken, expiraEm: new Date(agora() + 30 * 60_000).toISOString() };
    },
    async donoDoItem(itemId) {
      const j = await chamar(`/items/${encodeURIComponent(itemId)}`);
      return typeof j.clientUserId === "string" ? j.clientUserId : null;
    },
    async dados(itemIds, desde): Promise<DadosOpenFinance> {
      const d: DadosOpenFinance = {
        instituicoes: [],
        saldoContasCentavos: 0,
        transacoes: [],
        emprestimos: [],
        cartoes: [],
        investimentosCentavos: 0,
        consentimentoAtivo: false,
      };
      for (const itemId of itemIds) {
        const id = encodeURIComponent(itemId);
        const item = await chamar(`/items/${id}`);
        const nome = obj(item.connector).name;
        if (typeof nome === "string" && !d.instituicoes.includes(nome)) d.instituicoes.push(nome);
        const consentimentos = resultados(await chamar(`/consents?itemId=${id}`));
        const ativo = consentimentos.some(
          (c) => !c.revokedAt && (!c.expiresAt || Date.parse(String(c.expiresAt)) > agora()),
        );
        // Sem a lista de consentimentos (produto não habilitado), vale o estado do item.
        d.consentimentoAtivo ||= consentimentos.length ? ativo : item.status !== "LOGIN_ERROR" && !!item.id;
        for (const conta of resultados(await chamar(`/accounts?itemId=${id}`))) {
          if (conta.type === "CREDIT") {
            d.cartoes.push({
              faturaAbertaCentavos: Math.abs(centavos(conta.balance)),
              limiteCentavos:
                num(obj(conta.creditData).creditLimit) === null ? null : centavos(obj(conta.creditData).creditLimit),
            });
          } else d.saldoContasCentavos += centavos(conta.balance);
          if (typeof conta.id === "string" && conta.type !== "CREDIT")
            d.transacoes.push(...(await transacoes(conta.id, desde)));
        }
        for (const inv of resultados(await chamar(`/investments?itemId=${id}`)))
          d.investimentosCentavos += centavos(inv.balance);
        for (const l of resultados(await chamar(`/loans?itemId=${id}`))) {
          const pagamentos = obj(l.payments);
          const parcelas = obj(l.installments);
          d.emprestimos.push({
            saldoDevedorCentavos: centavos(
              num(l.contractOutstandingBalance) ??
                num(pagamentos.contractOutstandingBalance) ??
                num(l.outstandingBalance) ??
                0,
            ),
            parcelaMensalCentavos: num(l.installmentAmount) === null ? null : centavos(l.installmentAmount),
            atrasado: (num(parcelas.pastDueInstallments) ?? num(l.pastDueInstallments) ?? 0) > 0,
          });
        }
      }
      return d;
    },
  };
  return cliente;
}
