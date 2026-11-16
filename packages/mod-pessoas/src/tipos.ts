/** Tipos do Cliente 360 do grupo (modelo descrito em docs/CLIENTE-360.md). */
import type { Endereco } from "./endereco.ts";

export type TipoEmpresa = "imobiliaria" | "otica" | "construtora" | "outra";
export const TIPOS_EMPRESA = ["imobiliaria", "otica", "construtora", "outra"] as const;

export const PAPEIS_360 = [
  "cliente_otica",
  "locatario",
  "proprietario",
  "fiador",
  "comprador",
  "cliente_construtora",
  "cliente",
  "fornecedor",
] as const;
export type Papel360 = (typeof PAPEIS_360)[number];

/** Tipos de evento da linha do tempo. Lista fechada: nada de saúde entra por aqui. */
export const TIPOS_EVENTO = [
  "cadastro",
  "compra",
  "devolucao",
  "pagamento",
  "locacao_inicio",
  "locacao_fim",
  "visita",
  "proposta",
  "pedido_site",
  "atendimento",
  "contato_ativo",
  "contato_recebido",
  "os_entregue",
  "obra_entrega",
] as const;
export type TipoEvento = (typeof TIPOS_EVENTO)[number];

export const FINALIDADES = ["atendimento", "marketing_proprio", "compartilhamento_grupo", "analise_credito"] as const;
export type Finalidade360 = (typeof FINALIDADES)[number];
export type SituacaoConsentimento = "concedido" | "negado" | "revogado";

/** Valor consolidado com a origem: de qual cadastro, empresa e sistema veio, e por qual regra venceu. */
export interface CampoOrigem {
  valor: string | null;
  registroId: string | null;
  empresaId: string | null;
  sistema: string | null;
  regra: string;
}

export interface Pessoa360 {
  id: string;
  tenantId: string;
  tipo: "PF" | "PJ";
  nome: string;
  nomeNormalizado: string;
  documento: string | null;
  nascimento: string | null;
  status: "ativa" | "fundida" | "anonimizada";
  /** Para onde a pessoa foi quando fundida (o id nunca é reaproveitado). */
  fundidaEm: string | null;
  campos: Record<string, CampoOrigem>;
  qualidade: number;
  criadoEm: string;
  atualizadoEm: string;
}

/** Cadastro bruto recebido de um sistema de uma empresa, com as chaves normalizadas. */
export interface RegistroFonte {
  id: string;
  tenantId: string;
  pessoaId: string | null;
  empresaId: string;
  empresaTipo: TipoEmpresa;
  empresaNome: string;
  sistema: string;
  idExterno: string;
  tipo: "PF" | "PJ";
  nome: string;
  nomeNormalizado: string;
  chaveFonetica: string;
  chaveBloco: string;
  documento: string | null;
  nascimento: string | null;
  emails: string[];
  telefones: string[];
  endereco: Endereco | null;
  chaveEndereco: string | null;
  recebidoEm: string;
  atualizadoEm: string;
  anonimizadoEm: string | null;
}

export type TipoIdentidade = "cpf" | "cnpj" | "email" | "telefone";
export interface Identidade {
  id: string;
  tenantId: string;
  registroId: string;
  tipo: TipoIdentidade;
  valor: string;
  /** forte: CPF/CNPJ válido ou contato verificado; media: e-mail/celular; fraca: fixo ou e-mail descartável. */
  forca: "forte" | "media" | "fraca";
  verificada: boolean;
  descartavel: boolean;
  criadoEm: string;
}

export interface Vinculo360 {
  id: string;
  tenantId: string;
  registroId: string;
  empresaId: string;
  papel: Papel360;
  desde: string;
  ate: string | null;
}

export type Decisao = "mesma" | "nao_e" | "incerto";
export type OrigemJulgamento = "regra" | "modelo" | "humano";

export interface Contribuicao {
  campo: string;
  nivel: string;
  peso: number;
  descricao: string;
}

/** Julgamento de um par de cadastros (padrão do nomenklatura): o mais recente humano vale sobre os automáticos. */
export interface Julgamento {
  id: string;
  tenantId: string;
  registroA: string;
  registroB: string;
  decisao: Decisao;
  origem: OrigemJulgamento;
  autor: string;
  motivo: string;
  pontuacao: number | null;
  detalhes: Contribuicao[];
  criadoEm: string;
}

export type TipoEventoUnificacao = "unir" | "separar" | "reatribuir" | "anonimizar" | "desfazer";
export interface EventoUnificacao {
  id: string;
  tenantId: string;
  tipo: TipoEventoUnificacao;
  pessoaOrigem: string | null;
  pessoaDestino: string | null;
  registros: string[];
  /** Cadastros que ficaram na pessoa de origem (usado para desfazer uma separação). */
  restantes: string[];
  autor: string;
  motivo: string;
  julgamentoId: string | null;
  desfazId: string | null;
  contagens: { eventos: number; vinculos: number; consentimentos: number };
  criadoEm: string;
}

/** Evento da linha do tempo (append-only), sempre preso ao cadastro de origem. */
export interface Evento360 {
  id: string;
  tenantId: string;
  registroId: string;
  empresaId: string;
  tipo: TipoEvento;
  ocorridoEm: string;
  valorCentavos: number | null;
  canal: string | null;
  referencia: string | null;
  resumo: string | null;
  chave: string | null;
  recebidoEm: string;
}

export interface Consentimento360 {
  id: string;
  tenantId: string;
  registroId: string;
  empresaId: string;
  finalidade: Finalidade360;
  situacao: SituacaoConsentimento;
  baseLegal: string;
  canal: string;
  autor: string;
  em: string;
}

export interface Segmento {
  id: string;
  tenantId: string;
  nome: string;
  descricao: string;
  regra: unknown;
  ativo: boolean;
  autor: string;
  atualizadoEm: string;
}

export type TipoScore = "rfm" | "recompra_otica" | "compra_locacao" | "risco_churn";
export interface Score360 {
  tenantId: string;
  pessoaId: string;
  tipo: TipoScore;
  /** "grupo" ou o id da empresa. */
  escopo: string;
  valor: number;
  faixa: string;
  motivos: string[];
  detalhes: Record<string, number>;
  calculadoEm: string;
}

export type AcaoAcesso =
  | "abrir"
  | "exportar"
  | "exportar_lista"
  | "anonimizar"
  | "ferramenta_agente"
  | "perfil_busca_gravar"
  | "perfil_busca_apagar";
/** Versão do perfil de busca (tabela pessoas.perfil_busca). */
export interface PerfilBusca360 {
  id: string;
  tenantId: string;
  pessoaId: string;
  empresaId: string;
  criterios: import("./perfil-busca.ts").CriteriosBusca;
  autor: string;
  criadoEm: string;
}

export interface AcessoPerfil {
  id: string;
  tenantId: string;
  pessoaId: string;
  autor: string;
  acao: AcaoAcesso;
  completo: boolean;
  em: string;
}

/** Serviço exposto aos outros módulos como "pessoas.vinculos". */
export interface ServicoVinculos {
  empresasDaPessoa(tenantId: string, pessoaId: string): Promise<string[]>;
}
export const NOME_SERVICO_VINCULOS = "pessoas.vinculos";
