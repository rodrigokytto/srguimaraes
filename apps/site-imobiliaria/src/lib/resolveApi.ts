/**
 * Resolve gravada no servidor. Substitui o que ficava no navegador (localStorage) e o protocolo sorteado.
 * Público: abrir pedido, acompanhar (protocolo + 4 últimos dígitos do telefone), catálogo e credenciamento.
 * Equipe: ordens, agenda, cobrança, pagamento, catálogo, técnicos e credenciamentos (login da plataforma).
 */
import { fetchPainel, SITE } from "./api";
import type { ItemCatalogoFiscal } from "./catalogoObras";

export type StatusOrdemResolve = "recebida" | "agendada" | "a_caminho" | "em_execucao" | "concluida" | "cancelada";
export type FaixaHorario = "manha" | "tarde" | "noite";

export const ROTULO_STATUS_RESOLVE: Record<StatusOrdemResolve, string> = {
  recebida: "Recebida",
  agendada: "Agendada",
  a_caminho: "Técnico a caminho",
  em_execucao: "Em execução",
  concluida: "Concluída",
  cancelada: "Cancelada",
};
export const ROTULO_FAIXA: Record<FaixaHorario, string> = { manha: "Manhã", tarde: "Tarde", noite: "Noite" };

export interface ItemCatalogoResolve {
  codigo: string;
  nome: string;
  categoria: string;
  unidade: string;
  precoCentavos: number;
  duracaoMinutos: number;
  garantiaDias: number;
  referenciaSinapi: { codigo: string; mes: string; precoCentavos: number } | null;
  ativo: boolean;
}

export interface OrdemResolve {
  protocolo: string;
  cliente: { nome: string; telefone: string; endereco: string; bairro: string; cidade: string };
  itens: { codigo: string | null; nome: string; quantidade: number; precoUnitarioCentavos: number | null }[];
  estimativaCentavos: number;
  valorCombinadoCentavos: number | null;
  preferencia: { data: string | null; faixa: FaixaHorario | null };
  agendamento: {
    data: string;
    faixa: FaixaHorario;
    tecnicoId: string;
    tecnicoNome: string;
    viatura: string | null;
  } | null;
  observacao: string;
  status: StatusOrdemResolve;
  cobranca: {
    link: string;
    registradaEm: string;
    provedor?: "asaas";
    asaasId?: string;
    pixCopiaECola?: string;
    pixQrCode?: string;
    valorCentavos?: number;
    vencimento?: string;
    ambiente?: "homologacao" | "producao";
    situacao?: "pendente" | "paga" | "cancelada";
  } | null;
  pagamento: { confirmadoEm: string; forma: string; autor: string } | null;
  origem: string;
  historico: { em: string; status: string; texto: string; autor: string }[];
  criadaEm: string;
}

export interface TecnicoResolve {
  id: string;
  nome: string;
  telefone: string;
  categorias: string[];
  tipo: "proprio" | "parceiro";
  ativo: boolean;
}

export interface CredenciamentoResolve {
  id: string;
  nome: string;
  documento: string;
  whatsapp: string;
  cidade: string;
  categorias: string[];
  status: "em_analise" | "aprovado" | "recusado";
  motivo: string | null;
  criadoEm: string;
}

export interface AcompanhamentoResolve {
  protocolo: string;
  status: StatusOrdemResolve;
  itens: { nome: string; quantidade: number; aOrcar: boolean }[];
  estimativaCentavos: number;
  valorCombinadoCentavos: number | null;
  agendamento: { data: string; faixa: FaixaHorario; tecnico: string } | null;
  cobranca: string | null;
  /** Pix copia e cola gerado pelo provedor (Asaas) enquanto a cobrança está pendente. */
  pixCopiaECola?: string | null;
  pago: boolean;
  linhaDoTempo: { em: string; status: string; texto: string }[];
}

