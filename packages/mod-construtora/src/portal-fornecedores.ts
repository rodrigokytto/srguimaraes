import { createHash, randomBytes, randomUUID, timingSafeEqual } from "node:crypto";
import type { RepositorioRegistros, TransacaoRegistros } from "@plataforma/db";
import { z } from "zod";
import { tributacaoProposta } from "./comparacao-itens-propostas.ts";

const cursorHistorico = z
  .object({ ordem: z.iso.datetime(), id: z.string().min(1).max(200), contexto: z.string().regex(/^[a-f0-9]{64}$/) })
  .strict();
export const filtrosHistoricoFornecedor = z
  .object({
    limite: z.number().int().min(1).max(50).default(20),
    de: z.iso.date().optional(),
    ate: z.iso.date().optional(),
    versao: z.number().int().positive().optional(),
    anexos: z.enum(["todos", "com", "sem"]).default("todos"),
    estadoCorrecao: z.enum(["todos", "pendente", "respondida"]).default("todos"),
    cursorVersoes: cursorHistorico.optional(),
    cursorCorrecoes: cursorHistorico.optional(),
  })
  .strict();

export const entradaCorrecaoFornecedor = z
  .object({
    id: z.uuid(),
    conviteId: z.string().regex(/^[a-f0-9]{64}$/),
    versao: z.number().int().positive(),
    mensagem: z.string().trim().min(10).max(3000),
    prazoResposta: z.iso.date(),
  })
  .strict();
type Correcao = z.infer<typeof entradaCorrecaoFornecedor> & {
  estado: "pendente" | "respondida";
  envio: "enviando" | "enviado" | "envio_incerto";
  autor: string;
  em: string;
  respondidaVersao?: number;
  respondidaEm?: string;
};
const valor = z.number().int().min(0).max(10_000_000_000);
export const entradaSolicitacaoRegional = z
  .object({
    id: z.uuid(),
    titulo: z.string().trim().min(3).max(160),
    destino: z.string().trim().min(3).max(500),
    prazoResposta: z.iso.date(),
    itens: z
      .array(
        z
          .object({
            descricao: z.string().trim().min(2).max(500),
            quantidade: z.number().positive().max(1_000_000).multipleOf(0.001),
            unidade: z.string().trim().min(1).max(20),
          })
          .strict(),
      )
      .min(1)
      .max(50),
  })
  .strict();
export const entradaPropostaRegional = z
  .object({
    versao: z.number().int().nonnegative(),
    anexoIds: z.array(z.uuid()).max(10).optional(),
    itens: z
      .array(
        z
          .object({
            precoUnitarioCentavos: valor,
            marca: z.string().trim().min(1).max(120),
            quantidade: z.number().positive().max(1_000_000).multipleOf(0.001).optional(),
            unidade: z.string().trim().min(1).max(20).optional(),
            tributacao: tributacaoProposta.optional(),
          })
          .strict(),
      )
      .min(1)
      .max(50),
    freteCentavos: valor,
    descargaCentavos: valor,
    adicionaisCentavos: valor,
    descontoCentavos: valor,
    prazoDias: z.number().int().min(0).max(365),
    validadeAte: z.iso.date(),
    pagamento: z.string().trim().min(3).max(500),
    tipoFrete: z.enum(["CIF", "FOB"]),
    observacoes: z.string().trim().max(3000),
    confirmado: z.literal(true),
  })
  .strict();
