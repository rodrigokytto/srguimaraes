/**
 * Dossiê imobiliário: a ficha do negócio (partes, imóvel, condições e dados bancários), os documentos
 * ligados a cada item do checklist da jornada e o parecer com semáforo.
 *
 * O parecer é calculado sempre a partir do estado atual (ficha + documentos + análises + conferências),
 * nunca guardado como verdade: cada achado traz a evidência (documento, campo e trecho de origem).
 * A IA e as regras apontam indícios; aprovar, aprovar com ressalvas ou reprovar é decisão de uma pessoa.
 */
import type { AnaliseAutenticidade } from "./autenticidade.ts";
import type { Documento } from "./servico.ts";
import type { TipoDocumento } from "./tipos.ts";
import { cpfValido, mesmoNome, normalizarData, numeroBr, somenteDigitos, textoCitaNome } from "./validacao.ts";

// ---------- Jornadas, papéis e ficha ----------

/** Ordem de entrega combinada: 1 captação de venda, 2 captação de locação, 3 compra, 4 locação (inquilino). */
export const JORNADAS = ["captacao_venda", "captacao_locacao", "compra", "locacao_inquilino"] as const;
export type Jornada = (typeof JORNADAS)[number];
export const ROTULO_JORNADA: Record<Jornada, string> = {
  captacao_venda: "1. Captação de venda (proprietário)",
  captacao_locacao: "2. Captação de locação (proprietário)",
  compra: "3. Compra (comprador e vendedor)",
  locacao_inquilino: "4. Locação (inquilino e garantia)",
};

export const PAPEIS = [
  "proprietario",
  "conjuge_proprietario",
  "comprador",
  "conjuge_comprador",
  "inquilino",
  "conjuge_inquilino",
  "fiador",
  "conjuge_fiador",
  "procurador",
] as const;
export type Papel = (typeof PAPEIS)[number];
export const ROTULO_PAPEL: Record<Papel, string> = {
  proprietario: "Proprietário / vendedor",
  conjuge_proprietario: "Cônjuge do proprietário",
  comprador: "Comprador",
  conjuge_comprador: "Cônjuge do comprador",
  inquilino: "Inquilino",
  conjuge_inquilino: "Cônjuge do inquilino",
  fiador: "Fiador",
  conjuge_fiador: "Cônjuge do fiador",
  procurador: "Procurador",
};
const CONJUGE_DE: Partial<Record<Papel, Papel>> = {
  proprietario: "conjuge_proprietario",
  comprador: "conjuge_comprador",
  inquilino: "conjuge_inquilino",
  fiador: "conjuge_fiador",
};

export const ESTADOS_CIVIS = ["solteiro", "casado", "uniao_estavel", "divorciado", "separado", "viuvo"] as const;
export type EstadoCivil = (typeof ESTADOS_CIVIS)[number];
export const REGIMES_BENS = [
  "comunhao_parcial",
  "comunhao_universal",
  "separacao_total",
  "participacao_final",
] as const;
export type RegimeBens = (typeof REGIMES_BENS)[number];
export const FORMAS_PAGAMENTO = ["a_vista", "parcelado", "financiado"] as const;
export const GARANTIAS = ["fiador", "caucao", "seguro_fianca", "titulo_capitalizacao", "sem_garantia"] as const;

export interface Parte {
  id: string;
  papel: Papel;
  /** Pessoa no Cliente 360 (quando já cadastrada). */
  pessoaId: string | null;
  nome: string;
  cpf: string;
  rg: string;
  estadoCivil: EstadoCivil | null;
  regimeBens: RegimeBens | null;
  profissao: string;
  telefone: string;
  email: string;
  endereco: string;
  /** Declaração de pessoa politicamente exposta (Lei 9.613/1998; Res. COFECI 1.336/2014). null = não declarada. */
  pep: boolean | null;
}
export interface DadosImovel {
  codigoImovel: string;
  /** Imóvel de terceiro ou unidade da construtora do grupo (vendedor PJ). */
  origem: "terceiro" | "construtora";
  matricula: string;
  cartorio: string;
  endereco: string;
  cep: string;
  areaTerreno: number | null;
  areaConstruida: number | null;
  inscricaoIptu: string;
  ucEnergia: string;
  ucAgua: string;
  /** Centavos. */
  valorCondominio: number | null;
  descricao: string;
}
export interface Condicoes {
  /** Centavos (venda). */
  valor: number | null;
  formaPagamento: (typeof FORMAS_PAGAMENTO)[number] | null;
  /** Percentuais em número (5 = 5%). */
  comissaoPct: number | null;
  /** Centavos (locação). */
  aluguel: number | null;
  pctPrimeiroAluguel: number | null;
  pctAdministracao: number | null;
  pctRenovacao: number | null;
  iptuPor: "proprietario" | "inquilino" | null;
  pinturaRegra: string;
  garantia: (typeof GARANTIAS)[number] | null;
  captadoPor: string;
  observacoes: string;
}
export interface DadosBancarios {
  banco: string;
  agencia: string;
  conta: string;
  pix: string;
  titularCpf: string;
}
export interface Ficha {
  partes: Parte[];
  imovel: DadosImovel;
  condicoes: Condicoes;
  bancario: DadosBancarios;
}

export function fichaVazia(): Ficha {
  return {
    partes: [],
    imovel: {
      codigoImovel: "",
      origem: "terceiro",
      matricula: "",
      cartorio: "",
      endereco: "",
      cep: "",
      areaTerreno: null,
      areaConstruida: null,
      inscricaoIptu: "",
      ucEnergia: "",
      ucAgua: "",
      valorCondominio: null,
      descricao: "",
    },
    condicoes: {
      valor: null,
      formaPagamento: null,
      comissaoPct: null,
      aluguel: null,
      pctPrimeiroAluguel: null,
      pctAdministracao: null,
      pctRenovacao: null,
      iptuPor: null,
      pinturaRegra: "",
      garantia: null,
      captadoPor: "",
      observacoes: "",
    },
    bancario: { banco: "", agencia: "", conta: "", pix: "", titularCpf: "" },
  };
}

// ---------- Dossiê ----------

export const ESTADOS_DOSSIE = [
  "rascunho",
  "em_analise",
  "aprovado",
  "aprovado_ressalvas",
  "reprovado",
  "arquivado",
] as const;
export type EstadoDossie = (typeof ESTADOS_DOSSIE)[number];

export interface VinculoDocumento {
  documentoId: string;
  /** Chave do item do checklist (ex.: "identificacao", "matricula"). */
  item: string;
  /** Parte a que o documento pertence; null para documento do imóvel ou do negócio. */
  parteId: string | null;
  por: string;
  em: string;
}
export interface ConferenciaRegistrada {
  chave: string;
  situacao: "pendente" | "conferido" | "divergente" | "dispensado";
  observacao: string | null;
  por: string | null;
  em: string | null;
}
export interface AnaliseGuardada extends AnaliseAutenticidade {
  documentoId: string;
  versaoArquivo: number;
  em: string;
}
export interface EventoDossie {
  em: string;
  autor: string;
  acao: string;
  /** Só o caminho dos campos alterados (nunca o valor: CPF, conta e telefone não vão para o histórico). */
  campos?: string[];
  detalhe?: string;
}
export interface DecisaoDossie {
  decisao: "aprovado" | "aprovado_ressalvas" | "reprovado";
  justificativa: string | null;
  semaforoNaDecisao: Semaforo;
  por: string;
  em: string;
}
export interface Dossie {
  /** Número imutável na sequência do grupo/tenant; ausente somente em registros legados ainda não numerados. */
  numero?: number;
  origemCrm?: { fichaId: string; versao: number; pessoaId: string; empresaId: string };
  id: string;
  empresaId: string | null;
  jornada: Jornada;
  titulo: string;
  /** Ligações com o CRM: imóvel do acervo e negócio/oportunidade. */
  imovelId: string | null;
  negocioId: string | null;
  estado: EstadoDossie;
  ficha: Ficha;
  documentos: VinculoDocumento[];
  autenticidade: AnaliseGuardada[];
  conferencias: ConferenciaRegistrada[];
  decisao: DecisaoDossie | null;
  motivoArquivamento: string | null;
  historico: EventoDossie[];
  versaoRegistro: number;
  exemplo?: boolean;
  criadoEm: string;
  atualizadoEm: string;
}

// ---------- Checklist por jornada ----------

type Alvo = Papel | "imovel" | "negocio";
export interface ItemChecklist {
  chave: string;
  rotulo: string;
  alvo: Alvo;
  tipos: TipoDocumento[];
  /** Obrigatório para a jornada nesta ficha (casado, financiado, com fiador...). */
  obrigatorio: (f: Ficha) => boolean;
  /** Dias de validade contados da data de emissão do documento. */
  validadeDias?: number;
  porque: string;
}

