// Armazenamento no tablet (IndexedDB, área privada do app). Nada fica só na memória: fechar o app não perde dados.

const NOME = "casanova-campo";
const VERSAO = 1;
let conexao = null;

function abrir() {
  if (conexao) return conexao;
  conexao = new Promise((resolve, reject) => {
    const req = indexedDB.open(NOME, VERSAO);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains("registros")) {
        const s = db.createObjectStore("registros", { keyPath: "id" });
        s.createIndex("situacao", "situacao");
      }
      if (!db.objectStoreNames.contains("config")) db.createObjectStore("config");
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
  return conexao;
}

async function operar(loja, modo, fazer) {
  const db = await abrir();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(loja, modo);
    const pedido = fazer(tx.objectStore(loja));
    tx.oncomplete = () => resolve(pedido instanceof IDBRequest ? pedido.result : undefined);
    tx.onerror = () => reject(tx.error);
    tx.onabort = () => reject(tx.error ?? new Error("Gravação cancelada (espaço cheio?)."));
  });
}

/** Grava o registro como pendente de sincronização. */
export const guardarRegistro = (registro) =>
  operar("registros", "readwrite", (s) =>
    s.put({ ...registro, situacao: "pendente", motivo: null, sincronizadoEm: null }),
  );

export const atualizarRegistro = (registro) => operar("registros", "readwrite", (s) => s.put(registro));

export const listarRegistros = () => operar("registros", "readonly", (s) => s.getAll());

export const removerRegistro = (id) => operar("registros", "readwrite", (s) => s.delete(id));

export const lerConfig = (chave) => operar("config", "readonly", (s) => s.get(chave));

export const gravarConfig = (chave, valor) => operar("config", "readwrite", (s) => s.put(valor, chave));

export const apagarConfig = (chave) => operar("config", "readwrite", (s) => s.delete(chave));

/** Identificador do aparelho (gerado uma vez), para o servidor saber de qual tablet veio cada registro. */
export async function idDispositivo() {
  let id = await lerConfig("dispositivoId");
  if (!id) {
    id = `tablet-${crypto.randomUUID()}`;
    await gravarConfig("dispositivoId", id);
  }
  return id;
}

/** Pede ao navegador para não apagar os dados quando o armazenamento estiver cheio. */
export async function pedirArmazenamentoPersistente() {
  try {
    return (await navigator.storage?.persist?.()) ?? false;
  } catch {
    return false;
  }
}
