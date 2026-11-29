/**
 * Fiscal do ERP gravado por empresa (sessão da equipe, permissão e empresa da sessão em toda rota):
 * - cadastro fiscal da empresa (CNPJ, IE/IM, município IBGE, regime, ambiente e contador);
 * - emissão de NFS-e, NF-e 55 e NFC-e 65 pela Focus NFe, consulta, cancelamento e retorno (webhook com token).
 *   Sem token da Focus, 503 "Focus NFe não configurada": nenhum número, chave ou protocolo é montado aqui.
 *
 * Serviços exportados para outros módulos (a Resolve, a ótica e o PDV chamam em nome da empresa da sessão deles):
 * `emitirNfse(tenant, empresa, autor, entrada)` e `emitirNfce(tenant, empresa, autor, entrada)` do retorno de
 * `registrarFiscalErp`. A entrada segue `nfseEmissaoSchema`/`nfceEmissaoSchema` de `@plataforma/mod-fiscal`.
 */
import { createHash, timingSafeEqual } from "node:crypto";
import type { RepositorioRegistros } from "@plataforma/db";
import {
  type AmbienteFiscal,
  type CifraEnvelope,
  type EntradaNfce,
  type EntradaNfse,
  ErroFiscal,
  gerarEcd,
  gerarEfdContribuicoes,
  type IaClassificacao,
  type LancamentoContabil,
  type ModeloFiscal,
  ServicoClassificacaoNcm,
  ServicoCofreCertificados,
  ServicoEmissaoFiscal,
} from "@plataforma/mod-fiscal";
import type { FastifyInstance, FastifyReply, FastifyRequest } from "fastify";
import { z } from "zod";
import type { Sessao } from "./acesso.ts";
import type { EmissorNfce } from "./erp-pdv.ts";
import { montarZipBuffer } from "./erp-rotas.ts";

const PERMISSAO_FISCAL = {
  ler: "fiscal.ler",
  configurar: "fiscal.configurar",
  emitir: "fiscal.nfse.homologacao",
  producao: "fiscal.nfse.producao",
  certificado: "acesso.gerenciar",
} as const;

export interface DepsFiscalErp {
  sessao: (cabecalho?: string) => Promise<Sessao | null>;
  resolverSite: (chave: string) => Promise<{ tenantId: string; empresaId: string } | null>;
  repositorio: RepositorioRegistros;
  /** Token da conta Focus NFe por ambiente (cofre do servidor). */
  tokenFocus: (ambiente: AmbienteFiscal) => string | undefined;
  /** Token que a Focus envia no cabeçalho Authorization do webhook. Sem ele, o webhook responde 503. */
  tokenWebhookFocus?: string;
  /** Lançamentos do razão do ERP (erp-razao.ts) da empresa, fonte do SPED. Sem isso, o SPED responde 503. */
  lancamentosRazao?: (tenant: string, empresa: string) => Promise<LancamentoContabil[]>;
  /** Cérebro da plataforma (mod-ia). Sem ele, a classificação NCM sai pela regra (busca na tabela). */
  ia?: IaClassificacao;
  /** Cifra envelope do cofre de certificados (Google Cloud KMS). Sem ela, o envio do .pfx responde 503. */
  cifraCertificados?: CifraEnvelope;
  /** Item do catálogo do ERP com o cadastro fiscal (PDV do ERP). Sem isso, o PDV fiscal responde 503. */
  itemCatalogo?: (tenant: string, empresa: string, id: string) => Promise<ItemCatalogoFiscal | null>;
  requisitar?: typeof fetch;
  agora?: () => Date;
}

/** O que o PDV precisa do item do catálogo: preço e cadastro fiscal vêm do servidor, nunca do navegador. */
export interface ItemCatalogoFiscal {
  id: string;
  sku: string;
  nome: string;
  unidade: string;
  preco: number;
  codigoBarras: string;
  pendenciasFiscais: string[];
  fiscal: {
    descricaoFiscal: string;
    origem: string;
    ncm: string;
    cest: string;
    cfopInterno: string;
    cstIcms: string;
    csosn: string;
    aliquotaIcms: number | null;
    cstPis: string;
    cstCofins: string;
  };
}

export type EscopoFiscal = { tenantId: string; empresaId: string; usuarioId: string; permissoes: string[] };

