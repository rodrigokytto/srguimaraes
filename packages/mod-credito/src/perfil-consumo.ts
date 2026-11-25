/**
 * Perfil de consumo pelo Open Finance, para atendimento e oferta: finalidade própria (`perfil_consumo`),
 * separada da análise de crédito (`open_finance`). A pessoa autoriza no app do banco (receptora, ex.: Pluggy)
 * e dá consentimento específico no Cliente 360; pode revogar os dois a qualquer momento.
 *
 * - Guarda só agregados por grupo comercial e percentuais: nunca transação, descrição, estabelecimento, valor
 *   individual ou conta.
 * - Fora do perfil por serem dados sensíveis ou fora da finalidade: saúde (inclui farmácia e óptica), plano de
 *   saúde, doações (podem revelar religião), apostas, pensão alimentícia, empréstimos, juros, tarifas, tributos,
 *   transferências e investimentos. Não entram nem somados em "outros".
 * - Sem consentimento vigente, o perfil guardado é apagado na próxima leitura.
 */
import type { RepositorioRegistros } from "@plataforma/db";
import type { ClienteOpenFinance, DadosOpenFinance, ServicoConexoesOpenFinance, TransacaoOf } from "./open-finance.ts";

export type GrupoConsumo =
  | "aluguel"
  | "contas_casa"
  | "casa_decoracao"
  | "mercado"
  | "alimentacao_fora"
  | "transporte"
  | "compras"
  | "pets"
  | "lazer"
  | "assinaturas"
  | "educacao"
  | "viagens"
  | "telecom"
  | "seguros"
  | "outros";

export const ROTULOS_CONSUMO: Record<GrupoConsumo, string> = {
  aluguel: "Aluguel",
  contas_casa: "Contas da casa (água, luz, gás, IPTU)",
  casa_decoracao: "Casa e decoração",
  mercado: "Mercado",
  alimentacao_fora: "Restaurantes e delivery",
  transporte: "Transporte e veículo",
  compras: "Compras (roupas, eletrônicos, livros)",
  pets: "Pets",
  lazer: "Lazer, ingressos e academia",
  assinaturas: "Streaming e jogos",
  educacao: "Educação",
  viagens: "Viagens",
  telecom: "Internet, celular e TV",
  seguros: "Seguros (vida, casa, veículo)",
  outros: "Outros gastos sem categoria",
};

const norm = (s: string) =>
  s
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .toLowerCase()
    .trim();

/**
 * Categorias da Pluggy (nome em inglês, como vem em `transaction.category`) → grupo comercial.
 * Referência: docs.pluggy.ai/docs/transaction-categories. Nome fora da lista e fora de EXCLUIDAS = "outros".
 */
const MAPA: Record<string, GrupoConsumo> = {};
const grupo = (g: GrupoConsumo, ...nomes: string[]) => {
  for (const n of nomes) MAPA[norm(n)] = g;
};
grupo("aluguel", "Rent");
grupo("contas_casa", "Housing", "Utilities", "Water", "Electricity", "Gas", "Urban land and building tax");
grupo("casa_decoracao", "Houseware");
grupo("mercado", "Groceries");
grupo("alimentacao_fora", "Food and drinks", "Eating out", "Food delivery");
grupo(
  "transporte",
  "Transportation",
  "Taxi and ride-hailing",
  "Public transportation",
  "Car rental",
  "Bicycle",
  "Automotive",
  "Gas stations",
  "Parking",
  "Tolls and in-vehicle payment",
  "Vehicle ownership taxes and fees",
  "Vehicle maintenance",
  "Traffic tickets",
);
grupo(
  "compras",
  "Shopping",
  "Online shopping",
  "Electronics",
  "Clothing",
  "Kids and toys",
  "Bookstore",
  "Sports goods",
  "Office Supplies",
);
grupo("pets", "Pet supplies and vet");
grupo(
  "lazer",
  "Leisure",
  "Tickets",
  "Stadiums and arenas",
  "Landmarks and museums",
  "Cinema, theater and concerts",
  "Wellness and fitness",
  "Gyms and fitness centers",
  "Sports practice",
  "Wellness",
);
grupo("assinaturas", "Digital services", "Gaming", "Video streaming", "Music streaming");
grupo("educacao", "Education", "Online Courses", "University", "School", "Kindergarten");
grupo("viagens", "Travel", "Airport and airlines", "Accommodation", "Mileage programs", "Bus tickets");
grupo("telecom", "Telecommunications", "Internet", "Mobile", "TV");
grupo("seguros", "Insurance", "Life insurance", "Home Insurance", "Vehicle insurance");

