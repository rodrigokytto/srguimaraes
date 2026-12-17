/** O banco local contém somente texto cifrado e metadados opacos, nunca a senha ou documentos. */
export type Rascunho = {
  v: 1 | 2;
  contexto: string;
  id?: string;
  revisao?: number;
  criado: number;
  expira: number;
  salt: string;
  iv: string;
  cifra: string;
};
const PREFIXO = "guimaraes-rascunho-v1:";
const enc = new TextEncoder();
const b64 = (a: Uint8Array) => Array.from(a, (v) => String.fromCharCode(v)).join("");
const codificar = (a: Uint8Array) => btoa(b64(a));
const bytes = (s: string) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0));
const vedados =
  /^(banco|agencia|conta|pix|financeiro)$|consent|autorizacao|assinatura|token|senha|arquivo|documentoLido/i;
export function limparDadosOffline(d: unknown): unknown {
  if (Array.isArray(d)) return d.map(limparDadosOffline);
  if (d && typeof d === "object")
    return Object.fromEntries(
      Object.entries(d)
        .filter(([k]) => !vedados.test(k) && !["__proto__", "constructor", "prototype"].includes(k))
        .map(([k, v]) => [k, limparDadosOffline(v)]),
    );
  return d;
}
async function chave(senha: string, salt: Uint8Array<ArrayBuffer>) {
  if (senha.length < 12) throw Error("Use uma senha exclusiva com pelo menos 12 caracteres.");
  const base = await crypto.subtle.importKey("raw", enc.encode(senha), "PBKDF2", false, ["deriveKey"]);
  return crypto.subtle.deriveKey(
    { name: "PBKDF2", salt, iterations: 310000, hash: "SHA-256" },
    base,
    { name: "AES-GCM", length: 256 },
    false,
    ["encrypt", "decrypt"],
  );
}
export async function contextoRascunho(texto: string) {
  return [...new Uint8Array(await crypto.subtle.digest("SHA-256", enc.encode(texto)))]
    .map((v) => v.toString(16).padStart(2, "0"))
    .join("");
}
const autenticacao = (r: Rascunho) =>
  enc.encode(
    r.v === 1
      ? `${r.contexto}:${r.criado}:${r.expira}`
      : `2:${r.id}:${r.revisao}:${r.contexto}:${r.criado}:${r.expira}`,
  );
