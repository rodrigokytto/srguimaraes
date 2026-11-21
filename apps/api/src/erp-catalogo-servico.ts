import { randomUUID } from "node:crypto";
import type { RepositorioRegistros, TransacaoRegistros } from "@plataforma/db";
import { z } from "zod";
import type {
  DadosItemCatalogo,
  FiscalItemCatalogo,
  ItemCatalogoErp,
  TipoItemCatalogo,
} from "./erp-catalogo-modelo.ts";

export const TIPO_REGISTRO_CATALOGO = "erp_catalogo_item";

const UUID = z.string().uuid("Identificador inválido.");
const texto = (max: number) => z.string().trim().max(max);
const textoObrigatorio = (max: number) => texto(max).min(1, "Campo obrigatório.");
const finito = (min: number, max: number) =>
  z
    .number()
    .refine(Number.isFinite, "Número deve ser finito.")
    .min(min, "Número não pode ser negativo.")
    .max(max, "Número fora do limite.");
const inteiro = (min: number, max: number) => finito(min, max).int("Número deve ser inteiro.");
const percentual = z
  .number()
  .refine(Number.isFinite, "Alíquota deve ser finita.")
  .min(0, "Alíquota não pode ser negativa.")
  .max(100, "Alíquota fora do formato percentual.");
const percentualOpcional = percentual.nullable();
const codigo = (regex: RegExp, mensagem: string) => texto(80).refine((v) => v === "" || regex.test(v), mensagem);
const urlHttp = texto(2_048).refine((v) => {
  if (!v) return true;
  try {
    const parsed = new URL(v);
    return parsed.protocol === "http:" || parsed.protocol === "https:";
  } catch {
    return false;
  }
}, "URL deve usar http ou https.");

function gtinValido(value: string): boolean {
  if (!value) return true;
  if (![8, 12, 13, 14].includes(value.length) || !/^\d+$/.test(value)) return false;
  let soma = 0;
  for (let i = value.length - 2, pos = 0; i >= 0; i--, pos++) {
    const numero = Number(value[i]);
    soma += numero * (pos % 2 === 0 ? 3 : 1);
  }
  const esperado = (10 - (soma % 10)) % 10;
  return esperado === Number(value[value.length - 1]);
}

const gtin = texto(14).refine(gtinValido, "GTIN deve ter 8, 12, 13 ou 14 dígitos e checksum válido.");

export const fiscalItemCatalogoSchema = z
  .object({
    documento: z.enum(["nfe", "nfce", "nfse"]),
    descricaoFiscal: texto(240),
    origem: codigo(/^[0-8]$/, "Origem deve ser um código estrutural de 0 a 8."),
    ncm: codigo(/^\d{2}(?:\d{6})?$/, "NCM deve ter 2 ou 8 dígitos."),
    cest: codigo(/^\d{7}$/, "CEST deve ter 7 dígitos."),
    cfopInterno: codigo(/^\d{4}$/, "CFOP interno deve ter 4 dígitos."),
    cfopInterestadual: codigo(/^\d{4}$/, "CFOP interestadual deve ter 4 dígitos."),
    unidadeTributavel: texto(12),
    fatorConversao: finito(0.000001, 1_000_000),
    gtinTributavel: gtin,
    cstIcms: codigo(/^\d{2}$/, "CST ICMS deve ter 2 dígitos, com a origem em campo separado."),
    csosn: codigo(/^\d{3}$/, "CSOSN deve ter 3 dígitos."),
    aliquotaIcms: percentualOpcional,
    reducaoBcIcms: percentualOpcional,
    mvaSt: finito(0, 1_000_000).nullable(),
    aliquotaIcmsSt: percentualOpcional,
    cbenef: texto(40),
    cstPis: codigo(/^\d{2}$/, "CST PIS deve ter 2 dígitos."),
    aliquotaPis: percentualOpcional,
    cstCofins: codigo(/^\d{2}$/, "CST COFINS deve ter 2 dígitos."),
    aliquotaCofins: percentualOpcional,
    cstIpi: codigo(/^\d{2}$/, "CST IPI deve ter 2 dígitos."),
    aliquotaIpi: percentualOpcional,
    enquadramentoIpi: texto(40),
    codigoServicoLc116: codigo(/^\d{1,2}\.\d{2}$/, "Código LC 116 deve seguir o formato 0.00 ou 00.00."),
    codigoTributacaoMunicipal: codigo(/^[\p{L}\p{N}][\p{L}\p{N}._/-]*$/u, "Código municipal inválido."),
    codigoTributacaoNacional: codigo(/^\d{6}$/, "Código nacional de tributação deve ter 6 dígitos."),
    nbs: codigo(/^\d{9}$/, "NBS deve ter 9 dígitos."),
    municipioIncidencia: codigo(/^\d{7}$/, "Município de incidência deve ter 7 dígitos IBGE."),
    aliquotaIss: percentualOpcional,
    issRetido: z.boolean(),
    retencaoIr: percentualOpcional,
    retencaoInss: percentualOpcional,
    retencaoCsll: percentualOpcional,
    cstIbsCbs: codigo(/^\d{3}$/, "CST IBS/CBS deve ter 3 dígitos."),
    classificacaoTributaria: codigo(/^\d{6}$/, "Classificação tributária deve ter 6 dígitos."),
    aliquotaIbsUf: percentualOpcional,
    aliquotaIbsMunicipio: percentualOpcional,
    aliquotaCbs: percentualOpcional,
    observacoes: texto(2_000),
    revisadoContador: z.boolean(),
  })
  .strict()
  .superRefine((fiscal, ctx) => {
    if (
      fiscal.cstIbsCbs &&
      fiscal.classificacaoTributaria &&
      !fiscal.classificacaoTributaria.startsWith(fiscal.cstIbsCbs)
    )
      ctx.addIssue({
        code: "custom",
        path: ["classificacaoTributaria"],
        message: "Classificação tributária deve preservar o prefixo estrutural do CST IBS/CBS.",
      });
  });

