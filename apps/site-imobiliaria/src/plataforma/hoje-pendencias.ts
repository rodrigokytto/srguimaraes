export interface PendenciaHoje {
  id: string;
  categoria: "estoque" | "pedido" | "documento" | "fonte";
  titulo: string;
  motivo: string;
  evidencia: string;
  prioridade: number;
  href: string;
  acao: string;
}
const data = (v?: string | Date | null) => {
  const d = v ? new Date(v) : null;
  return d && Number.isFinite(+d) ? d.toLocaleString("pt-BR", { timeZone: "America/Cuiaba" }) : "não registrado";
};
interface ItemEstoque {
  id: string;
  codigo: string;
  titulo: string;
  conferencia: {
    estado: "recente" | "vencida" | "alterado" | "sem_conferencia";
    em: string | Date | null;
    fonte: string | null;
  };
  pendencias: string[];
}
export function pendenciasEstoque(itens: ItemEstoque[]): PendenciaHoje[] {
  const motivos = {
    vencida: "Conferência de disponibilidade vencida",
    alterado: "Cadastro alterado após a conferência",
    sem_conferencia: "Sem conferência de disponibilidade registrada",
  };
  return itens.flatMap((i) =>
    i.conferencia.estado === "recente"
      ? []
      : [
          {
            id: `estoque:${i.id}`,
            categoria: "estoque" as const,
            titulo: `${i.codigo} · ${i.titulo}`,
            motivo: motivos[i.conferencia.estado],
            evidencia: `Conferência: ${data(i.conferencia.em)}. Validade: sete dias. Edição do anúncio não confirma disponibilidade.`,
            prioridade: i.conferencia.estado === "sem_conferencia" ? 3 : 1,
            href: `/plataforma/operacao-imobiliaria?imovel=${encodeURIComponent(i.id)}`,
            acao: "Conferir disponibilidade",
          },
        ],
  );
}
interface Execucao {
  estado: string;
  iniciadaEm: string;
  concluidaEm?: string;
  recebidos?: number;
}
interface Fonte {
  id: string;
  nome: string;
  modo: string;
  habilitado: boolean;
  ultima?: Execucao;
  sucesso?: Execucao;
}
export function pendenciasFontes(fontes: Fonte[], em: string): PendenciaHoje[] {
  return fontes.flatMap((f) => {
    if (!f.habilitado) return [];
    const ultima = f.ultima,
      idade = ultima ? Date.parse(em) - Date.parse(ultima.iniciadaEm) : null;
    let motivo = "",
      prioridade = 3;
    if (ultima && (idade === null || !Number.isFinite(idade) || idade < -60000))
      motivo = "Data da execução precisa de revisão";
    else if (ultima?.estado === "falha") {
      motivo = "Última tentativa de coleta falhou";
      prioridade = 1;
    } else if (ultima?.estado === "executando" && idade !== null && idade > 300000)
      motivo = "Execução precisa de conferência";
    else if (f.modo === "coleta_diaria" && ultima?.estado === "concluida" && idade !== null && idade > 36 * 3600000)
      motivo = "Coleta sem atualização há mais de 36 horas";
    else if (f.modo === "coleta_diaria" && !ultima) motivo = "Sem coleta registrada";
    if (!motivo) return [];
    return [
      {
        id: `fonte:${f.id}`,
        categoria: "fonte" as const,
        titulo: f.nome,
        motivo,
        evidencia: `Última tentativa: ${data(ultima?.iniciadaEm)}. Último sucesso: ${data(f.sucesso?.concluidaEm ?? f.sucesso?.iniciadaEm)}. Abertura deste painel não executa coleta.`,
        prioridade,
        href: `/plataforma/mercado?fonte=${encodeURIComponent(f.id)}#saude-fontes`,
        acao: "Revisar saúde da fonte",
      },
    ];
  });
}
export function ordenarPendencias(itens: PendenciaHoje[]) {
  return [...itens].sort((a, b) => a.prioridade - b.prioridade || a.id.localeCompare(b.id));
}