/** Nunca entram no perfil (sensíveis ou fora da finalidade). Comparação exata após normalizar. */
export const CATEGORIAS_EXCLUIDAS = [
  // Saúde (LGPD art. 11) — inclui óptica: a receita fica isolada na ótica.
  "Healthcare",
  "Dentist",
  "Pharmacy",
  "Optometry",
  "Hospital clinics and labs",
  "Health insurance",
  // Podem revelar religião ou convicção.
  "Donations",
  // Apostas.
  "Gambling",
  "Lottery",
  "Online bet",
  // Obrigações legais.
  "Legal obligations",
  "Alimony",
  "Blocked balances",
  // Fora da finalidade (crédito, finanças, impostos e movimentação entre contas).
  "Loans and Financing",
  "Late payment and overdraft costs",
  "Interests charged",
  "Loans",
  "Financing",
  "Real estate financing",
  "Vehicle Financing",
  "Student loan",
  "Investments",
  "Automatic investment",
  "Fixed income",
  "Mutual funds",
  "Variable income",
  "Margin",
  "Proceeds interests and dividends",
  "Pension",
  "Taxes",
  "Income taxes",
  "Taxes on investments",
  "Tax on financial operations",
  "Bank fees",
  "Account fees",
  "Wire transfer fees and ATM fees",
  "Credit card fees",
  "Transfers",
  "Credit card payment",
  "Same person transfer",
  "Cashback",
].map(norm);
const EXCLUIDAS = new Set(CATEGORIAS_EXCLUIDAS);

/** Transferências e afins chegam com prefixo ("Transfer - PIX", "Same person transfer - TED"). */
function excluida(categoria: string) {
  const c = norm(categoria);
  return (
    EXCLUIDAS.has(c) ||
    c.startsWith("transfer -") ||
    c.startsWith("same person transfer") ||
    c.startsWith("third-party transfers")
  );
}

export function grupoDaCategoria(categoria: string | null): GrupoConsumo | null {
  if (!categoria?.trim()) return "outros";
  if (excluida(categoria)) return null;
  return MAPA[norm(categoria)] ?? "outros";
}

export interface PerfilConsumo {
  meses: number;
  /** Gasto mensal médio só com as categorias que entram no perfil. */
  gastoMensalCentavos: number;
  grupos: { grupo: GrupoConsumo; rotulo: string; mensalCentavos: number; percentual: number; meses: number }[];
  /** Aluguel médio por mês (0 = não paga aluguel pela conta conectada). */
  aluguelMensalCentavos: number;
  leitura: string[];
  instituicoes: string[];
}

const reais = (centavos: number) =>
  (centavos / 100).toLocaleString("pt-BR", { style: "currency", currency: "BRL", maximumFractionDigits: 0 });

/** Perfil agregado (função pura): só saídas, agrupadas; meses com gasto contam a recorrência do grupo. */
export function perfilConsumo(d: Pick<DadosOpenFinance, "transacoes" | "instituicoes">, meses = 3): PerfilConsumo {
  const m = Math.max(1, meses);
  const somas = new Map<GrupoConsumo, { total: number; meses: Set<string> }>();
  for (const t of d.transacoes as TransacaoOf[]) {
    if (t.valorCentavos >= 0) continue;
    const g = grupoDaCategoria(t.categoria);
    if (!g) continue;
    const s = somas.get(g) ?? { total: 0, meses: new Set<string>() };
    s.total += -t.valorCentavos;
    s.meses.add(t.data.slice(0, 7));
    somas.set(g, s);
  }
  const total = [...somas.values()].reduce((a, s) => a + s.total, 0);
  const grupos = [...somas.entries()]
    .map(([g, s]) => ({
      grupo: g,
      rotulo: ROTULOS_CONSUMO[g],
      mensalCentavos: Math.round(s.total / m),
      percentual: total ? Math.round((s.total / total) * 1000) / 10 : 0,
      meses: s.meses.size,
    }))
    .sort((a, b) => b.mensalCentavos - a.mensalCentavos);
  const aluguel = grupos.find((g) => g.grupo === "aluguel");
  const perfil: PerfilConsumo = {
    meses: m,
    gastoMensalCentavos: Math.round(total / m),
    grupos,
    aluguelMensalCentavos: aluguel?.mensalCentavos ?? 0,
    leitura: [],
    instituicoes: [...d.instituicoes],
  };
  perfil.leitura = leituraConsumo(perfil);
  return perfil;
}

function leituraConsumo(p: PerfilConsumo): string[] {
  const frases: string[] = [];
  if (!p.grupos.length) return ["Sem gastos categorizados no período nas contas conectadas."];
  const principais = p.grupos.filter((g) => g.grupo !== "outros").slice(0, 3);
  if (principais.length)
    frases.push(
      `Maiores gastos: ${principais.map((g) => `${g.rotulo.split(" (")[0]?.toLowerCase()} (${g.percentual.toLocaleString("pt-BR")}%)`).join(", ")}.`,
    );
  const aluguel = p.grupos.find((g) => g.grupo === "aluguel");
  if (aluguel && aluguel.meses >= Math.min(2, p.meses))
    frases.push(
      `Paga aluguel: ${reais(aluguel.mensalCentavos)} por mês em média. Vale simular a compra com parcela parecida.`,
    );
  const casa = p.grupos.find((g) => g.grupo === "casa_decoracao");
  if (casa && casa.percentual >= 5)
    frases.push(`Gasta com casa e decoração (${casa.percentual.toLocaleString("pt-BR")}% do consumo).`);
  const viagens = p.grupos.find((g) => g.grupo === "viagens");
  if (viagens && viagens.percentual >= 5)
    frases.push(`Viaja com frequência (${viagens.percentual.toLocaleString("pt-BR")}% do consumo).`);
  const pets = p.grupos.find((g) => g.grupo === "pets");
  if (pets && pets.meses >= Math.min(2, p.meses))
    frases.push("Tem gastos recorrentes com pet: valorize quintal e área externa.");
  const fora = p.grupos.find((g) => g.grupo === "alimentacao_fora");
  if (fora && fora.percentual >= 15)
    frases.push(
      `Come fora com frequência (${fora.percentual.toLocaleString("pt-BR")}% do consumo): bairros com serviços perto.`,
    );
  const outros = p.grupos.find((g) => g.grupo === "outros");
  if (outros && outros.percentual >= 40)
    frases.push("Boa parte dos gastos veio sem categoria: leia os percentuais com cautela.");
  return frases;
}

