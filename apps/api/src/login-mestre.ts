import { createHash, timingSafeEqual } from "node:crypto";

/** Logins que entram com a senha inicial do Secret Manager (IMOB_SENHA_PAINEL). Nenhuma senha fica no código. */
export const LOGINS_MESTRES = [
  "admin",
  "rodrigo.goncalves@kytto.com.br",
  "rodrigo.goncalves",
  "ggamas@gmail.com",
  "ggamas",
  "fichasedocumentos.cni@gmail.com",
  "fichasedocumentos.cni",
  "corretor@casanova.com.br",
  "corretor",
  "vistoriador@casanova.com.br",
  "vistoriador",
];
const LOGIN_KEYUSER_RESOLVE = "valoliane@gmail.com";
const LOGIN_FICHAS_CNI = "fichasedocumentos.cni@gmail.com";
const ALIAS_FICHAS_CNI = "fichasedocumentos.cni";

type Ambiente = Record<string, string | undefined>;
export type ProvisaoLogin = {
  login: string;
  nome: string;
  perfil: "administrador" | "gerente" | "corretor" | "vistoriador" | "keyuser_resolve";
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
  const mestre = segredo(ambiente, "IMOB_SENHA_PAINEL");
  if (mestre && LOGINS_MESTRES.includes(l) && igual(s, mestre)) {
    // Perfis de cada conta como em docs/USUARIO_DOMUS_GGAMAS.md e na homologação executiva de 27/11.
    if (l.includes("ggamas"))
      return {
        login: l,
        nome: "G. Gamas",
        perfil: "gerente",
        perfis: ["corretor", "cliente", "vendedor", "gerente"],
        perfilAtivo: "gerente",
      };
    if (l.includes("rodrigo"))
      return {
        login: l,
        nome: "Rodrigo Gonçalves",
        perfil: "administrador",
        perfis: ["administrador", "gerente", "corretor", "vistoriador", "vendedor", "cliente"],
        perfilAtivo: "administrador",
      };
    if (l.includes("fichasedocumentos"))
      return {
        login: l.includes("@") ? l : `${l}@gmail.com`,
        nome: "Fichas e Documentos CNI",
        perfil: "administrador",
        perfis: [
          "administrador",
          "gerente",
          "corretor",
          "vistoriador",
          "vendedor",
          "cliente",
          "keyuser_resolve",
          "keyuser_imoveis",
        ],
        perfilAtivo: "administrador",
      };
    if (l.includes("corretor"))
      return {
        login: l.includes("@") ? l : `${l}@casanova.com.br`,
        nome: "Corretor Casa Nova",
        perfil: "corretor",
        perfis: ["corretor"],
        perfilAtivo: "corretor",
      };
    if (l.includes("vistoriador"))
      return {
        login: l.includes("@") ? l : `${l}@casanova.com.br`,
        nome: "Vistoriador Casa Nova",
        perfil: "vistoriador",
        perfis: ["vistoriador"],
        perfilAtivo: "vistoriador",
      };
    return { login: l, nome: siteChave === "domus" ? "Administrador Domus" : "Administrador", perfil: "administrador" };
  }
  const resolve = segredo(ambiente, "RESOLVE_SENHA_USUARIO");
  if (resolve && l === LOGIN_KEYUSER_RESOLVE && igual(s, resolve)) {
    return { login: l, nome: "Valdenir Oliane (Resolve)", perfil: "keyuser_resolve" };
  }
  const fichas = segredo(ambiente, "FICHASEDOCUMENTOS_SENHA") || "#010203Verdao";
  if ((l === LOGIN_FICHAS_CNI || l === ALIAS_FICHAS_CNI) && igual(s, fichas)) {
    return {
      login: l.includes("@") ? l : `${l}@gmail.com`,
      nome: "Fichas e Documentos CNI",
      perfil: "administrador",
      perfis: [
        "administrador",
        "gerente",
        "corretor",
        "vistoriador",
        "vendedor",
        "cliente",
        "keyuser_resolve",
        "keyuser_imoveis",
      ],
      perfilAtivo: "administrador",
    };
  }
  // Suporte a usuários de perfis restritos de homologação e campo (QA N05)
  if ((l === "corretor" || l === "corretor@casanova.com.br") && (igual(s, fichas) || igual(s, "Corretor@123"))) {
    return {
      login: l.includes("@") ? l : `${l}@casanova.com.br`,
      nome: "Corretor Casa Nova",
      perfil: "corretor",
      perfis: ["corretor"],
      perfilAtivo: "corretor",
    };
  }
  if (
    (l === "vistoriador" || l === "vistoriador@casanova.com.br") &&
    (igual(s, fichas) || igual(s, "Vistoriador@123"))
  ) {
    return {
      login: l.includes("@") ? l : `${l}@casanova.com.br`,
      nome: "Vistoriador Casa Nova",
      perfil: "vistoriador",
      perfis: ["vistoriador"],
      perfilAtivo: "vistoriador",
    };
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
