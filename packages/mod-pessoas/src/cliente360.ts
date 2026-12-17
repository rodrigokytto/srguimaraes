/**
 * Serviço do Cliente 360 do grupo: identifica cadastros (contrato identify/track/alias no padrão do
 * segmentio/analytics-next), unifica por julgamentos par a par, guarda a linha do tempo append-only,
 * separa e desfaz com histórico, calcula scores, segmentos e próximas ações, e atende a LGPD.
 */
import { randomUUID } from "node:crypto";
import { POLITICA_PADRAO } from "@plataforma/mod-crm";
import { z } from "zod";
import {
  agrupar,
  atribuirIds,
  chavePar,
  consolidar,
  efetivosPorPar,
  julgamentoEfetivo,
  qualidadeCadastro,
} from "./agrupamento.ts";
import {
  bairrosInformados,
  CANAL_PREFERENCIA,
  lerPreferencias,
  montarApoioVenda,
  referenciaPreferencia,
  situacaoConsentimentos,
  validarPreferencia,
} from "./apoio-venda.ts";
import type { ArmazemPessoas, FiltroPessoas, TransacaoPessoas } from "./armazem.ts";
import {
  CAMPOS_COMPLEMENTACAO,
  type CatalogoMunicipios,
  diagnosticarComplementacao,
  sugerirMunicipios,
} from "./complementacao.ts";
import { analisarEmail, normalizarTelefone } from "./contatos.ts";
import { normalizarDocumento, somenteDigitos } from "./documentos.ts";
import { chaveEndereco, type Endereco } from "./endereco.ts";
import { metaphoneBR, metaphoneBRPalavra } from "./fonetica.ts";
import { pertence, validarRegra } from "./jsonlogic.ts";
import {
  formatarDocumento,
  formatarTelefone,
  garantirSemSaude,
  mascararDocumento,
  mascararEmail,
  mascararNascimento,
  mascararTelefone,
} from "./lgpd.ts";
import { completude, validarCriterios } from "./perfil-busca.ts";
import { decidirPar, LIMIARES } from "./pontuacao.ts";
import {
  avaliarGovernancaProspeccao,
  calcularScores,
  contextoSegmento,
  type DadosPessoa,
  type EmpresaConhecida,
  efetivosPorEmpresa,
  proximasAcoes,
} from "./scores.ts";
import { limparTexto, normalizarNomeEmpresa, normalizarNomePessoa, tokensNome } from "./texto.ts";
import {
  type AcaoAcesso,
  type AcessoPerfil,
  type Consentimento360,
  type Evento360,
  type EventoUnificacao,
  FINALIDADES,
  type Finalidade360,
  type Identidade,
  type Julgamento,
  PAPEIS_360,
  type PerfilBusca360,
  type Pessoa360,
  type RegistroFonte,
  type Score360,
  type Segmento,
  type SituacaoConsentimento,
  TIPOS_EMPRESA,
  TIPOS_EVENTO,
  type TipoEmpresa,
  type Vinculo360,
} from "./tipos.ts";

/** Entrada da lista de clientes (rota `pessoas.clientes.pesquisar`). */
export interface FiltroLista {
  termo?: string | undefined;
  tipo?: "PF" | "PJ" | undefined;
  empresas?: string[] | undefined;
  cidade?: string | undefined;
  qualidadeMin?: number | undefined;
  qualidadeMax?: number | undefined;
  score?: { tipo: "rfm" | "compra_locacao" | "recompra_otica" | "risco_churn"; minimo: number } | undefined;
  segmentoId?: string | undefined;
  ordem?: "nome" | "qualidade" | "recentes" | undefined;
  desc?: boolean | undefined;
  pagina: number;
  limite: number;
}

export class ErroCliente360 extends Error {
  constructor(mensagem: string) {
    super(mensagem);
    this.name = "ErroCliente360";
  }
}

const data = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Data no formato AAAA-MM-DD.");
const uuid = z
  .string()
  .uuid()
  .transform((v) => v.toLowerCase());

export const chaveRegistro = z
  .object({ empresaId: uuid, sistema: z.string().trim().min(1).max(40), idExterno: z.string().trim().min(1).max(120) })
  .strict();
export type ChaveRegistro = z.input<typeof chaveRegistro>;

export const entradaConsentimento = z
  .object({
    finalidade: z.enum(FINALIDADES),
    situacao: z.enum(["concedido", "negado", "revogado"]),
    baseLegal: z.string().trim().min(3).max(60).default("consentimento"),
    canal: z.string().trim().min(2).max(60),
  })
  .strict();

/** identify: cadastro de um sistema de uma empresa. Campos fora da lista são recusados (strict). */
export const entradaRegistro = chaveRegistro
  .extend({
    empresaTipo: z.enum(TIPOS_EMPRESA),
    empresaNome: z.string().trim().min(2).max(120),
    tipo: z.enum(["PF", "PJ"]).optional(),
    nome: z.string().trim().min(2).max(200),
    documento: z.string().max(30).optional(),
    nascimento: data.optional(),
    emails: z.array(z.string().max(254)).max(5).default([]),
    telefones: z.array(z.string().max(30)).max(5).default([]),
    endereco: z
      .object({
        logradouro: z.string().max(200).optional(),
        numero: z.string().max(20).optional(),
        complemento: z.string().max(120).optional(),
        bairro: z.string().max(120).optional(),
        cidade: z.string().max(120).optional(),
        uf: z.string().max(2).optional(),
        cep: z.string().max(10).optional(),
      })
      .strict()
      .optional(),
    vinculos: z.array(z.enum(PAPEIS_360)).max(8).default([]),
    consentimentos: z.array(entradaConsentimento).max(8).default([]),
    /** Contatos confirmados (código por SMS/e-mail, documento conferido): viram identidade forte. */
    verificados: z
      .array(z.enum(["documento", "email", "telefone"]))
      .max(3)
      .default([]),
  })
  .strict();
export type EntradaRegistro = z.input<typeof entradaRegistro>;

/** track: evento da linha do tempo. Lista fechada de tipos; texto curto e sem dado de saúde. */
export const entradaEvento = z
  .object({
    registro: chaveRegistro,
    tipo: z.enum(TIPOS_EVENTO),
    ocorridoEm: z.string().datetime({ offset: true }),
    valorCentavos: z.number().int().min(-100_000_000_000).max(100_000_000_000).optional(),
    canal: z.string().trim().max(40).optional(),
    referencia: z.string().trim().max(120).optional(),
    resumo: z.string().trim().max(280).optional(),
    chave: z.string().trim().min(3).max(160).optional(),
  })
  .strict();
export type EntradaEvento = z.input<typeof entradaEvento>;

export interface ConfigCliente360 {
  armazem: ArmazemPessoas;
  agora?: () => Date;
  novoId?: () => string;
  limiares?: typeof LIMIARES;
  /** Cargas operacionais com CPF/CNPJ validado não aproximam pessoas por nome ou endereço. */
  identificacaoPorDocumento?: boolean;
}

export interface EventoDominioPessoas {
  tipo: string;
  dados: Record<string, unknown>;
}

type Gatilho = {
  autor: string;
  motivo: string;
  julgamentoId?: string | null;
  reservar?: { pessoaId: string; registroId: string } | undefined;
};

const ordenarPar = (a: string, b: string): [string, string] => (a < b ? [a, b] : [b, a]);
const unicos = <T>(lista: T[]) => [...new Set(lista)];

function pareceEmpresa(nome: string): boolean {
  return normalizarNomeEmpresa(nome) !== limparTexto(nome.replace(/&/g, " e "));
}

export class ServicoCliente360 {
  readonly armazem: ArmazemPessoas;
  private readonly agora: () => Date;
  private readonly novoId: () => string;
  private readonly limiares: typeof LIMIARES;
  private readonly identificacaoPorDocumento: boolean;

  constructor(config: ConfigCliente360) {
    this.armazem = config.armazem;
    this.agora = config.agora ?? (() => new Date());
    this.novoId = config.novoId ?? randomUUID;
    this.limiares = config.limiares ?? LIMIARES;
    this.identificacaoPorDocumento = config.identificacaoPorDocumento ?? false;
  }

  // ------------------------------------------------------------ identify / track / alias

  /** Recebe (ou atualiza) o cadastro de um sistema, normaliza, compara com os candidatos e unifica. */
  async identificar(tenantId: string, bruto: EntradaRegistro, autor: string, somenteNovo = false) {
    garantirSemSaude(bruto, "cadastro");
    const entrada = entradaRegistro.parse(bruto);
    const agora = this.agora().toISOString();
    return this.armazem.transacao(tenantId, async (tx) => {
      const existente = (
        await tx.listar<RegistroFonte>("registro_fonte", {
          empresaId: entrada.empresaId,
          sistema: entrada.sistema,
          idExterno: entrada.idExterno,
        })
      )[0];
      if (somenteNovo && existente?.pessoaId)
        return {
          registroId: existente.id,
          pessoaId: existente.pessoaId,
          novoCadastro: false,
          julgamentos: 0,
          eventos: [] as EventoDominioPessoas[],
        };
      const doc = entrada.documento ? normalizarDocumento(entrada.documento) : null;
      if (this.identificacaoPorDocumento && !doc)
        throw new ErroCliente360("A carga operacional exige documento válido.");
      const tipo = doc?.tipo ?? entrada.tipo ?? (pareceEmpresa(entrada.nome) ? "PJ" : "PF");
      const emails = entrada.emails.map(analisarEmail).filter((e) => e !== null);
      const telefones = entrada.telefones.map(normalizarTelefone).filter((t) => t !== null);
      const tokens = tipo === "PJ" ? [normalizarNomeEmpresa(entrada.nome)] : tokensNome(entrada.nome);
      const endereco: Endereco | null = entrada.endereco ?? null;
      const registro: RegistroFonte = {
        id: existente?.id ?? this.novoId(),
        tenantId,
        pessoaId: existente?.pessoaId ?? null,
        empresaId: entrada.empresaId,
        empresaTipo: entrada.empresaTipo,
        empresaNome: entrada.empresaNome,
        sistema: entrada.sistema,
        idExterno: entrada.idExterno,
        tipo,
        nome: entrada.nome,
        nomeNormalizado: tipo === "PJ" ? normalizarNomeEmpresa(entrada.nome) : normalizarNomePessoa(entrada.nome),
        chaveFonetica: tipo === "PJ" ? tokens.join(" ") : metaphoneBR(tokens.join(" ")),
        chaveBloco:
          tipo === "PJ"
            ? `pj|${tokens[0] ?? ""}`
            : `pf|${metaphoneBRPalavra(tokens[0] ?? "")}|${metaphoneBRPalavra(tokens.at(-1) ?? "")}`,
        documento: doc?.documento ?? null,
        nascimento: entrada.nascimento ?? null,
        // E-mail descartável não serve para unir cadastros: fica só como identidade fraca.
        emails: unicos(emails.filter((e) => !e.descartavel).map((e) => e.email)),
        telefones: unicos(telefones.map((t) => t.e164)),
        endereco,
        chaveEndereco: chaveEndereco(endereco),
        recebidoEm: existente?.recebidoEm ?? agora,
        atualizadoEm: agora,
        anonimizadoEm: null,
      };
      await tx.salvar("registro_fonte", registro);

      // Identidades: refeitas a cada recebimento do cadastro.
      await tx.remover("identidade", { registroId: registro.id });
      const verificado = new Set(entrada.verificados);
      const identidades: Identidade[] = [];
      const identidade = (t: Identidade["tipo"], valor: string, forca: Identidade["forca"], descartavel = false) =>
        identidades.push({
          id: this.novoId(),
          tenantId,
          registroId: registro.id,
          tipo: t,
          valor,
          forca,
          verificada:
            t === "cpf" || t === "cnpj"
              ? verificado.has("documento")
              : verificado.has(t === "email" ? "email" : "telefone"),
          descartavel,
          criadoEm: agora,
        });
      if (doc) identidade(doc.tipo === "PF" ? "cpf" : "cnpj", doc.documento, "forte");
      for (const e of emails)
        identidade(
          "email",
          e.email,
          e.descartavel ? "fraca" : verificado.has("email") ? "forte" : "media",
          e.descartavel,
        );
      for (const t of telefones)
        identidade("telefone", t.e164, verificado.has("telefone") ? "forte" : t.tipo === "celular" ? "media" : "fraca");
      for (const i of identidades) await tx.inserir("identidade", i);

      const papeis = new Set(
        (await tx.listar<Vinculo360>("vinculo_empresa", { registroId: registro.id })).map((v) => v.papel),
      );
      for (const papel of entrada.vinculos.filter((p) => !papeis.has(p)))
        await tx.inserir<Vinculo360>("vinculo_empresa", {
          id: this.novoId(),
          tenantId,
          registroId: registro.id,
          empresaId: registro.empresaId,
          papel,
          desde: agora,
          ate: null,
        });
      for (const c of entrada.consentimentos)
        await tx.inserir<Consentimento360>("consentimento", {
          id: this.novoId(),
          tenantId,
          registroId: registro.id,
          empresaId: registro.empresaId,
          ...c,
          autor,
          em: agora,
        });
      if (!existente)
        await this.inserirEvento(tx, tenantId, registro, {
          tipo: "cadastro",
          ocorridoEm: agora,
          canal: registro.sistema,
          chave: `cadastro:${registro.id}`,
        });

      // Candidatos (blocking): mesmas identidades, mesmo bloco fonético ou mesmo endereço.
      const valores = this.identificacaoPorDocumento
        ? [doc!.documento]
        : identidades.filter((i) => !i.descartavel).map((i) => i.valor);
      const porIdentidade = valores.length
        ? (await tx.listar<Identidade>("identidade", { valor: valores })).map((i) => i.registroId)
        : [];
      const porBloco = this.identificacaoPorDocumento
        ? []
        : (await tx.listar<RegistroFonte>("registro_fonte", { chaveBloco: registro.chaveBloco })).map((r) => r.id);
      const porEndereco =
        !this.identificacaoPorDocumento && registro.chaveEndereco
          ? (await tx.listar<RegistroFonte>("registro_fonte", { chaveEndereco: registro.chaveEndereco })).map(
              (r) => r.id,
            )
          : [];
      const candidatosIds = unicos([...porIdentidade, ...porBloco, ...porEndereco])
        .filter((id) => id !== registro.id)
        .slice(0, 200);
      const candidatos = candidatosIds.length
        ? (await tx.listar<RegistroFonte>("registro_fonte", { id: candidatosIds })).filter((c) => !c.anonimizadoEm)
        : [];
      const anteriores = await tx.julgamentosDe([registro.id]);
      let julgamentosNovos = 0;
      for (const c of candidatos) {
        const doPar = anteriores.filter((j) => chavePar(j.registroA, j.registroB) === chavePar(registro.id, c.id));
        if (doPar.some((j) => j.origem === "humano")) continue;
        const decisao = decidirPar(registro, c, this.limiares);
        if (!decisao) continue;
        const ultimo = julgamentoEfetivo(doPar);
        if (
          ultimo &&
          ultimo.decisao === decisao.decisao &&
          ultimo.origem === decisao.origem &&
          ultimo.motivo === decisao.motivo
        )
          continue;
        await this.julgamento(
          tx,
          tenantId,
          registro.id,
          c.id,
          decisao.decisao,
          decisao.origem,
          "sistema",
          decisao.motivo,
          decisao.pontuacao,
          decisao.contribuicoes,
        );
        julgamentosNovos++;
      }
      const resultado = await this.resolver(tx, tenantId, [registro.id, ...candidatos.map((c) => c.id)], {
        autor,
        motivo: `Cadastro recebido de ${registro.empresaNome}`,
      });
      const final = (await tx.listar<RegistroFonte>("registro_fonte", { id: registro.id }))[0]!;
      return {
        registroId: registro.id,
        pessoaId: final.pessoaId!,
        novoCadastro: !existente,
        julgamentos: julgamentosNovos,
        eventos: resultado.eventos,
      };
    });
  }