export const dadosItemCatalogoSchema = z
  .object({
    sku: texto(80),
    nome: textoObrigatorio(180),
    tipo: z.enum(["produto", "material", "servico"]),
    status: z.enum(["rascunho", "ativo", "inativo"]),
    descricao: texto(4_000),
    categoria: texto(120),
    marca: texto(120),
    fabricante: texto(160),
    modelo: texto(120),
    referencia: texto(120),
    codigoBarras: gtin,
    unidade: textoObrigatorio(12),
    preco: finito(0, 1_000_000_000_000),
    custo: finito(0, 1_000_000_000_000),
    controlarEstoque: z.boolean(),
    estoqueMinimo: finito(0, 1_000_000_000),
    localEstoque: texto(160),
    fornecedor: texto(180),
    pesoKg: finito(0, 1_000_000),
    larguraCm: finito(0, 1_000_000),
    alturaCm: finito(0, 1_000_000),
    comprimentoCm: finito(0, 1_000_000),
    garantiaMeses: inteiro(0, 1_000),
    duracaoMinutos: inteiro(0, 1_000_000),
    caracteristicas: texto(4_000),
    imagemUrl: urlHttp,
    publicarLoja: z.boolean(),
    disponivelPdv: z.boolean(),
    fiscal: fiscalItemCatalogoSchema,
  })
  .strict()
  .superRefine((item, ctx) => {
    if (item.tipo === "servico") {
      if (item.fiscal.documento !== "nfse")
        ctx.addIssue({ code: "custom", path: ["fiscal", "documento"], message: "Serviço deve usar documento NFSe." });
      if (item.fiscal.ncm)
        ctx.addIssue({
          code: "custom",
          path: ["fiscal", "ncm"],
          message: "Serviço não pode usar NCM como classificação.",
        });
      if (item.controlarEstoque)
        ctx.addIssue({ code: "custom", path: ["controlarEstoque"], message: "Serviço não pode controlar estoque." });
      if (item.estoqueMinimo !== 0)
        ctx.addIssue({ code: "custom", path: ["estoqueMinimo"], message: "Serviço não pode ter estoque mínimo." });
      if (item.disponivelPdv)
        ctx.addIssue({
          code: "custom",
          path: ["disponivelPdv"],
          message: "Serviço não pode ficar disponível no PDV NFC-e.",
        });
    } else if (item.fiscal.documento === "nfse") {
      ctx.addIssue({
        code: "custom",
        path: ["fiscal", "documento"],
        message: "Produto/material não pode usar documento NFSe.",
      });
    }
  });

export const corpoCriarCatalogoSchema = z
  .object({ dados: dadosItemCatalogoSchema, duplicadoDe: UUID.optional() })
  .strict();
export const corpoAtualizarCatalogoSchema = z
  .object({ dados: dadosItemCatalogoSchema, versao: z.number().int().positive() })
  .strict();
export const corpoExcluirCatalogoSchema = z.object({ versao: z.number().int().positive() }).strict();