// ---------------------------------------------------------------------------

export const AVISO_PERFIL_CONSUMO =
  "Perfil agregado autorizado pela pessoa (Open Finance e consentimento de perfil de consumo). Saúde, doações, apostas e dados de crédito ficam fora. Não use para decidir crédito.";

const TIPO = "perfil_consumo";
export interface PerfilConsumoGuardado extends PerfilConsumo {
  consultadoEm: string;
  receptora: string;
  atualizadoPor: string;
}
export type SituacaoPerfilConsumo =
  | { situacao: "sem_consentimento"; perfil: null }
  | { situacao: "sem_conexao"; perfil: null }
  | { situacao: "desligado"; perfil: null }
  | { situacao: "pronto"; perfil: PerfilConsumoGuardado | null };

export class ErroPerfilConsumo extends Error {
  constructor(mensagem: string) {
    super(mensagem);
    this.name = "ErroPerfilConsumo";
  }
}

export class ServicoPerfilConsumo {
  private readonly c: {
    repositorio: RepositorioRegistros;
    conexoes: ServicoConexoesOpenFinance;
    cliente: ClienteOpenFinance | null;
    meses?: number;
    agora?: () => Date;
  };
  constructor(c: ServicoPerfilConsumo["c"]) {
    this.c = c;
  }
  private agora() {
    return (this.c.agora ?? (() => new Date()))();
  }
  /** `consentiu` = consentimento `perfil_consumo` vigente em core.consentimentos; erro conta como "não". */
  private async consentimentoVigente(consentiu: () => Promise<boolean>) {
    try {
      return await consentiu();
    } catch {
      return false;
    }
  }
  private apagar(tenant: string, pessoaId: string) {
    return this.c.repositorio.transacao(tenant, (tx) => tx.remover(TIPO, pessoaId));
  }

  /** Situação e último perfil. Sem consentimento vigente, apaga o que estiver guardado. */
  async obter(tenant: string, pessoaId: string, consentiu: () => Promise<boolean>): Promise<SituacaoPerfilConsumo> {
    if (!(await this.consentimentoVigente(consentiu))) {
      await this.apagar(tenant, pessoaId);
      return { situacao: "sem_consentimento", perfil: null };
    }
    if (!this.c.cliente) return { situacao: "desligado", perfil: null };
    if (!(await this.c.conexoes.ativos(tenant, pessoaId)).length) return { situacao: "sem_conexao", perfil: null };
    const perfil = await this.c.repositorio.transacao(tenant, (tx) => tx.obter<PerfilConsumoGuardado>(TIPO, pessoaId));
    return { situacao: "pronto", perfil };
  }

  /** Lê as transações na receptora e grava só o agregado. */
  async atualizar(
    tenant: string,
    autor: string,
    pessoaId: string,
    consentiu: () => Promise<boolean>,
  ): Promise<PerfilConsumoGuardado> {
    if (!(await this.consentimentoVigente(consentiu))) {
      await this.apagar(tenant, pessoaId);
      throw new ErroPerfilConsumo("Sem consentimento de perfil de consumo vigente: registre a autorização da pessoa.");
    }
    const cliente = this.c.cliente;
    if (!cliente) throw new ErroPerfilConsumo("Open Finance não contratado.");
    const itens = await this.c.conexoes.ativos(tenant, pessoaId);
    if (!itens.length)
      throw new ErroPerfilConsumo(
        "A pessoa ainda não conectou o banco pelo Open Finance: envie o link de autorização.",
      );
    const meses = this.c.meses ?? 3;
    const agora = this.agora();
    const desde = new Date(agora.getTime() - meses * 30 * 864e5).toISOString().slice(0, 10);
    const d = await cliente.dados(itens, desde);
    if (!d.consentimentoAtivo)
      throw new ErroPerfilConsumo("O consentimento no banco expirou ou foi revogado: peça nova autorização.");
    const guardado: PerfilConsumoGuardado = {
      ...perfilConsumo(d, meses),
      consultadoEm: agora.toISOString(),
      receptora: cliente.receptora,
      atualizadoPor: autor,
    };
    await this.c.repositorio.transacao(tenant, (tx) => tx.salvar(TIPO, pessoaId, null, guardado));
    return guardado;
  }
}