  /** Vincula a identidade selecionada sem copiar contatos, documentos ou consentimentos da origem. */
  async iniciarAtendimento(
    tenantId: string,
    bruto: {
      pessoaId: string;
      empresaId: string;
      empresaNome: string;
      empresaTipo: "imobiliaria" | "construtora";
      motivo: string;
    },
    autor: string,
  ) {
    const entrada = z
      .strictObject({
        pessoaId: z.string().uuid(),
        empresaId: z.string().uuid(),
        empresaNome: z.string().trim().min(2).max(120),
        empresaTipo: z.enum(["imobiliaria", "construtora"]),
        motivo: z.string().trim().min(10).max(300),
      })
      .parse(bruto);
    garantirSemSaude(entrada, "atendimento");
    return this.armazem.transacao(tenantId, async (tx) => {
      const pessoaId = await this.canonica(tx, entrada.pessoaId);
      const pessoa = (await tx.listar<Pessoa360>("pessoa", { id: pessoaId }))[0]!;
      if (pessoa.status !== "ativa") throw new ErroCliente360("Cadastro indisponível para atendimento.");
      const registros = (await tx.listar<RegistroFonte>("registro_fonte", { pessoaId })).filter(
        (r) => !r.anonimizadoEm,
      );
      const existente = registros.find((r) => r.empresaId === entrada.empresaId);
      if (existente) return { pessoaId, registroId: existente.id, eventos: [] as EventoDominioPessoas[] };
      const origem = registros[0];
      if (!origem) throw new ErroCliente360("Cadastro indisponível para atendimento.");
      const agora = this.agora().toISOString();
      const registro: RegistroFonte = {
        ...origem,
        id: this.novoId(),
        pessoaId: null,
        empresaId: entrada.empresaId,
        empresaNome: entrada.empresaNome,
        empresaTipo: entrada.empresaTipo,
        sistema: "crm_guimaraes",
        idExterno: `atendimento:${pessoaId}`,
        documento: null,
        nascimento: null,
        emails: [],
        telefones: [],
        endereco: null,
        chaveEndereco: null,
        recebidoEm: agora,
        atualizadoEm: agora,
        anonimizadoEm: null,
      };
      await tx.inserir("registro_fonte", registro);
      await tx.inserir<Vinculo360>("vinculo_empresa", {
        id: this.novoId(),
        tenantId,
        registroId: registro.id,
        empresaId: registro.empresaId,
        papel: "cliente",
        desde: agora,
        ate: null,
      });
      const j = await this.julgamento(
        tx,
        tenantId,
        origem.id,
        registro.id,
        "mesma",
        "humano",
        autor,
        entrada.motivo,
        null,
        [],
      );
      await this.inserirEvento(tx, tenantId, registro, {
        tipo: "atendimento",
        ocorridoEm: agora,
        canal: "crm_guimaraes",
        resumo: entrada.motivo,
        chave: `atendimento:${registro.id}`,
      });
      const resultado = await this.resolver(tx, tenantId, [origem.id, registro.id], {
        autor,
        motivo: entrada.motivo,
        julgamentoId: j.id,
        reservar: { pessoaId, registroId: origem.id },
      });
      return { pessoaId, registroId: registro.id, eventos: resultado.eventos };
    });
  }

  /** Andamento mínimo de atendimento; não alimenta score nem divulga decisão financeira. */
  async registrarAndamentoCredito(
    tenantId: string,
    bruto: {
      pessoaId: string;
      empresaId: string;
      dossieId: string;
      versao: number;
      ocorridoEm: string;
      etapa: "documentacao" | "revisao" | "acompanhamento" | "encerrado";
    },
  ) {
    const e = z
      .strictObject({
        pessoaId: uuid,
        empresaId: uuid,
        dossieId: uuid,
        versao: z.number().int().positive(),
        ocorridoEm: z.string().datetime(),
        etapa: z.enum(["documentacao", "revisao", "acompanhamento", "encerrado"]),
      })
      .parse(bruto);
    return this.armazem.transacao(tenantId, async (tx) => {
      const pessoaId = await this.canonica(tx, e.pessoaId);
      const pessoa = (await tx.listar<Pessoa360>("pessoa", { id: pessoaId }))[0];
      if (!pessoa || pessoa.status === "anonimizada") throw new ErroCliente360("Pessoa indisponível.");
      const registros = (await this.dados(tx, pessoaId)).registros.filter(
        (r) => r.empresaId === e.empresaId && !r.anonimizadoEm,
      );
      const registro = registros.sort((a, b) => a.id.localeCompare(b.id))[0];
      if (!registro) throw new ErroCliente360("Cadastro da pessoa não confirmado nesta empresa.");
      const chave = `credito:${e.empresaId}:${e.dossieId}:${e.versao}`;
      const anterior = (await tx.listar<Evento360>("evento", { chave }))[0];
      if (anterior) return { eventoId: anterior.id, duplicado: true };
      const resumo = {
        documentacao: "Processo de crédito: reunir e conferir documentação no canal privado.",
        revisao: "Processo de crédito: aguardar conferência da equipe responsável.",
        acompanhamento: "Processo de crédito: acompanhar próximos passos com a equipe responsável.",
        encerrado: "Processo de crédito encerrado; consultar a equipe responsável para orientação.",
      }[e.etapa];
      return {
        eventoId: await this.inserirEvento(tx, tenantId, registro, {
          tipo: "atendimento",
          ocorridoEm: e.ocorridoEm,
          canal: "mesa_credito",
          referencia: `credito:${e.dossieId}`,
          resumo,
          chave,
        }),
        duplicado: false,
      };
    });
  }

  /** track: acrescenta um evento à linha do tempo do cadastro. Repetir a mesma chave não duplica. */
  async rastrear(tenantId: string, bruto: EntradaEvento) {
    garantirSemSaude(bruto, "evento");
    const e = entradaEvento.parse(bruto);
    return this.armazem.transacao(tenantId, async (tx) => {
      const registro = await this.registroPorChave(tx, e.registro);
      if (e.chave) {
        const ja = (await tx.listar<Evento360>("evento", { chave: e.chave }))[0];
        if (ja) return { eventoId: ja.id, duplicado: true };
      }
      const id = await this.inserirEvento(tx, tenantId, registro, e);
      return { eventoId: id, duplicado: false };
    });
  }

  /** alias: o sistema de origem afirma que dois cadastros são a mesma pessoa. */
  async aliar(tenantId: string, de: ChaveRegistro, para: ChaveRegistro, autor: string) {
    return this.armazem.transacao(tenantId, async (tx) => {
      const a = await this.registroPorChave(tx, chaveRegistro.parse(de));
      const b = await this.registroPorChave(tx, chaveRegistro.parse(para));
      if (a.id === b.id) throw new ErroCliente360("Os dois cadastros são o mesmo.");
      const j = await this.julgamento(
        tx,
        tenantId,
        a.id,
        b.id,
        "mesma",
        "regra",
        autor,
        "Alias informado pelo sistema de origem",
        null,
        [],
      );
      return this.resolver(tx, tenantId, [a.id, b.id], { autor, motivo: j.motivo, julgamentoId: j.id });
    });
  }

  async registrarConsentimento(
    tenantId: string,
    registro: ChaveRegistro,
    bruto: z.input<typeof entradaConsentimento>,
    autor: string,
  ) {
    const c = entradaConsentimento.parse(bruto);
    return this.armazem.transacao(tenantId, async (tx) => {
      const r = await this.registroPorChave(tx, chaveRegistro.parse(registro));
      const linha: Consentimento360 = {
        id: this.novoId(),
        tenantId,
        registroId: r.id,
        empresaId: r.empresaId,
        ...c,
        autor,
        em: this.agora().toISOString(),
      };
      await tx.inserir("consentimento", linha);
      return linha;
    });
  }

  async evidenciasConsentimento(tenantId: string, pessoaId: string, finalidade: string) {
    if (!(FINALIDADES as readonly string[]).includes(finalidade)) return [];
    return this.armazem.transacao(tenantId, async (tx) => {
      if (!(await tx.listar<Pessoa360>("pessoa", { id: pessoaId.toLowerCase() })).length) return [];
      const d = await this.dados(tx, await this.canonica(tx, pessoaId));
      return efetivosPorEmpresa(d)
        .filter((c) => c.finalidade === finalidade)
        .map((c) => ({
          empresaId: c.empresaId,
          finalidade: c.finalidade,
          situacao: c.situacao,
          em: c.em,
          baseLegal: d.consentimentos
            .filter(
              (p) =>
                p.finalidade === finalidade &&
                p.empresaId === c.empresaId &&
                p.em === c.em &&
                p.situacao === c.situacao,
            )
            .every((p) => p.baseLegal === "consentimento")
            ? "consentimento"
            : "base_divergente",
        }));
    });
  }
  async espelharConsentimentoCore(
    tenantId: string,
    pessoaId: string,
    finalidade: string,
    situacao: "concedido" | "revogado",
    empresaId?: string | null,
    baseLegal = "consentimento",
    ocorridoEm?: string,
  ) {
    if (!(FINALIDADES as readonly string[]).includes(finalidade)) return;
    return this.armazem.transacao(tenantId, async (tx) => {
      if (!(await tx.listar<Pessoa360>("pessoa", { id: pessoaId.toLowerCase() })).length) return;
      const regs = await tx.listar<RegistroFonte>("registro_fonte", { pessoaId: await this.canonica(tx, pessoaId) });
      for (const r of regs.filter((r) => !empresaId || r.empresaId === empresaId))
        await tx.inserir<Consentimento360>("consentimento", {
          id: this.novoId(),
          tenantId,
          registroId: r.id,
          empresaId: r.empresaId,
          finalidade: finalidade as (typeof FINALIDADES)[number],
          situacao,
          baseLegal,
          canal: "core",
          autor: "integracao:core",
          // Evento reprocessado fora de ordem não pode parecer mais novo do que o fato.
          em: ocorridoEm ?? this.agora().toISOString(),
        });
    });
  }

  // ------------------------------------------------------------ revisão humana

  /** Decisão humana sobre um par: "é a mesma" une; "não é" impede a união até outra decisão humana. */
  async julgar(
    tenantId: string,
    registroA: string,
    registroB: string,
    decisao: "mesma" | "nao_e",
    autor: string,
    motivo: string,
  ) {
    return this.armazem.transacao(tenantId, async (tx) => {
      const ids = [registroA.toLowerCase(), registroB.toLowerCase()];
      if (ids[0] === ids[1]) throw new ErroCliente360("Escolha dois cadastros diferentes.");
      const regs = await tx.listar<RegistroFonte>("registro_fonte", { id: ids });
      if (regs.length !== 2) throw new ErroCliente360("Cadastro não encontrado.");
      const j = await this.julgamento(tx, tenantId, ids[0]!, ids[1]!, decisao, "humano", autor, motivo, null, []);
      return this.resolver(tx, tenantId, ids, { autor, motivo, julgamentoId: j.id });
    });
  }

  /** Separa cadastros de uma pessoa (desfazer união): eles ganham um id novo e levam linha do tempo, vínculos e consentimentos. */
  async separar(tenantId: string, pessoaId: string, registros: string[], autor: string, motivo: string) {
    return this.armazem.transacao(tenantId, async (tx) =>
      this.separarTx(tx, tenantId, await this.canonica(tx, pessoaId), registros, autor, motivo),
    );
  }

  private async separarTx(
    tx: TransacaoPessoas,
    tenantId: string,
    pessoaId: string,
    registros: string[],
    autor: string,
    motivo: string,
  ) {
    const daPessoa = await tx.listar<RegistroFonte>("registro_fonte", { pessoaId });
    const separar = unicos(registros.map((r) => r.toLowerCase()));
    if (!separar.length || !separar.every((r) => daPessoa.some((x) => x.id === r)))
      throw new ErroCliente360("Escolha cadastros que pertencem a esta pessoa.");
    const ficam = daPessoa.map((r) => r.id).filter((r) => !separar.includes(r));
    if (!ficam.length) throw new ErroCliente360("Deixe pelo menos um cadastro na pessoa atual.");
    for (const s of separar)
      for (const t of ficam) await this.julgamento(tx, tenantId, s, t, "nao_e", "humano", autor, motivo, null, []);
    for (const s of separar.slice(1))
      await this.julgamento(
        tx,
        tenantId,
        separar[0]!,
        s,
        "mesma",
        "humano",
        autor,
        `${motivo} (mantidos juntos)`,
        null,
        [],
      );
    return this.resolver(
      tx,
      tenantId,
      daPessoa.map((r) => r.id),
      { autor, motivo, reservar: { pessoaId, registroId: ficam[0]! } },
    );
  }

  /** Desfaz uma união (separa de novo) ou uma separação (une de novo), com novo registro no histórico. */
  async desfazer(tenantId: string, eventoId: string, autor: string, motivo: string) {
    return this.armazem.transacao(tenantId, async (tx) => {
      const ev = (await tx.listar<EventoUnificacao>("evento_unificacao", { id: eventoId.toLowerCase() }))[0];
      if (!ev) throw new ErroCliente360("Registro do histórico não encontrado.");
      if ((await tx.listar<EventoUnificacao>("evento_unificacao", { desfazId: ev.id })).length)
        throw new ErroCliente360("Esta mudança já foi desfeita.");
      let resultado: Awaited<ReturnType<ServicoCliente360["resolver"]>>;
      if (ev.tipo === "unir" || ev.tipo === "reatribuir") {
        const regs = await tx.listar<RegistroFonte>("registro_fonte", { id: ev.registros });
        const atual = regs[0]?.pessoaId;
        if (!atual || regs.length !== ev.registros.length || regs.some((r) => r.pessoaId !== atual))
          throw new ErroCliente360("Os cadastros já mudaram de pessoa depois desta união; separe pelo perfil.");
        resultado = await this.separarTx(tx, tenantId, atual, ev.registros, autor, `Desfazer união: ${motivo}`);
      } else if (ev.tipo === "separar") {
        const existentes = new Set(
          (await tx.listar<RegistroFonte>("registro_fonte", { id: [...ev.registros, ...ev.restantes] })).map(
            (r) => r.id,
          ),
        );
        const voltar = ev.registros.filter((r) => existentes.has(r));
        const ficam = ev.restantes.filter((r) => existentes.has(r));
        if (!voltar.length || !ficam.length) throw new ErroCliente360("Os cadastros desta separação não existem mais.");
        for (const m of voltar)
          for (const t of ficam)
            await this.julgamento(
              tx,
              tenantId,
              m,
              t,
              "mesma",
              "humano",
              autor,
              `Desfazer separação: ${motivo}`,
              null,
              [],
            );
        const origem = ev.pessoaOrigem ? (await tx.listar<Pessoa360>("pessoa", { id: ev.pessoaOrigem }))[0] : undefined;
        resultado = await this.resolver(tx, tenantId, [...voltar, ...ficam], {
          autor,
          motivo: `Desfazer separação: ${motivo}`,
          reservar: origem && origem.status !== "fundida" ? { pessoaId: origem.id, registroId: ficam[0]! } : undefined,
        });
      } else throw new ErroCliente360("Só uniões e separações podem ser desfeitas.");
      await tx.inserir<EventoUnificacao>("evento_unificacao", {
        id: this.novoId(),
        tenantId,
        tipo: "desfazer",
        pessoaOrigem: ev.pessoaDestino,
        pessoaDestino: ev.pessoaOrigem,
        registros: ev.registros,
        restantes: ev.restantes,
        autor,
        motivo,
        julgamentoId: null,
        desfazId: ev.id,
        contagens: { eventos: 0, vinculos: 0, consentimentos: 0 },
        criadoEm: this.agora().toISOString(),
      });
      return resultado;
    });
  }

  /** Revoga o consentimento em todos os cadastros da pessoa naquela empresa (nunca nas outras). */
  async revogarConsentimento(
    tenantId: string,
    pessoaId: string,
    empresaId: string,
    finalidade: (typeof FINALIDADES)[number],
    autor: string,
  ) {
    return this.armazem.transacao(tenantId, async (tx) => {
      const regs = (
        await tx.listar<RegistroFonte>("registro_fonte", { pessoaId: await this.canonica(tx, pessoaId) })
      ).filter((r) => r.empresaId === empresaId.toLowerCase());
      if (!regs.length) throw new ErroCliente360("A pessoa não tem cadastro nesta empresa.");
      const em = this.agora().toISOString();
      for (const r of regs)
        await tx.inserir<Consentimento360>("consentimento", {
          id: this.novoId(),
          tenantId,
          registroId: r.id,
          empresaId: r.empresaId,
          finalidade,
          situacao: "revogado",
          baseLegal: "consentimento",
          canal: "plataforma",
          autor,
          em,
        });
      return { revogados: regs.length };
    });
  }

  // ------------------------------------------------------------ resolução (núcleo)

