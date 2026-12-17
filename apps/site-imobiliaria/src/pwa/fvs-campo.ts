/**
 * App de campo da obra: FVS (PBQP-H) e não conformidades preenchidas sem internet.
 * Cada registro é assinado no aparelho (nome, data e SHA-256 do conteúdo canônico) e guardado numa fila no
 * IndexedDB; ao sincronizar, o servidor confere o hash e grava por empresa e obra. Sem CPF, telefone ou e-mail.
 */

export type ResultadoItem = "conforme" | "nao_conforme" | "nao_se_aplica";
export type ConteudoFvs = {
  id: string;
  obraId: string;
  servico: string;
  local: string;
  itens: { descricao: string; criterio: string; resultado: ResultadoItem; observacao: string }[];
  observacoes: string;
  inspecionadoEm: string;
};
export type ConteudoNaoConformidade = {
  id: string;
  obraId: string;
  fvsId: string | null;
  titulo: string;
  descricao: string;
  gravidade: "baixa" | "media" | "alta" | "critica";
  local: string;
  acaoCorretiva: string;
  prazo: string | null;
  registradaEm: string;
};
type Assinante = { nome: string; registro: string | null; assinadoEm: string };
export type RegistroCampo =
  | { tipo: "fvs"; conteudo: ConteudoFvs; assinatura: Assinante & { sha256: string } }
  | { tipo: "nao_conformidade"; conteudo: ConteudoNaoConformidade; assinatura: Assinante & { sha256: string } };
export type ItemFila = { id: string; registro: RegistroCampo; criadoEm: number; motivo?: string };
export type ObraCampo = { id: string; codigo: string; nome: string };

/** Mesmo JSON canônico do servidor (`hash-canonico.ts` da construtora): chaves de objeto ordenadas. */
export function jsonCanonico(valor: unknown): string {
  return JSON.stringify(valor, (_k, v) =>
    v && typeof v === "object" && !Array.isArray(v)
      ? Object.fromEntries(Object.entries(v as Record<string, unknown>).sort(([a], [b]) => a.localeCompare(b)))
      : v,
  );
}

export async function sha256Hex(texto: string): Promise<string> {
  const d = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(texto));
  return [...new Uint8Array(d)].map((b) => b.toString(16).padStart(2, "0")).join("");
}

export function hashRegistroCampo(r: { tipo: RegistroCampo["tipo"]; conteudo: unknown; assinatura: Assinante }) {
  return sha256Hex(
    jsonCanonico({
      tipo: r.tipo,
      conteudo: r.conteudo,
      assinatura: { nome: r.assinatura.nome, registro: r.assinatura.registro, assinadoEm: r.assinatura.assinadoEm },
    }),
  );
}

/** Assina o registro com o nome de quem preencheu e a data do aparelho. */
export async function assinarRegistro<T extends RegistroCampo["tipo"]>(
  tipo: T,
  conteudo: T extends "fvs" ? ConteudoFvs : ConteudoNaoConformidade,
  nome: string,
  registro: string | null,
  agora = new Date(),
): Promise<RegistroCampo> {
  const nomeLimpo = nome.trim();
  if (nomeLimpo.length < 3) throw Error("Informe o nome de quem assina.");
  const assinante: Assinante = { nome: nomeLimpo, registro: registro?.trim() || null, assinadoEm: agora.toISOString() };
  const sha256 = await hashRegistroCampo({ tipo, conteudo, assinatura: assinante });
  return { tipo, conteudo, assinatura: { ...assinante, sha256 } } as RegistroCampo;
}

// ---------- fila no IndexedDB ----------

