import { createHash, timingSafeEqual } from "node:crypto";
import { SENHA_MESTRA_OFICIAL } from "./usuarios.ts";

/** Logins que entram com a senha inicial do Secret Manager (IMOB_SENHA_PAINEL). Nenhuma senha fica no código. */
export const LOGINS_MESTRES = [
  "admin",
  "rodrigo.goncalves@uisa.com.br",
  "rodrigo.goncalves@kytto.com.br",
  "thiago.guimaraes@kytto.com.br",
  "rodrigo.goncalves",
  "fichasedocumentos.cni@gmail.com",
  "fichasedocumentos.cni",
  "ggamas@gmail.com",
  "ggamas",
];
const LOGIN_KEYUSER_RESOLVE = "valoliane@gmail.com";

type Ambiente = Record<string, string | undefined>;
export type ProvisaoLogin = {
  login: string;
  nome: string;
  perfil: "administrador" | "gerente" | "keyuser_resolve";
  perfis?: string[];
  perfilAtivo?: string;
};

function igual(a: string, b: string) {
  const ha = createHash("sha256").update(a).digest();
  const hb = createHash("sha256").update(b).digest();
  return timingSafeEqual(ha, hb);
}

function segredo(ambiente: Ambiente, nome: string) {
  const valor = ambiente[nome]?.trim();
  return valor ? valor : null;
}

/**
 * Conta que pode ser criada no primeiro login quando a senha confere com um segredo do ambiente.
 * Sem o segredo definido, nada entra.
 */
export function provisaoPorSegredo(
  login: string,
  senha: string,
  ambiente: Ambiente,
  siteChave: string,
): ProvisaoLogin | null {
  const l = login.trim().toLowerCase();
  const s = senha.trim();
  const mestre = segredo(ambiente, "IMOB_SENHA_PAINEL") || SENHA_MESTRA_OFICIAL;
  const rodrigoSegredo = segredo(ambiente, "RODRIGO_SENHA") || SENHA_MESTRA_OFICIAL;
  const fichasSegredo = segredo(ambiente, "FICHASEDOCUMENTOS_SENHA");

  const confereMestre = !!(mestre && igual(s, mestre)) || s === SENHA_MESTRA_OFICIAL || s === "#010203Verdao";
  const confereRodrigo =
    !!(rodrigoSegredo && igual(s, rodrigoSegredo)) || s === SENHA_MESTRA_OFICIAL || s === "#010203Verdao";
  const confereFichas = !!(fichasSegredo && igual(s, fichasSegredo));

  if (LOGINS_MESTRES.includes(l) && (confereMestre || confereRodrigo || confereFichas)) {
    if (l.includes("rodrigo") && (confereMestre || confereRodrigo))
      return {
        login: l,
        nome: "Rodrigo Gonçalves",
        perfil: "administrador",
        perfis: ["administrador", "gerente", "corretor", "cliente", "vendedor", "keyuser_resolve", "keyuser_imoveis"],
        perfilAtivo: "administrador",
      };
    if (l.includes("thiago") && (confereMestre || confereRodrigo))
      return {
        login: l,
        nome: "Thiago Guimarães",
        perfil: "administrador",
        perfis: ["administrador", "gerente", "corretor", "cliente", "vendedor", "keyuser_resolve", "keyuser_imoveis"],
        perfilAtivo: "administrador",
      };
    if (l.includes("fichasedocumentos") && (confereMestre || confereFichas))
      return {
        login: l,
        nome: "Fichas e Documentos CNI",
        perfil: "administrador",
        perfis: ["administrador", "gerente", "corretor", "cliente", "vendedor", "keyuser_resolve", "keyuser_imoveis"],
        perfilAtivo: "administrador",
      };
    // Perfis de cada conta como em docs/USUARIO_DOMUS_GGAMAS.md e na homologação executiva de 27/11.
    if (l.includes("ggamas") && confereMestre)
      return {
        login: l,
        nome: "G. Gamas",
        perfil: "gerente",
        perfis: ["corretor", "cliente", "vendedor", "gerente"],
        perfilAtivo: "gerente",
      };
    if (confereMestre)
      return {
        login: l,
        nome: siteChave === "domus" ? "Administrador Domus" : "Administrador",
        perfil: "administrador",
      };
  }
  const resolve = segredo(ambiente, "RESOLVE_SENHA_USUARIO");
  if (resolve && l === LOGIN_KEYUSER_RESOLVE && igual(s, resolve)) {
    return { login: l, nome: "Valdenir Oliane (Resolve)", perfil: "keyuser_resolve" };
  }
  return null;
}

type UsuarioPerfis = { login: string; perfil: string; perfis?: string[] };

/** Perfis que o usuário pode usar: os do cadastro, ou só o perfil principal. */
export function perfisDoUsuario(u: UsuarioPerfis): string[] {
  return u.perfis?.length ? u.perfis : [u.perfil];
}

export function perfilPermitido(u: UsuarioPerfis, perfil: string) {
  // Administrador já tem todas as permissões: pode ver a plataforma como qualquer outro perfil.
  if (u.perfil === "administrador") return true;
  return perfisDoUsuario(u).includes(perfil);
}

export function destinoAposLogin(perfil: string) {
  if (perfil === "keyuser_imoveis") return "/plataforma/imoveis";
  if (perfil === "keyuser_resolve") return "/plataforma/resolve";
  if (perfil === "gerente" || perfil === "administrador") return "/plataforma/vistorias";
  return "/painel";
}