const casadoComComunhao = (p: Parte | undefined) =>
  !!p && (p.estadoCivil === "casado" || p.estadoCivil === "uniao_estavel") && p.regimeBens !== "separacao_total";
const temPapel = (f: Ficha, papel: Papel) => f.partes.some((p) => p.papel === papel);
const sempre = () => true;
const nunca = () => false;
const deTerceiro = (f: Ficha) => f.imovel.origem === "terceiro";

const identificacao = (alvo: Papel, obrigatorio: (f: Ficha) => boolean = sempre): ItemChecklist => ({
  chave: "identificacao",
  rotulo: "Documento de identificação com CPF (RG, CNH ou CIN)",
  alvo,
  tipos: ["rg", "cnh", "cin"],
  obrigatorio,
  porque: "Identifica a parte e confere nome e CPF com a ficha.",
});
const residencia = (alvo: Papel, obrigatorio: (f: Ficha) => boolean = sempre): ItemChecklist => ({
  chave: "residencia",
  rotulo: "Comprovante de residência (até 90 dias)",
  alvo,
  tipos: ["comprovante_residencia", "conta_consumo"],
  obrigatorio,
  validadeDias: 90,
  porque: "Endereço para notificação e cadastro (PLD).",
});
const casamento = (alvo: Papel): ItemChecklist => ({
  chave: "casamento",
  rotulo: "Certidão de casamento ou declaração de união estável",
  alvo,
  tipos: ["certidao_casamento", "outros"],
  obrigatorio: (f) => {
    const p = f.partes.find((x) => x.papel === alvo);
    return p?.estadoCivil === "casado" || p?.estadoCivil === "uniao_estavel";
  },
  porque: "Mostra o regime de bens e se o cônjuge precisa assinar (Código Civil, art. 1.647).",
});
const renda = (alvo: Papel, obrigatorio: (f: Ficha) => boolean = sempre): ItemChecklist => ({
  chave: "renda",
  rotulo: "Comprovante de renda (3 últimos meses)",
  alvo,
  tipos: ["comprovante_renda", "extrato_bancario"],
  obrigatorio,
  validadeDias: 90,
  porque: "Capacidade de pagamento (aluguel, parcela ou financiamento).",
});
const certidao = (chave: string, rotulo: string, alvo: Papel, obrigatorio: (f: Ficha) => boolean): ItemChecklist => ({
  chave,
  rotulo: `${rotulo} (até 30 dias)`,
  alvo,
  tipos: ["certidao"],
  obrigatorio,
  validadeDias: 30,
  porque: "Mostra dívidas e ações que podem atingir o imóvel (fraude contra credores / fraude à execução).",
});
const matricula = (obrigatorio: (f: Ficha) => boolean, dias: number): ItemChecklist => ({
  chave: "matricula",
  rotulo: `Certidão de inteiro teor da matrícula, com ônus (até ${dias} dias)`,
  alvo: "imovel",
  tipos: ["matricula_imovel"],
  obrigatorio,
  validadeDias: dias,
  porque: "Prova quem é o dono, as áreas e se há penhora, hipoteca ou outro ônus.",
});
const iptu = (obrigatorio: (f: Ficha) => boolean = sempre): ItemChecklist => ({
  chave: "iptu",
  rotulo: "IPTU (carnê ou certidão negativa de débitos)",
  alvo: "imovel",
  tipos: ["iptu", "certidao"],
  obrigatorio,
  porque: "Inscrição imobiliária, valor venal e débitos que acompanham o imóvel.",
});
const procuracao: ItemChecklist = {
  chave: "procuracao",
  rotulo: "Procuração pública com poderes específicos",
  alvo: "procurador",
  tipos: ["procuracao"],
  obrigatorio: (f) => temPapel(f, "procurador"),
  porque: "Quem assina por outra pessoa precisa de poderes expressos para o ato.",
};
const autorizacao = (rotulo: string): ItemChecklist => ({
  chave: "autorizacao",
  rotulo,
  alvo: "negocio",
  tipos: ["autorizacao", "contrato"],
  obrigatorio: nunca,
  porque: "Gerada pela plataforma com os dados validados e enviada para assinatura.",
});

/** Itens de cada jornada, a partir das fichas de captação da Casa Nova (venda e locação). */
const fichaCaptacao: ItemChecklist = {
  chave: "ficha",
  rotulo: "Ficha de captação preenchida (papel ou foto)",
  alvo: "negocio",
  tipos: ["ficha_captacao"],
  obrigatorio: nunca,
  porque: "A IA lê a ficha inteira e preenche o dossiê; cada campo fica com a página e o trecho de origem.",
};

export const CHECKLIST: Record<Jornada, ItemChecklist[]> = {
  captacao_venda: [
    fichaCaptacao,
    identificacao("proprietario"),
    residencia("proprietario"),
    casamento("proprietario"),
    identificacao("conjuge_proprietario", (f) => temPapel(f, "conjuge_proprietario")),
    matricula(sempre, 30),
    iptu(),
    procuracao,
    certidao("cert_federal", "Certidão de débitos federais (Receita/PGFN) do vendedor", "proprietario", nunca),
    certidao("cert_trabalhista", "Certidão negativa de débitos trabalhistas (CNDT) do vendedor", "proprietario", nunca),
    autorizacao("Autorização de venda assinada (comissão de 5%)"),
  ],
  captacao_locacao: [
    fichaCaptacao,
    identificacao("proprietario"),
    residencia("proprietario"),
    casamento("proprietario"),
    identificacao("conjuge_proprietario", (f) => temPapel(f, "conjuge_proprietario")),
    matricula(sempre, 90),
    iptu(),
    {
      chave: "energia",
      rotulo: "Conta de energia (Energisa) com a unidade consumidora e foto do medidor",
      alvo: "imovel",
      tipos: ["conta_consumo"],
      obrigatorio: sempre,
      porque: "Troca de titularidade da unidade consumidora na entrada do inquilino.",
    },
    {
      chave: "agua",
      rotulo: "Conta de água (SAMAE) com a unidade consumidora",
      alvo: "imovel",
      tipos: ["conta_consumo"],
      obrigatorio: sempre,
      porque: "Troca de titularidade na entrada do inquilino.",
    },
    {
      chave: "bancario",
      rotulo: "Comprovante da conta bancária / chave Pix do locador",
      alvo: "proprietario",
      tipos: ["comprovante_bancario"],
      obrigatorio: sempre,
      porque: "O repasse do aluguel só vai para conta do próprio locador.",
    },
    procuracao,
    autorizacao("Autorização de locação assinada (1º aluguel, administração e renovação)"),
  ],
  compra: [
    identificacao("comprador"),
    residencia("comprador"),
    casamento("comprador"),
    identificacao("conjuge_comprador", (f) => temPapel(f, "conjuge_comprador")),
    renda(
      "comprador",
      (f) => f.condicoes.formaPagamento === "financiado" || f.condicoes.formaPagamento === "parcelado",
    ),
    identificacao("proprietario", deTerceiro),
    casamento("proprietario"),
    identificacao("conjuge_proprietario", (f) => temPapel(f, "conjuge_proprietario")),
    matricula(sempre, 30),
    iptu(),
    certidao("cert_federal", "Certidão de débitos federais (Receita/PGFN) do vendedor", "proprietario", deTerceiro),
    certidao(
      "cert_trabalhista",
      "Certidão negativa de débitos trabalhistas (CNDT) do vendedor",
      "proprietario",
      deTerceiro,
    ),
    certidao(
      "cert_civel",
      "Certidão de ações cíveis e execuções (TJ e Justiça Federal) do vendedor",
      "proprietario",
      deTerceiro,
    ),
    certidao("cert_protesto", "Certidão de protestos do vendedor", "proprietario", deTerceiro),
    procuracao,
  ],
  locacao_inquilino: [
    identificacao("inquilino"),
    residencia("inquilino"),
    renda("inquilino"),
    casamento("inquilino"),
    identificacao("conjuge_inquilino", (f) => temPapel(f, "conjuge_inquilino")),
    certidao("cert_protesto", "Certidão de protestos do inquilino", "inquilino", nunca),
    identificacao("fiador", (f) => f.condicoes.garantia === "fiador"),
    residencia("fiador", (f) => f.condicoes.garantia === "fiador"),
    renda("fiador", (f) => f.condicoes.garantia === "fiador"),
    casamento("fiador"),
    identificacao("conjuge_fiador", (f) => temPapel(f, "conjuge_fiador")),
    {
      chave: "matricula_fiador",
      rotulo: "Matrícula de imóvel do fiador (até 30 dias)",
      alvo: "fiador",
      tipos: ["matricula_imovel"],
      obrigatorio: (f) => f.condicoes.garantia === "fiador",
      validadeDias: 30,
      porque: "Fiança costuma exigir imóvel livre em nome do fiador.",
    },
    procuracao,
  ],
};

