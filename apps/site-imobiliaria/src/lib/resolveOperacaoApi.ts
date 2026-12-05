/**
 * Operação da Resolve gravada no servidor: app do técnico, roteiro, garantia, avaliações, planos preventivos,
 * repasses, financeiro/metas, almoxarifado e viaturas. Cada chamada devolve o que o servidor respondeu.
 */
import { chamar } from "../plataforma/operacao/api";
import { SITE } from "./api";
import type { OrdemResolve } from "./resolveApi";

export interface ExecucaoResolve {
  protocolo: string;
  checklist: { item: string; feito: boolean; obs: string }[];
  fotos: { id: string; tipo: "antes" | "depois" | "outro"; legenda: string; em: string; autor: string }[];
  materiais: { materialId: string; nome: string; unidade: string; quantidade: number; custoUnitarioCentavos: number }[];
  laudo: { diagnostico: string; solucao: string; recomendacoes: string } | null;
  assinatura: { nome: string; dataUrl: string; em: string; hashSha256: string } | null;
  geo: { latitude: number; longitude: number } | null;
  aCaminhoEm: string | null;
  inicioEm: string | null;
  fimEm: string | null;
  garantias: { item: string; dias: number; validaAte: string }[];
  garantiaDe: string | null;
  garantiasAcionadas: string[];
}

export interface MaterialResolve {
  id: string;
  codigo: string;
  nome: string;
  unidade: string;
  custoCentavos: number;
  estoqueMinimo: number;
  saldo: number;
  ativo: boolean;
}

export interface ViaturaResolve {
  id: string;
  placa: string;
  modelo: string;
  tecnicoId: string | null;
  kmAtual: number;
  proximaRevisaoKm: number | null;
  ativo: boolean;
}

export interface PlanoPreventivo {
  id: string;
  cliente: { nome: string; telefone: string; endereco: string; bairro: string; cidade: string };
  itens: { codigo: string | null; descricao: string; quantidade: number }[];
  periodicidadeMeses: number;
  valorMensalCentavos: number;
  proximaVisita: string;
  ativo: boolean;
  ordensGeradas: string[];
}

export interface AvaliacaoResolve {
  protocolo: string;
  nota: number;
  comentario: string;
  autorizaPublicar: boolean;
  oculta: boolean;
  resposta: string | null;
  nomePublico: string;
  bairro: string;
  servico: string;
  em: string;
}

export interface RotaDia {
  data: string;
  base: { latitude: number; longitude: number; endereco: string } | null;
  kmEstimado: number;
  paradas: {
    ordem: number;
    protocolo: string;
    status: string;
    faixa: string | null;
    cliente: string;
    endereco: string;
    servicos: string[];
    localizacao: "marcada" | "sem_local";
    kmDesdeAnterior: number | null;
  }[];
  linkMapa: string | null;
  observacao: string | null;
}

export interface RepasseLinha {
  protocolo: string;
  tecnicoId: string;
  tecnico: string;
  baseCentavos: number;
  percentual: number | null;
  brutoCentavos?: number | null;
  issRetidoCentavos?: number | null;
  valorCentavos: number | null;
  chavePix?: string | null;
  /** Transferência Pix solicitada no Asaas, aguardando o aviso de concluída. */
  transferencia?: { id: string; em: string } | null;
  status: "pendente" | "pago";
  pagoEm: string | null;
  referencia: string | null;
  pendencia: string | null;
}

export interface FinanceiroResolve {
  mes: string;
  receitaCentavos: number;
  repassesCentavos: number;
  materiaisCentavos: number;
  margemCentavos: number;
  margemPct: number | null;
  ordensPagas: number;
  ordensConcluidas: number;
  ticketMedioCentavos: number | null;
  aReceberCentavos: number;
  porCategoria: { categoria: string; receitaCentavos: number }[];
  meta: {
    mes: string;
    receitaCentavos: number;
    ordensConcluidas: number;
    receitaAtingidaPct: number | null;
    ordensAtingidaPct: number | null;
  } | null;
}

export interface CurvaAbc {
  dias: number;
  itens: {
    materialId: string;
    nome: string;
    unidade: string;
    quantidade: number;
    valor: number;
    participacaoPct: number;
    acumuladoPct: number;
    classe: "A" | "B" | "C";
  }[];
  abaixoDoMinimo: { id: string; nome: string; saldo: number; minimo: number; unidade: string }[];
}

const T = "/api/resolve/tecnico";
const E = "/api/resolve/equipe";