const tem = (s: { permissoes: string[] }, p: string) => s.permissoes.includes("*") || s.permissoes.includes(p);

export async function registrarFiscalErp(app: FastifyInstance, deps: DepsFiscalErp) {
  const emissao = new ServicoEmissaoFiscal({
    repositorio: deps.repositorio,
    tokenFocus: deps.tokenFocus,
    requisitar: deps.requisitar,
    agora: deps.agora,
  });
  const ncm = new ServicoClassificacaoNcm({ repositorio: deps.repositorio, ia: deps.ia, agora: deps.agora });
  const cofre = new ServicoCofreCertificados({
    repositorio: deps.repositorio,
    cifra: deps.cifraCertificados,
    agora: deps.agora,
  });

  /** Sessão + uma das permissões + empresa da sessão. Usado também pela ótica/PDV. */
  const escopo = async (autorizacao: string | undefined, permissoes: string[]): Promise<EscopoFiscal> => {
    const s = await deps.sessao(autorizacao);
    if (!s) throw new ErroFiscal("Entre no painel da equipe.", 401);
    if (!permissoes.some((p) => tem(s, p))) throw new ErroFiscal("Seu perfil não tem permissão para esta ação.", 403);
    const e = await deps.resolverSite(s.site);
    if (!e || e.tenantId !== s.tenantId) throw new ErroFiscal("Empresa da sessão não encontrada.", 403);
    return { tenantId: e.tenantId, empresaId: e.empresaId, usuarioId: s.usuarioId, permissoes: s.permissoes };
  };
  const tratar = async (reply: FastifyReply, fn: () => Promise<unknown>) => {
    try {
      return await fn();
    } catch (e) {
      if (e instanceof ErroFiscal) return reply.code(e.status).send({ ok: false, erro: e.message });
      if (e instanceof z.ZodError) {
        const i = e.issues[0];
        const campo = i?.path.length ? `${i.path.join(".")}: ` : "";
        return reply.code(400).send({ ok: false, erro: i ? `${campo}${i.message}` : "Dados inválidos." });
      }
      throw e;
    }
  };
  const rota =
    (permissoes: string[], fn: (e: EscopoFiscal, req: FastifyRequest, reply: FastifyReply) => Promise<unknown>) =>
    (req: FastifyRequest, reply: FastifyReply) =>
      tratar(reply, async () => fn(await escopo(req.headers.authorization, permissoes), req, reply));
  /** Emissão e cancelamento em produção exigem permissão própria. */
  const exigirProducao = async (e: EscopoFiscal) => {
    const cadastro = await emissao.empresa(e.tenantId, e.empresaId);
    if (cadastro?.ambiente === "producao" && !tem(e, PERMISSAO_FISCAL.producao))
      throw new ErroFiscal("Emitir ou cancelar em produção exige a permissão de emissão em produção.", 403);
  };
  const id = (req: FastifyRequest) => String((req.params as { id: string }).id);
  const P = "/api/erp/fiscal";

  // ------------------------------------------------------------ cadastro fiscal da empresa
  app.get(
    `${P}/empresa`,
    rota([PERMISSAO_FISCAL.ler], async (e) => ({
      ok: true,
      empresa: await emissao.empresa(e.tenantId, e.empresaId),
      pendencias: await emissao.pendencias(e.tenantId, e.empresaId),
    })),
  );
  app.put(
    `${P}/empresa`,
    rota([PERMISSAO_FISCAL.configurar], async (e, req) => {
      const ambiente = (req.body as { ambiente?: string } | null)?.ambiente;
      if (ambiente === "producao" && !tem(e, PERMISSAO_FISCAL.producao))
        throw new ErroFiscal("Liberar o ambiente de produção exige a permissão de emissão em produção.", 403);
      return { ok: true, empresa: await emissao.salvarEmpresa(e.tenantId, e.empresaId, e.usuarioId, req.body) };
    }),
  );

  // ------------------------------------------------------------ documentos fiscais
  app.get(
    `${P}/notas`,
    rota([PERMISSAO_FISCAL.ler], async (e, req) => {
      const q = (req.query as { modelo?: string; estado?: string }) ?? {};
      const notas = await emissao.listar(e.tenantId, e.empresaId, q);
      return { ok: true, total: notas.length, notas };
    }),
  );
  app.get(
    `${P}/notas/:id`,
    rota([PERMISSAO_FISCAL.ler], async (e, req) => {
      const nota = await emissao.obter(e.tenantId, e.empresaId, id(req));
      if (!nota) throw new ErroFiscal("Documento fiscal não encontrado.", 404);
      return { ok: true, nota };
    }),
  );
  app.post(
    `${P}/notas/:id/consultar`,
    rota([PERMISSAO_FISCAL.emitir], async (e, req) => ({
      ok: true,
      nota: await emissao.consultar(e.tenantId, e.empresaId, e.usuarioId, id(req)),
    })),
  );
  app.post(
    `${P}/notas/:id/cancelar`,
    rota([PERMISSAO_FISCAL.emitir], async (e, req) => {
      await exigirProducao(e);
      const { justificativa } = z.object({ justificativa: z.string() }).parse(req.body ?? {});
      return { ok: true, nota: await emissao.cancelar(e.tenantId, e.empresaId, e.usuarioId, id(req), justificativa) };
    }),
  );
  const emitir = (modelo: ModeloFiscal) =>
    rota([PERMISSAO_FISCAL.emitir], async (e, req, reply) => {
      await exigirProducao(e);
      const corpo = { origem: { modulo: "erp" }, ...(req.body as object) };
      const nota =
        modelo === "nfse"
          ? await emissao.emitirNfse(e.tenantId, e.empresaId, e.usuarioId, corpo as EntradaNfse)
          : modelo === "nfe"
            ? await emissao.emitirNfe(e.tenantId, e.empresaId, e.usuarioId, corpo as never)
            : await emissao.emitirNfce(e.tenantId, e.empresaId, e.usuarioId, corpo as EntradaNfce);
      // Rejeitada ou incerta não é sucesso: a tela mostra o estado e a mensagem do provedor.
      if (nota.estado === "rejeitada" || nota.estado === "denegada") reply.code(422);
      else if (nota.estado === "incerta") reply.code(202);
      return { ok: nota.estado !== "rejeitada" && nota.estado !== "denegada", nota };
    });
  /**
   * Itens da NFC-e a partir do catálogo gravado da empresa (NCM, CFOP e tributação do servidor). O preço é o do
   * catálogo, salvo quando quem chama já cobrou outro valor (o caixa do PDV).
   */
  const itensDoCatalogo = async (
    tenant: string,
    empresa: string,
    linhas: Array<{ itemId: string; quantidade: number; valorUnitarioCentavos?: number }>,
  ) => {
    if (!deps.itemCatalogo) throw new ErroFiscal("Catálogo do ERP não ligado ao PDV fiscal.", 503);
    const itens = [];
    for (const linha of linhas) {
      const item = await deps.itemCatalogo(tenant, empresa, linha.itemId);
      if (!item) throw new ErroFiscal("Item do catálogo não encontrado nesta empresa.", 404);
      if (item.pendenciasFiscais.length) throw new ErroFiscal(`${item.nome}: ${item.pendenciasFiscais.join(" ")}`, 409);
      const f = item.fiscal;
      itens.push({
        codigo: item.sku || item.id,
        descricao: (f.descricaoFiscal || item.nome).slice(0, 120),
        ncm: f.ncm,
        ...(f.cest ? { cest: f.cest } : {}),
        cfop: f.cfopInterno,
        unidade: item.unidade || "UN",
        quantidade: linha.quantidade,
        valorUnitarioCentavos: linha.valorUnitarioCentavos ?? Math.round(item.preco * 100),
        ...(/^\d{8,14}$/.test(item.codigoBarras) ? { gtin: item.codigoBarras } : {}),
        ...(f.csosn || f.cstIcms ? { icmsSituacaoTributaria: f.csosn || f.cstIcms } : {}),
        ...(f.aliquotaIcms !== null && f.aliquotaIcms !== undefined ? { icmsAliquota: f.aliquotaIcms } : {}),
        ...(f.cstPis ? { pisSituacaoTributaria: f.cstPis } : {}),
        ...(f.cstCofins ? { cofinsSituacaoTributaria: f.cstCofins } : {}),
        ...(/^\d$/.test(f.origem) ? { origemMercadoria: Number(f.origem) } : {}),
      });
    }
    return itens;
  };
  // PDV do ERP: itens do catálogo da empresa (preço e fiscal do servidor) viram NFC-e pela Focus NFe.
  app.post(
    `${P}/pdv/nfce`,
    rota([PERMISSAO_FISCAL.emitir], async (e, req, reply) => {
      if (!deps.itemCatalogo) throw new ErroFiscal("Catálogo do ERP não ligado ao PDV fiscal.", 503);
      await exigirProducao(e);
      const corpo = z
        .object({
          chave: z.string(),
          itens: z
            .array(z.object({ itemId: z.string().min(1).max(80), quantidade: z.number().positive().max(100_000) }))
            .min(1)
            .max(200),
          pagamentos: z.array(z.object({ forma: z.string(), valorCentavos: z.number().int().positive() })).min(1),
          consumidor: z.object({ nome: z.string().optional(), documento: z.string().optional() }).optional(),
        })
        .parse(req.body ?? {});
      const itens = await itensDoCatalogo(e.tenantId, e.empresaId, corpo.itens);
      const nota = await emissao.emitirNfce(e.tenantId, e.empresaId, e.usuarioId, {
        chave: corpo.chave,
        itens,
        pagamentos: corpo.pagamentos as EntradaNfce["pagamentos"],
        ...(corpo.consumidor ? { consumidor: corpo.consumidor } : {}),
        origem: { modulo: "erp", referencia: "pdv" },
      });
      if (nota.estado === "rejeitada" || nota.estado === "denegada") reply.code(422);
      else if (nota.estado === "incerta") reply.code(202);
      return { ok: nota.estado !== "rejeitada" && nota.estado !== "denegada", nota };
    }),
  );
  app.post(`${P}/nfse/emitir`, emitir("nfse"));
  app.post(`${P}/nfe/emitir`, emitir("nfe"));
  app.post(`${P}/nfce/emitir`, emitir("nfce"));

  // ------------------------------------------------------------ cofre do certificado A1
  app.get(
    `${P}/certificados`,
    rota([PERMISSAO_FISCAL.ler], async (e) => ({ ok: true, ...(await cofre.situacao(e.tenantId, e.empresaId)) })),
  );
  app.post(
    `${P}/certificados/upload`,
    rota([PERMISSAO_FISCAL.certificado], async (e, req) => {
      const corpo = z
        .object({ arquivoBase64: z.string().min(16).max(120_000), senha: z.string().min(1).max(200) })
        .parse(req.body ?? {});
      const pfx = Buffer.from(corpo.arquivoBase64.replace(/^data:[^,]*,/, ""), "base64");
      const cadastro = await emissao.empresa(e.tenantId, e.empresaId);
      const info = await cofre.enviar(e.tenantId, e.empresaId, e.usuarioId, pfx, corpo.senha, cadastro?.cnpj);
      return { ok: true, titular: info.titular, ...(await cofre.situacao(e.tenantId, e.empresaId)) };
    }),
  );
  app.delete(
    `${P}/certificados`,
    rota([PERMISSAO_FISCAL.certificado], async (e, req) => {
      const { motivo } = z.object({ motivo: z.string() }).parse(req.body ?? {});
      return { ok: true, ...(await cofre.remover(e.tenantId, e.empresaId, e.usuarioId, motivo)) };
    }),
  );

  // ------------------------------------------------------------ classificação NCM/CEST
  app.get(
    `${P}/ncm/tabela`,
    rota([PERMISSAO_FISCAL.ler], async (e) => ({
      ok: true,
      tabela: await ncm.meta(e.tenantId, e.empresaId),
      iaDisponivel: ncm.iaDisponivel,
    })),
  );
  // Carga do JSON oficial da Receita (Classif/NCM, alguns MB).
  app.post(
    `${P}/ncm/tabela`,
    { bodyLimit: 20 * 1024 * 1024 },
    rota([PERMISSAO_FISCAL.configurar], async (e, req) => ({
      ok: true,
      tabela: await ncm.carregarTabela(e.tenantId, e.empresaId, e.usuarioId, req.body),
    })),
  );
  app.post(
    `${P}/ncm/classificar`,
    rota([PERMISSAO_FISCAL.ler], async (e, req) => {
      const { descricao } = z.object({ descricao: z.string() }).parse(req.body ?? {});
      return { ok: true, classificacao: await ncm.classificar(e.tenantId, e.empresaId, e.usuarioId, descricao) };
    }),
  );
  app.get(
    `${P}/ncm/classificacoes`,
    rota([PERMISSAO_FISCAL.ler], async (e) => ({
      ok: true,
      classificacoes: await ncm.listar(e.tenantId, e.empresaId),
    })),
  );
  app.post(
    `${P}/ncm/classificacoes/:id/revisar`,
    rota([PERMISSAO_FISCAL.configurar], async (e, req) => ({
      ok: true,
      classificacao: await ncm.revisar(e.tenantId, e.empresaId, e.usuarioId, id(req), req.body),
    })),
  );

  // ------------------------------------------------------------ SPED para o contador (do razão gravado)
  app.get(
    `${P}/sped/:tipo`,
    rota([PERMISSAO_FISCAL.configurar], async (e, req, reply) => {
      const tipo = z.enum(["efd-contribuicoes", "ecd"]).parse((req.params as { tipo: string }).tipo);
      const q = z
        .object({ inicio: z.string(), fim: z.string(), formato: z.enum(["txt", "json"]).default("txt") })
        .parse(req.query ?? {});
      if (!deps.lancamentosRazao) throw new ErroFiscal("Razão do ERP não ligado ao SPED.", 503);
      const [empresa, lancamentos] = await Promise.all([
        emissao.empresa(e.tenantId, e.empresaId),
        deps.lancamentosRazao(e.tenantId, e.empresaId),
      ]);
      const arquivo = (tipo === "ecd" ? gerarEcd : gerarEfdContribuicoes)(empresa, lancamentos, q.inicio, q.fim);
      if (q.formato === "json") return { ok: true, ...arquivo };
      // O PVA da Receita lê o arquivo em ISO-8859-1.
      return reply
        .header("content-type", "text/plain; charset=iso-8859-1")
        .header("content-disposition", `attachment; filename="${arquivo.nome}"`)
        .header("x-sped-registros", String(arquivo.registros))
        .send(Buffer.from(arquivo.conteudo, "latin1"));
    }),
  );

  // Pacote mensal do contador: SPED do razão + relação das notas emitidas pela Focus no mês. Nada fixo.
  app.get(
    "/api/admin/erp/fiscal/pacote-contador",
    rota([PERMISSAO_FISCAL.configurar], async (e, req, reply) => {
      const q = z
        .object({
          competencia: z.string().regex(/^\d{4}-(0[1-9]|1[0-2])$/, "Competência AAAA-MM."),
          download: z.string().optional(),
        })
        .parse(req.query ?? {});
      if (!deps.lancamentosRazao) throw new ErroFiscal("Razão do ERP não ligado ao pacote do contador.", 503);
      const inicio = `${q.competencia}-01`;
      const fim = new Date(Date.UTC(Number(q.competencia.slice(0, 4)), Number(q.competencia.slice(5, 7)), 0))
        .toISOString()
        .slice(0, 10);
      const [empresa, lancamentos, notas] = await Promise.all([
        emissao.empresa(e.tenantId, e.empresaId),
        deps.lancamentosRazao(e.tenantId, e.empresaId),
        emissao.listar(e.tenantId, e.empresaId),
      ]);
      const avisos: string[] = [];
      const arquivos: { nome: string; conteudo: Buffer | string }[] = [];
      for (const gerar of [gerarEfdContribuicoes, gerarEcd]) {
        try {
          const a = gerar(empresa, lancamentos, inicio, fim);
          arquivos.push({ nome: a.nome, conteudo: Buffer.from(a.conteudo, "latin1") });
          avisos.push(...a.avisos);
        } catch (erro) {
          // Simples Nacional não entrega EFD-Contribuições: segue sem ela, com aviso. Cadastro faltando barra o pacote.
          if (erro instanceof ErroFiscal && erro.status === 422) avisos.push(erro.message);
          else throw erro;
        }
      }
      const doMes = notas.filter((n) => n.criadoEm.slice(0, 7) === q.competencia);
      arquivos.push({
        nome: `documentos-fiscais-${q.competencia}.csv`,
        conteudo: `\uFEFFMODELO;AMBIENTE;ESTADO;NUMERO;SERIE;CHAVE;PROTOCOLO;VALOR;EMITIDA_EM\r\n${doMes
          .map((n) =>
            [
              n.modelo,
              n.ambiente,
              n.estado,
              n.numero ?? "",
              n.serie ?? "",
              n.chaveAcesso ?? "",
              n.protocolo ?? "",
              (n.valorTotalCentavos / 100).toFixed(2),
              n.criadoEm,
            ].join(";"),
          )
          .join("\r\n")}\r\n`,
      });
      const zip = montarZipBuffer(arquivos);
      if (q.download === "true")
        return reply
          .header("content-type", "application/zip")
          .header("content-disposition", `attachment; filename="Pacote-Contador-${q.competencia}.zip"`)
          .send(zip);
      return {
        sucesso: true,
        competencia: q.competencia,
        totalArquivos: arquivos.length,
        totalDocumentosFiscais: doMes.length,
        tamanhoZipBytes: zip.length,
        sha256Integridade: createHash("sha256").update(zip).digest("hex"),
        arquivos: arquivos.map((a) => ({ nome: a.nome, tamanhoBytes: Buffer.byteLength(a.conteudo) })),
        avisos,
        zipBase64: zip.toString("base64"),
      };
    }),
  );

  // ------------------------------------------------------------ retorno da Focus (webhook)
  app.post("/api/fiscal/focus/retorno/:tenant", async (req, reply) =>
    tratar(reply, async () => {
      if (!deps.tokenWebhookFocus) throw new ErroFiscal("Retorno da Focus NFe não configurado.", 503);
      const recebido = Buffer.from(String(req.headers.authorization ?? ""));
      const esperado = Buffer.from(deps.tokenWebhookFocus);
      if (recebido.length !== esperado.length || !timingSafeEqual(recebido, esperado))
        throw new ErroFiscal("Não autorizado.", 401);
      const tenant = z
        .string()
        .uuid("Tenant inválido.")
        .parse((req.params as { tenant: string }).tenant);
      const { ref } = z.object({ ref: z.string().min(1).max(80) }).parse(req.body ?? {});
      const nota = await emissao.processarRetorno(tenant, ref);
      return { ok: true, estado: nota.estado };
    }),
  );

  return {
    emissao,
    cofre,
    ncm,
    escopo,
    /** NFS-e em nome da empresa (Resolve e outros módulos chamam com o escopo já validado por eles). */
    emitirNfse: (tenant: string, empresa: string, autor: string, entrada: EntradaNfse) =>
      emissao.emitirNfse(tenant, empresa, autor, entrada),
    /** NFC-e em nome da empresa (ótica e PDV do ERP). */
    emitirNfce: (tenant: string, empresa: string, autor: string, entrada: EntradaNfce) =>
      emissao.emitirNfce(tenant, empresa, autor, entrada),
    /**
     * Emissor de NFC-e do PDV do ERP (contrato `EmissorNfce` de erp-pdv.ts): fiscal do item vem do catálogo gravado
     * da empresa, o preço é o cobrado no caixa e a venda é a chave de idempotência. Item avulso não emite.
     */
    emissorNfcePdv: {
      emitirNfce: async (v) => {
        const avulso = v.itens.find((i) => !i.produtoId);
        if (avulso)
          throw new ErroFiscal(
            `${avulso.descricao}: item sem cadastro fiscal no catálogo; a NFC-e não foi emitida.`,
            409,
          );
        const itens = await itensDoCatalogo(
          v.tenantId,
          v.empresaId,
          v.itens.map((i) => ({
            itemId: i.produtoId as string,
            quantidade: i.quantidade,
            valorUnitarioCentavos: i.valorUnitarioCentavos,
          })),
        );
        const nota = await emissao.emitirNfce(v.tenantId, v.empresaId, "pdv-erp", {
          chave: `pdv-${v.vendaId}`,
          itens,
          pagamentos: v.pagamentos.map((p) => ({ forma: p.meio, valorCentavos: p.valorCentavos })),
          origem: { modulo: "erp", referencia: `pdv-venda-${v.numeroVenda}` },
        });
        return {
          status: nota.estado,
          chave: nota.chaveAcesso,
          numero: nota.numero ? Number(nota.numero) : null,
          serie: nota.serie ? Number(nota.serie) : null,
          ...(nota.mensagem ? { mensagem: nota.mensagem } : {}),
        };
      },
    } satisfies EmissorNfce,
  };
}