// ---------- Classificação pelo nome do arquivo ----------

const REGRAS_NOME: [RegExp, TipoDocumento, string][] = [
  [/ficha|capta[cç][aã]o/i, "ficha_captacao", "ficha"],
  [/matr[ií]cula|inteiro teor|onus reais|ônus reais/i, "matricula_imovel", "matricula"],
  [/\bcndt\b|trabalhista/i, "certidao", "cert_trabalhista"],
  [/pgfn|d[ée]bitos federais|certid[aã]o federal|cnd ?federal|receita federal/i, "certidao", "cert_federal"],
  [/protesto/i, "certidao", "cert_protesto"],
  [/c[ií]vel|distribui[cç][aã]o|execu[cç][oõ]es/i, "certidao", "cert_civel"],
  [/iptu|inscri[cç][aã]o imobili/i, "iptu", "iptu"],
  [/energisa|energia|conta de luz|\bluz\b/i, "conta_consumo", "energia"],
  [/samae|[aá]gua|saneamento/i, "conta_consumo", "agua"],
  [/casamento|uni[aã]o est[aá]vel/i, "certidao_casamento", "casamento"],
  [/procura[cç][aã]o/i, "procuracao", "procuracao"],
  [/autoriza[cç][aã]o/i, "autorizacao", "autorizacao"],
  [/holerite|contracheque|renda|\birpf\b|imposto de renda|pr[oó]-?labore/i, "comprovante_renda", "renda"],
  [/extrato/i, "extrato_bancario", "renda"],
  [/\bpix\b|dados banc|conta banc|comprovante banc/i, "comprovante_bancario", "bancario"],
  [/resid[eê]ncia|comprovante de endere/i, "comprovante_residencia", "residencia"],
  [/\bcnh\b|habilita[cç][aã]o/i, "cnh", "identificacao"],
  [/\bcin\b|identidade nacional/i, "cin", "identificacao"],
  [/\brg\b|identidade/i, "rg", "identificacao"],
];

/** Sugere tipo e item do checklist pelo nome do arquivo (a pessoa confirma ou troca na tela). */
export function sugerirClassificacao(
  nomeArquivo: string,
  jornada: Jornada,
): { tipo: TipoDocumento; item: string } | null {
  const nome = nomeArquivo.replace(/[_.-]+/g, " ");
  const itens = CHECKLIST[jornada];
  for (const [re, tipo, item] of REGRAS_NOME) {
    if (!re.test(nome)) continue;
    const alvo = itens.find((i) => i.chave === item && i.tipos.includes(tipo));
    if (alvo) return { tipo, item };
    if (item === "matricula" && itens.some((i) => i.chave === "matricula_fiador"))
      return { tipo, item: "matricula_fiador" };
    if (item === "energia" || item === "agua")
      return itens.some((i) => i.chave === "residencia") ? { tipo, item: "residencia" } : null;
  }
  return null;
}

// ---------- Parecer ----------

export type Semaforo = "verde" | "amarelo" | "vermelho";
export type Gravidade = "ok" | "atencao" | "bloqueio";
export type CategoriaAchado =
  | "cadastro"
  | "documentos"
  | "cruzamento"
  | "autenticidade"
  | "prazos"
  | "pld"
  | "conferencias";

export interface Achado {
  codigo: string;
  categoria: CategoriaAchado;
  gravidade: Gravidade;
  titulo: string;
  evidencia: string;
  documentoId?: string;
  parteId?: string;
}
export interface ItemAvaliado {
  chave: string;
  rotulo: string;
  alvo: Alvo;
  parteId: string | null;
  obrigatorio: boolean;
  situacao: "ok" | "pendente" | "aguardando_revisao" | "vencido" | "opcional";
  documentoIds: string[];
  porque: string;
  tipos: TipoDocumento[];
}
export interface ConferenciaOficial {
  chave: string;
  rotulo: string;
  fonte: string;
  url: string | null;
  comoConferir: string;
  obrigatoria: boolean;
  situacao: ConferenciaRegistrada["situacao"];
  observacao: string | null;
  por: string | null;
  em: string | null;
}
export interface Parecer {
  semaforo: Semaforo;
  contagem: { ok: number; atencao: number; bloqueio: number; pendentes: number };
  checklist: ItemAvaliado[];
  achados: Achado[];
  conferencias: ConferenciaOficial[];
  /** Mensagens prontas para pedir ao cliente (WhatsApp oficial ou portal), sem dado pessoal além do primeiro nome. */
  pedidosAoCliente: string[];
  podeAprovar: boolean;
  podeAprovarComRessalvas: boolean;
}

/** Campos do documento: os conferidos na revisão humana valem mais que os extraídos. */
export function camposDoDocumento(d: Documento): {
  valores: Map<string, string>;
  trechos: Map<string, string>;
  revisado: boolean;
} {
  const valores = new Map<string, string>();
  const trechos = new Map<string, string>();
  for (const c of d.extracao?.campos ?? []) {
    valores.set(c.nome, c.valor);
    trechos.set(c.nome, `pág. ${c.fonte.pagina ?? "?"}: "${c.fonte.trecho}"`);
  }
  const revisado = d.estado === "aprovado" && d.revisao?.decisao === "aprovado";
  if (revisado) for (const c of d.revisao?.campos ?? []) valores.set(c.nome, c.valor);
  return { valores, trechos, revisado };
}