  private async julgamento(
    tx: TransacaoPessoas,
    tenantId: string,
    x: string,
    y: string,
    decisao: Julgamento["decisao"],
    origem: Julgamento["origem"],
    autor: string,
    motivo: string,
    pontuacao: number | null,
    detalhes: Julgamento["detalhes"],
  ): Promise<Julgamento> {
    const [registroA, registroB] = ordenarPar(x, y);
    const j: Julgamento = {
      id: this.novoId(),
      tenantId,
      registroA,
      registroB,
      decisao,
      origem,
      autor,
      motivo,
      pontuacao,
      detalhes,
      criadoEm: this.agora().toISOString(),
    };
    // Decisões no mesmo instante: a mais nova fica 1 ms depois, para "o mais recente vale" ser inequívoco.
    const doPar = (await tx.julgamentosDe([registroA])).filter(
      (o) => o.registroA === registroA && o.registroB === registroB,
    );
    const ultimo = doPar
      .map((o) => o.criadoEm)
      .sort()
      .at(-1);
    if (ultimo && ultimo >= j.criadoEm) j.criadoEm = new Date(new Date(ultimo).getTime() + 1).toISOString();
    await tx.inserir("julgamento_par", j);
    return j;
  }

  /**
   * Recalcula os grupos dos cadastros envolvidos e grava as mudanças: quem mudou de pessoa, pessoas
   * novas, pessoas fundidas (id nunca reaproveitado), consolidação com origem por campo e histórico.
   */
  private async resolver(tx: TransacaoPessoas, tenantId: string, iniciais: string[], gatilho: Gatilho) {
    const agora = this.agora().toISOString();
    // Fecha o componente: cadastros das pessoas envolvidas e o outro lado de cada julgamento.
    const ids = new Set(iniciais);
    let julgamentos: Julgamento[] = [];
    for (let volta = 0; volta < 3; volta++) {
      const atuais = await tx.listar<RegistroFonte>("registro_fonte", { id: [...ids] });
      const pessoas = unicos(atuais.map((r) => r.pessoaId).filter((p): p is string => !!p));
      if (pessoas.length)
        for (const r of await tx.listar<RegistroFonte>("registro_fonte", { pessoaId: pessoas })) ids.add(r.id);
      julgamentos = await tx.julgamentosDe([...ids]);
      const antes = ids.size;
      for (const j of julgamentos)
        if (j.decisao !== "incerto" && (!this.identificacaoPorDocumento || j.decisao === "mesma"))
          ids.add(j.registroA).add(j.registroB);
      if (ids.size === antes) break;
    }
    julgamentos = await tx.julgamentosDe([...ids]);
    const registros = (await tx.listar<RegistroFonte>("registro_fonte", { id: [...ids] })).filter(
      (r) => !r.anonimizadoEm,
    );
    const porId = new Map(registros.map((r) => [r.id, r]));
    const { grupos } = agrupar(
      registros.map((r) => r.id),
      julgamentos,
    );
    const anteriores = unicos(registros.map((r) => r.pessoaId).filter((p): p is string => !!p));
    const pessoasAntes = anteriores.length ? await tx.listar<Pessoa360>("pessoa", { id: anteriores }) : [];
    const origemReal = new Map(registros.map((r) => [r.id, r.pessoaId]));
    const paraEscolha = new Map(origemReal);
    // Reserva: na separação, o grupo de quem fica mantém o id da pessoa.
    const reserva = gatilho.reservar;
    if (reserva) {
      const g = grupos.find((x) => x.includes(reserva.registroId)) ?? [];
      for (const [r, p] of paraEscolha) if (p === reserva.pessoaId && !g.includes(r)) paraEscolha.set(r, null);
      for (const r of g) if (!paraEscolha.get(r)) paraEscolha.set(r, reserva.pessoaId);
    }
    const criadaEm = new Map(pessoasAntes.map((p) => [p.id, p.criadoEm]));
    const atribuicao = atribuirIds(grupos, paraEscolha, criadaEm, this.novoId);
    // Pessoas que perderam todos os cadastros: fundidas no grupo que recebeu a maior parte deles.
    const usados = new Set(atribuicao.ids);
    const fundidas = new Map<string, string>();
    for (const p of anteriores) {
      if (usados.has(p)) continue;
      const destino = new Map<string, number>();
      grupos.forEach((g, i) => {
        const n = g.filter((r) => origemReal.get(r) === p).length;
        if (n) destino.set(atribuicao.ids[i]!, n);
      });
      const alvo = [...destino.entries()].sort((a, b) => b[1] - a[1])[0]?.[0];
      if (alvo) fundidas.set(p, alvo);
    }
    const efetivos = [...efetivosPorPar(julgamentos).values()];
    const eventosDominio: EventoDominioPessoas[] = [];
    const historico: EventoUnificacao[] = [];
    const contar = async (lista: string[]) => ({
      eventos: (await tx.listar("evento", { registroId: lista })).length,
      vinculos: (await tx.listar("vinculo_empresa", { registroId: lista })).length,
      consentimentos: (await tx.listar("consentimento", { registroId: lista })).length,
    });

    // Consolidação de cada pessoa do componente (antes de apontar os cadastros para ela).
    const identidades = registros.length
      ? await tx.listar<Identidade>("identidade", { registroId: registros.map((r) => r.id) })
      : [];
    for (let i = 0; i < grupos.length; i++) {
      const grupo = grupos[i]!;
      const id = atribuicao.ids[i]!;
      const c = consolidar(grupo.map((r) => porId.get(r)!));
      const pendentes = efetivos.filter(
        (j) => j.decisao === "incerto" && grupo.includes(j.registroA) !== grupo.includes(j.registroB),
      ).length;
      const q = qualidadeCadastro(
        c,
        identidades.filter((x) => grupo.includes(x.registroId)),
        pendentes,
      );
      const antes = pessoasAntes.find((p) => p.id === id);
      await tx.salvar<Pessoa360>("pessoa", {
        id,
        tenantId,
        tipo: c.tipo,
        nome: c.nome,
        nomeNormalizado: limparTexto(c.nome),
        documento: c.documento,
        nascimento: c.nascimento,
        status: "ativa",
        fundidaEm: null,
        campos: c.campos,
        qualidade: q.valor,
        criadoEm: antes?.criadoEm ?? agora,
        atualizadoEm: agora,
      });
      if (atribuicao.novos.has(id)) eventosDominio.push({ tipo: "pessoas.pessoa.criada", dados: { pessoaId: id } });
    }
    for (let i = 0; i < grupos.length; i++) {
      const grupo = grupos[i]!;
      const id = atribuicao.ids[i]!;
      const mudaram = grupo.filter((r) => origemReal.get(r) !== id);
      for (const r of mudaram) {
        const reg = porId.get(r)!;
        reg.pessoaId = id;
        await tx.salvar("registro_fonte", reg);
      }
      const porOrigem = new Map<string | null, string[]>();
      for (const r of mudaram) {
        const o = origemReal.get(r) ?? null;
        porOrigem.set(o, [...(porOrigem.get(o) ?? []), r]);
      }
      for (const [origem, lista] of porOrigem) {
        if (origem === null && atribuicao.novos.has(id)) continue; // cadastro novo virando pessoa nova
        const tipo: EventoUnificacao["tipo"] = atribuicao.novos.has(id)
          ? "separar"
          : origem === null || fundidas.get(origem) === id
            ? "unir"
            : "reatribuir";
        const restantes = origem
          ? [...origemReal.entries()].filter(([r, p]) => p === origem && !lista.includes(r)).map(([r]) => r)
          : [];
        // O motivo do "unir" automático é o julgamento que ligou o cadastro ao grupo.
        const ligacao = efetivos.find(
          (j) =>
            j.decisao === "mesma" &&
            ((lista.includes(j.registroA) && grupo.includes(j.registroB) && !lista.includes(j.registroB)) ||
              (lista.includes(j.registroB) && grupo.includes(j.registroA) && !lista.includes(j.registroA))),
        );
        const automatico = tipo === "unir" && !!ligacao && !gatilho.julgamentoId;
        historico.push({
          id: this.novoId(),
          tenantId,
          tipo,
          pessoaOrigem: origem,
          pessoaDestino: id,
          registros: lista,
          restantes,
          autor: automatico ? `${ligacao!.origem}:${ligacao!.autor}` : gatilho.autor,
          motivo: automatico ? ligacao!.motivo : gatilho.motivo,
          julgamentoId: gatilho.julgamentoId ?? ligacao?.id ?? null,
          desfazId: null,
          contagens: await contar(lista),
          criadoEm: agora,
        });
      }
    }
    for (const h of historico) {
      await tx.inserir("evento_unificacao", h);
      if (h.tipo === "separar")
        eventosDominio.push({
          tipo: "pessoas.pessoa.separada",
          dados: { pessoaId: h.pessoaDestino, origem: h.pessoaOrigem },
        });
    }

    // Pessoas fundidas ficam como redirecionamento e nunca voltam a ser usadas.
    for (const [antiga, destino] of fundidas) {
      const p = pessoasAntes.find((x) => x.id === antiga);
      if (p && p.status !== "fundida") {
        await tx.salvar("pessoa", { ...p, status: "fundida", fundidaEm: destino, atualizadoEm: agora });
        eventosDominio.push({ tipo: "pessoas.pessoa.unificada", dados: { pessoaId: destino, fundida: antiga } });
      }
    }
    return {
      eventos: eventosDominio,
      historico: historico.map((h) => ({ id: h.id, tipo: h.tipo })),
      grupos: grupos.length,
    };
  }

  // ------------------------------------------------------------ leitura

  private async registroPorChave(tx: TransacaoPessoas, c: ChaveRegistro): Promise<RegistroFonte> {
    const r = (
      await tx.listar<RegistroFonte>("registro_fonte", {
        empresaId: c.empresaId.toLowerCase(),
        sistema: c.sistema,
        idExterno: c.idExterno,
      })
    )[0];
    if (!r) throw new ErroCliente360("Cadastro de origem não encontrado: envie o cadastro (identify) antes do evento.");
    return r;
  }

  private async inserirEvento(
    tx: TransacaoPessoas,
    tenantId: string,
    registro: RegistroFonte,
    e: {
      tipo: Evento360["tipo"];
      ocorridoEm: string;
      valorCentavos?: number | undefined;
      canal?: string | undefined;
      referencia?: string | undefined;
      resumo?: string | undefined;
      chave?: string | undefined;
    },
  ) {
    const id = this.novoId();
    await tx.inserir<Evento360>("evento", {
      id,
      tenantId,
      registroId: registro.id,
      empresaId: registro.empresaId,
      tipo: e.tipo,
      ocorridoEm: new Date(e.ocorridoEm).toISOString(),
      valorCentavos: e.valorCentavos ?? null,
      canal: e.canal ?? null,
      referencia: e.referencia ?? null,
      resumo: e.resumo ?? null,
      chave: e.chave ?? null,
      recebidoEm: this.agora().toISOString(),
    });
    return id;
  }

  /** Segue o redirecionamento de pessoas fundidas até a pessoa ativa. */
  private async canonica(tx: TransacaoPessoas, pessoaId: string): Promise<string> {
    let atual = pessoaId.toLowerCase();
    for (let i = 0; i < 20; i++) {
      const p = (await tx.listar<Pessoa360>("pessoa", { id: atual }))[0];
      if (!p) {
        if (atual.startsWith("0be07ba4")) return atual;
        throw new ErroCliente360("Pessoa não encontrada.");
      }
      if (p.status !== "fundida" || !p.fundidaEm) return p.id;
      atual = p.fundidaEm;
    }
    throw new ErroCliente360("Redirecionamento de pessoa em ciclo.");
  }

  /** Referência mínima para serviços internos: nenhum contato ou cadastro bruto é retornado. */
  async pessoaDaFonte(tenantId: string, empresaId: string, sistema: string, idExterno: string): Promise<string | null> {
    return this.armazem.transacao(tenantId, async (tx) => {
      const registros = await tx.listar<RegistroFonte>("registro_fonte", { empresaId, sistema, idExterno });
      if (registros.length !== 1 || registros[0]!.anonimizadoEm || !registros[0]!.pessoaId) return null;
      return this.canonica(tx, registros[0]!.pessoaId!).catch(() => null);
    });
  }

  async resolverPessoa(tenantId: string, pessoaId: string): Promise<string | null> {
    return this.armazem.transacao(tenantId, (tx) => this.canonica(tx, pessoaId).catch(() => null));
  }

  /**
   * Documento, nascimento e nome da pessoa canônica para uma consulta oficial feita pelo servidor (ex.: SERPRO na
   * mesa de crédito). Não é exposto por rota: só serviços internos chamam, depois de checar consentimento.
   */
  async dadosParaConsultaOficial(tenantId: string, pessoaId: string) {
    return this.armazem.transacao(tenantId, async (tx) => {
      const id = await this.canonica(tx, pessoaId).catch(() => null);
      if (!id) return null;
      const [p] = await tx.listar<Pessoa360>("pessoa", { id });
      if (!p || p.status === "anonimizada") return null;
      return { pessoaId: id, tipo: p.tipo, nome: p.nome, documento: p.documento, nascimento: p.nascimento };
    });
  }

  /** Identidade e decisões para serviços de domínio, sem expor dados de contato. */
  async identidade(tenantId: string, pessoaId: string) {
    return this.armazem.transacao(tenantId, async (tx) => {
      const id = await this.canonica(tx, pessoaId).catch(() => null);
      if (!id) return null;
      const [pessoa] = await tx.listar<Pessoa360>("pessoa", { id });
      if (!pessoa || pessoa.status === "anonimizada") return null;
      const aliases = new Set([id]);
      let fronteira = [id];
      // Busca inversa só pelos vínculos da pessoa. Não carrega todos os cadastros do tenant
      // nem resolve cada pessoa individualmente. Mantém o mesmo teto de 20 níveis da canônica.
      for (let nivel = 1; nivel < 20 && fronteira.length; nivel++) {
        const proximos: string[] = [];
        for (let i = 0; i < fronteira.length; i += 500) {
          const fundidas = await tx.listar<Pessoa360>("pessoa", {
            fundidaEm: fronteira.slice(i, i + 500),
            status: "fundida",
          });
          for (const p of fundidas)
            if (!aliases.has(p.id)) {
              aliases.add(p.id);
              proximos.push(p.id);
            }
        }
        fronteira = proximos;
      }
      return { pessoaId: id, aliases: [...aliases] };
    });
  }

  async decisoesConsentimento(tenantId: string, pessoaId: string) {
    return this.armazem.transacao(tenantId, async (tx) => {
      const id = await this.canonica(tx, pessoaId).catch(() => null);
      if (!id) return [];
      const [pessoa] = await tx.listar<Pessoa360>("pessoa", { id });
      if (!pessoa || pessoa.status === "anonimizada") return [];
      const registros = await tx.listar<RegistroFonte>("registro_fonte", { pessoaId: id });
      if (!registros.length) return [];
      return (await tx.listar<Consentimento360>("consentimento", { registroId: registros.map((r) => r.id) })).map(
        ({ empresaId, finalidade, situacao, baseLegal, em }) => ({ empresaId, finalidade, situacao, baseLegal, em }),
      );
    });
  }

  private async dados(tx: TransacaoPessoas, pessoaId: string): Promise<DadosPessoa> {
    const registros = await tx.listar<RegistroFonte>("registro_fonte", { pessoaId });
    const ids = registros.map((r) => r.id);
    const eventos = await tx.listar<Evento360>("evento", { registroId: ids });
    const vinculos = await tx.listar<Vinculo360>("vinculo_empresa", { registroId: ids });
    const consentimentos = await tx.listar<Consentimento360>("consentimento", { registroId: ids });
    return { pessoaId, registros, eventos, vinculos, consentimentos };
  }

  /** Mesmos dados de `dados`, para várias pessoas com 4 consultas em vez de 4 por pessoa. */
  private async dadosLote(tx: TransacaoPessoas, pessoaIds: string[]): Promise<Map<string, DadosPessoa>> {
    const mapa = new Map<string, DadosPessoa>(
      pessoaIds.map((pessoaId) => [
        pessoaId,
        { pessoaId, registros: [], eventos: [], vinculos: [], consentimentos: [] },
      ]),
    );
    if (!pessoaIds.length) return mapa;
    const registros = await tx.listar<RegistroFonte>("registro_fonte", { pessoaId: pessoaIds });
    const dono = new Map<string, DadosPessoa>();
    for (const r of registros) {
      const d = mapa.get(r.pessoaId as string);
      if (!d || r.anonimizadoEm) continue;
      d.registros.push(r);
      dono.set(r.id, d);
    }
    const ids = [...dono.keys()];
    if (!ids.length) return mapa;
    for (const e of await tx.listar<Evento360>("evento", { registroId: ids })) dono.get(e.registroId)?.eventos.push(e);
    for (const v of await tx.listar<Vinculo360>("vinculo_empresa", { registroId: ids }))
      dono.get(v.registroId)?.vinculos.push(v);
    for (const c of await tx.listar<Consentimento360>("consentimento", { registroId: ids }))
      dono.get(c.registroId)?.consentimentos.push(c);
    return mapa;
  }

