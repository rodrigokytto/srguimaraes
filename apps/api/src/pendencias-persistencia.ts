import type { RepositorioRegistros } from "@plataforma/db";

/**
 * Persistência das telas de pendências da imobiliária (roleta, vistorias, régua/DIMOB, rateio,
 * parcerias, cadastro por IA, inscrições de push).
 *
 * Antes cada uma guardava os dados num Map em memória do servidor: tudo sumia a cada deploy e cada
 * instância do Cloud Run via uma lista diferente. Agora o Map continua sendo a interface usada pelas
 * rotas (para não reescrever 3 mil linhas de uma vez), mas é recarregado do banco antes de cada
 * requisição e gravado no banco depois de cada requisição que altera dados. O banco é a fonte.
 */
export type EscopoPendencias = { tenantId: string; empresaId: string };

export class MapaPersistente<V> extends Map<string, V> {
  constructor(readonly tipo: string) {
    super();
  }
}

type Ligacao = {
  repo: RepositorioRegistros;
  escopo: () => Promise<EscopoPendencias | null>;
};

const mapas: MapaPersistente<unknown>[] = [];
let ligacao: Ligacao | null = null;

/** Registra um mapa para ser sincronizado com o banco (tipo = nome da coleção no repositório). */
export function mapaPersistente<V>(tipo: string): MapaPersistente<V> {
  if (!/^pendencias_[a-z0-9_]{2,60}$/.test(tipo)) throw new Error(`Tipo de registro inválido: ${tipo}`);
  const mapa = new MapaPersistente<V>(tipo);
  mapas.push(mapa as MapaPersistente<unknown>);
  return mapa;
}

/** Liga os mapas ao repositório real. Sem ligação (testes), os mapas funcionam só em memória. */
export function ligarPersistenciaPendencias(l: Ligacao | null) {
  ligacao = l;
}

export function persistenciaPendenciasLigada() {
  return ligacao !== null && ligacao.repo.modo === "postgres";
}

/** Recarrega todos os mapas a partir do banco (o banco é a fonte; o Map é só a cópia da requisição). */
export async function recarregarPendencias(): Promise<boolean> {
  if (!ligacao) return false;
  const escopo = await ligacao.escopo();
  if (!escopo) return false;
  await ligacao.repo.transacao(escopo.tenantId, async (tx) => {
    for (const mapa of mapas) {
      const itens = await tx.listar<{ chave: string; valor: unknown }>(mapa.tipo, escopo.empresaId);
      Map.prototype.clear.call(mapa);
      for (const item of itens) {
        if (item && typeof item.chave === "string") Map.prototype.set.call(mapa, item.chave, item.valor);
      }
    }
  });
  return true;
}

/** Grava o estado atual de todos os mapas: cria, atualiza e remove o que saiu do Map. */
export async function gravarPendencias(): Promise<boolean> {
  if (!ligacao) return false;
  const escopo = await ligacao.escopo();
  if (!escopo) return false;
  await ligacao.repo.transacao(escopo.tenantId, async (tx) => {
    for (const mapa of mapas) {
      const noBanco = await tx.listar<{ chave: string }>(mapa.tipo, escopo.empresaId);
      const atuais = new Set(mapa.keys());
      for (const item of noBanco) {
        if (item?.chave && !atuais.has(item.chave))
          await tx.remover(mapa.tipo, idRegistro(item.chave), escopo.empresaId);
      }
      for (const [chave, valor] of mapa.entries()) {
        await tx.salvar(mapa.tipo, idRegistro(chave), escopo.empresaId, { chave, valor });
      }
    }
  });
  return true;
}

/** O id do registro precisa ser estável e seguro para o repositório; a chave original fica no valor. */
function idRegistro(chave: string) {
  return chave.replace(/[^a-zA-Z0-9_-]/g, "_").slice(0, 120) || "vazio";
}