export type PropostaRegional = z.infer<typeof entradaPropostaRegional> & { totalCentavos: number; recebidaEm: string };
type Solicitacao = z.infer<typeof entradaSolicitacaoRegional> & { empresaId: string; criadaEm: string; autor: string };
type Anexo = {
  id: string;
  nome: string;
  mime: "application/pdf" | "image/png" | "image/jpeg";
  hash: string;
  bytes: number;
  em: string;
};
type Convite = {
  id: string;
  empresaId: string;
  solicitacaoId: string;
  fornecedorId: string;
  fornecedorNome: string;
  tokenHash: string;
  expiraEm: string;
  estado: "enviando" | "enviado" | "envio_incerto" | "revogado";
  atualizadoEm: string;
  anexos: Anexo[];
  anexosHistoricos?: Anexo[];
  proposta?: PropostaRegional;
  correcao?: Correcao;
};
export interface ConfigPortalFornecedores {
  repo: RepositorioRegistros;
  empresa: (tenant: string) => Promise<{ id: string }>;
  origem: string;
  agora?: () => Date;
  email?: {
    disponivel(t: string, e: string): Promise<boolean>;
    enviar(t: string, e: string, m: { para: string; texto: string; assunto: string; urlAcao?: string }): Promise<void>;
  };
  arquivos?: {
    gravar(chave: string, bytes: Uint8Array, mime: Anexo["mime"]): Promise<void>;
    ler(chave: string): Promise<Uint8Array | null>;
    remover(chave: string): Promise<void>;
    verificar(bytes: Uint8Array, mime: Anexo["mime"]): Promise<boolean>;
  };
}
const hash = (s: string | Uint8Array) => createHash("sha256").update(s).digest("hex");
const resumo = (c: Convite) => {
  const { tokenHash: _, anexosHistoricos: __, ...r } = c;
  return r;
};
export function criarPortalFornecedores(config: ConfigPortalFornecedores) {
  const { repo, empresa } = config;
  const agora = config.agora ?? (() => new Date());
  const hoje = () => new Intl.DateTimeFormat("sv-SE", { timeZone: "America/Sao_Paulo" }).format(agora());
  async function auditar(tx: TransacaoRegistros, empresaId: string, tipo: string, id: string, ator: string) {
    await tx.salvar("compras_regionais_auditoria", randomUUID(), empresaId, {
      tipo,
      id,
      ator,
      em: agora().toISOString(),
    });
  }
  function credencial(acesso: string) {
    const p = acesso.split(".");
    if (
      p.length !== 3 ||
      !z.uuid().safeParse(p[0]).success ||
      !/^[a-f0-9]{64}$/.test(p[1]!) ||
      !/^[a-f0-9]{64}$/.test(p[2]!)
    )
      throw Error("Convite inválido ou expirado.");
    return { tenant: p[0]!, id: p[1]!, segredo: p[2]! };
  }
  async function conferir(tx: TransacaoRegistros, acesso: string) {
    const a = credencial(acesso);
    const c = await tx.obter<Convite>("compras_convite", a.id);
    if (
      !c ||
      c.estado === "revogado" ||
      c.expiraEm < agora().toISOString() ||
      !timingSafeEqual(Buffer.from(c.tokenHash, "hex"), Buffer.from(hash(a.segredo), "hex"))
    )
      throw Error("Convite inválido ou expirado.");
    const s = await tx.obter<Solicitacao>("compras_solicitacao", c.solicitacaoId, c.empresaId);
    if (!s || (c.correcao?.prazoResposta ?? s.prazoResposta) < hoje()) throw Error("Prazo de resposta encerrado.");
    return { c, s };
  }
  return {
    async listar(t: string) {
      const e = await empresa(t);
      return repo.transacao(t, async (tx) => ({
        solicitacoes: await tx.listar<Solicitacao>("compras_solicitacao", e.id),
        convites: (await tx.listar<Convite>("compras_convite", e.id)).map(resumo),
      }));
    },
    async criar(t: string, entrada: z.infer<typeof entradaSolicitacaoRegional>, ator: string) {
      const i = entradaSolicitacaoRegional.parse(entrada),
        e = await empresa(t);
      if (i.prazoResposta < hoje() || Date.parse(i.prazoResposta) > agora().getTime() + 30 * 86400000)
        throw Error("Prazo deve estar entre hoje e os próximos 30 dias.");
      return repo.transacao(t, async (tx) => {
        const existente = await tx.obter<Solicitacao>("compras_solicitacao", i.id, e.id);
        if (existente) return existente;
        const s = { ...i, empresaId: e.id, criadaEm: agora().toISOString(), autor: ator };
        await tx.salvar("compras_solicitacao", s.id, e.id, s);
        await auditar(tx, e.id, "solicitacao_criada", s.id, ator);
        return s;
      });
    },
    async convidar(t: string, i: { solicitacaoId: string; fornecedorId: string }, ator: string) {
      const e = await empresa(t);
      if (!config.email || !(await config.email.disponivel(t, e.id)))
        throw Error("Configure o envio autenticado por contato@kytto.com.br em Integrações.");
      const id = hash(`${e.id}:${i.solicitacaoId}:${i.fornecedorId}`),
        segredo = randomBytes(32).toString("hex");
      const preparo = await repo.transacao(t, async (tx) => {
        const existente = await tx.obter<Convite>("compras_convite", id, e.id);
        if (existente) return { existente };
        const s = await tx.obter<Solicitacao>("compras_solicitacao", i.solicitacaoId, e.id);
        const f = await tx.obter<{ nome: string; email: string }>("fornecedor_regional", i.fornecedorId, e.id);
        if (!s || s.prazoResposta < hoje() || !f?.email)
          throw Error("Confira a solicitação, seu prazo e o e-mail cadastrado do fornecedor.");
        const c: Convite = {
          id,
          empresaId: e.id,
          solicitacaoId: s.id,
          fornecedorId: i.fornecedorId,
          fornecedorNome: f.nome,
          tokenHash: hash(segredo),
          expiraEm: new Date(`${s.prazoResposta}T23:59:59.999-03:00`).toISOString(),
          estado: "enviando",
          atualizadoEm: agora().toISOString(),
          anexos: [],
        };
        await tx.salvar("compras_convite", id, e.id, c);
        await auditar(tx, e.id, "convite_preparado", id, ator);
        return { c, s, para: f.email };
      });
      if (preparo.existente) return resumo(preparo.existente);
      const { c, s, para } = preparo;
      let estado: Convite["estado"] = "enviado";
      try {
        const origem = new URL(config.origem);
        if (origem.protocol !== "https:") throw Error("Origem segura não configurada.");
        const link = `${origem.origin}/fornecedor/cotacao#acesso=${t}.${id}.${segredo}`;
        await config.email.enviar(t, e.id, {
          para,
          urlAcao: link,
          assunto: `Casa Nova — solicitação de cotação: ${s.titulo}`,
          texto: `Olá, ${c.fornecedorNome}.\nA Casa Nova solicita sua proposta para ${s.titulo}.\nPrazo de resposta: ${s.prazoResposta}.\nAcesse o convite individual para conferir itens e destino, informar preço, frete, prazo e anexar sua proposta:\n${link}\nEste acesso é pessoal: não encaminhe. A solicitação não representa aprovação de compra.`,
        });
      } catch {
        estado = "envio_incerto";
      }
      return repo.transacao(t, async (tx) => {
        const atual = await tx.obter<Convite>("compras_convite", id, e.id);
        if (!atual) throw Error("Convite indisponível.");
        if (atual.estado !== "revogado") atual.estado = estado;
        atual.atualizadoEm = agora().toISOString();
        await tx.salvar("compras_convite", id, e.id, atual);
        await auditar(tx, e.id, estado, id, ator);
        return resumo(atual);
      });
    },
    async compararVersoes(t: string, conviteId: string) {
      const e = await empresa(t);
      return repo.transacao(t, async (tx) => {
        const convite = await tx.obter<Convite>("compras_convite", conviteId, e.id);
        if (!convite) throw Error("Convite não encontrado.");
        const solicitacao = await tx.obter<Solicitacao>("compras_solicitacao", convite.solicitacaoId, e.id);
        const anterior = await tx.obter<PropostaRegional & { anexos: Anexo[] }>(
          "compras_proposta_versao",
          `${conviteId}:1`,
          e.id,
        );
        const nova = await tx.obter<PropostaRegional & { anexos: Anexo[] }>(
          "compras_proposta_versao",
          `${conviteId}:2`,
          e.id,
        );
        if (!anterior || !nova) throw Error("A comparação exige as versões 1 e 2 no histórico.");
        return { anterior, nova, descricoes: solicitacao?.itens.map((item) => item.descricao) ?? [] };
      });
    },
    async historico(t: string, conviteId: string, entrada: z.input<typeof filtrosHistoricoFornecedor> = {}) {
      const e = await empresa(t);
      const i = filtrosHistoricoFornecedor.parse(entrada);
      if (i.de && i.ate && i.de > i.ate) throw Error("Data inicial deve ser anterior à final.");
      const { cursorVersoes, cursorCorrecoes, ...filtros } = i;
      const contexto = hash(JSON.stringify([t, e.id, conviteId, filtros]));
      for (const [cursor, lista] of [
        [cursorVersoes, "versoes"],
        [cursorCorrecoes, "correcoes"],
      ] as const) {
        if (cursor && cursor.contexto !== hash(`${contexto}:${lista}`))
          throw Error("Cursor incompatível com os filtros. Consulte a primeira página.");
      }
      const de = i.de ? new Date(`${i.de}T00:00:00-04:00`).toISOString() : undefined;
      const ate = i.ate ? new Date(Date.parse(`${i.ate}T00:00:00-04:00`) + 86400000).toISOString() : undefined;
      return repo.transacao(t, async (tx) => {
        if (!(await tx.obter<Convite>("compras_convite", conviteId, e.id))) throw Error("Convite não encontrado.");
        const comuns = { vinculo: { campo: "conviteId", valor: conviteId }, limite: i.limite, de, ate };
        const versoes = await tx.paginaPorVinculo<PropostaRegional & { conviteId: string; anexos: Anexo[] }>(
          "compras_proposta_versao",
          e.id,
          {
            ...comuns,
            campoOrdem: "recebidaEm",
            antes: cursorVersoes,
            iguais: i.versao ? { versao: i.versao } : undefined,
            colecao: i.anexos === "todos" ? undefined : { campo: "anexos", presente: i.anexos === "com" },
          },
        );
        const correcoes = await tx.paginaPorVinculo<Correcao>("compras_correcao", e.id, {
          ...comuns,
          campoOrdem: "em",
          antes: cursorCorrecoes,
          iguais: {
            ...(i.versao ? { versao: i.versao } : {}),
            ...(i.estadoCorrecao !== "todos" ? { estado: i.estadoCorrecao } : {}),
          },
        });
        return {
          versoes: versoes.itens.map((v) => v.valor),
          correcoes: correcoes.itens.map((c) => c.valor),
          proximaVersoes: versoes.proximo ? { ...versoes.proximo, contexto: hash(`${contexto}:versoes`) } : null,
          proximaCorrecoes: correcoes.proximo
            ? { ...correcoes.proximo, contexto: hash(`${contexto}:correcoes`) }
            : null,
          limite: i.limite,
        };
      });
    },
    async solicitarCorrecao(t: string, entrada: z.infer<typeof entradaCorrecaoFornecedor>, ator: string) {
      const i = entradaCorrecaoFornecedor.parse(entrada),
        e = await empresa(t);
      if (!ator.trim()) throw Error("Sessão individual necessária.");
      if (i.prazoResposta < hoje() || Date.parse(i.prazoResposta) > agora().getTime() + 30 * 86400000)
        throw Error("Prazo deve estar entre hoje e os próximos 30 dias.");
      if (!config.email || !(await config.email.disponivel(t, e.id)))
        throw Error("Configure o envio autenticado em Integrações.");
      const segredo = randomBytes(32).toString("hex");
      const preparo = await repo.transacao(t, async (tx) => {
        const existente = await tx.obter<Correcao>("compras_correcao", i.id, e.id);
        if (existente) {
          if (
            existente.conviteId !== i.conviteId ||
            existente.versao !== i.versao ||
            existente.mensagem !== i.mensagem ||
            existente.prazoResposta !== i.prazoResposta
          )
            throw Error("Identificador já utilizado para outra correção.");
          return { existente };
        }
        const c = await tx.obter<Convite>("compras_convite", i.conviteId, e.id);
        if (!c || c.estado === "revogado" || c.proposta?.versao !== i.versao)
          throw Error("Confira o convite e a versão atual da proposta.");
        if (c.correcao?.estado === "pendente")
          throw Error("Já existe correção pendente. Confira o envio e aguarde a resposta.");
        const f = await tx.obter<{ email: string }>("fornecedor_regional", c.fornecedorId, e.id);
        if (!f?.email) throw Error("Fornecedor sem e-mail cadastrado.");
        const correcao: Correcao = {
          ...i,
          estado: "pendente",
          envio: "enviando",
          autor: ator,
          em: agora().toISOString(),
        };
        c.correcao = correcao;
        c.tokenHash = hash(segredo);
        c.expiraEm = new Date(`${i.prazoResposta}T23:59:59.999-03:00`).toISOString();
        c.atualizadoEm = agora().toISOString();
        await tx.salvar("compras_convite", c.id, e.id, c);
        await tx.salvar("compras_correcao", i.id, e.id, correcao);
        await auditar(tx, e.id, "correcao_solicitada", i.id, ator);
        return { c, para: f.email, correcao };
      });
      if (preparo.existente) return preparo.existente;
      let envio: Correcao["envio"] = "enviado";
      try {
        const origem = new URL(config.origem);
        if (origem.protocol !== "https:") throw Error("Origem segura não configurada.");
        const link = `${origem.origin}/fornecedor/cotacao#acesso=${t}.${i.conviteId}.${segredo}`;
        await config.email.enviar(t, e.id, {
          para: preparo.para,
          assunto: "Casa Nova — correção da proposta",
          urlAcao: link,
          texto: `Olá, ${preparo.c.fornecedorNome}.\nA equipe solicita correção da versão ${i.versao}:\n${i.mensagem}\nPrazo: ${i.prazoResposta}.\nConfira os campos e anexos e envie uma nova versão pelo acesso individual:\n${link}\nO acesso anterior foi substituído. Não encaminhe. O reenvio exige conferência da equipe e não confirma compra.`,
        });
      } catch {
        envio = "envio_incerto";
      }
      return repo.transacao(t, async (tx) => {
        const r = await tx.obter<Correcao>("compras_correcao", i.id, e.id);
        const c = await tx.obter<Convite>("compras_convite", i.conviteId, e.id);
        if (!r || !c) throw Error("Correção indisponível.");
        r.envio = envio;
        if (c.correcao?.id === i.id) c.correcao = r;
        await tx.salvar("compras_correcao", i.id, e.id, r);
        await tx.salvar("compras_convite", c.id, e.id, c);
        await auditar(tx, e.id, `correcao_${envio}`, i.id, ator);
        return r;
      });
    },
    async revogar(t: string, id: string, ator: string) {
      const e = await empresa(t);
      return repo.transacao(t, async (tx) => {
        const c = await tx.obter<Convite>("compras_convite", id, e.id);
        if (!c) throw Error("Convite não encontrado.");
        c.estado = "revogado";
        c.atualizadoEm = agora().toISOString();
        await tx.salvar("compras_convite", id, e.id, c);
        await auditar(tx, e.id, "convite_revogado", id, ator);
        return resumo(c);
      });
    },
    async acessar(acesso: string) {
      return repo.transacao(credencial(acesso).tenant, async (tx) => {
        const { c, s } = await conferir(tx, acesso);
        return {
          solicitacao: {
            titulo: s.titulo,
            destino: s.destino,
            prazoResposta: c.correcao?.prazoResposta ?? s.prazoResposta,
            itens: s.itens,
          },
          fornecedor: c.fornecedorNome,
          correcao: c.correcao
            ? {
                mensagem: c.correcao.mensagem,
                estado: c.correcao.estado,
                versao: c.correcao.versao,
                prazoResposta: c.correcao.prazoResposta,
              }
            : null,
          proposta: c.proposta ?? null,
          anexos: c.anexos,
          anexosDisponiveis: !!config.arquivos,
        };
      });
    },
    async propor(acesso: string, entrada: z.infer<typeof entradaPropostaRegional>) {
      const i = entradaPropostaRegional.parse(entrada);
      return repo.transacao(credencial(acesso).tenant, async (tx) => {
        const { c, s } = await conferir(tx, acesso);
        if ((c.proposta?.versao ?? 0) !== i.versao) throw Error("A proposta foi atualizada. Reabra antes de enviar.");
        if (i.itens.length !== s.itens.length || i.validadeAte < hoje())
          throw Error("Confira todos os itens e a validade da proposta.");
        const produtos = s.itens.reduce((v, item, n) => {
          const oferta = i.itens[n]!;
          const linha =
            Math.round((oferta.quantidade ?? item.quantidade) * oferta.precoUnitarioCentavos) +
            (oferta.tributacao?.situacao === "acrescidos" ? oferta.tributacao.valorCentavos! : 0);
          if (!Number.isSafeInteger(linha) || !Number.isSafeInteger(v + linha))
            throw Error("Valores excedem o limite de cálculo seguro.");
          return v + linha;
        }, 0);
        const totalCentavos =
          produtos + i.freteCentavos + i.descargaCentavos + i.adicionaisCentavos - i.descontoCentavos;
        if (!Number.isSafeInteger(totalCentavos) || totalCentavos < 0)
          throw Error("Total inválido. Confira valores e desconto.");
        if (i.anexoIds) {
          if (
            new Set(i.anexoIds).size !== i.anexoIds.length ||
            i.anexoIds.some((id) => !c.anexos.some((a) => a.id === id))
          )
            throw Error("Confira os anexos selecionados para esta versão.");
          const removidos = c.anexos.filter((a) => !i.anexoIds!.includes(a.id));
          c.anexosHistoricos = [...(c.anexosHistoricos ?? []), ...removidos];
          c.anexos = c.anexos.filter((a) => i.anexoIds!.includes(a.id));
        }
        c.proposta = { ...i, versao: i.versao + 1, totalCentavos, recebidaEm: agora().toISOString() };
        if (c.correcao?.estado === "pendente") {
          c.correcao = {
            ...c.correcao,
            estado: "respondida",
            respondidaVersao: c.proposta.versao,
            respondidaEm: agora().toISOString(),
          };
          await tx.salvar("compras_correcao", c.correcao.id, c.empresaId, c.correcao);
        }
        await tx.salvar("compras_convite", c.id, c.empresaId, c);
        await tx.salvar("compras_proposta_versao", `${c.id}:${c.proposta.versao}`, c.empresaId, {
          conviteId: c.id,
          ...c.proposta,
          anexos: c.anexos,
        });
        await auditar(tx, c.empresaId, "proposta_recebida", c.id, "fornecedor_convidado");
        return c.proposta;
      });
    },
    async anexar(acesso: string, nome: string, mime: Anexo["mime"], bytes: Uint8Array) {
      const a = credencial(acesso);
      if (!config.arquivos) throw Error("Recebimento seguro de anexos indisponível.");
      if (
        !bytes.length ||
        bytes.length > 5 * 1024 * 1024 ||
        !nome.length ||
        nome.length > 160 ||
        nome.includes("/") ||
        nome.includes("\\") ||
        [...nome].some((c) => c.charCodeAt(0) < 32)
      )
        throw Error("Arquivo inválido. Limite de 5 MB.");
      await repo.transacao(a.tenant, async (tx) => {
        const { c } = await conferir(tx, acesso);
        if (c.anexos.length >= 10) throw Error("Limite de 10 anexos atingido.");
      });
      if (!(await config.arquivos.verificar(bytes, mime)))
        throw Error("Arquivo não aprovado pela verificação de segurança.");
      const anexo: Anexo = {
        id: randomUUID(),
        nome,
        mime,
        bytes: bytes.length,
        hash: hash(bytes),
        em: agora().toISOString(),
      };
      const chave = `${a.tenant}/${anexo.id}`;
      await config.arquivos.gravar(chave, bytes, mime);
      try {
        return await repo.transacao(a.tenant, async (tx) => {
          const { c } = await conferir(tx, acesso);
          const duplicado = c.anexos.find((f) => f.hash === anexo.hash);
          if (duplicado) throw Error("Este arquivo já está anexado.");
          if (c.anexos.length >= 10) throw Error("Limite de 10 anexos atingido.");
          c.anexos.push(anexo);
          await tx.salvar("compras_convite", c.id, c.empresaId, c);
          await auditar(tx, c.empresaId, "anexo_recebido", anexo.id, "fornecedor_convidado");
          return anexo;
        });
      } catch (e) {
        await config.arquivos.remover(chave).catch(() => {});
        throw e;
      }
    },
    async baixarEquipe(t: string, conviteId: string, anexoId: string, ator: string) {
      const e = await empresa(t);
      const a = await repo.transacao(t, async (tx) => {
        const c = await tx.obter<Convite>("compras_convite", conviteId, e.id);
        const anexo = c && [...c.anexos, ...(c.anexosHistoricos ?? [])].find((a) => a.id === anexoId);
        if (!anexo) throw Error("Anexo não disponível.");
        await auditar(tx, e.id, "anexo_consultado", anexo.id, ator);
        return anexo;
      });
      const bytes = await config.arquivos?.ler(`${t}/${a.id}`);
      if (!bytes || hash(bytes) !== a.hash) throw Error("Arquivo indisponível ou integridade inválida.");
      return { ...a, conteudoBase64: Buffer.from(bytes).toString("base64") };
    },
  };
}