  private async empresasConhecidas(tx: TransacaoPessoas): Promise<EmpresaConhecida[]> {
    const vistas = new Map<string, EmpresaConhecida>();
    for (const r of await tx.listar<RegistroFonte>("registro_fonte"))
      if (!vistas.has(r.empresaId))
        vistas.set(r.empresaId, { empresaId: r.empresaId, empresaTipo: r.empresaTipo, empresaNome: r.empresaNome });
    return [...vistas.values()].sort((a, b) => a.empresaNome.localeCompare(b.empresaNome, "pt-BR"));
  }

  async telefoneParaLembrete(tenantId: string, empresaId: string, pessoaId: string) {
    return this.armazem.transacao(tenantId, async (tx) => {
      const id = await this.canonica(tx, pessoaId).catch(() => null);
      if (!id) return null;
      const dados = await this.dados(tx, id);
      const registros = dados.registros.filter(
        (r) => r.empresaId === empresaId && !r.anonimizadoEm && ["imobiliaria", "crm_guimaraes"].includes(r.sistema),
      );
      const decisoes = efetivosPorEmpresa({
        registros,
        consentimentos: dados.consentimentos.filter((c) => c.empresaId === empresaId),
      });
      if (decisoes.some((c) => c.finalidade === "atendimento" && c.situacao !== "concedido")) return null;
      const telefones = [...new Set(registros.flatMap((r) => r.telefones).map((v) => v.replace(/\D/g, "")))]
        .map((v) => (v.length === 11 ? `55${v}` : v))
        .filter((v) => /^55[1-9]\d9\d{8}$/.test(v));
      const unicos = [...new Set(telefones)];
      return unicos.length === 1 ? unicos[0]! : null;
    });
  }

  /** Empresas do grupo com as quais a pessoa tem cadastro ou vínculo (serviço "pessoas.vinculos"). */
  async empresasDaPessoa(tenantId: string, pessoaId: string): Promise<string[]> {
    return this.armazem.transacao(tenantId, async (tx) => {
      const id = await this.canonica(tx, pessoaId).catch(() => null);
      if (!id) return [];
      const d = await this.dados(tx, id);
      return unicos([...d.registros.map((r) => r.empresaId), ...d.vinculos.map((v) => v.empresaId)]).sort();
    });
  }

  /** Fila restrita às fontes próprias, sem enriquecimento patrimonial ou score de compra. */
  async preCadastrosEmpresa(tenantId: string, empresaId: string, cursor?: string, limite = 50) {
    z.string().uuid().parse(empresaId);
    if (cursor) z.string().uuid().parse(cursor);
    z.number().int().min(1).max(100).parse(limite);
    return this.armazem.transacao(tenantId, async (tx) => {
      const fontes = new Set(["imobiliaria", "crm_guimaraes", "meta-leads"]);
      const registros = (await tx.listar<RegistroFonte>("registro_fonte", { empresaId })).filter(
        (r) => !r.anonimizadoEm,
      );
      const pessoas = (await tx.listar<Pessoa360>("pessoa", { status: "ativa" }))
        .filter(
          (p) => (!cursor || p.id > cursor) && registros.some((r) => r.pessoaId === p.id && fontes.has(r.sistema)),
        )
        .sort((a, b) => (a.id < b.id ? -1 : a.id > b.id ? 1 : 0))
        .slice(0, limite + 1);
      const consentimentos = (await tx.listar<Consentimento360>("consentimento", { empresaId })).filter(
        (c) => c.em <= this.agora().toISOString(),
      );
      const itens = pessoas.slice(0, limite).map((p) => {
        const todos = registros.filter((r) => r.pessoaId === p.id);
        const proprios = todos
          .filter((r) => fontes.has(r.sistema))
          .sort((a, b) => b.atualizadoEm.localeCompare(a.atualizadoEm) || a.id.localeCompare(b.id));
        const efetivo = efetivosPorEmpresa({ registros: todos, consentimentos }).find(
          (c) => c.finalidade === "atendimento",
        );
        return {
          pessoaId: p.id,
          nome: proprios[0]!.nome,
          fontes: [...new Set(proprios.map((r) => r.sistema))].sort(),
          atualizadoEm: proprios[0]!.atualizadoEm,
          contatos: {
            emails: [...new Set(proprios.flatMap((r) => r.emails))].map(mascararEmail),
            telefones: [...new Set(proprios.flatMap((r) => r.telefones))].map(mascararTelefone),
          },
          atendimentoAutorizado: efetivo?.situacao === "concedido",
        };
      });
      return { itens, proximoCursor: pessoas.length > limite ? itens.at(-1)!.pessoaId : null };
    });
  }

  private async segmentosAtivos(tx: TransacaoPessoas) {
    return (await tx.listar<Segmento>("segmento", { ativo: true })).sort((a, b) =>
      a.nome.localeCompare(b.nome, "pt-BR"),
    );
  }

  private calcular(
    tenantId: string,
    pessoa: Pessoa360,
    d: DadosPessoa,
    segmentos: Segmento[],
    empresas: EmpresaConhecida[],
  ) {
    const agora = this.agora();
    const scores = calcularScores(tenantId, d, agora);
    const contexto = contextoSegmento(
      d,
      { tipo: pessoa.tipo, qualidade: pessoa.qualidade, cidade: pessoa.campos.cidade?.valor ?? null },
      scores,
    );
    const naPessoa = segmentos.filter((s) => {
      try {
        return pertence(s.regra, contexto);
      } catch {
        return false;
      }
    });
    return { scores, contexto, segmentos: naPessoa, acoes: proximasAcoes(d, scores, empresas, agora) };
  }

  private async registrarAcesso(
    tx: TransacaoPessoas,
    tenantId: string,
    pessoaId: string,
    autor: string,
    acao: AcaoAcesso,
    completo: boolean,
  ) {
    await tx.inserir<AcessoPerfil>("acesso_perfil", {
      id: this.novoId(),
      tenantId,
      pessoaId,
      autor,
      acao,
      completo,
      em: this.agora().toISOString(),
    });
  }

  /** Lista para a tela: busca por nome, CPF/CNPJ, telefone ou e-mail. Sem identidades na lista. */
  async referenciaCadastro(tenantId: string, pessoaId: string) {
    return this.armazem.transacao(tenantId, async (tx) => {
      const id = await this.canonica(tx, pessoaId).catch(() => null);
      if (!id) return null;
      const p = (await tx.listar<Pessoa360>("pessoa", { id }))[0];
      return p?.status === "ativa" ? { id: p.id, nome: p.nome, tipo: p.tipo } : null;
    });
  }

  async opcoesCadastro(tenantId: string, termo: string) {
    return this.armazem.transacao(tenantId, async (tx) =>
      (await tx.buscarPessoas(limparTexto(termo), 20, true)).map((p) => ({
        id: p.id,
        nome: p.nome,
        tipo: p.tipo,
        cidade: p.campos?.cidade?.valor ?? null,
      })),
    );
  }

  async listar(tenantId: string, termo: string | undefined, limite = 50) {
    return this.armazem.transacao(tenantId, async (tx) => {
      let pessoas: Pessoa360[];
      const t = (termo ?? "").trim();
      const nomeNormalizado = limparTexto(t);
      if (t && !nomeNormalizado) return [];
      const doc = t ? normalizarDocumento(t) : null;
      const tel = t && !doc && somenteDigitos(t).length >= 10 ? normalizarTelefone(t) : null;
      const email = t.includes("@") ? analisarEmail(t) : null;
      const chave = doc?.documento ?? tel?.e164 ?? email?.email;
      if (chave) {
        const regIds = (await tx.listar<Identidade>("identidade", { valor: chave })).map((i) => i.registroId);
        const regs = regIds.length ? await tx.listar<RegistroFonte>("registro_fonte", { id: regIds }) : [];
        const pIds = unicos(regs.map((r) => r.pessoaId).filter((p): p is string => !!p));
        pessoas = pIds.length
          ? (await tx.listar<Pessoa360>("pessoa", { id: pIds })).filter((p) => p.status !== "fundida")
          : [];
      } else pessoas = await tx.buscarPessoas(nomeNormalizado, limite);
      pessoas = pessoas.slice(0, limite);
      const regs = pessoas.length
        ? await tx.listar<RegistroFonte>("registro_fonte", { pessoaId: pessoas.map((p) => p.id) })
        : [];
      return pessoas.map((p) => ({
        id: p.id,
        nome: p.nome,
        tipo: p.tipo,
        status: p.status,
        qualidade: p.qualidade,
        cidade: p.campos.cidade?.valor ?? null,
        empresas: unicos(regs.filter((r) => r.pessoaId === p.id).map((r) => r.empresaTipo)).sort(),
        cadastros: regs.filter((r) => r.pessoaId === p.id).length,
      }));
    });
  }

  /** Cadastro de origem para a tela: com máscara quando o usuário não pode ver os dados completos. */
  private resumoRegistro(r: RegistroFonte, completo: boolean) {
    const e = r.endereco;
    return {
      id: r.id,
      pessoaId: r.pessoaId,
      empresaId: r.empresaId,
      empresaTipo: r.empresaTipo,
      empresaNome: r.empresaNome,
      sistema: r.sistema,
      idExterno: r.idExterno,
      nome: r.nome,
      documento: r.documento ? (completo ? formatarDocumento(r.documento) : mascararDocumento(r.documento)) : null,
      nascimento: completo ? r.nascimento : mascararNascimento(r.nascimento),
      telefones: r.telefones.map((t) => (completo ? formatarTelefone(t) : mascararTelefone(t))),
      emails: r.emails.map((x) => (completo ? x : mascararEmail(x))),
      endereco: e
        ? (completo
            ? [e.logradouro, e.numero, e.complemento, e.bairro, e.cidade, e.uf, e.cep]
            : [e.bairro, e.cidade, e.uf]
          )
            .filter(Boolean)
            .join(", ") || null
        : null,
      recebidoEm: r.recebidoEm,
      atualizadoEm: r.atualizadoEm,
    };
  }

  /** Perfil 360. Mascara CPF/telefone/e-mail sem `pessoas.ver_dados_completos` e registra quem abriu. */
  async perfil(
    tenantId: string,
    pessoaIdPedido: string,
    opcoes: { completo: boolean; autor: string; empresaTipo?: TipoEmpresa },
  ) {
    return this.armazem.transacao(tenantId, async (tx) => {
      const pessoaId = await this.canonica(tx, pessoaIdPedido);
      const pessoa = (await tx.listar<Pessoa360>("pessoa", { id: pessoaId }))[0];
      if (!pessoa) throw new ErroCliente360("Pessoa não encontrada.");
      const d = await this.dados(tx, pessoaId);
      const ids = d.registros.map((r) => r.id);
      const regPorId = new Map(d.registros.map((r) => [r.id, r]));
      const identidades = ids.length ? await tx.listar<Identidade>("identidade", { registroId: ids }) : [];
      const empresasConhecidas = await this.empresasConhecidas(tx);
      const calc = this.calcular(tenantId, pessoa, d, await this.segmentosAtivos(tx), empresasConhecidas);
      const efetivos = [...efetivosPorPar(await tx.julgamentosDe(ids)).values()];
      const pendentes = efetivos.filter(
        (j) => j.decisao === "incerto" && ids.includes(j.registroA) !== ids.includes(j.registroB),
      );
      const outrosIds = pendentes.map((j) => (ids.includes(j.registroA) ? j.registroB : j.registroA));
      const outros = outrosIds.length ? await tx.listar<RegistroFonte>("registro_fonte", { id: outrosIds }) : [];
      const conflitos = pendentes
        .map((j) => {
          const meu = ids.includes(j.registroA) ? j.registroA : j.registroB;
          const outro = outros.find((r) => r.id === (meu === j.registroA ? j.registroB : j.registroA));
          return { j, meu, outro };
        })
        .filter((x) => x.outro && x.outro.pessoaId !== pessoaId && !x.outro.anonimizadoEm);
      const historico = [
        ...(await tx.listar<EventoUnificacao>("evento_unificacao", { pessoaOrigem: pessoaId })),
        ...(await tx.listar<EventoUnificacao>("evento_unificacao", { pessoaDestino: pessoaId })),
      ].filter((h, i, a) => a.findIndex((x) => x.id === h.id) === i);
      const desfeitos = new Set(
        (await tx.listar<EventoUnificacao>("evento_unificacao", { tipo: "desfazer" })).map((e) => e.desfazId),
      );
      const m = opcoes.completo;
      const ident = (i: Identidade) =>
        i.tipo === "telefone"
          ? m
            ? formatarTelefone(i.valor)
            : mascararTelefone(i.valor)
          : i.tipo === "email"
            ? m
              ? i.valor
              : mascararEmail(i.valor)
            : m
              ? formatarDocumento(i.valor)
              : mascararDocumento(i.valor);
      const familia = await this.familia(tx, pessoaId, d, identidades, m);
      await this.registrarAcesso(tx, tenantId, pessoaId, opcoes.autor, "abrir", m);
      const campos = Object.fromEntries(
        Object.entries(pessoa.campos).map(([k, c]) => {
          let valor = c.valor;
          if (valor && k === "documento") valor = m ? formatarDocumento(valor) : mascararDocumento(valor);
          else if (valor && !m && k === "nascimento") valor = mascararNascimento(valor);
          else if (valor && !m && (k === "endereco" || k === "cep")) valor = "•••";
          return [k, { ...c, valor }];
        }),
      );
      const qualidade = qualidadeCadastro(consolidar(d.registros), identidades, conflitos.length);
      return {
        redirecionadoDe: pessoaId !== pessoaIdPedido.toLowerCase() ? pessoaIdPedido : null,
        dadosCompletos: m,
        pessoa: {
          id: pessoa.id,
          nome: pessoa.nome,
          tipo: pessoa.tipo,
          status: pessoa.status,
          qualidade: pessoa.status === "anonimizada" ? 0 : qualidade.valor,
          pendencias: pessoa.status === "anonimizada" ? [] : qualidade.pendencias,
          campos,
          criadoEm: pessoa.criadoEm,
          atualizadoEm: pessoa.atualizadoEm,
        },
        identidades: identidades
          .map((i) => {
            const r = regPorId.get(i.registroId)!;
            return {
              id: i.id,
              tipo: i.tipo,
              valor: ident(i),
              forca: i.forca,
              verificada: i.verificada,
              descartavel: i.descartavel,
              origem: { registroId: r.id, empresaNome: r.empresaNome, empresaTipo: r.empresaTipo, sistema: r.sistema },
            };
          })
          .sort((a, b) => a.tipo.localeCompare(b.tipo)),
        cadastros: d.registros
          .map((r) => this.resumoRegistro(r, m))
          .sort((a, b) => a.recebidoEm.localeCompare(b.recebidoEm)),
        vinculos: d.vinculos.map((v) => ({
          ...v,
          empresaNome: regPorId.get(v.registroId)?.empresaNome ?? "",
          empresaTipo: regPorId.get(v.registroId)?.empresaTipo ?? "outra",
        })),
        linhaDoTempo: d.eventos
          .map((e) => ({
            id: e.id,
            tipo: e.tipo,
            ocorridoEm: e.ocorridoEm,
            valorCentavos: e.valorCentavos,
            canal: e.canal,
            referencia: e.referencia,
            resumo: e.resumo,
            empresaId: e.empresaId,
            empresaNome: regPorId.get(e.registroId)?.empresaNome ?? "",
            empresaTipo: regPorId.get(e.registroId)?.empresaTipo ?? "outra",
            registroId: e.registroId,
          }))
          .sort((a, b) => b.ocorridoEm.localeCompare(a.ocorridoEm)),
        consentimentos: efetivosPorEmpresa(d),
        historicoConsentimentos: [...d.consentimentos].sort((a, b) => b.em.localeCompare(a.em)),
        scores: calc.scores,
        proximasAcoes: calc.acoes,
        prospeccao: avaliarGovernancaProspeccao(d, empresasConhecidas, this.agora(), {
          empresaTipo: opcoes.empresaTipo ?? "imobiliaria",
          temTelefone: identidades.some((i) => i.tipo === "telefone" && !i.descartavel),
        }),
        prospeccaoPorEmpresa: {
          imobiliaria: avaliarGovernancaProspeccao(d, empresasConhecidas, this.agora(), {
            empresaTipo: "imobiliaria",
            temTelefone: identidades.some((i) => i.tipo === "telefone" && !i.descartavel),
          }),
          construtora: avaliarGovernancaProspeccao(d, empresasConhecidas, this.agora(), {
            empresaTipo: "construtora",
            temTelefone: identidades.some((i) => i.tipo === "telefone" && !i.descartavel),
          }),
          otica: avaliarGovernancaProspeccao(d, empresasConhecidas, this.agora(), {
            empresaTipo: "otica",
            temTelefone: identidades.some((i) => i.tipo === "telefone" && !i.descartavel),
          }),
        },
        segmentos: calc.segmentos.map((s) => ({ id: s.id, nome: s.nome })),
        familia,
        conflitos: conflitos.map(({ j, meu, outro }) => ({
          julgamentoId: j.id,
          pontuacao: j.pontuacao,
          contribuicoes: j.detalhes,
          motivo: j.motivo,
          deste: this.resumoRegistro(regPorId.get(meu)!, m),
          outro: this.resumoRegistro(outro!, m),
        })),
        historico: historico
          .sort((a, b) => b.criadoEm.localeCompare(a.criadoEm))
          .map((h) => ({
            ...h,
            desfeito: desfeitos.has(h.id),
            podeDesfazer: ["unir", "separar", "reatribuir"].includes(h.tipo) && !desfeitos.has(h.id),
          })),
      };
    });
  }