export type ContextoCatalogo = {
  tenantId: string;
  empresaId: string;
  empresaNome: string;
  ator: string;
};
export type DraftCatalogo = DadosItemCatalogo & { duplicadoDe: string };
export type ItemCatalogoPublico = Pick<
  DadosItemCatalogo,
  | "sku"
  | "nome"
  | "tipo"
  | "descricao"
  | "categoria"
  | "marca"
  | "modelo"
  | "unidade"
  | "preco"
  | "caracteristicas"
  | "imagemUrl"
  | "duracaoMinutos"
  | "garantiaMeses"
> & { id: string };

export class ErroCatalogo extends Error {
  readonly status: number;
  readonly codigo: string;
  readonly detalhes?: unknown;
  constructor(mensagem: string, status = 400, codigo = "catalogo_invalido", detalhes?: unknown) {
    super(mensagem);
    this.name = "ErroCatalogo";
    this.status = status;
    this.codigo = codigo;
    this.detalhes = detalhes;
  }
}

function normalizarSku(sku: string): string {
  return sku.trim().toLocaleLowerCase("pt-BR");
}
function clone<T>(value: T): T {
  return structuredClone(value);
}
function agoraIso(agora: () => Date): string {
  return agora().toISOString();
}
function pendenciasFiscais(item: DadosItemCatalogo): string[] {
  const f = item.fiscal;
  const pendencias: string[] = [];
  if (!f.descricaoFiscal) pendencias.push("Informe a descrição fiscal.");
  if (!f.unidadeTributavel) pendencias.push("Informe a unidade tributável.");
  if (!f.cstIbsCbs) pendencias.push("Informe o CST IBS/CBS estrutural.");
  if (!f.classificacaoTributaria) pendencias.push("Informe a classificação tributária estrutural.");
  if (item.tipo === "servico") {
    if (!f.codigoServicoLc116) pendencias.push("Informe o código de serviço LC 116.");
    if (!f.codigoTributacaoNacional) pendencias.push("Informe o código de tributação nacional.");
    if (!f.municipioIncidencia) pendencias.push("Informe o município de incidência.");
    if (f.aliquotaIss === null) pendencias.push("Informe a alíquota ISS aplicável ou encaminhe para revisão fiscal.");
  } else {
    if (f.ncm?.length !== 8) pendencias.push("Informe o NCM completo de 8 dígitos.");
    if (!f.origem) pendencias.push("Informe a origem da mercadoria.");
    if (!f.cfopInterno || !f.cfopInterestadual) pendencias.push("Informe CFOP interno e interestadual.");
    if (!f.cstIcms && !f.csosn) pendencias.push("Informe CST ICMS ou CSOSN conforme o regime.");
  }
  if (!f.revisadoContador) pendencias.push("Cadastro fiscal ainda não foi revisado pelo contador.");
  return pendencias;
}

export function fiscalPendencias(item: DadosItemCatalogo): string[] {
  return pendenciasFiscais(item);
}

function validarDados(dados: DadosItemCatalogo): DadosItemCatalogo {
  return dadosItemCatalogoSchema.parse(dados) as DadosItemCatalogo;
}

function itemParaDados(item: ItemCatalogoErp): DadosItemCatalogo {
  const {
    id: _id,
    tenantId: _tenantId,
    empresaId: _empresaId,
    versao: _versao,
    estoqueAtual: _estoqueAtual,
    criadoEm: _criadoEm,
    atualizadoEm: _atualizadoEm,
    excluidoEm: _excluidoEm,
    duplicadoDe: _duplicadoDe,
    pendenciasFiscais: _pendenciasFiscais,
    ...dados
  } = item;
  return dados;
}

export class ServicoCatalogoErp {
  readonly repositorio: RepositorioRegistros;
  private readonly agora: () => Date;

  constructor(repositorio: RepositorioRegistros, agora = () => new Date()) {
    this.repositorio = repositorio;
    this.agora = agora;
  }

  get modo(): "postgres" | "memoria" {
    return this.repositorio.modo === "postgres" ? "postgres" : "memoria";
  }

  private async auditar(
    tx: TransacaoRegistros,
    contexto: ContextoCatalogo,
    acao: string,
    alvo: string,
    extra: Record<string, unknown> = {},
  ) {
    await tx.salvar("auditoria", randomUUID(), contexto.empresaId, {
      empresa: contexto.empresaId,
      empresaId: contexto.empresaId,
      ator: contexto.ator,
      acao,
      alvo,
      em: agoraIso(this.agora),
      ...extra,
    });
  }

  private async listarTx(tx: TransacaoRegistros, empresaId: string): Promise<ItemCatalogoErp[]> {
    return (await tx.listar<ItemCatalogoErp>(TIPO_REGISTRO_CATALOGO, empresaId)).filter((item) => !item.excluidoEm);
  }

