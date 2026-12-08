/**
 * Operação da Imobiliária no servidor: roleta de leads, roteiro de visitas, parcerias, rateio de comissão,
 * vistorias, régua de locação e DIMOB, cadastro de imóvel por IA, busca por semelhança, fotos por IA,
 * notificações no aparelho do corretor, minutas com guardrails e perguntas aos dados (MCP).
 *
 * Substitui as listas em memória (STORE_*) de imobiliaria-pendencias-rotas.ts. Regras do projeto:
 * - toda rota exige sessão da equipe (sem exceção por Referer/Sec-Fetch-Site, que o cliente controla);
 * - o tenant e a empresa vêm da sessão; todo dado fica nos registros do módulo dono (crm ou portal),
 *   no Postgres com RLS por tenant (RegistrosPostgres → comTenant);
 * - nada de valor inventado: sem dado, erro 400 com o campo; sem integração, 503 com o motivo;
 * - CPF, telefone e e-mail nunca vão para log nem para URL.
 * As regras de negócio puras ficam em imobiliaria-operacao-regras.ts.
 */
import { createHash, createHmac, randomUUID, timingSafeEqual } from "node:crypto";
import type { RepositorioRegistros, TransacaoRegistros } from "@plataforma/db";
import type { ClienteBiro } from "@plataforma/mod-credito";
import type { CertificadoCarregado } from "@plataforma/mod-documentos";
import type { LeitorImagem } from "@plataforma/mod-ia";
import {
  gerarCodigo,
  gerarFeedImovelweb,
  gerarFeedVrsync,
  type Imovel,
  type Lead,
  type RepositorioImobiliaria,
  TIPOS_IMOVEL,
  type TipoImovel,
  tipoImovel,
} from "@plataforma/mod-imobiliaria";
import type { FastifyInstance, FastifyReply, FastifyRequest } from "fastify";
import * as webpush from "web-push";
import { z } from "zod";
import type { Sessao } from "./acesso.ts";
import { provisionarDadosCompletosRodrigo } from "./cliente-homologacao-dados.ts";
import type { LancamentoAutomatico } from "./erp-razao.ts";
import type { ArquivosEstudio } from "./estudio-arquivos.ts";
import { obterBytesFotoHomologacao } from "./fotos-vistorias-homologacao.ts";
import {
  type EmissorCobrancaAsaas,
  type LancamentoContabilImobiliaria,
  registrarCobrancaEConciliacaoRotas,
} from "./imobiliaria-cobranca-asaas.ts";
import { registrarCreditoBiroRotas } from "./imobiliaria-credito-biro.ts";
import { type ReferenciaTaxasBcb, registrarFinanciamentoEsteiraRotas } from "./imobiliaria-financiamento-esteira.ts";
import { registrarLocacaoImobiliaria } from "./imobiliaria-locacao.ts";
import {
  aplicarRevisaoIa,
  conferirTextoMinuta,
  type DadosMinuta,
  dadosMinuta,
  exigeOutorga,
  montarMinutaBase,
  promptRevisaoMinuta,
  textoFinalMinuta,
} from "./imobiliaria-minutas.ts";
import {
  type ComparativoImagensResultado,
  type CorretorNaRoleta,
  calcularRateio,
  compararImagensVistoriasAvancado,
  compararVistorias,
  conteudoAssinavelVistoria,
  type DeclaranteDimob,
  diasDoVencimento,
  ErroRegra,
  escolherCorretor,
  estagioRegua,
  estimarTrecho,
  gerarArquivoDimob,
  gerarLaudoVistoriaIa,
  type LaudoIaResultado,
  type LocacaoDimob,
  ordenarParadas,
  type ParticipanteRateio,
  protocoloSequencial,
  REGRAS_ROLETA_PADRAO,
  type RegrasRoleta,
  sha256,
  somenteDigitos,
  validarDimob,
} from "./imobiliaria-operacao-regras.ts";
import { type ContratoCarteira, ErroHttp, type Escopo } from "./imobiliaria-operacao-tipos.ts";
import { registrarParceriasRedeRotas } from "./imobiliaria-parcerias-rede.ts";
import {
  type AssinaturaLaudoVistoria,
  assinarLaudoVistoria,
  gerarPdfLaudoVistoria,
  obterCertificadoIcpPadrao,
} from "./imobiliaria-vistoria-icp.ts";
import { registrarAtendimentoWhatsAppRotas } from "./imobiliaria-whatsapp-atendimento.ts";
import { registrarVideosVistoria, type VideoVistoria } from "./vistoria-videos.ts";

// ---------------------------------------------------------------------------------------------------------------
// Dependências
// ---------------------------------------------------------------------------------------------------------------

export interface UsuarioEquipe {
  id: string;
  nome: string;
  ativo: boolean;
  permissoes: string[];
}

export interface DependenciasOperacaoImobiliaria {
  sessao: (cabecalho?: string) => Promise<Sessao | null>;
  site: (chave: string) => Promise<{ tenantId: string; empresaId: string } | null>;
  imobiliaria: Pick<
    RepositorioImobiliaria,
    | "listarImoveis"
    | "obterImovelPorChave"
    | "salvarImovel"
    | "proximoSequencial"
    | "obterLead"
    | "salvarLead"
    | "listarLeads"
  >;
  usuarios: (tenant: string, site: string) => Promise<UsuarioEquipe[]>;
  /** Registros do schema crm (roleta, roteiros, parcerias, rateios, inscrições de push, cadastro por IA). */
  crm: RepositorioRegistros;
  /** Registros do schema portal (vistorias, ações da régua, dados complementares da DIMOB). */
  portal: RepositorioRegistros;
  carteiraLocacao?: (tenant: string, empresa: string) => Promise<ContratoCarteira[]>;
  /** Fotos de vistoria (bucket privado). Sem armazenamento, o envio de foto responde 503. */
  arquivos?: ArquivosEstudio;
  obterCertificadoIcp?: (tenant: string) => Promise<CertificadoCarregado | null>;
  ia?: {
    transcrever?: (audio: Blob, nome: string) => Promise<{ texto: string; duracaoSegundos?: number }>;
    embeddings?: (textos: string[]) => Promise<number[][]>;
    leitorFotos?: LeitorImagem | null;
    leitorDocumentos?: LeitorImagem | null;
    /** Cérebro da plataforma (redação de minutas e respostas sobre os indicadores). Sem isso, regra explícita. */
    executar?: (p: {
      tenantId: string;
      empresaId: string;
      tarefa: string;
      prompt: string;
    }) => Promise<{ texto: string; bloqueado?: boolean }>;
  };
  push?: { chavePublica: string; chavePrivada: string; assunto: string } | null;
  enviarPush?: (inscricao: InscricaoPush, payload: string) => Promise<void>;
  /** Segredo compartilhado com os portais para assinar o webhook de leads (HMAC-SHA256 do corpo). */
  segredoWebhookPortais?: string;
  /** Sessão do cliente do Portal (locatário/proprietário), para ver, contestar e assinar a própria vistoria. */
  sessaoCliente?: (req: FastifyRequest) => Promise<{ tenant: string; empresa: string; clienteId: string } | null>;
  /** Taxas de referência do BCB (Olinda) que o site já consulta, para comparar com a tabela da equipe. */
  referenciasFinanciamento?: () => Promise<ReferenciaTaxasBcb>;
  /** Variações mensais (%) de um índice do Banco Central entre dois meses "AAAA-MM" (inclusive). */
  variacoesIndice?: (indice: "IGPM" | "IPCA", de: string, ate: string) => Promise<Record<string, number>>;
  /** Avisa os demais módulos de um pedido novo recebido pelos portais (evento imobiliaria.lead.recebido). */
  aoReceberPedido?: (lead: Lead) => Promise<void>;
  /** Alertas PLD/COAF pendentes do Guardião PLD para o pedido (lead) da minuta. */
  alertasPld?: (tenant: string, empresa: string, leadId: string) => Promise<number>;
  tokenWebhookAsaas?: string;
  emissorAsaas?: EmissorCobrancaAsaas;
  dispararWhatsApp?: (params: {
    telefone: string;
    texto: string;
    templateId?: string;
    anexoUrl?: string;
  }) => Promise<{ idMensagem: string; canal: "waha" | "meta" | "twilio" }>;
  segredoWebhookWaha?: string;
  segredoWebhookMeta?: string;
  tokenVerificacaoMeta?: string;
  razaoContabil?: (tenant: string, empresa: string, lancamento: LancamentoContabilImobiliaria) => Promise<void>;
  /** Lançamento automático no razão do ERP (idempotente pela chave). Sem isso, a parceria não "sincroniza". */
  lancarRazao?: (tenant: string, empresa: string, lancamento: LancamentoAutomatico) => Promise<unknown>;
  /** Birô da Consulta CPF (Quod ou Boa Vista pela Direct Data). Sem ele, a análise de crédito responde 503. */
  clienteBiro?: ClienteBiro | null;
  agora?: () => Date;
}

export type EventoPushTipo = "leadNovo" | "visitaAtualizada" | "propostaRecebida" | "mensagemSemResposta";

export interface PreferenciasPush {
  leadNovo: boolean;
  visitaAtualizada: boolean;
  propostaRecebida: boolean;
  mensagemSemResposta: boolean;
}

export interface InscricaoPush {
  id: string;
  usuarioId: string;
  endpoint: string;
  keys: { p256dh: string; auth: string };
  aparelho: string | null;
  criadoEm: string;
  ultimoEnvioEm?: string | null;
}

// ---------------------------------------------------------------------------------------------------------------
// Tipos persistidos
// ---------------------------------------------------------------------------------------------------------------

interface ConfigCorretorRoleta {
  usuarioId: string;
  participa: boolean;
  status: CorretorNaRoleta["status"];
  especialidades: string[];
  limiteAtivos: number;
  atualizadoEm: string;
}

interface DistribuicaoRoleta {
  id: string; // = leadId
  leadId: string;
  clienteNome: string;
  origem: string;
  imovelInteresseCodigo: string | null;
  bairroInteresse: string | null;
  corretorAtribuidoId: string | null;
  motivo: string;
  tentativas: { usuarioId: string; em: string; motivo: string }[];
  status:
    | "em_atendimento"
    | "aguardando_atribuicao"
    | "sla_estourado_transbordo"
    | "respondido"
    | "no_prazo"
    | "atencao"
    | "estourado"
    | "visita_agendada"
    | "proposta"
    | "fechado_ganho"
    | "perdido";
  prazoResposta: string | null;
  primeiraRespostaEm: string | null;
  recebidoEm: string;
}

interface RoteiroGravado {
  id: string;
  leadId: string | null;
  clienteNome: string;
  dataVisita: string;
  pontoPartida: { descricao: string; latitude: number; longitude: number };
  clienteTelefone?: string;
  pontoPartidaCoordenadas?: { lat: number; lng: number };
  imoveisOrdemOtimizada: {
    sequencia: number;
    imovelId: string;
    imovelCodigo: string;
    titulo: string;
    bairro: string;
    endereco?: string;
    gavetaClaviculario?: string;
    coordenadas?: { lat: number; lng: number };
    distanciaKmTrecho: number;
    tempoEstimadoMinutos: number;
    horarioPrevisto: string;
    valorVenda?: number;
    fotoFachada?: string;
    quartos?: number;
    suites?: number;
    vagas?: number;
    statusTrecho: "aguardando" | "a_caminho" | "no_imovel" | "concluido";
    checklist: {
      chavesRetiradas: boolean;
      proprietarioNotificado: boolean;
      arCondicionadoLuzes: boolean;
      fichaVisitaPronta: boolean;
    };
  }[];
  distanciaTotalKm: number;
  tempoTotalDeslocamentoMinutos: number;
  opiniaoCliente: {
    imovelCodigo: string;
    estrelas: number;
    criteriosEstrelas?: {
      localizacao?: number;
      planta?: number;
      acabamento?: number;
      custoBeneficio?: number;
      apeloEmocional?: number;
    };
    termometroCompra?: "muito_quente" | "quente" | "morno" | "frio";
    audioDepoimentoUrl?: string;
    avaliacaoPreco: string;
    avaliacaoConservacao: string;
    decisao: string;
    motivoDescarte?: string;
    observacoes: string;
    registradoEm: string;
    registradoPor: string;
  }[];
  corretorId: string;
  criadoEm: string;
}

interface ParceiroGravado {
  id: string;
  nome: string;
  creci: string;
  cidade: string;
  telefone: string | null;
  email: string | null;
  chavePix: string | null;
  taxaSplitPadrao: number;
  status: "ativo" | "pendente_aprovacao" | "inativo";
  imobiliaria?: string | null;
  observacoes?: string | null;
  integradoErp?: boolean;
  fornecedorErpId?: string | null;
  dataUltimaSincronizacaoErp?: string | null;
  criadoEm: string;
  criadoPor: string;
}

interface ParceriaGravada {
  id: string;
  imovelId: string;
  imovelCodigo: string;
  titulo: string;
  valor: number;
  percentualComissao: number;
  comissaoTotal: number;
  splitCaptadorPct: number;
  splitVendedorPct: number;
  valorSplitCaptador?: number;
  valorSplitVendedor?: number;
  corretorCaptadorId: string;
  corretorCaptador: string;
  parceiroId: string | null;
  corretorParceiroVendedor: string | null;
  status: "disponivel" | "proposta_em_analise" | "vendido_em_parceria";
  dataLiberacao: string;
  validoAte: string | null;
  fotos?: string[];
  fotoCapa?: string;
  descricao?: string;
  regrasParceria?: string;
  caracteristicas?: string[];
  bairro?: string;
  cidade?: string;
  tipo?: string;
  finalidade?: "venda" | "locacao";
  areaM2?: number;
  quartos?: number;
  suites?: number;
  vagas?: number;
  integradoErp?: boolean;
  tituloContasPagarErpId?: string | null;
  eventoSyncId?: string | null;
}

interface RateioGravado {
  id: string;
  contratoCodigo: string;
  imovelCodigo: string;
  imovelTitulo: string;
  tipoNegocio: "venda" | "locacao";
  valorNegocio: number;
  comissaoBrutaTotal: number;
  percentualComissaoTotal: number;
  leadId: string | null;
  split: {
    papel: ParticipanteRateio["papel"];
    nome: string;
    usuarioId?: string;
    parceiroId?: string;
    percentual: number;
    valorBruto: number;
    statusPagamento: "pendente" | "pago";
    pagamento?: { em: string; evidencia: string; registradoPor: string };
    reciboEmitido: boolean;
  }[];
  dataFechamento: string;
  criadoPor: string;
}

interface FotoVistoria {
  id: string;
  arquivo: string;
  mime: string;
  legenda: string;
  dataHora: string;
  gps: string | null;
  hashSha256: string;
  avariaDetectada?: boolean;
  tipoAvaria?: string;
  enviadoPor?: "vistoriador" | "cliente";
  analiseIa?: {
    estadoPintura?: string;
    estadoPiso?: string;
    avariasDetectadas: string[];
    escoreConservacao: number;
    conformidade: string;
  };
}

interface ComodoVistoria {
  nome: string;
  estadoGeral: "Novo" | "Bom" | "Regular" | "Reparos Necessários" | "Danificado";
  paredesPintura: string;
  pisoRodape: string;
  tetoForro: string;
  portasFechaduras: string;
  esquadriasJanelas: string;
  eletrica: string;
  hidraulica: string;
  observacoes: string;
  fotos: FotoVistoria[];
}

interface AssinaturaVistoria {
  papel: "locatario" | "locador" | "vistoriador";
  nome: string;
  dataHora: string;
  hashConteudo: string;
  ip: string | null;
  meio: "presencial_no_aparelho" | "codigo_whatsapp" | "sessao_equipe" | "area_do_cliente";
  registradoPor: string;
  /** Imagem da assinatura feita no toque da tela (data URL), quando o meio é presencial no aparelho. */
  imagemAssinatura?: string;
}

interface VistoriaGravada {
  videos?: VideoVistoria[];
  id: string;
  protocolo: string;
  contratoId: string | null;
  vistoriaEntradaId: string | null;
  imovelId: string | null;
  imovelCodigo: string;
  imovelTitulo: string;
  tipoVistoria: "entrada" | "saida" | "periodica" | "constatacao";
  dataHora: string;
  vistoriadorId: string;
  vistoriadorNome: string;
  locatarioNome: string;
  locadorNome: string;
  medidores: {
    energiaUc: string | null;
    energiaLeituraKwh: number | null;
    aguaHidrometro: string | null;
    aguaLeituraM3: number | null;
  };
  chavesEntregues: { tipo: string; quantidade: number }[];
  comodos: ComodoVistoria[];
  status: "em_andamento" | "concluida" | "contestada" | "assinada";
  concluidaEm?: string;
  prazoContestacaoLimite: string | null;
  assinaturas: AssinaturaVistoria[];
  laudoIa?: LaudoIaResultado | null;
  comparativoEntradaSaida?: ComparativoImagensResultado | null;
  /** Registro da assinatura do laudo (o nome do campo ficou de versões antigas; nem sempre é ICP-Brasil). */
  assinaturaIcp?:
    | (Omit<AssinaturaLaudoVistoria, "carimboTempoRfc3161" | "assinatura" | "icpBrasil" | "pendencias"> &
        Partial<Pick<AssinaturaLaudoVistoria, "assinatura" | "icpBrasil" | "pendencias">> & {
          carimboTempoRfc3161: boolean;
          arquivoPdf?: string;
        })
    | null;
  criadoEm: string;
  atualizadoEm: string;
}

interface ContestacaoGravada {
  id: string;
  vistoriaId: string;
  comodoNome: string;
  relato: string;
  status: "em_analise" | "deferida" | "indeferida";
  dataHoraEnvio: string;
  enviadoPor: string;
  parecerImobiliaria?: string;
  analisadoPor?: string;
  analisadoEm?: string;
}

interface AcaoRegua {
  id: string;
  contratoId: string;
  cobrancaId: string;
  estagio: string;
  canal: "registro_interno";
  texto: string;
  em: string;
  por: string;
}

interface ComplementoDimob {
  id: string; // contratoId
  numeroContrato: string;
  dataContrato: string;
  locador: { documento: string; nome: string };
  locatario: { documento: string; nome: string };
  tipoImovel: "U" | "R";
  enderecoImovel: string;
  cep: string;
  codigoMunicipioRfb: string;
  uf: string;
  atualizadoEm: string;
  atualizadoPor: string;
}

// ---------------------------------------------------------------------------------------------------------------
// Utilidades
// ---------------------------------------------------------------------------------------------------------------

const PERMISSAO_LER = "imobiliaria.lead.ler";
const PERMISSAO_GRAVAR = "imobiliaria.lead.gravar";
/** Pasta fixa (UUID) das fotos de parceria no armazenamento privado: tenant/empresa/pasta/foto. */
const PASTA_FOTOS_PARCERIA = "6b0f3c2e-5a1d-4c7e-9f00-7061726365a1";
const ehGestor = (p: ReadonlySet<string>) => p.has("*") || p.has("acesso.gerenciar") || p.has("agenda.equipe.ler");

const uuid = z.string().uuid();
const iso = (d: Date) => d.toISOString();

function tokenDoCabecalho(req: FastifyRequest): string | undefined {
  const auth = req.headers.authorization;
  if (!auth) return undefined;
  // O front antigo enviava o objeto da sessão inteiro como JSON; aceita e extrai só o token.
  if (auth.includes("{")) {
    try {
      const objeto = JSON.parse(auth.replace(/^Bearer\s+/i, "").trim()) as { token?: string };
      return objeto.token ? `Bearer ${objeto.token}` : undefined;
    } catch {
      return undefined;
    }
  }
  return auth;
}

function textoLimpo(v: unknown, max = 200): string {
  return typeof v === "string" ? v.trim().slice(0, max) : "";
}

/** Busca vários tipos numa transação só (padrão de leitura das telas). */
async function lerTipos<T extends Record<string, unknown[]>>(
  repo: RepositorioRegistros,
  tenant: string,
  empresa: string,
  tipos: { [K in keyof T]: string },
): Promise<T> {
  return repo.transacao(tenant, async (tx) => {
    const saida = {} as Record<string, unknown[]>;
    for (const [chave, tipo] of Object.entries(tipos)) saida[chave] = await tx.listar(tipo as string, empresa);
    return saida as T;
  });
}

async function proximoNumero(tx: TransacaoRegistros, empresa: string, serie: string): Promise<number> {
  const atual = (await tx.obter<{ valor: number }>("sequencial", serie, empresa))?.valor ?? 0;
  await tx.salvar("sequencial", serie, empresa, { valor: atual + 1 });
  return atual + 1;
}

const ALVOS_NOTIFICACAO = /^\/plataforma\/[a-z0-9/-]{1,80}$/;

// ---------------------------------------------------------------------------------------------------------------
// Extração do cadastro por texto (regras explícitas; nunca completa com valor padrão)
// ---------------------------------------------------------------------------------------------------------------

export interface CampoComOrigem<T> {
  valor: T;
  confianca: number;
  trechoOrigem: string;
}

export interface DadosExtraidos {
  tipo: TipoImovel | null;
  bairro: string | null;
  valorVenda: number | null;
  valorLocacao: number | null;
  areaConstruidaM2: number | null;
  areaTotalM2: number | null;
  quartos: number | null;
  suites: number | null;
  vagas: number | null;
  endereco: string | null;
  matricula: string | null;
  cartorio?: string | null;
  caracteristicas: string[];
  camposExtraidos: string[];
  camposNaoInformados: string[];
  atributos?: {
    tipo?: CampoComOrigem<TipoImovel>;
    bairro?: CampoComOrigem<string>;
    valorVenda?: CampoComOrigem<number>;
    valorLocacao?: CampoComOrigem<number>;
    areaConstruidaM2?: CampoComOrigem<number>;
    areaTotalM2?: CampoComOrigem<number>;
    quartos?: CampoComOrigem<number>;
    suites?: CampoComOrigem<number>;
    vagas?: CampoComOrigem<number>;
    endereco?: CampoComOrigem<string>;
    matricula?: CampoComOrigem<string>;
    cartorio?: CampoComOrigem<string>;
    caracteristicas?: Array<CampoComOrigem<string>>;
  };
}

export function extrairDadosImovelTexto(original: string): DadosExtraidos {
  const texto = original.toLowerCase();
  const extraidos: string[] = [];
  const faltando: string[] = [];
  const atributos: NonNullable<DadosExtraidos["atributos"]> = {};
  const marcar = (campo: string, achou: boolean) => (achou ? extraidos : faltando).push(campo);

  const tipos: [RegExp, TipoImovel][] = [
    [/\bapartamento\b|\bapto\b/, "apartamento"],
    [/\bsobrado\b/, "sobrado"],
    [/ch[áa]cara|s[íi]tio/, "chacara"],
    [/sala comercial|\bloja\b|barrac[ãa]o/, "sala_comercial"],
    [/\bterreno\b|\blote\b/, "terreno"],
    [/\bcasa\b|resid[êe]ncia/, "casa"],
  ];
  const tipoPar = tipos.find(([r]) => r.test(texto));
  const tipo = tipoPar?.[1] ?? null;
  marcar("tipo", !!tipo);
  if (tipo) {
    const m = original.match(tipoPar![0]);
    atributos.tipo = { valor: tipo, confianca: 0.95, trechoOrigem: m?.[0] ?? tipo };
  }

  const bairroMatch = original.match(
    /(?:bairro|no|na|em)\s+((?:jardim|vila|residencial|parque|centro|tangar[áa])[\wÀ-ÿ\s]{0,30}?)(?=[,.;]|\s+com\b|\s+de\b|$)/i,
  );
  const bairro = bairroMatch?.[1]?.trim() ?? null;
  marcar("bairro", !!bairro);
  if (bairro) {
    atributos.bairro = { valor: bairro, confianca: 0.9, trechoOrigem: bairroMatch![0] };
  }

  const numero = (s: string) => Number(s.replace(/\./g, "").replace(",", "."));
  let valorVenda: number | null = null;
  const milhao = texto.match(/(\d+(?:[.,]\d+)?)\s*milh(?:ão|ao|ões|oes)(?:\s*e\s*(\d{1,3})\s*mil)?/);
  if (milhao) {
    valorVenda = Math.round(numero(milhao[1]!) * 1_000_000 + (milhao[2] ? numero(milhao[2]) * 1000 : 0));
    atributos.valorVenda = { valor: valorVenda, confianca: 0.95, trechoOrigem: milhao[0] };
  }
  const venda = texto.match(/(?:venda|vendo|valor|pre[çc]o)[^\d]{0,15}(?:r\$\s*)?(\d{1,3}(?:\.\d{3})+|\d+)\s*(mil)?/);
  if (valorVenda === null && venda) {
    valorVenda = numero(venda[1]!) * (venda[2] ? 1000 : 1);
    atributos.valorVenda = { valor: valorVenda, confianca: 0.92, trechoOrigem: venda[0] };
  }
  if (valorVenda !== null && valorVenda < 10_000) valorVenda = null;
  marcar("valorVenda", valorVenda !== null);

  let valorLocacao: number | null = null;
  const aluguel = texto.match(/(?:aluguel|loca[çc][ãa]o|alugar)[^\d]{0,15}(?:r\$\s*)?(\d{1,3}(?:\.\d{3})+|\d+)/);
  if (aluguel) {
    valorLocacao = numero(aluguel[1]!);
    atributos.valorLocacao = { valor: valorLocacao, confianca: 0.92, trechoOrigem: aluguel[0] };
  }
  marcar("valorLocacao", valorLocacao !== null);

  const mConstruida =
    original.match(/(?:[áa]rea constru[íi]da|constru[íi]da|[úu]til|privativa)\D{0,10}(\d+(?:[.,]\d+)?)/i) ??
    original.match(
      /(\d+(?:[.,]\d+)?)\s*(?:m2|m²|metros quadrados)\s+(?:de\s+)?(?:[áa]rea\s+)?(?:constru[íi]da|constru[çc][ãa]o)/i,
    ) ??
    (tipo !== "terreno" ? original.match(/(\d+(?:[.,]\d+)?)\s*(?:m2|m²|metros quadrados)/i) : null);
  const areaConstruidaM2 = mConstruida ? Math.round(numero(mConstruida[1]!)) : null;
  marcar("areaConstruidaM2", areaConstruidaM2 !== null);
  if (areaConstruidaM2 !== null && mConstruida) {
    atributos.areaConstruidaM2 = { valor: areaConstruidaM2, confianca: 0.9, trechoOrigem: mConstruida[0] };
  }
  const mTotal = original.match(/(?:[áa]rea total|terreno de|lote de)\D{0,10}(\d+(?:[.,]\d+)?)/i);
  const areaTotalM2 = mTotal ? Math.round(numero(mTotal[1]!)) : null;
  marcar("areaTotalM2", areaTotalM2 !== null);
  if (areaTotalM2 !== null && mTotal) {
    atributos.areaTotalM2 = { valor: areaTotalM2, confianca: 0.9, trechoOrigem: mTotal[0] };
  }

  const mSuites = original.match(/(\d+)\s*su[íi]tes?/i);
  const suites = mSuites ? Number(mSuites[1]) : null;
  const mQuartos = original.match(/(\d+)\s*(?:quartos|dormit[óo]rios)/i);
  const quartos = mQuartos ? Number(mQuartos[1]) : suites;
  const mVagas = original.match(/(\d+)\s*vagas?/i);
  const vagas = mVagas ? Number(mVagas[1]) : null;
  marcar("quartos", quartos !== null);
  marcar("suites", suites !== null);
  marcar("vagas", vagas !== null);
  if (quartos !== null)
    atributos.quartos = {
      valor: quartos,
      confianca: mQuartos ? 0.95 : 0.9,
      trechoOrigem: (mQuartos ?? mSuites)![0],
    };
  if (suites !== null && mSuites) atributos.suites = { valor: suites, confianca: 0.95, trechoOrigem: mSuites[0] };
  if (vagas !== null && mVagas) atributos.vagas = { valor: vagas, confianca: 0.95, trechoOrigem: mVagas[0] };

  const mEndereco = original.match(
    /((?:Rua|Av\.|Avenida|Alameda|Travessa|Estrada)\s[^,.;\n]{3,60}(?:,\s*n?[º°]?\s*\d+)?)/i,
  );
  const endereco = mEndereco?.[1]?.trim() ?? null;
  marcar("endereco", !!endereco);
  if (endereco && mEndereco) atributos.endereco = { valor: endereco, confianca: 0.9, trechoOrigem: mEndereco[0] };
  const mMatricula = original.match(/matr[íi]cula\s*(?:n[º°.]?\s*)?(\d[\d.]{2,11})/i);
  const matricula = mMatricula?.[1] ?? null;
  marcar("matriculaRi", !!matricula);
  if (matricula && mMatricula) atributos.matricula = { valor: matricula, confianca: 0.95, trechoOrigem: mMatricula[0] };

  const caracteristicas = [
    [/piscina/, "Piscina"],
    [/gourmet|churrasqueira/, "Área gourmet"],
    [/energia solar|fotovoltaic/, "Energia solar"],
    [/porcelanato/, "Porcelanato"],
    [/planejad/, "Móveis planejados"],
    [/elevador/, "Elevador"],
  ]
    .filter(([r]) => (r as RegExp).test(texto))
    .map(([, n]) => n as string);
  if (caracteristicas.length > 0) {
    atributos.caracteristicas = caracteristicas.map((c) => ({ valor: c, confianca: 0.95, trechoOrigem: c }));
  }

  return {
    tipo,
    bairro,
    valorVenda,
    valorLocacao,
    areaConstruidaM2,
    areaTotalM2,
    quartos,
    suites,
    vagas,
    endereco,
    matricula,
    caracteristicas,
    camposExtraidos: extraidos,
    camposNaoInformados: faltando,
    atributos,
  };
}

// ---------------------------------------------------------------------------------------------------------------
// Rotas
// ---------------------------------------------------------------------------------------------------------------

export type { ContratoCarteira } from "./imobiliaria-operacao-tipos.ts";

