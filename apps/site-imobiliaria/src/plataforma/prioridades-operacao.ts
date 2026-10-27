interface ExecucaoFonte {
  estado: string;
  iniciadaEm: string;
  concluidaEm?: string;
  recebidos?: number;
  detalhe?: string;
}
export function avaliarFonte(modo: string, execucoes: ExecucaoFonte[], em: string) {
  const ordenadas = [...execucoes].sort((a, b) => b.iniciadaEm.localeCompare(a.iniciadaEm));
  const ultima = ordenadas[0],
    sucesso = ordenadas.find((e) => e.estado === "concluida");
  const idade = ultima ? Date.parse(em) - Date.parse(ultima.iniciadaEm) : null;
  let estado =
    modo === "aguardando_acesso_autorizado"
      ? "Aguardando acesso autorizado"
      : modo === "importacao_autorizada"
        ? "Depende de importação autorizada"
        : "Sem coleta registrada";
  if (ultima?.estado === "falha") estado = "Atenção: última tentativa falhou";
  else if (ultima?.estado === "executando")
    estado = idade !== null && idade > 300000 ? "Execução precisa de conferência" : "Coleta em andamento";
  else if (ultima?.estado === "concluida")
    estado =
      idade === null || !Number.isFinite(idade) || idade < -60000 || idade > 36 * 3600000
        ? "Coleta desatualizada"
        : "Última coleta concluída";
  if (modo === "importacao_autorizada" && ultima?.estado === "concluida")
    estado =
      idade !== null && Number.isFinite(idade) && idade >= -60000
        ? "Última importação registrada"
        : "Data da importação precisa de conferência";
  return { estado, ultima, sucesso };
}
interface NegocioPrioridade {
  etapa: string;
  ativa: boolean;
  revisaoPendente: boolean;
  fonteIndisponivel?: boolean;
  responsavelId?: string | null;
  prazo?: string | null;
  prazoFonte?: string;
  prazoFonteEm?: string;
  observadoEm: string;
  frente: string;
  proposta?: { validade: string } | null;
}
export function prioridadeNegocio(n: NegocioPrioridade, em: string) {
  if (["recebida", "perdida", "melhoria_concluida"].includes(n.etapa)) return null;
  if (n.etapa === "contratada") return { ordem: 5, motivo: "Acompanhar recebimentos e custos documentados" };
  const hoje = new Intl.DateTimeFormat("en-CA", {
    timeZone: "America/Cuiaba",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date(em));
  const idade = Date.parse(em) - Date.parse(n.observadoEm);
  if (!n.ativa || n.fonteIndisponivel || n.revisaoPendente)
    return { ordem: 0, motivo: "Revisar a fonte e as evidências antes de avançar" };
  if (
    !Number.isFinite(idade) ||
    idade < -60000 ||
    idade > (n.frente === "licitacao" ? 1 : 30) * 86400000 ||
    (n.prazoFonte && n.prazoFonte < hoje) ||
    (n.prazoFonteEm && Date.parse(n.prazoFonteEm) <= Date.parse(em))
  )
    return { ordem: 0, motivo: "Fonte vencida ou desatualizada: conferir antes de avançar" };
  if (n.proposta && n.proposta.validade < hoje) return { ordem: 1, motivo: "Revisar proposta vencida" };
  if (n.prazo && n.prazo < hoje) return { ordem: 1, motivo: "Prazo comercial vencido" };
  if (n.prazo === hoje || n.prazoFonte === hoje) return { ordem: 2, motivo: "Prazo comercial vence hoje" };
  if (!n.responsavelId) return { ordem: 3, motivo: "Definir responsável e próxima ação" };
  return {
    ordem: 4,
    motivo:
      n.etapa === "proposta"
        ? "Acompanhar decisão da proposta"
        : n.etapa === "qualificada"
          ? "Preparar o próximo passo da negociação"
          : "Conferir critérios e qualificar o sinal",
  };
}
interface FiscalConferencia {
  emailDisponivel: boolean;
  cadastroDisponivel: boolean;
  modo: string;
  perfil: unknown;
  pendenciasNfse: string[];
  notas: { estado: string }[];
  entregas: { estado: string }[];
}
export function conferirFiscal(d: FiscalConferencia) {
  return {
    requisitos: [
      { nome: "Armazenamento persistente", pronto: d.modo === "postgres" },
      { nome: "Consulta aos cadastros", pronto: d.cadastroDisponivel },
      { nome: "Perfil do emitente registrado", pronto: !!d.perfil },
      { nome: "Remetente de e-mail configurado", pronto: d.emailDisponivel },
    ],
    notasConferir: d.notas.filter((n) => ["incerta", "rejeitada", "processando", "enviando"].includes(n.estado)).length,
    entregasConferir: d.entregas.filter((e) =>
      ["incerto", "falhou", "bloqueado", "sem_email", "devolvido", "reclamado"].includes(e.estado),
    ).length,
    pendentes: d.entregas.filter((e) => ["pendente", "preparando", "enviando", "atrasado"].includes(e.estado)).length,
    aceitas: d.entregas.filter((e) => e.estado === "aceito").length,
    entregues: d.entregas.filter((e) => e.estado === "entregue").length,
  };
}
