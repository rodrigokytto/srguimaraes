/**
 * Análise imobiliária Guimarães: nota explicável e capacidade de pagamento, a partir do dossiê.
 *
 * Princípios (LGPD art. 20 e CDC art. 43):
 * - Só usa o que está no dossiê: valores informados, documentos e consultas realizadas com consentimento. Nada é
 *   estimado de fora. Fator sem dado aparece como "não consultado", com zero pontos e fora da cobertura.
 * - Cada fator mostra pontos, peso, motivo em português e a fonte com a data. A nota é a soma dos fatores avaliados
 *   sobre o peso avaliado, em escala de 0 a 1000. Com cobertura abaixo de 60%, a faixa é "dados insuficientes".
 * - É sugestão para a mesa: a decisão é sempre humana (alçada em `regras.ts`). Restrições (CPF irregular, sanção
 *   vigente) e PEP vêm à parte, não são compensadas por pontos e levam a decisão para dupla aprovação.
 * - Não é birô de crédito e não gera cadastro positivo ou negativo: serve a esta operação, neste dossiê.
 */

import type { TipoConsulta } from "./bancos.ts";
import type { Indicadores, Operacao, ValoresDossie } from "./calculos.ts";
import { taxaMensal } from "./calculos.ts";

/** Formas mínimas do dossiê usadas aqui (estruturais, para não depender de `servico.ts`). */
interface Consulta {
  tipo: TipoConsulta;
  pessoaId: string;
  situacao: string;
  fonte: string | null;
  resumo: Record<string, string | number | boolean> | null;
  em: string;
}
interface Participante {
  pessoaId: string;
  papel: string;
  rendaMensalCentavos: number;
}

/** Parâmetros da política. Os padrões são da política interna e podem ser ajustados por empresa. */
export interface PoliticaAnalise {
  /** Parcela máxima sobre a renda bruta composta (padrão de mercado no crédito imobiliário: 30%). */
  comprometimentoMaximo: number;
  /** Financiado sobre valor do bem (padrão 80%, teto usual do SBPE no SAC; o banco confirma o seu). */
  ltvMaximo: number;
  /** Locação: renda mínima sobre o aluguel com encargos (padrão 3 vezes). */
  rendaSobreAluguelMinima: number;
}
export const POLITICA_PADRAO: PoliticaAnalise = {
  comprometimentoMaximo: 0.3,
  ltvMaximo: 0.8,
  rendaSobreAluguelMinima: 3,
};

export type SituacaoFator = "avaliado" | "nao_consultado";
export interface Fator {
  id: "identidade" | "pep_sancoes" | "capacidade" | "estabilidade" | "historico_locacao" | "garantia";
  rotulo: string;
  peso: number;
  pontos: number;
  situacao: SituacaoFator;
  motivo: string;
  /** Nome da fonte e data da consulta, quando houver. */
  fonte: string | null;
  em: string | null;
}
export type Faixa = "A" | "B" | "C" | "D" | "E" | "dados_insuficientes";
export interface Capacidade {
  rendaCompostaCentavos: number;
  parcelaMaximaCentavos: number;
  /** Valor máximo financiável com a parcela máxima, na taxa e prazo do dossiê. null sem taxa/prazo ou na locação. */
  valorMaximoFinanciavelCentavos: number | null;
  /** Valor máximo do bem com a entrada informada, limitado pelo LTV da política. */
  valorMaximoBemCentavos: number | null;
  /** Aluguel máximo com encargos (locação). */
  aluguelMaximoCentavos: number | null;
  folgaMensalCentavos: number;
}
export interface AnaliseImobiliaria {
  nota: number | null;
  faixa: Faixa;
  /** Peso avaliado sobre o peso total, de 0 a 1. */
  cobertura: number;
  fatores: Fator[];
  /** Restrições que exigem dupla aprovação, independentemente da nota. */
  restricoes: string[];
  alertas: string[];
  /** Algum participante é PEP: diligência reforçada e dupla aprovação. */
  pep: boolean;
  capacidade: Capacidade;
  garantiaSugerida: string | null;
  politica: PoliticaAnalise;
  aviso: string;
}

const AVISO =
  "Sugestão calculada com os dados deste dossiê. A decisão é da mesa de crédito, por pessoa autorizada, e o cliente pode pedir revisão.";

