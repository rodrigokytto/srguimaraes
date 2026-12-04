// Armazenamento no aparelho (IndexedDB, área privada do app). Nada fica só na memória: fechar o app não perde dados.

const NOME = "casanova-campo";
const VERSAO = 2;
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
      // v2: fotos guardadas à parte, endereçadas pelo SHA-256, para irem uma a uma na sincronização.
      if (!db.objectStoreNames.contains("anexos")) db.createObjectStore("anexos", { keyPath: "sha256" });
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
  return conexao;
}

async function transacionar(lojas, modo, fazer) {
  const db = await abrir();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(lojas, modo);
    const pedido = fazer(tx);
    tx.oncomplete = () => resolve(pedido instanceof IDBRequest ? pedido.result : undefined);
    tx.onerror = () => reject(tx.error ?? new Error("Falha de gravação no armazenamento do aparelho."));
    tx.onabort = () => reject(tx.error ?? new Error("Gravação cancelada (espaço cheio?)."));
  });
}

const operar = (loja, modo, fazer) => transacionar(loja, modo, (tx) => fazer(tx.objectStore(loja)));

/** Grava a ficha, os anexos e a remoção do rascunho na mesma transação. */
export const guardarRegistro = (registro, { anexos = [], substitui, rascunho } = {}) =>
  transacionar(["registros", "anexos", "config"], "readwrite", (tx) => {
    const registros = tx.objectStore("registros");
    const fotos = tx.objectStore("anexos");
    for (const a of anexos) {
      const pedido = fotos.get(a.sha256);
      pedido.onsuccess = () => {
        if (!pedido.result) fotos.add({ ...a, usuarioId: registro.usuarioId, enviada: false });
      };
    }
    registros.put({ ...registro, situacao: "pendente", motivo: null, sincronizadoEm: null });
    if (substitui) registros.delete(substitui);
    if (rascunho) tx.objectStore("config").delete(rascunho);
  });

export const atualizarRegistro = (registro) => operar("registros", "readwrite", (s) => s.put(registro));

export const listarRegistros = () => operar("registros", "readonly", (s) => s.getAll());

export const removerRegistro = (id) => operar("registros", "readwrite", (s) => s.delete(id));

/** Foto guardada à parte: { sha256, dados, usuarioId, enviada }. Gravar de novo a mesma foto não duplica. */
export async function guardarAnexo(anexo) {
  const atual = await operar("anexos", "readonly", (s) => s.get(anexo.sha256));
  if (atual) return;
  await operar("anexos", "readwrite", (s) => s.put({ ...anexo, enviada: false }));
}

export const lerAnexo = (sha256) => operar("anexos", "readonly", (s) => s.get(sha256));

export const marcarAnexoEnviado = async (sha256, enviada = true) => {
  const a = await lerAnexo(sha256);
  if (a) await operar("anexos", "readwrite", (s) => s.put({ ...a, enviada }));
};

export const listarAnexos = () => operar("anexos", "readonly", (s) => s.getAll());

export const removerAnexo = (sha256) => operar("anexos", "readwrite", (s) => s.delete(sha256));

export const lerConfig = (chave) => operar("config", "readonly", (s) => s.get(chave));

export const gravarConfig = (chave, valor) => operar("config", "readwrite", (s) => s.put(valor, chave));

export const apagarConfig = (chave) => operar("config", "readwrite", (s) => s.delete(chave));

/** Identificador do aparelho (gerado uma vez), para o servidor saber de qual aparelho veio cada registro. */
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