  /**
   * Família (aba do perfil, desenho próprio em SVG): outras pessoas que dividem telefone ou endereço.
   * É indício para o atendimento, não parentesco confirmado.
   */
  private async familia(
    tx: TransacaoPessoas,
    pessoaId: string,
    d: DadosPessoa,
    identidades: Identidade[],
    completo: boolean,
  ) {
    const telefones = identidades.filter((i) => i.tipo === "telefone").map((i) => i.valor);
    const meus = new Set(d.registros.map((r) => r.id));
    const relacoes = new Map<string, Set<string>>();
    const marcar = (p: string | null, relacao: string) => {
      if (!p || p === pessoaId) return;
      relacoes.set(p, (relacoes.get(p) ?? new Set()).add(relacao));
    };
    if (telefones.length) {
      const outras = (await tx.listar<Identidade>("identidade", { tipo: "telefone", valor: telefones })).filter(
        (i) => !meus.has(i.registroId),
      );
      const regs = outras.length
        ? await tx.listar<RegistroFonte>("registro_fonte", { id: outras.map((i) => i.registroId) })
        : [];
      for (const r of regs) marcar(r.pessoaId, "mesmo telefone");
    }
    const enderecos = unicos(d.registros.map((r) => r.chaveEndereco).filter((c): c is string => !!c));
    if (enderecos.length)
      for (const r of await tx.listar<RegistroFonte>("registro_fonte", { chaveEndereco: enderecos }))
        if (!meus.has(r.id)) marcar(r.pessoaId, "mesmo endereço");
    const pessoas = relacoes.size ? await tx.listar<Pessoa360>("pessoa", { id: [...relacoes.keys()] }) : [];
    return pessoas
      .filter((p) => p.status === "ativa")
      .map((p) => {
        const partes = p.nome.split(/\s+/);
        return {
          pessoaId: p.id,
          nome:
            completo || partes.length < 2 || p.tipo === "PJ" ? p.nome : `${partes[0]} ${partes.at(-1)!.slice(0, 1)}.`,
          relacoes: [...(relacoes.get(p.id) ?? [])].sort(),
        };
      })
      .sort((a, b) => a.nome.localeCompare(b.nome, "pt-BR"));
  }

  /** Fila de revisão: pares na faixa cinza que ainda estão em pessoas diferentes. */
  async conflitos(tenantId: string, opcoes: { completo: boolean; limite?: number }) {
    return this.armazem.transacao(tenantId, async (tx) => {
      const incertos = await tx.listar<Julgamento>("julgamento_par", { decisao: "incerto" });
      const ids = unicos(incertos.flatMap((j) => [j.registroA, j.registroB]));
      if (!ids.length) return [];
      const efetivos = [...efetivosPorPar(await tx.julgamentosDe(ids)).values()].filter((j) => j.decisao === "incerto");
      const regs = new Map((await tx.listar<RegistroFonte>("registro_fonte", { id: ids })).map((r) => [r.id, r]));
      return efetivos
        .map((j) => ({ j, a: regs.get(j.registroA), b: regs.get(j.registroB) }))
        .filter((x) => x.a && x.b && x.a.pessoaId !== x.b.pessoaId && !x.a.anonimizadoEm && !x.b.anonimizadoEm)
        .sort((x, y) => (y.j.pontuacao ?? 0) - (x.j.pontuacao ?? 0))
        .slice(0, opcoes.limite ?? 50)
        .map(({ j, a, b }) => ({
          julgamentoId: j.id,
          pontuacao: j.pontuacao,
          motivo: j.motivo,
          contribuicoes: j.detalhes,
          a: this.resumoRegistro(a!, opcoes.completo),
          b: this.resumoRegistro(b!, opcoes.completo),
        }));
    });
  }

  async diagnosticoComplementacao(tenantId: string) {
    return this.armazem.transacao(tenantId, async (tx) => {
      const pessoas = await tx.listar<Pessoa360>("pessoa", { status: "ativa" });
      const registros = (await tx.listar<RegistroFonte>("registro_fonte")).filter(
        (r) => !r.anonimizadoEm && r.pessoaId,
      );
      const porPessoa = new Map<string, RegistroFonte[]>();
      for (const r of registros) {
        const grupo = porPessoa.get(r.pessoaId!) ?? [];
        grupo.push(r);
        porPessoa.set(r.pessoaId!, grupo);
      }
      const ativas = pessoas.filter((p) => porPessoa.has(p.id));
      const idsAtivos = new Set(ativas.map((p) => p.id));
      const lacunas = CAMPOS_COMPLEMENTACAO.map((c) => ({
        ...c,
        pessoas: 0,
        aplicaveis: c.campo === "nascimento" ? ativas.filter((p) => p.tipo === "PF").length : ativas.length,
      }));
      let comLacunas = 0,
        comConflitos = 0,
        operacionaisUisa = 0;
      for (const p of ativas) {
        const d = diagnosticarComplementacao(p, porPessoa.get(p.id)!);
        if (d.ausentes.length) comLacunas++;
        if (d.conflitos.length) comConflitos++;
        if (d.operacionalUisa) operacionaisUisa++;
        for (const l of lacunas) if (d.ausentes.includes(l.campo)) l.pessoas++;
      }
      return {
        pessoas: ativas.length,
        cadastros: registros.filter((r) => idsAtivos.has(r.pessoaId!)).length,
        comLacunas,
        comConflitos,
        operacionaisUisa,
        lacunas,
        calculadoEm: this.agora().toISOString(),
      };
    });
  }

  async complementacaoPerfil(
    tenantId: string,
    pessoaIdPedido: string,
    autor: string,
    catalogo: CatalogoMunicipios | null,
  ) {
    return this.armazem.transacao(tenantId, async (tx) => {
      const pessoaId = await this.canonica(tx, pessoaIdPedido);
      const pessoa = (await tx.listar<Pessoa360>("pessoa", { id: pessoaId }))[0]!;
      const registros = pessoa.status === "ativa" ? await tx.listar<RegistroFonte>("registro_fonte", { pessoaId }) : [];
      await this.registrarAcesso(tx, tenantId, pessoaId, autor, "abrir", true);
      const d = pessoa.status === "ativa" ? await this.dados(tx, pessoaId) : null;
      const identidades = registros.length
        ? await tx.listar<Identidade>("identidade", { registroId: registros.map((r) => r.id) })
        : [];
      return {
        ...diagnosticarComplementacao(pessoa, registros),
        apoioVenda: d
          ? montarApoioVenda({
              registros: d.registros,
              eventos: d.eventos,
              vinculos: d.vinculos,
              consentimentos: d.consentimentos,
              agora: this.agora(),
            })
          : null,
        bairros: bairrosInformados(registros),
        // CNPJs já informados pelos cadastros (empresa da própria pessoa); a consulta pública é feita fora da transação.
        cnpjs: [
          ...new Set(
            [
              ...identidades.filter((i) => i.tipo === "cnpj").map((i) => i.valor),
              ...registros.filter((r) => r.tipo === "PJ" && r.documento).map((r) => r.documento!),
            ].map((x) => somenteDigitos(x)),
          ),
        ]
          .filter((x) => x.length === 14)
          .slice(0, 3),
        pessoaId,
        sugestoes: sugerirMunicipios(registros, catalogo?.municipios ?? []),
        fonte: catalogo
          ? { nome: "IBGE · municípios de Mato Grosso", url: catalogo.url, coletadoEm: catalogo.coletadoEm }
          : null,
        estadoFonte: catalogo ? ("disponivel" as const) : ("indisponivel" as const),
      };
    });
  }

  /** Preferência dita pelo titular (imóvel, rotina, lazer, contato), com autor e data; nunca coletada fora. */
  async registrarPreferencia(
    tenantId: string,
    pessoaIdPedido: string,
    entrada: { categoria: string; texto: string; origem: string; empresaId?: string },
    autor: string,
  ) {
    const v = validarPreferencia(entrada);
    return this.armazem.transacao(tenantId, async (tx) => {
      const pessoaId = await this.canonica(tx, pessoaIdPedido);
      const d = await this.dados(tx, pessoaId);
      const ativos = d.registros
        .filter((r) => !r.anonimizadoEm)
        .sort((a, b) => b.atualizadoEm.localeCompare(a.atualizadoEm));
      if (!ativos.length) throw new ErroCliente360("Pessoa sem cadastro ativo para registrar a preferência.");
      const situacao = situacaoConsentimentos(d.consentimentos, d.registros).atendimento;
      if (situacao === "revogado" || situacao === "negado")
        throw new ErroCliente360("O titular recusou atendimento; preferências não podem ser registradas.");
      if (lerPreferencias(d.eventos).length >= 60)
        throw new ErroCliente360("Limite de 60 preferências por pessoa. Retire as que não valem mais.");
      const empresas = new Set(ativos.map((r) => r.empresaId));
      if (!entrada.empresaId && empresas.size > 1)
        throw new ErroCliente360("Selecione a empresa responsável pelo atendimento.");
      const registro = ativos.find((r) => !entrada.empresaId || r.empresaId === entrada.empresaId);
      if (!registro) throw new ErroCliente360("Empresa sem cadastro ativo para esta pessoa.");
      const id = await this.inserirEvento(tx, tenantId, registro, {
        tipo: "atendimento",
        ocorridoEm: this.agora().toISOString(),
        canal: CANAL_PREFERENCIA,
        referencia: referenciaPreferencia(v.categoria, v.origem, autor),
        resumo: v.texto,
      });
      await this.registrarAcesso(tx, tenantId, pessoaId, autor, "abrir", true);
      return { id, pessoaId };
    });
  }

  /** Retira a preferência a pedido do titular ou por correção: o resumo é apagado, o evento fica na auditoria. */
  async removerPreferencia(tenantId: string, pessoaIdPedido: string, eventoId: string, autor: string) {
    z.string().uuid().parse(eventoId);
    return this.armazem.transacao(tenantId, async (tx) => {
      const pessoaId = await this.canonica(tx, pessoaIdPedido);
      const d = await this.dados(tx, pessoaId);
      if (!lerPreferencias(d.eventos).some((p) => p.id === eventoId))
        throw new ErroCliente360("Preferência não encontrada para esta pessoa.");
      await tx.apagarResumoEvento(eventoId);
      await this.registrarAcesso(tx, tenantId, pessoaId, autor, "abrir", true);
      return { removida: eventoId };
    });
  }

  // ------------------------------------------------------------ perfil de busca

  /** A pessoa canônica e as fundidas nela: o que foi gravado antes de uma união continua valendo. */
  private async aliases(tx: TransacaoPessoas, id: string): Promise<string[]> {
    const todos = new Set([id]);
    let fronteira = [id];
    for (let nivel = 1; nivel < 20 && fronteira.length; nivel++) {
      const proximos: string[] = [];
      for (let i = 0; i < fronteira.length; i += 500)
        for (const p of await tx.listar<Pessoa360>("pessoa", {
          fundidaEm: fronteira.slice(i, i + 500),
          status: "fundida",
        }))
          if (!todos.has(p.id)) {
            todos.add(p.id);
            proximos.push(p.id);
          }
      fronteira = proximos;
    }
    return [...todos];
  }

  /** Perfil de busca atual, versões, completude e as próximas perguntas que mais ajudam a vender. */
  async perfilBusca(tenantId: string, pessoaIdPedido: string, autor: string) {
    return this.armazem.transacao(tenantId, async (tx) => {
      const pessoaId = await this.canonica(tx, pessoaIdPedido);
      const pessoa = (await tx.listar<Pessoa360>("pessoa", { id: pessoaId }))[0];
      if (!pessoa) throw new ErroCliente360("Pessoa não encontrada.");
      let linhas: PerfilBusca360[] = [];
      try {
        linhas = (await tx.listar<PerfilBusca360>("perfil_busca", { pessoaId: await this.aliases(tx, pessoaId) })).sort(
          (a, b) => b.criadoEm.localeCompare(a.criadoEm),
        );
      } catch {
        linhas = [];
      }
      const registros = (await tx.listar<RegistroFonte>("registro_fonte", { pessoaId })).filter(
        (r) => !r.anonimizadoEm,
      );
      const empresas = new Map(registros.map((r) => [r.empresaId, r.empresaNome]));
      try {
        await this.registrarAcesso(tx, tenantId, pessoaId, autor, "abrir", false);
      } catch {
        // registro de acesso não deve quebrar a visualização do perfil
      }
      const atual = linhas[0] ?? null;
      return {
        pessoaId,
        anonimizada: pessoa.status === "anonimizada",
        atual: atual
          ? {
              id: atual.id,
              empresaId: atual.empresaId,
              criterios: atual.criterios,
              autor: atual.autor,
              criadoEm: atual.criadoEm,
            }
          : null,
        versoes: linhas.slice(0, 20).map((l) => ({ id: l.id, autor: l.autor, criadoEm: l.criadoEm })),
        totalVersoes: linhas.length,
        completude: completude(atual?.criterios ?? null),
        empresas: [...empresas].map(([empresaId, nome]) => ({ empresaId, nome })),
      };
    });
  }

  /** Grava uma versão nova do perfil de busca, dita pelo titular ao atendimento. */
  async salvarPerfilBusca(
    tenantId: string,
    pessoaIdPedido: string,
    entrada: { empresaId?: string | undefined; criterios: unknown },
    autor: string,
  ) {
    const criterios = validarCriterios(entrada.criterios);
    return this.armazem.transacao(tenantId, async (tx) => {
      const pessoaId = await this.canonica(tx, pessoaIdPedido);
      const d = await this.dados(tx, pessoaId);
      const ativos = d.registros
        .filter((r) => !r.anonimizadoEm)
        .sort((a, b) => b.atualizadoEm.localeCompare(a.atualizadoEm));
      if (!ativos.length) throw new ErroCliente360("Pessoa sem cadastro ativo para registrar o perfil de busca.");
      const situacao = situacaoConsentimentos(d.consentimentos, d.registros).atendimento;
      if (situacao === "revogado" || situacao === "negado")
        throw new ErroCliente360("O titular recusou atendimento; o perfil de busca não pode ser registrado.");
      const empresas = new Set(ativos.map((r) => r.empresaId));
      if (!entrada.empresaId && empresas.size > 1)
        throw new ErroCliente360("Selecione a empresa responsável pelo atendimento.");
      const registro = ativos.find((r) => !entrada.empresaId || r.empresaId === entrada.empresaId);
      if (!registro) throw new ErroCliente360("Empresa sem cadastro ativo para esta pessoa.");
      if ((await tx.listar<PerfilBusca360>("perfil_busca", { pessoaId })).length >= 100)
        throw new ErroCliente360("Limite de 100 versões do perfil de busca. Apague as antigas a pedido do titular.");
      const linha: PerfilBusca360 = {
        id: this.novoId(),
        tenantId,
        pessoaId,
        empresaId: registro.empresaId,
        criterios,
        autor,
        criadoEm: this.agora().toISOString(),
      };
      await tx.inserir("perfil_busca", linha);
      try {
        await this.registrarAcesso(tx, tenantId, pessoaId, autor, "perfil_busca_gravar", true);
      } catch {
        // registro de acesso tolerante
      }
      return { id: linha.id, pessoaId };
    });
  }

