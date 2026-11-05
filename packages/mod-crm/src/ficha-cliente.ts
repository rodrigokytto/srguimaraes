import type { RepositorioRegistros } from "@plataforma/db";
import { z } from "zod";

const texto = z.string().trim().max(200),
  valor = z.number().finite().nonnegative().max(1_000_000_000);
export const fichaClienteSchema = z
  .object({
    objetivo: z.enum(["comprar", "alugar", "vender", "locar"]),
    etapa: z
      .enum(["qualificar", "busca", "opcoes", "visita", "proposta", "concluido", "suspenso"])
      .default("qualificar"),
    cidade: texto.default(""),
    bairros: z.array(texto).max(20).default([]),
    tipos: z
      .array(
        z.enum([
          "casa",
          "apartamento",
          "terreno",
          "sitio",
          "chacara",
          "fazenda",
          "sala_comercial",
          "casa_condominio",
          "predio_comercial",
          "outro",
          "barracao",
          "sobrado",
          "kitnet",
        ]),
      )
      .max(10)
      .default([]),
    orcamentoMin: valor.optional(),
    orcamentoMax: valor.positive().optional(),
    quartosMin: z.number().int().min(0).max(50).optional(),
    vagasMin: z.number().int().min(0).max(100).optional(),
    areaMin: valor.optional(),
    caracteristicas: z.array(texto).max(20).default([]),
    preferencias: z.string().trim().max(1000).default(""),
    necessitaFinanciamento: z.boolean().default(false),
    prazoPretendido: z
      .string()
      .regex(/^\d{4}-\d{2}-\d{2}$/)
      .optional(),
    canal: z.enum(["whatsapp", "email", "telefone", "presencial"]).default("whatsapp"),
    horarioContato: texto.default(""),
    naoContatarAntes: z.string().datetime({ offset: true }).optional(),
    responsavelId: z.string().trim().min(1).max(100),
    proximaAcao: z.string().trim().min(3).max(300),
    prazoAcao: z.string().datetime({ offset: true }),
    consentimentoContato: z.boolean().default(false),
    observacoes: z.string().trim().max(2000).default(""),
    origem: z.enum(["manual", "pdf", "imagem", "texto", "json"]).default("manual"),
    referenciaOrigem: z.string().trim().max(160).default(""),
    captacao: z
      .object({
        codigoImovel: texto.default(""),
        dataCaptacao: z
          .string()
          .regex(/^\d{4}-\d{2}-\d{2}$/)
          .optional(),
        cpf: z.string().trim().max(20).default(""),
        rg: z.string().trim().max(30).default(""),
        estadoCivil: texto.default(""),
        profissao: texto.default(""),
        enderecoProprietario: z.string().trim().max(500).default(""),
        bairroProprietario: texto.default(""),
        referenciaProprietario: texto.default(""),
        conjugeNome: texto.default(""),
        conjugeCpf: z.string().trim().max(20).default(""),
        conjugeRg: z.string().trim().max(30).default(""),
        conjugeProfissao: texto.default(""),
        conjugeTelefone: texto.default(""),
        comprovanteResidencia: z.enum(["pendente", "recebido", "conferido", "nao_aplicavel"]).default("pendente"),
        descricaoImovel: z.string().trim().max(4000).default(""),
        propostaTexto: z.string().trim().max(2000).default(""),
        condominioForma: z.string().trim().max(500).default(""),
        iptuForma: z.string().trim().max(500).default(""),
        proprietarioDeclaraIr: z.enum(["a_confirmar", "sim", "nao"]).default("a_confirmar"),
        autorizaDeclaracaoIr: z.enum(["a_confirmar", "sim", "nao"]).default("a_confirmar"),
        comissaoVendaPct: z.number().min(0).max(100).optional(),
        primeiroAluguelPct: z.number().min(0).max(100).optional(),
        administracaoPct: z.number().min(0).max(100).optional(),
        renovacaoPct: z.number().min(0).max(100).optional(),
        formaPagamento: z
          .array(z.enum(["a_vista", "parcelado", "financiado", "permuta"]))
          .max(4)
          .default([]),
        financeiro: z
          .object({
            banco: texto.default(""),
            agencia: texto.default(""),
            conta: texto.default(""),
            pix: texto.default(""),
          })
          .strict()
          .optional(),
        matricula: z.enum(["pendente", "recebida", "conferida", "nao_aplicavel"]).default("pendente"),
        autorizacao: z.enum(["pendente", "recebida", "conferida"]).default("pendente"),
        chaves: texto.default(""),
        proprietarioNome: texto.default(""),
        proprietarioTelefone: texto.default(""),
        enderecoPrivado: z.string().trim().max(500).default(""),
        energiaUc: texto.default(""),
        samaeUc: texto.default(""),
        situacaoImovel: z.string().trim().max(1000).default(""),
        negociacaoInterna: z.string().trim().max(1000).default(""),
        condominio: valor.optional(),
        iptuAnual: valor.optional(),
        areaTerreno: valor.optional(),
        areaConstruida: valor.optional(),
        iptuResponsavel: z.enum(["a_confirmar", "proprietario", "inquilino"]).default("a_confirmar"),
        pintura: z.string().trim().max(500).default(""),
        captadorId: texto.default(""),
        valorPretendido: valor.optional(),
        encargosConfirmados: z.boolean().default(false),
        possuiConjuge: z.enum(["a_confirmar", "sim", "nao"]).default("a_confirmar"),
        conjugeResidencia: z.string().trim().max(500).default(""),
        bairroImovel: texto.default(""),
        referenciaImovel: texto.default(""),
        cobraPintura: z.enum(["a_confirmar", "sim", "nao"]).default("a_confirmar"),
        condicoesRemuneracao: z.string().trim().max(1000).default(""),
        textoPrivacidade: z.string().trim().max(4000).default(""),
        autorizacaoModeloRevisado: z.boolean().default(false),
        qualificacaoIntermediadora: z.string().trim().max(2000).default(""),
      })
      .strict()
      .optional(),
  })
  .strict()
  .refine((d) => d.orcamentoMin === undefined || d.orcamentoMax === undefined || d.orcamentoMin <= d.orcamentoMax, {
    message: "O mínimo não pode superar o máximo.",
    path: ["orcamentoMin"],
  });
