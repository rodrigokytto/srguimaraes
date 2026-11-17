type Arquivo = Pick<File, "name" | "size" | "lastModified">;
/** Só IDs e comparação opaca; bytes, título, senha e token nunca são persistidos aqui. */
export class RetomadaVideo {
  private storage: Pick<Storage, "getItem" | "setItem" | "removeItem"> | null;
  private agora: () => number;
  constructor(storage: Pick<Storage, "getItem" | "setItem" | "removeItem"> | null, agora = () => Date.now()) {
    this.storage = storage;
    this.agora = agora;
  }
  private chave(contexto: string) {
    return `retomada-video-v1:${contexto}`;
  }
  private assinatura(a: Arquivo) {
    let hash = 2166136261;
    for (const c of `${a.name}:${a.size}:${a.lastModified}`) hash = Math.imul(hash ^ c.charCodeAt(0), 16777619);
    return `${hash >>> 0}:${a.size}:${a.lastModified}`;
  }
  guardar(c: string, a: Arquivo, id: string) {
    try {
      this.storage?.setItem(
        this.chave(c),
        JSON.stringify({ id, arquivo: this.assinatura(a), expira: this.agora() + 86400000 }),
      );
    } catch {
      /* Retomada continua na aba enquanto houver memória. */
    }
  }
  obter(c: string, a: Arquivo): string | null {
    try {
      const r = JSON.parse(this.storage?.getItem(this.chave(c)) ?? "null");
      if (!r || r.expira <= this.agora() || r.expira > this.agora() + 86400000) {
        this.limpar(c);
        return null;
      }
      return r.arquivo === this.assinatura(a) && typeof r.id === "string" && /^[a-f0-9-]{36}$/i.test(r.id)
        ? r.id
        : null;
    } catch {
      return null;
    }
  }
  limpar(c: string) {
    try {
      this.storage?.removeItem(this.chave(c));
    } catch {
      /* Sem armazenamento local. */
    }
  }
}
export function retomadaVideo() {
  try {
    return new RetomadaVideo(window.sessionStorage);
  } catch {
    return new RetomadaVideo(null);
  }
}