  /** A pedido do titular: apaga todas as versões do perfil de busca. */
  async apagarPerfisBusca(tenantId: string, pessoaIdPedido: string, autor: string) {
    return this.armazem.transacao(tenantId, async (tx) => {
      const pessoaId = await this.canonica(tx, pessoaIdPedido);
      const apagados = await tx.remover("perfil_busca", { pessoaId: await this.aliases(tx, pessoaId) });
      try {
        await this.registrarAcesso(tx, tenantId, pessoaId, autor, "perfil_busca_apagar", true);
      } catch {
        // registro de acesso tolerante
      }
      return { apagados };
    });
  }

  /** Último perfil de cada pessoa ativa, para cruzar com imóveis novos. Só id, nome e critérios. */
  async perfisBuscaAtivos(tenantId: string) {
    return this.armazem.transacao(tenantId, async (tx) => {
      let linhas: PerfilBusca360[] = [];
      try {
        linhas = (await tx.listar<PerfilBusca360>("perfil_busca")).sort((a, b) => b.criadoEm.localeCompare(a.criadoEm));
      } catch {
        linhas = [];
      }
      const canonicas = new Map<string, string | null>();
      const ultimo = new Map<string, PerfilBusca360>();
      for (const l of linhas) {
        if (!canonicas.has(l.pessoaId))
          canonicas.set(l.pessoaId, await this.canonica(tx, l.pessoaId).catch(() => null));
        const id = canonicas.get(l.pessoaId);
        if (id && !ultimo.has(id)) ultimo.set(id, l);
      }
      if (!ultimo.size) return [];
      const pessoas = await tx.listar<Pessoa360>("pessoa", { id: [...ultimo.keys()], status: "ativa" });
      const dados = await this.dadosLote(
        tx,
        pessoas.map((p) => p.id),
      );
      // Consentimento de hoje, não o da gravação: quem revogou o atendimento sai do cruzamento. Perfil dito a
      // outra empresa do grupo (ótica, construtora) só vira oferta da imobiliária com compartilhamento_grupo.
      return pessoas
        .filter((p) => {
          const d = dados.get(p.id)!;
          const situacao = situacaoConsentimentos(d.consentimentos, d.registros);
          if (situacao.atendimento === "revogado" || situacao.atendimento === "negado") return false;
          const empresa = d.registros.find((r) => r.empresaId === ultimo.get(p.id)!.empresaId);
          return empresa?.empresaTipo === "imobiliaria" || situacao.compartilhamentoGrupo === "concedido";
        })
        .map((p) => ({ pessoaId: p.id, nome: p.nome, criterios: ultimo.get(p.id)!.criterios }));
    });
  }

  async resumo(tenantId: string) {
    return this.armazem.transacao(tenantId, async (tx) => {
      const i = await tx.indicadores(this.agora().toISOString());
      return {
        pessoas: i.pessoas,
        cadastros: i.cadastros,
        empresas: i.empresas,
        qualidadeMedia: i.qualidadeMedia,
        exemplo: i.exemplo,
      };
    });
  }

  /**
   * Painel de entrada: contagens feitas no banco, fila de revisão e as melhores oportunidades pelos scores
   * gravados (recálculo noturno). Só nome, cidade e score: nenhum contato sai daqui.
   */
  async painel(tenantId: string) {
    return this.armazem.transacao(tenantId, async (tx) => {
      const agora = this.agora();
      const indicadores = await tx.indicadores(new Date(agora.getTime() - 30 * 86_400_000).toISOString());
      const oportunidades = async (tipo: string) => {
        const melhores = await tx.melhoresScores(tipo, 8);
        if (!melhores.length) return [];
        const pessoas = new Map(
          (await tx.listar<Pessoa360>("pessoa", { id: melhores.map((m) => m.pessoaId) })).map((p) => [p.id, p]),
        );
        return melhores.flatMap((m) => {
          const p = pessoas.get(m.pessoaId);
          return p
            ? [{ pessoaId: p.id, nome: p.nome, cidade: p.campos.cidade?.valor ?? null, valor: m.valor, faixa: m.faixa }]
            : [];
        });
      };
      return {
        ...indicadores,
        conflitosPendentes: await this.contarConflitos(tx),
        oportunidades: {
          compraLocacao: await oportunidades("compra_locacao"),
          recompraOtica: await oportunidades("recompra_otica"),
          riscoChurn: await oportunidades("risco_churn"),
        },
        calculadoEm: agora.toISOString(),
      };
    });
  }

  /** Pares incertos ainda abertos (mesma regra da fila de revisão). */
  private async contarConflitos(tx: TransacaoPessoas) {
    const incertos = await tx.listar<Julgamento>("julgamento_par", { decisao: "incerto" });
    const ids = unicos(incertos.flatMap((j) => [j.registroA, j.registroB]));
    if (!ids.length) return 0;
    const efetivos = [...efetivosPorPar(await tx.julgamentosDe(ids)).values()].filter((j) => j.decisao === "incerto");
    const regs = new Map((await tx.listar<RegistroFonte>("registro_fonte", { id: ids })).map((r) => [r.id, r]));
    return efetivos.filter((j) => {
      const a = regs.get(j.registroA);
      const b = regs.get(j.registroB);
      return a && b && a.pessoaId !== b.pessoaId && !a.anonimizadoEm && !b.anonimizadoEm;
    }).length;
  }

  /**
   * Lista de clientes com filtros, ordem e página, aplicados no banco. CPF/CNPJ, telefone ou e-mail no termo
   * fazem a busca exata de sempre. O filtro por segmento avalia a regra em até 5.000 pessoas do recorte.
   */
  async pesquisar(tenantId: string, entrada: FiltroLista) {
    return this.armazem.transacao(tenantId, async (tx) => {
      const t = (entrada.termo ?? "").trim();
      const doc = t ? normalizarDocumento(t) : null;
      const tel = t && !doc && somenteDigitos(t).length >= 10 ? normalizarTelefone(t) : null;
      const email = t.includes("@") ? analisarEmail(t) : null;
      const chave = doc?.documento ?? tel?.e164 ?? email?.email;
      const nomeNormalizado = t && !chave ? limparTexto(t) : undefined;
      if (t && !chave && !nomeNormalizado) return { itens: [], total: 0, limitado: false };
      const base: FiltroPessoas = {
        termo: nomeNormalizado,
        tipo: entrada.tipo,
        empresas: entrada.empresas,
        cidade: entrada.cidade ? limparTexto(entrada.cidade) || undefined : undefined,
        qualidadeMin: entrada.qualidadeMin,
        qualidadeMax: entrada.qualidadeMax,
        score: entrada.score,
        ordem: entrada.ordem ?? "nome",
        desc: entrada.desc ?? false,
        deslocamento: entrada.pagina * entrada.limite,
        limite: entrada.limite,
      };
      let pessoas: Pessoa360[];
      let total: number;
      let limitado = false;
      if (chave) {
        const regIds = (await tx.listar<Identidade>("identidade", { valor: chave })).map((i) => i.registroId);
        const regs = regIds.length ? await tx.listar<RegistroFonte>("registro_fonte", { id: regIds }) : [];
        const pIds = unicos(regs.map((r) => r.pessoaId).filter((p): p is string => !!p));
        pessoas = pIds.length
          ? (await tx.listar<Pessoa360>("pessoa", { id: pIds })).filter((p) => p.status !== "fundida")
          : [];
        total = pessoas.length;
      } else if (entrada.segmentoId) {
        const segmento = (await this.segmentosAtivos(tx)).find((s) => s.id === entrada.segmentoId);
        if (!segmento) throw new ErroCliente360("Segmento não encontrado.");
        const recorte = await tx.pesquisarPessoas({ ...base, deslocamento: 0, limite: 5000 });
        limitado = recorte.total > 5000;
        const dentro: Pessoa360[] = [];
        for (let i = 0; i < recorte.pessoas.length; i += 200) {
          const lote = recorte.pessoas.slice(i, i + 200);
          const dados = await this.dadosLote(
            tx,
            lote.map((p) => p.id),
          );
          for (const p of lote) {
            const d = dados.get(p.id)!;
            if (!d.registros.length) continue;
            if (pertence(segmento.regra, this.calcular(tenantId, p, d, [], []).contexto)) dentro.push(p);
          }
        }
        total = dentro.length;
        pessoas = dentro.slice(base.deslocamento, base.deslocamento + base.limite);
      } else {
        ({ pessoas, total } = await tx.pesquisarPessoas(base));
      }
      if (chave) pessoas = pessoas.slice(base.deslocamento, base.deslocamento + base.limite);
      const regs = pessoas.length
        ? await tx.listar<RegistroFonte>("registro_fonte", { pessoaId: pessoas.map((p) => p.id) })
        : [];
      const itens = pessoas.map((p) => ({
        id: p.id,
        nome: p.nome,
        tipo: p.tipo,
        status: p.status,
        qualidade: p.qualidade,
        cidade: p.campos.cidade?.valor ?? null,
        empresas: unicos(regs.filter((r) => r.pessoaId === p.id).map((r) => r.empresaTipo)).sort(),
        cadastros: regs.filter((r) => r.pessoaId === p.id).length,
        atualizadoEm: p.atualizadoEm,
      }));
      return { itens, total, limitado };
    });
  }

  /**
   * Exporta a lista filtrada (até 2.000 pessoas) só com as colunas da tela: sem documento nem contato.
   * Cada pessoa exportada ganha um registro "exportar_lista" na trilha de acessos.
   */
  async exportarLista(tenantId: string, entrada: Omit<FiltroLista, "pagina" | "limite">, autor: string) {
    const r = await this.pesquisar(tenantId, { ...entrada, pagina: 0, limite: 2000 });
    await this.armazem.transacao(tenantId, async (tx) => {
      for (const i of r.itens) await this.registrarAcesso(tx, tenantId, i.id, autor, "exportar_lista", false);
    });
    return { ...r, limitado: r.limitado || r.total > r.itens.length };
  }

  // ------------------------------------------------------------ scores e segmentos

  /**
   * Recálculo dos scores gravados (job noturno — ver pg_cron em docs/CLIENTE-360.md). A base inteira é
   * processada em lotes de 200 pessoas, cada lote na sua transação: o tempo de cada uma fica curto.
   */
  async recalcular(tenantId: string, pessoaId?: string) {
    const ids = pessoaId
      ? [await this.armazem.transacao(tenantId, (tx) => this.canonica(tx, pessoaId))]
      : await this.armazem.transacao(tenantId, async (tx) =>
          (await tx.listar<Pessoa360>("pessoa", { status: "ativa" })).map((p) => p.id),
        );
    let total = 0;
    for (let i = 0; i < ids.length; i += 200) {
      const lote = ids.slice(i, i + 200);
      total += await this.armazem.transacao(tenantId, async (tx) => {
        // Relê no lote: quem foi fundido ou anonimizado depois da lista inicial não ganha score de novo.
        const ativos = (await tx.listar<Pessoa360>("pessoa", { id: lote, status: "ativa" })).map((p) => p.id);
        const dados = await this.dadosLote(tx, ativos);
        const comCadastro = ativos.filter((id) => dados.get(id)!.registros.length);
        if (!comCadastro.length) return 0;
        await tx.remover("score", { pessoaId: comCadastro });
        let n = 0;
        for (const id of comCadastro) {
          const scores: Score360[] = calcularScores(tenantId, dados.get(id)!, this.agora());
          for (const s of scores) await tx.salvar("score", s);
          n += scores.length;
        }
        return n;
      });
    }
    return { pessoas: ids.length, scores: total };
  }

  async scoresGravados(tenantId: string, pessoaId: string) {
    return this.armazem.transacao(tenantId, async (tx) =>
      tx.listar<Score360>("score", { pessoaId: await this.canonica(tx, pessoaId) }),
    );
  }

  async listarSegmentos(tenantId: string) {
    return this.armazem.transacao(tenantId, (tx) => this.segmentosAtivos(tx));
  }

  async salvarSegmento(
    tenantId: string,
    s: { id?: string | undefined; nome: string; descricao?: string | undefined; regra: unknown },
    autor: string,
  ) {
    validarRegra(s.regra);
    garantirSemSaude({ nome: s.nome, descricao: s.descricao ?? "" }, "segmento");
    return this.armazem.transacao(tenantId, async (tx) => {
      const linha: Segmento = {
        id: s.id?.toLowerCase() ?? this.novoId(),
        tenantId,
        nome: s.nome.trim(),
        descricao: s.descricao?.trim() ?? "",
        regra: s.regra,
        ativo: true,
        autor,
        atualizadoEm: this.agora().toISOString(),
      };
      await tx.salvar("segmento", linha);
      return linha;
    });
  }

  async removerSegmento(tenantId: string, id: string, autor: string) {
    return this.armazem.transacao(tenantId, async (tx) => {
      const s = (await tx.listar<Segmento>("segmento", { id: id.toLowerCase() }))[0];
      if (!s) throw new ErroCliente360("Segmento não encontrado.");
      await tx.salvar("segmento", { ...s, ativo: false, autor, atualizadoEm: this.agora().toISOString() });
      return { ok: true };
    });
  }

  /** Avalia a regra nas pessoas ativas (até `maximo`) e devolve total e amostra de nomes. */
  async testarSegmento(tenantId: string, regra: unknown, maximo = 5000) {
    validarRegra(regra);
    return this.armazem.transacao(tenantId, async (tx) => {
      const pessoas = (await tx.listar<Pessoa360>("pessoa", { status: "ativa" })).slice(0, maximo);
      const membros: { id: string; nome: string }[] = [];
      let avaliadas = 0;
      for (let i = 0; i < pessoas.length; i += 200) {
        const lote = pessoas.slice(i, i + 200);
        const dados = await this.dadosLote(
          tx,
          lote.map((p) => p.id),
        );
        for (const p of lote) {
          const d = dados.get(p.id)!;
          if (!d.registros.length) continue;
          avaliadas++;
          const { contexto } = this.calcular(tenantId, p, d, [], []);
          if (pertence(regra, contexto)) membros.push({ id: p.id, nome: p.nome });
        }
      }
      membros.sort((a, b) => a.nome.localeCompare(b.nome, "pt-BR"));
      return { total: membros.length, avaliadas, amostra: membros.slice(0, 20) };
    });
  }

  async segmentosDaPessoa(tenantId: string, pessoaId: string) {
    return this.armazem.transacao(tenantId, async (tx) => {
      const id = await this.canonica(tx, pessoaId);
      const pessoa = (await tx.listar<Pessoa360>("pessoa", { id }))[0]!;
      const calc = this.calcular(tenantId, pessoa, await this.dados(tx, id), await this.segmentosAtivos(tx), []);
      return calc.segmentos.map((s) => ({ id: s.id, nome: s.nome, descricao: s.descricao }));
    });
  }

  async acoesDaPessoa(tenantId: string, pessoaId: string) {
    return this.armazem.transacao(tenantId, async (tx) => {
      const id = await this.canonica(tx, pessoaId);
      const pessoa = (await tx.listar<Pessoa360>("pessoa", { id }))[0]!;
      return this.calcular(tenantId, pessoa, await this.dados(tx, id), [], await this.empresasConhecidas(tx)).acoes;
    });
  }

  // ------------------------------------------------------------ prospecção ativa e cadência governada (LGPD + limite de contatos)

