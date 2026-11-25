/**
 * Leitura do resultado de cada fonte do dossiê em uma frase e um nível, para a tela de Consulta CPF.
 * Função pura: só lê o resumo que a fonte devolveu. Consulta que não rodou nunca vira "sem apontamento".
 */
import { reais } from "./credito-comum";

export type Nivel = "ok" | "info" | "atencao" | "restricao" | "nao_consultada";
export interface Leitura {
  nivel: Nivel;
  frase: string;
}
type Resumo = Record<string, string | number | boolean> | null;
type Situacao = "realizada" | "bloqueada_sem_consentimento" | "bloqueada_fonte_desconectada" | "erro";

export const ROTULO_NIVEL: Record<Nivel, string> = {
  ok: "Sem apontamento",
  info: "Informação",
  atencao: "Atenção",
  restricao: "Restrição",
  nao_consultada: "Não consultada",
};

/** "2027-05-24" ou ISO → "24/05/2027". */
export const dataCurta = (v: unknown) => {
  if (typeof v !== "string") return "";
  const m = v.match(/^(\d{4})-(\d{2})-(\d{2})/);
  return m ? `${m[3]}/${m[2]}/${m[1]}` : v;
};
const n = (v: unknown) => (typeof v === "number" ? v : Number(v) || 0);
const plural = (q: number, um: string, varios: string) => `${q} ${q === 1 ? um : varios}`;