/** Última consulta realizada de um tipo para uma pessoa. */
function ultima(consultas: Consulta[], tipo: Consulta["tipo"], pessoaId: string) {
  return consultas
    .filter((c) => c.tipo === tipo && c.pessoaId === pessoaId && c.situacao === "realizada" && c.resumo)
    .sort((a, b) => b.em.localeCompare(a.em))[0];
}
const naoConsultado = (id: Fator["id"], rotulo: string, peso: number, motivo: string): Fator => ({
  id,
  rotulo,
  peso,
  pontos: 0,
  situacao: "nao_consultado",
  motivo,
  fonte: null,
  em: null,
});
const avaliado = (
  id: Fator["id"],
  rotulo: string,
  peso: number,
  pontos: number,
  motivo: string,
  c?: Consulta,
): Fator => ({
  id,
  rotulo,
  peso,
  pontos: Math.max(0, Math.min(peso, Math.round(pontos))),
  situacao: "avaliado",
  motivo,
  fonte: c?.fonte ?? null,
  em: c?.em ?? null,
});
const pct = (v: number) => `${(v * 100).toLocaleString("pt-BR", { maximumFractionDigits: 1 })}%`;
const reais = (c: number) => (c / 100).toLocaleString("pt-BR", { style: "currency", currency: "BRL" });

/** Valor presente que cabe numa parcela inicial, no sistema e taxa do dossiê. */
export function valorFinanciavel(parcela: number, meses: number, anualPercent: number, sistema: "SAC" | "PRICE") {
  if (meses <= 0 || parcela <= 0) return 0;
  const i = taxaMensal(anualPercent);
  // SAC: primeira parcela = PV/n + PV·i ⇒ PV = parcela / (1/n + i). Price: PV = parcela·(1 − (1+i)^−n)/i.
  if (sistema === "SAC") return parcela / (1 / meses + i);
  return i === 0 ? parcela * meses : (parcela * (1 - (1 + i) ** -meses)) / i;
}

export function calcularCapacidade(
  operacao: Operacao,
  v: ValoresDossie,
  ind: Indicadores,
  politica: PoliticaAnalise = POLITICA_PADRAO,
): Capacidade {
  const renda = ind.rendaCompostaCentavos;
  if (operacao === "locacao_fiador") {
    const aluguelMaximo = renda > 0 ? Math.floor(renda / politica.rendaSobreAluguelMinima) : 0;
    return {
      rendaCompostaCentavos: renda,
      parcelaMaximaCentavos: aluguelMaximo,
      valorMaximoFinanciavelCentavos: null,
      valorMaximoBemCentavos: null,
      aluguelMaximoCentavos: aluguelMaximo,
      folgaMensalCentavos: aluguelMaximo - v.aluguelCentavos,
    };
  }
  const parcelaMaxima = Math.max(0, Math.floor(renda * politica.comprometimentoMaximo) - v.compromissosMensaisCentavos);
  const temCondicoes = v.prazoMeses > 0 && v.taxaAnualPercent >= 0;
  const financiavel = temCondicoes
    ? Math.floor(valorFinanciavel(parcelaMaxima, v.prazoMeses, v.taxaAnualPercent, v.sistema))
    : null;
  let bem: number | null = null;
  if (financiavel !== null && operacao !== "crediario_otica") {
    // Bem máximo: o menor entre (entrada + financiável) e o limite do LTV dado a entrada (entrada ÷ (1 − LTV)).
    const peloLtv = politica.ltvMaximo < 1 ? v.entradaCentavos / (1 - politica.ltvMaximo) : Number.POSITIVE_INFINITY;
    bem = Math.floor(Math.min(v.entradaCentavos + financiavel, peloLtv));
  }
  return {
    rendaCompostaCentavos: renda,
    parcelaMaximaCentavos: parcelaMaxima,
    valorMaximoFinanciavelCentavos: financiavel,
    valorMaximoBemCentavos: bem,
    aluguelMaximoCentavos: null,
    folgaMensalCentavos: parcelaMaxima - ind.parcelaInicialCentavos,
  };
}

