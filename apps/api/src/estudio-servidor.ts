import { createHash, randomUUID } from "node:crypto";
import type { RepositorioRegistros } from "@plataforma/db";
import type { SiteImobiliaria } from "@plataforma/mod-imobiliaria";
import { GoogleAuth } from "google-auth-library";
import { type ArquivosEstudio, chaveArquivo } from "./estudio-arquivos.ts";
import type { Projeto } from "./estudio-modelo.ts";

const tipo = "imobiliaria.estudio.servidor",
  projetos = "imobiliaria.estudio.projeto";
export class ErroEstudioServidor extends Error {
  status = 409;
}
type VarianteServidor = {
  id: string;
  duracao: number;
  partes: { indice: number; id: string; hash: string; tamanho: number }[];
  total?: number;
  pronta?: boolean;
  tamanho?: number;
};
export type TrabalhoServidor = {
  id: string;
  tenant: string;
  empresa: string;
  projeto: Projeto;
  marca: Pick<SiteImobiliaria, "marca" | "contatos" | "urlPublica">;
  site: string;
  autor: string;
  locucaoNaApi?: boolean;
  estado: "aguardando" | "processando" | "pronto" | "falhou";
  etapa: string;
  progresso: number;
  inicio: number;
  enviadoEm?: number;
  execucao?: string;
  variantes: VarianteServidor[];
  erro?: string;
};
const hash = (b: Buffer) => createHash("sha256").update(b).digest("hex");
const idParte = (t: string, v: string, i: number) => {
  const h = createHash("sha256").update(`${t}/${v}/${i}`).digest("hex");
  return `${h.slice(0, 8)}-${h.slice(8, 12)}-4${h.slice(13, 16)}-a${h.slice(17, 20)}-${h.slice(20, 32)}`;
};
export function criarFilaEstudioServidor(c: {
  registros: RepositorioRegistros;
  arquivos: ArquivosEstudio;
  disparar: (t: TrabalhoServidor) => Promise<void>;
  locucaoNaApi?: boolean;
}) {
  async function obter(tenant: string, empresa: string, id: string) {
    const t = await c.registros.transacao(tenant, (tx) => tx.obter<TrabalhoServidor>(tipo, id, empresa));
    if (!t) throw new ErroEstudioServidor("Trabalho não encontrado.");
    return t;
  }
  async function atualizar(t: TrabalhoServidor, fn: (t: TrabalhoServidor) => void) {
    return c.registros.transacao(t.tenant, async (tx) => {
      const atual = await tx.obter<TrabalhoServidor>(tipo, t.id, t.empresa);
      if (!atual) throw new ErroEstudioServidor("Trabalho não encontrado.");
      fn(atual);
      await tx.salvar(tipo, atual.id, atual.empresa, atual);
      const p = await tx.obter<Projeto>(projetos, atual.projeto.id, atual.empresa);
      if (p?.producaoServidor?.id === atual.id) {
        p.producaoServidor = {
          id: atual.id,
          estado: atual.estado,
          etapa: atual.etapa,
          progresso: atual.progresso,
          ...(atual.erro ? { erro: atual.erro } : {}),
        };
        await tx.salvar(projetos, p.id, p.empresaId, p);
      }
      return atual;
    });
  }
  async function conferirRevisao(tenant: string, empresa: string, id: string) {
    const t = await obter(tenant, empresa, id);
    const p = await c.registros.transacao(tenant, (tx) => tx.obter<Projeto>(projetos, t.projeto.id, empresa));
    if (!p || p.revisao !== t.projeto.revisao || p.producaoServidor?.id !== id)
      throw new ErroEstudioServidor("A edição mudou durante a produção. Seus dados atuais foram preservados.");
    return p;
  }
  async function enviar(t: TrabalhoServidor) {
    try {
      await c.disparar(t);
      await atualizar(t, (a) => {
        a.enviadoEm = Date.now();
        delete a.erro;
      });
    } catch {
      await atualizar(t, (a) => {
        a.etapa = "Aguardando nova tentativa de envio ao processador";
        a.enviadoEm = Date.now();
      });
    }
  }
  return {
    obter,
    conferirRevisao,
    async iniciar(site: SiteImobiliaria, p: Projeto, autor: string) {
      if (p.trilha === "arquivo" && !p.musicaId)
        throw new ErroEstudioServidor("Selecione a trilha de áudio antes de produzir.");
      if (
        !p.ativos.some((a) => ["imagem", "video", "modelo"].includes(a.tipo) || /\.(skp|pdf)(?:\s+\d+)?$/i.test(a.nome))
      )
        throw new ErroEstudioServidor("Envie fotos, vídeo, PDF ou modelo 3D antes de produzir.");
      if (p.ativos.length > 80 || p.ativos.reduce((s, a) => s + a.tamanho, 0) > 800 * 1024 * 1024)
        throw new ErroEstudioServidor("Divida as referências em projetos de até 800 MB e 80 arquivos.");
      const salvo = await c.registros.transacao(site.tenantId, async (tx) => {
        const atual = await tx.obter<Projeto>(projetos, p.id, site.empresaId);
        if (!atual) throw new ErroEstudioServidor("Projeto não encontrado.");
        if (atual.producaoServidor && !["pronto", "falhou"].includes(atual.producaoServidor.estado)) {
          const t = await tx.obter<TrabalhoServidor>(tipo, atual.producaoServidor.id, site.empresaId);
          if (t) return { p: atual, t, novo: false };
        }
        if (atual.render?.estado === "renderizando" && Date.parse(atual.render.iniciadoEm) > Date.now() - 1200000)
          throw new ErroEstudioServidor("Aguarde a exportação atual antes de iniciar outra produção.");
        if (atual.producaoGpu && !["pronto", "falhou"].includes(atual.producaoGpu.estado))
          throw new ErroEstudioServidor("Aguarde a produção GPU em andamento.");
        if (atual.revisao !== p.revisao) throw new ErroEstudioServidor("Reabra a edição atual antes de produzir.");
        const todos = await tx.listar<TrabalhoServidor>(tipo, site.empresaId);
        if (todos.filter((t) => t.inicio > Date.now() - 86400000).length >= 20)
          throw new ErroEstudioServidor("Limite diário de 20 produções no servidor atingido.");
        const id = randomUUID(),
          duracoes =
            p.formato === "vertical" && ["whatsapp", "reels"].includes(p.edicao?.padrao ?? "whatsapp")
              ? [23, 47]
              : [p.duracao];
        const t: TrabalhoServidor = {
          id,
          tenant: site.tenantId,
          empresa: site.empresaId,
          site: site.chave,
          autor,
          locucaoNaApi: c.locucaoNaApi,
          projeto: structuredClone(atual),
          marca: { marca: site.marca, contatos: site.contatos, urlPublica: site.urlPublica },
          estado: "aguardando",
          etapa: "Aguardando processador do servidor",
          progresso: 0,
          inicio: Date.now(),
          variantes: duracoes.map((duracao) => ({ id: randomUUID(), duracao, partes: [] })),
        };
        atual.producaoServidor = { id, estado: t.estado, etapa: t.etapa, progresso: 0 };
        await tx.salvar(tipo, id, site.empresaId, t);
        await tx.salvar(projetos, p.id, site.empresaId, atual);
        return { p: atual, t, novo: true };
      });
      if (salvo.novo) await enviar(salvo.t);
      return salvo.p;
    },
    async processar(site: SiteImobiliaria) {
      const todos = await c.registros.transacao(site.tenantId, (tx) =>
        tx.listar<TrabalhoServidor>(tipo, site.empresaId),
      );
      const vencido = todos.find(
        (t) => ["processando", "aguardando"].includes(t.estado) && t.inicio < Date.now() - 3900000,
      );
      if (vencido) {
        await atualizar(vencido, (t) => {
          t.estado = "falhou";
          t.etapa = "Prazo de processamento excedido";
          t.erro = "O servidor não confirmou a conclusão. Suas fontes foram preservadas; tente novamente.";
        });
        return true;
      }
      const t = todos.find((t) => t.estado === "aguardando" && (!t.enviadoEm || t.enviadoEm < Date.now() - 180000));
      if (!t) return false;
      await enviar(t);
      return true;
    },
    async assumir(tenant: string, empresa: string, id: string, execucao: string) {
      const t = await obter(tenant, empresa, id);
      return atualizar(t, (t) => {
        if (["pronto", "falhou"].includes(t.estado) || (t.execucao && t.execucao !== execucao))
          throw new ErroEstudioServidor("Trabalho já assumido ou finalizado.");
        t.execucao = execucao;
        t.estado = "processando";
        t.etapa = "Preparando referências privadas";
        t.progresso = 1;
      });
    },
    async progresso(tenant: string, empresa: string, id: string, pct: number, etapa: string, erro?: string) {
      const t = await obter(tenant, empresa, id);
      return atualizar(t, (t) => {
        if (["pronto", "falhou"].includes(t.estado)) return;
        t.progresso = Math.max(t.progresso, Math.min(99, pct));
        t.etapa = etapa;
        if (erro) {
          t.estado = "falhou";
          t.erro = erro;
        }
      });
    },
    async parte(
      tenant: string,
      empresa: string,
      id: string,
      variante: string,
      indice: number,
      total: number,
      bytes: Buffer,
    ) {
      const t = await obter(tenant, empresa, id);
      if (t.estado !== "processando") throw new ErroEstudioServidor("Processamento não está ativo.");
      const v = t.variantes.find((v) => v.id === variante);
      if (!v || indice >= total || bytes.length > 8 * 1024 * 1024 || !bytes.length)
        throw new ErroEstudioServidor("Parte inválida.");
      const arquivo = idParte(id, variante, indice),
        chave = chaveArquivo(tenant, empresa, t.projeto.id, arquivo),
        sha = hash(bytes);
      try {
        await c.arquivos.salvar(chave, bytes, "application/octet-stream");
      } catch (e) {
        if (hash(await c.arquivos.ler(chave)) !== sha) throw e;
      }
      await atualizar(t, (t) => {
        const v = t.variantes.find((v) => v.id === variante)!;
        if (v.total && v.total !== total) throw new ErroEstudioServidor("Quantidade de partes alterada.");
        if (v.partes.some((p) => p.indice === indice && p.hash !== sha))
          throw new ErroEstudioServidor("Parte já recebida com conteúdo diferente.");
        v.total = total;
        if (!v.partes.some((p) => p.indice === indice))
          v.partes.push({ indice, id: arquivo, hash: sha, tamanho: bytes.length });
      });
    },
    async montarVariante(tenant: string, empresa: string, id: string, variante: string, sha: string) {
      const t = await obter(tenant, empresa, id),
        v = t.variantes.find((v) => v.id === variante);
      if (!v?.total || v.partes.length !== v.total) throw new ErroEstudioServidor("Envio incompleto.");
      if (v.pronta) return;
      const partes = [...v.partes].sort((a, b) => a.indice - b.indice),
        destino = chaveArquivo(tenant, empresa, t.projeto.id, v.id);
      try {
        if (c.arquivos.compor)
          await c.arquivos.compor(
            partes.map((p) => chaveArquivo(tenant, empresa, t.projeto.id, p.id)),
            destino,
            "video/mp4",
          );
        else
          await c.arquivos.salvar(
            destino,
            Buffer.concat(
              await Promise.all(partes.map((p) => c.arquivos.ler(chaveArquivo(tenant, empresa, t.projeto.id, p.id)))),
            ),
            "video/mp4",
          );
      } catch (e) {
        if (hash(await c.arquivos.ler(destino)) !== sha) throw e;
      }
      const bytes = await c.arquivos.ler(destino);
      if (hash(bytes) !== sha || bytes.subarray(4, 8).toString() !== "ftyp")
        throw new ErroEstudioServidor("Integridade do MP4 não confirmada.");
      await atualizar(t, (t) => {
        const v = t.variantes.find((v) => v.id === variante)!;
        v.pronta = true;
        v.tamanho = bytes.length;
      });
    },
    async concluir(tenant: string, empresa: string, id: string) {
      const t = await obter(tenant, empresa, id);
      if (t.estado === "pronto") return;
      await conferirRevisao(tenant, empresa, id);
      if (!t.variantes.every((v) => v.pronta)) throw new ErroEstudioServidor("Aguarde todas as versões do filme.");
      await c.registros.transacao(tenant, async (tx) => {
        const p = await tx.obter<Projeto>(projetos, t.projeto.id, empresa);
        if (!p || p.revisao !== t.projeto.revisao || p.producaoServidor?.id !== id)
          throw new ErroEstudioServidor("A edição mudou durante a produção.");
        for (const v of t.variantes)
          if (!p.ativos.some((a) => a.id === v.id))
            p.ativos.push({
              id: v.id,
              nome: `${p.titulo} · ${v.duracao}s · servidor.mp4`,
              tipo: "video",
              mime: "video/mp4",
              tamanho: v.tamanho!,
            });
        const principal = t.variantes.find((v) => v.duracao === p.duracao) ?? t.variantes[0]!;
        delete p.aprovado;
        p.render = {
          id: t.id,
          arquivo: principal.id,
          tamanho: principal.tamanho,
          estado: "pronto",
          legendas: "",
          revisao: p.revisao,
          formato: p.formato,
          iniciadoEm: new Date(t.inicio).toISOString(),
        };
        p.atualizadoEm = new Date().toISOString();
        p.producaoServidor = { id, estado: "pronto", progresso: 100, etapa: "Filmes concluídos no servidor" };
        t.estado = "pronto";
        t.etapa = p.producaoServidor.etapa!;
        t.progresso = 100;
        await tx.salvar(projetos, p.id, empresa, p);
        await tx.salvar(tipo, id, empresa, t);
      });
    },
  };
}
export type FilaEstudioServidor = ReturnType<typeof criarFilaEstudioServidor>;
export function disparadorCloudRun(
  c: { job: string; origem: string; audiencia?: string },
  buscar: typeof fetch = fetch,
) {
  const audiencia = c.audiencia ?? c.origem;
  if (
    !/^projects\/[a-z0-9-]+\/locations\/[a-z0-9-]+\/jobs\/[a-z0-9-]+$/.test(c.job) ||
    new URL(c.origem).protocol !== "https:" ||
    new URL(audiencia).protocol !== "https:"
  )
    throw Error("Processador do servidor mal configurado.");
  const auth = new GoogleAuth({ scopes: ["https://www.googleapis.com/auth/cloud-platform"] });
  return async (t: TrabalhoServidor) => {
    const client = await auth.getClient();
    const headers = await client.getRequestHeaders();
    const r = await buscar(`https://run.googleapis.com/v2/${c.job}:run`, {
      method: "POST",
      headers: { authorization: headers.get("authorization") ?? "", "content-type": "application/json" },
      signal: AbortSignal.timeout(20000),
      body: JSON.stringify({
        overrides: {
          containerOverrides: [
            {
              env: [
                { name: "ESTUDIO_ORIGEM", value: c.origem },
                { name: "ESTUDIO_AUDIENCIA", value: audiencia },
                { name: "ESTUDIO_TENANT", value: t.tenant },
                { name: "ESTUDIO_EMPRESA", value: t.empresa },
                { name: "ESTUDIO_TRABALHO", value: t.id },
              ],
            },
          ],
          taskCount: 1,
          timeout: "3600s",
        },
      }),
    });
    if (!r.ok) throw Error("O executor não confirmou o envio.");
  };
}
