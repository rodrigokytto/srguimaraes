/**
 * Scores e próximas ações do Cliente 360, sempre com três motivos legíveis.
 * Em produção o recálculo noturno roda por pg_cron no Cloud SQL chamando o mesmo procedimento
 * (`c360.scores.recalcular`); aqui fica só a regra, pura e testável.
 */
import jsonLogic from "json-logic-js";
import type { Consentimento, EventoLinhaDoTempo, Score, Segmento, Vinculo } from "./dominio.ts";

export interface EmpresaGrupo {
  id: string;
  nome: string;
  tipo: "imobiliaria" | "otica" | "construtora" | "outra";
}

/** Situação consolidada do consentimento por empresa/finalidade/canal (o mais restritivo vence). */
export interface SituacaoConsentimento {
  empresaId: string;
  finalidade: Consentimento["finalidade"];
  canal: Consentimento["canal"];
  status: "concedido" | "revogado";
  /** Registros da mesma empresa discordam: vale o revogado. */
  conflito: boolean;
  decisivo: Consentimento;
  registros: string[];
}

export function situacaoConsentimentos(consentimentos: Consentimento[]): SituacaoConsentimento[] {
  // Último status de cada registro em cada empresa/finalidade/canal.
  const ultimo = new Map<string, Consentimento>();
  for (const c of [...consentimentos].sort((a, b) => a.em.localeCompare(b.em) || a.id.localeCompare(b.id)))
    ultimo.set(`${c.empresaId}|${c.finalidade}|${c.canal}|${c.registroId}`, c);
  const grupos = new Map<string, Consentimento[]>();
  for (const c of ultimo.values()) {
    const k = `${c.empresaId}|${c.finalidade}|${c.canal}`;
    grupos.set(k, [...(grupos.get(k) ?? []), c]);
  }
  return [...grupos.values()].map((lista) => {
    const revogados = lista.filter((c) => c.status === "revogado");
    const decisivo = (revogados.length ? revogados : lista).sort((a, b) =>
      b.em.localeCompare(a.em),
    )[0] as Consentimento;
    return {
      empresaId: decisivo.empresaId,
      finalidade: decisivo.finalidade,
      canal: decisivo.canal,
      status: revogados.length ? "revogado" : "concedido",
      conflito: revogados.length > 0 && revogados.length < lista.length,
      decisivo,
      registros: lista.map((c) => c.registroId),
    };
  });
}

/** Fatos da pessoa usados nos segmentos (JsonLogic) e nas próximas ações. Sem identificadores. */
export interface FatosPessoa {
  empresas: string[];
  tiposEmpresa: string[];
  papeis: string[];
  qualidade: number;
  temDocumento: boolean;
  temEmail: boolean;
  temTelefone: boolean;
  recenciaDias: number | null;
  compras12m: number;
  valor12mReais: number;
  consentimentos: string[];
}

const DIA = 86_400_000;
const NOME_CANAL: Record<string, string> = {
  whatsapp: "WhatsApp",
  email: "e-mail",
  sms: "SMS",
  telefone: "telefone",
  presencial: "atendimento presencial",
};
const reais = (centavos: number) =>
  (centavos / 100).toLocaleString("pt-BR", { style: "currency", currency: "BRL", maximumFractionDigits: 0 });
const dataBr = (iso: string) => new Date(iso).toLocaleDateString("pt-BR", { timeZone: "America/Cuiaba" });

const compras = (eventos: EventoLinhaDoTempo[]) => eventos.filter((e) => (e.valorCentavos ?? 0) > 0);

export function calcularFatos(entrada: {
  vinculos: Vinculo[];
  eventos: EventoLinhaDoTempo[];
  consentimentos: SituacaoConsentimento[];
  qualidade: number;
  temDocumento: boolean;
  temEmail: boolean;
  temTelefone: boolean;
  empresas: EmpresaGrupo[];
  agora: Date;
}): FatosPessoa {
  const empresas = [
    ...new Set([...entrada.vinculos.map((v) => v.empresaId), ...entrada.eventos.map((e) => e.empresaId)]),
  ];
  const lista = compras(entrada.eventos);
  const ultima = lista.reduce<string | null>((m, e) => (!m || e.em > m ? e.em : m), null);
  const ano = lista.filter((e) => entrada.agora.getTime() - new Date(e.em).getTime() <= 365 * DIA);
  return {
    empresas,
    tiposEmpresa: [...new Set(empresas.map((id) => entrada.empresas.find((e) => e.id === id)?.tipo ?? "outra"))],
    papeis: [...new Set(entrada.vinculos.map((v) => v.papel))],
    qualidade: entrada.qualidade,
    temDocumento: entrada.temDocumento,
    temEmail: entrada.temEmail,
    temTelefone: entrada.temTelefone,
    recenciaDias: ultima ? Math.floor((entrada.agora.getTime() - new Date(ultima).getTime()) / DIA) : null,
    compras12m: ano.length,
    valor12mReais: Math.round(ano.reduce((s, e) => s + (e.valorCentavos ?? 0), 0) / 100),
    consentimentos: entrada.consentimentos
      .filter((c) => c.status === "concedido")
      .map((c) => `${c.empresaId}:${c.finalidade}:${c.canal}`),
  };
}