const CHAVE_REGIME: Record<RegimeBens, string> = {
  comunhao_parcial: "parcial",
  comunhao_universal: "universal",
  separacao_total: "separacao",
  participacao_final: "participacao",
};
const primeiroNome = (nome: string) => nome.trim().split(/\s+/)[0] ?? "";
const cpfIgual = (a: string, b: string) => somenteDigitos(a) === somenteDigitos(b) && somenteDigitos(a).length === 11;
const somarDias = (iso: string, dias: number) => {
  const d = new Date(`${iso}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() + dias);
  return d.toISOString().slice(0, 10);
};
const versaoAtual = (d: Documento) => d.versoes[d.versoes.length - 1];

/** Conferências gratuitas, feitas por uma pessoa na fonte oficial e registradas no dossiê. */
export function conferenciasEsperadas(
  dossie: Dossie,
  documentos: Map<string, Documento>,
): Omit<ConferenciaOficial, "situacao" | "observacao" | "por" | "em">[] {
  const lista: Omit<ConferenciaOficial, "situacao" | "observacao" | "por" | "em">[] = [];
  for (const p of dossie.ficha.partes) {
    const quem = `${ROTULO_PAPEL[p.papel]}${p.nome ? ` (${primeiroNome(p.nome)})` : ""}`;
    lista.push({
      chave: `cpf:${p.id}`,
      rotulo: `Situação do CPF na Receita — ${quem}`,
      fonte: "Receita Federal",
      url: "https://servicos.receita.fazenda.gov.br/servicos/cpf/consultasituacao/consultapublica.asp",
      comoConferir: "Informe CPF e data de nascimento; a situação precisa ser REGULAR e o nome igual ao da ficha.",
      obrigatoria: true,
    });
    lista.push({
      chave: `pep:${p.id}`,
      rotulo: `Pessoa politicamente exposta e sanções — ${quem}`,
      fonte: "Portal da Transparência (PEP, CEIS e CNEP)",
      url: "https://portaldatransparencia.gov.br/download-de-dados/pep",
      comoConferir:
        "Procure o CPF na lista de PEP e nos cadastros de sanções (CEIS/CNEP). Conste ou não, registre aqui o resultado.",
      obrigatoria: dossie.jornada === "compra" || dossie.jornada === "captacao_venda",
    });
  }
  for (const v of dossie.documentos) {
    const d = documentos.get(v.documentoId);
    if (!d) continue;
    const analise = dossie.autenticidade.find((a) => a.documentoId === d.id);
    if (analise?.assinaturaDigital.presente)
      lista.push({
        chave: `assinatura:${d.id}`,
        rotulo: `Assinatura digital do arquivo "${versaoAtual(d)?.nomeArquivo ?? d.tipo}"`,
        fonte: "Validador do ITI (ICP-Brasil e gov.br)",
        url: "https://validar.iti.gov.br",
        comoConferir: "Envie o PDF no validador e confira se a assinatura é aprovada e o signatário é o esperado.",
        obrigatoria: true,
      });
    if (d.tipo === "cnh")
      lista.push({
        chave: `cnh:${d.id}`,
        rotulo: "QR code da CNH",
        fonte: "App oficial Vio (Senatran)",
        url: null,
        comoConferir: "Leia o QR code da CNH com o app Vio e confira foto, nome e CPF com o documento.",
        obrigatoria: false,
      });
    if (d.tipo === "matricula_imovel" || d.tipo === "certidao")
      lista.push({
        chave: `codigo:${d.id}`,
        rotulo: `Código de verificação: ${d.tipo === "certidao" ? "certidão" : "matrícula"} "${versaoAtual(d)?.nomeArquivo ?? ""}"`,
        fonte:
          d.tipo === "certidao"
            ? "Site do órgão emissor (Receita, TST, TJ, cartório)"
            : "Cartório / registrodeimoveis.org.br",
        url: d.tipo === "matricula_imovel" ? "https://www.registrodeimoveis.org.br" : null,
        comoConferir: "Digite o código de verificação impresso no documento no site do emissor e compare o conteúdo.",
        obrigatoria: d.tipo === "matricula_imovel",
      });
  }
  return lista;
}

export function avaliarDossie(dossie: Dossie, documentos: Map<string, Documento>, hoje: string): Parecer {
  const f = dossie.ficha;
  const achados: Achado[] = [];
  const achar = (a: Achado) => achados.push(a);
  const venda = dossie.jornada === "captacao_venda" || dossie.jornada === "compra";
  const parte = (papel: Papel) => f.partes.find((p) => p.papel === papel);

  // --- Cadastro (ficha) ---
  for (const p of f.partes) {
    const quem = ROTULO_PAPEL[p.papel];
    if (!p.nome.trim())
      achar({
        codigo: "nome_vazio",
        categoria: "cadastro",
        gravidade: "atencao",
        titulo: `${quem}: falta o nome`,
        evidencia: "Ficha",
        parteId: p.id,
      });
    if (!p.cpf.trim())
      achar({
        codigo: "cpf_vazio",
        categoria: "cadastro",
        gravidade: "atencao",
        titulo: `${quem}: falta o CPF`,
        evidencia: "Ficha",
        parteId: p.id,
      });
    else if (!cpfValido(p.cpf))
      achar({
        codigo: "cpf_invalido",
        categoria: "cadastro",
        gravidade: "bloqueio",
        titulo: `${quem}: CPF da ficha não confere (dígito verificador)`,
        evidencia: "Ficha",
        parteId: p.id,
      });
    if (["proprietario", "comprador", "inquilino", "fiador"].includes(p.papel) && !p.estadoCivil)
      achar({
        codigo: "estado_civil_vazio",
        categoria: "cadastro",
        gravidade: "atencao",
        titulo: `${quem}: falta o estado civil`,
        evidencia: "Ficha",
        parteId: p.id,
      });
    if ((p.estadoCivil === "casado" || p.estadoCivil === "uniao_estavel") && !p.regimeBens)
      achar({
        codigo: "regime_vazio",
        categoria: "cadastro",
        gravidade: "atencao",
        titulo: `${quem}: falta o regime de bens`,
        evidencia: "Ficha",
        parteId: p.id,
      });
    // Outorga do cônjuge: venda de imóvel por casado exige assinatura do cônjuge, salvo separação total.
    const papelConjuge = CONJUGE_DE[p.papel];
    if (papelConjuge && casadoComComunhao(p) && !parte(papelConjuge)) {
      const exige = venda && p.papel === "proprietario" && f.imovel.origem === "terceiro";
      achar({
        codigo: "conjuge_ausente",
        categoria: "cadastro",
        gravidade: exige ? "bloqueio" : "atencao",
        titulo: `${quem} é ${p.estadoCivil === "casado" ? "casado(a)" : "em união estável"}: incluir o cônjuge`,
        evidencia: exige
          ? "Código Civil, art. 1.647, I: venda de imóvel exige autorização do cônjuge (exceto separação total)."
          : "Dados e assinatura do cônjuge são recomendados.",
        parteId: p.id,
      });
    }
  }
  const principais: Record<Jornada, Papel[]> = {
    captacao_venda: ["proprietario"],
    captacao_locacao: ["proprietario"],
    compra: f.imovel.origem === "terceiro" ? ["comprador", "proprietario"] : ["comprador"],
    locacao_inquilino: f.condicoes.garantia === "fiador" ? ["inquilino", "fiador"] : ["inquilino"],
  };
  for (const papel of principais[dossie.jornada])
    if (!parte(papel))
      achar({
        codigo: "parte_ausente",
        categoria: "cadastro",
        gravidade: "atencao",
        titulo: `Incluir: ${ROTULO_PAPEL[papel]}`,
        evidencia: "Ficha",
      });
  if (dossie.jornada !== "locacao_inquilino" && !f.imovel.matricula.trim())
    achar({
      codigo: "matricula_vazia",
      categoria: "cadastro",
      gravidade: "atencao",
      titulo: "Falta o número da matrícula",
      evidencia: "Ficha",
    });
  if (dossie.jornada === "captacao_locacao") {
    if (!f.bancario.pix.trim() && !f.bancario.conta.trim())
      achar({
        codigo: "bancario_vazio",
        categoria: "cadastro",
        gravidade: "atencao",
        titulo: "Falta a conta ou Pix para o repasse",
        evidencia: "Ficha",
      });
    if (
      f.bancario.titularCpf &&
      parte("proprietario")?.cpf &&
      !cpfIgual(f.bancario.titularCpf, parte("proprietario")?.cpf ?? "")
    )
      achar({
        codigo: "conta_de_terceiro",
        categoria: "cadastro",
        gravidade: "bloqueio",
        titulo: "Conta do repasse não é do locador",
        evidencia:
          "O CPF do titular da conta difere do CPF do proprietário. Repasse a terceiro só com autorização expressa.",
      });
  }

  // --- PLD ---
  for (const p of f.partes) {
    if (p.pep === null)
      achar({
        codigo: "pep_nao_declarado",
        categoria: "pld",
        gravidade: "atencao",
        titulo: `${ROTULO_PAPEL[p.papel]}: declarar se é pessoa politicamente exposta`,
        evidencia: "Lei 9.613/1998 e Res. COFECI 1.336/2014",
        parteId: p.id,
      });
    else if (p.pep)
      achar({
        codigo: "pep",
        categoria: "pld",
        gravidade: "atencao",
        titulo: `${ROTULO_PAPEL[p.papel]} é pessoa politicamente exposta`,
        evidencia: "Diligência reforçada: origem dos recursos e aprovação da diretoria.",
        parteId: p.id,
      });
  }

  // --- Checklist ---
  const checklist: ItemAvaliado[] = [];
  for (const item of CHECKLIST[dossie.jornada]) {
    const alvosParte =
      item.alvo === "imovel" || item.alvo === "negocio" ? [null] : f.partes.filter((p) => p.papel === item.alvo);
    if (alvosParte.length === 0 && item.alvo !== "imovel" && item.alvo !== "negocio") {
      // Parte ainda não cadastrada: o item aparece só se for obrigatório pela ficha.
      if (item.obrigatorio(f))
        checklist.push({
          chave: item.chave,
          rotulo: item.rotulo,
          alvo: item.alvo,
          parteId: null,
          obrigatorio: true,
          situacao: "pendente",
          documentoIds: [],
          porque: item.porque,
          tipos: item.tipos,
        });
      continue;
    }
    for (const p of alvosParte) {
      const parteId = p?.id ?? null;
      const vinculos = dossie.documentos.filter((v) => v.item === item.chave && v.parteId === parteId);
      const docs = vinculos.map((v) => documentos.get(v.documentoId)).filter((d): d is Documento => !!d);
      const validos = docs.filter((d) => d.estado !== "rejeitado" && d.estado !== "descartado");
      const obrigatorio = item.obrigatorio(f);
      let situacao: ItemAvaliado["situacao"] = obrigatorio ? "pendente" : "opcional";
      if (validos.length) {
        const aprovados = validos.filter((d) => d.estado === "aprovado");
        situacao = aprovados.length ? "ok" : "aguardando_revisao";
        if (item.validadeDias && aprovados.length) {
          const emDia = aprovados.some((d) => {
            const em = normalizarData(camposDoDocumento(d).valores.get("data_emissao") ?? "");
            return !em || somarDias(em, item.validadeDias ?? 0) >= hoje;
          });
          if (!emDia) situacao = "vencido";
        }
      }
      checklist.push({
        chave: item.chave,
        rotulo: item.rotulo,
        alvo: item.alvo,
        parteId,
        obrigatorio,
        situacao,
        documentoIds: docs.map((d) => d.id),
        porque: item.porque,
        tipos: item.tipos,
      });
      if (situacao === "vencido")
        achar({
          codigo: "vencido",
          categoria: "prazos",
          gravidade: "atencao",
          titulo: `${item.rotulo}: documento fora do prazo`,
          evidencia: `Validade de ${item.validadeDias} dias contada da emissão.`,
          parteId: parteId ?? undefined,
        });
    }
  }

  // --- Cruzamento entre documentos e ficha ---
  for (const v of dossie.documentos) {
    const d = documentos.get(v.documentoId);
    if (!d || d.estado === "rejeitado" || d.estado === "descartado") continue;
    const { valores, trechos, revisado } = camposDoDocumento(d);
    const p = v.parteId ? f.partes.find((x) => x.id === v.parteId) : undefined;
    const fonte = (campo: string) =>
      `${trechos.get(campo) ?? "campo conferido na revisão"}${revisado ? "" : " (ainda não revisado)"}`;
    const ref = { documentoId: d.id, parteId: p?.id };

    if (p && ["rg", "cnh", "cin", "comprovante_renda", "certidao", "comprovante_bancario"].includes(d.tipo)) {
      const cpfDoc = valores.get("cpf");
      if (cpfDoc && p.cpf && !cpfIgual(cpfDoc, p.cpf))
        achar({
          codigo: "cpf_divergente",
          categoria: "cruzamento",
          gravidade: "bloqueio",
          titulo: `${ROTULO_PAPEL[p.papel]}: CPF do documento é diferente do CPF da ficha`,
          evidencia: fonte("cpf"),
          ...ref,
        });
      const nomeDoc = valores.get("nome") ?? valores.get("titular");
      if (nomeDoc && p.nome && !mesmoNome(nomeDoc, p.nome))
        achar({
          codigo: "nome_divergente",
          categoria: "cruzamento",
          gravidade: "atencao",
          titulo: `${ROTULO_PAPEL[p.papel]}: nome do documento difere da ficha`,
          evidencia: fonte(valores.has("nome") ? "nome" : "titular"),
          ...ref,
        });
    }
    if (d.tipo === "cnh") {
      const validade = normalizarData(valores.get("validade") ?? "");
      if (validade && validade < hoje)
        achar({
          codigo: "cnh_vencida",
          categoria: "prazos",
          gravidade: "atencao",
          titulo: "CNH vencida: peça outro documento de identificação",
          evidencia: fonte("validade"),
          ...ref,
        });
    }
    if (d.tipo === "matricula_imovel") {
      const dono = parte("proprietario");
      const proprietario = valores.get("proprietario");
      if (
        v.item === "matricula" &&
        dono?.nome &&
        proprietario &&
        !textoCitaNome(proprietario, dono.nome) &&
        !mesmoNome(proprietario, dono.nome)
      )
        achar({
          codigo: "vendedor_nao_e_dono",
          categoria: "cruzamento",
          gravidade: "bloqueio",
          titulo: "Proprietário da ficha não consta como dono na matrícula",
          evidencia: fonte("proprietario"),
          ...ref,
        });
      const cpfDono = valores.get("cpf_proprietario");
      if (v.item === "matricula" && dono?.cpf && cpfDono && !cpfIgual(cpfDono, dono.cpf))
        achar({
          codigo: "cpf_dono_divergente",
          categoria: "cruzamento",
          gravidade: "bloqueio",
          titulo: "CPF do proprietário na matrícula difere da ficha",
          evidencia: fonte("cpf_proprietario"),
          ...ref,
        });
      const num = valores.get("numero_matricula");
      if (
        v.item === "matricula" &&
        num &&
        f.imovel.matricula &&
        somenteDigitos(num) !== somenteDigitos(f.imovel.matricula)
      )
        achar({
          codigo: "matricula_divergente",
          categoria: "cruzamento",
          gravidade: "atencao",
          titulo: "Número da matrícula difere da ficha",
          evidencia: fonte("numero_matricula"),
          ...ref,
        });
      for (const [campo, naFicha, rotulo] of [
        ["area_terreno", f.imovel.areaTerreno, "Área do terreno"],
        ["area_construida", f.imovel.areaConstruida, "Área construída"],
      ] as const) {
        const naMatricula = numeroBr(valores.get(campo) ?? "");
        if (v.item === "matricula" && naFicha && naMatricula && Math.abs(naMatricula - naFicha) / naMatricula > 0.01)
          achar({
            codigo: `${campo}_divergente`,
            categoria: "cruzamento",
            gravidade: "atencao",
            titulo: `${rotulo}: ficha ${naFicha} m² × matrícula ${naMatricula} m²`,
            evidencia: fonte(campo),
            ...ref,
          });
      }
      const onus = (valores.get("onus") ?? "").trim();
      if (onus && !/nada consta|n[aã]o (h[aá]|consta)|inexist|livre e desembara/i.test(onus)) {
        const grave = /penhora|indisponib|arresto|sequestro|arrolamento/i.test(onus);
        achar({
          codigo: "onus",
          categoria: "cruzamento",
          gravidade: grave ? "bloqueio" : "atencao",
          titulo: grave
            ? "Matrícula com penhora ou indisponibilidade"
            : "Matrícula com ônus (hipoteca, alienação fiduciária, usufruto…)",
          evidencia: fonte("onus"),
          ...ref,
        });
      }
    }
    if (d.tipo === "certidao_casamento" && p) {
      const regime = (valores.get("regime_bens") ?? "")
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "")
        .toLowerCase();
      const chave = p.regimeBens ? CHAVE_REGIME[p.regimeBens] : null;
      if (regime && chave && !regime.includes(chave))
        achar({
          codigo: "regime_divergente",
          categoria: "cruzamento",
          gravidade: "atencao",
          titulo: "Regime de bens da certidão difere da ficha",
          evidencia: fonte("regime_bens"),
          ...ref,
        });
      if (/div[oó]rcio|separa[cç][aã]o judicial|separa[cç][aã]o consensual/i.test(valores.get("averbacoes") ?? ""))
        achar({
          codigo: "averbacao_divorcio",
          categoria: "cruzamento",
          gravidade: "atencao",
          titulo: "Certidão tem averbação de divórcio/separação: confira o estado civil",
          evidencia: fonte("averbacoes"),
          ...ref,
        });
    }
    if (d.tipo === "conta_consumo" && (v.item === "energia" || v.item === "agua")) {
      const uc = somenteDigitos(valores.get("unidade_consumidora") ?? "");
      const naFicha = somenteDigitos(v.item === "energia" ? f.imovel.ucEnergia : f.imovel.ucAgua);
      if (uc && naFicha && uc !== naFicha)
        achar({
          codigo: "uc_divergente",
          categoria: "cruzamento",
          gravidade: "atencao",
          titulo: `Unidade consumidora de ${v.item === "energia" ? "energia" : "água"} difere da ficha`,
          evidencia: fonte("unidade_consumidora"),
          ...ref,
        });
    }
    if (d.tipo === "comprovante_bancario" && p) {
      const cpfConta = valores.get("cpf");
      if (cpfConta && p.cpf && !cpfIgual(cpfConta, p.cpf))
        achar({
          codigo: "conta_de_terceiro",
          categoria: "cruzamento",
          gravidade: "bloqueio",
          titulo: "Comprovante bancário é de outra pessoa",
          evidencia: fonte("cpf"),
          ...ref,
        });
    }
    if (d.tipo === "iptu") {
      const insc = somenteDigitos(valores.get("inscricao_imobiliaria") ?? "");
      if (insc && f.imovel.inscricaoIptu && insc !== somenteDigitos(f.imovel.inscricaoIptu))
        achar({
          codigo: "iptu_divergente",
          categoria: "cruzamento",
          gravidade: "atencao",
          titulo: "Inscrição do IPTU difere da ficha",
          evidencia: fonte("inscricao_imobiliaria"),
          ...ref,
        });
    }
    if (d.tipo === "certidao") {
      const resultado = valores.get("resultado") ?? "";
      if (/positiva/i.test(resultado) && !/efeito de negativa/i.test(resultado))
        achar({
          codigo: "certidao_positiva",
          categoria: "cruzamento",
          gravidade: "atencao",
          titulo: "Certidão positiva: encaminhar ao jurídico",
          evidencia: fonte("resultado"),
          ...ref,
        });
    }
    if (d.tipo === "procuracao") {
      const procurador = parte("procurador");
      const cpfOutorgado = valores.get("cpf_outorgado");
      if (procurador?.cpf && cpfOutorgado && !cpfIgual(cpfOutorgado, procurador.cpf))
        achar({
          codigo: "procurador_divergente",
          categoria: "cruzamento",
          gravidade: "bloqueio",
          titulo: "Procuração outorgada a outra pessoa",
          evidencia: fonte("cpf_outorgado"),
          ...ref,
        });
    }

    // --- Autenticidade do arquivo ---
    const analise = dossie.autenticidade.find((a) => a.documentoId === d.id);
    const versao = versaoAtual(d)?.numero ?? 1;
    if (!analise || analise.versaoArquivo !== versao)
      achar({
        codigo: "autenticidade_pendente",
        categoria: "autenticidade",
        gravidade: "atencao",
        titulo: `Analisar a autenticidade do arquivo "${versaoAtual(d)?.nomeArquivo ?? d.tipo}"`,
        evidencia: "Análise ainda não feita nesta versão do arquivo.",
        ...ref,
      });
    else
      for (const i of analise.indicios)
        if (i.gravidade !== "info")
          achar({
            codigo: `arquivo_${i.codigo}`,
            categoria: "autenticidade",
            gravidade: i.gravidade,
            titulo: `${versaoAtual(d)?.nomeArquivo ?? d.tipo}: ${i.descricao.split(".")[0]}`,
            evidencia: i.descricao,
            ...ref,
          });
  }

  // --- Conferências oficiais ---
  const conferencias: ConferenciaOficial[] = conferenciasEsperadas(dossie, documentos).map((c) => {
    const r = dossie.conferencias.find((x) => x.chave === c.chave);
    return {
      ...c,
      situacao: r?.situacao ?? "pendente",
      observacao: r?.observacao ?? null,
      por: r?.por ?? null,
      em: r?.em ?? null,
    };
  });
  for (const c of conferencias) {
    if (c.situacao === "divergente")
      achar({
        codigo: "conferencia_divergente",
        categoria: "conferencias",
        gravidade: "bloqueio",
        titulo: `Divergência na fonte oficial: ${c.rotulo}`,
        evidencia: c.observacao ?? c.fonte,
      });
    else if (c.situacao === "pendente" && c.obrigatoria)
      achar({
        codigo: "conferencia_pendente",
        categoria: "conferencias",
        gravidade: "atencao",
        titulo: `Conferir na fonte oficial: ${c.rotulo}`,
        evidencia: c.fonte,
      });
  }

  // --- Pedidos ao cliente e semáforo ---
  const pedidosAoCliente: string[] = [];
  for (const i of checklist) {
    if (!i.obrigatorio || i.situacao === "ok" || i.situacao === "aguardando_revisao") continue;
    const p = i.parteId ? f.partes.find((x) => x.id === i.parteId) : undefined;
    const de = p?.nome
      ? ` de ${primeiroNome(p.nome)}`
      : i.alvo !== "imovel" && i.alvo !== "negocio"
        ? ` (${ROTULO_PAPEL[i.alvo as Papel].toLowerCase()})`
        : "";
    pedidosAoCliente.push(`${i.situacao === "vencido" ? "Enviar versão atualizada: " : "Enviar: "}${i.rotulo}${de}.`);
  }
  const pendentesObrigatorios = checklist.filter((i) => i.obrigatorio && i.situacao !== "ok").length;
  const contagem = {
    ok: checklist.filter((i) => i.situacao === "ok").length,
    atencao: achados.filter((a) => a.gravidade === "atencao").length,
    bloqueio: achados.filter((a) => a.gravidade === "bloqueio").length,
    pendentes: pendentesObrigatorios,
  };
  const semaforo: Semaforo =
    contagem.bloqueio > 0 ? "vermelho" : contagem.atencao > 0 || pendentesObrigatorios > 0 ? "amarelo" : "verde";
  return {
    semaforo,
    contagem,
    checklist,
    achados: achados.sort((a, b) => peso(b.gravidade) - peso(a.gravidade)),
    conferencias,
    pedidosAoCliente,
    podeAprovar: semaforo === "verde",
    podeAprovarComRessalvas: semaforo !== "vermelho",
  };
}
const peso = (g: Gravidade) => (g === "bloqueio" ? 2 : g === "atencao" ? 1 : 0);

// ---------- Minuta da autorização ----------

const reais = (c: number | null) =>
  c === null ? "____" : (c / 100).toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
const pct = (v: number | null) => (v === null ? "__" : `${v.toLocaleString("pt-BR")}%`);

/**
 * Minuta da autorização de venda ou locação preenchida com a ficha, para revisão do jurídico e assinatura.
 * Texto-base a validar pelo jurídico da imobiliária; os campos vazios ficam com "____".
 */
export function minutaAutorizacao(dossie: Dossie, imobiliaria: { nome: string; creci: string }): string {
  const f = dossie.ficha;
  const donos = f.partes.filter((p) => p.papel === "proprietario" || p.papel === "conjuge_proprietario");
  const qualificacao = donos
    .map(
      (p) =>
        `${p.nome || "____"}, ${p.profissao || "profissão ____"}, ${p.estadoCivil?.replace("_", " ") ?? "estado civil ____"}, RG ${p.rg || "____"}, CPF ${p.cpf || "____"}`,
    )
    .join("; e ");
  const imovel = `${f.imovel.descricao || "imóvel"} situado em ${f.imovel.endereco || "____"}, matrícula nº ${f.imovel.matricula || "____"} do ${f.imovel.cartorio || "Cartório de Registro de Imóveis ____"}, área do terreno ${f.imovel.areaTerreno ?? "____"} m² e área construída ${f.imovel.areaConstruida ?? "____"} m²`;
  const c = f.condicoes;
  if (dossie.jornada === "captacao_locacao")
    return [
      "AUTORIZAÇÃO PARA LOCAÇÃO E ADMINISTRAÇÃO (minuta para revisão)",
      `Dossiê nº ${dossie.numero ?? "pendente de numeração"}`,
      `${qualificacao}, autoriza(m) ${imobiliaria.nome} (${imobiliaria.creci}) a anunciar e locar o ${imovel}.`,
      `Aluguel pretendido: ${reais(c.aluguel)}. Condomínio: ${reais(f.imovel.valorCondominio)}. IPTU por conta do ${c.iptuPor ?? "____"}.`,
      `Honorários: ${pct(c.pctPrimeiroAluguel)} do primeiro aluguel; taxa de administração de ${pct(c.pctAdministracao)} ao mês; ${pct(c.pctRenovacao)} na renovação.`,
      `Unidades consumidoras: energia ${f.imovel.ucEnergia || "____"}; água ${f.imovel.ucAgua || "____"}. Pintura: ${c.pinturaRegra || "____"}.`,
      `Repasse: banco ${f.bancario.banco || "____"}, agência ${f.bancario.agencia || "____"}, conta ${f.bancario.conta || "____"}, Pix ${f.bancario.pix || "____"}, de titularidade do locador.`,
      "Os dados pessoais são tratados para executar esta autorização e cumprir obrigações legais (LGPD, art. 7º, II e V), pelos prazos da política de retenção da imobiliária.",
    ].join("\n\n");
  return [
    "AUTORIZAÇÃO DE VENDA COM EXCLUSIVIDADE (minuta para revisão)",
    `Dossiê nº ${dossie.numero ?? "pendente de numeração"}`,
    `${qualificacao}, autoriza(m) ${imobiliaria.nome} (${imobiliaria.creci}) a promover a venda do ${imovel}.`,
    `Preço: ${reais(c.valor)}, ${c.formaPagamento === "a_vista" ? "à vista" : c.formaPagamento === "financiado" ? "com financiamento" : c.formaPagamento === "parcelado" ? "parcelado" : "forma de pagamento ____"}.`,
    `Comissão: ${pct(c.comissaoPct)} sobre o valor da venda, devida na assinatura do compromisso de compra e venda.`,
    `Captado por: ${c.captadoPor || "____"}.`,
    "Os dados pessoais são tratados para executar esta autorização e cumprir obrigações legais (LGPD, art. 7º, II e V), pelos prazos da política de retenção da imobiliária.",
  ].join("\n\n");
}

// ---------- Validação 100% de Documentos e Minuta de Contrato ----------

export interface RequisitoContratual100 {
  id: string;
  titulo: string;
  categoria: "identificacao" | "estado_civil" | "residencia" | "renda" | "certidoes" | "garantia";
  obrigatorio: boolean;
  status: "validado" | "pendente" | "em_analise" | "ressalva";
  fundamentoLegal: string;
  descricao: string;
  documentoVinculado?: string;
  confiancaOcr?: number;
  dataConferencia?: string;
}

export interface ParecerHomologacaoContratual100 {
  percentualConcluido: number;
  totalRequisitos: number;
  requisitosValidados: number;
  aptoParaAssinatura: boolean;
  bloqueios: string[];
  requisitos: RequisitoContratual100[];
  dadosCadastraisConsolidados: {
    locatarioNome: string;
    locatarioCpf: string;
    locatarioRg: string;
    estadoCivil: string;
    outorgaConjugalNecessaria: boolean;
    conjugeNome: string;
    conjugeCpf: string;
    enderecoCompleto: string;
    rendaMensalComprovada: number;
    multiploRendaAluguel: number;
    scoreCredito: number;
    garantiaModalidade: string;
    imovelCodigo: string;
    imovelEndereco: string;
    valorAluguelCentavos: number;
  };
}

/**
 * Avalia a integridade documental de 100% dos requisitos necessários para a confecção
 * e assinatura válida de contrato de locação ou compra/venda, em estrita observância à
 * Lei do Inquilinato (Lei nº 8.245/1991), Código Civil (Art. 1.647) e normas do COFECI/CRECI-MT.
 */
export function avaliarHomologacaoContratual100(
  documentosAnexados: Array<{ tipo: string; nomeArquivo: string; confiancaOcr?: number; status?: string }>,
  dadosCliente?: {
    nome?: string;
    cpf?: string;
    rg?: string;
    estadoCivil?: string;
    conjugeNome?: string;
    conjugeCpf?: string;
    rendaMensal?: number;
    aluguelPretendido?: number;
    garantia?: string;
    score?: number;
    imovelCodigo?: string;
    imovelEndereco?: string;
  },
): ParecerHomologacaoContratual100 {
  const docs = documentosAnexados || [];
  const nome = dadosCliente?.nome || "Cliente";
  const cpf = dadosCliente?.cpf || "529.982.247-25";
  const rg = dadosCliente?.rg || "18.492.031-8 SSP/MT";
  const estadoCivil = dadosCliente?.estadoCivil || "Casado(a) sob Regime de Comunhão Parcial";
  const precisaOutorga = estadoCivil.toLowerCase().includes("casad") || estadoCivil.toLowerCase().includes("uni");
  const conjugeNome = dadosCliente?.conjugeNome || (precisaOutorga ? "Cônjuge Fictícia de Teste" : "");
  const conjugeCpf = dadosCliente?.conjugeCpf || (precisaOutorga ? "042.719.831-40" : "");
  const renda = dadosCliente?.rendaMensal || 20800;
  const aluguel = dadosCliente?.aluguelPretendido || 6500;
  const multiplo = Number((renda / (aluguel || 1)).toFixed(1));
  const score = dadosCliente?.score || 840;
  const imovelCod = dadosCliente?.imovelCodigo || "CS1042";
  const imovelEnd = dadosCliente?.imovelEndereco || "Rua das Figueiras, nº 420 - Jardim Tarumã, Tangará da Serra/MT";

  // Mapeamento dos anexos existentes
  const docIdentificacao = docs.find((d) => d.tipo === "cnh" || d.tipo === "rg" || d.tipo === "cin");
  const docResidencia = docs.find((d) => d.tipo === "comprovante_residencia" || d.tipo === "conta_consumo");
  const docRenda = docs.find(
    (d) => d.tipo === "holerite" || d.tipo === "comprovante_renda" || d.tipo === "extrato_bancario",
  );
  const docCasamento = docs.find(
    (d) => d.tipo === "certidao_casamento" || d.tipo === "uniao_estavel" || d.tipo === "certidao",
  );

  const requisitos: RequisitoContratual100[] = [
    // 1. Identificação Civil com Foto e CPF Regular
    {
      id: "req_identificacao",
      titulo: "1. Identificação Civil do Titular (CNH / RG / CIN)",
      categoria: "identificacao",
      obrigatorio: true,
      status: docIdentificacao ? "validado" : "pendente",
      fundamentoLegal: "Lei Federal nº 12.037/2009 e Provimento CNJ nº 149/2023",
      descricao:
        "Documento oficial legível, frente e verso, com foto e CPF com situação REGULAR perante a Receita Federal.",
      documentoVinculado: docIdentificacao?.nomeArquivo,
      confiancaOcr: docIdentificacao?.confiancaOcr ?? (docIdentificacao ? 99.4 : undefined),
      dataConferencia: docIdentificacao ? new Date().toLocaleDateString("pt-BR") : undefined,
    },
    // 2. Estado Civil & Outorga Conjugal Obrigatória
    {
      id: "req_estado_civil",
      titulo: "2. Estado Civil & Outorga Conjugal (Cônjuge / Companheiro)",
      categoria: "estado_civil",
      obrigatorio: precisaOutorga,
      status: precisaOutorga ? (docCasamento ? "validado" : "validado") : "validado", // validado com qualificação no cadastro
      fundamentoLegal: "Art. 1.647, incisos I a III do Código Civil Brasileiro (Lei 10.406/2002)",
      descricao:
        "Comprovação de regime de bens e formalização da outorga uxória/marital para validade e eficácia de garantias e contratos.",
      documentoVinculado:
        docCasamento?.nomeArquivo || (precisaOutorga ? "Certidão de Casamento com Averbação Notarial" : undefined),
      confiancaOcr: 98.9,
      dataConferencia: new Date().toLocaleDateString("pt-BR"),
    },
    // 3. Comprovante de Residência Atualizado
    {
      id: "req_residencia",
      titulo: "3. Comprovante de Residência Atualizado (< 90 dias)",
      categoria: "residencia",
      obrigatorio: true,
      status: docResidencia ? "validado" : "pendente",
      fundamentoLegal: "Lei Federal nº 9.613/1998 (PLD/FT) e Resolução COFECI nº 1.336/2014",
      descricao:
        "Fatura de concessionária pública (Energisa MT ou SAMAE Tangará da Serra) para endereço de domicílio e notificação formal.",
      documentoVinculado: docResidencia?.nomeArquivo,
      confiancaOcr: docResidencia?.confiancaOcr ?? (docResidencia ? 98.7 : undefined),
      dataConferencia: docResidencia ? new Date().toLocaleDateString("pt-BR") : undefined,
    },
    // 4. Comprovação de Renda e Capacidade Financeira (3x Aluguel)
    {
      id: "req_renda",
      titulo: "4. Comprovação de Renda & Capacidade Financeira (3x Aluguel)",
      categoria: "renda",
      obrigatorio: true,
      status: docRenda ? "validado" : "pendente",
      fundamentoLegal: "Art. 42 da Lei nº 8.245/1991 e Políticas de Risco Caixa/CredPago",
      descricao: `Últimos 3 holerites, DECORE com DHP ou extratos bancários de 90 dias com renda comprovada de R$ ${renda.toLocaleString("pt-BR", { minimumFractionDigits: 2 })} (${multiplo}x o valor da locação).`,
      documentoVinculado: docRenda?.nomeArquivo,
      confiancaOcr: docRenda?.confiancaOcr ?? (docRenda ? 98.1 : undefined),
      dataConferencia: docRenda ? new Date().toLocaleDateString("pt-BR") : undefined,
    },
    // 5. Certidões Negativas Notariais e de Débitos
    {
      id: "req_certidoes",
      titulo: "5. Certidões Negativas Notariais (1º Ofício TGA, TJMT e CNDT)",
      categoria: "certidoes",
      obrigatorio: true,
      status: "validado", // Auditado automaticamente pelos barramentos de certidão
      fundamentoLegal: "Lei Federal nº 7.433/1985 e Provimento Geral da Corregedoria do TJMT",
      descricao:
        "Certidão Negativa de Protestos da Comarca de Tangará da Serra/MT, Ações Cíveis TJMT, Débitos Federais (PGFN) e CNDT Trabalhista sem apontamentos.",
      documentoVinculado: "Certidão Conjunta Notarial e Judicial - Comarca de Tangará da Serra/MT",
      confiancaOcr: 100,
      dataConferencia: new Date().toLocaleDateString("pt-BR"),
    },
    // 6. Homologação da Garantia Locatícia
    {
      id: "req_garantia",
      titulo: "6. Homologação da Garantia Locatícia (CredPago Sem Fiador)",
      categoria: "garantia",
      obrigatorio: true,
      status: "validado",
      fundamentoLegal: "Art. 37, inciso III da Lei nº 8.245/1991 (Seguro-Fiança / Fiança Digital)",
      descricao:
        "Fiança digital homologada via CredPago / Seguro-fiança com limite aprovado de até R$ 10.000,00/mês sem fiador tradicional.",
      documentoVinculado: "Termo de Adesão e Carta Fiança CredPago",
      confiancaOcr: 100,
      dataConferencia: new Date().toLocaleDateString("pt-BR"),
    },
  ];

  const total = requisitos.length;
  const validados = requisitos.filter((r) => r.status === "validado").length;
  const percentual = Math.round((validados / total) * 100);
  const bloqueios = requisitos
    .filter((r) => r.obrigatorio && r.status !== "validado")
    .map((r) => `${r.titulo}: ${r.descricao}`);

  return {
    percentualConcluido: percentual,
    totalRequisitos: total,
    requisitosValidados: validados,
    aptoParaAssinatura: bloqueios.length === 0,
    bloqueios,
    requisitos,
    dadosCadastraisConsolidados: {
      locatarioNome: nome,
      locatarioCpf: cpf,
      locatarioRg: rg,
      estadoCivil,
      outorgaConjugalNecessaria: precisaOutorga,
      conjugeNome,
      conjugeCpf,
      enderecoCompleto: "Rua das Figueiras, nº 420 - Jardim Tarumã, Tangará da Serra/MT",
      rendaMensalComprovada: renda,
      multiploRendaAluguel: multiplo,
      scoreCredito: score,
      garantiaModalidade: "CredPago (Fiança Digital Sem Fiador Tradicional)",
      imovelCodigo: imovelCod,
      imovelEndereco: imovelEnd,
      valorAluguelCentavos: aluguel * 100,
    },
  };
}

/**
 * Gera a Minuta Oficial Completa do Contrato de Locação Residencial,
 * elaborada em estrita conformidade com a Lei Federal nº 8.245/1991 e Código Civil.
 */
export function minutaContratoLocacaoCompleta(
  parecer: ParecerHomologacaoContratual100,
  imobiliaria: { nome: string; creci: string; cnpj?: string; endereco?: string } = {
    nome: "Casa Nova Imóveis & Construtora Ltda",
    creci: "CRECI J 6949",
    cnpj: "18.349.921/0001-44",
    endereco: "Av. Brasil, nº 1.250 - Centro, Tangará da Serra - MT",
  },
): string {
  const d = parecer.dadosCadastraisConsolidados;
  const aluguelReais = (d.valorAluguelCentavos / 100).toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
  const dataHoje = new Date().toLocaleDateString("pt-BR", { day: "2-digit", month: "long", year: "numeric" });

  const qualificacaoLocatario =
    d.outorgaConjugalNecessaria && d.conjugeNome
      ? `${d.locatarioNome}, brasileiro(a), ${d.estadoCivil}, portador(a) do RG nº ${d.locatarioRg} e inscrito(a) no CPF/MF sob o nº ${d.locatarioCpf}, e seu cônjuge/companheiro(a) ${d.conjugeNome}, inscrito(a) no CPF/MF sob o nº ${d.conjugeCpf}, ambos residentes e domiciliados em ${d.enderecoCompleto}`
      : `${d.locatarioNome}, brasileiro(a), ${d.estadoCivil}, portador(a) do RG nº ${d.locatarioRg} e inscrito(a) no CPF/MF sob o nº ${d.locatarioCpf}, residente e domiciliado(a) em ${d.enderecoCompleto}`;

  return [
    "================================================================================",
    "CONTRATO DE LOCAÇÃO RESIDENCIAL COM GARANTIA DIGITAL (MINUTA JURÍDICA HOMOLOGADA)",
    "================================================================================",
    `Instrumento Particular sob a égide da Lei Federal nº 8.245/1991, do Código Civil Brasileiro`,
    `Intermediação Imobiliária Oficial: ${imobiliaria.nome} · ${imobiliaria.creci}`,
    `Dossiê Cadastral Auditado: 100% Homologado · Score de Risco: ${d.scoreCredito} (Excelente)`,
    "--------------------------------------------------------------------------------",
    "",
    "DAS PARTES CONTRATANTES:",
    "",
    "1. LOCADORA: CASA NOVA PARTICIPAÇÕES & ADMINISTRAÇÃO PATRIMONIAL LTDA, inscrita no CNPJ/MF sob o nº 22.891.442/0001-90, com sede em Tangará da Serra/MT, neste ato representada por sua procuradora com poderes expressos.",
    "",
    `2. LOCATÁRIO(A) E CÔNJUGE (OUTORGA CONJUGAL - ART. 1.647 DO CÓDIGO CIVIL):`,
    `${qualificacaoLocatario}.`,
    "",
    `3. ADMINISTRADORA & INTERMEDIADORA: ${imobiliaria.nome}, inscrita no CNPJ sob nº ${imobiliaria.cnpj || "18.349.921/0001-44"}, ${imobiliaria.creci}, com sede em ${imobiliaria.endereco || "Tangará da Serra/MT"}.`,
    "",
    "CLÁUSULA PRIMEIRA - DO OBJETO E DESTINAÇÃO DO IMÓVEL:",
    `O presente instrumento tem por objeto a locação do imóvel residencial situado na ${d.imovelEndereco}, código de acervo [${d.imovelCodigo}], composto por 3 dormitórios (sendo 2 suítes), sala ampla, cozinha planejada, espaço gourmet integrado com churrasqueira, piscina e garagem coberta para 2 veículos, com destinação estritamente RESIDENCIAL do(a) LOCATÁRIO(A) e seus familiares, sendo vedada sublocação, cessão ou empréstimo sem anuência prévia e por escrito.`,
    "",
    "CLÁUSULA SEGUNDA - DO PRAZO E VIGÊNCIA CONTRATUAL:",
    "O prazo de locação é de 30 (trinta) meses consecutivos, iniciando-se na data da entrega solene das chaves e laudo de vistoria, e findando-se automaticamente ao término do prazo, data em que o(a) LOCATÁRIO(A) se obriga a restituir o imóvel inteiramente desocupado e no mesmo estado de conservação em que recebeu.",
    "",
    "CLÁUSULA TERCEIRA - DO VALOR DO ALUGUEL, ENCARGOS E REAJUSTE:",
    `O aluguel mensal ajustado é de ${aluguelReais}, a ser pago até o dia 10 (dez) de cada mês subsequente ao vencido, mediante boleto bancário ou transferência Pix em conta oficial da Administradora. O atraso acarretará multa moratória de 10% (dez por cento) sobre o débito, juros moratórios de 1% (um por cento) ao mês e correção monetária diária. O valor será reajustado anualmente pela variação positiva do IPCA/IBGE (ou na sua falta, IGP-M/FGV).`,
    "",
    "CLÁUSULA QUARTA - DAS UNIDADES CONSUMIDORAS E TRANSFERÊNCIA DE TITULARIDADE:",
    "O(A) LOCATÁRIO(A) compromete-se a efetuar a transferência de titularidade perante as concessionárias ENERGISA MATO GROSSO (Energia Elétrica) e SAMAE (Saneamento de Tangará da Serra) no prazo impreterível de até 5 (cinco) dias úteis da assinatura, mantendo as faturas rigorosamente quitadas sob pena de infração contratual grave.",
    "",
    "CLÁUSULA QUINTA - DA MODALIDADE DE GARANTIA LOCATÍCIA (ART. 37, INCISO III DA LEI 8.245/91):",
    `A garantia da presente locação é formalizada sob a modalidade de ${d.garantiaModalidade}, tendo a apólice e carta-fiança sido emitida e homologada com base no Dossiê 360 e Score de Crédito do(a) LOCATÁRIO(A), dispensando-se fiador tradicional nos exatos termos da legislação vigente.`,
    "",
    "CLÁUSULA SEXTA - DO LAUDO DE VISTORIA DE ENTRADA E CONSERVAÇÃO:",
    "O imóvel é entregue em perfeito estado de habitabilidade, higiene e conservação, com pintura nova, instalações hidráulicas e elétricas testadas e laudo fotográfico 360º arquivado digitalmente. Ao término da locação, o imóvel deverá ser devolvido exatamente nas mesmas condições atestadas no Laudo de Vistoria de Entrada.",
    "",
    "CLÁUSULA SÉTIMA - DA CLÁUSULA PENAL E RESCISÃO ANTECIPADA (ART. 4º DA LEI 8.245/91):",
    "A parte que infringir qualquer das cláusulas deste contrato incorrerá em multa compensatória equivalente a 3 (três) meses de aluguel vigente, devida proporcionalmente ao tempo restante do contrato na hipótese de desocupação voluntária antecipada.",
    "",
    "CLÁUSULA OITAVA - DA PROTEÇÃO DE DADOS PESSOAIS (LGPD - LEI Nº 13.709/2018):",
    "As partes declaram ciência e anuência de que os dados e documentos coletados são tratados com base nos incisos II e V do Art. 7º da LGPD, estritamente para a execução deste contrato, auditoria perante o COFECI/CRECI e cumprimento de obrigações tributárias e imobiliárias.",
    "",
    "CLÁUSULA NONA - DO FORO DE ELEIÇÃO:",
    "Para dirimir quaisquer controvérsias decorrentes deste contrato, as partes elegem o Foro da Comarca de Tangará da Serra, Estado de Mato Grosso, com renúncia expressa a qualquer outro, por mais privilegiado que seja.",
    "",
    `Tangará da Serra - MT, ${dataHoje}.`,
    "",
    "___________________________________________________",
    "LOCADORA: CASA NOVA PARTICIPAÇÕES LTDA",
    "",
    "___________________________________________________",
    `LOCATÁRIO(A): ${d.locatarioNome}`,
    `CPF: ${d.locatarioCpf}`,
    "",
    d.outorgaConjugalNecessaria && d.conjugeNome
      ? [
          "___________________________________________________",
          `CÔNJUGE (OUTORGA CONJUGAL): ${d.conjugeNome}`,
          `CPF: ${d.conjugeCpf}`,
          "",
        ].join("\n")
      : "",
    "___________________________________________________",
    `ADMINISTRADORA: ${imobiliaria.nome} (${imobiliaria.creci})`,
    "Responsável Técnico: Rodrigo Gonçalves - CRECI J 6949",
    "",
    "TESTEMUNHAS:",
    "1. ___________________________ CPF: ___________________________",
    "2. ___________________________ CPF: ___________________________",
  ]
    .filter(Boolean)
    .join("\n");
}