export type DadosFicha = z.infer<typeof fichaClienteSchema>;
export interface FichaCliente {
  id: string;
  empresaId: string;
  pessoaId: string;
  versao: number;
  dados: DadosFicha;
  criadoEm: string;
  atualizadoEm: string;
  autor: string;
}
const TIPO = "ficha_cliente_360",
  HIST = "ficha_cliente_revisao";
export const interacaoFichaSchema = z
  .object({
    chave: z.string().uuid(),
    tipo: z.enum(["ligacao", "conversa", "visita", "email", "anotacao"]),
    direcao: z.enum(["recebido", "realizado", "interno"]),
    resumo: z.string().trim().min(3).max(2000),
    ocorridoEm: z.string().datetime({ offset: true }),
    fichaId: z.string().uuid().optional(),
  })
  .strict();
export interface InteracaoFicha extends z.infer<typeof interacaoFichaSchema> {
  empresaId: string;
  pessoaId: string;
  autor: string;
  registradoEm: string;
}
export class FichasCliente {
  private repo: RepositorioRegistros;
  private agora: () => Date;
  constructor(repo: RepositorioRegistros, agora = () => new Date()) {
    this.repo = repo;
    this.agora = agora;
  }
  async listarEmpresa(t: string, e: string) {
    return this.repo.transacao(t, (tx) => tx.listar<FichaCliente>(TIPO, e));
  }
  async listar(t: string, e: string, p: string) {
    return this.repo.transacao(t, async (tx) =>
      (await tx.listar<FichaCliente>(TIPO, e))
        .filter((f) => f.pessoaId === p)
        .sort((a, b) => b.atualizadoEm.localeCompare(a.atualizadoEm)),
    );
  }
  async historico(t: string, e: string, p: string, id: string) {
    return this.repo.transacao(t, async (tx) =>
      (await tx.listar<FichaCliente>(HIST, e))
        .filter((f) => f.pessoaId === p && f.id === id)
        .sort((a, b) => b.versao - a.versao),
    );
  }
  async interacoes(t: string, e: string, p: string) {
    return this.repo.transacao(t, async (tx) =>
      (await tx.listar<InteracaoFicha>("ficha_cliente_interacao", e))
        .filter((i) => i.pessoaId === p)
        .sort((a, b) => b.ocorridoEm.localeCompare(a.ocorridoEm)),
    );
  }
  async registrarInteracao(
    t: string,
    e: string,
    p: string,
    autor: string,
    dados: z.infer<typeof interacaoFichaSchema>,
  ) {
    const entrada = interacaoFichaSchema.parse(dados);
    if (Date.parse(entrada.ocorridoEm) > this.agora().getTime() + 60000)
      throw new Error("Conversa futura não pode ser registrada como realizada.");
    return this.repo.transacao(t, async (tx) => {
      const antes = await tx.obterRegistro<InteracaoFicha>("ficha_cliente_interacao", entrada.chave);
      if (antes) {
        if (
          antes.empresaId !== e ||
          antes.valor.pessoaId !== p ||
          antes.valor.tipo !== entrada.tipo ||
          antes.valor.resumo !== entrada.resumo ||
          antes.valor.direcao !== entrada.direcao ||
          antes.valor.fichaId !== entrada.fichaId ||
          antes.valor.ocorridoEm !== entrada.ocorridoEm
        )
          throw new Error("Registro já utilizado.");
        return antes.valor;
      }
      const i: InteracaoFicha = {
        ...entrada,
        empresaId: e,
        pessoaId: p,
        autor,
        registradoEm: this.agora().toISOString(),
      };
      await tx.salvar("ficha_cliente_interacao", entrada.chave, e, i);
      return i;
    });
  }
  async salvar(
    t: string,
    e: string,
    p: string,
    autor: string,
    entrada: { chave: string; versao: number; dados: DadosFicha },
  ) {
    const dados = fichaClienteSchema.parse(entrada.dados);
    return this.repo.transacao(t, async (tx) => {
      const existente = await tx.obterRegistro<FichaCliente>(TIPO, entrada.chave);
      const anterior = existente?.valor;
      if (existente && (existente.empresaId !== e || anterior?.pessoaId !== p))
        throw new Error("Identificador utilizado por outra ficha.");
      if ((anterior?.versao ?? 0) !== entrada.versao)
        throw new Error("Ficha alterada por outra pessoa. Atualize antes de salvar.");
      const em = this.agora().toISOString();
      const f: FichaCliente = {
        id: entrada.chave,
        empresaId: e,
        pessoaId: p,
        versao: entrada.versao + 1,
        dados,
        criadoEm: anterior?.criadoEm ?? em,
        atualizadoEm: em,
        autor,
      };
      await tx.salvar(TIPO, f.id, e, f);
      await tx.salvar(HIST, `${f.id}:${f.versao}`, e, f);
      return f;
    });
  }
}
export interface OfertaFicha {
  id: string;
  codigo: string;
  tipo: string;
  cidade: string;
  bairro: string;
  finalidades: string[];
  precoVenda?: number;
  precoAluguel?: number;
  valorCondominio?: number;
  iptuAnual?: number;
  quartos?: number;
  vagas?: number;
  areaConstruida?: number;
  areaTerreno?: number;
  caracteristicas: string[];
  aceitaFinanciamento?: boolean;
  atualizadoEm: string;
}
const normal = (s: string) =>
  s
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .trim()
    .toLowerCase();