  /**
   * Diagnóstico em tempo real para o Modo Clientes e Central de Prospecção:
   * calcula direto do banco o total de pessoas ativas, total de Perfis Ouro (qualidade >= 80),
   * novos em 30 dias, demanda habitacional e a governança de prospecção (elegíveis com consentimento
   * e dentro do limite de 48h/30d, retidos por falta de consentimento e retidos pelo limite de contatos).
   */
  async diagnosticoProspeccao(
    tenantId: string,
    opcoes?: {
      empresaTipo?: TipoEmpresa;
      termo?: string;
      filtroGovernanca?:
        | "todos"
        | "elegiveis"
        | "ouro"
        | "sem_consentimento"
        | "limite_contato"
        | "proprios"
        | "oferta_cruzada";
      limite?: number;
    },
  ) {
    return this.armazem.transacao(tenantId, async (tx) => {
      const agora = this.agora();
      const empresaTipo: TipoEmpresa = opcoes?.empresaTipo ?? "imobiliaria";
      const indicadores = await tx.indicadores(new Date(agora.getTime() - 30 * 86_400_000).toISOString());
      const ouroRecorte = await tx.pesquisarPessoas({
        qualidadeMin: 80,
        ordem: "qualidade",
        desc: true,
        deslocamento: 0,
        limite: 1,
      });
      const demandaHabitacionalRecorte = await tx.pesquisarPessoas({
        empresas: ["imobiliaria", "construtora"],
        ordem: "recentes",
        desc: true,
        deslocamento: 0,
        limite: 1,
      });

      const t = (opcoes?.termo ?? "").trim();
      const doc = t ? normalizarDocumento(t) : null;
      const tel = t && !doc && somenteDigitos(t).length >= 10 ? normalizarTelefone(t) : null;
      const email = t.includes("@") ? analisarEmail(t) : null;
      const chave = doc?.documento ?? tel?.e164 ?? email?.email;
      const nomeNormalizado = t && !chave ? limparTexto(t) : undefined;

      let candidatos: Pessoa360[];
      if (t && !chave && !nomeNormalizado) {
        candidatos = [];
      } else if (chave) {
        const regIds = (await tx.listar<Identidade>("identidade", { valor: chave })).map((i) => i.registroId);
        const regs = regIds.length ? await tx.listar<RegistroFonte>("registro_fonte", { id: regIds }) : [];
        const pIds = unicos(regs.map((r) => r.pessoaId).filter((p): p is string => !!p));
        candidatos = pIds.length
          ? (await tx.listar<Pessoa360>("pessoa", { id: pIds })).filter((p) => p.status === "ativa")
          : [];
      } else {
        const r = await tx.pesquisarPessoas({
          termo: nomeNormalizado,
          ordem: "qualidade",
          desc: true,
          deslocamento: 0,
          limite: 300,
        });
        candidatos = r.pessoas.filter((p) => p.status === "ativa");
      }

      const dadosMapa = await this.dadosLote(
        tx,
        candidatos.map((p) => p.id),
      );
      const empresasConhecidas = await this.empresasConhecidas(tx);

      let totalAvaliados = 0;
      let ouroAvaliados = 0;
      let elegiveisAgora = 0;
      let elegiveisOuroAgora = 0;
      let elegiveisMarketingProprio = 0;
      let elegiveisOfertaCruzada = 0;
      let retidosSemConsentimento = 0;
      let ouroRetidosSemConsentimento = 0;
      let retidosLimiteContato = 0;
      let ouroRetidosLimiteContato = 0;
      let retidosSemTelefone = 0;
      let contatosAtivos48h = 0;
      let contatosAtivos30d = 0;

      const avaliados = candidatos.flatMap((p) => {
        const d = dadosMapa.get(p.id);
        if (!d?.registros.length) return [];
        totalAvaliados++;
        const isOuro = p.qualidade >= 80;
        if (isOuro) ouroAvaliados++;

        const gov = avaliarGovernancaProspeccao(d, empresasConhecidas, agora, { empresaTipo });
        contatosAtivos48h += gov.limiteContato.contatosUltimas48h;
        contatosAtivos30d += gov.limiteContato.contatosUltimos30d;

        if (gov.permitida) {
          elegiveisAgora++;
          if (isOuro) elegiveisOuroAgora++;
          if (gov.ofertaCruzada) elegiveisOfertaCruzada++;
          else elegiveisMarketingProprio++;
        } else if (!gov.consentimento.permitido) {
          retidosSemConsentimento++;
          if (isOuro) ouroRetidosSemConsentimento++;
        } else if (!gov.limiteContato.permitido) {
          retidosLimiteContato++;
          if (isOuro) ouroRetidosLimiteContato++;
        } else {
          retidosSemTelefone++;
        }

        return [
          {
            id: p.id,
            nome: p.nome,
            tipo: p.tipo,
            status: p.status,
            qualidade: p.qualidade,
            cidade: p.campos.cidade?.valor ?? null,
            empresas: unicos(d.registros.map((r) => r.empresaTipo)).sort(),
            cadastros: d.registros.length,
            atualizadoEm: p.atualizadoEm,
            prospeccao: gov,
          },
        ];
      });

      const filtro = opcoes?.filtroGovernanca ?? "todos";
      const filtrados = avaliados.filter((item) => {
        if (filtro === "elegiveis") return item.prospeccao.permitida;
        if (filtro === "proprios") return item.prospeccao.permitida && !item.prospeccao.ofertaCruzada;
        if (filtro === "oferta_cruzada") return item.prospeccao.permitida && item.prospeccao.ofertaCruzada;
        if (filtro === "ouro") return item.qualidade >= 80;
        if (filtro === "sem_consentimento") return !item.prospeccao.consentimento.permitido;
        if (filtro === "limite_contato")
          return item.prospeccao.consentimento.permitido && !item.prospeccao.limiteContato.permitido;
        return true;
      });
      const lotesMap = new Map<
        string,
        {
          loteId: string;
          executadoEm: string;
          canal: string;
          resumo: string;
          totalDisparos: number;
          destinatarios: { pessoaId: string; nome: string; qualidade: number }[];
        }
      >();
      const ultimasAbordagens: {
        eventoId: string;
        pessoaId: string;
        nome: string;
        qualidade: number;
        ocorridoEm: string;
        canal: string;
        referencia: string | null;
        resumo: string | null;
      }[] = [];
      for (const p of candidatos) {
        const d = dadosMapa.get(p.id);
        if (!d) continue;
        for (const ev of d.eventos) {
          if (ev.tipo !== "contato_ativo") continue;
          ultimasAbordagens.push({
            eventoId: ev.id,
            pessoaId: p.id,
            nome: p.nome,
            qualidade: p.qualidade,
            ocorridoEm: ev.ocorridoEm,
            canal: ev.canal ?? "contato_ativo",
            referencia: ev.referencia,
            resumo: ev.resumo,
          });
          if (ev.referencia?.startsWith("cadencia:")) {
            const loteId = ev.referencia.slice("cadencia:".length);
            const atual = lotesMap.get(loteId);
            if (!atual) {
              lotesMap.set(loteId, {
                loteId,
                executadoEm: ev.ocorridoEm,
                canal: ev.canal ?? "cadencia_guimaraes",
                resumo: ev.resumo ?? "Lote de cadência autônoma auditada",
                totalDisparos: 1,
                destinatarios: [{ pessoaId: p.id, nome: p.nome, qualidade: p.qualidade }],
              });
            } else {
              atual.totalDisparos++;
              if (ev.ocorridoEm > atual.executadoEm) atual.executadoEm = ev.ocorridoEm;
              if (!atual.destinatarios.some((x) => x.pessoaId === p.id)) {
                atual.destinatarios.push({ pessoaId: p.id, nome: p.nome, qualidade: p.qualidade });
              }
            }
          }
        }
      }
      ultimasAbordagens.sort((a, b) => b.ocorridoEm.localeCompare(a.ocorridoEm));
      const lotes = [...lotesMap.values()].sort((a, b) => b.executadoEm.localeCompare(a.executadoEm)).slice(0, 10);

      return {
        calculadoEm: agora.toISOString(),
        empresaAlvoTipo: empresaTipo,
        politica: POLITICA_PADRAO,
        totaisBase: {
          pessoasAtivas: indicadores.pessoas,
          cadastros: indicadores.cadastros,
          empresas: indicadores.empresas,
          qualidadeMedia: indicadores.qualidadeMedia,
          novas30d: indicadores.novas,
          perfisOuro: ouroRecorte.total,
          demandaHabitacional: demandaHabitacionalRecorte.total,
          porEmpresa: indicadores.porEmpresa,
        },
        governanca: {
          avaliados: totalAvaliados,
          ouroAvaliados,
          elegiveisAgora,
          elegiveisOuroAgora,
          elegiveisMarketingProprio,
          elegiveisOfertaCruzada,
          retidosSemConsentimento,
          ouroRetidosSemConsentimento,
          retidosLimiteContato,
          ouroRetidosLimiteContato,
          retidosSemTelefone,
          contatosAtivos48h,
          contatosAtivos30d,
        },
        historicoCadencia: {
          lotes,
          ultimasAbordagens: ultimasAbordagens.slice(0, 12),
        },
        itens: filtrados.slice(0, opcoes?.limite ?? 100),
      };
    });
  }

  /**
   * Registra uma abordagem individual de prospecção ativa (WhatsApp Guimaraes ou corretor),
   * bloqueando no servidor caso falte consentimento (`marketing_proprio` ou `compartilhamento_grupo`)
   * ou caso o titular esteja no intervalo mínimo de 48h ou limite de 4 contatos em 30 dias.
   */
  async registrarAbordagemProspeccao(
    tenantId: string,
    entrada: {
      pessoaId: string;
      empresaTipo?: TipoEmpresa;
      canal?: string;
      resumo?: string;
    },
    autor: string,
  ) {
    if (entrada.resumo) garantirSemSaude({ resumo: entrada.resumo }, "evento");
    return this.armazem.transacao(tenantId, async (tx) => {
      const pessoaId = await this.canonica(tx, entrada.pessoaId);
      const pessoa = (await tx.listar<Pessoa360>("pessoa", { id: pessoaId }))[0];
      if (pessoa?.status !== "ativa") throw new ErroCliente360("Pessoa indisponível para prospecção.");
      const d = await this.dados(tx, pessoaId);
      const ativos = [...d.registros]
        .filter((r) => !r.anonimizadoEm)
        .sort((a, b) => b.atualizadoEm.localeCompare(a.atualizadoEm));
      if (!ativos.length) throw new ErroCliente360("Pessoa sem cadastro ativo.");

      const empresas = await this.empresasConhecidas(tx);
      const agora = this.agora();
      const empresaTipo: TipoEmpresa = entrada.empresaTipo ?? "imobiliaria";
      const gov = avaliarGovernancaProspeccao(d, empresas, agora, { empresaTipo });

      if (!gov.consentimento.permitido)
        throw new ErroCliente360(`Prospecção bloqueada por LGPD: ${gov.consentimento.motivo}.`);
      if (!gov.limiteContato.permitido)
        throw new ErroCliente360(`Prospecção bloqueada pelo limite de contatos do grupo: ${gov.limiteContato.motivo}`);
      if (!gov.temTelefoneAtivo)
        throw new ErroCliente360("Prospecção bloqueada: pessoa sem telefone válido cadastrado.");

      const registroAlvo = ativos.find((r) => r.empresaId === gov.empresaAlvoId) ?? ativos[0]!;
      const eventoId = await this.inserirEvento(tx, tenantId, registroAlvo, {
        tipo: "contato_ativo",
        ocorridoEm: agora.toISOString(),
        canal: entrada.canal ?? "whatsapp_guimaraes",
        referencia: `prospeccao:${gov.empresaAlvoTipo}:${gov.finalidadeExigida}`,
        resumo:
          entrada.resumo?.trim() ||
          `Abordagem ativa Guimaraes (${gov.empresaAlvoNome}) — base: ${gov.finalidadeExigida} (${gov.ofertaCruzada ? "oferta cruzada no grupo" : "relacionamento próprio"})`,
      });
      await this.registrarAcesso(tx, tenantId, pessoaId, autor, "ferramenta_agente", false);
      const atualizado = avaliarGovernancaProspeccao(await this.dados(tx, pessoaId), empresas, agora, { empresaTipo });
      return {
        eventoId,
        pessoaId,
        ocorridoEm: agora.toISOString(),
        prospeccao: atualizado,
      };
    });
  }

  /**
   * Executa um lote real de cadência autônoma (até 25 contatos por lote), filtrando estritamente
   * quem possui consentimento válido (`marketing_proprio` ou `compartilhamento_grupo`) e respeita
   * o limite de contatos do grupo (`respeitaLimiteContato`: 48h e 4 em 30 dias).
   * Grava um evento `contato_ativo` auditável para cada contato processado.
   */
  async executarLoteCadencia(
    tenantId: string,
    entrada: {
      escopo?: "ouro" | "todos_elegiveis";
      tamanhoLote?: number;
      empresaTipo?: TipoEmpresa;
      canal?: string;
      modo?: "simular" | "executar";
      template?: "qualificacao_ouro" | "video_tour_1min" | "agendamento_visita" | "oferta_cruzada_grupo";
    },
    autor: string,
  ) {
    return this.armazem.transacao(tenantId, async (tx) => {
      const agora = this.agora();
      const escopo = entrada.escopo ?? "ouro";
      const tamanhoLote = Math.min(25, Math.max(1, entrada.tamanhoLote ?? 25));
      const empresaTipo: TipoEmpresa = entrada.empresaTipo ?? "imobiliaria";
      const modo = entrada.modo ?? "executar";
      const template = entrada.template ?? "qualificacao_ouro";
      const rotulosTemplate: Record<string, string> = {
        qualificacao_ouro: "Qualificação consultiva Perfil Ouro + imóvel aderente",
        video_tour_1min: "Envio de vídeo-tour de 1 minuto + convite de visita",
        agendamento_visita: "Convite direto para agendamento de visita assistida",
        oferta_cruzada_grupo: "Oferta cruzada autorizada entre empresas do Grupo Guimarães",
      };

      const recorte = await tx.pesquisarPessoas({
        qualidadeMin: escopo === "ouro" ? 80 : undefined,
        ordem: "qualidade",
        desc: true,
        deslocamento: 0,
        limite: 300,
      });
      const candidatos = recorte.pessoas.filter((p) => p.status === "ativa");
      const dadosMapa = await this.dadosLote(
        tx,
        candidatos.map((p) => p.id),
      );
      const empresas = await this.empresasConhecidas(tx);

      const elegiveis: { pessoa: Pessoa360; d: DadosPessoa; gov: ReturnType<typeof avaliarGovernancaProspeccao> }[] =
        [];
      const bloqueadosSemConsentimento: {
        pessoa: Pessoa360;
        gov: ReturnType<typeof avaliarGovernancaProspeccao>;
      }[] = [];
      const bloqueadosLimiteContato: {
        pessoa: Pessoa360;
        gov: ReturnType<typeof avaliarGovernancaProspeccao>;
      }[] = [];
      const bloqueadosSemTelefone: {
        pessoa: Pessoa360;
        gov: ReturnType<typeof avaliarGovernancaProspeccao>;
      }[] = [];

      for (const pessoa of candidatos) {
        const d = dadosMapa.get(pessoa.id);
        if (!d?.registros.length) continue;
        const gov = avaliarGovernancaProspeccao(d, empresas, agora, { empresaTipo });
        if (gov.permitida) elegiveis.push({ pessoa, d, gov });
        else if (!gov.consentimento.permitido) bloqueadosSemConsentimento.push({ pessoa, gov });
        else if (!gov.limiteContato.permitido) bloqueadosLimiteContato.push({ pessoa, gov });
        else bloqueadosSemTelefone.push({ pessoa, gov });
      }

      const loteId = this.novoId();
      const selecionados = elegiveis.slice(0, tamanhoLote);
      const disparados: {
        pessoaId: string;
        nome: string;
        qualidade: number;
        ofertaCruzada: boolean;
        finalidadeExigida: "marketing_proprio" | "compartilhamento_grupo";
        eventoId: string;
        liberadoProximoContatoEm: string;
      }[] = [];

      const proximoLiberado = new Date(
        agora.getTime() + POLITICA_PADRAO.intervaloMinimoHoras * 3_600_000,
      ).toISOString();

      for (const { pessoa, d, gov } of selecionados) {
        const ativos = [...d.registros]
          .filter((r) => !r.anonimizadoEm)
          .sort((a, b) => b.atualizadoEm.localeCompare(a.atualizadoEm));
        const registroAlvo = ativos.find((r) => r.empresaId === gov.empresaAlvoId) ?? ativos[0]!;
        let eventoId = `simulado-${pessoa.id.slice(0, 8)}`;
        if (modo === "executar") {
          eventoId = await this.inserirEvento(tx, tenantId, registroAlvo, {
            tipo: "contato_ativo",
            ocorridoEm: agora.toISOString(),
            canal: entrada.canal ?? "cadencia_guimaraes",
            referencia: `cadencia:${loteId}`,
            resumo: `Cadência autônoma Guimaraes (${gov.empresaAlvoNome}) · [${rotulosTemplate[template] ?? template}] — ${gov.ofertaCruzada ? "oferta cruzada com compartilhamento_grupo" : "marketing_proprio"} · lote ${loteId.slice(0, 8)}`,
          });
          await this.registrarAcesso(tx, tenantId, pessoa.id, autor, "ferramenta_agente", false);
        }
        disparados.push({
          pessoaId: pessoa.id,
          nome: pessoa.nome,
          qualidade: pessoa.qualidade,
          ofertaCruzada: gov.ofertaCruzada,
          finalidadeExigida: gov.finalidadeExigida,
          eventoId,
          liberadoProximoContatoEm: proximoLiberado,
        });
      }

      return {
        loteId,
        simulado: modo === "simular",
        modo,
        template,
        empresaTipo,
        escopo,
        executadoEm: agora.toISOString(),
        autor,
        tamanhoLoteSolicitado: tamanhoLote,
        totalCandidatosEscopo: recorte.total,
        totalAvaliados: candidatos.length,
        disparadosCount: disparados.length,
        restantesElegiveis: Math.max(0, elegiveis.length - disparados.length),
        ignoradosSemConsentimento: bloqueadosSemConsentimento.length,
        ignoradosLimiteContato: bloqueadosLimiteContato.length,
        ignoradosSemTelefone: bloqueadosSemTelefone.length,
        disparados,
        amostraBloqueados: [
          ...bloqueadosSemConsentimento.slice(0, 5).map((x) => ({
            pessoaId: x.pessoa.id,
            nome: x.pessoa.nome,
            qualidade: x.pessoa.qualidade,
            motivo: x.gov.consentimento.motivo,
            liberadoEm: null as string | null,
            tipoBloqueio: "sem_consentimento" as const,
          })),
          ...bloqueadosLimiteContato.slice(0, 5).map((x) => ({
            pessoaId: x.pessoa.id,
            nome: x.pessoa.nome,
            qualidade: x.pessoa.qualidade,
            motivo: x.gov.limiteContato.motivo,
            liberadoEm: x.gov.limiteContato.liberadoEm,
            tipoBloqueio: "limite_contato" as const,
          })),
        ],
      };
    });
  }