async function publico<T>(caminho: string, corpo?: unknown): Promise<T> {
  const r = await fetch(
    caminho,
    corpo === undefined
      ? {}
      : {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify(corpo),
        },
  );
  const json = (await r.json().catch(() => ({}))) as { erro?: string };
  if (!r.ok) throw new Error(json.erro ?? "Não foi possível concluir agora. Tente pelo WhatsApp.");
  return json as T;
}

export const resolvePublico = {
  catalogo: () =>
    publico<{ itens: ItemCatalogoResolve[] }>(`/api/publico/resolve/catalogo?site=${encodeURIComponent(SITE)}`),
  abrirPedido: (dados: {
    nome: string;
    telefone: string;
    endereco: string;
    bairro: string;
    cidade?: string;
    servicos: { codigo: string | null; descricao: string; quantidade: number }[];
    preferencia?: { data: string | null; faixa: FaixaHorario | null };
    observacao?: string;
    consentimento: true;
  }) =>
    publico<{ protocolo: string; status: StatusOrdemResolve; estimativaCentavos: number; aOrcar: boolean }>(
      "/api/publico/resolve/ordens",
      { site: SITE, ...dados },
    ),
  acompanhar: (protocolo: string, final4: string) =>
    publico<AcompanhamentoResolve>("/api/publico/resolve/acompanhar", { site: SITE, protocolo, final4 }),
  credenciamento: (dados: {
    nome: string;
    documento: string;
    whatsapp: string;
    cidade: string;
    categorias: string[];
    consentimento: true;
  }) => publico<{ id: string; status: string }>("/api/publico/resolve/credenciamento", { site: SITE, ...dados }),
};

const P = "/api/resolve/equipe";
const enviar = (metodo: string, corpo: unknown): RequestInit => ({ method: metodo, body: JSON.stringify(corpo) });