export const tecnicoApi = {
  ordens: (data?: string, tecnicoId?: string) => {
    const q = new URLSearchParams();
    if (data) q.set("data", data);
    if (tecnicoId) q.set("tecnicoId", tecnicoId);
    return chamar<{ data: string; ordens: OrdemResolve[] }>(`${T}/ordens?${q}`);
  },
  detalhe: (p: string) => chamar<{ ordem: OrdemResolve; execucao: ExecucaoResolve }>(`${T}/ordens/${p}`),
  aCaminho: (p: string) => chamar<{ ordem: OrdemResolve }>(`${T}/ordens/${p}/a-caminho`, { corpo: {} }),
  iniciar: (p: string, geo: { latitude: number; longitude: number } | null) =>
    chamar<{ ordem: OrdemResolve }>(`${T}/ordens/${p}/iniciar`, { corpo: geo ?? {} }),
  checklist: (p: string, itens: ExecucaoResolve["checklist"]) =>
    chamar<{ execucao: ExecucaoResolve }>(`${T}/ordens/${p}/checklist`, { corpo: { itens } }),
  foto: (p: string, tipo: "antes" | "depois" | "outro", dataUrl: string, legenda: string, envioId?: string) =>
    chamar<{ fotos: ExecucaoResolve["fotos"] }>(`${T}/ordens/${p}/fotos`, {
      corpo: { tipo, dataUrl, legenda, envioId },
    }),
  removerFoto: (p: string, id: string) => chamar<{ ok: true }>(`${T}/ordens/${p}/fotos/${id}`, { metodo: "DELETE" }),
  laudo: (p: string, laudo: NonNullable<ExecucaoResolve["laudo"]>) =>
    chamar<{ execucao: ExecucaoResolve }>(`${T}/ordens/${p}/laudo`, { corpo: laudo }),
  assinatura: (p: string, nome: string, dataUrl: string) =>
    chamar<{ execucao: ExecucaoResolve }>(`${T}/ordens/${p}/assinatura`, { corpo: { nome, dataUrl } }),
  material: (p: string, materialId: string, quantidade: number) =>
    chamar<{ execucao: ExecucaoResolve }>(`${T}/ordens/${p}/materiais`, { corpo: { materialId, quantidade } }),
  concluir: (p: string) => chamar<{ ordem: OrdemResolve }>(`${T}/ordens/${p}/concluir`, { corpo: {} }),
  materiais: () => chamar<{ materiais: MaterialResolve[] }>(`${T}/materiais`),
};

export const operacaoResolveApi = {
  rota: (data: string, tecnicoId: string) =>
    chamar<RotaDia>(`${E}/rota?data=${data}&tecnicoId=${encodeURIComponent(tecnicoId)}`),
  config: () => chamar<{ base: RotaDia["base"] }>(`${E}/config`),
  salvarConfig: (base: RotaDia["base"]) =>
    chamar<{ base: RotaDia["base"] }>(`${E}/config`, { metodo: "PUT", corpo: { base } }),
  marcarLocal: (p: string, latitude: number, longitude: number) =>
    chamar<{ geo: unknown }>(`${E}/ordens/${p}/local`, { corpo: { latitude, longitude } }),
  acionarGarantia: (p: string, defeito: string) =>
    chamar<{ ordem: OrdemResolve }>(`${E}/ordens/${p}/acionar-garantia`, { corpo: { defeito } }),
  avaliacoes: () => chamar<{ avaliacoes: AvaliacaoResolve[] }>(`${E}/avaliacoes`),
  moderar: (p: string, dados: { oculta?: boolean; resposta?: string | null }) =>
    chamar<{ avaliacao: AvaliacaoResolve }>(`${E}/avaliacoes/${p}/moderar`, { corpo: dados }),
  planos: () =>
    chamar<{ planos: PlanoPreventivo[]; receitaRecorrenteMensalCentavos: number; ativos: number }>(`${E}/planos`),
  salvarPlano: (p: Omit<PlanoPreventivo, "id" | "ordensGeradas"> & { id?: string; consentimento: true }) =>
    chamar<{ plano: PlanoPreventivo }>(`${E}/planos`, { metodo: "PUT", corpo: p }),
  gerarOrdensPlanos: () => chamar<{ ate: string; ordens: string[] }>(`${E}/planos/gerar-ordens`, { corpo: {} }),
  repasses: () => chamar<{ repasses: RepasseLinha[]; pendenteCentavos: number }>(`${E}/repasses`),
  configRepasse: (tecnicoId: string, percentual: number, chavePix: string | null) =>
    chamar(`${E}/repasses/config`, { metodo: "PUT", corpo: { tecnicoId, percentual, chavePix } }),
  pagarRepasse: (p: string, forma: "pix" | "transferencia" | "dinheiro", referencia: string) =>
    chamar(`${E}/repasses/${p}/pagar`, { corpo: { forma, referencia } }),
  /** Pix pela transferência do Asaas (vira pago só com o aviso do Asaas). */
  transferirRepasse: (p: string) => chamar(`${E}/repasses/${p}/pagar`, { corpo: { forma: "pix_asaas" } }),
  parametros: () => chamar<{ parametros: ParametrosResolve | null; pendencias: string[] }>(`${E}/parametros`),
  salvarParametros: (p: Omit<ParametrosResolve, "atualizadoEm" | "atualizadoPor">) =>
    chamar<{ parametros: ParametrosResolve }>(`${E}/parametros`, { metodo: "PUT", corpo: p }),
  financeiro: (mes: string) => chamar<FinanceiroResolve>(`${E}/financeiro?mes=${mes}`),
  salvarMeta: (mes: string, receitaCentavos: number, ordensConcluidas: number) =>
    chamar(`${E}/metas`, { metodo: "PUT", corpo: { mes, receitaCentavos, ordensConcluidas } }),
  materiais: () => chamar<{ materiais: MaterialResolve[] }>(`${E}/materiais`),
  salvarMaterial: (m: Partial<MaterialResolve> & { codigo: string; nome: string; custoCentavos: number }) =>
    chamar<{ material: MaterialResolve }>(`${E}/materiais`, { metodo: "PUT", corpo: m }),
  entrada: (id: string, quantidade: number, documento: string, custoCentavos?: number) =>
    chamar(`${E}/materiais/${id}/entrada`, { corpo: { quantidade, documento, custoCentavos } }),
  curvaAbc: (dias = 90) => chamar<CurvaAbc>(`${E}/materiais/curva-abc?dias=${dias}`),
  viaturas: () => chamar<{ viaturas: ViaturaResolve[] }>(`${E}/viaturas`),
  salvarViatura: (v: Partial<ViaturaResolve> & { placa: string; modelo: string; kmAtual: number }) =>
    chamar<{ viatura: ViaturaResolve }>(`${E}/viaturas`, { metodo: "PUT", corpo: v }),
};

