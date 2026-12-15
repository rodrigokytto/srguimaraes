/** Perfis de acesso da equipe e como aparecem nas telas (a regra de cada perfil fica no servidor). */
export type Perfil =
  | "administrador"
  | "proprietario_agenda"
  | "operacao"
  | "financeiro"
  | "consulta"
  | "otica_atendente"
  | "otica_optometrista"
  | "construtora_engenheiro"
  | "engenheiro_chefe"
  | "construtora_mestre"
  | "construtora_comercial"
  | "atendente"
  | "analista_credito"
  | "gestor_ia"
  | "keyuser_imoveis"
  | "keyuser_resolve"
  | "gerente"
  | "corretor"
  | "vendedor"
  | "cliente";

export const ROTULO_PERFIL: Record<Perfil, string> = {
  administrador: "Administrador",
  gerente: "Gerente Geral",
  corretor: "Corretor Credenciado",
  vendedor: "Vendedor / Proprietário",
  cliente: "Cliente / Investidor",
  proprietario_agenda: "Proprietário do negócio · agenda",
  operacao: "Operação",
  financeiro: "Financeiro",
  consulta: "Consulta",
  otica_atendente: "Ótica · atendente",
  otica_optometrista: "Ótica · optometrista",
  construtora_engenheiro: "Construtora · engenheiro",
  engenheiro_chefe: "Engenheiro(a) Chefe",
  construtora_mestre: "Construtora · mestre de obras",
  construtora_comercial: "Construtora · comercial",
  atendente: "Atendimento WhatsApp",
  analista_credito: "Analista de crédito",
  gestor_ia: "Gestor de IA",
  keyuser_imoveis: "Key User · Imóveis",
  keyuser_resolve: "Key User · Resolve & Obras",
};
