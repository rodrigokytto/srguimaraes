import type { projetarSinais } from "./sinais-publicos.ts";

type Sinais = ReturnType<typeof projetarSinais>;
export interface Acompanhamento {
  id: string;
  registroId: string;
  tipo: "prazo" | "etapa" | "execucao" | "vigencia" | "planejamento";
  prioridade: "Prazo próximo" | "Conferir situação" | "Preparar análise";
  titulo: string;
  cidades: string[];
  fonte: string;
  motivo: string;
  acao: string;
  data: string | null;
  observadoEm: string | null;
  confirmarAtualidade: boolean;
  url: string;
}
const DIA = 86400000;
const normalizar = (s: string) =>
  s
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .toLowerCase();
/** Regras de triagem documental, sem inferir atraso físico ou disponibilidade comercial. */
export function construirAcompanhamento(sinais: Sinais, agora: Date): Acompanhamento[] {
  const hoje = new Intl.DateTimeFormat("en-CA", {
    timeZone: "America/Cuiaba",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(agora);
  const idade = (data: string | null | undefined) => (data ? (agora.getTime() - Date.parse(data)) / DIA : Infinity);
  const itens: Acompanhamento[] = [];
  const coletaEditais = sinais.fontes.find((f) => f.id === "pncp")?.coletadoEm ?? null;
  for (const e of sinais.editais) {
    const dias = (Date.parse(e.encerraEm) - agora.getTime()) / DIA;
    if (!(dias > 0 && dias <= 15)) continue;
    itens.push({
      id: `prazo:${e.id}`,
      registroId: e.id,
      tipo: "prazo",
      prioridade: "Prazo próximo",
      titulo: e.objeto,
      cidades: [e.cidade],
      fonte: "Editais PNCP",
      motivo: `Encerramento informado nos próximos ${dias <= 7 ? "7" : "15"} dias.`,
      acao: "Conferir edital, retificações, habilitação e capacidade antes de decidir participar.",
      data: e.encerraEm,
      observadoEm: coletaEditais,
      confirmarAtualidade: idade(coletaEditais) > 1,
      url: e.url,
    });
  }
  for (const p of sinais.projetos) {
    const observadoEm = p.observadoEm ?? sinais.fontes.find((f) => f.id === p.fonte)?.coletadoEm ?? null;
    const base = {
      registroId: p.id,
      titulo: p.objeto,
      cidades: p.municipios.map((m) => m.cidade),
      fonte: {
        obrasgov: "Obrasgov",
        contratos: "Contratos PNCP",
        pca: "Planejamento PCA",
        transferegov: "Propostas Transferegov",
      }[p.fonte],
      observadoEm,
      confirmarAtualidade: idade(observadoEm) > 30,
      url: p.url,
    };
    const adicionar = (
      tipo: Acompanhamento["tipo"],
      prioridade: Acompanhamento["prioridade"],
      motivo: string,
      acao: string,
      data: string | null,
    ) => itens.push({ ...base, id: `${tipo}:${p.fonte}:${p.id}`, tipo, prioridade, motivo, acao, data });
    const etapa = normalizar(p.etapa);
    if (p.fonte === "obrasgov" && /paralisad|inacabad/.test(etapa)) {
      adicionar(
        "etapa",
        "Conferir situação",
        `Etapa declarada na fonte: ${p.etapa}.`,
        "Conferir situação atual, motivo e eventual contratação para retomada no órgão responsável.",
        p.execucaoEm,
      );
    } else if (p.fonte === "obrasgov" && /execucao|andamento/.test(etapa) && idade(p.execucaoEm) > 90) {
      adicionar(
        "execucao",
        "Conferir situação",
        p.execucaoEm
          ? "Referência de execução física há mais de 90 dias."
          : "Execução sem data de referência consolidada.",
        "Buscar atualização da execução física e confirmar a etapa com o órgão responsável.",
        p.execucaoEm,
      );
    }
    if (p.fonte === "contratos" && p.previsao && p.previsao < hoje) {
      adicionar(
        "vigencia",
        "Conferir situação",
        "Data prevista de fim da vigência já passou.",
        "Consultar aditivos e situação contratual. O término previsto não comprova conclusão física.",
        p.previsao,
      );
    }
    if (p.fonte === "pca" && p.previsao) {
      const dias = (Date.parse(p.previsao) - Date.parse(hoje)) / DIA;
      if (dias >= 0 && dias <= 180)
        adicionar(
          "planejamento",
          "Preparar análise",
          "Contratação desejada no planejamento nos próximos 180 dias.",
          "Validar demanda, orçamento e eventual edital publicado antes de mobilizar recursos.",
          p.previsao,
        );
    }
  }
  const ordem = { "Prazo próximo": 0, "Conferir situação": 1, "Preparar análise": 2 };
  return itens.sort(
    (a, b) =>
      ordem[a.prioridade] - ordem[b.prioridade] ||
      (a.data ?? "9999").localeCompare(b.data ?? "9999") ||
      a.id.localeCompare(b.id),
  );
}