  async listar(contexto: ContextoCatalogo): Promise<ItemCatalogoErp[]> {
    return this.repositorio.transacao(contexto.tenantId, (tx) => this.listarTx(tx, contexto.empresaId));
  }

  async obter(contexto: ContextoCatalogo, id: string, incluirExcluido = false): Promise<ItemCatalogoErp> {
    const item = await this.repositorio.transacao(contexto.tenantId, (tx) =>
      tx.obter<ItemCatalogoErp>(TIPO_REGISTRO_CATALOGO, id, contexto.empresaId),
    );
    if (!item || (!incluirExcluido && item.excluidoEm))
      throw new ErroCatalogo("Item de catálogo não encontrado.", 404, "nao_encontrado");
    return item;
  }

  private async verificarSku(tx: TransacaoRegistros, empresaId: string, sku: string, ignorarId?: string) {
    const skuNormalizado = normalizarSku(sku);
    if (!skuNormalizado) return;
    const duplicado = (await tx.listar<ItemCatalogoErp>(TIPO_REGISTRO_CATALOGO, empresaId)).find(
      (item) => item.id !== ignorarId && normalizarSku(item.sku) === skuNormalizado,
    );
    if (duplicado) throw new ErroCatalogo("SKU já cadastrado nesta empresa.", 409, "sku_duplicado");
  }

  async criar(contexto: ContextoCatalogo, entrada: DadosItemCatalogo, duplicadoDe?: string): Promise<ItemCatalogoErp> {
    const dados = validarDados(entrada);
    if (duplicadoDe) await this.obter(contexto, duplicadoDe);
    const agora = agoraIso(this.agora);
    return this.repositorio.transacao(contexto.tenantId, async (tx) => {
      await this.verificarSku(tx, contexto.empresaId, dados.sku);
      const item: ItemCatalogoErp = {
        ...clone(dados),
        id: randomUUID(),
        tenantId: contexto.tenantId,
        empresaId: contexto.empresaId,
        versao: 1,
        estoqueAtual: 0,
        criadoEm: agora,
        atualizadoEm: agora,
        excluidoEm: null,
        duplicadoDe: duplicadoDe ?? null,
        pendenciasFiscais: pendenciasFiscais(dados),
      };
      await tx.salvar(TIPO_REGISTRO_CATALOGO, item.id, contexto.empresaId, item);
      await this.auditar(tx, contexto, "erp.catalogo.criado", item.id, {
        versaoAnterior: null,
        versaoNova: item.versao,
        duplicadoDe: item.duplicadoDe,
        revisadoContador: item.fiscal.revisadoContador,
      });
      return item;
    });
  }

  async atualizar(
    contexto: ContextoCatalogo,
    id: string,
    entrada: DadosItemCatalogo,
    versao: number,
  ): Promise<ItemCatalogoErp> {
    const dados = validarDados(entrada);
    const agora = agoraIso(this.agora);
    return this.repositorio.transacao(contexto.tenantId, async (tx) => {
      const atual = await tx.obter<ItemCatalogoErp>(TIPO_REGISTRO_CATALOGO, id, contexto.empresaId);
      if (!atual || atual.excluidoEm) throw new ErroCatalogo("Item de catálogo não encontrado.", 404, "nao_encontrado");
      if (atual.versao !== versao)
        throw new ErroCatalogo(
          "Cadastro alterado por outra pessoa. Atualize a lista antes de editar.",
          409,
          "versao_conflitante",
          {
            versaoAtual: atual.versao,
          },
        );
      await this.verificarSku(tx, contexto.empresaId, dados.sku, id);
      const item: ItemCatalogoErp = {
        ...clone(dados),
        id: atual.id,
        tenantId: atual.tenantId,
        empresaId: atual.empresaId,
        versao: atual.versao + 1,
        estoqueAtual: atual.estoqueAtual,
        criadoEm: atual.criadoEm,
        atualizadoEm: agora,
        excluidoEm: null,
        duplicadoDe: atual.duplicadoDe,
        pendenciasFiscais: pendenciasFiscais(dados),
      };
      await tx.salvar(TIPO_REGISTRO_CATALOGO, id, contexto.empresaId, item);
      await this.auditar(tx, contexto, "erp.catalogo.atualizado", id, {
        versaoAnterior: atual.versao,
        versaoNova: item.versao,
        revisadoContador: item.fiscal.revisadoContador,
      });
      return item;
    });
  }