/** Consultas do cliente (protocolo + 4 últimos dígitos do telefone), sem login. */
export const resolveClienteApi = {
  garantia: (protocolo: string, final4: string) =>
    chamar<{
      protocolo: string;
      concluida: boolean;
      concluidaEm: string | null;
      garantias: { item: string; dias: number; validaAte: string; vigente: boolean }[];
      comoAcionar: string;
    }>("/api/publico/resolve/garantia", { corpo: { site: SITE, protocolo, final4 } }),
  avaliar: (protocolo: string, final4: string, nota: number, comentario: string, autorizaPublicar: boolean) =>
    chamar<{ ok: true }>("/api/publico/resolve/avaliar", {
      corpo: { site: SITE, protocolo, final4, nota, comentario, autorizaPublicar },
    }),
  avaliacoes: () =>
    chamar<{
      media: number | null;
      total: number;
      avaliacoes: Omit<AvaliacaoResolve, "protocolo" | "autorizaPublicar" | "oculta">[];
    }>(`/api/publico/resolve/avaliacoes?site=${encodeURIComponent(SITE)}`),
};

/** Reduz a foto no aparelho (lado maior 1280 px, JPEG 0,72) antes de enviar. */
export async function reduzirFoto(arquivo: File, lado = 1280, qualidade = 0.72): Promise<string> {
  const url = URL.createObjectURL(arquivo);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const i = new Image();
      i.onload = () => resolve(i);
      i.onerror = () => reject(new Error("Não foi possível ler a imagem."));
      i.src = url;
    });
    const escala = Math.min(1, lado / Math.max(img.width, img.height));
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(img.width * escala);
    canvas.height = Math.round(img.height * escala);
    canvas.getContext("2d")?.drawImage(img, 0, 0, canvas.width, canvas.height);
    return canvas.toDataURL("image/jpeg", qualidade);
  } finally {
    URL.revokeObjectURL(url);
  }
}

export const centavos = (c: number | null | undefined) =>
  typeof c === "number" ? (c / 100).toLocaleString("pt-BR", { style: "currency", currency: "BRL" }) : "—";

/** Parâmetros financeiros e fiscais da Resolve gravados pela empresa. */
export interface ParametrosResolve {
  taxaPlataformaPct: number | null;
  issRetidoPct: number | null;
  nfse: {
    razaoSocial: string;
    cnpj: string;
    inscricaoMunicipal: string;
    codigoMunicipio: string;
    itemListaServico: string;
    codigoTributarioMunicipio: string;
    aliquotaIssPct: number;
    optanteSimples: boolean;
  } | null;
  atualizadoEm: string;
  atualizadoPor: string;
}