export function analisarImobiliaria(
  operacao: Operacao,
  v: ValoresDossie,
  participantes: Participante[],
  consultas: Consulta[],
  ind: Indicadores,
  politica: PoliticaAnalise = POLITICA_PADRAO,
): AnaliseImobiliaria {
  const restricoes: string[] = [];
  const alertas: string[] = [];
  const fatores: Fator[] = [];
  let pep = false;
  const locacao = operacao === "locacao_fiador";
  const pessoas = participantes.map((p) => p.pessoaId);
  const titular = participantes.find((p) => p.papel === "titular") ?? participantes[0];
  const nomePapel = (id: string) => participantes.find((p) => p.pessoaId === id)?.papel ?? "participante";

  // 1. Identidade na Receita: todos os participantes.
  {
    const peso = 150;
    const cs = pessoas.map((id) => ({ id, c: ultima(consultas, "cadastro_receita", id) }));
    const faltam = cs.filter((x) => !x.c);
    if (faltam.length === cs.length)
      fatores.push(
        naoConsultado("identidade", "Identidade na Receita", peso, "CPF não consultado na Receita Federal."),
      );
    else {
      let pontos = peso;
      const motivos: string[] = [];
      for (const { id, c } of cs) {
        if (!c?.resumo) continue;
        const r = c.resumo;
        if (r.encontrado === false || r.anoObito) {
          restricoes.push(
            `CPF do ${nomePapel(id)} ${r.anoObito ? "com óbito informado" : "não encontrado"} na Receita.`,
          );
          pontos = 0;
        } else if (r.regular === false) {
          restricoes.push(`CPF do ${nomePapel(id)} com situação "${r.situacao}" na Receita.`);
          pontos = 0;
        } else if (r.nomeConfere === false) {
          alertas.push(`Nome do ${nomePapel(id)} diverge do cadastro na Receita: confira o documento.`);
          pontos = Math.min(pontos, peso / 2);
          motivos.push(`nome do ${nomePapel(id)} diverge`);
        }
      }
      if (faltam.length) {
        pontos = Math.min(pontos, peso * ((cs.length - faltam.length) / cs.length));
        motivos.push(`${faltam.length} participante(s) sem consulta`);
      }
      fatores.push(
        avaliado(
          "identidade",
          "Identidade na Receita",
          peso,
          pontos,
          motivos.length
            ? `CPF regular, com ressalvas: ${motivos.join("; ")}.`
            : pontos
              ? "CPF regular e nome confere."
              : "Situação cadastral impede a operação.",
          cs.find((x) => x.c)?.c,
        ),
      );
    }
  }

  // 2. PEP e sanções: diligência de PLD. Sanção vigente é impedimento; PEP pede análise reforçada, sem tirar pontos.
  {
    const peso = 100;
    const cs = pessoas.map((id) => ({ id, c: ultima(consultas, "pep_sancoes", id) })).filter((x) => x.c);
    if (!cs.length)
      fatores.push(
        naoConsultado("pep_sancoes", "PEP e sanções públicas", peso, "PEP, CEIS, CNEP e CEAF não consultados."),
      );
    else {
      let pontos = peso;
      for (const { id, c } of cs) {
        const r = c!.resumo!;
        if (Number(r.sancoesVigentes) > 0) {
          restricoes.push(
            `Sanção pública vigente para o ${nomePapel(id)} (${r.sancoesCadastros ?? "cadastro da CGU"}).`,
          );
          pontos = 0;
        }
        if (r.pep === true) pep = true;
        if (r.pep === true)
          alertas.push(
            `${nomePapel(id)} é pessoa exposta politicamente (${r.pepFuncao ?? "função pública"}): diligência reforçada de PLD e dupla aprovação.`,
          );
      }
      fatores.push(
        avaliado(
          "pep_sancoes",
          "PEP e sanções públicas",
          peso,
          pontos,
          pontos
            ? `Sem sanção vigente em ${cs.length} de ${pessoas.length} participante(s) consultado(s).`
            : "Há sanção pública vigente.",
          cs[0]!.c,
        ),
      );
    }
  }

  // 3. Capacidade de pagamento: comprometimento (compra) ou renda sobre aluguel (locação).
  {
    const peso = 250;
    if (locacao) {
      const x = ind.rendaSobreAluguel;
      if (x === null || ind.rendaCompostaCentavos === 0)
        fatores.push(naoConsultado("capacidade", "Capacidade de pagamento", peso, "Renda ou aluguel não informados."));
      else {
        const pontos =
          x >= politica.rendaSobreAluguelMinima + 1
            ? peso
            : x >= politica.rendaSobreAluguelMinima
              ? 200
              : x >= 2.5
                ? 120
                : x >= 2
                  ? 50
                  : 0;
        if (x < politica.rendaSobreAluguelMinima)
          alertas.push(
            `Renda é ${x.toLocaleString("pt-BR")} vezes o aluguel; a política pede ${politica.rendaSobreAluguelMinima}.`,
          );
        fatores.push(
          avaliado(
            "capacidade",
            "Capacidade de pagamento",
            peso,
            pontos,
            `Renda composta é ${x.toLocaleString("pt-BR", { maximumFractionDigits: 2 })} vezes o aluguel com encargos.`,
          ),
        );
      }
    } else {
      const c = ind.comprometimentoRenda;
      if (c === null)
        fatores.push(naoConsultado("capacidade", "Capacidade de pagamento", peso, "Renda não informada."));
      else {
        const m = politica.comprometimentoMaximo;
        const pontos = c <= m - 0.1 ? peso : c <= m - 0.05 ? 220 : c <= m ? 180 : c <= m + 0.05 ? 80 : 0;
        if (c > m) alertas.push(`Comprometimento de ${pct(c)} acima do máximo da política (${pct(m)}).`);
        fatores.push(
          avaliado(
            "capacidade",
            "Capacidade de pagamento",
            peso,
            pontos,
            `Parcela inicial mais dívidas consomem ${pct(c)} da renda composta.`,
          ),
        );
      }
    }
  }

  // 4. Estabilidade de renda: vínculo empregatício (RH) do titular; confere renda declarada.
  {
    const peso = 150;
    const c = titular ? ultima(consultas, "vinculo_empregaticio", titular.pessoaId) : undefined;
    if (!c?.resumo)
      fatores.push(
        naoConsultado("estabilidade", "Estabilidade de renda", peso, "Vínculo empregatício do titular não consultado."),
      );
    else {
      const meses = Number(c.resumo.tempoVinculoMeses ?? Number.NaN);
      const motivos: string[] = [];
      let pontos = Number.isFinite(meses)
        ? meses >= 36
          ? peso
          : meses >= 24
            ? 130
            : meses >= 12
              ? 100
              : meses >= 6
                ? 60
                : 20
        : 60;
      motivos.push(Number.isFinite(meses) ? `${meses} meses no emprego atual` : "admissão não informada pelo RH");
      const rh = Number(c.resumo.rendaMensalCentavos ?? Number.NaN);
      if (Number.isFinite(rh) && titular && titular.rendaMensalCentavos > 0 && rh < titular.rendaMensalCentavos * 0.8) {
        alertas.push(
          `Renda declarada pelo titular (${reais(titular.rendaMensalCentavos)}) acima do salário no RH (${reais(rh)}): use a comprovada.`,
        );
        pontos = Math.min(pontos, 60);
        motivos.push("renda declarada acima da do RH");
      }
      fatores.push(avaliado("estabilidade", "Estabilidade de renda", peso, pontos, `${motivos.join("; ")}.`, c));
    }
  }

  // 5. Histórico de aluguel na carteira própria. Sem histórico é neutro (não consultado), nunca negativo.
  {
    const peso = 200;
    const cs = pessoas.map((id) => ultima(consultas, "historico_locacao", id)).filter((c): c is Consulta => !!c);
    const com = cs.filter((c) => c.resumo!.possuiHistorico === true);
    if (!com.length)
      fatores.push(
        naoConsultado(
          "historico_locacao",
          "Histórico de aluguel",
          peso,
          cs.length ? "Sem locação na carteira própria: fator neutro." : "Histórico de aluguel não consultado.",
        ),
      );
    else {
      const soma = (k: string) => com.reduce((s, c) => s + Number(c.resumo![k] ?? 0), 0);
      const total = soma("competencias"),
        emDia = soma("emDia"),
        leve = soma("atraso1a30"),
        grave = soma("atrasoMais30"),
        aberto = soma("emAberto");
      const pontos = total ? peso * ((emDia + leve * 0.5) / total) - grave * 20 - aberto * 40 : 0;
      if (aberto) alertas.push(`${aberto} aluguel(is) vencido(s) em aberto na carteira própria.`);
      fatores.push(
        avaliado(
          "historico_locacao",
          "Histórico de aluguel",
          peso,
          pontos,
          `${total} competência(s): ${emDia} em dia, ${leve} com até 30 dias de atraso, ${grave} acima de 30 dias, ${aberto} em aberto.`,
          com[0],
        ),
      );
    }
  }

  // 6. Garantia: LTV (compra) ou fiador (locação).
  {
    const peso = 150;
    if (locacao) {
      const fiador = participantes.some((p) => p.papel === "fiador");
      fatores.push(
        avaliado(
          "garantia",
          "Garantia",
          peso,
          fiador ? peso : 0,
          fiador ? "Fiador indicado no dossiê." : "Sem fiador no dossiê: veja a garantia sugerida.",
        ),
      );
    } else if (operacao === "crediario_otica" || ind.ltv === null)
      fatores.push(naoConsultado("garantia", "Garantia", peso, "Sem garantia real nesta operação."));
    else {
      const l = ind.ltv;
      const m = politica.ltvMaximo;
      const pontos = l <= m - 0.2 ? peso : l <= m - 0.1 ? 120 : l <= m ? 90 : 0;
      if (l > m) alertas.push(`Financiamento de ${pct(l)} do valor do bem, acima do máximo da política (${pct(m)}).`);
      fatores.push(
        avaliado(
          "garantia",
          "Garantia",
          peso,
          pontos,
          `Financiado é ${pct(l)} do valor do bem (alienação fiduciária).`,
        ),
      );
    }
  }

  const pesoTotal = fatores.reduce((s, f) => s + f.peso, 0);
  const avaliados = fatores.filter((f) => f.situacao === "avaliado");
  const pesoAvaliado = avaliados.reduce((s, f) => s + f.peso, 0);
  const cobertura = pesoTotal ? Math.round((pesoAvaliado / pesoTotal) * 100) / 100 : 0;
  const nota = pesoAvaliado ? Math.round((avaliados.reduce((s, f) => s + f.pontos, 0) / pesoAvaliado) * 1000) : null;
  const faixa: Faixa =
    nota === null || cobertura < 0.6
      ? "dados_insuficientes"
      : nota >= 800
        ? "A"
        : nota >= 650
          ? "B"
          : nota >= 500
            ? "C"
            : nota >= 350
              ? "D"
              : "E";

  // Diligências complementares: não mudam a nota (que só usa fatores com peso), mas viram restrição (dupla aprovação)
  // ou alerta para a mesa. Fonte não consultada não aparece aqui: a tela mostra "não consultada", nunca "nada consta".
  for (const id of pessoas) {
    const papel = nomePapel(id);
    const onu = ultima(consultas, "sancoes_onu", id)?.resumo;
    if (onu && Number(onu.correspondencias) > 0)
      restricoes.push(
        `${papel}: ${onu.correspondenciaForte ? "correspondência" : "possível homônimo"} na lista de sanções da ONU (${onu.referenciasOnu ?? "ver consulta"}). Suspenda a operação e acione o responsável de PLD (Lei 13.810/2019).`,
      );
    const ofac = ultima(consultas, "sancoes_ofac", id)?.resumo;
    if (ofac && Number(ofac.correspondencias) > 0)
      alertas.push(
        `${papel}: ${ofac.correspondenciaForte ? "correspondência" : "possível homônimo"} na lista SDN da OFAC (${ofac.referenciasOfac ?? "ver consulta"}). Diligência reforçada de PLD antes de seguir.`,
      );
    const ob = ultima(consultas, "obito", id)?.resumo;
    if (ob?.obitoConsta === true) restricoes.push(`${papel}: consta óbito para o CPF informado.`);
    const pr = ultima(consultas, "processos_judiciais", id)?.resumo;
    if (pr) {
      if (Number(pr.despejosComoReu) > 0)
        alertas.push(`${papel}: ${pr.despejosComoReu} ação(ões) de despejo em andamento como réu.`);
      if (Number(pr.execucoesComoReu) > 0)
        alertas.push(`${papel}: ${pr.execucoesComoReu} execução(ões) ou cobrança(s) em andamento como réu.`);
    }
    const tr = ultima(consultas, "certidao_trabalhista", id)?.resumo;
    if (tr?.debitoTrabalhista === true) alertas.push(`${papel}: débito trabalhista no BNDT (CNDT positiva).`);
    const ce = ultima(consultas, "cnd_estadual", id)?.resumo;
    if (ce?.debitoEstadual === true) alertas.push(`${papel}: débito estadual (${ce.ufCertidao ?? "UF"}).`);
    const da = ultima(consultas, "divida_ativa_uniao", id)?.resumo;
    if (da && Number(da.dividaAtivaEmCobranca) > 0)
      alertas.push(`${papel}: ${da.dividaAtivaEmCobranca} inscrição(ões) em dívida ativa da União em cobrança.`);
    const dv = ultima(consultas, "identidade_datavalid", id)?.resumo;
    if (dv && (dv.nomeConfereDatavalid === false || dv.nascimentoConfereDatavalid === false))
      alertas.push(`${papel}: nome ou nascimento não confere na base oficial (Datavalid). Confira o documento.`);
    const inab = ultima(consultas, "tcu_inabilitados", id)?.resumo;
    if (inab && Number(inab.correspondencias) > 0)
      alertas.push(`${papel}: inabilitado pelo TCU para cargo público (${inab.referencias ?? "ver consulta"}).`);
    const inid = ultima(consultas, "tcu_inidoneos", id)?.resumo;
    if (inid && Number(inid.correspondencias) > 0)
      alertas.push(`${papel}: declarado inidôneo pelo TCU (${inid.referencias ?? "ver consulta"}).`);
    const ls = ultima(consultas, "lista_suja_mte", id)?.resumo;
    if (ls && Number(ls.correspondencias) > 0)
      alertas.push(`${papel}: consta na Lista Suja do trabalho escravo (MTE). Diligência reforçada antes de seguir.`);
    const ext = ultima(consultas, "extrato_bancario", id)?.resumo;
    if (ext && Number(ext.devolucoesCheque) > 0)
      alertas.push(`${papel}: ${ext.devolucoesCheque} devolução(ões) de cheque ou débito no extrato.`);
    if (ext && Number(ext.mesesComJurosChequeEspecial) >= 2)
      alertas.push(`${papel}: juros de cheque especial em ${ext.mesesComJurosChequeEspecial} meses do extrato.`);
    const scr = ultima(consultas, "scr", id)?.resumo;
    if (scr && Number(scr.prejuizoCentavos) > 0)
      alertas.push(`${papel}: dívida baixada como prejuízo no SCR (Registrato de ${scr.dataBase}).`);
    else if (scr && Number(scr.vencidoCentavos) > 0)
      alertas.push(`${papel}: dívida vencida no sistema financeiro (SCR, Registrato de ${scr.dataBase}).`);
    if (scr && scr.autenticidadeConferida === false)
      alertas.push(`${papel}: relatório do Registrato sem autenticidade conferida no Banco Central.`);
    const bi = ultima(consultas, "biro", id)?.resumo;
    if (bi && Number(bi.pendenciasFinanceiras) > 0)
      alertas.push(`${papel}: ${bi.pendenciasFinanceiras} pendência(s) financeira(s) no birô de crédito.`);
    if (bi && Number(bi.chequesSemFundo) > 0)
      alertas.push(`${papel}: ${bi.chequesSemFundo} cheque(s) sem fundo no birô de crédito.`);
  }

  const capacidade = calcularCapacidade(operacao, v, ind, politica);

  let garantiaSugerida: string | null = null;
  if (locacao) {
    const x = ind.rendaSobreAluguel ?? 0;
    const historico = fatores.find((f) => f.id === "historico_locacao");
    const bomPagador = historico?.situacao === "avaliado" && historico.pontos >= historico.peso * 0.8;
    garantiaSugerida =
      x >= politica.rendaSobreAluguelMinima && (bomPagador || restricoes.length === 0)
        ? "Seguro-fiança ou caução de até 3 aluguéis (Lei 8.245/1991, art. 38, § 2º)."
        : x >= 2
          ? "Seguro-fiança, ou fiador com renda de pelo menos 3 vezes o aluguel."
          : "Fiador com renda de pelo menos 3 vezes o aluguel e imóvel próprio, ou título de capitalização.";
  }

  return {
    nota,
    faixa,
    cobertura,
    fatores,
    restricoes,
    alertas,
    pep,
    capacidade,
    garantiaSugerida,
    politica,
    aviso: AVISO,
  };
}