  async excluir(contexto: ContextoCatalogo, id: string, versao: number): Promise<void> {
    const agora = agoraIso(this.agora);
    await this.repositorio.transacao(contexto.tenantId, async (tx) => {
      const atual = await tx.obter<ItemCatalogoErp>(TIPO_REGISTRO_CATALOGO, id, contexto.empresaId);
      if (!atual || atual.excluidoEm) throw new ErroCatalogo("Item de catálogo não encontrado.", 404, "nao_encontrado");
      if (atual.versao !== versao)
        throw new ErroCatalogo(
          "Cadastro alterado por outra pessoa. Atualize a lista antes de excluir.",
          409,
          "versao_conflitante",
          {
            versaoAtual: atual.versao,
          },
        );
      if (atual.estoqueAtual !== 0)
        throw new ErroCatalogo("Não é possível excluir item com saldo de estoque.", 409, "saldo_estoque");
      const item: ItemCatalogoErp = {
        ...atual,
        status: "inativo",
        publicarLoja: false,
        disponivelPdv: false,
        versao: atual.versao + 1,
        atualizadoEm: agora,
        excluidoEm: agora,
        pendenciasFiscais: [...atual.pendenciasFiscais],
      };
      await tx.salvar(TIPO_REGISTRO_CATALOGO, id, contexto.empresaId, item);
      await this.auditar(tx, contexto, "erp.catalogo.excluido", id, {
        versaoAnterior: atual.versao,
        versaoNova: item.versao,
        exclusaoLogica: true,
      });
    });
  }

  async duplicar(contexto: ContextoCatalogo, id: string): Promise<DraftCatalogo> {
    const origem = await this.obter(contexto, id);
    const dados = itemParaDados(origem);
    return {
      ...dados,
      sku: "",
      status: "rascunho",
      codigoBarras: "",
      publicarLoja: false,
      disponivelPdv: false,
      fiscal: {
        ...dados.fiscal,
        gtinTributavel: "",
        revisadoContador: false,
      },
      duplicadoDe: origem.id,
    };
  }

  async fiscal(contexto: ContextoCatalogo, id: string) {
    const item = await this.obter(contexto, id);
    const pendencias = pendenciasFiscais(item);
    const readiness = {
      cadastroParametrizado: pendencias.length === 0,
      pendenciasFiscais: pendencias,
      revisadoContador: item.fiscal.revisadoContador,
      autorizacaoSefaz: false,
      emissaoAutorizada: false,
      observacao:
        "Cadastro parametrizado não autoriza emissão: revalide tabela oficial vigente, regime, operação, estabelecimento, ambiente e provedor fiscal.",
    } as const;
    if (pendencias.length > 0) {
      throw new ErroCatalogo(
        "Cadastro fiscal incompleto; não é possível exportar para emissão.",
        422,
        "pendencias_fiscais",
        {
          item: clone(item),
          fiscal: clone(item.fiscal),
          readiness,
        },
      );
    }
    return { itemId: item.id, fiscal: clone(item.fiscal), readiness };
  }

  async pdv(contexto: ContextoCatalogo): Promise<ItemCatalogoErp[]> {
    const itens = await this.listar(contexto);
    return itens
      .filter((item) => item.status === "ativo" && item.disponivelPdv && item.tipo !== "servico")
      .map((item) => ({
        ...item,
        codigoBarras: item.codigoBarras || "",
      }));
  }

  async listarPublico(tenantId: string, empresaId: string): Promise<ItemCatalogoPublico[]> {
    return this.repositorio.transacao(tenantId, async (tx) => {
      const itens = await tx.listar<ItemCatalogoErp>(TIPO_REGISTRO_CATALOGO, empresaId);
      return itens
        .filter((item) => !item.excluidoEm && item.status === "ativo" && item.publicarLoja)
        .map((item) => ({
          id: item.id,
          sku: item.sku,
          nome: item.nome,
          tipo: item.tipo,
          descricao: item.descricao,
          categoria: item.categoria,
          marca: item.marca,
          modelo: item.modelo,
          unidade: item.unidade,
          preco: item.preco,
          caracteristicas: item.caracteristicas,
          imagemUrl: item.imagemUrl,
          duracaoMinutos: item.duracaoMinutos,
          garantiaMeses: item.garantiaMeses,
        }));
    });
  }
}

export function criarServicoCatalogoErp(repositorio: RepositorioRegistros, agora?: () => Date) {
  return new ServicoCatalogoErp(repositorio, agora);
}

export type { DadosItemCatalogo, FiscalItemCatalogo, ItemCatalogoErp, TipoItemCatalogo };
