/**
 * Perfis em redes sociais informados pelo próprio titular (Cliente 360).
 *
 * Só entra o perfil que a pessoa informou e autorizou usar no atendimento (ex.: "pode me chamar no Instagram
 * @fulano"). A plataforma não procura perfis por nome ou CPF, não lê o conteúdo do perfil e não usa rede social
 * para crédito (LGPD, arts. 6º e 20). O perfil fica como evento da linha do tempo (canal próprio), com autor,
 * data e a frase da autorização; a pessoa pode pedir para retirar a qualquer momento.
 */
import type { Evento360 } from "./tipos.ts";

export const CANAL_PERFIL_SOCIAL = "perfil_social_declarado";
export const REDES_SOCIAIS = {
  instagram: { nome: "Instagram", base: "https://instagram.com/" },
  facebook: { nome: "Facebook", base: "https://facebook.com/" },
  linkedin: { nome: "LinkedIn", base: "https://www.linkedin.com/in/" },
  tiktok: { nome: "TikTok", base: "https://www.tiktok.com/@" },
  youtube: { nome: "YouTube", base: "https://www.youtube.com/@" },
  x: { nome: "X (Twitter)", base: "https://x.com/" },
} as const;
export type RedeSocial = keyof typeof REDES_SOCIAIS;
export const AUTORIZACAO_PERFIL_SOCIAL =
  "O titular informou este perfil e autorizou o uso para contato e atendimento. Não é usado para crédito.";

export class ErroPerfilSocial extends Error {}

/** Normaliza para o usuário da rede (sem @ e sem URL); recusa o que não parece um usuário. */
export function normalizarUsuario(rede: RedeSocial, entrada: string) {
  let u = entrada.trim();
  const base = REDES_SOCIAIS[rede].base.replace(/^https:\/\/(www\.)?/, "");
  u = u.replace(/^https?:\/\/(www\.|m\.)?/i, "");
  if (u.toLowerCase().startsWith(base.toLowerCase())) u = u.slice(base.length);
  u = u.replace(/^@/, "").replace(/[/?#].*$/, "");
  if (!/^[A-Za-z0-9._-]{2,60}$/.test(u)) throw new ErroPerfilSocial("Informe só o usuário do perfil (ex.: @nome).");
  return u;
}

/** Referência do evento: "perfil_social|<rede>|<autor>". O resumo guarda o usuário. */
export const referenciaPerfilSocial = (rede: RedeSocial, autor: string) =>
  ["perfil_social", rede, autor.replace(/\|/g, "").slice(0, 80)].join("|");

export interface PerfilSocialInformado {
  id: string;
  rede: RedeSocial;
  redeNome: string;
  usuario: string;
  url: string;
  registradoEm: string;
  registradoPor: string;
  empresaId: string;
}

export function lerPerfisSociais(eventos: Evento360[]): PerfilSocialInformado[] {
  return eventos
    .filter((e) => e.canal === CANAL_PERFIL_SOCIAL && e.resumo && e.referencia?.startsWith("perfil_social|"))
    .map((e): PerfilSocialInformado | null => {
      const [, rede, autor] = (e.referencia as string).split("|") as [string, RedeSocial, string];
      const r = REDES_SOCIAIS[rede];
      return r
        ? {
            id: e.id,
            rede,
            redeNome: r.nome,
            usuario: e.resumo as string,
            url: `${r.base}${e.resumo}`,
            registradoEm: e.ocorridoEm,
            registradoPor: autor ?? "",
            empresaId: e.empresaId,
          }
        : null;
    })
    .filter((x): x is PerfilSocialInformado => !!x)
    .sort((a, b) => b.registradoEm.localeCompare(a.registradoEm));
}