export function analisarFicha(d: DadosFicha, ofertas: OfertaFicha[], agora: Date) {
  const perguntas: string[] = [];
  if (!d.cidade.trim()) perguntas.push("Qual cidade procura?");
  if (!d.tipos.length) perguntas.push("Quais tipos de imóvel aceita?");
  if (!["vender", "locar"].includes(d.objetivo) && d.orcamentoMax === undefined)
    perguntas.push(
      d.objetivo === "alugar" ? "Qual o limite mensal incluindo encargos?" : "Qual o limite de orçamento?",
    );
  if (["vender", "locar"].includes(d.objetivo)) {
    if (!d.captacao?.proprietarioNome?.trim()) perguntas.push("Confirmar proprietário e vínculo com o imóvel.");
    if (!d.captacao?.enderecoPrivado?.trim()) perguntas.push("Completar endereço privado do imóvel.");
    if (d.captacao?.valorPretendido === undefined) perguntas.push("Confirmar valor pretendido pelo proprietário.");
    if (d.captacao?.matricula !== "conferida" && d.captacao?.matricula !== "nao_aplicavel")
      perguntas.push("Conferir a documentação do imóvel.");
    if (d.captacao?.autorizacao !== "conferida")
      perguntas.push("Conferir autorização do proprietário antes da divulgação.");
    if (d.objetivo === "locar" && (!d.captacao?.energiaUc?.trim() || !d.captacao?.samaeUc?.trim()))
      perguntas.push("Conferir unidades consumidoras de energia e água.");
  }
  const opcoes: {
    id: string;
    codigo: string;
    bairro: string;
    valorComparado: number;
    motivos: string[];
    atualizadoEm: string;
  }[] = [];
  let pendentes = 0,
    incompativeis = 0;
  const encerrada = ["suspenso", "concluido"].includes(d.etapa),
    captacao = ["vender", "locar"].includes(d.objetivo);
  if (!encerrada && !captacao && !perguntas.length) {
    for (const o of ofertas) {
      if (
        normal(o.cidade) !== normal(d.cidade) ||
        !d.tipos.includes(o.tipo as DadosFicha["tipos"][number]) ||
        !o.finalidades.includes(d.objetivo === "alugar" ? "aluguel" : "venda") ||
        (d.bairros.length && !d.bairros.some((b) => normal(b) === normal(o.bairro)))
      ) {
        incompativeis++;
        continue;
      }
      const idade = agora.getTime() - Date.parse(o.atualizadoEm);
      if (!Number.isFinite(idade) || idade < 0 || idade > 30 * 86400000) {
        pendentes++;
        continue;
      }
      let falta = false,
        nao = false;
      const requisitos: [number | undefined, number | undefined][] = [
        [d.quartosMin, o.quartos],
        [d.vagasMin, o.vagas],
        [d.areaMin, o.areaConstruida],
      ];
      for (const [min, n] of requisitos) {
        if (min === undefined || min === 0) continue;
        if (n === undefined) falta = true;
        else if (n < min) nao = true;
      }
      if (d.necessitaFinanciamento && o.aceitaFinanciamento !== true) {
        if (o.aceitaFinanciamento === undefined) falta = true;
        else nao = true;
      }
      if (d.caracteristicas.some((c) => !o.caracteristicas.some((v) => normal(v) === normal(c)))) falta = true;
      let preco = d.objetivo === "alugar" ? o.precoAluguel : o.precoVenda;
      if (preco === undefined || preco <= 0 || !Number.isFinite(preco)) falta = true;
      if (d.objetivo === "alugar") {
        if (o.valorCondominio === undefined || o.iptuAnual === undefined) falta = true;
        else preco = (preco ?? 0) + o.valorCondominio + o.iptuAnual / 12;
      }
      if (preco !== undefined && (preco > d.orcamentoMax! || (d.orcamentoMin !== undefined && preco < d.orcamentoMin)))
        nao = true;
      if (nao) {
        incompativeis++;
        continue;
      }
      if (falta) {
        pendentes++;
        continue;
      }
      opcoes.push({
        id: o.id,
        codigo: o.codigo,
        bairro: o.bairro,
        valorComparado: Math.round(preco! * 100) / 100,
        motivos: [
          "Atende aos critérios estruturados informados.",
          ...(d.objetivo === "alugar"
            ? ["Valor inclui aluguel, condomínio e IPTU mensal equivalente; conferir outros encargos."]
            : []),
          "Conferir disponibilidade antes de apresentar.",
        ],
        atualizadoEm: o.atualizadoEm,
      });
    }
  }
  opcoes.sort((a, b) => a.valorComparado - b.valorComparado || a.codigo.localeCompare(b.codigo));
  return {
    perguntas,
    opcoes: opcoes.slice(0, 20),
    totalCompativeis: opcoes.length,
    pendentes,
    incompativeis,
    encerrada,
    captacao,
    proximaAcao: encerrada
      ? "Acompanhamento encerrado ou suspenso."
      : captacao
        ? "Conferir captação, documentação, condições e autorização do proprietário."
        : perguntas.length
          ? "Confirmar os critérios pendentes com o cliente."
          : opcoes.length
            ? "Conferir disponibilidade e apresentar as opções adequadas."
            : "Revisar dados pendentes e captar imóveis para esta demanda.",
    acaoVencida: !encerrada && Date.parse(d.prazoAcao) < agora.getTime(),
  };
}
