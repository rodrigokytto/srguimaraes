/** Contratos públicos do estúdio: não incluem tokens, segredos ou dependências do servidor. */
export type RedeSocial = "instagram" | "facebook" | "tiktok";
export interface RegrasRedes {
  automatico: boolean;
  contas: string[];
  maximoPorDia: number;
  intervaloMinutos: number;
  republicarVersoes: boolean;
  modeloLegenda: string;
}
export interface PreferenciasTikTok {
  privacidade: string;
  comentarios: boolean;
  dueto: boolean;
  costura: boolean;
  marcaPropria: boolean;
  parceria: boolean;
  conteudoIA: boolean;
  aceitouMusica: boolean;
}
export interface PublicacaoRede {
  id: string;
  projetoId: string;
  renderId: string;
  rede: RedeSocial;
  legenda: string;
  duracao: number;
  estado:
    | "pendente"
    | "aguardando_usuario"
    | "enviando"
    | "processando"
    | "publicado"
    | "falhou"
    | "incerto"
    | "cancelado";
  erro?: string;
  url?: string;
}
export interface VisaoRedes {
  cofre: boolean;
  persistente: boolean;
  agendador: boolean;
  podeGerir: boolean;
  regras: RegrasRedes;
  aplicativos: {
    meta: { configurado: boolean; retorno: string };
    tiktok: { configurado: boolean; retorno: string; dominioMidia: string };
  };
  contas: { id: string; rede: RedeSocial; nome: string; expiraEm: number }[];
  publicacoes: PublicacaoRede[];
}
export interface RevisaoTikTok {
  criador: {
    creator_nickname: string;
    privacy_level_options: string[];
    comment_disabled: boolean;
    duet_disabled: boolean;
    stitch_disabled: boolean;
    max_video_post_duration_sec: number;
  };
  publicacao: PublicacaoRede;
  aplicativo: { auditado: boolean; dominioVerificado: boolean };
}