function banco(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const r = indexedDB.open("guimaraes-obra-campo", 1);
    r.onupgradeneeded = () => {
      if (!r.result.objectStoreNames.contains("fila")) r.result.createObjectStore("fila", { keyPath: "id" });
      if (!r.result.objectStoreNames.contains("apoio")) r.result.createObjectStore("apoio");
    };
    r.onsuccess = () => resolve(r.result);
    r.onerror = () => reject(Error("Não foi possível abrir o armazenamento do aparelho."));
  });
}
async function operar<T>(loja: string, modo: IDBTransactionMode, f: (s: IDBObjectStore) => IDBRequest<T>) {
  const db = await banco();
  try {
    return await new Promise<T>((resolve, reject) => {
      const tx = db.transaction(loja, modo);
      const req = f(tx.objectStore(loja));
      tx.oncomplete = () => resolve(req.result);
      tx.onerror = () => reject(tx.error ?? Error("Falha ao gravar no aparelho."));
      tx.onabort = () => reject(tx.error ?? Error("Gravação no aparelho cancelada."));
    });
  } finally {
    db.close();
  }
}
export const listarFila = async () =>
  ((await operar<ItemFila[]>("fila", "readonly", (s) => s.getAll())) ?? []).sort((a, b) => a.criadoEm - b.criadoEm);
export const guardarNaFila = (registro: RegistroCampo) =>
  operar("fila", "readwrite", (s) => s.put({ id: registro.conteudo.id, registro, criadoEm: Date.now() } as ItemFila));
const removerDaFila = (id: string) => operar("fila", "readwrite", (s) => s.delete(id));
const anotarMotivo = async (id: string, motivo: string) => {
  const item = await operar<ItemFila | undefined>("fila", "readonly", (s) => s.get(id));
  if (item) await operar("fila", "readwrite", (s) => s.put({ ...item, motivo }));
};
export const guardarObras = (obras: ObraCampo[]) => operar("apoio", "readwrite", (s) => s.put(obras, "obras"));
export const lerObras = async () =>
  (await operar<ObraCampo[] | undefined>("apoio", "readonly", (s) => s.get("obras"))) ?? [];

/** Sessão do painel guardada neste aparelho (a mesma do login da equipe). */
export function tokenPainel(): string | null {
  try {
    const bruto = sessionStorage.getItem("painel-token") ?? localStorage.getItem("painel-token");
    if (!bruto) return null;
    if (!bruto.startsWith("{")) return bruto;
    const j = JSON.parse(bruto) as { token?: string; expiraEm?: number };
    return j.token && (!j.expiraEm || j.expiraEm > Date.now()) ? j.token : null;
  } catch {
    return null;
  }
}
export function dispositivoId(): string {
  try {
    let id = localStorage.getItem("obra-campo-dispositivo");
    if (!id) {
      id = `aparelho-${crypto.randomUUID()}`;
      localStorage.setItem("obra-campo-dispositivo", id);
    }
    return id;
  } catch {
    return "aparelho-sem-armazenamento";
  }
}

/** Atualiza a lista de obras guardada para escolher sem internet. */
export async function atualizarObras(token: string) {
  const r = await fetch("/api/construtora/app-campo/obras", { headers: { authorization: `Bearer ${token}` } });
  const j = (await r.json().catch(() => ({}))) as { obras?: ObraCampo[]; erro?: string };
  if (!r.ok || !j.obras) throw Error(j.erro ?? `Falha ${r.status} ao buscar as obras.`);
  await guardarObras(j.obras);
  return j.obras;
}

/** Envia a fila; o que o servidor gravou (ou já tinha) sai do aparelho, o recusado fica com o motivo. */
export async function sincronizarFila(token: string) {
  const fila = await listarFila();
  if (!fila.length) return { gravados: 0, jaSincronizados: 0, rejeitados: 0 };
  const r = await fetch("/api/construtora/app-campo/sincronizar", {
    method: "POST",
    headers: { authorization: `Bearer ${token}`, "content-type": "application/json" },
    body: JSON.stringify({ dispositivoId: dispositivoId(), registros: fila.map((i) => i.registro) }),
  });
  const j = (await r.json().catch(() => ({}))) as {
    erro?: string;
    gravados?: number;
    jaSincronizados?: number;
    rejeitados?: number;
    resultados?: { id: string | null; situacao: string; motivo?: string }[];
  };
  if (!r.ok) throw Error(j.erro ?? `Falha ${r.status} na sincronização.`);
  for (const res of j.resultados ?? []) {
    if (!res.id) continue;
    if (res.situacao === "rejeitado") await anotarMotivo(res.id, res.motivo ?? "Recusado pelo servidor.");
    else await removerDaFila(res.id);
  }
  return { gravados: j.gravados ?? 0, jaSincronizados: j.jaSincronizados ?? 0, rejeitados: j.rejeitados ?? 0 };
}