export function calcularRfm(
  pessoaId: string,
  eventos: EventoLinhaDoTempo[],
  empresas: EmpresaGrupo[],
  agora: Date,
): Score {
  const nomeEmpresa = (id: string) => empresas.find((e) => e.id === id)?.nome ?? "empresa do grupo";
  const lista = compras(eventos).sort((a, b) => b.em.localeCompare(a.em));
  const calculadoEm = agora.toISOString();
  if (!lista.length)
    return {
      pessoaId,
      tipo: "rfm",
      valor: 0,
      rotulo: "Sem compras",
      motivos: [
        "Nenhuma compra registrada em nenhuma empresa do grupo",
        `${eventos.length} interações na linha do tempo`,
        "Score sobe com a primeira compra registrada",
      ],
      calculadoEm,
    };
  const ultima = lista[0] as EventoLinhaDoTempo;
  const dias = Math.floor((agora.getTime() - new Date(ultima.em).getTime()) / DIA);
  const ano = lista.filter((e) => agora.getTime() - new Date(e.em).getTime() <= 365 * DIA);
  const valor = ano.reduce((s, e) => s + (e.valorCentavos ?? 0), 0);
  const empresasAno = new Set(ano.map((e) => e.empresaId)).size;
  const r = dias <= 90 ? 5 : dias <= 180 ? 4 : dias <= 365 ? 3 : dias <= 730 ? 2 : 1;
  const f = ano.length >= 6 ? 5 : ano.length >= 4 ? 4 : ano.length >= 2 ? 3 : ano.length === 1 ? 2 : 1;
  const m = valor >= 5_000_000 ? 5 : valor >= 1_000_000 ? 4 : valor >= 200_000 ? 3 : valor > 0 ? 2 : 1;
  const nota = Math.round(((r + f + m) / 15) * 100);
  const rotulo =
    r >= 4 && f >= 4
      ? "Campeão"
      : r >= 4 && f <= 2
        ? "Novo ou ocasional"
        : r <= 2 && f >= 3
          ? "Em risco"
          : r <= 2
            ? "Inativo"
            : "Fiel";
  return {
    pessoaId,
    tipo: "rfm",
    valor: nota,
    rotulo,
    motivos: [
      `Última compra há ${dias} dias (${nomeEmpresa(ultima.empresaId)}, ${dataBr(ultima.em)})`,
      `${ano.length} compra${ano.length === 1 ? "" : "s"} em 12 meses, em ${empresasAno} empresa${empresasAno === 1 ? "" : "s"}`,
      `${reais(valor)} em compras nos últimos 12 meses`,
    ],
    calculadoEm,
  };
}

/**
 * Próximas ações. Oferta entre empresas só com consentimento `compartilhamento_grupo`;
 * o limite de contatos do grupo continua sendo conferido no CRM antes do contato.
 */
