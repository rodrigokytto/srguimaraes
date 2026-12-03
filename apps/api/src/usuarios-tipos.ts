import { z } from "zod";

export const perfilUsuario = z.enum([
  "administrador",
  "proprietario_agenda",
  "operacao",
  "financeiro",
  "consulta",
  "otica_atendente",
  "otica_optometrista",
  "construtora_engenheiro",
  "construtora_mestre",
  "construtora_comercial",
  "atendente",
  "analista_credito",
  "gestor_ia",
  "keyuser_imoveis",
  "keyuser_resolve",
  "gerente",
  "corretor",
  "vistoriador",
  "vendedor",
  "cliente",
]);
export type Usuario = {
  id: string;
  site: string;
  login: string;
  nome: string;
  perfil: z.infer<typeof perfilUsuario>;
  perfis?: string[];
  perfilAtivo?: string;
  ativo: boolean;
  trocarSenha?: boolean;
  versao: number;
  senhaHash: string;
  criadoEm: string;
};
export type UsuarioPublico = Omit<Usuario, "senhaHash">;

/**
 * Perfis que podem ser responsáveis por um atendimento ou por uma visita da imobiliária.
 * O corretor e o gerente entram aqui: sem isso, nenhuma visita chega à agenda do app de campo deles.
 */
export const PERFIS_RESPONSAVEL_ATENDIMENTO: readonly string[] = ["administrador", "operacao", "gerente", "corretor"];

/** Pessoa ativa com algum perfil de atendimento (o principal ou um dos adicionais). */
export function podeSerResponsavelAtendimento(u: Pick<Usuario, "ativo" | "perfil" | "perfis">): boolean {
  if (!u.ativo) return false;
  return [u.perfil, ...(u.perfis ?? [])].some((p) => PERFIS_RESPONSAVEL_ATENDIMENTO.includes(p));
}
