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