export function proximasAcoes(entrada: {
  pessoaId: string;
  fatos: FatosPessoa;
  eventos: EventoLinhaDoTempo[];
  consentimentos: SituacaoConsentimento[];
  faltando: string[];
  empresas: EmpresaGrupo[];
  agora: Date;
}): Score[] {
  const { fatos, agora } = entrada;
  const calculadoEm = agora.toISOString();
  const nome = (id: string) => entrada.empresas.find((e) => e.id === id)?.nome ?? "empresa do grupo";
  const acoes: Score[] = [];
  if (fatos.qualidade < 70) {
    acoes.push({
      pessoaId: entrada.pessoaId,
      tipo: "acao:completar_cadastro",
      valor: 100 - fatos.qualidade,
      rotulo: "Completar o cadastro no próximo atendimento",
      motivos: [
        `Qualidade do cadastro em ${fatos.qualidade} de 100`,
        `Falta: ${entrada.faltando.slice(0, 3).join(", ") || "confirmar os dados"}`,
        `Cliente em ${fatos.empresas.length} empresa${fatos.empresas.length === 1 ? "" : "s"} do grupo`,
      ],
      calculadoEm,
    });
  }
  const concedidos = entrada.consentimentos.filter((c) => c.status === "concedido");
  for (const empresaId of fatos.empresas) {
    const daEmpresa = compras(entrada.eventos)
      .filter((e) => e.empresaId === empresaId)
      .sort((a, b) => b.em.localeCompare(a.em));
    const ultima = daEmpresa[0];
    if (!ultima) continue;
    const dias = Math.floor((agora.getTime() - new Date(ultima.em).getTime()) / DIA);
    const marketing = concedidos.find((c) => c.empresaId === empresaId && c.finalidade === "marketing_proprio");
    if (dias < 300 || !marketing) continue;
    acoes.push({
      pessoaId: entrada.pessoaId,
      tipo: `acao:recompra:${empresaId}`,
      valor: Math.min(100, Math.round(dias / 7)),
      rotulo: `Lembrete de retorno — ${nome(empresaId)}`,
      motivos: [
        `Última compra em ${nome(empresaId)} há ${dias} dias`,
        `${daEmpresa.length} compra${daEmpresa.length === 1 ? "" : "s"} registrada${daEmpresa.length === 1 ? "" : "s"} nessa empresa`,
        `Consentimento de marketing próprio vigente por ${NOME_CANAL[marketing.canal] ?? marketing.canal}`,
      ],
      calculadoEm,
    });
  }
  const compartilhamento = concedidos.find((c) => c.finalidade === "compartilhamento_grupo");
  const semVinculo = entrada.empresas.filter((e) => !fatos.empresas.includes(e.id));
  if (compartilhamento && semVinculo.length && fatos.empresas.length) {
    const alvo = semVinculo[0] as EmpresaGrupo;
    acoes.push({
      pessoaId: entrada.pessoaId,
      tipo: `acao:oferta_grupo:${alvo.id}`,
      valor: 40 + Math.min(40, fatos.compras12m * 10),
      rotulo: `Apresentar ${alvo.nome}`,
      motivos: [
        `Cliente de ${fatos.empresas.map(nome).join(" e ")}`,
        `Ainda sem relacionamento com ${alvo.nome}`,
        `Autorizou compartilhamento no grupo em ${nome(compartilhamento.empresaId)} (${dataBr(compartilhamento.decisivo.em)})`,
      ],
      calculadoEm,
    });
  }
  return acoes.sort((a, b) => b.valor - a.valor);
}

/** Operadores permitidos nos segmentos (sem acesso a nada fora dos fatos). */
const OPERADORES = new Set([
  "==",
  "!=",
  "===",
  "!==",
  ">",
  ">=",
  "<",
  "<=",
  "!",
  "!!",
  "and",
  "or",
  "if",
  "in",
  "var",
  "missing",
  "some",
  "all",
  "none",
  "+",
  "-",
  "*",
  "/",
  "%",
  "min",
  "max",
  "cat",
  "substr",
  "merge",
]);

export function validarRegra(regra: unknown): string | null {
  const visitar = (no: unknown): string | null => {
    if (Array.isArray(no)) {
      for (const x of no) {
        const e = visitar(x);
        if (e) return e;
      }
      return null;
    }
    if (no && typeof no === "object") {
      const chaves = Object.keys(no);
      if (chaves.length !== 1) return "Cada operação JsonLogic deve ter exatamente um operador.";
      const op = chaves[0] as string;
      if (!OPERADORES.has(op)) return `Operador não permitido: ${op}`;
      return visitar((no as Record<string, unknown>)[op]);
    }
    return null;
  };
  if (!regra || typeof regra !== "object" || !jsonLogic.is_logic(regra))
    return "A regra precisa ser um objeto JsonLogic.";
  const erro = visitar(regra);
  if (erro) return erro;
  try {
    jsonLogic.apply(regra as jsonLogic.RulesLogic, exemploFatos);
  } catch (e) {
    return `Regra inválida: ${(e as Error).message}`;
  }
  return null;
}

const exemploFatos: FatosPessoa = {
  empresas: [],
  tiposEmpresa: [],
  papeis: [],
  qualidade: 0,
  temDocumento: false,
  temEmail: false,
  temTelefone: false,
  recenciaDias: null,
  compras12m: 0,
  valor12mReais: 0,
  consentimentos: [],
};

export function segmentosDaPessoa(segmentos: Segmento[], fatos: FatosPessoa): Segmento[] {
  return segmentos.filter((s) => {
    try {
      return !!jsonLogic.apply(s.regra as jsonLogic.RulesLogic, fatos);
    } catch {
      return false;
    }
  });
}