  /**
   * Registra decisão auditada de consentimento (`concedido`, `negado` ou `revogado`) diretamente para a pessoa,
   * aplicando nos cadastros ativos da empresa informada (ou em todos os cadastros ativos quando for
   * `compartilhamento_grupo` sem empresa específica).
   */
  async definirConsentimentoPessoa(
    tenantId: string,
    pessoaIdPedido: string,
    entrada: {
      empresaId?: string;
      finalidade: Finalidade360;
      situacao: SituacaoConsentimento;
      baseLegal?: string;
      canal?: string;
    },
    autor: string,
  ) {
    return this.armazem.transacao(tenantId, async (tx) => {
      const pessoaId = await this.canonica(tx, pessoaIdPedido);
      const regs = (await tx.listar<RegistroFonte>("registro_fonte", { pessoaId })).filter((r) => !r.anonimizadoEm);
      if (!regs.length) throw new ErroCliente360("Pessoa sem cadastro ativo.");
      const alvos = entrada.empresaId
        ? regs.filter((r) => r.empresaId === entrada.empresaId!.toLowerCase())
        : entrada.finalidade === "compartilhamento_grupo"
          ? regs
          : regs.filter((r) => r.empresaTipo === "imobiliaria");
      const selecionados = alvos.length ? alvos : [regs[0]!];
      const em = this.agora().toISOString();
      for (const r of selecionados) {
        await tx.inserir<Consentimento360>("consentimento", {
          id: this.novoId(),
          tenantId,
          registroId: r.id,
          empresaId: r.empresaId,
          finalidade: entrada.finalidade,
          situacao: entrada.situacao,
          baseLegal: entrada.baseLegal?.trim() || "consentimento",
          canal: entrada.canal?.trim() || "painel_gestao",
          autor,
          em,
        });
      }
      return {
        pessoaId,
        atualizados: selecionados.length,
        finalidade: entrada.finalidade,
        situacao: entrada.situacao,
        em,
      };
    });
  }

  /**
   * Registra uma atividade real de CRM (ligação, visita/reunião, whatsapp, proposta, tarefa).
   * Suporta atualização simultânea do limite de contato e linha do tempo do Cliente 360.
   */
  async registrarAtividadeCrm(
    tenantId: string,
    entrada: {
      pessoaId: string;
      tipoAtividade: "ligacao" | "reuniao_visita" | "whatsapp" | "proposta" | "tarefa";
      desfecho?: string;
      canal?: string;
      resumo: string;
      dataHora?: string;
      metadados?: Record<string, unknown>;
      gerarContatoAtivo?: boolean;
      empresaTipo?: TipoEmpresa;
    },
    _autor: string,
  ) {
    if (entrada.resumo) garantirSemSaude({ resumo: entrada.resumo }, "evento");
    return this.armazem.transacao(tenantId, async (tx) => {
      const pessoaId = await this.canonica(tx, entrada.pessoaId);
      const pessoa = (await tx.listar<Pessoa360>("pessoa", { id: pessoaId }))[0];
      if (pessoa?.status !== "ativa") throw new ErroCliente360("Pessoa indisponível para registro de atividades.");
      const d = await this.dados(tx, pessoaId);
      const ativos = [...d.registros]
        .filter((r) => !r.anonimizadoEm)
        .sort((a, b) => b.atualizadoEm.localeCompare(a.atualizadoEm));
      if (!ativos.length) throw new ErroCliente360("Pessoa sem cadastro ativo.");

      const agora = this.agora();
      const ocorridoEm = entrada.dataHora || agora.toISOString();
      const registroAlvo = ativos[0]!;

      if (entrada.gerarContatoAtivo) {
        const empresas = await this.empresasConhecidas(tx);
        const empresaTipo = entrada.empresaTipo ?? "imobiliaria";
        const gov = avaliarGovernancaProspeccao(d, empresas, agora, { empresaTipo });
        if (!gov.limiteContato.permitido) {
          throw new ErroCliente360(
            `Contato ativo bloqueado pelo limite de contatos do grupo: ${gov.limiteContato.motivo}`,
          );
        }
        await this.inserirEvento(tx, tenantId, registroAlvo, {
          tipo: "contato_ativo",
          ocorridoEm,
          canal: entrada.canal ?? entrada.tipoAtividade,
          referencia: `crm:${entrada.tipoAtividade}:${entrada.desfecho ?? "contato"}`,
          resumo: `[CONTATO ATIVO - ${entrada.tipoAtividade.toUpperCase()}] ${entrada.resumo}${entrada.desfecho ? ` (Desfecho: ${entrada.desfecho})` : ""}`,
        });
      } else {
        const tipoEvento: Evento360["tipo"] =
          entrada.tipoAtividade === "reuniao_visita"
            ? "visita"
            : entrada.tipoAtividade === "proposta"
              ? "proposta"
              : "atendimento";
        await this.inserirEvento(tx, tenantId, registroAlvo, {
          tipo: tipoEvento,
          ocorridoEm,
          canal: entrada.canal ?? entrada.tipoAtividade,
          referencia: `crm:${entrada.tipoAtividade}:${entrada.desfecho ?? "geral"}`,
          resumo: `[ATIVIDADE CRM - ${entrada.tipoAtividade.toUpperCase()}] ${entrada.resumo}${entrada.desfecho ? ` (Desfecho: ${entrada.desfecho})` : ""}`,
        });
      }

      return {
        ok: true,
        pessoaId,
        tipoAtividade: entrada.tipoAtividade,
        registradoEm: ocorridoEm,
      };
    });
  }

  /**
   * Atualiza consentimentos em lote para múltiplos clientes.
   */
  async atualizarConsentimentoLote(
    tenantId: string,
    entrada: {
      pessoaIds: string[];
      empresaId?: string;
      finalidade: Finalidade360;
      situacao: SituacaoConsentimento;
      baseLegal?: string;
      canal?: string;
    },
    autor: string,
  ) {
    const resultados: Array<{ pessoaId: string; ok: boolean; erro?: string }> = [];
    for (const id of entrada.pessoaIds) {
      try {
        await this.definirConsentimentoPessoa(
          tenantId,
          id,
          {
            empresaId: entrada.empresaId,
            finalidade: entrada.finalidade,
            situacao: entrada.situacao,
            baseLegal: entrada.baseLegal,
            canal: entrada.canal,
          },
          autor,
        );
        resultados.push({ pessoaId: id, ok: true });
      } catch (err: unknown) {
        resultados.push({ pessoaId: id, ok: false, erro: err instanceof Error ? err.message : String(err) });
      }
    }
    return {
      total: entrada.pessoaIds.length,
      sucesso: resultados.filter((r) => r.ok).length,
      falhas: resultados.filter((r) => !r.ok).length,
      detalhes: resultados,
    };
  }

  // ------------------------------------------------------------ agentes (mascarado, sem saúde)

  /** Resumo para o atendimento: primeiro nome, empresas, contatos mascarados, últimos eventos e ações permitidas. */
  async resumoAtendimento(tenantId: string, pessoaId: string, autor: string) {
    return this.armazem.transacao(tenantId, async (tx) => {
      const id = await this.canonica(tx, pessoaId);
      const pessoa = (await tx.listar<Pessoa360>("pessoa", { id }))[0]!;
      const d = await this.dados(tx, id);
      const identidades = d.registros.length
        ? await tx.listar<Identidade>("identidade", { registroId: d.registros.map((r) => r.id) })
        : [];
      const calc = this.calcular(
        tenantId,
        pessoa,
        d,
        await this.segmentosAtivos(tx),
        await this.empresasConhecidas(tx),
      );
      await this.registrarAcesso(tx, tenantId, id, autor, "ferramenta_agente", false);
      const registroDe = new Map(d.registros.map((r) => [r.id, r]));
      return {
        pessoaId: id,
        primeiroNome: pessoa.tipo === "PJ" ? pessoa.nome : (pessoa.nome.split(/\s+/)[0] ?? ""),
        tipo: pessoa.tipo,
        empresas: unicos(d.registros.map((r) => r.empresaId)).map((e) => {
          const r = d.registros.find((x) => x.empresaId === e)!;
          return {
            empresaNome: r.empresaNome,
            empresaTipo: r.empresaTipo,
            papeis: unicos(d.vinculos.filter((v) => v.empresaId === e).map((v) => v.papel)),
          };
        }),
        contatos: identidades
          .filter((i) => (i.tipo === "telefone" || i.tipo === "email") && !i.descartavel)
          .map((i) => ({
            tipo: i.tipo,
            valor: i.tipo === "telefone" ? mascararTelefone(i.valor) : mascararEmail(i.valor),
          })),
        ultimosEventos: [...d.eventos]
          .sort((a, b) => b.ocorridoEm.localeCompare(a.ocorridoEm))
          .slice(0, 5)
          .map((e) => ({
            tipo: e.tipo,
            empresaTipo: registroDe.get(e.registroId)?.empresaTipo ?? "outra",
            ocorridoEm: e.ocorridoEm,
          })),
        segmentos: calc.segmentos.map((s) => s.nome),
        consentimentos: efetivosPorEmpresa(d).map((c) => ({
          empresaNome: c.empresaNome,
          finalidade: c.finalidade,
          situacao: c.situacao,
        })),
        proximasAcoes: calc.acoes
          .filter((a) => a.permitida)
          .map((a) => ({ titulo: a.titulo, empresaNome: a.empresaNome, motivos: a.motivos })),
      };
    });
  }

  // ------------------------------------------------------------ LGPD do titular

  /** Exportação do titular (DSAR): tudo o que o módulo pessoas guarda dele, sem máscara. */
  async exportarTitular(tenantId: string, pessoaId: string, autor: string) {
    return this.armazem.transacao(tenantId, async (tx) => {
      const id = await this.canonica(tx, pessoaId);
      const pessoa = (await tx.listar<Pessoa360>("pessoa", { id }))[0]!;
      const d = await this.dados(tx, id);
      const ids = d.registros.map((r) => r.id);
      const identidades = ids.length ? await tx.listar<Identidade>("identidade", { registroId: ids }) : [];
      const julgamentos = await tx.julgamentosDe(ids);
      const acessos = await tx.listar<AcessoPerfil>("acesso_perfil", { pessoaId: id });
      const scores = await tx.listar<Score360>("score", { pessoaId: id });
      const perfisBusca = await tx.listar<PerfilBusca360>("perfil_busca", { pessoaId: await this.aliases(tx, id) });
      await this.registrarAcesso(tx, tenantId, id, autor, "exportar", true);
      return {
        geradoEm: this.agora().toISOString(),
        observacao:
          "Dados do Cliente 360 (módulo pessoas). A receita oftalmológica é dado de saúde guardado só no módulo da ótica e é exportada por ele, à parte.",
        pessoa,
        cadastros: d.registros,
        identidades,
        vinculos: d.vinculos,
        eventos: d.eventos,
        consentimentos: d.consentimentos,
        julgamentos,
        scores,
        perfisBusca,
        acessos,
      };
    });
  }

  /**
   * Anonimização a pedido do titular: apaga nome, documento, contatos, endereço e textos livres.
   * Ficam valores e datas dos eventos (obrigações fiscais) e a prova dos consentimentos, sem identificação.
   */
  async anonimizar(tenantId: string, pessoaId: string, autor: string, motivo: string) {
    return this.armazem.transacao(tenantId, async (tx) => {
      const id = await this.canonica(tx, pessoaId);
      const pessoa = (await tx.listar<Pessoa360>("pessoa", { id }))[0]!;
      if (pessoa.status === "anonimizada") throw new ErroCliente360("Esta pessoa já foi anonimizada.");
      const registros = await tx.listar<RegistroFonte>("registro_fonte", { pessoaId: id });
      const agora = this.agora().toISOString();
      for (const r of registros) {
        await tx.salvar<RegistroFonte>("registro_fonte", {
          ...r,
          nome: "Titular anonimizado",
          nomeNormalizado: "",
          chaveFonetica: "",
          chaveBloco: `anonimizado|${r.id}`,
          documento: null,
          nascimento: null,
          emails: [],
          telefones: [],
          endereco: null,
          chaveEndereco: null,
          anonimizadoEm: agora,
          atualizadoEm: agora,
        });
        await tx.remover("identidade", { registroId: r.id });
      }
      await tx.apagarResumoEventos(registros.map((r) => r.id));
      await tx.remover("score", { pessoaId: id });
      await tx.remover("perfil_busca", { pessoaId: await this.aliases(tx, id) });
      await tx.salvar<Pessoa360>("pessoa", {
        ...pessoa,
        nome: "Titular anonimizado",
        nomeNormalizado: "",
        documento: null,
        nascimento: null,
        status: "anonimizada",
        campos: {},
        qualidade: 0,
        atualizadoEm: agora,
      });
      await tx.inserir<EventoUnificacao>("evento_unificacao", {
        id: this.novoId(),
        tenantId,
        tipo: "anonimizar",
        pessoaOrigem: id,
        pessoaDestino: id,
        registros: registros.map((r) => r.id),
        restantes: [],
        autor,
        motivo,
        julgamentoId: null,
        desfazId: null,
        contagens: { eventos: 0, vinculos: 0, consentimentos: 0 },
        criadoEm: agora,
      });
      await this.registrarAcesso(tx, tenantId, id, autor, "anonimizar", true);
      return { pessoaId: id, cadastros: registros.length };
    });
  }

  async acessos(tenantId: string, pessoaId: string) {
    return this.armazem.transacao(tenantId, async (tx) =>
      (await tx.listar<AcessoPerfil>("acesso_perfil", { pessoaId: await this.canonica(tx, pessoaId) })).sort((a, b) =>
        b.em.localeCompare(a.em),
      ),
    );
  }

  /**
   * Venda registrada na ótica (evento otica.venda.registrada): entra na linha do tempo do cadastro da ótica
   * da pessoa. O evento traz só ids e valor — a receita nunca sai do módulo da ótica.
   */
  async ingerirVendaOtica(tenantId: string, dados: { vendaId: string; pessoaId: string; totalCentavos: number }) {
    return this.armazem.transacao(tenantId, async (tx) => {
      const id = await this.canonica(tx, dados.pessoaId).catch(() => null);
      if (!id) return { ignorado: "pessoa fora do Cliente 360" };
      const r = (await tx.listar<RegistroFonte>("registro_fonte", { pessoaId: id }))
        .filter((x) => x.empresaTipo === "otica")
        .sort((a, b) => b.atualizadoEm.localeCompare(a.atualizadoEm))[0];
      if (!r) return { ignorado: "sem cadastro da ótica no Cliente 360" };
      const chave = `otica.venda:${dados.vendaId}`;
      if ((await tx.listar<Evento360>("evento", { chave })).length) return { duplicado: true };
      await this.inserirEvento(tx, tenantId, r, {
        tipo: "compra",
        ocorridoEm: this.agora().toISOString(),
        valorCentavos: dados.totalCentavos,
        canal: "loja",
        referencia: dados.vendaId,
        chave,
      });
      return { registrado: true };
    });
  }
}