export const resolveEquipe = {
  ordens: (status?: StatusOrdemResolve) =>
    fetchPainel<{ ordens: OrdemResolve[] }>(`${P}/ordens${status ? `?status=${status}` : ""}`),
  abrir: (dados: Parameters<typeof resolvePublico.abrirPedido>[0]) =>
    fetchPainel<OrdemResolve>(`${P}/ordens`, enviar("POST", dados)),
  agendar: (
    protocolo: string,
    dados: {
      data: string;
      faixa: FaixaHorario;
      tecnicoId: string;
      viatura: string | null;
      valorCombinadoCentavos: number | null;
    },
  ) => fetchPainel<{ ordem: OrdemResolve }>(`${P}/ordens/${protocolo}/agendar`, enviar("POST", dados)),
  status: (protocolo: string, status: StatusOrdemResolve, nota = "") =>
    fetchPainel<{ ordem: OrdemResolve }>(`${P}/ordens/${protocolo}/status`, enviar("POST", { status, nota })),
  cobranca: (protocolo: string, link: string) =>
    fetchPainel<{ ordem: OrdemResolve }>(`${P}/ordens/${protocolo}/cobranca`, enviar("POST", { link })),
  /** Cobrança da ordem no Asaas (Pix dinâmico e boleto do provedor); o CPF/CNPJ vai só ao provedor. */
  cobrancaAsaas: (protocolo: string, dados: { nomePagador: string; cpfCnpjPagador: string }) =>
    fetchPainel<{ ordem: OrdemResolve }>(`${P}/ordens/${protocolo}/cobranca-asaas`, enviar("POST", dados)),
  pagamento: (protocolo: string, forma: string) =>
    fetchPainel<{ ordem: OrdemResolve }>(`${P}/ordens/${protocolo}/pagamento`, enviar("POST", { forma })),
  nota: (protocolo: string, texto: string) =>
    fetchPainel<{ ordem: OrdemResolve }>(`${P}/ordens/${protocolo}/nota`, enviar("POST", { texto })),
  catalogo: () => fetchPainel<{ itens: ItemCatalogoResolve[] }>(`${P}/catalogo`),
  salvarItem: (
    item: Omit<ItemCatalogoResolve, "referenciaSinapi"> & {
      referenciaSinapi?: ItemCatalogoResolve["referenciaSinapi"];
    },
  ) => fetchPainel<{ item: ItemCatalogoResolve }>(`${P}/catalogo`, enviar("PUT", item)),
  tecnicos: () => fetchPainel<{ tecnicos: TecnicoResolve[] }>(`${P}/tecnicos`),
  salvarTecnico: (t: Partial<TecnicoResolve> & { nome: string; telefone: string; categorias: string[] }) =>
    fetchPainel<{ tecnico: TecnicoResolve }>(`${P}/tecnicos`, enviar("PUT", t)),
  credenciamentos: () => fetchPainel<{ pedidos: CredenciamentoResolve[] }>(`${P}/credenciamentos`),
  roteirizacao: (dados: unknown) =>
    fetchPainel<{ sucesso: boolean; rota: any }>(`${P}/roteirizacao`, enviar("POST", dados)),
  copiloto: (dados: { descricaoSintoma: string; localizacaoAmbiente?: string }) =>
    fetchPainel<RespostaCopilotoResolve>("/api/erp/resolve/copilot-patologias", enviar("POST", dados)),
  checklistViatura: (dados: unknown) =>
    fetchPainel<{ sucesso: boolean; checklist: any; viaturaAtualizada: any }>(
      `${P}/viaturas/checklist`,
      enviar("POST", dados),
    ),
  planos: () => fetchPainel<{ sucesso: boolean; planos: any[] }>(`${P}/planos`),
  /** NFS-e da ordem pelo módulo Fiscal (Focus NFe); o número só aparece quando o provedor autoriza. */
  emitirNfse: (protocolo: string, dados: { tomadorDocumento: string; tomadorEmail?: string }) =>
    fetchPainel<{ nfse: NfseResolve }>(`${P}/ordens/${protocolo}/nfse`, enviar("POST", dados)),
  consultarNfse: (protocolo: string) => fetchPainel<{ nfse: NfseResolve | null }>(`${P}/ordens/${protocolo}/nfse`),
  dreOperacional: (dados: unknown) =>
    fetchPainel<{ sucesso: boolean; dre: any }>(`${P}/dre-operacional`, enviar("POST", dados)),
  sinapiCargas: () =>
    fetchPainel<{ vigente: string | null; cargas: (ReferenciaSinapiResolve & { carregadaPor: string })[] }>(
      `${P}/sinapi/cargas`,
    ),
  carregarSinapi: (dados: {
    mes: string;
    fonte: string;
    uf: string;
    desoneracao: "desonerado" | "nao_desonerado";
    csv: string;
  }) =>
    fetchPainel<{ carga: ReferenciaSinapiResolve; lidos: number; ignoradas: number }>(
      `${P}/sinapi/carga`,
      enviar("PUT", dados),
    ),
  conversas: () => fetchPainel<{ conversas: ConversaResolveResumo[] }>(`${P}/conversas`),
  conversa: (id: string) =>
    fetchPainel<{ conversa: ConversaResolveResumo & { mensagens: MensagemConversaResolve[] } }>(`${P}/conversas/${id}`),
  abrirPedidoDaConversa: (
    id: string,
    dados: { nome: string; endereco: string; bairro: string; servicos: { descricao: string }[] },
  ) => fetchPainel<{ protocolo: string }>(`${P}/conversas/${id}/abrir-pedido`, enviar("POST", dados)),
  decidir: (id: string, aprovar: boolean, motivo = "") =>
    fetchPainel<{ pedido: CredenciamentoResolve }>(
      `${P}/credenciamentos/${id}/decidir`,
      enviar("POST", { aprovar, motivo }),
    ),
};

export const reaisCentavos = (c: number | null) =>
  c === null ? "a orçar" : (c / 100).toLocaleString("pt-BR", { style: "currency", currency: "BRL" });