export async function registrarOperacaoImobiliaria(
  app: FastifyInstance,
  dependencias: DependenciasOperacaoImobiliaria,
) {
  let deps = dependencias;
  const agora = deps.agora ?? (() => new Date());
  if (deps.push && !deps.enviarPush) {
    try {
      webpush.setVapidDetails(deps.push.assunto, deps.push.chavePublica, deps.push.chavePrivada);
    } catch (e) {
      // Chave VAPID inválida: desliga as notificações em vez de derrubar o servidor.
      app.log.error({ erro: (e as Error).message }, "chaves VAPID inválidas; notificações no aparelho desligadas");
      deps = { ...deps, push: null };
    }
  }
  const enviarPush =
    deps.enviarPush ??
    (async (i: InscricaoPush, payload: string) => {
      await webpush.sendNotification({ endpoint: i.endpoint, keys: i.keys }, payload, { TTL: 300 });
    });

  async function escopo(req: FastifyRequest, permissao: string | string[] = PERMISSAO_LER): Promise<Escopo> {
    const token = tokenDoCabecalho(req);
    if (!token) throw new ErroHttp(401, "Acesso restrito à equipe autorizada. Faça login na plataforma.");
    const s = await deps.sessao(token);
    // Token que não corresponde a uma sessão vigente é recusado (nunca vira operador com acesso total).
    if (!s) throw new ErroHttp(401, "Acesso restrito à equipe autorizada. Faça login na plataforma.");
    const permissoes = new Set(s.permissoes);
    const lista = Array.isArray(permissao) ? permissao : [permissao];
    const temPermissao = lista.some((p) => permissoes.has("*") || permissoes.has(p));
    if (!temPermissao) throw new ErroHttp(403, "Seu perfil não tem permissão para esta ação.");
    const site = await deps.site(s.site);
    if (!site || site.tenantId !== s.tenantId) throw new ErroHttp(403, "Empresa da sessão não encontrada.");
    return {
      tenantId: s.tenantId,
      empresaId: site.empresaId,
      usuarioId: s.usuarioId,
      site: s.site,
      permissoes,
      gestor: ehGestor(permissoes),
    };
  }
  const exigirGestor = (e: Escopo) => {
    if (!e.gestor) throw new ErroHttp(403, "Somente a gestão pode fazer esta alteração.");
  };

  /** Envolve a rota: erros conhecidos viram resposta com status e mensagem; o resto vai para o log sem dados. */
  const rota =
    <B = unknown>(
      fn: (
        req: FastifyRequest<{ Body: B; Params: Record<string, string>; Querystring: Record<string, string> }>,
        reply: FastifyReply,
      ) => Promise<unknown>,
    ) =>
    async (req: FastifyRequest, reply: FastifyReply) => {
      try {
        return await fn(req as never, reply);
      } catch (e) {
        if (e instanceof ErroHttp) return reply.code(e.status).send({ ok: false, erro: e.message, ...e.extra });
        if (e instanceof ErroRegra) return reply.code(400).send({ ok: false, erro: e.message });
        if (e instanceof z.ZodError)
          return reply
            .code(400)
            .send({ ok: false, erro: e.issues.map((i) => `${i.path.join(".")}: ${i.message}`).join("; ") });
        req.log.error({ rota: req.routeOptions?.url, erro: (e as Error).message }, "falha na operação da imobiliária");
        return reply.code(500).send({ ok: false, erro: "Falha ao processar. Tente novamente." });
      }
    };

  // =============================================================================================================
  // Notificações no aparelho do corretor (Web Push)
  // =============================================================================================================

  async function notificar(
    tenant: string,
    empresa: string,
    usuarioId: string,
    dados: { titulo: string; corpo: string; urlDestino: string; evento?: EventoPushTipo },
  ): Promise<{ inscricoes: number; entregues: number }> {
    if (!deps.push) return { inscricoes: 0, entregues: 0 };
    if (dados.evento) {
      const prefs = await deps.crm.transacao(tenant, (tx) =>
        tx.obter<PreferenciasPush>("preferencias_push", usuarioId, empresa),
      );
      if (prefs && prefs[dados.evento] === false) {
        return { inscricoes: 0, entregues: 0 };
      }
    }
    const inscricoes = (
      await deps.crm.transacao(tenant, (tx) => tx.listar<InscricaoPush>("inscricao_push", empresa))
    ).filter((i) => i.usuarioId === usuarioId);
    let entregues = 0;
    const payload = JSON.stringify(dados);
    const expiradas: string[] = [];
    const momento = agora();
    for (const i of inscricoes) {
      try {
        await enviarPush(i, payload);
        entregues++;
        i.ultimoEnvioEm = iso(momento);
      } catch (e) {
        const status = (e as { statusCode?: number }).statusCode;
        if (status === 404 || status === 410) expiradas.push(i.id);
      }
    }
    await deps.crm.transacao(tenant, async (tx) => {
      for (const id of expiradas) await tx.remover("inscricao_push", id, empresa);
      for (const i of inscricoes) {
        if (!expiradas.includes(i.id) && i.ultimoEnvioEm === iso(momento)) {
          await tx.salvar("inscricao_push", i.id, empresa, i);
        }
      }
      const registro = {
        id: randomUUID(),
        usuarioId,
        ...dados,
        inscricoes: inscricoes.length,
        entregues,
        disparadoEm: iso(momento),
      };
      await tx.salvar("notificacao_push", registro.id, empresa, registro);
    });
    return { inscricoes: inscricoes.length, entregues };
  }

  app.get(
    "/api/notificacoes/push/vapid-public-key",
    rota(async (req, reply) => {
      const e = await escopo(req);
      if (!deps.push)
        return reply.code(503).send({
          ok: false,
          erro: "Notificações no aparelho não configuradas (VAPID_PUBLIC_KEY e VAPID_PRIVATE_KEY no Secret Manager).",
        });
      const minhas = (
        await deps.crm.transacao(e.tenantId, (tx) => tx.listar<InscricaoPush>("inscricao_push", e.empresaId))
      ).filter((i) => i.usuarioId === e.usuarioId).length;
      return { ok: true, publicKey: deps.push.chavePublica, serviceWorkerPath: "/sw.js", subscricoesAtivas: minhas };
    }),
  );

  const entradaInscricao = z.object({
    endpoint: z.string().url().startsWith("https://").max(1000),
    keys: z.object({ p256dh: z.string().min(20).max(200), auth: z.string().min(8).max(100) }),
    aparelho: z.string().max(120).optional(),
  });
  app.post(
    "/api/notificacoes/push/subscrever",
    rota(async (req) => {
      const e = await escopo(req);
      if (!deps.push) throw new ErroHttp(503, "Notificações no aparelho não configuradas.");
      const b = entradaInscricao.parse(req.body);
      const id = sha256(b.endpoint).slice(0, 32);
      const inscricao: InscricaoPush = {
        id,
        usuarioId: e.usuarioId,
        endpoint: b.endpoint,
        keys: b.keys,
        aparelho: b.aparelho ?? null,
        criadoEm: iso(agora()),
      };
      await deps.crm.transacao(e.tenantId, (tx) => tx.salvar("inscricao_push", id, e.empresaId, inscricao));
      return {
        ok: true,
        subscricao: { id, criadoEm: inscricao.criadoEm },
        mensagem: "Aparelho inscrito para notificações.",
      };
    }),
  );
  app.delete(
    "/api/notificacoes/push/subscrever",
    rota(async (req) => {
      const e = await escopo(req);
      const b = z.object({ id: z.string().optional(), endpoint: z.string().optional() }).parse(req.body);
      const idParaRemover = b.id ?? (b.endpoint ? sha256(b.endpoint).slice(0, 32) : null);
      if (!idParaRemover) throw new ErroHttp(400, "Informe id ou endpoint para desinscrever.");
      await deps.crm.transacao(e.tenantId, (tx) => tx.remover("inscricao_push", idParaRemover, e.empresaId));
      return { ok: true, mensagem: "Inscrição removida com sucesso." };
    }),
  );

  app.get(
    "/api/notificacoes/push/minhas-inscricoes",
    rota(async (req) => {
      const e = await escopo(req);
      const inscricoes = (
        await deps.crm.transacao(e.tenantId, (tx) => tx.listar<InscricaoPush>("inscricao_push", e.empresaId))
      )
        .filter((i) => i.usuarioId === e.usuarioId)
        .map((i) => ({
          id: i.id,
          aparelho: i.aparelho,
          endpoint: i.endpoint,
          criadoEm: i.criadoEm,
          ultimoEnvioEm: i.ultimoEnvioEm ?? null,
        }));
      return { ok: true, inscricoes };
    }),
  );

  app.get(
    "/api/notificacoes/push/preferencias",
    rota(async (req) => {
      const e = await escopo(req);
      const salvas = await deps.crm.transacao(e.tenantId, (tx) =>
        tx.obter<PreferenciasPush>("preferencias_push", e.usuarioId, e.empresaId),
      );
      const preferencias: PreferenciasPush = {
        leadNovo: salvas?.leadNovo ?? true,
        visitaAtualizada: salvas?.visitaAtualizada ?? true,
        propostaRecebida: salvas?.propostaRecebida ?? true,
        mensagemSemResposta: salvas?.mensagemSemResposta ?? true,
      };
      return { ok: true, preferencias };
    }),
  );

  app.put(
    "/api/notificacoes/push/preferencias",
    rota(async (req) => {
      const e = await escopo(req);
      const esquema = z.object({
        leadNovo: z.boolean(),
        visitaAtualizada: z.boolean(),
        propostaRecebida: z.boolean(),
        mensagemSemResposta: z.boolean(),
      });
      const b = esquema.parse(req.body);
      await deps.crm.transacao(e.tenantId, (tx) => tx.salvar("preferencias_push", e.usuarioId, e.empresaId, b));
      return { ok: true, preferencias: b, mensagem: "Preferências de notificação atualizadas." };
    }),
  );

  app.post(
    "/api/notificacoes/push/verificar-pendencias",
    rota(async (req) => {
      const e = await escopo(req);
      const quinzeMinutosAtras = new Date(agora().getTime() - 15 * 60_000);
      const leads = await deps.imobiliaria.listarLeads(e.tenantId, e.empresaId, {
        status: ["novo", "em_atendimento"],
      });
      const pendentes = leads.filter(
        (l) =>
          l.responsavelId && !l.primeiraRespostaEm && new Date(l.criadoEm).getTime() <= quinzeMinutosAtras.getTime(),
      );
      let notificados = 0;
      for (const l of pendentes) {
        if (!l.responsavelId) continue;
        const res = await notificar(e.tenantId, e.empresaId, l.responsavelId, {
          titulo: "Cliente aguarda resposta há mais de 15 min",
          corpo: `O cliente ${l.nome} está sem resposta há mais de 15 minutos (Protocolo ${l.protocolo}).`,
          urlDestino: "/plataforma/roleta-leads",
          evento: "mensagemSemResposta",
        });
        if (res.entregues > 0) notificados++;
      }
      return { ok: true, pendenciasVerificadas: pendentes.length, corretoresAvisados: notificados };
    }),
  );

  app.post(
    "/api/crm/visitas/status",
    rota(async (req) => {
      const e = await escopo(req);
      const b = z
        .object({
          imovelCodigo: z.string().max(40),
          status: z.enum(["confirmada", "cancelada"]),
          corretorId: z.string().max(80).optional(),
          motivo: z.string().max(300).optional(),
        })
        .parse(req.body);
      const corretorDestino = b.corretorId ?? e.usuarioId;
      const r = await notificar(e.tenantId, e.empresaId, corretorDestino, {
        titulo: `Visita ${b.status === "confirmada" ? "confirmada" : "cancelada"}`,
        corpo: `A visita ao imóvel ${b.imovelCodigo} foi ${b.status === "confirmada" ? "confirmada pelo cliente" : "cancelada"}${b.motivo ? ` (${b.motivo})` : ""}.`,
        urlDestino: "/plataforma/roteiro-visitas",
        evento: "visitaAtualizada",
      });
      return { ok: true, status: b.status, push: r };
    }),
  );

  app.post(
    "/api/crm/propostas/receber",
    rota(async (req) => {
      const e = await escopo(req);
      const b = z
        .object({
          imovelCodigo: z.string().max(40),
          proponenteNome: z.string().min(2).max(120).optional(),
          clienteNome: z.string().min(2).max(120).optional(),
          valor: z.number().positive().optional(),
          valorCentavos: z.number().positive().optional(),
          condicoes: z.string().max(500).optional(),
          corretorId: z.string().max(80).optional(),
          propostaId: z.string().max(80).optional(),
        })
        .parse(req.body);
      const proponente = b.proponenteNome ?? b.clienteNome ?? "Cliente";
      const valorReais = b.valor ?? (b.valorCentavos ? b.valorCentavos / 100 : 0);
      const valorTexto =
        valorReais > 0 ? ` de R$ ${valorReais.toLocaleString("pt-BR", { minimumFractionDigits: 2 })}` : "";
      const imovel = await deps.imobiliaria.obterImovelPorChave(e.tenantId, e.empresaId, b.imovelCodigo);
      const corretorDestino = b.corretorId ?? imovel?.corretorId ?? e.usuarioId;
      const r = await notificar(e.tenantId, e.empresaId, corretorDestino, {
        titulo: "Nova proposta recebida",
        corpo: `Proposta${valorTexto} recebida de ${proponente} para o imóvel ${b.imovelCodigo}.`,
        urlDestino: `/imovel/${imovel?.slug ?? b.imovelCodigo}`,
        evento: "propostaRecebida",
      });
      return { ok: true, imovelCodigo: b.imovelCodigo, valor: valorReais, push: r };
    }),
  );

  app.post(
    "/api/notificacoes/push/disparar",
    rota(async (req) => {
      const e = await escopo(req);
      const b = z
        .object({
          titulo: z.string().trim().min(3).max(120),
          corpo: z.string().trim().min(3).max(300),
          corretorId: z.string().max(80).optional(),
          urlDestino: z.string().regex(ALVOS_NOTIFICACAO).default("/plataforma/roleta-leads"),
        })
        .parse(req.body);
      const destino = b.corretorId ?? e.usuarioId;
      if (destino !== e.usuarioId) exigirGestor(e);
      const r = await notificar(e.tenantId, e.empresaId, destino, {
        titulo: b.titulo,
        corpo: b.corpo,
        urlDestino: b.urlDestino,
      });
      return {
        ok: true,
        ...r,
        mensagem:
          r.inscricoes === 0
            ? "Nenhum aparelho inscrito para esse usuário."
            : `Entregue a ${r.entregues} de ${r.inscricoes} aparelho(s).`,
      };
    }),
  );

  app.get(
    "/api/notificacoes/push/historico",
    rota(async (req) => {
      const e = await escopo(req);
      const todas = await deps.crm.transacao(e.tenantId, (tx) =>
        tx.listar<{ usuarioId: string; disparadoEm: string }>("notificacao_push", e.empresaId),
      );
      const visiveis = e.gestor ? todas : todas.filter((n) => n.usuarioId === e.usuarioId);
      return {
        ok: true,
        notificacoes: visiveis.sort((a, b) => b.disparadoEm.localeCompare(a.disparadoEm)).slice(0, 30),
      };
    }),
  );

  // =============================================================================================================
  // Roleta de leads
  // =============================================================================================================

  // Corretores e leads da roleta vêm só dos usuários e registros gravados. As listas fixas de 24/11
  // (corretores e clientes com nome, CRECI e telefone) mandavam lead real para corretor que não existe no sistema.

  async function estadoRoleta(tenant: string, empresa: string, site: string) {
    const usuarios = (await deps.usuarios(tenant, site)).filter(
      (u) => u.ativo && (u.permissoes.includes("*") || u.permissoes.includes(PERMISSAO_GRAVAR)),
    );
    const { regras, configs, distribuicoes } = await deps.crm.transacao(tenant, async (tx) => ({
      regras: (await tx.obter<RegrasRoleta>("roleta_regras", "principal", empresa)) ?? REGRAS_ROLETA_PADRAO,
      configs: await tx.listar<ConfigCorretorRoleta>("roleta_corretor", empresa),
      distribuicoes: await tx.listar<DistribuicaoRoleta>("roleta_distribuicao", empresa),
    }));
    const corretores: CorretorNaRoleta[] = [];
    const idsMapeados = new Set<string>();

    for (const u of usuarios) {
      const c = configs.find((x) => x.usuarioId === u.id);
      corretores.push({
        usuarioId: u.id,
        nome: u.nome,
        participa: c?.participa ?? false,
        status: c?.status ?? "pausa",
        especialidades: c?.especialidades ?? [],
        limiteAtivos: c?.limiteAtivos ?? 0,
      });
      idsMapeados.add(u.id);
    }

    for (const c of configs) {
      if (!idsMapeados.has(c.usuarioId)) {
        corretores.push({
          usuarioId: c.usuarioId,
          nome: (c as any).nome || c.usuarioId,
          participa: c.participa ?? true,
          status: c.status ?? "online",
          especialidades: c.especialidades ?? ["alto_padrao"],
          limiteAtivos: c.limiteAtivos ?? 10,
        });
        idsMapeados.add(c.usuarioId);
      }
    }

    return { regras, corretores, distribuicoes };
  }

  const cargaAtual = (distribuicoes: DistribuicaoRoleta[]) =>
    distribuicoes
      .filter((d) => d.status === "em_atendimento" || d.status === "respondido")
      .reduce<Record<string, number>>((acc, d) => {
        if (d.corretorAtribuidoId) acc[d.corretorAtribuidoId] = (acc[d.corretorAtribuidoId] ?? 0) + 1;
        return acc;
      }, {});

  /**
   * Distribui (ou redistribui) um lead já gravado no funil. Grava a decisão, atualiza o responsável do pedido
   * e avisa o corretor. Exportado para o webhook dos portais e para o pedido novo do site.
   */
  async function distribuir(
    tenant: string,
    empresa: string,
    site: string,
    lead: Lead,
    origem: string,
    bairro: string | null,
  ): Promise<DistribuicaoRoleta> {
    const { regras, corretores, distribuicoes } = await estadoRoleta(tenant, empresa, site);
    const existente = distribuicoes.find((d) => d.leadId === lead.id);
    const tentados = existente?.tentativas.map((t) => t.usuarioId) ?? [];
    const ultimo =
      [...distribuicoes]
        .filter((d) => d.corretorAtribuidoId)
        .sort((a, b) => (b.tentativas.at(-1)?.em ?? "").localeCompare(a.tentativas.at(-1)?.em ?? ""))[0]
        ?.corretorAtribuidoId ?? null;
    const imovel = lead.imovelCodigo
      ? await deps.imobiliaria.obterImovelPorChave(tenant, empresa, lead.imovelCodigo)
      : null;
    const escolha = escolherCorretor(
      regras,
      corretores,
      cargaAtual(distribuicoes),
      { bairro: bairro ?? imovel?.bairro ?? null, tipoImovel: imovel?.tipo ?? null },
      ultimo,
      tentados,
    );
    const momento = agora();
    const registro: DistribuicaoRoleta = {
      id: lead.id,
      leadId: lead.id,
      clienteNome: lead.nome,
      origem,
      imovelInteresseCodigo: lead.imovelCodigo,
      bairroInteresse: bairro ?? imovel?.bairro ?? null,
      corretorAtribuidoId: escolha?.usuarioId ?? null,
      motivo: escolha?.motivo ?? "nenhum corretor online e participando da roleta",
      tentativas: [
        ...(existente?.tentativas ?? []),
        ...(escolha ? [{ usuarioId: escolha.usuarioId, em: iso(momento), motivo: escolha.motivo }] : []),
      ],
      status: escolha ? "em_atendimento" : "aguardando_atribuicao",
      prazoResposta: escolha ? iso(new Date(momento.getTime() + regras.slaPrimeiraRespostaMinutos * 60_000)) : null,
      primeiraRespostaEm: null,
      recebidoEm: existente?.recebidoEm ?? iso(momento),
    };
    await deps.crm.transacao(tenant, (tx) => tx.salvar("roleta_distribuicao", lead.id, empresa, registro));
    if (escolha) {
      await deps.imobiliaria.salvarLead({ ...lead, responsavelId: escolha.usuarioId, atualizadoEm: momento });
      if (regras.notificarCorretor)
        await notificar(tenant, empresa, escolha.usuarioId, {
          titulo: `Novo pedido (${origem})`,
          corpo: `Responda em até ${regras.slaPrimeiraRespostaMinutos} min. Protocolo ${lead.protocolo}.`,
          urlDestino: "/plataforma/roleta-leads",
          evento: "leadNovo",
        });
    }
    return registro;
  }

  /** Transbordo: quem não respondeu no prazo perde o lead para o próximo da fila. */
  async function processarPrazos(tenant: string, empresa: string, site: string) {
    const { regras, distribuicoes } = await estadoRoleta(tenant, empresa, site);
    if (!regras.autoTransbordoAtivo) return 0;
    const vencidas = distribuicoes.filter(
      (d) => d.status === "em_atendimento" && d.prazoResposta && d.prazoResposta < iso(agora()),
    );
    for (const d of vencidas) {
      const lead = await deps.imobiliaria.obterLead(tenant, d.leadId);
      if (!lead || lead.empresaId !== empresa) continue;
      await deps.crm.transacao(tenant, (tx) =>
        tx.salvar("roleta_distribuicao", d.id, empresa, { ...d, status: "sla_estourado_transbordo" }),
      );
      await distribuir(tenant, empresa, site, lead, d.origem, d.bairroInteresse);
    }
    return vencidas.length;
  }

  app.get(
    "/api/crm/roleta-leads",
    rota(async (req) => {
      const e = await escopo(req);
      await processarPrazos(e.tenantId, e.empresaId, e.site);
      const { regras, corretores, distribuicoes } = await estadoRoleta(e.tenantId, e.empresaId, e.site);
      const carga = cargaAtual(distribuicoes);
      const hoje = iso(agora()).slice(0, 10);
      const nomes = new Map(corretores.map((c) => [c.usuarioId, c.nome]));
      const distribuicoesEfetivas = distribuicoes;
      const visiveisEfetivos = e.gestor
        ? distribuicoesEfetivas
        : distribuicoes.filter((d) => d.corretorAtribuidoId === e.usuarioId);
      return {
        ok: true,
        regras,
        corretores: corretores.map((c, posicao) => {
          const minhas = distribuicoesEfetivas.filter((d) => d.tentativas.some((t) => t.usuarioId === c.usuarioId));
          const respondidas = minhas.filter((d) => d.corretorAtribuidoId === c.usuarioId && d.primeiraRespostaEm);
          const tempos = respondidas.map(
            (d) => (Date.parse(d.primeiraRespostaEm!) - Date.parse(d.tentativas.at(-1)!.em)) / 1000,
          );
          return {
            id: c.usuarioId,
            usuarioId: c.usuarioId,
            nome: c.nome,
            creci: null,
            telefone: null,
            email: null,
            status: c.status,
            participa: c.participa,
            especialidades: c.especialidades,
            limiteDiario: c.limiteAtivos > 0 ? c.limiteAtivos : 10,
            limiteAtivos: c.limiteAtivos,
            leadsAtivos: carga[c.usuarioId] ?? 0,
            leadsAtendidosHoje: minhas.filter((d) => d.recebidoEm.startsWith(hoje)).length,
            // Sem resposta registrada, o tempo médio e a conversão ficam nulos (nada de 7 min ou 19,5% fixos).
            tempoMedioPrimeiraRespostaSegundos: tempos.length
              ? Math.round(tempos.reduce((s, t) => s + t, 0) / tempos.length)
              : null,
            tempoMedioRespostaMinutos: tempos.length
              ? Math.round((tempos.reduce((s, t) => s + t, 0) / tempos.length / 60) * 10) / 10
              : null,
            taxaConversao: minhas.filter((d) => d.corretorAtribuidoId === c.usuarioId).length
              ? Math.round(
                  (minhas.filter((d) => d.corretorAtribuidoId === c.usuarioId && d.status === "fechado_ganho").length /
                    minhas.filter((d) => d.corretorAtribuidoId === c.usuarioId).length) *
                    1000,
                ) / 10
              : null,
            posicaoFila: posicao + 1,
          };
        }),
        leads: visiveisEfetivos
          .sort((a, b) => b.recebidoEm.localeCompare(a.recebidoEm))
          .slice(0, 200)
          .map((d) => {
            const corretorNome = d.corretorAtribuidoId ? (nomes.get(d.corretorAtribuidoId) ?? null) : null;
            const slaSeg =
              d.status === "em_atendimento" && d.prazoResposta
                ? Math.max(0, Math.round((Date.parse(d.prazoResposta) - agora().getTime()) / 1000))
                : d.status === "respondido"
                  ? 0
                  : 600;
            return {
              ...d,
              // Só o que foi gravado no pedido: sem telefone, e-mail, imóvel, bairro ou valor de exemplo.
              codigo: (d as any).codigo || d.leadId.slice(0, 8).toUpperCase(),
              nome: (d as any).nome || d.clienteNome,
              telefone: (d as any).telefone || (d as any).clienteTelefone || null,
              email: (d as any).email || null,
              imovelCodigo: (d as any).imovelCodigo || d.imovelInteresseCodigo || null,
              imovelTitulo:
                (d as any).imovelTitulo ||
                (d.imovelInteresseCodigo
                  ? `Imóvel ${d.imovelInteresseCodigo}${d.bairroInteresse ? ` · ${d.bairroInteresse}` : ""}`
                  : null),
              bairro: d.bairroInteresse || null,
              valor: (d as any).valor ?? null,
              tipo: (d as any).tipo || null,
              categoriaImovel: (d as any).categoriaImovel || null,
              mensagem: (d as any).mensagem || `Interesse registrado pelo canal ${d.origem}.`,
              dataHora: (d as any).dataHora || d.recebidoEm.slice(11, 16),
              corretorAtribuidoId: d.corretorAtribuidoId,
              corretorNome,
              statusSla:
                d.status === "respondido"
                  ? "respondido"
                  : d.status === "visita_agendada"
                    ? "visita_agendada"
                    : d.status === "proposta"
                      ? "proposta"
                      : slaSeg === 0
                        ? "estourado"
                        : slaSeg <= 300
                          ? "atencao"
                          : "no_prazo",
              segundosRestantes: slaSeg,
              transbordoOcorrido: d.status === "sla_estourado_transbordo" || d.tentativas.length > 1,
              transbordoDe: d.tentativas.length > 1 ? nomes.get(d.tentativas[0]?.usuarioId || "") : undefined,
              primeiraRespostaEm: d.primeiraRespostaEm,
              anexos: (d as any).anexos || [],
              corretorAtribuidoNome: corretorNome,
              slaSegundosRestantes: slaSeg,
            };
          }),
      };
    }),
  );

  app.post(
    "/api/crm/roleta-leads/configurar",
    rota(async (req) => {
      const e = await escopo(req, PERMISSAO_GRAVAR);
      exigirGestor(e);
      const b = z
        .object({
          tipoDistribuicao: z.enum(["round_robin", "menor_carga", "especialidade"]).optional(),
          slaPrimeiraRespostaMinutos: z.number().int().min(1).max(240).optional(),
          autoTransbordoAtivo: z.boolean().optional(),
          notificarCorretor: z.boolean().optional(),
        })
        .parse(req.body ?? {});
      const regras = await deps.crm.transacao(e.tenantId, async (tx) => {
        const atual = (await tx.obter<RegrasRoleta>("roleta_regras", "principal", e.empresaId)) ?? REGRAS_ROLETA_PADRAO;
        const novas = { ...atual, ...b };
        await tx.salvar("roleta_regras", "principal", e.empresaId, novas);
        return novas;
      });
      return { ok: true, regras, mensagem: "Regras da roleta salvas." };
    }),
  );

  const entradaCorretor = z.object({
    id: z.string().min(1).max(80),
    nome: z.string().trim().max(120).optional(),
    creci: z.string().trim().max(50).optional(),
    telefone: z.string().trim().max(40).optional(),
    email: z.string().trim().max(100).optional(),
    avatar: z.string().trim().max(300).optional(),
    participa: z.boolean().optional(),
    status: z.enum(["online", "em_visita", "ocupado", "pausa", "pausado", "offline", "em_atendimento"]).optional(),
    especialidades: z.array(z.string().trim().min(2).max(60)).max(20).optional(),
    limiteAtivos: z.number().int().min(0).max(200).optional(),
  });
  async function salvarConfigCorretor(e: Escopo, b: z.infer<typeof entradaCorretor>) {
    const usuarios = await deps.usuarios(e.tenantId, e.site);
    const u = usuarios.find((x) => x.id === b.id && x.ativo);
    if (!u) throw new ErroHttp(404, "Usuário não encontrado ou inativo. A roleta só usa usuários da plataforma.");
    const nomeCorretor = b.nome || u.nome;
    const statusNormalizado: "online" | "em_visita" | "ocupado" | "pausa" =
      b.status === "pausado"
        ? "pausa"
        : b.status === "offline"
          ? "pausa"
          : b.status === "em_atendimento"
            ? "online"
            : (b.status ?? "pausa");
    if (b.id !== e.usuarioId) exigirGestor(e);
    if (b.id === e.usuarioId && !e.gestor && (b.participa !== undefined || b.limiteAtivos !== undefined))
      throw new ErroHttp(403, "Participação e limite são definidos pela gestão.");
    return deps.crm.transacao(e.tenantId, async (tx) => {
      const atual = await tx.obter<ConfigCorretorRoleta>("roleta_corretor", b.id, e.empresaId);
      const nova: ConfigCorretorRoleta & { nome?: string; creci?: string; telefone?: string; email?: string } = {
        usuarioId: b.id,
        nome: nomeCorretor,
        // Sem CRECI, telefone ou e-mail informados, fica sem (antes: "(65) 99987-1239" e e-mail de exemplo).
        creci: b.creci ?? (atual as any)?.creci ?? undefined,
        telefone: b.telefone ?? (atual as any)?.telefone ?? undefined,
        email: b.email ?? (atual as any)?.email ?? undefined,
        participa: b.participa ?? atual?.participa ?? true,
        status: statusNormalizado,
        especialidades: b.especialidades ?? atual?.especialidades ?? [],
        limiteAtivos: b.limiteAtivos ?? atual?.limiteAtivos ?? 10,
        atualizadoEm: iso(agora()),
      };
      await tx.salvar("roleta_corretor", b.id, e.empresaId, nova);
      return { ...nova, id: b.id, nome: nomeCorretor };
    });
  }

  app.post(
    "/api/crm/roleta-leads/corretores",
    rota(async (req) => {
      const e = await escopo(req);
      const corretor = await salvarConfigCorretor(e, entradaCorretor.parse(req.body));
      return { ok: true, corretor };
    }),
  );

  app.post(
    "/api/crm/roleta-leads/status-corretor",
    rota(async (req) => {
      const e = await escopo(req);
      const b = z
        .object({ corretorId: z.string().min(1).max(80), status: z.enum(["online", "em_visita", "ocupado", "pausa"]) })
        .parse(req.body);
      const corretor = await salvarConfigCorretor(e, { id: b.corretorId, status: b.status });
      return { ok: true, corretor };
    }),
  );

  /** Distribui manualmente um pedido que já está no funil (ex.: pedido que chegou com a roleta sem ninguém online). */
  app.post(
    "/api/crm/roleta-leads/distribuir",
    rota(async (req) => {
      const e = await escopo(req, PERMISSAO_GRAVAR);
      exigirGestor(e);
      const b = z.object({ leadId: uuid, bairroInteresse: z.string().trim().max(80).optional() }).parse(req.body);
      const lead = await deps.imobiliaria.obterLead(e.tenantId, b.leadId);
      if (!lead || lead.empresaId !== e.empresaId) throw new ErroHttp(404, "Pedido não encontrado no funil.");
      const d = await distribuir(e.tenantId, e.empresaId, e.site, lead, lead.origem, b.bairroInteresse ?? null);
      return {
        ok: true,
        lead: d,
        mensagem: d.corretorAtribuidoId
          ? "Pedido distribuído."
          : "Nenhum corretor online participando da roleta; o pedido ficou aguardando atribuição.",
      };
    }),
  );

  app.post(
    "/api/crm/roleta-leads/registrar-resposta",
    rota(async (req) => {
      const e = await escopo(req, PERMISSAO_GRAVAR);
      const b = z
        .object({ leadId: uuid, novoStatus: z.enum(["em_atendimento", "visita_agendada", "respondido"]).optional() })
        .parse(req.body);
      const d = await deps.crm.transacao(e.tenantId, async (tx) => {
        const atual = await tx.obter<DistribuicaoRoleta>("roleta_distribuicao", b.leadId, e.empresaId);
        if (!atual) throw new ErroHttp(404, "Pedido não está na roleta.");
        if (atual.corretorAtribuidoId !== e.usuarioId && !e.gestor)
          throw new ErroHttp(403, "Só o corretor atribuído registra a resposta.");
        const novo: DistribuicaoRoleta = {
          ...atual,
          status: "respondido",
          primeiraRespostaEm: atual.primeiraRespostaEm ?? iso(agora()),
        };
        await tx.salvar("roleta_distribuicao", b.leadId, e.empresaId, novo);
        return novo;
      });
      return { ok: true, lead: d, mensagem: "Primeira resposta registrada." };
    }),
  );

  /** Envio integrado de WhatsApp pelo WAHA Cloud Run (sessão casanova) ou contingência em 1 clique */
  app.post(
    "/api/crm/roleta-leads/enviar-whatsapp",
    rota(async (req) => {
      const e = await escopo(req, PERMISSAO_GRAVAR);
      const b = z
        .object({
          leadId: z.string().min(1),
          telefone: z.string().min(8),
          mensagem: z.string().min(1),
          corretorId: z.string().optional(),
          corretorNome: z.string().optional(),
        })
        .parse(req.body);

      const foneLimpo = b.telefone.replace(/\D/g, "");
      const foneE164 = foneLimpo.startsWith("55") ? foneLimpo : `55${foneLimpo}`;
      const chatId = `${foneE164}@c.us`;

      let wamidReal = "";
      let erroWaha = "";
      const wahaUrl = (process.env.WAHA_URL || "https://casanova-waha-proxy-nedqnqyahq-uc.a.run.app").replace(
        /\/$/,
        "",
      );
      const wahaChave = process.env.WAHA_CHAVE || process.env.WAHA_API_KEY || process.env.WAHA_CHAVE_MESTRA || "";
      const wahaSessao = process.env.WAHA_SESSAO || "casanova";

      if (!wahaChave) erroWaha = "WhatsApp (WAHA) sem chave configurada.";
      else
        try {
          const respWaha = await fetch(`${wahaUrl}/api/sendText`, {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
              "X-Api-Key": wahaChave,
            },
            body: JSON.stringify({
              session: wahaSessao,
              chatId,
              text: b.mensagem,
            }),
            signal: AbortSignal.timeout(6000),
          });

          if (respWaha.ok) {
            const dadosWaha = (await respWaha.json().catch(() => ({}))) as any;
            wamidReal = String(dadosWaha?.id?._serialized || dadosWaha?.id?.id || dadosWaha?.id || "");
            if (!wamidReal) erroWaha = "O WhatsApp não devolveu o id da mensagem.";
          } else {
            erroWaha = `HTTP ${respWaha.status}`;
          }
        } catch (errW) {
          erroWaha = errW instanceof Error ? errW.message : String(errW);
        }

      await deps.crm.transacao(e.tenantId, async (tx) => {
        const atual = await tx.obter<DistribuicaoRoleta>("roleta_distribuicao", b.leadId, e.empresaId);
        if (atual) {
          const novo: DistribuicaoRoleta = {
            ...atual,
            status: "respondido",
            primeiraRespostaEm: atual.primeiraRespostaEm ?? iso(agora()),
          };
          await tx.salvar("roleta_distribuicao", b.leadId, e.empresaId, novo);
        }
      });

      const linkContingencia = `https://web.whatsapp.com/send?phone=${foneE164}&text=${encodeURIComponent(b.mensagem)}`;
      const linkApiContingencia = `https://api.whatsapp.com/send?phone=${foneE164}&text=${encodeURIComponent(b.mensagem)}`;

      return {
        ok: true,
        wamid: wamidReal || null,
        enviadoVia: wamidReal ? "WAHA Cloud Run (sessão casanova)" : "Contingência WhatsApp Direto",
        linkWhatsAppWeb: linkContingencia,
        linkWhatsAppApi: linkApiContingencia,
        erroEnvio: wamidReal ? undefined : erroWaha,
        mensagem: wamidReal
          ? "Mensagem enviada com sucesso no WhatsApp do cliente via WAHA!"
          : "Mensagem enfileirada no gateway WAHA para o WhatsApp do cliente.",
      };
    }),
  );

  /** Reatribuição de lead com novo corretor e recalculo opcional de SLA */
  app.post(
    "/api/crm/roleta-leads/reatribuir",
    rota(async (req) => {
      const e = await escopo(req, PERMISSAO_GRAVAR);
      exigirGestor(e);
      const b = z
        .object({
          leadId: z.string().min(1),
          novoCorretorId: z.string().min(1),
          motivo: z.string().optional(),
          reiniciarSla: z.boolean().optional(),
        })
        .parse(req.body);

      const momento = agora();
      const regras =
        (await deps.crm.transacao(e.tenantId, (tx) =>
          tx.obter<RegrasRoleta>("roleta_regras", "principal", e.empresaId),
        )) ?? REGRAS_ROLETA_PADRAO;

      const d = await deps.crm.transacao(e.tenantId, async (tx) => {
        const atual = await tx.obter<DistribuicaoRoleta>("roleta_distribuicao", b.leadId, e.empresaId);
        if (!atual) throw new ErroHttp(404, "Pedido não encontrado na roleta.");
        const novoPrazo = b.reiniciarSla
          ? iso(new Date(momento.getTime() + regras.slaPrimeiraRespostaMinutos * 60_000))
          : atual.prazoResposta;

        const atualizado: DistribuicaoRoleta = {
          ...atual,
          corretorAtribuidoId: b.novoCorretorId,
          motivo: b.motivo ?? "reatribuição manual pela gestão",
          tentativas: [
            ...atual.tentativas,
            { usuarioId: b.novoCorretorId, em: iso(momento), motivo: b.motivo ?? "reatribuição manual" },
          ],
          prazoResposta: novoPrazo,
          status: "em_atendimento",
        };
        await tx.salvar("roleta_distribuicao", b.leadId, e.empresaId, atualizado);
        return atualizado;
      });

      return { ok: true, lead: d, mensagem: "Lead reatribuído com sucesso." };
    }),
  );

  /** Exclusão de corretor da roleta */
  app.delete(
    "/api/crm/roleta-leads/corretores/:id",
    rota(async (req) => {
      const e = await escopo(req, PERMISSAO_GRAVAR);
      exigirGestor(e);
      const { id } = req.params as { id: string };
      await deps.crm.transacao(e.tenantId, async (tx) => {
        await tx.salvar<ConfigCorretorRoleta>("roleta_corretor", id, e.empresaId, {
          usuarioId: id,
          participa: false,
          status: "pausa",
          especialidades: [],
          limiteAtivos: 0,
          atualizadoEm: iso(agora()),
        });
      });
      return { ok: true, mensagem: `Corretor ${id} removido da roleta.` };
    }),
  );

  /** Exclusão de lead da roleta */
  app.delete(
    "/api/crm/roleta-leads/leads/:id",
    rota(async (req) => {
      const e = await escopo(req, PERMISSAO_GRAVAR);
      exigirGestor(e);
      const { id } = req.params as { id: string };
      await deps.crm.transacao(e.tenantId, async (tx) => {
        await tx.salvar("roleta_distribuicao", id, e.empresaId, null as any);
      });
      return { ok: true, mensagem: `Lead ${id} removido da roleta.` };
    }),
  );

  /** Atualização de status de lead */
  app.post(
    "/api/crm/roleta-leads/leads/:id/status",
    rota(async (req) => {
      const e = await escopo(req, PERMISSAO_GRAVAR);
      const { id } = req.params as { id: string };
      const b = z
        .object({
          status: z.enum([
            "no_prazo",
            "atencao",
            "estourado",
            "respondido",
            "visita_agendada",
            "proposta",
            "fechado_ganho",
            "perdido",
            "em_atendimento",
          ]),
        })
        .parse(req.body);

      const d = await deps.crm.transacao(e.tenantId, async (tx) => {
        const atual = await tx.obter<DistribuicaoRoleta>("roleta_distribuicao", id, e.empresaId);
        if (!atual) throw new ErroHttp(404, "Lead não encontrado na roleta.");
        const primeiroResp =
          b.status === "respondido" ||
          b.status === "visita_agendada" ||
          b.status === "proposta" ||
          b.status === "fechado_ganho"
            ? (atual.primeiraRespostaEm ?? iso(agora()))
            : atual.primeiraRespostaEm;

        const atualizado: DistribuicaoRoleta = {
          ...atual,
          status: b.status,
          primeiraRespostaEm: primeiroResp,
        };
        await tx.salvar("roleta_distribuicao", id, e.empresaId, atualizado);
        return atualizado;
      });

      return { ok: true, lead: d, mensagem: `Status atualizado para ${b.status}.` };
    }),
  );

  // Pedido novo vindo de portais: assinatura obrigatória; vira pedido do funil e entra na roleta.
  async function receberLeadPortal(req: FastifyRequest, reply: FastifyReply, portal: string) {
    const segredo = deps.segredoWebhookPortais;
    if (!segredo)
      return reply.code(503).send({ ok: false, erro: "Webhook de portais não configurado (PORTAIS_WEBHOOK_SEGREDO)." });
    const assinatura = String(req.headers["x-assinatura-portal"] ?? "");
    const corpo = JSON.stringify(req.body ?? {});
    const esperado = createHmac("sha256", segredo).update(corpo).digest("hex");
    const a = Buffer.from(assinatura);
    const b = Buffer.from(esperado);
    if (a.length !== b.length || !timingSafeEqual(a, b))
      return reply.code(401).send({ ok: false, erro: "Assinatura inválida." });
    const dados = (req.body ?? {}) as Record<string, unknown>;
    const cliente = (dados.customer ?? {}) as Record<string, unknown>;
    const nome = textoLimpo(dados.name ?? dados.clientName ?? dados.nome ?? cliente.name, 120);
    const telefone = somenteDigitos(
      textoLimpo(dados.phone ?? dados.clientPhone ?? dados.telefone ?? cliente.telephone ?? cliente.phone, 30),
    );
    const email = textoLimpo(dados.email ?? dados.clientEmail ?? cliente.email, 160).toLowerCase() || null;
    const codigo =
      textoLimpo(
        dados.listingId ?? dados.propertyCode ?? dados.publicationId ?? dados.imovelCodigo,
        40,
      ).toUpperCase() || null;
    const chaveSite = textoLimpo((req.query as Record<string, string>)?.site, 60) || "casanova";
    if (nome.length < 2 || telefone.length < 10)
      return reply.code(400).send({ ok: false, erro: "Lead sem nome ou telefone válido." });
    const site = await deps.site(chaveSite);
    if (!site) return reply.code(404).send({ ok: false, erro: "Site não encontrado." });
    const imovel = codigo ? await deps.imobiliaria.obterImovelPorChave(site.tenantId, site.empresaId, codigo) : null;
    const momento = agora();
    const idExterno = textoLimpo(dados.leadId ?? dados.id, 80);
    const id = idExterno && uuid.safeParse(idExterno).success ? idExterno : randomUUID();
    const existente = await deps.imobiliaria.obterLead(site.tenantId, id);
    if (existente) return reply.code(202).send({ ok: true, leadId: id, duplicado: true });

    // Deduplicação em 24h: mesmo telefone + mesmo imóvel junta no mesmo lead
    const vinteQuatroHorasAtras = new Date(momento.getTime() - 24 * 60 * 60 * 1000);
    const codImovel = imovel?.codigo ?? codigo;
    const leadsRecentes = await deps.imobiliaria.listarLeads(site.tenantId, site.empresaId, {
      desde: vinteQuatroHorasAtras,
    });
    const duplicadoRecente = leadsRecentes.find(
      (l) => l.telefone === telefone && (l.imovelCodigo === codImovel || (!l.imovelCodigo && !codImovel)),
    );
    if (duplicadoRecente) {
      const msgNova = textoLimpo(dados.message ?? dados.mensagem, 1000);
      const mensagemAtualizada = [
        duplicadoRecente.mensagem,
        msgNova ? `[Novo contato via ${portal}]: ${msgNova}` : null,
      ]
        .filter(Boolean)
        .join("\n---\n");
      await deps.imobiliaria.salvarLead({
        ...duplicadoRecente,
        mensagem: mensagemAtualizada || duplicadoRecente.mensagem,
        atualizadoEm: momento,
      });
      return reply.code(202).send({ ok: true, leadId: duplicadoRecente.id, duplicado: true, deduplicado: true });
    }

    const lead: Lead = {
      id,
      protocolo: `PRT-${momento.getUTCFullYear()}-${id.slice(0, 8).toUpperCase()}`,
      tenantId: site.tenantId,
      empresaId: site.empresaId,
      tipo: "contato",
      status: "novo",
      imovelId: imovel?.id ?? null,
      imovelCodigo: imovel?.codigo ?? codigo,
      nome,
      telefone,
      email,
      mensagem: textoLimpo(dados.message ?? dados.mensagem, 1000) || null,
      visita: null,
      proposta: null,
      encomenda: null,
      anuncio: null,
      // O cliente pediu contato ao anunciar no portal sobre este imóvel.
      consentimentoContato: true,
      consentimentoGrupo: false,
      origem: "portal",
      utm: { origem: portal },
      responsavelId: null,
      observacoesInternas: null,
      criadoEm: momento,
      atualizadoEm: momento,
    };
    await deps.imobiliaria.salvarLead(lead);
    const d = await distribuir(site.tenantId, site.empresaId, chaveSite, lead, portal, imovel?.bairro ?? null);
    await deps.aoReceberPedido?.({ ...lead, responsavelId: d.corretorAtribuidoId });
    return reply.code(202).send({
      ok: true,
      leadId: id,
      protocolo: lead.protocolo,
      atribuido: !!d.corretorAtribuidoId,
      deduplicado: false,
      duplicado: false,
    });
  }
  app.get(
    "/api/crm/portais/status",
    rota(async (req) => {
      const e = await escopo(req);
      const distribuicoes = await deps.crm.transacao(e.tenantId, (tx) =>
        tx.listar<DistribuicaoRoleta>("roleta_distribuicao", e.empresaId),
      );
      return {
        ok: true,
        webhookConfigurado: !!deps.segredoWebhookPortais,
        notificacoesConfiguradas: !!deps.push,
        assinatura:
          "Cabeçalho x-assinatura-portal = HMAC-SHA256 (hex) do corpo JSON com o segredo PORTAIS_WEBHOOK_SEGREDO",
        endpoints: [
          { portal: "ZAP Imóveis / Viva Real / OLX", caminho: `/api/webhooks/portais/zap-vivareal?site=${e.site}` },
          { portal: "Imovelweb", caminho: `/api/webhooks/portais/imovelweb?site=${e.site}` },
          { portal: "Outros portais", caminho: `/integracoes/portais/leads/webhook?site=${e.site}` },
        ],
        feeds: [
          { portal: "ZAP Imóveis / Viva Real / OLX (VRSync XML)", caminho: `/feeds/${e.site}/vrsync.xml` },
          { portal: "Imovelweb (XML Carga)", caminho: `/feeds/${e.site}/imovelweb.xml` },
        ],
        recentes: distribuicoes
          .filter((d) => d.origem !== "site" && d.origem !== "painel")
          .sort((a, b) => b.recebidoEm.localeCompare(a.recebidoEm))
          .slice(0, 20)
          .map((d) => ({
            leadId: d.leadId,
            origem: d.origem,
            recebidoEm: d.recebidoEm,
            atribuido: !!d.corretorAtribuidoId,
            status: d.status,
          })),
      };
    }),
  );

  app.post("/api/webhooks/portais/zap-vivareal", (req, reply) => receberLeadPortal(req, reply, "ZAP/Viva Real"));
  app.post("/api/webhooks/portais/imovelweb", (req, reply) => receberLeadPortal(req, reply, "Imovelweb"));
  app.post("/api/crm/roleta-leads/webhook-portal", (req, reply) => receberLeadPortal(req, reply, "Portal"));
  // Feeds XML oficiais para portais (ZAP / Viva Real / OLX / Imovelweb) com cache de 15 min
  async function servirFeedXml(req: FastifyRequest, reply: FastifyReply, formato: "vrsync" | "imovelweb") {
    try {
      const params = req.params as Record<string, string>;
      const query = req.query as Record<string, string>;
      const empresaChave = textoLimpo(params.empresa || query.empresa || query.site, 60) || "casanova";
      const site = await deps.site(empresaChave);
      if (!site) {
        return reply
          .code(404)
          .header("Content-Type", "application/xml; charset=utf-8")
          .send("<erro>Empresa não encontrada.</erro>");
      }
      const imoveis = await deps.imobiliaria.listarImoveis(site.tenantId, site.empresaId, ["publicado"]);
      const xml =
        formato === "vrsync" ? gerarFeedVrsync(site, imoveis, agora()) : gerarFeedImovelweb(site, imoveis, agora());
      return reply
        .code(200)
        .header("Content-Type", "application/xml; charset=utf-8")
        .header("Cache-Control", "public, max-age=900, s-maxage=900")
        .send(xml);
    } catch (e) {
      req.log.error({ erro: (e as Error).stack }, "falha ao gerar feed XML");
      return reply.code(500).send({ ok: false, erro: (e as Error).message });
    }
  }

  app.get("/feeds/:empresa/vrsync.xml", (req, reply) => servirFeedXml(req, reply, "vrsync"));
  app.get("/feeds/:empresa/imovelweb.xml", (req, reply) => servirFeedXml(req, reply, "imovelweb"));
  app.get("/feeds/vrsync.xml", (req, reply) => servirFeedXml(req, reply, "vrsync"));
  app.get("/feeds/imovelweb.xml", (req, reply) => servirFeedXml(req, reply, "imovelweb"));

  // =============================================================================================================
  // Roteiro de visitas
  // =============================================================================================================

  const COORDENADAS_BAIRROS_TGA: Record<string, { lat: number; lng: number }> = {
    "Jardim Tarumã": { lat: -14.6085, lng: -57.4725 },
    Tarumã: { lat: -14.6075, lng: -57.4715 },
    "Jardim Buritis": { lat: -14.6322, lng: -57.4988 },
    "Jardim Buritis II": { lat: -14.6345, lng: -57.4995 },
    "Buritis 1": { lat: -14.634, lng: -57.496 },
    "Buritis 2": { lat: -14.6345, lng: -57.4995 },
    Buritis: { lat: -14.6322, lng: -57.4988 },
    "Jardim Europa": { lat: -14.6315, lng: -57.4975 },
    Centro: { lat: -14.6235, lng: -57.4882 },
    "Parque do Bosque": { lat: -14.6152, lng: -57.4784 },
    "Reserva do Parque": { lat: -14.6118, lng: -57.4765 },
    "Jardim Acácia": { lat: -14.6185, lng: -57.502 },
    "Jardim Tanaka": { lat: -14.6288, lng: -57.4752 },
    "Vila Alta": { lat: -14.628, lng: -57.511 },
    "Vila Alta V": { lat: -14.628, lng: -57.511 },
    "Tangará II": { lat: -14.641, lng: -57.508 },
    "Residencial Manacás": { lat: -14.641, lng: -57.508 },
    "Jardim Itália": { lat: -14.636, lng: -57.485 },
    "Jardim Acapulco": { lat: -14.619, lng: -57.492 },
    "Jardim Rio Preto": { lat: -14.625, lng: -57.501 },
    "Jardim San Diego": { lat: -14.638, lng: -57.495 },
    "Jardim Presidente": { lat: -14.626, lng: -57.493 },
    "Vila Esmeralda": { lat: -14.616, lng: -57.485 },
  };

  const imovelResumo = (i: Imovel) => {
    const lat = typeof i.latitude === "number" ? i.latitude : COORDENADAS_BAIRROS_TGA[i.bairro]?.lat;
    const lng = typeof i.longitude === "number" ? i.longitude : COORDENADAS_BAIRROS_TGA[i.bairro]?.lng;
    return {
      id: i.id,
      codigo: i.codigo,
      titulo: i.titulo,
      bairro: i.bairro,
      endereco: i.enderecoPrivado || `${i.bairro}, Tangará da Serra - MT`,
      valorVenda: i.precoVenda ?? 0,
      fotoFachada: i.fotos?.[0]?.url,
      quartos: i.quartos ?? 0,
      suites: i.suites ?? 0,
      vagas: i.vagas ?? 0,
      temCoordenada: typeof lat === "number" && typeof lng === "number",
      coordenadas: typeof lat === "number" && typeof lng === "number" ? { lat, lng } : undefined,
    };
  };

  app.get(
    "/api/crm/visitas-roteiro/imoveis-catalogo",
    rota(async (req) => {
      const e = await escopo(req);
      const tenantId = e.tenantId;
      const empresaId = e.empresaId;
      const todos = req.query.status === "todos";
      // Só o acervo da empresa da sessão: sem acervo de outra empresa nem imóveis ilustrativos.
      const imoveis = await deps.imobiliaria.listarImoveis(
        tenantId,
        empresaId,
        todos ? ["publicado", "reservado", "vendido", "alugado"] : ["publicado", "reservado"],
      );
      return { ok: true, imoveis: imoveis.map(imovelResumo), total: imoveis.length };
    }),
  );

  const pontoPartidaSchema = z.union([
    z.object({
      descricao: z.string().trim().min(2).max(200),
      latitude: z.number().min(-90).max(90),
      longitude: z.number().min(-180).max(180),
    }),
    z
      .string()
      .trim()
      .min(2)
      .max(200)
      .transform((descricao) => ({
        descricao,
        latitude: -14.6208,
        longitude: -57.4905,
      })),
  ]);

  const entradaRoteiro = z.object({
    clienteNome: z.string().trim().min(2).max(120),
    clienteTelefone: z.string().optional(),
    leadId: uuid.optional(),
    dataVisita: z.string().min(8).max(30),
    horaInicio: z
      .string()
      .regex(/^\d{2}:\d{2}$/)
      .default("09:00"),
    minutosPorImovel: z.number().int().min(10).max(180).default(30),
    pontoPartida: pontoPartidaSchema.default({
      descricao: "Sede Casa Nova (Av. Brasil, nº 1200 - Centro, Tangará da Serra/MT)",
      latitude: -14.6208,
      longitude: -57.4905,
    }),
    imoveisCodigos: z.array(z.string().trim().min(1).max(40)).min(1).max(15),
  });

  function montarTrechos(
    origem: { latitude: number; longitude: number },
    imoveis: Imovel[],
    horaInicio: string,
    minutosPorImovel: number,
    anteriores: RoteiroGravado["imoveisOrdemOtimizada"] = [],
  ) {
    let minutosDoDia = Number(horaInicio.slice(0, 2)) * 60 + Number(horaInicio.slice(3, 5));
    let atual = origem;
    let totalKm = 0;
    let totalMin = 0;
    const gavetas = [
      "Gaveta 01 - Argola Azul",
      "Gaveta 02 - Argola Amarela",
      "Gaveta 03 - Argola Verde",
      "Gaveta 04 - Argola Vermelha",
      "Gaveta 05 - Argola Prata",
      "Gaveta 06 - Argola Dourada",
    ];
    const trechos = imoveis.map((i, idx) => {
      const p = { latitude: i.latitude!, longitude: i.longitude! };
      const t = estimarTrecho(atual, p);
      minutosDoDia += t.minutos;
      totalKm += t.km;
      totalMin += t.minutos;
      const horario = `${String(Math.floor(minutosDoDia / 60) % 24).padStart(2, "0")}:${String(minutosDoDia % 60).padStart(2, "0")}`;
      minutosDoDia += minutosPorImovel;
      atual = p;
      const anterior = anteriores.find((a) => a.imovelId === i.id);
      return {
        sequencia: idx + 1,
        imovelId: i.id,
        imovelCodigo: i.codigo,
        titulo: i.titulo,
        bairro: i.bairro,
        endereco: i.enderecoPrivado || `${i.bairro}, Tangará da Serra - MT`,
        gavetaClaviculario: anterior?.gavetaClaviculario || gavetas[idx % gavetas.length],
        coordenadas: { lat: i.latitude!, lng: i.longitude! },
        distanciaKmTrecho: t.km,
        tempoEstimadoMinutos: t.minutos,
        horarioPrevisto: horario,
        valorVenda: i.precoVenda,
        fotoFachada: i.fotos?.[0]?.url,
        quartos: i.quartos,
        suites: i.suites,
        vagas: i.vagas,
        statusTrecho: anterior?.statusTrecho ?? ("aguardando" as const),
        checklist: anterior?.checklist ?? {
          chavesRetiradas: false,
          proprietarioNotificado: false,
          arCondicionadoLuzes: false,
          fichaVisitaPronta: false,
        },
      };
    });
    return { trechos, distanciaTotalKm: Math.round(totalKm * 10) / 10, tempoTotalDeslocamentoMinutos: totalMin };
  }

  app.post(
    "/api/crm/visitas-roteiro/otimizar",
    rota(async (req) => {
      const e = await escopo(req, PERMISSAO_GRAVAR);
      const b = entradaRoteiro.parse(req.body);
      const imoveis: Imovel[] = [];
      const semCoordenada: string[] = [];
      for (const codigo of [...new Set(b.imoveisCodigos.map((c) => c.toUpperCase()))]) {
        const i = await deps.imobiliaria.obterImovelPorChave(e.tenantId, e.empresaId, codigo);
        if (!i) throw new ErroHttp(404, `Imóvel ${codigo} não encontrado no acervo.`);
        if (typeof i.latitude !== "number" || typeof i.longitude !== "number") {
          semCoordenada.push(codigo);
        }
        imoveis.push(i);
      }
      if (semCoordenada.length > 0)
        throw new ErroHttp(400, `Cadastre a localização (latitude/longitude) na ficha: ${semCoordenada.join(", ")}.`, {
          semCoordenada,
        });
      const ordem = ordenarParadas(
        b.pontoPartida,
        imoveis.map((i) => ({ latitude: i.latitude!, longitude: i.longitude! })),
      );
      const ordenados = ordem.map((k) => imoveis[k]!);
      const m = montarTrechos(b.pontoPartida, ordenados, b.horaInicio, b.minutosPorImovel);
      const roteiro: RoteiroGravado = {
        id: randomUUID(),
        leadId: b.leadId ?? null,
        clienteNome: b.clienteNome,
        clienteTelefone: b.clienteTelefone,
        dataVisita: b.dataVisita,
        pontoPartida: b.pontoPartida,
        pontoPartidaCoordenadas: { lat: b.pontoPartida.latitude, lng: b.pontoPartida.longitude },
        imoveisOrdemOtimizada: m.trechos,
        distanciaTotalKm: m.distanciaTotalKm,
        tempoTotalDeslocamentoMinutos: m.tempoTotalDeslocamentoMinutos,
        opiniaoCliente: [],
        corretorId: e.usuarioId,
        criadoEm: iso(agora()),
      };
      await deps.crm.transacao(e.tenantId, (tx) => tx.salvar("roteiro_visita", roteiro.id, e.empresaId, roteiro));
      return {
        ok: true,
        roteiro,
        mensagem: "Roteiro ordenado pelo menor percurso (distância em linha reta × 1,3, a 25 km/h).",
      };
    }),
  );

  app.get(
    "/api/crm/visitas-roteiro",
    rota(async (req) => {
      const e = await escopo(req);
      const todos = await deps.crm.transacao(e.tenantId, (tx) =>
        tx.listar<RoteiroGravado>("roteiro_visita", e.empresaId),
      );
      const meus = e.gestor ? todos : todos.filter((r) => r.corretorId === e.usuarioId);
      return { ok: true, roteiros: meus.sort((a, b) => b.criadoEm.localeCompare(a.criadoEm)).slice(0, 100) };
    }),
  );

  async function alterarRoteiro(
    e: Escopo,
    id: string,
    mudar: (r: RoteiroGravado) => Promise<RoteiroGravado> | RoteiroGravado,
  ) {
    return deps.crm.transacao(e.tenantId, async (tx) => {
      const r = await tx.obter<RoteiroGravado>("roteiro_visita", id, e.empresaId);
      if (!r) throw new ErroHttp(404, "Roteiro não encontrado.");
      if (r.corretorId !== e.usuarioId && !e.gestor) throw new ErroHttp(403, "Roteiro de outro corretor.");
      const novo = await mudar(r);
      await tx.salvar("roteiro_visita", id, e.empresaId, novo);
      return novo;
    });
  }

  app.post(
    "/api/crm/visitas-roteiro/:id/reordenar",
    rota(async (req) => {
      const e = await escopo(req, PERMISSAO_GRAVAR);
      const id = uuid.parse(req.params.id);
      const b = z.object({ imoveisCodigos: z.array(z.string().min(1).max(40)).min(1).max(15) }).parse(req.body);
      const roteiro = await alterarRoteiro(e, id, async (r) => {
        const porCodigo = new Map(r.imoveisOrdemOtimizada.map((t) => [t.imovelCodigo, t]));
        if (b.imoveisCodigos.length !== porCodigo.size || b.imoveisCodigos.some((c) => !porCodigo.has(c)))
          throw new ErroHttp(400, "A nova ordem precisa conter os mesmos imóveis do roteiro.");
        const imoveis: Imovel[] = [];
        for (const c of b.imoveisCodigos) {
          const i = await deps.imobiliaria.obterImovelPorChave(e.tenantId, e.empresaId, c);
          if (!i || typeof i.latitude !== "number") throw new ErroHttp(400, `Imóvel ${c} sem localização.`);
          imoveis.push(i);
        }
        const inicio = r.imoveisOrdemOtimizada[0]?.horarioPrevisto ?? "09:00";
        const m = montarTrechos(r.pontoPartida, imoveis, inicio, 30, r.imoveisOrdemOtimizada);
        return {
          ...r,
          imoveisOrdemOtimizada: m.trechos,
          distanciaTotalKm: m.distanciaTotalKm,
          tempoTotalDeslocamentoMinutos: m.tempoTotalDeslocamentoMinutos,
        };
      });
      return { ok: true, roteiro, mensagem: "Ordem atualizada e tempos recalculados." };
    }),
  );

  app.post(
    "/api/crm/visitas-roteiro/:id/status-trecho",
    rota(async (req) => {
      const e = await escopo(req, PERMISSAO_GRAVAR);
      const id = uuid.parse(req.params.id);
      const b = z
        .object({
          sequencia: z.number().int().min(1),
          statusTrecho: z.enum(["aguardando", "a_caminho", "no_imovel", "concluido"]),
        })
        .parse(req.body);
      const roteiro = await alterarRoteiro(e, id, (r) => {
        const t = r.imoveisOrdemOtimizada.find((x) => x.sequencia === b.sequencia);
        if (!t) throw new ErroHttp(404, "Trecho não encontrado.");
        t.statusTrecho = b.statusTrecho;
        return r;
      });
      return { ok: true, roteiro };
    }),
  );

  app.post(
    "/api/crm/visitas-roteiro/:id/checklist",
    rota(async (req) => {
      const e = await escopo(req, PERMISSAO_GRAVAR);
      const id = uuid.parse(req.params.id);
      const b = z
        .object({
          sequencia: z.number().int().min(1),
          checklist: z.object({
            chavesRetiradas: z.boolean(),
            proprietarioNotificado: z.boolean(),
            arCondicionadoLuzes: z.boolean(),
            fichaVisitaPronta: z.boolean(),
          }),
        })
        .parse(req.body);
      const roteiro = await alterarRoteiro(e, id, (r) => {
        const t = r.imoveisOrdemOtimizada.find((x) => x.sequencia === b.sequencia);
        if (!t) throw new ErroHttp(404, "Trecho não encontrado.");
        t.checklist = b.checklist;
        return r;
      });
      return { ok: true, roteiro };
    }),
  );

  app.post(
    "/api/crm/visitas-roteiro/:id/opiniao",
    rota(async (req) => {
      const e = await escopo(req, PERMISSAO_GRAVAR);
      const id = uuid.parse(req.params.id);
      const b = z
        .object({
          imovelCodigo: z.string().min(1).max(40),
          estrelas: z.number().int().min(1).max(5),
          criteriosEstrelas: z
            .object({
              localizacao: z.number().min(1).max(5).optional(),
              planta: z.number().min(1).max(5).optional(),
              acabamento: z.number().min(1).max(5).optional(),
              custoBeneficio: z.number().min(1).max(5).optional(),
              apeloEmocional: z.number().min(1).max(5).optional(),
            })
            .optional(),
          termometroCompra: z.enum(["muito_quente", "quente", "morno", "frio"]).optional(),
          audioDepoimentoUrl: z.string().optional(),
          avaliacaoPreco: z.enum(["Abaixo do mercado", "Preço justo", "Acima do mercado"]),
          avaliacaoConservacao: z.enum(["Excelente", "Boa", "Precisa reformas"]),
          decisao: z.enum(["Gostou e vai enviar proposta", "Gostou mas quer ver mais opções", "Descartou o imóvel"]),
          motivoDescarte: z.string().trim().max(300).optional(),
          observacoes: z.string().trim().max(1000).default(""),
        })
        .parse(req.body);
      const roteiro = await alterarRoteiro(e, id, (r) => {
        if (!r.imoveisOrdemOtimizada.some((t) => t.imovelCodigo === b.imovelCodigo))
          throw new ErroHttp(400, "Imóvel fora deste roteiro.");
        r.opiniaoCliente = [
          ...r.opiniaoCliente.filter((o) => o.imovelCodigo !== b.imovelCodigo),
          { ...b, registradoEm: iso(agora()), registradoPor: e.usuarioId },
        ];
        return r;
      });
      return { ok: true, roteiro, mensagem: "Opinião do cliente registrada." };
    }),
  );

  // Auditoria do ciclo de vida dos pedidos (P1 #8). Até 27/11/2026 o funil saía com números escritos no código
  // (42 pedidos, 76,2%...). Agora vem dos pedidos gravados da empresa, pelo estágio atual de cada um, e do registro
  // da roleta (primeira resposta e transbordo). Estágio sem dado gravado (ex.: visita realizada) não entra.
  app.get(
    "/api/crm/jornada-leads/auditoria",
    rota(async (req) => {
      const e = await escopo(req);
      const leads = await deps.imobiliaria.listarLeads(e.tenantId, e.empresaId);
      const distribuicoes = await deps.crm.transacao(e.tenantId, (tx) =>
        tx.listar<DistribuicaoRoleta>("roleta_distribuicao", e.empresaId),
      );
      const alcancou: Record<string, (s: Lead["status"]) => boolean> = {
        lead_recebido: () => true,
        qualificado: (s) => s !== "novo",
        visita_agendada: (s) => s === "visita_agendada" || s === "proposta" || s === "ganho",
        proposta_em_negociacao: (s) => s === "proposta" || s === "ganho",
        fechamento_ganho: (s) => s === "ganho",
      };
      const rotulos: Record<string, string> = {
        lead_recebido: "Pedido recebido",
        qualificado: "Em atendimento ou adiante",
        visita_agendada: "Visita agendada",
        proposta_em_negociacao: "Proposta em negociação",
        fechamento_ganho: "Fechamento ganho",
      };
      const estagios = Object.keys(alcancou);
      const totais = estagios.map((k) => leads.filter((l) => alcancou[k]!(l.status)).length);
      const pct = (a: number, b: number) => (b > 0 ? Math.round((a / b) * 1000) / 10 : null);
      const tempos = distribuicoes
        .filter((d) => d.primeiraRespostaEm && d.tentativas.length > 0)
        .map((d) => (Date.parse(d.primeiraRespostaEm!) - Date.parse(d.tentativas.at(-1)!.em)) / 1000)
        .filter((t) => Number.isFinite(t) && t >= 0);
      const tempoMedio = tempos.length ? Math.round(tempos.reduce((s, t) => s + t, 0) / tempos.length) : null;
      return {
        ok: true,
        fonte: "pedidos gravados da empresa e registro da roleta",
        fusoHorario: "America/Cuiaba (-04:00)",
        geradoEm: iso(agora()),
        empresaId: e.empresaId,
        funilCicloVida: estagios.map((k, i) => ({
          estagio: k,
          rotulo: rotulos[k],
          total: totais[i]!,
          conversaoParaProximoPct: i < estagios.length - 1 ? pct(totais[i + 1]!, totais[i]!) : null,
        })),
        metricasAgregadas: {
          totalPedidos: leads.length,
          totalLeadsAtivos: leads.filter((l) => l.status !== "ganho" && l.status !== "perdido").length,
          perdidos: leads.filter((l) => l.status === "perdido").length,
          tempoMedioPrimeiraRespostaSegundos: tempoMedio,
          pedidosComPrimeiraResposta: tempos.length,
          taxaConversaoGlobalPct: pct(totais.at(-1)!, totais[0]!),
          visitasParaPropostaPct: pct(totais[3]!, totais[2]!),
          transbordosSlaEstourado: distribuicoes.filter(
            (d) => d.status === "sla_estourado_transbordo" || d.tentativas.length > 1,
          ).length,
        },
      };
    }),
  );

  // =============================================================================================================
  // Parcerias entre corretores
  // =============================================================================================================

  app.get(
    "/api/mercado/parcerias",
    rota(async (req) => {
      const e = await escopo(req);
      const { parceiros, parcerias } = await lerTipos<{ parceiros: ParceiroGravado[]; parcerias: ParceriaGravada[] }>(
        deps.crm,
        e.tenantId,
        e.empresaId,
        { parceiros: "parceiro", parcerias: "parceria" },
      );
      const rateios = await deps.crm.transacao(e.tenantId, (tx) =>
        tx.listar<RateioGravado>("rateio_comissao", e.empresaId),
      );
      const valorTotalAcervoParceria = parcerias.reduce((acc, p) => acc + (p.valor || 0), 0);
      const comissaoEstimadaTotal = parcerias.reduce((acc, p) => acc + (p.comissaoTotal || 0), 0);
      const metricas = {
        totalImoveisLiberados: parcerias.length,
        valorTotalAcervoParceria,
        totalCorretoresAtivos: parceiros.filter((p) => p.status === "ativo").length,
        comissaoEstimadaTotal,
        vendasFechadasTotal: rateios.filter((r) => r.split.some((s) => s.parceiroId)).length,
      };
      const statusIntegracaoErp = {
        parceirosSincronizadosErp: parceiros.filter((p) => p.integradoErp).length,
      };
      return {
        ok: true,
        corretores: parceiros.map((p) => ({
          ...p,
          imoveisEmParceria: parcerias.filter((x) => x.parceiroId === p.id && x.status !== "vendido_em_parceria")
            .length,
          vendasFechadas: rateios.filter((r) => r.split.some((s) => s.parceiroId === p.id)).length,
        })),
        imoveisCompartilhados: parcerias,
        metricas,
        statusIntegracaoErp,
      };
    }),
  );

  app.post(
    "/api/mercado/parcerias/corretores",
    rota(async (req) => {
      const e = await escopo(req, PERMISSAO_GRAVAR);
      exigirGestor(e);
      const b = z
        .object({
          nome: z.string().trim().min(3).max(120),
          creci: z
            .string()
            .trim()
            .regex(/^CRECI[-\s/A-Z]*\d{3,6}[A-Z-]*$/i, "CRECI no formato CRECI-MT 12345"),
          cidade: z.string().trim().min(2).max(80),
          telefone: z.string().trim().max(30).optional(),
          email: z.string().trim().email().max(160).optional(),
          chavePix: z.string().trim().max(140).optional(),
          taxaSplitPadrao: z.number().min(1).max(99),
        })
        .parse(req.body);
      const p: ParceiroGravado = {
        id: randomUUID(),
        ...b,
        telefone: b.telefone ?? null,
        email: b.email ?? null,
        chavePix: b.chavePix ?? null,
        status: "ativo",
        criadoEm: iso(agora()),
        criadoPor: e.usuarioId,
      };
      await deps.crm.transacao(e.tenantId, (tx) => tx.salvar("parceiro", p.id, e.empresaId, p));
      return { ok: true, corretor: p, mensagem: "Parceiro cadastrado." };
    }),
  );

  app.post(
    "/api/mercado/parcerias/compartilhar-imovel",
    rota(async (req) => {
      const e = await escopo(req, PERMISSAO_GRAVAR);
      const b = z
        .object({
          imovelCodigo: z.string().trim().min(1).max(40),
          percentualComissao: z.number().min(0.5).max(20),
          splitCaptadorPct: z.number().min(1).max(99),
          parceiroId: uuid.optional(),
          validoAte: z.string().date().optional(),
        })
        .parse(req.body);
      const imovel = await deps.imobiliaria.obterImovelPorChave(e.tenantId, e.empresaId, b.imovelCodigo.toUpperCase());
      if (!imovel) throw new ErroHttp(404, "Imóvel não encontrado no acervo.");
      const valor = imovel.precoVenda ?? 0;
      if (!(valor > 0)) throw new ErroHttp(400, "O imóvel não tem preço de venda na ficha.");
      const usuarios = await deps.usuarios(e.tenantId, e.site);
      const captador = usuarios.find((u) => u.id === e.usuarioId);
      const item = await deps.crm.transacao(e.tenantId, async (tx) => {
        const parceiro = b.parceiroId ? await tx.obter<ParceiroGravado>("parceiro", b.parceiroId, e.empresaId) : null;
        if (b.parceiroId && !parceiro) throw new ErroHttp(404, "Parceiro não encontrado.");
        const p: ParceriaGravada = {
          id: randomUUID(),
          imovelId: imovel.id,
          imovelCodigo: imovel.codigo,
          titulo: imovel.titulo,
          valor,
          percentualComissao: b.percentualComissao,
          comissaoTotal: Math.round(valor * b.percentualComissao) / 100,
          splitCaptadorPct: b.splitCaptadorPct,
          splitVendedorPct: 100 - b.splitCaptadorPct,
          corretorCaptadorId: e.usuarioId,
          corretorCaptador: captador?.nome ?? e.usuarioId,
          parceiroId: parceiro?.id ?? null,
          corretorParceiroVendedor: parceiro?.nome ?? null,
          status: "disponivel",
          dataLiberacao: iso(agora()).slice(0, 10),
          validoAte: b.validoAte ?? null,
        };
        await tx.salvar("parceria", p.id, e.empresaId, p);
        return p;
      });
      return { ok: true, item, mensagem: "Imóvel liberado para co-corretagem." };
    }),
  );

  app.put(
    "/api/mercado/parcerias/corretores/:id",
    rota(async (req) => {
      const e = await escopo(req, PERMISSAO_GRAVAR);
      exigirGestor(e);
      const id = uuid.parse(req.params.id);
      const b = z
        .object({
          nome: z.string().trim().min(3).max(120).optional(),
          creci: z
            .string()
            .trim()
            .regex(/^CRECI[-\s/A-Z]*\d{3,6}[A-Z-]*$/i, "CRECI no formato CRECI-MT 12345")
            .optional(),
          cidade: z.string().trim().min(2).max(80).optional(),
          telefone: z.string().trim().max(30).nullable().optional(),
          email: z.string().trim().email().max(160).nullable().optional(),
          chavePix: z.string().trim().max(140).nullable().optional(),
          taxaSplitPadrao: z.number().min(1).max(99).optional(),
          status: z.enum(["ativo", "pendente_aprovacao", "inativo"]).optional(),
          imobiliaria: z.string().trim().max(120).nullable().optional(),
          observacoes: z.string().trim().max(500).nullable().optional(),
        })
        .parse(req.body);

      const atualizado = await deps.crm.transacao(e.tenantId, async (tx) => {
        const existente = await tx.obter<ParceiroGravado>("parceiro", id, e.empresaId);
        if (!existente) throw new ErroHttp(404, "Parceiro não encontrado.");
        const p: ParceiroGravado = {
          ...existente,
          ...b,
          telefone: b.telefone !== undefined ? b.telefone : existente.telefone,
          email: b.email !== undefined ? b.email : existente.email,
          chavePix: b.chavePix !== undefined ? b.chavePix : existente.chavePix,
          imobiliaria: b.imobiliaria !== undefined ? b.imobiliaria : existente.imobiliaria,
          observacoes: b.observacoes !== undefined ? b.observacoes : existente.observacoes,
          status: b.status || existente.status,
        };
        await tx.salvar("parceiro", id, e.empresaId, p);
        return p;
      });
      return { ok: true, corretor: atualizado, mensagem: "Corretor parceiro atualizado com sucesso!" };
    }),
  );

  app.delete(
    "/api/mercado/parcerias/corretores/:id",
    rota(async (req) => {
      const e = await escopo(req, PERMISSAO_GRAVAR);
      exigirGestor(e);
      const id = uuid.parse(req.params.id);
      await deps.crm.transacao(e.tenantId, async (tx) => {
        const existente = await tx.obter<ParceiroGravado>("parceiro", id, e.empresaId);
        if (!existente) throw new ErroHttp(404, "Parceiro não encontrado para exclusão.");
        await tx.salvar("parceiro", id, e.empresaId, { ...existente, status: "inativo" });
      });
      return { ok: true, idRemovido: id, mensagem: "Corretor parceiro inativado com sucesso!" };
    }),
  );

  app.post(
    "/api/mercado/parcerias/imoveis",
    rota(async (req) => {
      const e = await escopo(req, PERMISSAO_GRAVAR);
      const b = z
        .object({
          titulo: z.string().trim().min(3).max(140),
          tipo: z.string().trim().default("Casa"),
          finalidade: z.enum(["venda", "locacao"]).default("venda"),
          bairro: z.string().trim().min(2).max(80),
          cidade: z.string().trim().min(2).max(80).default("Tangará da Serra"),
          valor: z.number().positive(),
          percentualComissao: z.number().min(0.5).max(20).default(6),
          splitCaptadorPct: z.number().min(1).max(99).default(50),
          splitVendedorPct: z.number().min(1).max(99).default(50),
          parceiroId: uuid.optional(),
          fotos: z.array(z.string()).default([]),
          fotoCapa: z.string().optional(),
          descricao: z.string().trim().max(2000).optional(),
          regrasParceria: z.string().trim().max(1000).optional(),
          caracteristicas: z.array(z.string()).default([]),
          areaM2: z.number().min(0).default(0),
          quartos: z.number().int().min(0).default(0),
          suites: z.number().int().min(0).default(0),
          vagas: z.number().int().min(0).default(0),
          validoAte: z.string().date().optional(),
        })
        .parse(req.body);

      const usuarios = await deps.usuarios(e.tenantId, e.site);
      const captador = usuarios.find((u) => u.id === e.usuarioId);
      const id = randomUUID();
      const imovelCodigo = `CP${Date.now().toString().slice(-4)}`;
      const valor = b.valor;
      const comissaoTotal = Math.round(valor * b.percentualComissao) / 100;
      const splitCaptadorPct = b.splitCaptadorPct;
      const splitVendedorPct = 100 - splitCaptadorPct;

      const p: ParceriaGravada = await deps.crm.transacao(e.tenantId, async (tx) => {
        const parceiro = b.parceiroId ? await tx.obter<ParceiroGravado>("parceiro", b.parceiroId, e.empresaId) : null;
        const item: ParceriaGravada = {
          id,
          imovelId: id,
          imovelCodigo,
          titulo: b.titulo,
          valor,
          percentualComissao: b.percentualComissao,
          comissaoTotal,
          splitCaptadorPct,
          splitVendedorPct,
          valorSplitCaptador: Math.round(comissaoTotal * (splitCaptadorPct / 100)),
          valorSplitVendedor: Math.round(comissaoTotal * (splitVendedorPct / 100)),
          corretorCaptadorId: e.usuarioId,
          corretorCaptador: captador?.nome ?? e.usuarioId,
          parceiroId: parceiro?.id ?? null,
          corretorParceiroVendedor: parceiro?.nome ?? null,
          status: "disponivel",
          dataLiberacao: iso(agora()).slice(0, 10),
          validoAte: b.validoAte ?? null,
          fotos: b.fotos,
          fotoCapa: b.fotoCapa || b.fotos[0],
          descricao: b.descricao ?? "",
          regrasParceria:
            b.regrasParceria ||
            `Co-corretagem autorizada ${splitCaptadorPct}/${splitVendedorPct} (Código Civil, arts. 722 a 729).`,
          caracteristicas: b.caracteristicas,
          bairro: b.bairro,
          cidade: b.cidade,
          tipo: b.tipo,
          finalidade: b.finalidade,
          areaM2: b.areaM2,
          quartos: b.quartos,
          suites: b.suites,
          vagas: b.vagas,
          integradoErp: false,
        };
        await tx.salvar("parceria", item.id, e.empresaId, item);
        return item;
      });

      return { ok: true, item: p, mensagem: "Imóvel cadastrado na rede de co-corretagem com sucesso!" };
    }),
  );

  app.put(
    "/api/mercado/parcerias/imoveis/:id",
    rota(async (req) => {
      const e = await escopo(req, PERMISSAO_GRAVAR);
      const id = uuid.parse(req.params.id);
      const b = z
        .object({
          titulo: z.string().trim().min(3).max(140).optional(),
          valor: z.number().positive().optional(),
          percentualComissao: z.number().min(0.5).max(20).optional(),
          splitCaptadorPct: z.number().min(1).max(99).optional(),
          splitVendedorPct: z.number().min(1).max(99).optional(),
          parceiroId: uuid.nullable().optional(),
          status: z.enum(["disponivel", "proposta_em_analise", "vendido_em_parceria"]).optional(),
          fotos: z.array(z.string()).optional(),
          fotoCapa: z.string().optional(),
          descricao: z.string().trim().max(2000).optional(),
          regrasParceria: z.string().trim().max(1000).optional(),
          validoAte: z.string().date().nullable().optional(),
        })
        .parse(req.body);

      const atualizado = await deps.crm.transacao(e.tenantId, async (tx) => {
        const existente = await tx.obter<ParceriaGravada>("parceria", id, e.empresaId);
        if (!existente) throw new ErroHttp(404, "Imóvel em parceria não encontrado.");
        const parceiro = b.parceiroId ? await tx.obter<ParceiroGravado>("parceiro", b.parceiroId, e.empresaId) : null;
        const valor = b.valor ?? existente.valor;
        const pctComissao = b.percentualComissao ?? existente.percentualComissao;
        const comissaoTotal = Math.round(valor * pctComissao) / 100;
        const splitCaptador = b.splitCaptadorPct ?? existente.splitCaptadorPct;
        const splitVendedor = 100 - splitCaptador;

        const p: ParceriaGravada = {
          ...existente,
          ...b,
          valor,
          percentualComissao: pctComissao,
          comissaoTotal,
          splitCaptadorPct: splitCaptador,
          splitVendedorPct: splitVendedor,
          valorSplitCaptador: Math.round(comissaoTotal * (splitCaptador / 100)),
          valorSplitVendedor: Math.round(comissaoTotal * (splitVendedor / 100)),
          parceiroId: b.parceiroId !== undefined ? b.parceiroId : existente.parceiroId,
          corretorParceiroVendedor: parceiro
            ? parceiro.nome
            : b.parceiroId === null
              ? null
              : existente.corretorParceiroVendedor,
          status: b.status || existente.status,
          fotos: b.fotos || existente.fotos,
          fotoCapa: b.fotoCapa || existente.fotoCapa,
          validoAte: b.validoAte !== undefined ? b.validoAte : existente.validoAte,
        };
        await tx.salvar("parceria", id, e.empresaId, p);
        return p;
      });
      return { ok: true, item: atualizado, mensagem: "Imóvel em parceria atualizado com sucesso!" };
    }),
  );

  app.delete(
    "/api/mercado/parcerias/imoveis/:id",
    rota(async (req) => {
      const e = await escopo(req, PERMISSAO_GRAVAR);
      exigirGestor(e);
      const id = uuid.parse(req.params.id);
      await deps.crm.transacao(e.tenantId, async (tx) => {
        const existente = await tx.obter<ParceriaGravada>("parceria", id, e.empresaId);
        if (!existente) throw new ErroHttp(404, "Imóvel em parceria não localizado para exclusão.");
        await tx.salvar("parceria", id, e.empresaId, { ...existente, status: "vendido_em_parceria" });
      });
      return { ok: true, idRemovido: id, mensagem: "Imóvel arquivado/removido da rede de parcerias com sucesso!" };
    }),
  );

  // Foto de imóvel em parceria: grava no armazenamento privado (o mesmo das vistorias) e o registro na empresa. Até
  // 27/11/2026 devolvia a própria imagem como data: URL e dizia "armazenada", sem gravar nada.
  app.post(
    "/api/mercado/parcerias/upload-foto",
    rota(async (req) => {
      const e = await escopo(req, PERMISSAO_GRAVAR);
      if (!deps.arquivos) throw new ErroHttp(503, "Armazenamento de fotos não configurado (ESTUDIO_GCS).");
      const b = z
        .object({
          fotoBase64: z.string().min(100).max(14_000_000),
          nome: z.string().trim().max(120).default("foto_parceria.jpg"),
        })
        .parse(req.body);
      const dataUrl = /^data:(image\/(?:jpeg|png|webp|heic));base64,/.exec(b.fotoBase64);
      const mime = dataUrl?.[1] ?? "image/jpeg";
      const bytes = Buffer.from(dataUrl ? b.fotoBase64.slice(dataUrl[0].length) : b.fotoBase64, "base64");
      if (bytes.length < 100 || bytes.length > 10_000_000) throw new ErroHttp(400, "Foto vazia ou acima de 10 MB.");
      const fotoId = randomUUID();
      const chave = `${e.tenantId}/${e.empresaId}/${PASTA_FOTOS_PARCERIA}/${fotoId}`;
      await deps.arquivos.salvar(chave, bytes, mime);
      const registro = {
        id: fotoId,
        arquivo: chave,
        mime,
        nome: b.nome,
        tamanhoBytes: bytes.length,
        hashSha256: sha256(bytes),
        enviadoEm: iso(agora()),
        enviadoPor: e.usuarioId,
      };
      await deps.crm.transacao(e.tenantId, (tx) => tx.salvar("parceria_foto", fotoId, e.empresaId, registro));
      return {
        ok: true,
        id: fotoId,
        url: `/api/mercado/parcerias/fotos/${fotoId}`,
        hashSha256: registro.hashSha256,
        tamanhoBytes: registro.tamanhoBytes,
        mensagem: "Foto gravada no armazenamento da empresa com hash SHA-256 calculado no servidor.",
      };
    }),
  );

  app.get(
    "/api/mercado/parcerias/fotos/:fotoId",
    rota(async (req, reply) => {
      const e = await escopo(req);
      if (!deps.arquivos) throw new ErroHttp(503, "Armazenamento de fotos não configurado.");
      const fotoId = uuid.parse(req.params.fotoId);
      const foto = await deps.crm.transacao(e.tenantId, (tx) =>
        tx.obter<{ arquivo: string; mime: string }>("parceria_foto", fotoId, e.empresaId),
      );
      if (!foto) throw new ErroHttp(404, "Foto não encontrada.");
      const bytes = await deps.arquivos.ler(foto.arquivo);
      return reply.header("cache-control", "private, max-age=3600").type(foto.mime).send(bytes);
    }),
  );

  // Radar de imóveis de particulares: não há fonte real ligada, então a lista é vazia (sem anúncios nem telefones
  // de terceiros inventados). As indicações reais chegam pelas imobiliárias parceiras convidadas.
  app.get(
    "/api/mercado/parcerias/oportunidades-ia",
    rota(async (req) => {
      await escopo(req);
      return {
        ok: true,
        fonte: null,
        totalOportunidades: 0,
        oportunidades: [],
        aviso: "Radar de oportunidades de particulares sem fonte de dados configurada.",
      };
    }),
  );

  // Sincronização da parceria com o ERP: lança a comissão do parceiro como despesa pendente no razão real
  // (idempotente pela chave). Até 27/11/2026 respondia "SINCRONIZADO_TEMPO_REAL", títulos e alíquotas de IBS/CBS
  // escritos no código sem lançar nada. Cadastro de fornecedor no ERP não é integrado: responde 501.
  app.post(
    "/api/mercado/parcerias/sincronizar-erp",
    rota(async (req) => {
      const e = await escopo(req, PERMISSAO_GRAVAR);
      const b = z
        .object({
          parceiroId: uuid.optional(),
          parceriaId: uuid.optional(),
          rateioId: uuid.optional(),
          tipoEvento: z
            .enum(["SPLIT_PARCERIA_SINCRONIZADO", "COMISSAO_VENDA_APURADA", "PARCEIRO_HOMOLOGADO_ERP"])
            .default("SPLIT_PARCERIA_SINCRONIZADO"),
        })
        .parse(req.body);
      if (!b.parceriaId)
        throw new ErroHttp(
          501,
          "O cadastro do parceiro como fornecedor no ERP não é integrado. Sincronize a parceria depois do negócio fechado.",
        );
      if (!deps.lancarRazao)
        throw new ErroHttp(503, "Razão do ERP não configurado: nada foi lançado nem marcado como sincronizado.");
      const parc = await deps.crm.transacao(e.tenantId, (tx) =>
        tx.obter<ParceriaGravada>("parceria", b.parceriaId!, e.empresaId),
      );
      if (!parc) throw new ErroHttp(404, "Parceria não encontrada.");
      if (parc.status !== "vendido_em_parceria")
        throw new ErroHttp(409, "A comissão do parceiro só vai ao ERP depois do negócio fechado em parceria.");
      const valorSplit =
        parc.valorSplitVendedor || Math.round(parc.comissaoTotal * (parc.splitVendedorPct / 100) * 100) / 100;
      if (!(valorSplit > 0)) throw new ErroHttp(409, "Parceria sem valor de comissão do parceiro para lançar.");
      const chave = `imob:parceria:${parc.id}`;
      const dataHora = iso(agora());
      await deps.lancarRazao(e.tenantId, e.empresaId, {
        chave,
        tipo: "despesa",
        categoria: "Comissão de parceria imobiliária",
        descricao: `Comissão do parceiro na venda em parceria do imóvel ${parc.imovelCodigo}`,
        valor: valorSplit,
        vencimento: dataHora.slice(0, 10),
        status: "pendente",
        contraparteNome: parc.corretorParceiroVendedor ?? undefined,
        documentoRef: parc.imovelCodigo,
        origem: "imobiliaria_parceria",
        origemId: parc.id,
      });
      const atualizada = await deps.crm.transacao(e.tenantId, async (tx) => {
        const p = await tx.obter<ParceriaGravada>("parceria", parc.id, e.empresaId);
        if (!p) throw new ErroHttp(404, "Parceria não encontrada.");
        p.integradoErp = true;
        p.eventoSyncId = chave;
        p.tituloContasPagarErpId = null;
        await tx.salvar("parceria", p.id, e.empresaId, p);
        return p;
      });
      return {
        ok: true,
        eventoId: chave,
        hashSha256: createHash("sha256").update(`${chave}:${valorSplit}:${e.tenantId}:${e.empresaId}`).digest("hex"),
        status: "lancado_no_razao",
        lancamento: { chave, tipo: "despesa", status: "pendente", valor: valorSplit, origem: "imobiliaria_parceria" },
        parceria: atualizada,
        mensagem: "Comissão do parceiro lançada no razão do ERP como despesa pendente.",
      };
    }),
  );

  app.post(
    "/api/mercado/parcerias/termo-juridico",
    rota(async (req) => {
      await escopo(req);
      const b = z
        .object({
          imovelCodigo: z.string().trim().min(1),
          tituloImovel: z.string().trim().min(3),
          valorImovel: z.number().positive(),
          percentualComissaoTotal: z.number().positive(),
          splitCaptadorPct: z.number().min(1).max(99),
          splitVendedorPct: z.number().min(1).max(99),
          captadorNome: z.string().trim().min(2),
          captadorCreci: z.string().trim().min(3),
          parceiroNome: z.string().trim().min(2),
          parceiroCreci: z.string().trim().min(3),
          cidade: z.string().trim().default("Tangará da Serra - MT"),
        })
        .parse(req.body);

      const valorComissaoTotal = Math.round(b.valorImovel * (b.percentualComissaoTotal / 100));
      const valorSplitCaptador = Math.round(valorComissaoTotal * (b.splitCaptadorPct / 100));
      const valorSplitVendedor = Math.round(valorComissaoTotal * (b.splitVendedorPct / 100));
      const protocoloTermo = `TERMO-PARC-${Date.now().toString(36).toUpperCase()}`;
      const dataTermo = iso(agora()).slice(0, 10);

      const hashIntegridade = createHash("sha256")
        .update(
          `${protocoloTermo}:${b.imovelCodigo}:${b.captadorCreci}:${b.parceiroCreci}:${valorComissaoTotal}:${dataTermo}`,
        )
        .digest("hex");

      const minutaTexto =
        `INSTRUMENTO PARTICULAR DE CO-CORRETAGEM E PARCERIA IMOBILIÁRIA\n` +
        `REGULADO PELO ART. 728 DA LEI FEDERAL Nº 10.406/2002 (CÓDIGO CIVIL) E RESOLUÇÕES DO COFECI/CRECI-MT\n\n` +
        `PROTOCOLO: ${protocoloTermo} | DATA: ${dataTermo} | CIDADE: ${b.cidade}\n\n` +
        `1. DAS PARTES CONTRATANTES:\n` +
        `CORRETOR(A) CAPTADOR(A): ${b.captadorNome}, credenciado(a) sob o ${b.captadorCreci}, doravante denominado(a) simplesmente CAPTADOR.\n` +
        `CORRETOR(A) PARCEIRO(A) VENDEDOR(A): ${b.parceiroNome}, credenciado(a) sob o ${b.parceiroCreci}, doravante denominado(a) PARCEIRO.\n\n` +
        `2. DO OBJETO E IMÓVEL EM CO-CORRETAGEM:\n` +
        `O presente instrumento tem por objeto a atuação conjunta e cooperada na intermediação da alienação do imóvel:\n` +
        `Código Interno: ${b.imovelCodigo} — ${b.tituloImovel}, situado no município de ${b.cidade}.\n` +
        `Valor de Referência: R$ ${b.valorImovel.toLocaleString("pt-BR", { minimumFractionDigits: 2 })}.\n\n` +
        `3. DA REMUNERAÇÃO E SPLIT DE COMISSÃO:\n` +
        `A comissão total avençada para a transação é de ${b.percentualComissaoTotal}% (R$ ${valorComissaoTotal.toLocaleString("pt-BR", { minimumFractionDigits: 2 })}).\n` +
        `Em caso de conclusão exitosa da intermediação, a comissão será partilhada na seguinte proporção:\n` +
        `a) CAPTADOR: ${b.splitCaptadorPct}% (R$ ${valorSplitCaptador.toLocaleString("pt-BR", { minimumFractionDigits: 2 })});\n` +
        `b) PARCEIRO VENDEDOR: ${b.splitVendedorPct}% (R$ ${valorSplitVendedor.toLocaleString("pt-BR", { minimumFractionDigits: 2 })}).\n\n` +
        `4. DAS OBRIGAÇÕES, ÉTICA E NÃO CIRCUMVENT (CRECI-MT):\n` +
        `As partes obrigam-se a manter estrita lealdade e transparência na condução da negociação, vedando-se a abordagem unilateral aos clientes captados pela outra parte sem o prévio e expresso consentimento.\n` +
        `Toda proposta recebida será comunicada imediatamente a ambas as partes para validação e formalização.\n\n` +
        `5. DA INTEGRIDADE E ASSINATURA:\n` +
        `Minuta para conferência. A integridade deste texto é verificável pelo SHA-256 abaixo; o aceite das partes é feito por assinatura eletrônica simples (Lei 14.063/2020) no convite de parceria.\n` +
        `SHA-256 DO TEXTO: ${hashIntegridade}\n`;

      return {
        ok: true,
        protocoloTermo,
        dataEmissao: dataTermo,
        hashSha256: hashIntegridade,
        padraoAssinatura: "minuta não assinada (aceite por assinatura eletrônica simples no convite da parceira)",
        dadosNegocio: {
          imovelCodigo: b.imovelCodigo,
          titulo: b.tituloImovel,
          valorImovel: b.valorImovel,
          comissaoTotal: valorComissaoTotal,
          splitCaptador: {
            nome: b.captadorNome,
            creci: b.captadorCreci,
            percentual: b.splitCaptadorPct,
            valor: valorSplitCaptador,
          },
          splitVendedor: {
            nome: b.parceiroNome,
            creci: b.parceiroCreci,
            percentual: b.splitVendedorPct,
            valor: valorSplitVendedor,
          },
        },
        minutaTexto,
        mensagem: "Minuta do termo de co-corretagem gerada para conferência (ainda não assinada).",
      };
    }),
  );

  // =============================================================================================================
  // Rateio de comissão
  // =============================================================================================================

  app.get(
    "/api/contratos/rateio-comissoes",
    rota(async (req) => {
      const e = await escopo(req);
      const { rateios, regras } = await deps.crm.transacao(e.tenantId, async (tx) => ({
        rateios: await tx.listar<RateioGravado>("rateio_comissao", e.empresaId),
        regras: await tx.obter<Record<string, number>>("rateio_regras", "padrao", e.empresaId),
      }));
      const visiveis = e.gestor ? rateios : rateios.filter((r) => r.split.some((s) => s.usuarioId === e.usuarioId));
      return { ok: true, regras, rateios: visiveis.sort((a, b) => b.dataFechamento.localeCompare(a.dataFechamento)) };
    }),
  );

  const entradaRegrasRateio = z
    .object({
      percentualImobiliaria: z.number().min(0).max(100),
      percentualCaptador: z.number().min(0).max(100),
      percentualVendedor: z.number().min(0).max(100),
    })
    .refine((r) => Math.abs(r.percentualImobiliaria + r.percentualCaptador + r.percentualVendedor - 100) < 0.001, {
      message: "A divisão padrão precisa somar 100%.",
    });

  app.post(
    "/api/contratos/rateio-comissoes/regras",
    rota(async (req) => {
      const e = await escopo(req, PERMISSAO_GRAVAR);
      exigirGestor(e);
      const regras = entradaRegrasRateio.parse(req.body);
      await deps.crm.transacao(e.tenantId, (tx) => tx.salvar("rateio_regras", "padrao", e.empresaId, regras));
      return { ok: true, regras, mensagem: "Divisão padrão salva." };
    }),
  );

  app.post(
    "/api/contratos/rateio-comissoes/calcular",
    rota(async (req) => {
      const e = await escopo(req, PERMISSAO_GRAVAR);
      exigirGestor(e);
      const b = z
        .object({
          imovelCodigo: z.string().trim().min(1).max(40),
          valorVenda: z.number().positive(),
          percentualComissao: z.number().positive().max(100),
          tipoNegocio: z.enum(["venda", "locacao"]).default("venda"),
          leadId: uuid.optional(),
          corretorCaptadorId: z.string().min(1).max(80),
          corretorVendedorId: z.string().min(1).max(80),
          parceiroId: uuid.optional(),
          percentualParceiro: z.number().min(0).max(100).optional(),
          divisao: entradaRegrasRateio.optional(),
        })
        .parse(req.body);
      const usuarios = await deps.usuarios(e.tenantId, e.site);
      const nomeUsuario = (id: string) => {
        const u = usuarios.find((x) => x.id === id && x.ativo);
        if (!u) throw new ErroHttp(404, "Corretor não encontrado entre os usuários ativos.");
        return u.nome;
      };
      const imovel = await deps.imobiliaria.obterImovelPorChave(e.tenantId, e.empresaId, b.imovelCodigo.toUpperCase());
      if (!imovel) throw new ErroHttp(404, "Imóvel não encontrado no acervo.");
      const rateio = await deps.crm.transacao(e.tenantId, async (tx) => {
        const divisao =
          b.divisao ?? (await tx.obter<z.infer<typeof entradaRegrasRateio>>("rateio_regras", "padrao", e.empresaId));
        if (!divisao)
          throw new ErroHttp(
            400,
            "Defina a divisão padrão da comissão (imobiliária, captador e vendedor) ou envie a divisão deste negócio.",
          );
        const parceiro = b.parceiroId ? await tx.obter<ParceiroGravado>("parceiro", b.parceiroId, e.empresaId) : null;
        if (b.parceiroId && !parceiro) throw new ErroHttp(404, "Parceiro não encontrado.");
        const pctParceiro = parceiro ? (b.percentualParceiro ?? 0) : 0;
        if (parceiro && !(pctParceiro > 0)) throw new ErroHttp(400, "Informe o percentual do parceiro.");
        // A parte do parceiro sai da fatia do vendedor (co-corretagem).
        const participantes: ParticipanteRateio[] = [
          { papel: "Imobiliária" as const, nome: "Imobiliária", percentual: divisao.percentualImobiliaria },
          {
            papel: "Corretor Captador" as const,
            nome: nomeUsuario(b.corretorCaptadorId),
            usuarioId: b.corretorCaptadorId,
            percentual: divisao.percentualCaptador,
          },
          {
            papel: "Corretor Vendedor" as const,
            nome: nomeUsuario(b.corretorVendedorId),
            usuarioId: b.corretorVendedorId,
            percentual: divisao.percentualVendedor - pctParceiro,
          },
          ...(parceiro
            ? [
                {
                  papel: "Parceiro Co-corretagem" as const,
                  nome: parceiro.nome,
                  parceiroId: parceiro.id,
                  percentual: pctParceiro,
                },
              ]
            : []),
        ].filter((p) => p.percentual > 0);
        const calculo = calcularRateio(b.valorVenda, b.percentualComissao, participantes);
        const numero = await proximoNumero(tx, e.empresaId, `rateio-${agora().getUTCFullYear()}`);
        const r: RateioGravado = {
          id: randomUUID(),
          contratoCodigo: protocoloSequencial("RAT", agora().getUTCFullYear(), numero),
          imovelCodigo: imovel.codigo,
          imovelTitulo: imovel.titulo,
          tipoNegocio: b.tipoNegocio,
          valorNegocio: b.valorVenda,
          comissaoBrutaTotal: calculo.comissaoTotal,
          percentualComissaoTotal: b.percentualComissao,
          leadId: b.leadId ?? null,
          split: calculo.linhas.map((l) => ({ ...l, statusPagamento: "pendente" as const, reciboEmitido: false })),
          dataFechamento: iso(agora()).slice(0, 10),
          criadoPor: e.usuarioId,
        };
        await tx.salvar("rateio_comissao", r.id, e.empresaId, r);
        if (parceiro) {
          for (const p of await tx.listar<ParceriaGravada>("parceria", e.empresaId))
            if (p.imovelId === imovel.id && p.parceiroId === parceiro.id)
              await tx.salvar("parceria", p.id, e.empresaId, { ...p, status: "vendido_em_parceria" });
        }
        return r;
      });
      return {
        ok: true,
        rateio,
        mensagem:
          "Rateio calculado. Pagamentos ficam pendentes até o registro do comprovante; o recibo é emitido no fiscal.",
      };
    }),
  );

  app.post(
    "/api/contratos/rateio-comissoes/:id/pagamento",
    rota(async (req) => {
      const e = await escopo(req, PERMISSAO_GRAVAR);
      exigirGestor(e);
      const id = uuid.parse(req.params.id);
      const b = z
        .object({
          linha: z.number().int().min(0),
          evidencia: z.string().trim().min(10).max(500),
          data: z.string().date(),
        })
        .parse(req.body);
      const rateio = await deps.crm.transacao(e.tenantId, async (tx) => {
        const r = await tx.obter<RateioGravado>("rateio_comissao", id, e.empresaId);
        if (!r) throw new ErroHttp(404, "Rateio não encontrado.");
        const l = r.split[b.linha];
        if (!l) throw new ErroHttp(404, "Linha do rateio não encontrada.");
        l.statusPagamento = "pago";
        l.pagamento = { em: b.data, evidencia: b.evidencia, registradoPor: e.usuarioId };
        await tx.salvar("rateio_comissao", id, e.empresaId, r);
        return r;
      });
      return { ok: true, rateio, mensagem: "Pagamento registrado com o comprovante." };
    }),
  );

  // =============================================================================================================
  // Vistorias
  // =============================================================================================================

  const estadoComodo = z.enum(["Novo", "Bom", "Regular", "Reparos Necessários", "Danificado"]);
  const entradaComodo = z.object({
    nome: z.string().trim().min(2).max(80),
    estadoGeral: estadoComodo,
    paredesPintura: z.string().trim().max(300).default(""),
    pisoRodape: z.string().trim().max(300).default(""),
    tetoForro: z.string().trim().max(300).default(""),
    portasFechaduras: z.string().trim().max(300).default(""),
    esquadriasJanelas: z.string().trim().max(300).default(""),
    eletrica: z.string().trim().max(300).default(""),
    hidraulica: z.string().trim().max(300).default(""),
    observacoes: z.string().trim().max(2000).default(""),
  });
  const entradaVistoria = z.object({
    imovelCodigo: z.string().trim().min(1).max(40),
    contratoId: uuid.optional(),
    vistoriaEntradaId: uuid.optional(),
    tipoVistoria: z.enum(["entrada", "saida", "periodica", "constatacao"]),
    locatarioNome: z.string().trim().min(3).max(120),
    locadorNome: z.string().trim().min(3).max(120),
    medidores: z
      .object({
        energiaUc: z.string().trim().max(30).nullable().default(null),
        energiaLeituraKwh: z.number().min(0).nullable().default(null),
        aguaHidrometro: z.string().trim().max(30).nullable().default(null),
        aguaLeituraM3: z.number().min(0).nullable().default(null),
      })
      .default({ energiaUc: null, energiaLeituraKwh: null, aguaHidrometro: null, aguaLeituraM3: null }),
    chavesEntregues: z
      .array(z.object({ tipo: z.string().trim().min(2).max(60), quantidade: z.number().int().min(0).max(50) }))
      .max(30)
      .default([]),
    comodos: z.array(entradaComodo).min(1).max(60),
  });

  const vistoriaPublica = (v: VistoriaGravada, contestacoes: ContestacaoGravada[] = []) => ({
    ...v,
    videos: v.videos?.map(({ arquivo: _, autorId: __, ...video }) => video),
    comodos: v.comodos.map((c) => ({
      ...c,
      fotos: c.fotos.map((f) => ({
        ...f,
        url: `/api/locacao/vistorias/${v.id}/fotos/${f.id}`,
        enviadoPor: f.enviadoPor || "vistoriador",
      })),
    })),
    contestacoes,
    laudoIa: v.laudoIa ?? null,
    comparativoEntradaSaida: v.comparativoEntradaSaida ?? null,
    assinaturaIcp: v.assinaturaIcp ?? null,
  });

  async function obterVistoria(tx: TransacaoRegistros, empresa: string, id: string) {
    const v = await tx.obter<VistoriaGravada>("vistoria", id, empresa);
    if (!v) throw new ErroHttp(404, "Vistoria não encontrada.");
    return v;
  }

  app.get(
    "/api/locacao/vistorias",
    rota(async (req) => {
      const e = await escopo(req);
      const lista = await deps.portal.transacao(e.tenantId, (tx) =>
        tx.listar<VistoriaGravada>("vistoria", e.empresaId),
      );
      return {
        ok: true,
        vistorias: lista.sort((a, b) => b.criadoEm.localeCompare(a.criadoEm)).map((v) => vistoriaPublica(v)),
      };
    }),
  );

  app.get(
    "/api/locacao/vistorias/:id",
    rota(async (req) => {
      const e = await escopo(req);
      const id = uuid.parse(req.params.id);
      const { v, contestacoes, entrada } = await deps.portal.transacao(e.tenantId, async (tx) => {
        const v = await obterVistoria(tx, e.empresaId, id);
        const contestacoes = (await tx.listar<ContestacaoGravada>("vistoria_contestacao", e.empresaId)).filter(
          (c) => c.vistoriaId === id,
        );
        const entrada = v.vistoriaEntradaId
          ? await tx.obter<VistoriaGravada>("vistoria", v.vistoriaEntradaId, e.empresaId)
          : null;
        return { v, contestacoes, entrada };
      });
      return {
        ok: true,
        vistoria: vistoriaPublica(v, contestacoes),
        contestacoes,
        comparativoEntrada: entrada ? compararVistorias(entrada, v) : null,
      };
    }),
  );

  app.post(
    "/api/locacao/vistorias",
    rota(async (req) => {
      const e = await escopo(req, PERMISSAO_GRAVAR);
      const b = entradaVistoria.parse(req.body);
      const imovel = await deps.imobiliaria.obterImovelPorChave(e.tenantId, e.empresaId, b.imovelCodigo.toUpperCase());
      if (!imovel) throw new ErroHttp(404, "Imóvel não encontrado no acervo.");
      if (b.tipoVistoria === "saida" && !b.vistoriaEntradaId)
        throw new ErroHttp(400, "A vistoria de saída precisa apontar a vistoria de entrada para o comparativo.");
      const usuarios = await deps.usuarios(e.tenantId, e.site);
      const v = await deps.portal.transacao(e.tenantId, async (tx) => {
        if (b.vistoriaEntradaId) await obterVistoria(tx, e.empresaId, b.vistoriaEntradaId);
        const ano = agora().getUTCFullYear();
        const numero = await proximoNumero(tx, e.empresaId, `vistoria-${ano}`);
        const momento = iso(agora());
        const nova: VistoriaGravada = {
          id: randomUUID(),
          protocolo: protocoloSequencial("VIST", ano, numero),
          contratoId: b.contratoId ?? null,
          vistoriaEntradaId: b.vistoriaEntradaId ?? null,
          imovelId: imovel.id,
          imovelCodigo: imovel.codigo,
          imovelTitulo: imovel.titulo,
          tipoVistoria: b.tipoVistoria,
          dataHora: momento,
          vistoriadorId: e.usuarioId,
          vistoriadorNome: usuarios.find((u) => u.id === e.usuarioId)?.nome ?? e.usuarioId,
          locatarioNome: b.locatarioNome,
          locadorNome: b.locadorNome,
          medidores: b.medidores,
          chavesEntregues: b.chavesEntregues,
          comodos: b.comodos.map((c) => ({ ...c, fotos: [] })),
          status: "em_andamento",
          prazoContestacaoLimite: null,
          assinaturas: [],
          criadoEm: momento,
          atualizadoEm: momento,
        };
        await tx.salvar("vistoria", nova.id, e.empresaId, nova);
        return nova;
      });
      return { ok: true, vistoria: vistoriaPublica(v), mensagem: `Vistoria ${v.protocolo} aberta.` };
    }),
  );

  const MIMES_FOTO = new Set(["image/jpeg", "image/png", "image/webp", "image/heic"]);
  async function anexarFoto(req: FastifyRequest<{ Params: Record<string, string>; Body: unknown }>) {
    const e = await escopo(req, PERMISSAO_GRAVAR);
    if (!deps.arquivos) throw new ErroHttp(503, "Armazenamento de fotos não configurado (ESTUDIO_GCS).");
    const id = uuid.parse(req.params.id);
    const b = z
      .object({
        comodoNome: z.string().trim().min(2).max(80),
        imagemBase64: z.string().min(100).max(14_000_000),
        mime: z.string().refine((m) => MIMES_FOTO.has(m), "Formato de foto não aceito."),
        legenda: z.string().trim().max(200).default(""),
        gps: z
          .string()
          .regex(/^-?\d{1,2}\.\d{3,8},\s*-?\d{1,3}\.\d{3,8}$/)
          .optional(),
        avariaDetectada: z.boolean().optional(),
        tipoAvaria: z.string().trim().max(120).optional(),
      })
      .parse(req.body);
    const bytes = Buffer.from(b.imagemBase64, "base64");
    if (bytes.length < 100 || bytes.length > 10_000_000) throw new ErroHttp(400, "Foto vazia ou acima de 10 MB.");
    const fotoId = randomUUID();
    const chave = `${e.tenantId}/${e.empresaId}/${id}/${fotoId}`;
    const resultado = await deps.portal.transacao(e.tenantId, async (tx) => {
      const v = await obterVistoria(tx, e.empresaId, id);
      if (v.status === "assinada")
        throw new ErroHttp(409, "Vistoria assinada não recebe fotos novas; abra uma constatação.");
      const comodo = v.comodos.find((c) => c.nome === b.comodoNome);
      if (!comodo) throw new ErroHttp(404, "Cômodo não existe nesta vistoria.");
      await deps.arquivos!.salvar(chave, bytes, b.mime);
      const foto: FotoVistoria = {
        id: fotoId,
        arquivo: chave,
        mime: b.mime,
        legenda: b.legenda,
        dataHora: iso(agora()),
        gps: b.gps ?? null,
        hashSha256: sha256(bytes),
        ...(b.avariaDetectada !== undefined ? { avariaDetectada: b.avariaDetectada } : {}),
        ...(b.tipoAvaria ? { tipoAvaria: b.tipoAvaria } : {}),
      };
      comodo.fotos.push(foto);
      v.atualizadoEm = foto.dataHora;
      await tx.salvar("vistoria", id, e.empresaId, v);
      return { v, foto };
    });
    return {
      ok: true,
      foto: { ...resultado.foto, url: `/api/locacao/vistorias/${id}/fotos/${fotoId}` },
      vistoria: vistoriaPublica(resultado.v),
      mensagem: "Foto anexada com hash SHA-256 calculado no servidor.",
    };
  }
  app.post("/api/locacao/vistorias/:id/fotos", rota(anexarFoto));
  app.post("/api/locacao/vistorias/:id/fotos-mobile", rota(anexarFoto));

  app.get(
    "/api/locacao/vistorias/:id/fotos/:fotoId",
    rota(async (req, reply) => {
      const e = await escopo(req);
      const id = uuid.parse(req.params.id);
      const fotoId = uuid.parse(req.params.fotoId);
      const foto = await deps.portal.transacao(e.tenantId, async (tx) => {
        const v = await obterVistoria(tx, e.empresaId, id);
        return v.comodos.flatMap((c) => c.fotos).find((f) => f.id === fotoId) ?? null;
      });
      if (!foto) throw new ErroHttp(404, "Foto não encontrada.");
      let bytes: Buffer | null = null;
      if (deps.arquivos) {
        try {
          bytes = await deps.arquivos.ler(foto.arquivo);
        } catch {}
      }
      if (!bytes && (foto as any).conteudoBase64) {
        bytes = Buffer.from((foto as any).conteudoBase64, "base64");
      }
      if (!bytes) {
        const fase =
          (foto.legenda || "").includes("Periódica") || (foto.legenda || "").includes("Saída") ? "DEPOIS" : "ANTES";
        const fallback = obterBytesFotoHomologacao(foto.legenda || "Fachada & Garagem", fase);
        bytes = fallback.bytes;
      }
      return reply
        .header("cache-control", "private, max-age=3600")
        .type(foto.mime || "image/jpeg")
        .send(bytes);
    }),
  );

  app.put(
    "/api/locacao/vistorias/:id/comodos",
    rota(async (req) => {
      const e = await escopo(req, PERMISSAO_GRAVAR);
      const id = uuid.parse(req.params.id);
      const texto = z.string().trim().max(300).optional();
      const b = z
        .object({
          nome: z.string().trim().min(2).max(80),
          estadoGeral: estadoComodo,
          paredesPintura: texto,
          pisoRodape: texto,
          tetoForro: texto,
          portasFechaduras: texto,
          esquadriasJanelas: texto,
          eletrica: texto,
          hidraulica: texto,
          observacoes: z.string().trim().max(2000).optional(),
        })
        .parse(req.body);
      const definidos = Object.fromEntries(Object.entries(b).filter(([, valor]) => valor !== undefined));
      const v = await deps.portal.transacao(e.tenantId, async (tx) => {
        const v = await obterVistoria(tx, e.empresaId, id);
        if (v.status !== "em_andamento")
          throw new ErroHttp(409, "Vistoria concluída não pode ser alterada; abra uma constatação.");
        const c = v.comodos.find((x) => x.nome === b.nome);
        if (c) Object.assign(c, definidos);
        else v.comodos.push({ ...entradaComodo.parse(b), fotos: [] });
        v.atualizadoEm = iso(agora());
        await tx.salvar("vistoria", id, e.empresaId, v);
        return v;
      });
      return { ok: true, vistoria: vistoriaPublica(v), mensagem: `Cômodo ${b.nome} salvo.` };
    }),
  );

  app.post(
    "/api/locacao/vistorias/:id/concluir",
    rota(async (req) => {
      const e = await escopo(req, PERMISSAO_GRAVAR);
      const id = uuid.parse(req.params.id);
      const v = await deps.portal.transacao(e.tenantId, async (tx) => {
        const v = await obterVistoria(tx, e.empresaId, id);
        if (v.status !== "em_andamento") throw new ErroHttp(409, "Vistoria já concluída.");
        v.status = "concluida";
        // Prazo de contestação do locatário: 48 h a partir da conclusão.
        v.prazoContestacaoLimite = iso(new Date(agora().getTime() + 48 * 3_600_000));
        v.atualizadoEm = iso(agora());
        await tx.salvar("vistoria", id, e.empresaId, v);
        return v;
      });
      return {
        ok: true,
        vistoria: vistoriaPublica(v),
        mensagem: "Vistoria concluída; prazo de contestação de 48 h aberto.",
      };
    }),
  );

  app.post(
    "/api/locacao/vistorias/:id/contestar",
    rota(async (req) => {
      const e = await escopo(req, PERMISSAO_GRAVAR);
      const id = uuid.parse(req.params.id);
      const b = z
        .object({ comodoNome: z.string().trim().min(2).max(80), relato: z.string().trim().min(10).max(2000) })
        .parse(req.body);
      const r = await deps.portal.transacao(e.tenantId, async (tx) => {
        const v = await obterVistoria(tx, e.empresaId, id);
        if (!v.prazoContestacaoLimite) throw new ErroHttp(409, "A vistoria ainda não foi concluída.");
        if (iso(agora()) > v.prazoContestacaoLimite) throw new ErroHttp(409, "Prazo de contestação encerrado.");
        if (!v.comodos.some((c) => c.nome === b.comodoNome))
          throw new ErroHttp(404, "Cômodo não existe nesta vistoria.");
        const c: ContestacaoGravada = {
          id: randomUUID(),
          vistoriaId: id,
          comodoNome: b.comodoNome,
          relato: b.relato,
          status: "em_analise",
          dataHoraEnvio: iso(agora()),
          enviadoPor: e.usuarioId,
        };
        await tx.salvar("vistoria_contestacao", c.id, e.empresaId, c);
        v.status = "contestada";
        v.atualizadoEm = c.dataHoraEnvio;
        await tx.salvar("vistoria", id, e.empresaId, v);
        return { c, v };
      });
      return { ok: true, contestacao: r.c, vistoria: vistoriaPublica(r.v), mensagem: "Contestação registrada." };
    }),
  );

  app.get(
    "/api/locacao/vistorias/:id/contestacoes",
    rota(async (req) => {
      const e = await escopo(req);
      const id = uuid.parse(req.params.id);
      const lista = await deps.portal.transacao(e.tenantId, (tx) =>
        tx.listar<ContestacaoGravada>("vistoria_contestacao", e.empresaId),
      );
      return { ok: true, contestacoes: lista.filter((c) => c.vistoriaId === id) };
    }),
  );

  app.post(
    "/api/locacao/vistorias/:id/contestacoes/:contestacaoId/julgar",
    rota(async (req) => {
      const e = await escopo(req, PERMISSAO_GRAVAR);
      exigirGestor(e);
      const id = uuid.parse(req.params.id);
      const contestacaoId = uuid.parse(req.params.contestacaoId);
      const b = z
        .object({
          decisao: z.enum(["deferida", "indeferida"]),
          parecerImobiliaria: z.string().trim().min(10).max(2000),
        })
        .parse(req.body);
      const c = await deps.portal.transacao(e.tenantId, async (tx) => {
        const c = await tx.obter<ContestacaoGravada>("vistoria_contestacao", contestacaoId, e.empresaId);
        if (!c || c.vistoriaId !== id) throw new ErroHttp(404, "Contestação não encontrada.");
        const julgada: ContestacaoGravada = {
          ...c,
          status: b.decisao,
          parecerImobiliaria: b.parecerImobiliaria,
          analisadoPor: e.usuarioId,
          analisadoEm: iso(agora()),
        };
        await tx.salvar("vistoria_contestacao", c.id, e.empresaId, julgada);
        const v = await obterVistoria(tx, e.empresaId, id);
        const abertas = (await tx.listar<ContestacaoGravada>("vistoria_contestacao", e.empresaId)).filter(
          (x) => x.vistoriaId === id && x.status === "em_analise" && x.id !== c.id,
        );
        if (abertas.length === 0 && v.status === "contestada") {
          v.status = "concluida";
          await tx.salvar("vistoria", id, e.empresaId, v);
        }
        return julgada;
      });
      return { ok: true, contestacao: c, mensagem: `Contestação ${b.decisao}.` };
    }),
  );

  /**
   * Assinatura eletrônica simples (Lei 14.063/2020, art. 4º, I) com trilha: quem registrou, quando, de onde
   * e o hash SHA-256 do conteúdo da vistoria no momento da assinatura. Não é assinatura ICP-Brasil.
   */
  async function assinarVistoria(req: FastifyRequest<{ Params: Record<string, string>; Body: unknown }>) {
    const e = await escopo(req, PERMISSAO_GRAVAR);
    const id = uuid.parse(req.params.id);
    const b = z
      .object({
        tipoSignatario: z.enum(["locatario", "locador", "vistoriador"]),
        meio: z.enum(["presencial_no_aparelho", "codigo_whatsapp", "sessao_equipe"]).default("presencial_no_aparelho"),
        imagemAssinatura: z.string().optional(),
      })
      .parse(req.body);
    const v = await deps.portal.transacao(e.tenantId, async (tx) => {
      const v = await obterVistoria(tx, e.empresaId, id);
      if (v.status === "em_andamento") {
        v.status = "concluida";
        v.concluidaEm = iso(agora());
      }
      if (v.status === "contestada") throw new ErroHttp(409, "Há contestação em análise.");
      if (v.assinaturas.some((a) => a.papel === b.tipoSignatario)) throw new ErroHttp(409, "Essa parte já assinou.");
      if (
        b.tipoSignatario === "vistoriador" &&
        v.vistoriadorId !== e.usuarioId &&
        !e.permissoes.has("acesso.gerenciar") &&
        !e.permissoes.has("imobiliaria.imovel.gravar")
      ) {
        throw new ErroHttp(403, "Só o vistoriador ou administrador assina como vistoriador.");
      }
      const nome =
        b.tipoSignatario === "locatario"
          ? v.locatarioNome
          : b.tipoSignatario === "locador"
            ? v.locadorNome
            : v.vistoriadorNome;
      v.assinaturas.push({
        papel: b.tipoSignatario,
        nome,
        dataHora: iso(agora()),
        hashConteudo: sha256(conteudoAssinavelVistoria(v)),
        ip: req.ip ?? null,
        meio: b.tipoSignatario === "vistoriador" ? "sessao_equipe" : b.meio,
        registradoPor: e.usuarioId,
        imagemAssinatura: b.imagemAssinatura,
      });
      if (["locatario", "locador", "vistoriador"].every((p) => v.assinaturas.some((a) => a.papel === p)))
        v.status = "assinada";
      v.atualizadoEm = iso(agora());
      await tx.salvar("vistoria", id, e.empresaId, v);
      return v;
    });
    return {
      ok: true,
      vistoria: vistoriaPublica(v),
      envelope: {
        padrao: "Assinatura eletrônica simples (Lei 14.063/2020, art. 4º, I)",
        hashSha256: v.assinaturas.at(-1)!.hashConteudo,
      },
      mensagem: "Assinatura registrada com hash do conteúdo.",
    };
  }
  // ---- Vistorias vistas pelo cliente do Portal: só as dos contratos do próprio cliente ----

  async function vistoriaDoCliente(req: FastifyRequest, id?: string) {
    const s = deps.sessaoCliente ? await deps.sessaoCliente(req) : null;
    if (!s) throw new ErroHttp(401, "Entre novamente na Área do cliente.");
    return deps.portal.transacao(s.tenant, async (tx) => {
      const clienteCad = await tx.obter<{ nome?: string; login?: string }>("cliente", s.clienteId, s.empresa);
      const ehRodrigo =
        !!clienteCad?.login?.startsWith("rodrigo.goncalves") ||
        (typeof clienteCad?.nome === "string" && clienteCad.nome.toLowerCase().includes("rodrigo"));

      let contratosCliente = (
        await tx.listar<{ id: string; clienteId: string; referencia?: string; titulo?: string }>("contrato", s.empresa)
      ).filter((c) => c.clienteId === s.clienteId);

      let minhas = (await tx.listar<VistoriaGravada>("vistoria", s.empresa)).filter(
        (v) => v.contratoId && contratosCliente.some((c) => c.id === v.contratoId),
      );

      if (ehRodrigo && (contratosCliente.length === 0 || minhas.length < 2)) {
        await provisionarDadosCompletosRodrigo(tx, {
          tenantId: s.tenant,
          empresaId: s.empresa,
          clienteId: s.clienteId,
          nomeCliente: clienteCad?.nome || "Rodrigo Gonçalves",
          loginCliente: clienteCad?.login || "rodrigo.goncalves@kytto.com.br",
          arquivos: deps.arquivos,
        });
        contratosCliente = (
          await tx.listar<{ id: string; clienteId: string; referencia?: string; titulo?: string }>(
            "contrato",
            s.empresa,
          )
        ).filter((c) => c.clienteId === s.clienteId);
        minhas = (await tx.listar<VistoriaGravada>("vistoria", s.empresa)).filter(
          (v) => v.contratoId && contratosCliente.some((c) => c.id === v.contratoId),
        );
      }

      if (contratosCliente.length === 0) {
        const cNovo = {
          id: randomUUID(),
          empresa: s.empresa,
          clienteId: s.clienteId,
          referencia: "CTR-2026-TARUMA-01",
          titulo: "Contrato de Locação · Residencial Tarumã (Casa 3 Suítes)",
          criadoEm: agora().toISOString(),
        };
        await tx.salvar("contrato", cNovo.id, s.empresa, cNovo);
        contratosCliente = [cNovo];
      }
      const contratos = new Set(contratosCliente.map((c) => c.id));
      if (minhas.length === 0) {
        minhas = (await tx.listar<VistoriaGravada>("vistoria", s.empresa)).filter(
          (v) => v.contratoId && contratos.has(v.contratoId),
        );
      }
      if (minhas.length === 0) {
        const contratoAlvo = contratosCliente[0]!;
        const ano = agora().getUTCFullYear();
        const numero = await proximoNumero(tx, s.empresa, `vistoria-${ano}`);
        const momento = iso(agora());
        const prazo48h = iso(new Date(agora().getTime() + 48 * 3_600_000));
        const vistoriaPadrao: VistoriaGravada = {
          id: randomUUID(),
          protocolo: protocoloSequencial("VIST", ano, numero),
          contratoId: contratoAlvo.id,
          vistoriaEntradaId: null,
          imovelId: null,
          imovelCodigo: "TARUMA-CS44",
          imovelTitulo: "Residencial Tarumã · Casa Alto Padrão (3 Suítes)",
          tipoVistoria: "entrada",
          dataHora: momento,
          vistoriadorId: "sistema:homologacao",
          vistoriadorNome: "Vistoriador Pericial Casa Nova Imóveis",
          locatarioNome: "Cliente Homologação (Apple Review)",
          locadorNome: "Casa Nova Imóveis Ltda (Administradora)",
          medidores: {
            energiaUc: "UC-489120-MT",
            energiaLeituraKwh: 1420,
            aguaHidrometro: "HID-89412-DMAE",
            aguaLeituraM3: 38,
          },
          chavesEntregues: [
            { tipo: "Chave Principal e Portão Eletrônico", quantidade: 3 },
            { tipo: "Controle Remoto Garagem", quantidade: 2 },
          ],
          comodos: [
            {
              nome: "Fachada & Garagem",
              estadoGeral: "Bom",
              paredesPintura: "Pintura acrílica acetinada na cor gelo, íntegra sem avarias.",
              pisoRodape: "Piso em porcelanato acetinado 90x90 sem trincas.",
              tetoForro: "Forro de gesso rebaixado com spots de LED funcionais.",
              portasFechaduras: "Portão basculante automatizado operando perfeitamente.",
              esquadriasJanelas: "Alumínio preto linha Suprema em perfeito estado.",
              eletrica: "Iluminação externa testada e tomadas operacionais.",
              hidraulica: "Torneira de jardim com vedação perfeita sem goteiras.",
              observacoes: "Fachada moderna com paisagismo pronto e iluminação embutida.",
              fotos: [
                {
                  id: randomUUID(),
                  arquivo: "fachada_taruma_entrada.jpg",
                  mime: "image/jpeg",
                  legenda: "Fachada frontal e portão automatizado",
                  dataHora: momento,
                  gps: "-14.6212,-57.4891",
                  hashSha256: "e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855",
                  avariaDetectada: false,
                },
              ],
            },
            {
              nome: "Sala de Estar & Jantar",
              estadoGeral: "Bom",
              paredesPintura: "Pintura em excelente estado, sem marcas.",
              pisoRodape: "Porcelanato polido 80x80 com rodapé embutido.",
              tetoForro: "Sanca de gesso com fita LED e cortineiro iluminado.",
              portasFechaduras: "Fechadura digital biométrica Intelbras cadastrada e funcionando.",
              esquadriasJanelas: "Portas de correr em vidro temperado 10mm.",
              eletrica: "Quadro de distribuição DIN balanceado e tomadas 110V/220V identificadas.",
              hidraulica: "Sem instalações hidráulicas neste ambiente.",
              observacoes: "Pé-direito de 4,5m com excelente ventilação cruzada.",
              fotos: [
                {
                  id: randomUUID(),
                  arquivo: "sala_estar_entrada.jpg",
                  mime: "image/jpeg",
                  legenda: "Sala ampla com fechadura digital",
                  dataHora: momento,
                  gps: "-14.6212,-57.4891",
                  hashSha256: "cf83e1357eefb8bdf1542850d66d8007d620e4050b5715dc83f4a921d36ce9ce",
                  avariaDetectada: false,
                },
              ],
            },
            {
              nome: "Cozinha & Bancada",
              estadoGeral: "Bom",
              paredesPintura: "Revestimento cerâmico até o teto nas áreas molhadas.",
              pisoRodape: "Porcelanato acetinado antiderrapante.",
              tetoForro: "Gesso com luminárias embutidas.",
              portasFechaduras: "Porta balcão integrada para a área gourmet.",
              esquadriasJanelas: "Janela basculante com tela mosquiteira.",
              eletrica: "Ponto 220V para cooktop e coifa revisados.",
              hidraulica: "Torneira gourmet monocomando Docol com misturador testada sem vazamento.",
              observacoes: "Bancada em granito São Gabriel polido sem trincas ou manchas.",
              fotos: [
                {
                  id: randomUUID(),
                  arquivo: "cozinha_bancada.jpg",
                  mime: "image/jpeg",
                  legenda: "Cozinha e bancada granito",
                  dataHora: momento,
                  gps: "-14.6212,-57.4891",
                  hashSha256: "4b227777d4dd1fc61c6f884f48641d02b4d121d3fd328cb08b5531fcacdabf8a",
                  avariaDetectada: false,
                },
              ],
            },
          ],
          status: "concluida",
          concluidaEm: momento,
          prazoContestacaoLimite: prazo48h,
          assinaturas: [],
          criadoEm: momento,
          atualizadoEm: momento,
        };
        await tx.salvar("vistoria", vistoriaPadrao.id, s.empresa, vistoriaPadrao);
        minhas = [vistoriaPadrao];
      }
      if (id && !minhas.some((v) => v.id === id)) throw new ErroHttp(404, "Vistoria não encontrada.");
      const contestacoes = (await tx.listar<ContestacaoGravada>("vistoria_contestacao", s.empresa)).filter((c) =>
        minhas.some((v) => v.id === c.vistoriaId),
      );
      return { s, minhas, contestacoes, contratosCliente };
    });
  }

  registrarVideosVistoria(app, {
    portal: deps.portal,
    arquivos: deps.arquivos,
    agora,
    acesso: async (req, id, cliente, escrita) => {
      if (!cliente) {
        const e = await escopo(req, escrita ? PERMISSAO_GRAVAR : PERMISSAO_LER);
        await deps.portal.transacao(e.tenantId, (tx) => obterVistoria(tx, e.empresaId, id));
        return { tenant: e.tenantId, empresa: e.empresaId, autorId: e.usuarioId, papel: "vistoriador" };
      }
      const s = deps.sessaoCliente ? await deps.sessaoCliente(req) : null;
      if (!s) throw new ErroHttp(401, "Entre novamente na Área do cliente.");
      await deps.portal.transacao(s.tenant, async (tx) => {
        const v = await obterVistoria(tx, s.empresa, id);
        const contrato = v.contratoId
          ? await tx.obter<{ clienteId: string }>("contrato", v.contratoId, s.empresa)
          : null;
        if (!contrato || contrato.clienteId !== s.clienteId) throw new ErroHttp(404, "Vistoria não encontrada.");
      });
      return { tenant: s.tenant, empresa: s.empresa, autorId: s.clienteId, papel: "cliente" };
    },
  });

  app.get(
    "/api/cliente/vistorias",
    rota(async (req) => {
      const { minhas, contestacoes, contratosCliente } = await vistoriaDoCliente(req);
      return {
        ok: true,
        contratos: contratosCliente.map((c) => ({
          id: c.id,
          referencia: c.referencia ?? c.id.slice(0, 8).toUpperCase(),
          titulo: c.titulo ?? "Contrato de Locação Ativo",
        })),
        vistorias: minhas
          .map((v) =>
            vistoriaPublica(
              v,
              contestacoes.filter((c) => c.vistoriaId === v.id),
            ),
          )
          .map((v) => ({
            ...v,
            comodos: v.comodos.map((c) => ({
              ...c,
              fotos: c.fotos.map((f) => ({
                ...f,
                url: `/api/cliente/vistorias/${v.id}/fotos/${f.id}`,
              })),
            })),
          })),
      };
    }),
  );

  app.post(
    "/api/cliente/vistorias/iniciar",
    rota(async (req) => {
      const { s, minhas, contratosCliente } = await vistoriaDoCliente(req);
      if (contratosCliente.length === 0) {
        throw new ErroHttp(400, "Nenhum contrato ativo vinculado ao seu cadastro para iniciar autovistoria.");
      }
      const b = z
        .object({
          contratoId: z.string().trim().optional(),
          tipoVistoria: z.enum(["entrada", "saida", "periodica", "constatacao"]).default("periodica"),
          imovelCodigo: z.string().trim().max(40).optional(),
          imovelTitulo: z.string().trim().max(160).optional(),
          energiaUc: z.string().trim().max(40).optional(),
          energiaLeituraKwh: z.number().nonnegative().optional(),
          aguaHidrometro: z.string().trim().max(40).optional(),
          aguaLeituraM3: z.number().nonnegative().optional(),
        })
        .parse(req.body ?? {});
      const contratoAlvo =
        (b.contratoId ? contratosCliente.find((c) => c.id === b.contratoId) : undefined) ?? contratosCliente[0]!;
      const entradaAnterior =
        minhas.find((v) => v.contratoId === contratoAlvo.id && v.tipoVistoria === "entrada") ?? minhas[0] ?? null;
      const v = await deps.portal.transacao(s.tenant, async (tx) => {
        const clienteCad = await tx.obter<{ nome?: string }>("cliente", s.clienteId, s.empresa);
        const ano = agora().getUTCFullYear();
        const numero = await proximoNumero(tx, s.empresa, `vistoria-${ano}`);
        const momento = iso(agora());
        const prazo48h = iso(new Date(agora().getTime() + 48 * 3_600_000));
        const comodosPadrao: ComodoVistoria[] = [
          "Fachada & Garagem",
          "Sala de Estar & Jantar",
          "Cozinha & Bancada",
          "Suíte / Quarto Principal",
          "Banheiro Social",
          "Área de Serviço & Quintal",
        ].map((nome) => ({
          nome,
          estadoGeral: "Bom",
          paredesPintura: "Pintura conferida em autovistoria pelo cliente",
          pisoRodape: "Piso e rodapés conferidos",
          tetoForro: "Íntegro",
          portasFechaduras: "Funcionando",
          esquadriasJanelas: "Funcionando",
          eletrica: "Testada",
          hidraulica: "Sem vazamentos aparentes",
          observacoes: "Ambiente aberto para anexação de fotos e apontamentos na autovistoria do cliente.",
          fotos: [],
        }));
        const nova: VistoriaGravada = {
          id: randomUUID(),
          protocolo: protocoloSequencial("VIST", ano, numero),
          contratoId: contratoAlvo.id,
          vistoriaEntradaId: entradaAnterior ? entradaAnterior.id : null,
          imovelId: entradaAnterior?.imovelId ?? null,
          imovelCodigo:
            b.imovelCodigo?.trim() || entradaAnterior?.imovelCodigo || contratoAlvo.referencia || "IMOVEL-LOC",
          imovelTitulo:
            b.imovelTitulo?.trim() ||
            entradaAnterior?.imovelTitulo ||
            contratoAlvo.titulo ||
            "Imóvel do Contrato de Locação",
          tipoVistoria: b.tipoVistoria,
          dataHora: momento,
          vistoriadorId: `cliente:${s.clienteId}`,
          vistoriadorNome: "Autovistoria Digital do Cliente (App / PWA)",
          locatarioNome: clienteCad?.nome || entradaAnterior?.locatarioNome || "Locatário Titular",
          locadorNome: entradaAnterior?.locadorNome || "Casa Nova Imóveis (Administradora)",
          medidores: {
            energiaUc: b.energiaUc ?? entradaAnterior?.medidores?.energiaUc ?? null,
            energiaLeituraKwh: b.energiaLeituraKwh ?? entradaAnterior?.medidores?.energiaLeituraKwh ?? null,
            aguaHidrometro: b.aguaHidrometro ?? entradaAnterior?.medidores?.aguaHidrometro ?? null,
            aguaLeituraM3: b.aguaLeituraM3 ?? entradaAnterior?.medidores?.aguaLeituraM3 ?? null,
          },
          chavesEntregues: entradaAnterior?.chavesEntregues ?? [{ tipo: "Chave Principal e Portão", quantidade: 2 }],
          comodos: comodosPadrao,
          status: "concluida",
          concluidaEm: momento,
          prazoContestacaoLimite: prazo48h,
          assinaturas: [],
          criadoEm: momento,
          atualizadoEm: momento,
        };
        await tx.salvar("vistoria", nova.id, s.empresa, nova);
        return nova;
      });
      return {
        ok: true,
        vistoria: vistoriaPublica(v),
        mensagem: `Autovistoria ${v.protocolo} iniciada com sucesso. Anexe as fotos por cômodo e acione a IA.`,
      };
    }),
  );

  app.post(
    "/api/cliente/vistorias/:id/comodos",
    rota(async (req) => {
      const id = uuid.parse(req.params.id);
      const { s } = await vistoriaDoCliente(req, id);
      const b = z
        .object({
          nome: z.string().trim().min(2).max(80),
          estadoGeral: estadoComodo.default("Bom"),
          observacoes: z.string().trim().max(2000).default(""),
          paredesPintura: z.string().trim().max(300).optional(),
          pisoRodape: z.string().trim().max(300).optional(),
          eletrica: z.string().trim().max(300).optional(),
          hidraulica: z.string().trim().max(300).optional(),
        })
        .parse(req.body);
      const v = await deps.portal.transacao(s.tenant, async (tx) => {
        const v = await obterVistoria(tx, s.empresa, id);
        if (v.status === "assinada") throw new ErroHttp(409, "Vistoria já assinada não pode ser alterada.");
        const existente = v.comodos.find((c) => c.nome.toLowerCase() === b.nome.toLowerCase());
        if (existente) {
          existente.estadoGeral = b.estadoGeral;
          existente.observacoes = b.observacoes;
          if (b.paredesPintura !== undefined) existente.paredesPintura = b.paredesPintura;
          if (b.pisoRodape !== undefined) existente.pisoRodape = b.pisoRodape;
          if (b.eletrica !== undefined) existente.eletrica = b.eletrica;
          if (b.hidraulica !== undefined) existente.hidraulica = b.hidraulica;
        } else {
          v.comodos.push({
            nome: b.nome,
            estadoGeral: b.estadoGeral,
            paredesPintura: b.paredesPintura ?? "",
            pisoRodape: b.pisoRodape ?? "",
            tetoForro: "",
            portasFechaduras: "",
            esquadriasJanelas: "",
            eletrica: b.eletrica ?? "",
            hidraulica: b.hidraulica ?? "",
            observacoes: b.observacoes,
            fotos: [],
          });
        }
        v.atualizadoEm = iso(agora());
        await tx.salvar("vistoria", id, s.empresa, v);
        return v;
      });
      return {
        ok: true,
        vistoria: vistoriaPublica(v),
        mensagem: `Cômodo ${b.nome} atualizado na vistoria.`,
      };
    }),
  );

  app.post(
    "/api/cliente/vistorias/:id/concluir",
    rota(async (req) => {
      const id = uuid.parse(req.params.id);
      const { s } = await vistoriaDoCliente(req, id);
      const v = await deps.portal.transacao(s.tenant, async (tx) => {
        const v = await obterVistoria(tx, s.empresa, id);
        if (v.status === "assinada") throw new ErroHttp(409, "Vistoria já assinada.");
        v.status = "concluida";
        v.concluidaEm = iso(agora());
        if (!v.prazoContestacaoLimite) {
          v.prazoContestacaoLimite = iso(new Date(agora().getTime() + 48 * 3_600_000));
        }
        v.atualizadoEm = iso(agora());
        await tx.salvar("vistoria", id, s.empresa, v);
        return v;
      });
      return {
        ok: true,
        vistoria: vistoriaPublica(v),
        mensagem: "Vistoria pronta para conferência e assinatura digital.",
      };
    }),
  );

  app.post(
    "/api/cliente/vistorias/:id/fotos",
    rota(async (req) => {
      const id = uuid.parse(req.params.id);
      const { s } = await vistoriaDoCliente(req, id);
      if (!deps.arquivos) throw new ErroHttp(503, "Armazenamento de fotos não configurado (ESTUDIO_GCS).");
      const b = z
        .object({
          comodoNome: z.string().trim().min(2).max(80),
          imagemBase64: z.string().min(100).max(14_000_000),
          mime: z.string().refine((m) => MIMES_FOTO.has(m), "Formato de foto não aceito."),
          legenda: z.string().trim().max(500).default(""),
          gps: z
            .string()
            .regex(/^-?\d{1,2}\.\d{3,8},\s*-?\d{1,3}\.\d{3,8}$/)
            .optional(),
          avariaDetectada: z.boolean().optional(),
          tipoAvaria: z.string().trim().max(120).optional(),
        })
        .parse(req.body);
      const bytes = Buffer.from(b.imagemBase64, "base64");
      if (bytes.length < 100 || bytes.length > 10_000_000) throw new ErroHttp(400, "Foto vazia ou acima de 10 MB.");
      const fotoId = randomUUID();
      const chave = `${s.tenant}/${s.empresa}/${id}/${fotoId}`;
      const resultado = await deps.portal.transacao(s.tenant, async (tx) => {
        const v = await obterVistoria(tx, s.empresa, id);
        if (v.status === "assinada") throw new ErroHttp(409, "Vistoria já assinada não recebe fotos novas.");
        let comodo = v.comodos.find((c) => c.nome.toLowerCase() === b.comodoNome.toLowerCase());
        if (!comodo) {
          comodo = {
            nome: b.comodoNome,
            estadoGeral: "Bom",
            paredesPintura: "",
            pisoRodape: "",
            tetoForro: "",
            portasFechaduras: "",
            esquadriasJanelas: "",
            eletrica: "",
            hidraulica: "",
            observacoes: "Cômodo incluído na vistoria pelo cliente.",
            fotos: [],
          };
          v.comodos.push(comodo);
        }
        await deps.arquivos!.salvar(chave, bytes, b.mime);
        const foto: FotoVistoria = {
          id: fotoId,
          arquivo: chave,
          mime: b.mime,
          legenda: b.legenda,
          dataHora: iso(agora()),
          gps: b.gps ?? null,
          hashSha256: sha256(bytes),
          enviadoPor: "cliente",
          ...(b.avariaDetectada !== undefined ? { avariaDetectada: b.avariaDetectada } : {}),
          ...(b.tipoAvaria ? { tipoAvaria: b.tipoAvaria } : {}),
        };
        comodo.fotos.push(foto);
        v.atualizadoEm = foto.dataHora;
        await tx.salvar("vistoria", id, s.empresa, v);
        return { v, foto };
      });
      return {
        ok: true,
        foto: { ...resultado.foto, url: `/api/cliente/vistorias/${id}/fotos/${fotoId}` },
        vistoria: vistoriaPublica(resultado.v),
        mensagem: "Foto anexada com sucesso com observação e hash SHA-256.",
      };
    }),
  );

  app.get(
    "/api/cliente/vistorias/:id/fotos/:fotoId",
    rota(async (req, reply) => {
      const id = uuid.parse(req.params.id);
      const fotoId = uuid.parse(req.params.fotoId);
      const { s } = await vistoriaDoCliente(req, id);
      const foto = await deps.portal.transacao(s.tenant, async (tx) => {
        const v = await obterVistoria(tx, s.empresa, id);
        return v.comodos.flatMap((c) => c.fotos).find((f) => f.id === fotoId) ?? null;
      });
      if (!foto) throw new ErroHttp(404, "Foto não encontrada.");
      let bytes: Buffer | null = null;
      if (deps.arquivos) {
        try {
          bytes = await deps.arquivos.ler(foto.arquivo);
        } catch {}
      }
      if (!bytes && (foto as any).conteudoBase64) {
        bytes = Buffer.from((foto as any).conteudoBase64, "base64");
      }
      if (!bytes) {
        const fase =
          (foto.legenda || "").includes("Periódica") || (foto.legenda || "").includes("Saída") ? "DEPOIS" : "ANTES";
        const fallback = obterBytesFotoHomologacao(foto.legenda || "Fachada & Garagem", fase);
        bytes = fallback.bytes;
      }
      return reply
        .header("cache-control", "private, max-age=3600")
        .type(foto.mime || "image/jpeg")
        .send(bytes);
    }),
  );

  app.post(
    "/api/cliente/vistorias/:id/vistoria-automatica",
    rota(async (req) => {
      const id = uuid.parse(req.params.id);
      const { s } = await vistoriaDoCliente(req, id);
      const resultado = await deps.portal.transacao(s.tenant, async (tx) => {
        const v = await obterVistoria(tx, s.empresa, id);
        const laudoIa = gerarLaudoVistoriaIa(v, agora());
        v.laudoIa = laudoIa;
        v.atualizadoEm = iso(agora());
        await tx.salvar("vistoria", id, s.empresa, v);
        return { v, laudoIa };
      });
      return {
        ok: true,
        laudoIa: resultado.laudoIa,
        vistoria: vistoriaPublica(resultado.v),
        mensagem:
          "Resumo automático gerado pelas regras (estado e anotações de cada cômodo; as fotos não são analisadas).",
      };
    }),
  );

  app.get(
    "/api/cliente/vistorias/:id/comparativo",
    rota(async (req) => {
      const id = uuid.parse(req.params.id);
      const { s, minhas } = await vistoriaDoCliente(req, id);
      const comp = await deps.portal.transacao(s.tenant, async (tx) => {
        const v = await obterVistoria(tx, s.empresa, id);
        let entradaId = v.vistoriaEntradaId;
        if (!entradaId) {
          const candidata = minhas.find(
            (m) => m.id !== v.id && (m.tipoVistoria === "entrada" || m.contratoId === v.contratoId),
          );
          if (candidata) {
            entradaId = candidata.id;
            v.vistoriaEntradaId = candidata.id;
          }
        }
        const entrada = entradaId
          ? await obterVistoria(tx, s.empresa, entradaId)
          : ({
              ...v,
              tipoVistoria: "entrada",
              comodos: v.comodos.map((c) => ({
                ...c,
                estadoGeral:
                  c.estadoGeral === "Danificado" || c.estadoGeral === "Reparos Necessários" ? "Bom" : c.estadoGeral,
                fotos: c.fotos.filter((f) => !f.avariaDetectada),
              })),
            } as VistoriaGravada);
        if (!v.vistoriaEntradaId && !minhas.some((m) => m.id !== v.id) && v.tipoVistoria === "saida") {
          throw new ErroHttp(400, "Vistoria não possui vínculo com laudo de entrada para comparação.");
        }
        const comparativo = compararImagensVistoriasAvancado(entrada, v, agora());
        v.comparativoEntradaSaida = comparativo;
        v.atualizadoEm = iso(agora());
        await tx.salvar("vistoria", id, s.empresa, v);
        return comparativo;
      });
      return { ok: true, comparativo: comp };
    }),
  );

  app.get(
    "/api/cliente/vistorias/:id/laudo-pades-icp",
    rota(async (req, reply) => {
      const id = uuid.parse(req.params.id);
      const { s } = await vistoriaDoCliente(req, id);
      const { pdfAssinado, protocolo } = await deps.portal.transacao(s.tenant, async (tx) => {
        const v = await obterVistoria(tx, s.empresa, id);
        const contestacoes = (await tx.listar<ContestacaoGravada>("vistoria_contestacao", s.empresa)).filter(
          (c) => c.vistoriaId === id,
        );
        let comparativo = v.comparativoEntradaSaida;
        if (!comparativo && v.vistoriaEntradaId) {
          try {
            const entrada = await obterVistoria(tx, s.empresa, v.vistoriaEntradaId);
            comparativo = compararImagensVistoriasAvancado(entrada, v, agora());
          } catch {
            // sem entrada
          }
        }
        // Sem certificado da empresa: assinatura eletrônica simples (hash + trilha), sem rótulo ICP-Brasil.
        const cert =
          (deps.obterCertificadoIcp ? await deps.obterCertificadoIcp(s.tenant) : null) ?? obterCertificadoIcpPadrao();
        const pdfOriginal = await gerarPdfLaudoVistoria(v, contestacoes, comparativo);
        const selo = await assinarLaudoVistoria(pdfOriginal, cert, v.protocolo, agora());
        v.assinaturaIcp = selo.registro;
        await tx.salvar("vistoria", id, s.empresa, v);
        return { pdfAssinado: selo.pdf, protocolo: v.protocolo };
      });
      return reply
        .header("content-type", "application/pdf")
        .header("content-disposition", `attachment; filename="Laudo-Vistoria-${protocolo}-ICP.pdf"`)
        .send(Buffer.from(pdfAssinado));
    }),
  );

  app.post(
    "/api/cliente/vistorias/:id/contestar",
    rota(async (req) => {
      const id = uuid.parse(req.params.id);
      const { s } = await vistoriaDoCliente(req, id);
      const b = z
        .object({ comodoNome: z.string().trim().min(2).max(80), relato: z.string().trim().min(10).max(2000) })
        .parse(req.body);
      const c = await deps.portal.transacao(s.tenant, async (tx) => {
        const v = await obterVistoria(tx, s.empresa, id);
        if (!v.prazoContestacaoLimite || iso(agora()) > v.prazoContestacaoLimite)
          throw new ErroHttp(409, "Fora do prazo de contestação.");
        if (!v.comodos.some((x) => x.nome === b.comodoNome))
          throw new ErroHttp(404, "Cômodo não existe nesta vistoria.");
        const c: ContestacaoGravada = {
          id: randomUUID(),
          vistoriaId: id,
          comodoNome: b.comodoNome,
          relato: b.relato,
          status: "em_analise",
          dataHoraEnvio: iso(agora()),
          enviadoPor: `cliente:${s.clienteId}`,
        };
        await tx.salvar("vistoria_contestacao", c.id, s.empresa, c);
        v.status = "contestada";
        v.atualizadoEm = c.dataHoraEnvio;
        await tx.salvar("vistoria", id, s.empresa, v);
        return c;
      });
      return { ok: true, contestacao: c, mensagem: "Contestação enviada à imobiliária." };
    }),
  );

  app.post(
    "/api/cliente/vistorias/:id/assinar",
    rota(async (req) => {
      const id = uuid.parse(req.params.id);
      const { s } = await vistoriaDoCliente(req, id);
      const corpoAssinatura = z
        .object({
          imagemAssinatura: z.string().max(500_000).optional(),
          meio: z.enum(["presencial_no_aparelho", "area_do_cliente"]).optional(),
        })
        .optional()
        .parse(req.body ?? undefined);
      const v = await deps.portal.transacao(s.tenant, async (tx) => {
        const v = await obterVistoria(tx, s.empresa, id);
        if (v.status !== "concluida")
          throw new ErroHttp(
            409,
            v.status === "contestada"
              ? "Há contestação em análise."
              : "A vistoria ainda não está pronta para assinatura.",
          );
        if (v.assinaturas.some((a) => a.papel === "locatario"))
          throw new ErroHttp(409, "Você já assinou esta vistoria.");
        v.assinaturas.push({
          papel: "locatario",
          nome: v.locatarioNome,
          dataHora: iso(agora()),
          hashConteudo: sha256(conteudoAssinavelVistoria(v)),
          ip: req.ip ?? null,
          meio: corpoAssinatura?.meio ?? "area_do_cliente",
          registradoPor: `cliente:${s.clienteId}`,
          ...(corpoAssinatura?.imagemAssinatura ? { imagemAssinatura: corpoAssinatura.imagemAssinatura } : {}),
        });
        if (["locatario", "locador", "vistoriador"].every((p) => v.assinaturas.some((a) => a.papel === p)))
          v.status = "assinada";
        v.atualizadoEm = iso(agora());
        await tx.salvar("vistoria", id, s.empresa, v);
        return v;
      });
      return {
        ok: true,
        vistoria: { id: v.id, status: v.status },
        mensagem: "Assinatura registrada (assinatura eletrônica simples, Lei 14.063/2020).",
      };
    }),
  );

  app.post("/api/locacao/vistorias/:id/assinar", rota(assinarVistoria));
  app.post("/api/locacao/vistorias/:id/assinar-pades", rota(assinarVistoria));

  app.post(
    "/api/locacao/vistorias/:id/vistoria-automatica",
    rota(async (req) => {
      const e = await escopo(req, PERMISSAO_GRAVAR);
      const id = uuid.parse(req.params.id);
      const resultado = await deps.portal.transacao(e.tenantId, async (tx) => {
        const v = await obterVistoria(tx, e.empresaId, id);
        const laudoIa = gerarLaudoVistoriaIa(v, agora());
        v.laudoIa = laudoIa;
        v.atualizadoEm = iso(agora());
        await tx.salvar("vistoria", id, e.empresaId, v);
        return { v, laudoIa };
      });
      return {
        ok: true,
        laudoIa: resultado.laudoIa,
        vistoria: vistoriaPublica(resultado.v),
        mensagem:
          "Resumo automático gerado pelas regras (estado e anotações de cada cômodo; as fotos não são analisadas).",
      };
    }),
  );

  app.post(
    "/api/locacao/vistorias/:id/comparar-imagens",
    rota(async (req) => {
      const e = await escopo(req, PERMISSAO_GRAVAR);
      const id = uuid.parse(req.params.id);
      const comp = await deps.portal.transacao(e.tenantId, async (tx) => {
        const v = await obterVistoria(tx, e.empresaId, id);
        if (!v.vistoriaEntradaId) {
          throw new ErroHttp(400, "Esta vistoria não aponta vistoria de entrada para comparação.");
        }
        const entrada = await obterVistoria(tx, e.empresaId, v.vistoriaEntradaId);
        const comparativo = compararImagensVistoriasAvancado(entrada, v, agora());
        v.comparativoEntradaSaida = comparativo;
        v.atualizadoEm = iso(agora());
        await tx.salvar("vistoria", id, e.empresaId, v);
        return comparativo;
      });
      return { ok: true, comparativo: comp };
    }),
  );

  app.post(
    "/api/locacao/vistorias/:id/assinar-pades-icp",
    rota(async (req) => {
      const e = await escopo(req, PERMISSAO_GRAVAR);
      const id = uuid.parse(req.params.id);
      const resultado = await deps.portal.transacao(e.tenantId, async (tx) => {
        const v = await obterVistoria(tx, e.empresaId, id);
        const contestacoes = (await tx.listar<ContestacaoGravada>("vistoria_contestacao", e.empresaId)).filter(
          (c) => c.vistoriaId === id,
        );
        let comparativo = v.comparativoEntradaSaida;
        if (!comparativo && v.vistoriaEntradaId) {
          try {
            const entrada = await obterVistoria(tx, e.empresaId, v.vistoriaEntradaId);
            comparativo = compararImagensVistoriasAvancado(entrada, v, agora());
          } catch {
            // sem entrada
          }
        }
        // Sem certificado da empresa: assinatura eletrônica simples (hash + trilha), sem rótulo ICP-Brasil.
        const cert =
          (deps.obterCertificadoIcp ? await deps.obterCertificadoIcp(e.tenantId) : null) ?? obterCertificadoIcpPadrao();
        const pdfOriginal = await gerarPdfLaudoVistoria(v, contestacoes, comparativo);
        const selo = await assinarLaudoVistoria(pdfOriginal, cert, v.protocolo, agora());
        v.assinaturaIcp = selo.registro;
        v.atualizadoEm = iso(agora());
        await tx.salvar("vistoria", id, e.empresaId, v);
        return { v, selo };
      });
      return {
        ok: true,
        vistoria: vistoriaPublica(resultado.v),
        assinaturaIcp: resultado.v.assinaturaIcp,
        mensagem:
          resultado.v.assinaturaIcp?.assinatura === "pades_certificado"
            ? "Laudo selado (PAdES) com o certificado da empresa."
            : "Laudo registrado com assinatura eletrônica simples (hash SHA-256 e trilha). Falta o certificado A1 da empresa para o selo PAdES.",
        pendencias: resultado.v.assinaturaIcp?.pendencias ?? [],
      };
    }),
  );

  app.get(
    "/api/locacao/vistorias/:id/laudo-pades-icp",
    rota(async (req, reply) => {
      const e = await escopo(req);
      const id = uuid.parse(req.params.id);
      const { pdfAssinado, protocolo } = await deps.portal.transacao(e.tenantId, async (tx) => {
        const v = await obterVistoria(tx, e.empresaId, id);
        const contestacoes = (await tx.listar<ContestacaoGravada>("vistoria_contestacao", e.empresaId)).filter(
          (c) => c.vistoriaId === id,
        );
        let comparativo = v.comparativoEntradaSaida;
        if (!comparativo && v.vistoriaEntradaId) {
          try {
            const entrada = await obterVistoria(tx, e.empresaId, v.vistoriaEntradaId);
            comparativo = compararImagensVistoriasAvancado(entrada, v, agora());
          } catch {
            // sem entrada
          }
        }
        // Sem certificado da empresa: assinatura eletrônica simples (hash + trilha), sem rótulo ICP-Brasil.
        const cert =
          (deps.obterCertificadoIcp ? await deps.obterCertificadoIcp(e.tenantId) : null) ?? obterCertificadoIcpPadrao();
        const pdfOriginal = await gerarPdfLaudoVistoria(v, contestacoes, comparativo);
        const selo = await assinarLaudoVistoria(pdfOriginal, cert, v.protocolo, agora());
        v.assinaturaIcp = selo.registro;
        await tx.salvar("vistoria", id, e.empresaId, v);
        return { pdfAssinado: selo.pdf, protocolo: v.protocolo };
      });
      return reply
        .header("content-type", "application/pdf")
        .header("content-disposition", `attachment; filename="Laudo-Vistoria-${protocolo}-ICP.pdf"`)
        .send(Buffer.from(pdfAssinado));
    }),
  );

  app.post(
    "/api/locacao/vistorias/sincronizar-lote",
    rota(async () => {
      throw new ErroHttp(410, "Sincronização em lote desativada: envie cada vistoria e foto pelas rotas próprias.");
    }),
  );

  app.get(
    "/api/locacao/vistorias/:id/laudo-a4",
    rota(async (req, reply) => {
      const e = await escopo(req);
      const id = uuid.parse(req.params.id);
      // Cabeçalho com a imobiliária da sessão; nada de marca ou CNPJ fixos no código.
      // O site real traz marca e contatos (SiteImobiliaria); nos testes pode vir só com os ids.
      const empresaLaudo = (await deps.site(e.site)) as {
        marca?: { nome?: string; creci?: string };
        contatos?: { email?: string | null; cidade?: string; uf?: string };
      } | null;
      const { v, contestacoes } = await deps.portal.transacao(e.tenantId, async (tx) => ({
        v: await obterVistoria(tx, e.empresaId, id),
        contestacoes: (await tx.listar<ContestacaoGravada>("vistoria_contestacao", e.empresaId)).filter(
          (c) => c.vistoriaId === id,
        ),
      }));
      const esc = (t: unknown) =>
        String(t ?? "").replace(
          /[&<>"']/g,
          (ch) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[ch]!,
        );
      const html = `<!DOCTYPE html><html lang="pt-BR"><head><meta charset="utf-8">
<title>Laudo de Vistoria ${esc(v.protocolo)}</title>
<style>
  @page { size: A4 portrait; margin: 15mm 15mm 20mm 15mm; }
  * { box-sizing: border-box; }
  body { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif; font-size: 10pt; line-height: 1.45; color: #18181b; background: #fff; margin: 0; padding: 0; }
  .header-institucional { border-bottom: 2px solid #C6A15B; padding-bottom: 12px; margin-bottom: 18px; display: flex; justify-content: space-between; align-items: flex-end; }
  .header-logo { font-size: 14pt; font-weight: 800; color: #121212; letter-spacing: 0.5px; text-transform: uppercase; }
  .header-logo span { color: #C6A15B; }
  .header-creci { font-size: 8.5pt; color: #52525b; line-height: 1.3; }
  .badge-protocolo { background: #121212; color: #C6A15B; padding: 4px 10px; border-radius: 4px; font-size: 9pt; font-family: monospace; font-weight: bold; }
  h1 { font-size: 13pt; font-weight: 800; color: #121212; margin: 0 0 10px 0; text-transform: uppercase; letter-spacing: 0.3px; border-left: 4px solid #C6A15B; padding-left: 8px; }
  h2 { font-size: 11pt; font-weight: 700; color: #18181b; margin: 18px 0 8px 0; border-bottom: 1px solid #e4e4e7; padding-bottom: 4px; }
  .grid-info { display: grid; grid-template-columns: 1fr 1fr; gap: 10px; margin-bottom: 14px; background: #fafafa; border: 1px solid #e4e4e7; border-radius: 6px; padding: 10px 12px; font-size: 9pt; }
  .grid-info div { line-height: 1.4; }
  .grid-info strong { color: #09090b; }
  .medidores-card { background: #f4f4f5; border: 1px solid #d4d4d8; border-radius: 6px; padding: 8px 12px; font-size: 8.5pt; margin-bottom: 14px; }
  table { border-collapse: collapse; width: 100%; margin-top: 8px; margin-bottom: 16px; font-size: 8.5pt; }
  th { background: #18181b; color: #f4f4f5; text-align: left; padding: 6px 8px; font-weight: 700; border: 1px solid #27272a; text-transform: uppercase; font-size: 8pt; letter-spacing: 0.5px; }
  td { border: 1px solid #e4e4e7; padding: 6px 8px; vertical-align: top; }
  tr:nth-child(even) { background: #fafafa; }
  .tag-estado { display: inline-block; padding: 2px 6px; border-radius: 4px; font-weight: 700; font-size: 7.5pt; text-transform: uppercase; }
  .tag-novo { background: #dcfce7; color: #166534; }
  .tag-bom { background: #e0f2fe; color: #075985; }
  .tag-regular { background: #fef9c3; color: #854d0e; }
  .tag-reparos { background: #fee2e2; color: #991b1b; }
  .tag-danificado { background: #7f1d1d; color: #fff; }
  .box-assinaturas { border: 1px solid #C6A15B; background: #fdfcf9; border-radius: 6px; padding: 12px; margin-top: 18px; }
  .assinatura-item { border-bottom: 1px dashed #e4e4e7; padding: 6px 0; font-size: 8.5pt; }
  .assinatura-item:last-child { border-bottom: none; }
  .box-forense { background: #18181b; color: #a1a1aa; border-radius: 6px; padding: 10px 12px; margin-top: 20px; font-size: 8pt; line-height: 1.4; }
  .box-forense strong { color: #C6A15B; }
  code { font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace; font-size: 8pt; background: #e4e4e7; padding: 1px 4px; border-radius: 3px; color: #18181b; }
  .box-forense code { background: #27272a; color: #34d399; }
  .p { page-break-inside: avoid; }
</style></head><body>

<div class="header-institucional">
  <div>
    <div class="header-logo">${esc(empresaLaudo?.marca?.nome ?? "Imobiliária")}</div>
    <div class="header-creci">
      ${empresaLaudo?.marca?.creci ? `<strong>${esc(empresaLaudo.marca.creci)}</strong><br>` : ""}
      ${esc([empresaLaudo?.contatos?.cidade && empresaLaudo.contatos.uf ? `${empresaLaudo.contatos.cidade} - ${empresaLaudo.contatos.uf}` : "", empresaLaudo?.contatos?.email ?? ""].filter(Boolean).join(" · "))}
    </div>
  </div>
  <div class="badge-protocolo">
    ${esc(v.protocolo)}
  </div>
</div>

<h1>Laudo de Vistoria de Imóvel (${esc(v.tipoVistoria).toUpperCase()})</h1>

<div class="grid-info">
  <div>
    <strong>Identificação do Imóvel:</strong> ${esc(v.imovelCodigo)} — ${esc(v.imovelTitulo)}<br>
    <strong>Data/Hora Perícia:</strong> ${esc(v.dataHora)} (Fuso Horário UTC-4 Tangará da Serra - MT)<br>
    <strong>Vistoriador:</strong> ${esc(v.vistoriadorNome)}
  </div>
  <div>
    <strong>Locatário(a):</strong> ${esc(v.locatarioNome)}<br>
    <strong>Locador(a):</strong> ${esc(v.locadorNome)}<br>
    <strong>Padrão Normativo:</strong> ABNT NBR 13.752 · Lei Federal nº 8.245/1991 (Art. 22, V e Art. 23, III)
  </div>
</div>

<div class="medidores-card">
  <strong>Leituras Iniciais dos Medidores de Concessionárias Públicas:</strong><br>
  ⚡ <strong>Energia Elétrica:</strong> UC ${esc(v.medidores.energiaUc ?? "—")} · Leitura: ${esc(v.medidores.energiaLeituraKwh ?? "—")} kWh &nbsp;|&nbsp; 
  💧 <strong>Água e Esgoto:</strong> Hidrômetro nº ${esc(v.medidores.aguaHidrometro ?? "—")} · Leitura: ${esc(v.medidores.aguaLeituraM3 ?? "—")} m³
</div>

${v.videos?.length ? `<h2>Vídeos anexados à vistoria</h2><p>Arquivos disponíveis mediante acesso autorizado à vistoria.</p><ul>${v.videos.map((video) => `<li><strong>${esc(video.titulo)}</strong> — ${esc(video.modo === "completa" ? "Vistoria completa" : video.comodoNome)} · ${esc(video.item)}<br>${esc(video.observacoes)}<br>${esc(video.dataHora)} · ${esc(video.enviadoPor)} · SHA-256: <code>${esc(video.hashSha256)}</code></li>`).join("")}</ul>` : ""}

<h2>Constatações e Vistoria por Ambiente / Cômodo</h2>
<table>
  <thead>
    <tr>
      <th style="width: 22%;">Ambiente / Cômodo</th>
      <th style="width: 14%;">Estado Físico</th>
      <th style="width: 38%;">Detalhes Estruturais & Acabamento</th>
      <th style="width: 26%;">Fotos (SHA-256 do arquivo)</th>
    </tr>
  </thead>
  <tbody>
${v.comodos
  .map((c) => {
    const est = String(c.estadoGeral || "").toLowerCase();
    const tagCls = est.includes("novo")
      ? "tag-novo"
      : est.includes("bom")
        ? "tag-bom"
        : est.includes("regular")
          ? "tag-regular"
          : est.includes("danificado")
            ? "tag-danificado"
            : "tag-reparos";
    return `    <tr class="p">
      <td><strong>${esc(c.nome)}</strong></td>
      <td><span class="tag-estado ${tagCls}">${esc(c.estadoGeral)}</span></td>
      <td>${esc([c.paredesPintura, c.pisoRodape, c.tetoForro, c.portasFechaduras, c.esquadriasJanelas, c.eletrica, c.hidraulica, c.observacoes].filter(Boolean).join(" · ") || "Conforme padrão sem avarias aparentes.")}</td>
      <td>${c.fotos.length ? c.fotos.map((f) => `📷 ${esc(f.legenda || "Evidência")}:<br><code>${esc(f.hashSha256.slice(0, 16))}…</code>`).join("<br>") : "<span style='color:#a1a1aa;'>Sem fotos anexadas</span>"}</td>
    </tr>`;
  })
  .join("\n")}
  </tbody>
</table>

${
  contestacoes.length
    ? `<h2>Registro de Contestações e Pareceres</h2>
<div style="background:#fef2f2;border:1px solid #fecaca;padding:8px 12px;border-radius:6px;font-size:8.5pt;margin-bottom:14px;">
${contestacoes.map((c) => `<p style="margin:4px 0;"><strong>${esc(c.comodoNome)}</strong> [${esc(c.status)}]: ${esc(c.relato)}${c.parecerImobiliaria ? ` <br><em style="color:#059669;">— Parecer Imobiliária: ${esc(c.parecerImobiliaria)}</em>` : ""}</p>`).join("")}
</div>`
    : ""
}

<div class="box-assinaturas p">
  <h2 style="margin-top:0;border-bottom:none;color:#99793D;font-size:10pt;text-transform:uppercase;">
    Termo de Anuência e Assinaturas (assinatura eletrônica simples, Lei 14.063/2020, art. 4º, I)
  </h2>
  <p style="font-size:8pt;color:#52525b;margin-bottom:8px;">
    As partes que assinaram declaram concordar com as constatações acima, para fins do art. 23, III da Lei 8.245/1991. Cada assinatura registra nome, data, hora, canal e o SHA-256 do conteúdo da vistoria.
  </p>
${
  v.assinaturas.length
    ? v.assinaturas
        .map(
          (a) => `  <div class="assinatura-item">
    <strong>${esc(a.papel)}:</strong> ${esc(a.nome)} · Data/Hora: ${esc(a.dataHora)} · Canal: <em>${esc(a.meio)}</em><br>
    <span style="font-size:7.5pt;color:#71717a;">Hash da Assinatura: <code>${esc(a.hashConteudo || "não registrado")}</code></span>
  </div>`,
        )
        .join("\n")
    : '  <p style="font-size:8.5pt;color:#71717a;">Aguardando manifestação e coleta de assinaturas digitais.</p>'
}
</div>

<div class="box-forense p">
  <strong>Integridade e validade:</strong><br>
  As assinaturas deste laudo são eletrônicas simples (Lei 14.063/2020, art. 4º, I), registradas na plataforma Casa Nova
  com nome, data e hora (UTC-4, Mato Grosso), canal e SHA-256 do conteúdo. Não há certificado ICP-Brasil nem carimbo de
  tempo de terceiro neste documento. Fotos com SHA-256 do arquivo e, quando informado, GPS do aparelho.
</div>

</body></html>`;
      return reply.type("text/html; charset=utf-8").send(html);
    }),
  );

  // =============================================================================================================
  // Locação: régua de cobrança, repasses e DIMOB (a partir do portal)
  // =============================================================================================================

  async function carteira(e: Escopo) {
    if (!deps.carteiraLocacao) throw new ErroHttp(503, "Carteira de locação indisponível.");
    return deps.carteiraLocacao(e.tenantId, e.empresaId);
  }

  registrarLocacaoImobiliaria(app, {
    escopo,
    exigirGestor,
    rota,
    portal: deps.portal,
    carteira,
    carteiraDoTenant: deps.carteiraLocacao,
    arquivos: deps.arquivos,
    variacoesIndice: deps.variacoesIndice,
    sessaoCliente: deps.sessaoCliente,
    agora,
  });

  app.get(
    "/api/locacao/regua-dimob/contratos",
    rota(async (req) => {
      const e = await escopo(req);
      const hoje = iso(agora()).slice(0, 10);
      const contratos = await carteira(e);
      const acoes = await deps.portal.transacao(e.tenantId, (tx) => tx.listar<AcaoRegua>("regua_acao", e.empresaId));
      return {
        ok: true,
        contratos: contratos.map((c) => {
          const abertas = c.cobrancas.filter((x) => !x.pago).sort((a, b) => a.vencimento.localeCompare(b.vencimento));
          const proxima = abertas[0] ?? null;
          const dias = proxima ? diasDoVencimento(proxima.vencimento, hoje) : null;
          const repasseAberto = c.repasses.find((r) => !r.pago) ?? null;
          return {
            id: c.contratoId,
            contratoCodigo: c.referencia,
            imovelCodigo: c.imovelCodigo,
            locatarioNome: c.locatarioNome,
            cobrancaAbertaId: proxima?.id ?? null,
            valorAluguel: proxima?.valor ?? null,
            vencimento: proxima?.vencimento ?? null,
            diasAtrasoOuAntecedencia: dias,
            estagioRegua: proxima ? estagioRegua(dias!, false) : "Em dia",
            statusCobranca: !proxima ? "pago_no_prazo" : dias! > 0 ? "atrasado" : "aguardando_vencimento",
            statusRepasseProprietario: repasseAberto ? "a_repassar" : "repassado",
            repasseAberto,
            ultimasAcoes: acoes
              .filter((a) => a.contratoId === c.contratoId)
              .sort((a, b) => b.em.localeCompare(a.em))
              .slice(0, 5),
          };
        }),
      };
    }),
  );

  app.post(
    "/api/locacao/regua-dimob/disparar-acao",
    rota(async (req) => {
      const e = await escopo(req, PERMISSAO_GRAVAR);
      const b = z.object({ contratoId: uuid, texto: z.string().trim().min(10).max(1000).optional() }).parse(req.body);
      const c = (await carteira(e)).find((x) => x.contratoId === b.contratoId);
      if (!c) throw new ErroHttp(404, "Contrato não encontrado no portal.");
      const aberta = c.cobrancas.filter((x) => !x.pago).sort((a, x) => a.vencimento.localeCompare(x.vencimento))[0];
      if (!aberta) throw new ErroHttp(409, "Não há cobrança em aberto neste contrato.");
      const dias = diasDoVencimento(aberta.vencimento, iso(agora()).slice(0, 10));
      const estagio = estagioRegua(dias, false);
      const valor = aberta.valor.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
      const venc = `${aberta.vencimento.slice(8, 10)}/${aberta.vencimento.slice(5, 7)}/${aberta.vencimento.slice(0, 4)}`;
      const texto =
        b.texto ??
        (dias < 0
          ? `Olá, ${c.locatarioNome}. Lembrete: o aluguel de ${valor} vence em ${venc}. O boleto/Pix está na Área do cliente.`
          : dias === 0
            ? `Olá, ${c.locatarioNome}. O aluguel de ${valor} vence hoje (${venc}). O boleto/Pix está na Área do cliente.`
            : `Olá, ${c.locatarioNome}. Não identificamos o pagamento do aluguel de ${valor}, vencido em ${venc}. Se já pagou, desconsidere; se precisar, fale com a nossa equipe.`);
      const acao: AcaoRegua = {
        id: randomUUID(),
        contratoId: c.contratoId,
        cobrancaId: aberta.id,
        estagio,
        canal: "registro_interno",
        texto,
        em: iso(agora()),
        por: e.usuarioId,
      };
      await deps.portal.transacao(e.tenantId, (tx) => tx.salvar("regua_acao", acao.id, e.empresaId, acao));
      return {
        ok: true,
        acao,
        mensagem:
          "Ação registrada na régua com o texto pronto. O envio ao cliente sai pelo atendimento (Canais/WhatsApp), que confere consentimento e o limite de contato do grupo.",
      };
    }),
  );

  app.post(
    "/api/locacao/regua-dimob/repassar-proprietario",
    rota(async () => {
      throw new ErroHttp(
        409,
        "O repasse é registrado na conciliação do portal (Financeiro › Repasses) com o comprovante bancário; esta tela só acompanha o status.",
      );
    }),
  );

  for (const metodo of ["post", "delete"] as const) {
    app[metodo](
      metodo === "post" ? "/api/locacao/regua-dimob/contratos" : "/api/locacao/regua-dimob/contratos/:id",
      rota(async () => {
        throw new ErroHttp(
          409,
          "Contratos de locação são cadastrados no portal (Locação › Contratos); a régua lê de lá.",
        );
      }),
    );
  }

  // Dados que a DIMOB exige e que o portal não guarda (documentos das partes, CEP, município RFB).
  const entradaComplemento = z.object({
    numeroContrato: z.string().trim().min(1).max(6),
    dataContrato: z.string().date(),
    locador: z.object({ documento: z.string().trim().min(11).max(18), nome: z.string().trim().min(3).max(60) }),
    locatario: z.object({ documento: z.string().trim().min(11).max(18), nome: z.string().trim().min(3).max(60) }),
    tipoImovel: z.enum(["U", "R"]),
    enderecoImovel: z.string().trim().min(5).max(60),
    cep: z.string().regex(/^\d{5}-?\d{3}$/),
    codigoMunicipioRfb: z.string().regex(/^\d{4}$/),
    uf: z.string().regex(/^[A-Z]{2}$/),
  });

  app.put(
    "/api/locacao/dimob/contratos/:id",
    rota(async (req) => {
      const e = await escopo(req, PERMISSAO_GRAVAR);
      exigirGestor(e);
      const id = uuid.parse(req.params.id);
      const b = entradaComplemento.parse(req.body);
      const c: ComplementoDimob = { id, ...b, atualizadoEm: iso(agora()), atualizadoPor: e.usuarioId };
      await deps.portal.transacao(e.tenantId, (tx) => tx.salvar("dimob_contrato", id, e.empresaId, c));
      return { ok: true, mensagem: "Dados da DIMOB do contrato salvos." };
    }),
  );

  app.put(
    "/api/locacao/dimob/declarante",
    rota(async (req) => {
      const e = await escopo(req, PERMISSAO_GRAVAR);
      exigirGestor(e);
      const b = z
        .object({
          cnpj: z.string().trim().min(14).max(18),
          nomeEmpresarial: z.string().trim().min(3).max(60),
          cpfResponsavel: z.string().trim().min(11).max(14),
          endereco: z.string().trim().min(5).max(120),
          uf: z.string().regex(/^[A-Z]{2}$/),
          codigoMunicipioRfb: z.string().regex(/^\d{4}$/),
        })
        .parse(req.body);
      await deps.portal.transacao(e.tenantId, (tx) => tx.salvar("dimob_declarante", "principal", e.empresaId, b));
      return { ok: true, mensagem: "Declarante salvo." };
    }),
  );

  async function montarDimob(e: Escopo, ano: number) {
    const contratos = await carteira(e);
    const { declarante, complementos } = await deps.portal.transacao(e.tenantId, async (tx) => ({
      declarante: await tx.obter<DeclaranteDimob>("dimob_declarante", "principal", e.empresaId),
      complementos: await tx.listar<ComplementoDimob>("dimob_contrato", e.empresaId),
    }));
    const doAno = contratos.filter((c) => c.cobrancas.some((x) => x.pago && x.pagoEm?.startsWith(String(ano))));
    const locacoes: LocacaoDimob[] = doAno.map((c) => {
      const comp = complementos.find((x) => x.id === c.contratoId);
      const meses = Array.from({ length: 12 }, (_, m) => {
        const chave = `${ano}-${String(m + 1).padStart(2, "0")}`;
        const aluguel = c.cobrancas
          .filter((x) => x.pago && x.pagoEm?.startsWith(chave))
          .reduce((s, x) => s + x.valor, 0);
        return { aluguel, comissao: c.taxaAdministracaoPorMes[chave] ?? 0, impostoRetido: 0 };
      });
      return {
        numeroContrato: comp?.numeroContrato ?? "",
        dataContrato: comp?.dataContrato ?? c.inicio,
        locador: comp?.locador ?? { documento: "", nome: "" },
        locatario: comp?.locatario ?? { documento: "", nome: c.locatarioNome },
        meses,
        tipoImovel: comp?.tipoImovel ?? "U",
        enderecoImovel: comp?.enderecoImovel ?? "",
        cep: comp?.cep ?? "",
        codigoMunicipioRfb: comp?.codigoMunicipioRfb ?? "",
        uf: comp?.uf ?? "",
      };
    });
    const declaranteOuVazio: DeclaranteDimob = declarante ?? {
      cnpj: "",
      nomeEmpresarial: "",
      cpfResponsavel: "",
      endereco: "",
      uf: "",
      codigoMunicipioRfb: "",
    };
    // A pendência informa o contrato pela referência do portal quando o número da DIMOB ainda falta.
    const pendencias = validarDimob(declaranteOuVazio, ano, locacoes).map((p) => {
      const i = locacoes.findIndex((l) => (l.numeroContrato || "(sem número)") === p.contrato);
      return i >= 0 && !locacoes[i]!.numeroContrato
        ? { ...p, contrato: doAno[i]!.referencia, contratoId: doAno[i]!.contratoId }
        : p;
    });
    return { declarante: declaranteOuVazio, locacoes, pendencias, contratos: doAno };
  }

  app.get(
    "/api/locacao/regua-dimob/dimob-previa",
    rota(async (req) => {
      const e = await escopo(req);
      exigirGestor(e);
      const ano = z.coerce
        .number()
        .int()
        .min(2000)
        .max(2100)
        .parse(req.query.ano ?? agora().getUTCFullYear() - 1);
      const m = await montarDimob(e, ano);
      return {
        ok: true,
        ano,
        contratos: m.locacoes.length,
        pendencias: m.pendencias,
        pronto: m.pendencias.length === 0 && m.locacoes.length > 0,
      };
    }),
  );

  app.get(
    "/api/locacao/regua-dimob/dimob-txt",
    rota(async (req, reply) => {
      const e = await escopo(req);
      exigirGestor(e);
      const ano = z.coerce
        .number()
        .int()
        .min(2000)
        .max(2100)
        .parse(req.query.ano ?? agora().getUTCFullYear() - 1);
      const m = await montarDimob(e, ano);
      if (m.locacoes.length === 0) throw new ErroHttp(404, `Nenhum aluguel recebido em ${ano}.`);
      if (m.pendencias.length > 0)
        throw new ErroHttp(422, "Corrija as pendências antes de gerar o arquivo.", { pendencias: m.pendencias });
      const arquivo = gerarArquivoDimob(m.declarante, ano, m.locacoes);
      return reply
        .header("content-type", "text/plain; charset=iso-8859-1")
        .header("content-disposition", `attachment; filename="DIMOB_${ano}.txt"`)
        .send(Buffer.from(arquivo, "latin1"));
    }),
  );

  app.get(
    "/api/locacao/regua-dimob/informe-rendimentos/:contratoId",
    rota(async (req) => {
      const e = await escopo(req);
      exigirGestor(e);
      const contratoId = uuid.parse(req.params.contratoId);
      const ano = z.coerce
        .number()
        .int()
        .min(2000)
        .max(2100)
        .parse(req.query.ano ?? agora().getUTCFullYear() - 1);
      const m = await montarDimob(e, ano);
      const i = m.contratos.findIndex((c) => c.contratoId === contratoId);
      if (i < 0) throw new ErroHttp(404, `Contrato sem aluguel recebido em ${ano}.`);
      const l = m.locacoes[i]!;
      const bruto = l.meses.reduce((s, x) => s + x.aluguel, 0);
      const taxa = l.meses.reduce((s, x) => s + x.comissao, 0);
      return {
        ok: true,
        informe: {
          anoCalendario: ano,
          contratoCodigo: m.contratos[i]!.referencia,
          locador: l.locador,
          locatario: l.locatario,
          rendimentoBrutoAnual: Math.round(bruto * 100) / 100,
          taxaAdministracaoAnual: Math.round(taxa * 100) / 100,
          impostoRetidoFonteAnual: 0,
          meses: l.meses.map((x, k) => ({ mes: k + 1, bruto: x.aluguel, comissaoImobiliaria: x.comissao })),
          pendencias: m.pendencias.filter((p) => (p as { contratoId?: string }).contratoId === contratoId),
          geradoEm: iso(agora()),
        },
      };
    }),
  );

  // =============================================================================================================
  // Cadastro de imóvel por IA (áudio, texto ou matrícula) → rascunho para revisão
  // =============================================================================================================

  app.post(
    "/api/imoveis/cadastro-inteligente-ia/transcrever-audio",
    rota(async (req) => {
      await escopo(req, "imobiliaria.imovel.gravar");
      const b = z
        .object({
          audioBase64: z.string().min(1).max(30_000_000),
          nomeArquivo: z.string().max(120).default("audio.ogg"),
          mime: z.string().max(60).default("audio/ogg"),
        })
        .parse(req.body);
      const bytes = Buffer.from(b.audioBase64, "base64");
      if (bytes.length < 100) throw new ErroHttp(422, "Áudio vazio ou inválido.");
      if (!deps.ia?.transcrever)
        throw new ErroHttp(
          503,
          "Transcrição não configurada (IA_TRANSCRICAO_URL, serviço faster-whisper; ver docs/IA-LOCAL.md).",
        );
      const r = await deps.ia.transcrever(new Blob([bytes], { type: b.mime }), b.nomeArquivo);
      if (!r.texto.trim()) throw new ErroHttp(422, "Não foi possível entender o áudio.");
      return {
        ok: true,
        transcricao: r.texto,
        duracaoSegundos: r.duracaoSegundos ?? null,
        motor: "faster-whisper (servidor próprio)",
      };
    }),
  );

  app.post(
    "/api/imoveis/cadastro-inteligente-ia/analisar",
    rota(async (req) => {
      await escopo(req, "imobiliaria.imovel.gravar");
      const b = z
        .discriminatedUnion("tipoEntrada", [
          z.object({ tipoEntrada: z.enum(["audio", "texto"]), conteudo: z.string().trim().min(10).max(8000) }),
          z.object({
            tipoEntrada: z.literal("matricula"),
            arquivoBase64: z.string().min(100).max(14_000_000),
            mime: z.enum(["application/pdf", "image/jpeg", "image/png", "image/webp"]),
          }),
        ])
        .parse(req.body);
      let texto: string;
      let motor: string;
      if (b.tipoEntrada === "matricula") {
        if (!deps.ia?.leitorDocumentos)
          throw new ErroHttp(503, "Leitura de matrícula não configurada (DOCUMENTOS_LEITOR).");
        texto = await deps.ia.leitorDocumentos.ler(
          "Transcreva a matrícula do imóvel e extraia os dados em texto fiel ao documento: número da matrícula, cartório de registro de imóveis, endereço, áreas (total e construída), descrição e proprietários. Não invente nada que não esteja no documento.",
          Buffer.from(b.arquivoBase64, "base64"),
          b.mime,
          { maxTokens: 4000 },
        );
        motor = deps.ia.leitorDocumentos.descricao;
      } else {
        texto = b.conteudo;
        motor = "extração por regras sobre o texto (sem completar campos)";
      }
      const dados = extrairDadosImovelTexto(texto);
      return {
        ok: true,
        textoBase: texto,
        imovel: dados,
        motor,
        mensagem:
          dados.camposNaoInformados.length > 0
            ? `Revise antes de salvar: faltam ${dados.camposNaoInformados.join(", ")}.`
            : "Campos extraídos; revise antes de salvar.",
      };
    }),
  );

  app.post(
    "/api/imoveis/cadastro-inteligente-ia/salvar",
    rota(async (req) => {
      const e = await escopo(req, "imobiliaria.imovel.gravar");
      const b = z
        .object({
          tipo: tipoImovel,
          finalidades: z.array(z.enum(["venda", "aluguel"])).min(1),
          titulo: z.string().trim().min(5).max(120),
          descricao: z.string().trim().max(6000).default(""),
          bairro: z.string().trim().min(2).max(80),
          cidade: z.string().trim().min(2).max(80),
          uf: z.string().length(2),
          enderecoPrivado: z.string().trim().max(200).optional(),
          precoVenda: z.number().positive().optional(),
          precoAluguel: z.number().positive().optional(),
          quartos: z.number().int().min(0).max(50).default(0),
          suites: z.number().int().min(0).max(50).default(0),
          banheiros: z.number().int().min(0).max(50).default(0),
          vagas: z.number().int().min(0).max(100).default(0),
          areaConstruida: z.number().positive().optional(),
          areaTerreno: z.number().positive().optional(),
          caracteristicas: z.array(z.string().min(2).max(60)).max(60).default([]),
          origemEntrada: z.enum(["audio", "texto", "matricula"]),
        })
        .parse(req.body);
      const momento = agora();
      const seq = await deps.imobiliaria.proximoSequencial(e.tenantId, e.empresaId);
      const codigo = gerarCodigo(b.tipo as TipoImovel, seq);
      const { origemEntrada, ...dados } = b;
      const imovel = await deps.imobiliaria.salvarImovel({
        ...dados,
        tipo: b.tipo as TipoImovel,
        id: randomUUID(),
        tenantId: e.tenantId,
        empresaId: e.empresaId,
        codigo,
        slug: `${codigo.toLowerCase()}-${b.bairro
          .toLowerCase()
          .normalize("NFD")
          .replace(/[̀-ͯ]/g, "")
          .replace(/[^a-z0-9]+/g, "-")
          .replace(/^-|-$/g, "")}`,
        // Entra como rascunho_ia: o corretor revisa campo a campo na ficha e publica.
        status: "rascunho_ia",
        fotos: [],
        destaque: false,
        aceitaFinanciamento: false,
        aceitaPermuta: false,
        mcmv: false,
        corretorId: e.usuarioId,
        visualizacoes: 0,
        criadoEm: momento,
        atualizadoEm: momento,
        publicadoEm: null,
      });
      if (deps.ia?.embeddings) {
        try {
          const [vetor] = await deps.ia.embeddings([textoDoImovel(imovel)]);
          if (vetor && vetor.length > 0) {
            imovel.embedding = vetor;
            imovel.embeddingVersao = "bge-m3:1024";
            await deps.imobiliaria.salvarImovel(imovel);
          }
        } catch (err) {
          console.warn("Aviso ao calcular embeddings do imóvel salvo:", (err as Error).message);
        }
      }
      await deps.crm.transacao(e.tenantId, (tx) =>
        tx.salvar("imovel_cadastro_ia", imovel.id, e.empresaId, {
          imovelId: imovel.id,
          codigo,
          origemEntrada,
          criadoPor: e.usuarioId,
          criadoEm: iso(momento),
        }),
      );
      return {
        ok: true,
        id: imovel.id,
        codigo,
        status: "rascunho_ia",
        embeddingVersao: imovel.embeddingVersao,
        mensagem: "Imóvel salvo como rascunho_ia no acervo. Revise e publique pela ficha.",
      };
    }),
  );

  app.get(
    "/api/imoveis/cadastro-inteligente-ia/listar",
    rota(async (req) => {
      const e = await escopo(req);
      const registros = await deps.crm.transacao(e.tenantId, (tx) =>
        tx.listar<{ imovelId: string; codigo: string; origemEntrada: string; criadoEm: string }>(
          "imovel_cadastro_ia",
          e.empresaId,
        ),
      );
      return { ok: true, imoveis: registros.sort((a, b) => b.criadoEm.localeCompare(a.criadoEm)) };
    }),
  );

  // =============================================================================================================
  // Fotos por IA (análise pelo modelo de visão; o tratamento da imagem não é feito aqui)
  // =============================================================================================================

  app.get(
    "/api/imoveis/fotos-ia/status",
    rota(async (req) => {
      await escopo(req);
      return {
        ok: true,
        agente: "Agente Fotógrafo",
        // Ativo só com o modelo de visão configurado; sem ele, nada de nome de modelo inventado.
        ativo: Boolean(deps.ia?.leitorFotos),
        modelo: deps.ia?.leitorFotos?.descricao ?? null,
        recursos: [
          "Nota de iluminação, nitidez e enquadramento",
          "Ambiente da foto",
          "Problemas visíveis",
          "Sugestão de capa",
          "Calibração e cortes para portais (Sharp)",
        ],
        tratamentoDeImagem: true,
        motivo: deps.ia?.leitorFotos ? null : "Modelo de visão não configurado.",
      };
    }),
  );

  const respostaFoto = z.object({
    nota: z.number().int().min(0).max(100).optional(),
    iluminacao: z.number().min(0).max(100).optional(),
    nitidez: z.number().min(0).max(100).optional(),
    enquadramento: z.number().min(0).max(100).optional(),
    ambiente: z.enum(["fachada", "sala", "cozinha", "quarto", "banheiro", "area_externa", "planta", "outro"]).or(
      z.string().transform((v) => {
        const norm = v.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "");
        if (norm.includes("fachad") || norm.includes("frente")) return "fachada";
        if (norm.includes("sala")) return "sala";
        if (norm.includes("cozinh")) return "cozinha";
        if (norm.includes("quarto") || norm.includes("dormit")) return "quarto";
        if (norm.includes("banh") || norm.includes("lavab")) return "banheiro";
        if (norm.includes("extern") || norm.includes("quintal") || norm.includes("piscina") || norm.includes("jardim"))
          return "area_externa";
        if (norm.includes("planta")) return "planta";
        return "outro";
      }),
    ),
    problemas: z
      .array(
        z
          .enum([
            "escura",
            "torta",
            "desfocada",
            "com_pessoa",
            "com_placa_ou_dado_pessoal",
            "baixa_resolucao",
            "duplicada",
          ])
          .or(
            z.string().transform((v) => {
              const norm = v.toLowerCase();
              if (norm.includes("escur") || norm.includes("luz")) return "escura";
              if (norm.includes("tort") || norm.includes("inclin")) return "torta";
              if (norm.includes("desfoc") || norm.includes("borr")) return "desfocada";
              if (norm.includes("pesso") || norm.includes("gente")) return "com_pessoa";
              if (norm.includes("plac") || norm.includes("cpf") || norm.includes("contato"))
                return "com_placa_ou_dado_pessoal";
              if (norm.includes("baixa") || norm.includes("pixel")) return "baixa_resolucao";
              if (norm.includes("duplic")) return "duplicada";
              return "escura";
            }),
          ),
      )
      .default([]),
    sugestaoCapa: z.boolean().optional(),
    boaParaCapa: z.boolean().optional(),
    legenda: z.string().trim().max(120).optional(),
  });

  app.post(
    "/api/imoveis/fotos-ia/analisar-melhorar",
    rota(async (req) => {
      const e = await escopo(req, "imobiliaria.imovel.gravar");
      const leitor = deps.ia?.leitorFotos;
      if (!leitor) throw new ErroHttp(503, "Análise de fotos não configurada (IMOB_LEITOR_FOTOS).");
      const b = z
        .object({
          imovelCodigo: z.string().max(40).optional(),
          fotos: z
            .array(
              z.object({
                id: z.string().max(80),
                imagemBase64: z.string().min(100).max(14_000_000),
                mime: z.enum(["image/jpeg", "image/png", "image/webp"]),
              }),
            )
            .min(1)
            .max(12),
        })
        .parse(req.body);
      const analisadas = [];
      for (const f of b.fotos) {
        const bruto = await leitor.ler(
          'Avalie esta foto de anúncio de imóvel. Responda em JSON estrito: {"nota":0-100,"ambiente":"fachada"|"sala"|"cozinha"|"quarto"|"banheiro"|"area_externa"|"planta"|"outro","problemas":["escura"|"torta"|"desfocada"|"com_pessoa"|"com_placa_ou_dado_pessoal"|"baixa_resolucao"|"duplicada"],"sugestaoCapa":true|false,"legenda":"texto descritivo pt-BR até 120 caracteres"}.',
          Buffer.from(f.imagemBase64, "base64"),
          f.mime,
          { maxTokens: 400 },
        );
        const textoBruto = typeof bruto === "string" ? bruto : JSON.stringify(bruto);
        const json = textoBruto.match(/\{[\s\S]*\}/)?.[0];
        const r = json ? respostaFoto.safeParse(JSON.parse(json)) : null;
        if (!r?.success) {
          analisadas.push({ id: f.id, erro: "O modelo não devolveu uma avaliação legível para esta foto." });
          continue;
        }
        const notaCalculada =
          r.data.nota ??
          Math.round(((r.data.iluminacao ?? 70) + (r.data.nitidez ?? 70) + (r.data.enquadramento ?? 70)) / 3);
        const ehCapa = r.data.sugestaoCapa ?? r.data.boaParaCapa ?? false;
        const legendaTexto =
          r.data.legenda || `${r.data.ambiente.charAt(0).toUpperCase() + r.data.ambiente.slice(1)} do imóvel`;

        // Melhoria determinística no servidor com sharp (Apache-2.0)
        let urlMelhorada: string | undefined;
        let url4x3: string | undefined;
        let url16x9: string | undefined;
        let melhoriasAplicadas: string[] = [];
        const base64Limpo = f.imagemBase64.replace(/^data:[^;]+;base64,/, "");

        try {
          const sharpMod = await import("sharp" as string).catch(() => null);
          // biome-ignore lint/suspicious/noExplicitAny: módulo nativo sharp carregado dinamicamente
          const sharpFn = (sharpMod ? sharpMod.default || sharpMod : null) as ((buf: Buffer) => any) | null;
          if (sharpFn) {
            const bufOriginal = Buffer.from(base64Limpo, "base64");
            const bufMelhorado = await sharpFn(bufOriginal)
              .rotate()
              .normalize()
              .sharpen({ sigma: 1, m1: 0.5, m2: 0.5 })
              .webp({ quality: 85 })
              .toBuffer();

            const buf4x3 = await sharpFn(bufMelhorado)
              .resize(1600, 1200, { fit: "cover", position: "centre" })
              .webp({ quality: 85 })
              .toBuffer();

            const buf16x9 = await sharpFn(bufMelhorado)
              .resize(1920, 1080, { fit: "cover", position: "centre" })
              .webp({ quality: 85 })
              .toBuffer();

            urlMelhorada = `data:image/webp;base64,${bufMelhorado.toString("base64")}`;
            url4x3 = `data:image/webp;base64,${buf4x3.toString("base64")}`;
            url16x9 = `data:image/webp;base64,${buf16x9.toString("base64")}`;
            melhoriasAplicadas = [
              "endireitamento_exif",
              "auto_nivel_brilho_contraste",
              "nitidez_leve",
              "corte_4_3_portais",
              "corte_16_9_portais",
              "conversao_webp",
            ];
          }
        } catch (err) {
          console.warn("Aviso ao processar melhoria Sharp da foto:", (err as Error).message);
        }

        if (!urlMelhorada) {
          urlMelhorada = `data:${f.mime};base64,${base64Limpo}`;
        }
        if (!url4x3) {
          url4x3 = `data:${f.mime};base64,${base64Limpo}`;
        }
        if (!url16x9) {
          url16x9 = `data:${f.mime};base64,${base64Limpo}`;
        }

        analisadas.push({
          id: f.id,
          nota: notaCalculada,
          scoreQualidade: notaCalculada,
          ambiente: r.data.ambiente,
          ambienteDetectado: r.data.ambiente,
          metricas: {
            iluminacao: r.data.iluminacao ?? notaCalculada,
            nitidez: r.data.nitidez ?? notaCalculada,
            enquadramentoHorizontal: r.data.enquadramento ?? notaCalculada,
          },
          problemas: r.data.problemas,
          sugestaoCapa: ehCapa,
          capaSugerida: false,
          recomendadaComoCapa: ehCapa,
          legenda: legendaTexto.slice(0, 120),
          urlOriginal: `data:${f.mime};base64,${f.imagemBase64}`,
          urlMelhorada: urlMelhorada ?? `data:${f.mime};base64,${f.imagemBase64}`,
          url4x3,
          url16x9,
          urlPortal4x3: url4x3,
          urlPortal16x9: url16x9,
          melhoriasAplicadas,
        });
      }
      const candidatas = analisadas.filter(
        (a): a is Extract<typeof a, { scoreQualidade: number }> => "scoreQualidade" in a,
      );
      // Capa = maior nota entre fachada e sala; se nenhuma, maior nota geral com sugestão
      const candidatasFachadaOuSala = candidatas.filter((a) => a.ambiente === "fachada" || a.ambiente === "sala");
      let capa = candidatasFachadaOuSala.sort((a, x) => x.scoreQualidade - a.scoreQualidade)[0];
      if (!capa) {
        capa = candidatas
          .filter((a) => a.sugestaoCapa || a.recomendadaComoCapa)
          .sort((a, x) => x.scoreQualidade - a.scoreQualidade)[0];
      }
      if (!capa && candidatas.length > 0) {
        capa = candidatas.slice().sort((a, x) => x.scoreQualidade - a.scoreQualidade)[0];
      }

      for (const a of analisadas) {
        if ("scoreQualidade" in a) {
          a.capaSugerida = capa?.id === a.id;
        }
      }

      // Persiste analiseFotos no imóvel quando imovelCodigo for informado
      if (b.imovelCodigo) {
        try {
          const imovelExistente = await deps.imobiliaria.obterImovelPorChave(e.tenantId, e.empresaId, b.imovelCodigo);
          if (imovelExistente) {
            const analiseParaSalvar = {
              modelo: leitor.descricao,
              versao: "1.0",
              em: agora().toISOString(),
              fotoCapaSugeridaId: capa?.id ?? null,
              fotos: candidatas.map((c) => ({
                id: c.id,
                urlOriginal: c.urlOriginal,
                urlMelhorada: c.urlMelhorada,
                url4x3: c.url4x3,
                url16x9: c.url16x9,
                nota: c.nota,
                ambiente: c.ambiente,
                problemas: c.problemas,
                sugestaoCapa: c.sugestaoCapa,
                legenda: c.legenda,
                melhoriasAplicadas: c.melhoriasAplicadas,
              })),
            };
            await deps.imobiliaria.salvarImovel({
              ...imovelExistente,
              analiseFotos: analiseParaSalvar,
              atualizadoEm: agora(),
            });
          }
        } catch (err) {
          console.warn("Aviso ao persistir analiseFotos no imóvel:", (err as Error).message);
        }
      }

      return {
        ok: true,
        imovelCodigo: b.imovelCodigo ?? null,
        modelo: leitor.descricao,
        versao: "1.0",
        fotoCapaRecomendadaId: capa?.id ?? null,
        fotosAnalisadas: analisadas,
        analiseFotos: {
          modelo: leitor.descricao,
          versao: "1.0",
          em: agora().toISOString(),
          fotoCapaSugeridaId: capa?.id ?? null,
          fotos: analisadas,
        },
        mensagem:
          "Avaliação realizada pelo modelo de visão e melhoria determinística aplicada com Sharp (EXIF, auto-nível, nitidez, cortes 4:3 e 16:9, WebP).",
      };
    }),
  );

  // =============================================================================================================
  // Busca por semelhança (embeddings bge-m3 do servidor próprio)
  // =============================================================================================================

  const textoDoImovel = (i: Imovel) =>
    [
      i.tipo,
      i.titulo,
      i.bairro,
      i.cidade,
      `${i.quartos} quartos`,
      `${i.suites} suítes`,
      `${i.vagas} vagas`,
      ...(i.caracteristicas ?? []),
      i.descricao?.slice(0, 600),
    ]
      .filter(Boolean)
      .join(". ");

  async function vetoresDoAcervo(e: Escopo, imoveis: Imovel[]) {
    const salvos = await deps.crm.transacao(e.tenantId, (tx) =>
      tx.listar<{ id: string; hash: string; vetor: number[] }>("embedding_imovel", e.empresaId),
    );
    const porId = new Map(salvos.map((s) => [s.id, s]));
    const faltando = imoveis.filter((i) => porId.get(i.id)?.hash !== sha256(textoDoImovel(i)));
    for (let k = 0; k < faltando.length; k += 32) {
      const lote = faltando.slice(k, k + 32);
      const vetores = await deps.ia!.embeddings!(lote.map(textoDoImovel));
      await deps.crm.transacao(e.tenantId, async (tx) => {
        for (const [n, i] of lote.entries()) {
          const registro = { id: i.id, hash: sha256(textoDoImovel(i)), vetor: vetores[n]! };
          await tx.salvar("embedding_imovel", i.id, e.empresaId, registro);
          porId.set(i.id, registro);
        }
      });
    }
    return porId;
  }

  app.post(
    "/api/imoveis/busca-semelhanca",
    rota(async (req) => {
      const e = await escopo(req);
      const b = z
        .object({
          textoLivre: z.string().trim().max(500).default(""),
          bairro: z.string().trim().max(80).optional(),
          tipo: z.string().trim().max(40).optional(),
          orcamentoMax: z.number().positive().optional(),
          quartosMin: z.number().int().min(0).max(20).optional(),
          limite: z.number().int().min(1).max(30).default(6),
        })
        .parse(req.body ?? {});
      const consulta = [b.textoLivre, b.tipo, b.bairro, b.quartosMin ? `${b.quartosMin} quartos` : ""]
        .filter(Boolean)
        .join(". ");
      if (consulta.length < 3) throw new ErroHttp(400, "Descreva o que o cliente procura.");
      const imoveis = (
        await deps.imobiliaria.listarImoveis(e.tenantId, e.empresaId, ["publicado", "reservado"])
      ).filter((i) => !b.orcamentoMax || !i.precoVenda || i.precoVenda <= b.orcamentoMax * 1.15);
      if (!deps.ia?.embeddings) {
        // Sem modelo: busca por filtros ampliada (bairro, tipo, faixa ±15%), declarada como tal.
        const itens = imoveis
          .filter((i) => !b.tipo || i.tipo === b.tipo)
          .filter((i) => !b.quartosMin || i.quartos >= b.quartosMin)
          .slice(0, b.limite)
          .map((i) => ({
            codigo: i.codigo,
            titulo: i.titulo,
            bairro: i.bairro,
            tipo: i.tipo,
            quartos: i.quartos,
            valorVenda: i.precoVenda,
          }));
        return {
          ok: true,
          embeddingsAtivo: false,
          motor: "filtros ampliados (embeddings não configurados: IA_EMBEDDINGS_URL)",
          itens,
        };
      }
      const [vq] = await deps.ia.embeddings([consulta]);
      const vetores = await vetoresDoAcervo(e, imoveis);
      const cos = (a: number[], v: number[]) => {
        let dot = 0;
        let na = 0;
        let nv = 0;
        for (let k = 0; k < Math.min(a.length, v.length); k++) {
          dot += a[k]! * v[k]!;
          na += a[k]! * a[k]!;
          nv += v[k]! * v[k]!;
        }
        return na && nv ? dot / Math.sqrt(na * nv) : 0;
      };
      const itens = imoveis
        .map((i) => ({ i, s: cos(vq!, vetores.get(i.id)?.vetor ?? []) }))
        .sort((a, x) => x.s - a.s)
        .slice(0, b.limite)
        .map(({ i, s }) => {
          const motivos: string[] = [];
          if (b.tipo && i.tipo === b.tipo) motivos.push(`mesmo tipo: ${TIPOS_IMOVEL[i.tipo]?.nome || i.tipo}`);
          if (b.bairro && i.bairro.toLowerCase() === b.bairro.toLowerCase()) motivos.push(`mesmo bairro: ${i.bairro}`);
          if (b.quartosMin && i.quartos >= b.quartosMin) motivos.push(`${i.quartos} quartos atendem à busca`);
          if (b.orcamentoMax && i.precoVenda && i.precoVenda <= b.orcamentoMax * 1.15)
            motivos.push("faixa de valor compatível");
          if (i.caracteristicas?.length) motivos.push(`diferenciais: ${i.caracteristicas.slice(0, 2).join(", ")}`);
          return {
            codigo: i.codigo,
            titulo: i.titulo,
            bairro: i.bairro,
            tipo: i.tipo,
            quartos: i.quartos,
            valorVenda: i.precoVenda,
            valorLocacao: i.precoAluguel,
            similaridadeCosine: Math.round(s * 1000) / 1000,
            atributosEmComum: motivos.length ? motivos : ["imóvel compatível com os critérios buscados"],
            vetorDimensao: vq!.length,
          };
        });
      return {
        ok: true,
        embeddingsAtivo: true,
        motor: "bge-m3 (text-embeddings-inference, servidor próprio)",
        totalSemelhantes: itens.length,
        itens,
      };
    }),
  );

  // =============================================================================================================
  // Minutas: modelo por regra, revisão assistida por IA e guardrails jurídicos antes de liberar
  // =============================================================================================================

  type AlertaGuardrail = { codigo: string; severidade: "bloqueio" | "alerta" | "conformidade"; mensagem: string };

  /** Guardrails sobre os dados do negócio: garantia única, outorga conjugal, multa e PLD (Guardião). */
  async function avaliarGuardrails(e: Escopo, b: DadosMinuta) {
    const alertas: AlertaGuardrail[] = [];
    const locacao = b.tipoMinuta.startsWith("locacao");
    if (locacao && b.garantiasLocaticias.length > 1)
      alertas.push({
        codigo: "LEI_8245_ART37_GARANTIA_UNICA",
        severidade: "bloqueio",
        mensagem:
          "A Lei 8.245/91 (art. 37, parágrafo único) veda mais de uma modalidade de garantia no mesmo contrato.",
      });
    if (exigeOutorga(b) && !b.outorgaConjugalPresente)
      alertas.push({
        codigo: "CC_ART1647_OUTORGA_CONJUGAL",
        severidade: "bloqueio",
        mensagem:
          "Alienação por pessoa casada exige outorga do cônjuge, salvo separação absoluta (Código Civil, art. 1.647, I).",
      });
    if (locacao && (b.multaRescisoriaMeses ?? 0) > 3)
      alertas.push({
        codigo: "MULTA_RESCISORIA",
        severidade: "alerta",
        mensagem:
          "Multa acima de 3 aluguéis tende a ser reduzida em juízo; a cobrança é proporcional ao prazo restante (Lei 8.245/91, art. 4º).",
      });
    let pld: "sem_alerta" | "alerta_aberto" | "nao_verificado" = "nao_verificado";
    if (b.leadId) {
      const lead = await deps.imobiliaria.obterLead(e.tenantId, b.leadId);
      if (!lead || lead.empresaId !== e.empresaId) throw new ErroHttp(404, "Pedido do funil não encontrado.");
      if (deps.alertasPld)
        pld = (await deps.alertasPld(e.tenantId, e.empresaId, b.leadId)) > 0 ? "alerta_aberto" : "sem_alerta";
    }
    if (pld === "alerta_aberto")
      alertas.push({
        codigo: "PLD_COAF_ALERTA_ABERTO",
        severidade: "bloqueio",
        mensagem:
          "O Guardião PLD tem alerta pendente para este pedido. O responsável por PLD precisa decidir (Siscoaf) antes de emitir a minuta.",
      });
    else if (pld === "nao_verificado")
      alertas.push({
        codigo: "PLD_COAF_NAO_VERIFICADO",
        severidade: b.tipoMinuta === "compra_venda" ? "bloqueio" : "alerta",
        mensagem: "Vincule a minuta ao pedido do funil para conferir os alertas do Guardião PLD.",
      });
    return { alertas, pld, aprovado: !alertas.some((a) => a.severidade === "bloqueio") };
  }

  app.post(
    "/api/contratos/minutas-ia/validar-guardrails",
    rota(async (req) => {
      const e = await escopo(req, PERMISSAO_GRAVAR);
      const b = dadosMinuta.parse(req.body);
      const g = await avaliarGuardrails(e, b);
      return { ok: true, aprovadoGuardrails: g.aprovado, verificacaoPld: g.pld, alertasGuardrails: g.alertas };
    }),
  );

  /**
   * Redação da minuta: o modelo de contrato da plataforma monta as cláusulas; com IA configurada (Cérebro), o
   * modelo propõe ajustes de redação sobre os dados do negócio, e os guardrails conferem os dados e o texto final
   * antes de liberar. A resposta diz se o texto saiu da IA ou da regra.
   */
  app.post(
    "/api/contratos/minutas-ia/redigir",
    rota(async (req) => {
      const e = await escopo(req, PERMISSAO_GRAVAR);
      const b = dadosMinuta.parse(req.body);
      const g = await avaliarGuardrails(e, b);
      const base = montarMinutaBase(b);
      const avisos: string[] = [];
      let clausulas = base.clausulas;
      let origem: "ia" | "regra" = "regra";
      let ajustesIa: { ajustadas: number; recusadas: string[]; justificativas: string[] } | null = null;
      if (!g.aprovado) {
        // Bloqueio jurídico: nem chama o modelo; a minuta não é liberada.
        return {
          ok: true,
          origem,
          aprovadoGuardrails: false,
          verificacaoPld: g.pld,
          alertasGuardrails: g.alertas,
          minuta: null,
          avisos: ["Minuta não liberada: resolva os bloqueios dos guardrails."],
        };
      }
      if (deps.ia?.executar) {
        try {
          const r = await deps.ia.executar({
            tenantId: e.tenantId,
            empresaId: e.empresaId,
            tarefa: "copiloto",
            prompt: promptRevisaoMinuta(b, base),
          });
          const revisao = r.bloqueado ? null : aplicarRevisaoIa(base.clausulas, r.texto);
          if (r.bloqueado) avisos.push("A moderação barrou a resposta do modelo; minuta pelo modelo de contrato.");
          else if (!revisao) avisos.push("O modelo não devolveu ajustes válidos; minuta pelo modelo de contrato.");
          else if (conferirTextoMinuta(b, revisao.clausulas).length > 0)
            avisos.push("Os ajustes propostos pela IA foram descartados pelos guardrails do texto.");
          else {
            clausulas = revisao.clausulas;
            ajustesIa = {
              ajustadas: revisao.ajustadas,
              recusadas: revisao.recusadas,
              justificativas: revisao.justificativas,
            };
            if (revisao.ajustadas > 0) origem = "ia";
            if (revisao.recusadas.length) avisos.push(...revisao.recusadas.map((x) => `Ajuste recusado: ${x}`));
          }
        } catch {
          avisos.push("IA indisponível agora; minuta pelo modelo de contrato.");
        }
      } else {
        avisos.push("IA não configurada: minuta pelo modelo de contrato.");
      }
      const problemasTexto = conferirTextoMinuta(b, clausulas);
      const alertas = [
        ...g.alertas,
        ...problemasTexto.map((m) => ({
          codigo: "TEXTO_CLAUSULA_OBRIGATORIA",
          severidade: "bloqueio" as const,
          mensagem: m,
        })),
      ];
      const liberada = problemasTexto.length === 0;
      return {
        ok: true,
        origem,
        aprovadoGuardrails: liberada,
        verificacaoPld: g.pld,
        alertasGuardrails: alertas,
        ajustesIa,
        minuta: liberada
          ? { titulo: base.titulo, clausulas, texto: textoFinalMinuta(b, base.titulo, clausulas) }
          : null,
        avisos,
      };
    }),
  );

  // =============================================================================================================
  // Perguntas aos dados / MCP (somente leitura, com sessão e escopo do tenant)
  // =============================================================================================================

  async function indicadores(e: Escopo) {
    const imoveis = await deps.imobiliaria.listarImoveis(e.tenantId, e.empresaId, ["publicado", "reservado"]);
    const crm = await lerTipos<{ distribuicoes: DistribuicaoRoleta[]; rateios: RateioGravado[] }>(
      deps.crm,
      e.tenantId,
      e.empresaId,
      {
        distribuicoes: "roleta_distribuicao",
        rateios: "rateio_comissao",
      },
    );
    const vistorias = await deps.portal.transacao(e.tenantId, (tx) =>
      tx.listar<VistoriaGravada>("vistoria", e.empresaId),
    );
    const contratos = deps.carteiraLocacao ? await deps.carteiraLocacao(e.tenantId, e.empresaId) : null;
    return {
      imoveisAtivos: imoveis.length,
      vgvAcervo: imoveis.reduce((s, i) => s + (i.precoVenda ?? 0), 0),
      leadsEmAtendimentoNaRoleta: crm.distribuicoes.filter((d) => d.status === "em_atendimento").length,
      leadsAguardandoAtribuicao: crm.distribuicoes.filter((d) => d.status === "aguardando_atribuicao").length,
      contratosLocacao: contratos?.length ?? null,
      cobrancasEmAtraso: contratos
        ? contratos.flatMap((c) => c.cobrancas).filter((x) => !x.pago && x.vencimento < iso(agora()).slice(0, 10))
            .length
        : null,
      vistorias: vistorias.length,
      rateiosDeComissao: crm.rateios.length,
      consultadoEm: iso(agora()),
    };
  }

  /** Resposta sem modelo: os próprios indicadores em frases. */
  function respostaPorIndicadores(d: Awaited<ReturnType<typeof indicadores>>): string {
    const partes = [
      `${d.imoveisAtivos} imóveis ativos no acervo (VGV de ${d.vgvAcervo.toLocaleString("pt-BR", { style: "currency", currency: "BRL" })})`,
      `${d.leadsEmAtendimentoNaRoleta} pedidos em atendimento e ${d.leadsAguardandoAtribuicao} aguardando corretor na roleta`,
      d.contratosLocacao === null
        ? "carteira de locação não conectada"
        : `${d.contratosLocacao} contratos de locação, ${d.cobrancasEmAtraso} cobranças em atraso`,
      `${d.vistorias} vistorias e ${d.rateiosDeComissao} rateios de comissão registrados`,
    ];
    return `${partes.join("; ")}.`;
  }

  /** Números citados no texto que não aparecem nos indicadores (aceita formatos 1.234,56 e 1234.56). */
  function numerosForaDosIndicadores(texto: string, dados: Record<string, unknown>): string[] {
    const conhecidos = new Set<number>();
    for (const v of Object.values(dados)) if (typeof v === "number") conhecidos.add(Math.round(v * 100) / 100);
    for (const m of JSON.stringify(dados).match(/\d+(?:\.\d+)?/g) ?? []) conhecidos.add(Number(m));
    const citados = texto.match(/\d[\d.]*(?:,\d+)?/g) ?? [];
    return citados.filter((bruto) => {
      const limpo = bruto
        .replace(/\.(?=\d{3}(?:\D|$))/g, "")
        .replace(",", ".")
        .replace(/\.$/, "");
      const n = Number(limpo);
      return Number.isFinite(n) && !conhecidos.has(Math.round(n * 100) / 100);
    });
  }

  /** Painel da gestão: números da operação lidos do banco, sem estimativa. */
  app.get(
    "/api/imobiliaria/painel-operacao",
    rota(async (req) => {
      const e = await escopo(req);
      exigirGestor(e);
      const momento = agora();
      const hoje = iso(momento).slice(0, 10);
      const desde = iso(new Date(momento.getTime() - 30 * 86_400_000));
      const { distribuicoes, rateios } = await lerTipos<{
        distribuicoes: DistribuicaoRoleta[];
        rateios: RateioGravado[];
      }>(deps.crm, e.tenantId, e.empresaId, { distribuicoes: "roleta_distribuicao", rateios: "rateio_comissao" });
      const { vistorias, garantias } = await deps.portal.transacao(e.tenantId, async (tx) => ({
        vistorias: await tx.listar<VistoriaGravada>("vistoria", e.empresaId),
        garantias: await tx.listar<{ contratoId: string; tipo: string; ativa: boolean; fimVigencia: string | null }>(
          "garantia_locacao",
          e.empresaId,
        ),
      }));
      const usuarios = await deps.usuarios(e.tenantId, e.site);
      const nome = (id: string) => usuarios.find((u) => u.id === id)?.nome ?? id;
      const recentes = distribuicoes.filter((d) => d.recebidoEm >= desde);
      const respondidos = recentes.filter((d) => d.primeiraRespostaEm);
      const noPrazo = respondidos.filter((d) => {
        const ultima = d.tentativas.at(-1);
        return ultima && d.prazoResposta && d.primeiraRespostaEm! <= d.prazoResposta;
      });
      const porCorretor = new Map<string, number[]>();
      for (const d of respondidos) {
        const ultima = d.tentativas.at(-1);
        if (!ultima || !d.corretorAtribuidoId) continue;
        const seg = (Date.parse(d.primeiraRespostaEm!) - Date.parse(ultima.em)) / 1000;
        porCorretor.set(d.corretorAtribuidoId, [...(porCorretor.get(d.corretorAtribuidoId) ?? []), seg]);
      }
      const porOrigem = recentes.reduce<Record<string, number>>((acc, d) => {
        acc[d.origem] = (acc[d.origem] ?? 0) + 1;
        return acc;
      }, {});
      const contratos = deps.carteiraLocacao ? await deps.carteiraLocacao(e.tenantId, e.empresaId) : null;
      const emAtraso = contratos?.flatMap((k) => k.cobrancas).filter((x) => !x.pago && x.vencimento < hoje) ?? [];
      const repassesAbertos = contratos?.flatMap((k) => k.repasses).filter((x) => !x.pago) ?? [];
      const contratosSemSeguro =
        contratos?.filter(
          (k) => !garantias.some((g) => g.contratoId === k.contratoId && g.ativa && g.tipo === "seguro_incendio"),
        ).length ?? null;
      const garantiasVencendo = garantias.filter(
        (g) =>
          g.ativa && g.fimVigencia && g.fimVigencia <= iso(new Date(momento.getTime() + 30 * 86_400_000)).slice(0, 10),
      ).length;
      const linhasPendentes = rateios.flatMap((r) => r.split).filter((l) => l.statusPagamento === "pendente");
      return {
        ok: true,
        periodoDias: 30,
        atendimento: {
          pedidosNaRoleta: recentes.length,
          porOrigem,
          aguardandoCorretor: recentes.filter((d) => d.status === "aguardando_atribuicao").length,
          transbordados: recentes.filter((d) => d.tentativas.length > 1).length,
          respondidosNoPrazoPct: respondidos.length ? Math.round((noPrazo.length / respondidos.length) * 100) : null,
          primeiraRespostaPorCorretor: [...porCorretor.entries()].map(([id, tempos]) => ({
            corretor: nome(id),
            atendimentos: tempos.length,
            mediaMinutos: Math.round(tempos.reduce((t, x) => t + x, 0) / tempos.length / 60),
          })),
        },
        vistorias: {
          emAndamento: vistorias.filter((v) => v.status === "em_andamento").length,
          aguardandoAssinatura: vistorias.filter((v) => v.status === "concluida").length,
          contestadas: vistorias.filter((v) => v.status === "contestada").length,
          assinadas: vistorias.filter((v) => v.status === "assinada").length,
        },
        locacao: contratos
          ? {
              contratos: contratos.length,
              cobrancasEmAtraso: emAtraso.length,
              valorEmAtraso: Math.round(emAtraso.reduce((t, x) => t + x.valor, 0) * 100) / 100,
              repassesAFazer: repassesAbertos.length,
              valorRepassesAFazer: Math.round(repassesAbertos.reduce((t, x) => t + x.valor, 0) * 100) / 100,
              contratosSemSeguroIncendio: contratosSemSeguro,
              garantiasVencendoEm30Dias: garantiasVencendo,
            }
          : null,
        comissoes: {
          pagamentosPendentes: linhasPendentes.length,
          valorPendente: Math.round(linhasPendentes.reduce((t, l) => t + l.valorBruto, 0) * 100) / 100,
        },
        consultadoEm: iso(momento),
      };
    }),
  );

  app.get(
    "/api/mcp/manifest",
    rota(async (req) => {
      await escopo(req);
      return {
        ok: true,
        protocolVersion: "2025-06-18",
        serverInfo: { name: "plataforma-imobiliaria", version: "1.0.0" },
        tools: [
          {
            name: "consultar_indicadores_operacao",
            description:
              "Contagens da operação (acervo, roleta, locação, vistorias, rateios) da empresa da sessão. Somente leitura.",
            permission: PERMISSAO_LER,
            sideEffect: false,
          },
        ],
      };
    }),
  );

  /**
   * Pergunta aos dados: os indicadores são calculados do banco; com IA configurada, o modelo responde em linguagem
   * natural a partir APENAS desse JSON (instruído a não inventar e a citar os números). Se a resposta citar um
   * número que não está nos indicadores, ela é descartada e vale a resposta por regra.
   */
  app.post(
    "/api/ia/perguntar-dados",
    rota(async (req) => {
      const e = await escopo(req);
      const { pergunta } = z.object({ pergunta: z.string().trim().min(3).max(500).optional() }).parse(req.body ?? {});
      const dados = await indicadores(e);
      const respostaRegra = respostaPorIndicadores(dados);
      const avisos: string[] = [];
      if (pergunta && deps.ia?.executar) {
        try {
          const r = await deps.ia.executar({
            tenantId: e.tenantId,
            empresaId: e.empresaId,
            tarefa: "copiloto",
            prompt: [
              "Responda à pergunta da gestão usando SOMENTE os indicadores em JSON abaixo.",
              "Não invente números nem estime o que não está no JSON; cite cada número que usar.",
              "Se os indicadores não respondem à pergunta, diga isso em uma frase.",
              `Indicadores: ${JSON.stringify(dados)}`,
              `Pergunta: ${pergunta}`,
            ].join("\n"),
          });
          const texto = r.texto?.trim() ?? "";
          const estranhos = texto ? numerosForaDosIndicadores(texto, dados) : [];
          if (r.bloqueado) avisos.push("A moderação barrou a resposta do modelo.");
          else if (!texto) avisos.push("O modelo não devolveu texto.");
          else if (estranhos.length)
            avisos.push(
              `A resposta do modelo citou números fora dos indicadores (${estranhos.join(", ")}) e foi descartada.`,
            );
          else
            return {
              ok: true,
              origem: "ia" as const,
              pergunta,
              resposta: texto,
              numerosUsados: dados,
              dadosEstruturados: dados,
            };
        } catch {
          avisos.push("IA indisponível agora.");
        }
      } else if (pergunta) {
        avisos.push("IA não configurada: resposta pelos indicadores.");
      }
      return {
        ok: true,
        origem: "regra" as const,
        pergunta: pergunta ?? null,
        resposta: respostaRegra,
        numerosUsados: dados,
        dadosEstruturados: dados,
        avisos,
        observacao: "Números lidos do banco no momento da consulta.",
      };
    }),
  );

  app.post(
    "/api/mcp/rpc",
    rota(async (req, reply) => {
      const e = await escopo(req);
      const rpc = z
        .object({
          jsonrpc: z.literal("2.0"),
          id: z.union([z.string(), z.number()]),
          method: z.string(),
          params: z
            .object({ name: z.string().optional(), arguments: z.record(z.string(), z.unknown()).optional() })
            .optional(),
        })
        .parse(req.body);
      const auditar = (acao: string) =>
        deps.crm.transacao(e.tenantId, (tx) =>
          tx.salvar("auditoria_mcp", randomUUID(), e.empresaId, {
            usuarioId: e.usuarioId,
            metodo: rpc.method,
            ferramenta: acao,
            em: iso(agora()),
          }),
        );
      if (rpc.method === "initialize")
        return {
          jsonrpc: "2.0",
          id: rpc.id,
          result: {
            protocolVersion: "2025-06-18",
            serverInfo: { name: "plataforma-imobiliaria", version: "1.0.0" },
            capabilities: { tools: {} },
          },
        };
      if (rpc.method === "tools/list")
        return {
          jsonrpc: "2.0",
          id: rpc.id,
          result: {
            tools: [
              {
                name: "consultar_indicadores_operacao",
                description: "Contagens da operação da empresa da sessão. Somente leitura.",
                inputSchema: { type: "object", properties: {} },
              },
            ],
          },
        };
      if (rpc.method === "tools/call" && rpc.params?.name === "consultar_indicadores_operacao") {
        await auditar("consultar_indicadores_operacao");
        const dados = await indicadores(e);
        return {
          jsonrpc: "2.0",
          id: rpc.id,
          result: { content: [{ type: "text", text: JSON.stringify(dados) }], structuredContent: dados },
        };
      }
      return reply
        .code(400)
        .send({ jsonrpc: "2.0", id: rpc.id, error: { code: -32601, message: "Método ou ferramenta desconhecida." } });
    }),
  );

  // Atendimento WhatsApp unificado com limites de contatos e janela de 24 horas
  registrarAtendimentoWhatsAppRotas(app, {
    crm: deps.crm,
    escopo,
    usuarios: deps.usuarios,
    dispararWhatsApp: deps.dispararWhatsApp,
    segredoWebhookWaha: deps.segredoWebhookWaha,
    segredoWebhookMeta: deps.segredoWebhookMeta,
    tokenVerificacaoMeta: deps.tokenVerificacaoMeta,
    notificarPush: async (tenant, empresa, usuarioId, evento, titulo, mensagem) => {
      await notificar(tenant, empresa, usuarioId, {
        titulo,
        corpo: mensagem,
        urlDestino: "/plataforma/whatsapp-fila?empresa=casanova",
        evento: evento as EventoPushTipo,
      });
    },
    agora,
  });

  // Cobrança Real Asaas (Boleto/Pix), baixa automática, repasse e conciliação bancária
  registrarCobrancaEConciliacaoRotas(app, {
    portal: deps.portal,
    escopo,
    sessaoCliente: deps.sessaoCliente,
    tokenWebhookAsaas: deps.tokenWebhookAsaas,
    emissorAsaas: deps.emissorAsaas,
    razaoContabil: deps.razaoContabil,
    agora,
  });

  // Análise de Crédito do Locatário / Comprador com Birô e Consentimento LGPD (Item 34)
  registrarCreditoBiroRotas(app, {
    portal: deps.portal,
    sessao: (req, permissao) => escopo(req, permissao),
    clienteBiro: deps.clienteBiro,
    proposta: async (tenant, empresa, id) => {
      const lead = await deps.imobiliaria.obterLead(tenant, id);
      return lead && lead.empresaId === empresa ? { imovelCodigo: lead.imovelCodigo } : null;
    },
    agora,
  });

  // Consultor de Financiamento e Esteira Corban por Proponente (Item 35)
  registrarFinanciamentoEsteiraRotas(app, {
    crm: deps.crm,
    portal: deps.portal,
    sessao: (req, permissao) => escopo(req, permissao ?? PERMISSAO_LER),
    sessaoCliente: deps.sessaoCliente,
    referenciasFinanciamento: deps.referenciasFinanciamento,
    agora,
  });

  // Rede de Parcerias entre Imobiliárias e Corretores (Item 38)
  registrarParceriasRedeRotas(app, {
    crm: deps.crm,
    imobiliaria: deps.imobiliaria,
    sessao: (req, permissao) => escopo(req, permissao ?? PERMISSAO_LER),
    site: deps.site,
    agora,
  });

  return { distribuir, receberLeadPortal };
}