export function lerConsulta(tipo: string, situacao: Situacao, r: Resumo): Leitura {
  if (situacao === "bloqueada_sem_consentimento")
    return { nivel: "nao_consultada", frase: "Bloqueada: a pessoa não tem consentimento de análise de crédito." };
  if (situacao === "bloqueada_fonte_desconectada")
    return { nivel: "nao_consultada", frase: "Fonte desligada neste servidor." };
  if (situacao === "erro" || !r)
    return { nivel: "nao_consultada", frase: `Erro na fonte${r?.motivo ? `: ${r.motivo}` : ". Tente de novo."}` };
  switch (tipo) {
    case "cadastro_receita":
      if (r.encontrado === false) return { nivel: "restricao", frase: "CPF não encontrado na Receita." };
      if (r.regular === false) return { nivel: "restricao", frase: `CPF com situação "${r.situacao}" na Receita.` };
      if (r.nomeConfere === false || r.nascimentoConfere === false)
        return { nivel: "atencao", frase: "CPF regular, mas nome ou nascimento não conferem com o cadastro." };
      return { nivel: "ok", frase: "CPF regular; nome e nascimento conferem." };
    case "pep_sancoes":
      if (n(r.sancoesVigentes) > 0)
        return { nivel: "restricao", frase: `Sanção vigente: ${r.sancoesCadastros ?? "cadastro da CGU"}.` };
      if (r.pep === true)
        return { nivel: "atencao", frase: `Pessoa exposta politicamente (${r.pepFuncao ?? "função pública"}).` };
      return { nivel: "ok", frase: "Não é PEP e não tem sanção vigente." };
    case "sancoes_onu":
      if (n(r.correspondencias) > 0)
        return {
          nivel: "restricao",
          frase: `${r.correspondenciaForte ? "Correspondência" : "Possível homônimo"} na lista da ONU (${r.referenciasOnu}). Suspenda e acione o PLD.`,
        };
      return { nivel: "ok", frase: `Fora da lista da ONU (lista de ${dataCurta(r.listaGeradaEm)}).` };
    case "sancoes_ofac":
      if (n(r.correspondencias) > 0)
        return {
          nivel: r.correspondenciaForte ? "restricao" : "atencao",
          frase: `${r.correspondenciaForte ? "Correspondência" : "Possível homônimo"} na lista SDN da OFAC (${r.referenciasOfac}). Diligência reforçada de PLD.`,
        };
      return { nivel: "ok", frase: "Fora da lista SDN da OFAC (EUA)." };
    case "protestos":
      if (r.constamProtestos === true)
        return {
          nivel: "atencao",
          frase: `${plural(n(r.quantidadeProtestos), "protesto", "protestos")}, ${reais(n(r.valorProtestosCentavos))}${r.ufsProtesto ? ` (${r.ufsProtesto})` : ""}.`,
        };
      return { nivel: "ok", frase: "Nenhum protesto em cartório." };
    case "processos_judiciais": {
      const exec = n(r.execucoesComoReu);
      const desp = n(r.despejosComoReu);
      if (exec || desp)
        return {
          nivel: "atencao",
          frase: [
            desp ? plural(desp, "despejo", "despejos") : "",
            exec ? plural(exec, "execução ou cobrança", "execuções ou cobranças") : "",
          ]
            .filter(Boolean)
            .join(" e ")
            .concat(` em andamento como réu (${reais(n(r.valorPassivoAtivoCentavos))}).`),
        };
      if (n(r.processosTotal) > 0)
        return {
          nivel: "info",
          frase: `${plural(n(r.processosTotal), "processo", "processos")}, sem execução nem despejo em andamento como réu.`,
        };
      return { nivel: "ok", frase: "Nenhum processo encontrado." };
    }
    case "obito":
      return r.obitoConsta === true
        ? { nivel: "restricao", frase: "Consta óbito para este CPF." }
        : { nivel: "ok", frase: "Não consta óbito." };
    case "certidao_trabalhista":
      return r.debitoTrabalhista === true
        ? { nivel: "atencao", frase: `Débito trabalhista (${n(r.processosTrabalhistasDevedor)} processo(s) no BNDT).` }
        : {
            nivel: "ok",
            frase: `Certidão negativa${r.certidaoValidaAte ? `, válida até ${dataCurta(r.certidaoValidaAte)}` : ""}.`,
          };
    case "cnd_estadual":
      return r.debitoEstadual === true
        ? { nivel: "atencao", frase: `Débito estadual em ${r.ufCertidao ?? "UF"}.` }
        : {
            nivel: "ok",
            frase: `Sem débito estadual em ${r.ufCertidao ?? "UF"}${r.certidaoValidaAte ? `, certidão até ${dataCurta(r.certidaoValidaAte)}` : ""}.`,
          };
    case "divida_ativa_uniao":
      return n(r.dividaAtivaEmCobranca) > 0
        ? {
            nivel: "atencao",
            frase: `${plural(n(r.dividaAtivaEmCobranca), "inscrição", "inscrições")} em cobrança (${reais(n(r.dividaAtivaValorCentavos))}).`,
          }
        : { nivel: "ok", frase: "Nada em cobrança na dívida ativa da União." };
    case "identidade_datavalid":
      return r.nomeConfereDatavalid === false || r.nascimentoConfereDatavalid === false
        ? { nivel: "atencao", frase: "Nome ou nascimento não conferem na base oficial." }
        : { nivel: "ok", frase: "Nome e nascimento conferem na base oficial." };
    case "biro": {
      const partes = [`Score ${r.score ?? "—"}${r.faixaScore ? ` (${r.faixaScore})` : ""}`];
      if (r.probabilidadeInadimplencia !== undefined)
        partes.push(`inadimplência provável ${n(r.probabilidadeInadimplencia).toLocaleString("pt-BR")}%`);
      const pend = n(r.pendenciasFinanceiras);
      const cheques = n(r.chequesSemFundo);
      if (pend > 0) partes.push(`${plural(pend, "pendência", "pendências")} (${reais(n(r.valorPendenciasCentavos))})`);
      if (cheques > 0) partes.push(plural(cheques, "cheque sem fundo", "cheques sem fundo"));
      if (r.rendaPresumidaFaixa) partes.push(`renda presumida ${r.rendaPresumidaFaixa}`);
      const alerta = pend > 0 || cheques > 0 || n(r.restricoesBiro) > 0;
      return {
        nivel: alerta ? "atencao" : "ok",
        frase: `${partes.join("; ")}${alerta ? "." : "; sem pendência financeira."}`,
      };
    }
    case "scr": {
      const venc = n(r.vencidoCentavos);
      const prej = n(r.prejuizoCentavos);
      const mes =
        String(r.dataBase ?? "")
          .split("-")
          .reverse()
          .join("/") || "—";
      const base = `Registrato de ${mes}: ${reais(n(r.endividamentoCentavos))} em ${plural(n(r.instituicoes), "instituição", "instituições")}`;
      if (prej > 0) return { nivel: "atencao", frase: `${base}; ${reais(prej)} em prejuízo.` };
      if (venc > 0) return { nivel: "atencao", frase: `${base}; ${reais(venc)} vencido.` };
      if (r.autenticidadeConferida === false)
        return { nivel: "atencao", frase: `${base}; autenticidade não conferida no Banco Central.` };
      return { nivel: "ok", frase: `${base}; nada vencido.` };
    }
    case "open_finance":
    case "extrato_bancario": {
      const renda = Math.max(n(r.rendaMediaCentavos), n(r.rendaRecorrenteMediaCentavos));
      const partes = [`Renda ${reais(renda)}/mês${r.estabilidadeRenda ? ` (${r.estabilidadeRenda})` : ""}`];
      if (n(r.parcelasEmprestimosCentavos) > 0)
        partes.push(
          `parcelas ${reais(n(r.parcelasEmprestimosCentavos))}${r.comprometimentoParcelasPct !== undefined ? ` (${n(r.comprometimentoParcelasPct)}% da renda)` : ""}`,
        );
      if (n(r.aluguelAtualMediaCentavos) > 0)
        partes.push(`já paga aluguel de ${reais(n(r.aluguelAtualMediaCentavos))}`);
      const sinais = [];
      if (r.emprestimoEmAtraso === true) sinais.push("empréstimo em atraso");
      if (n(r.devolucoesCheque) > 0) sinais.push(plural(n(r.devolucoesCheque), "devolução", "devoluções"));
      if (n(r.mesesComJurosChequeEspecial) >= 2)
        sinais.push(`cheque especial em ${n(r.mesesComJurosChequeEspecial)} meses`);
      const frase = `${partes.join("; ")}${sinais.length ? `; ${sinais.join(", ")}` : ""} (${n(r.mesesAnalisados) || 3} meses).`;
      return { nivel: sinais.length || n(r.comprometimentoParcelasPct) > 30 ? "atencao" : "info", frase };
    }
    case "tcu_inabilitados":
    case "tcu_inidoneos":
    case "lista_suja_mte": {
      const lista =
        tipo === "lista_suja_mte"
          ? "na Lista Suja do MTE"
          : tipo === "tcu_inidoneos"
            ? "entre os inidôneos do TCU"
            : "entre os inabilitados do TCU";
      return n(r.correspondencias) > 0
        ? { nivel: "atencao", frase: `Consta ${lista} (${r.referencias ?? "ver detalhes"}).` }
        : { nivel: "ok", frase: `Não consta ${lista}.` };
    }
    case "historico_locacao":
      if (r.possuiHistorico === false) return { nivel: "info", frase: "Sem locação na carteira da imobiliária." };
      if (n(r.atrasoMais30) > 0 || n(r.emAberto) > 0)
        return { nivel: "atencao", frase: `Aluguéis em atraso ou em aberto: ${n(r.atrasoMais30) + n(r.emAberto)}.` };
      return { nivel: "ok", frase: `${n(r.emDia)} aluguel(éis) pagos em dia.` };
    default:
      return { nivel: "info", frase: "Consultada. Veja os detalhes." };
  }
}

const ORDEM: Nivel[] = ["restricao", "atencao", "nao_consultada", "info", "ok"];
export const piorNivel = (ls: Leitura[]): Nivel => ORDEM.find((o) => ls.some((l) => l.nivel === o)) ?? "ok";