/** Referência SINAPI carregada pela equipe no banco (mês, UF, regime e fonte); null antes da primeira carga. */
export interface ReferenciaSinapiResolve {
  mes: string;
  uf: string;
  desoneracao: "desonerado" | "nao_desonerado";
  fonte: string;
  total: number;
  insumos: number;
  composicoes: number;
  carregadaEm: string;
}
export interface ItemSinapiResolve {
  codigo: string;
  tipo: "insumo" | "composicao";
  descricao: string;
  unidade: string;
  precoCentavos: number;
  mes: string;
}

/** Tabela SINAPI vigente da loja, lida do servidor (substitui o JSON estático de 7.500 itens). */
export async function carregarSinapiResolve(
  sinal?: AbortSignal,
  recarregar = false,
): Promise<{ referencia: ReferenciaSinapiResolve | null; itens: ItemSinapiResolve[] }> {
  const r = await fetch(`/api/publico/resolve/sinapi?site=${encodeURIComponent(SITE)}&porPagina=10000`, {
    signal: sinal,
    cache: recarregar ? "reload" : "default",
  });
  if (!r.ok) throw new Error("Tabela SINAPI indisponível no momento.");
  const j = (await r.json()) as { referencia: ReferenciaSinapiResolve | null; itens: ItemSinapiResolve[] };
  return { referencia: j.referencia, itens: Array.isArray(j.itens) ? j.itens : [] };
}

/** Converte o item SINAPI gravado para o formato de busca do catálogo (sem dado fiscal inventado). */
export function sinapiParaItemCatalogo(i: ItemSinapiResolve, ref: ReferenciaSinapiResolve): ItemCatalogoFiscal {
  return {
    id: `sinapi-${i.mes}-${i.codigo}`,
    cod: i.codigo,
    tipo: i.tipo === "composicao" ? "servico" : "material",
    cat: `SINAPI ${ref.uf} ${ref.mes}`,
    desc: i.descricao,
    un: i.unidade,
    preco: i.precoCentavos / 100,
    ncm: "",
    cfop: "",
    cnae: "",
    issqn: 0,
    icms: 0,
    csosn: "",
    pis: 0,
    cofins: 0,
    conta: "",
    especificacao: `Referência SINAPI ${ref.uf} ${ref.mes} (${ref.desoneracao === "desonerado" ? "desonerado" : "não desonerado"}) · fonte: ${ref.fonte}`,
  };
}

export interface MensagemConversaResolve {
  id: string;
  de: "cliente" | "bot" | "equipe";
  texto: string;
  em: string;
  enviada?: boolean;
  motivo?: string;
}
export interface ConversaResolveResumo {
  id: string;
  telefone: string;
  ultimaMensagem: MensagemConversaResolve | null;
  triagem: { categoria: string; urgencia: string; alerta: boolean; motor: string; iaReal: boolean } | null;
  consentimento: { em: string } | null;
  protocolo: string | null;
  atualizadaEm: string;
}

export interface RespostaCopilotoResolve {
  origem: "ia" | "regra";
  motor: string;
  baseHistorica: number;
  diagnostico: {
    causaProvavel: string | null;
    procedimento: string[];
    servicos: { codigo: string; nome: string; precoCentavos: number }[];
    perguntas: string[];
    confianca: string;
  } | null;
  casos: {
    protocolo: string;
    servicos: { nome: string }[];
    laudo: { diagnostico: string; solucao: string } | null;
    valorCentavos: number | null;
  }[];
  referenciaHistorica: { mediaCentavos: number; casos: number } | null;
  avisos: string[];
}

export interface NfseResolve {
  id: string;
  estado: "rascunho" | "enviando" | "processando" | "autorizada" | "rejeitada" | "incerta" | "cancelada";
  numero?: string | null;
  verificacao?: string | null;
  mensagem?: string | null;
  ambiente?: "homologacao" | "producao";
}