export async function cifrarRascunho(
  contexto: string,
  dados: unknown,
  senha: string,
  anterior?: Pick<Rascunho, "id" | "revisao">,
): Promise<Rascunho> {
  const texto = JSON.stringify(limparDadosOffline(dados));
  if (texto.length > 100000) throw Error("Rascunho acima do limite de texto.");
  const salt = crypto.getRandomValues(new Uint8Array(16)),
    iv = crypto.getRandomValues(new Uint8Array(12)),
    criado = Date.now();
  const r: Rascunho = {
    v: 2,
    contexto,
    id: anterior?.id ?? crypto.randomUUID(),
    revisao: (anterior?.revisao ?? 0) + 1,
    criado,
    expira: criado + 86400000,
    salt: codificar(salt),
    iv: codificar(iv),
    cifra: "",
  };
  r.cifra = codificar(
    new Uint8Array(
      await crypto.subtle.encrypt(
        { name: "AES-GCM", iv, additionalData: autenticacao(r) },
        await chave(senha, salt),
        enc.encode(texto),
      ),
    ),
  );
  return r;
}
export async function abrirRascunho(r: Rascunho, senha: string, contexto: string): Promise<unknown> {
  if (
    ![1, 2].includes(r.v) ||
    r.contexto !== contexto ||
    r.expira <= Date.now() ||
    r.expira - r.criado !== 86400000 ||
    r.cifra.length > 200000
  )
    throw Error("Rascunho expirado ou de outro atendimento.");
  try {
    return limparDadosOffline(
      JSON.parse(
        new TextDecoder().decode(
          await crypto.subtle.decrypt(
            { name: "AES-GCM", iv: bytes(r.iv), additionalData: autenticacao(r) },
            await chave(senha, bytes(r.salt)),
            bytes(r.cifra),
          ),
        ),
      ),
    );
  } catch {
    throw Error("Não foi possível abrir. Confira a senha do rascunho.");
  }
}
function banco(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const r = indexedDB.open("guimaraes-cofre", 2);
    r.onupgradeneeded = () => {
      if (!r.result.objectStoreNames.contains("rascunhos")) r.result.createObjectStore("rascunhos", { keyPath: "id" });
      if (!r.result.objectStoreNames.contains("preparo")) r.result.createObjectStore("preparo");
    };
    r.onsuccess = () => {
      r.result.onversionchange = () => r.result.close();
      resolve(r.result);
    };
    r.onerror = () => reject(Error("Não foi possível abrir o armazenamento protegido neste navegador."));
    r.onblocked = () => reject(Error("Feche outras janelas antigas do aplicativo para atualizar o cofre."));
  });
}
function resultado<T>(r: IDBRequest<T>): Promise<T> {
  return new Promise((resolve, reject) => {
    r.onsuccess = () => resolve(r.result);
    r.onerror = () => reject(r.error);
  });
}
function concluir(tx: IDBTransaction): Promise<void> {
  return new Promise((resolve, reject) => {
    tx.oncomplete = () => resolve();
    tx.onabort = () => reject(tx.error ?? Error("Gravação local cancelada."));
    tx.onerror = () => reject(tx.error ?? Error("Armazenamento indisponível ou sem espaço."));
  });
}
/** Copia envelopes anteriores sem decifrar. Só remove a origem depois da confirmação da transação. */
async function migrarLegado(db: IDBDatabase) {
  const legados = Object.keys(localStorage)
    .filter((k) => k.startsWith(PREFIXO))
    .flatMap((k) => {
      try {
        const bruto = localStorage.getItem(k)!;
        const r = JSON.parse(bruto) as Rascunho;
        return r.v === 1 && typeof r.cifra === "string" && r.cifra.length <= 200000
          ? [{ k, bruto, r: { ...r, id: `legado:${r.contexto}:${r.criado}`, revisao: 0 } }]
          : [];
      } catch {
        return [];
      }
    });
  if (!legados.length) return;
  const tx = db.transaction("rascunhos", "readwrite"),
    fim = concluir(tx),
    store = tx.objectStore("rascunhos");
  await Promise.all(
    legados.map(async ({ r }) => {
      if (!(await resultado(store.get(r.id)))) store.put(r);
    }),
  );
  await fim;
  for (const { k, bruto } of legados) if (localStorage.getItem(k) === bruto) localStorage.removeItem(k);
}
export async function listarRascunhos(contexto?: string): Promise<Rascunho[]> {
  const db = await banco();
  try {
    await migrarLegado(db);
    const tx = db.transaction("rascunhos", "readwrite"),
      fim = concluir(tx),
      store = tx.objectStore("rascunhos"),
      lista = (await resultado(store.getAll())) as Rascunho[];
    for (const r of lista) if (r.expira <= Date.now() && r.id) store.delete(r.id);
    await fim;
    return lista
      .filter((r) => r.expira > Date.now() && (!contexto || r.contexto === contexto))
      .sort((a, b) => b.criado - a.criado);
  } finally {
    db.close();
  }
}
export function conferirRevisao(atual: Rascunho | undefined, proposta: Rascunho) {
  if ((atual?.revisao ?? 0) !== (proposta.revisao ?? 1) - 1)
    throw Error(
      "Outra janela alterou este rascunho. Recupere a revisão mais recente ou guarde uma cópia independente.",
    );
}
export async function guardarRascunho(r: Rascunho) {
  if (r.v !== 2 || !r.id || !r.revisao) throw Error("Formato de gravação inválido.");
  const db = await banco();
  try {
    const tx = db.transaction("rascunhos", "readwrite"),
      fim = concluir(tx),
      store = tx.objectStore("rascunhos");
    const [atual, total] = await Promise.all([
      resultado(store.get(r.id)) as Promise<Rascunho | undefined>,
      resultado(store.count()),
    ]);
    try {
      conferirRevisao(atual, r);
      if (!atual && total >= 10) throw Error("Limite de 10 rascunhos. Apague os já recuperados.");
      store.put(r);
    } catch (e) {
      tx.abort();
      await fim.catch(() => {});
      throw e;
    }
    await fim;
  } finally {
    db.close();
  }
}
export async function apagarRascunhos(contexto?: string, id?: string, revisao?: number) {
  const db = await banco();
  try {
    const tx = db.transaction("rascunhos", "readwrite"),
      fim = concluir(tx),
      store = tx.objectStore("rascunhos"),
      lista = (await resultado(store.getAll())) as Rascunho[];
    try {
      for (const r of lista)
        if ((!contexto || r.contexto === contexto) && (!id || r.id === id)) {
          if (revisao !== undefined && r.revisao !== revisao)
            throw Error("O rascunho mudou em outra janela. Atualize a lista antes de apagar.");
          if (r.id) store.delete(r.id);
        }
    } catch (e) {
      tx.abort();
      await fim.catch(() => {});
      throw e;
    }
    await fim;
  } finally {
    db.close();
  }
}

/** Preparo opaco do cadastro, sem nome/identificador do usuário nem credencial. */
export async function prepararCadastroOffline(contexto: string) {
  const db = await banco();
  try {
    const tx = db.transaction("preparo", "readwrite"),
      fim = concluir(tx);
    tx.objectStore("preparo").put({ contexto, expira: Date.now() + 86400000 }, "cadastro-atual");
    await fim;
  } finally {
    db.close();
  }
}
export async function lerContextoCadastroOffline(): Promise<string | null> {
  const db = await banco();
  try {
    const tx = db.transaction("preparo", "readonly"),
      fim = concluir(tx),
      preparo = await resultado(tx.objectStore("preparo").get("cadastro-atual"));
    await fim;
    return preparo?.expira > Date.now() && typeof preparo.contexto === "string" ? preparo.contexto : null;
  } finally {
    db.close();
  }
}
/** Alterações nesses campos exigem gravação online, mesmo quando o restante já está protegido. */
export function partesForaDoCofre(d: unknown): unknown {
  if (!d || typeof d !== "object" || Array.isArray(d)) return {};
  return Object.fromEntries(
    Object.entries(d).flatMap(([k, v]) => {
      if (vedados.test(k)) return [[k, v]];
      const parte = partesForaDoCofre(v);
      return Object.keys(parte as object).length ? [[k, parte]] : [];
    }),
  );
}
