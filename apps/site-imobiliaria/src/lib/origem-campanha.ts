const CHAVE = "origem-campanha-v1",
  DURACAO = 30 * 60 * 1000;
type Campanha = Record<string, string>;
type Armazenamento = Pick<Storage, "getItem" | "setItem" | "removeItem">;
export function campanhasDaUrl(search: string): Campanha {
  const p = new URLSearchParams(search),
    r: Campanha = {};
  for (const k of ["utm_source", "utm_medium", "utm_campaign", "utm_content"]) {
    const v = p.get(k)?.trim();
    if (v && /^[a-zA-Z0-9_. -]{1,80}$/.test(v) && !/\d{8,}/.test(v)) r[k] = v;
  }
  return r;
}
/** Origem opcional desta aba; não identifica visitantes e nunca guarda URL/referrer completos. */
export class PreferenciasCampanha {
  private storage: Armazenamento | null;
  private agora: () => number;
  constructor(storage: Armazenamento | null, agora = () => Date.now()) {
    this.storage = storage;
    this.agora = agora;
  }
  private ler(): { expira: number; primeira: Campanha; ultima: Campanha } | null {
    try {
      const r = JSON.parse(this.storage?.getItem(CHAVE) ?? "null");
      if (!r || !Number.isFinite(r.expira) || r.expira <= this.agora() || r.expira > this.agora() + DURACAO) {
        this.storage?.removeItem(CHAVE);
        return null;
      }
      return {
        expira: r.expira,
        primeira: campanhasDaUrl(new URLSearchParams(r.primeira).toString()),
        ultima: campanhasDaUrl(new URLSearchParams(r.ultima).toString()),
      };
    } catch {
      return null;
    }
  }
  permitida() {
    return !!this.ler();
  }
  permitir(sim: boolean, search: string) {
    try {
      if (!sim) this.storage?.removeItem(CHAVE);
      else {
        const c = campanhasDaUrl(search);
        this.storage?.setItem(CHAVE, JSON.stringify({ expira: this.agora() + DURACAO, primeira: c, ultima: c }));
      }
    } catch {
      /* Navegação e pedido continuam sem armazenamento. */
    }
  }
  observar(search: string) {
    const r = this.ler(),
      c = campanhasDaUrl(search);
    if (!r || !Object.keys(c).length) return;
    if (!Object.keys(r.primeira).length) r.primeira = c;
    r.ultima = c;
    try {
      this.storage?.setItem(CHAVE, JSON.stringify(r));
    } catch {
      /* Origem desconhecida é válida. */
    }
  }
  paraPedido(search: string) {
    this.observar(search);
    const r = this.ler(),
      atual = campanhasDaUrl(search);
    return r
      ? { ...r.ultima, ...Object.fromEntries(Object.entries(r.primeira).map(([k, v]) => [`primeira_${k}`, v])) }
      : atual;
  }
}
export function preferenciasCampanha() {
  try {
    return new PreferenciasCampanha(window.sessionStorage);
  } catch {
    return new PreferenciasCampanha(null);
  }
}
