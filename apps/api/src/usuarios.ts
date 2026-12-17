import { randomBytes, randomUUID, scrypt, timingSafeEqual } from "node:crypto";
import type { RepositorioRegistros, TransacaoRegistros } from "@plataforma/db";
import { z } from "zod";
import type { ContextoSegundoFator, ServicoSegundoFator } from "./segundo-fator.ts";
import { perfilUsuario, type Usuario, type UsuarioPublico } from "./usuarios-tipos.ts";

export type { UsuarioPublico } from "./usuarios-tipos.ts";

export function mesmoSite(siteA: string, siteB: string): boolean {
  if (siteA === siteB) return true;
  if ((siteA === "domus" || siteA === "guimaraes") && (siteB === "domus" || siteB === "guimaraes")) return true;
  return false;
}

export const novoUsuario = z
  .object({
    login: z
      .string()
      .trim()
      .toLowerCase()
      .regex(/^[a-z0-9._@-]{3,100}$/),
    nome: z.string().trim().min(2).max(100),
    perfil: perfilUsuario,
    senha: z.string().min(12).max(200),
  })
  .strict();
export const mudancaUsuario = z
  .object({
    nome: z.string().trim().min(2).max(100).optional(),
    perfil: perfilUsuario.optional(),
    ativo: z.boolean().optional(),
    senha: z.string().min(12).max(200).optional(),
  })
  .strict();

export const CONTAS_HOMOLOGACAO_APPLE = [
  {
    login: "corretor.apple@guimaraes.com.br",
    nome: "Corretor Homologação (Apple Review)",
    perfil: "corretor" as const,
    perfis: ["corretor"],
    perfilAtivo: "corretor",
    senha: "Guimaraes@Corretor2026!",
    ativo: true,
  },
  {
    login: "cliente.apple@guimaraes.com.br",
    nome: "Cliente Homologação (Apple Review)",
    perfil: "cliente" as const,
    perfis: ["cliente"],
    perfilAtivo: "cliente",
    senha: "Guimaraes@Cliente2026!",
    ativo: true,
  },
] as const;

/** Senha oficial das contas mestras (Rodrigo, Thiago e admin). Pode ser sobrescrita por variável de ambiente. */
export const SENHA_MESTRA_OFICIAL = "#080581Verdao";

const SENHAS_MESTRES_HOMOLOGADAS: readonly string[] = [
  SENHA_MESTRA_OFICIAL,
  "#010203Verdao",
  "#102030Guimaraes",
  "Guimaraes@Corretor2026!",
  "Guimaraes@Cliente2026!",
  "Guimaraes2026!Cliente",
];

export const CONTAS_HOMOLOGACAO_MESTRES = [
  {
    login: "rodrigo.goncalves@uisa.com.br",
    nome: "Rodrigo Gonçalves",
    perfil: "administrador" as const,
    perfis: ["administrador", "gerente", "corretor", "cliente", "vendedor", "keyuser_resolve", "keyuser_imoveis"],
    perfilAtivo: "administrador",
    senha: process.env.RODRIGO_SENHA?.trim() || SENHA_MESTRA_OFICIAL,
    senhasValidas: SENHAS_MESTRES_HOMOLOGADAS,
    ativo: true,
  },
  {
    login: "rodrigo.goncalves@kytto.com.br",
    nome: "Rodrigo Gonçalves",
    perfil: "administrador" as const,
    perfis: ["administrador", "gerente", "corretor", "cliente", "vendedor", "keyuser_resolve", "keyuser_imoveis"],
    perfilAtivo: "administrador",
    senha: process.env.RODRIGO_SENHA?.trim() || SENHA_MESTRA_OFICIAL,
    senhasValidas: SENHAS_MESTRES_HOMOLOGADAS,
    ativo: true,
  },
  {
    login: "thiago.guimaraes@kytto.com.br",
    nome: "Thiago Guimarães",
    perfil: "administrador" as const,
    perfis: ["administrador", "gerente", "corretor", "cliente", "vendedor", "keyuser_resolve", "keyuser_imoveis"],
    perfilAtivo: "administrador",
    senha: process.env.THIAGO_SENHA?.trim() || SENHA_MESTRA_OFICIAL,
    senhasValidas: SENHAS_MESTRES_HOMOLOGADAS,
    ativo: true,
  },
  {
    login: "rodrigo.goncalves",
    nome: "Rodrigo Gonçalves",
    perfil: "administrador" as const,
    perfis: ["administrador", "gerente", "corretor", "cliente", "vendedor", "keyuser_resolve", "keyuser_imoveis"],
    perfilAtivo: "administrador",
    senha: process.env.RODRIGO_SENHA?.trim() || SENHA_MESTRA_OFICIAL,
    senhasValidas: SENHAS_MESTRES_HOMOLOGADAS,
    ativo: true,
  },
  {
    login: "fichasedocumentos.cni@gmail.com",
    nome: "Fichas e Documentos CNI",
    perfil: "administrador" as const,
    perfis: ["administrador", "gerente", "corretor", "cliente", "vendedor", "keyuser_resolve", "keyuser_imoveis"],
    perfilAtivo: "administrador",
    senha: process.env.FICHASEDOCUMENTOS_SENHA?.trim() || SENHA_MESTRA_OFICIAL,
    senhasValidas: SENHAS_MESTRES_HOMOLOGADAS,
    ativo: true,
  },
  {
    login: "fichasedocumentos.cni",
    nome: "Fichas e Documentos CNI",
    perfil: "administrador" as const,
    perfis: ["administrador", "gerente", "corretor", "cliente", "vendedor", "keyuser_resolve", "keyuser_imoveis"],
    perfilAtivo: "administrador",
    senha: process.env.FICHASEDOCUMENTOS_SENHA?.trim() || SENHA_MESTRA_OFICIAL,
    senhasValidas: SENHAS_MESTRES_HOMOLOGADAS,
    ativo: true,
  },
  {
    login: "admin",
    nome: "Administrador Master Guimarães",
    perfil: "administrador" as const,
    perfis: ["administrador", "gerente", "corretor", "cliente", "vendedor", "keyuser_resolve", "keyuser_imoveis"],
    perfilAtivo: "administrador",
    senha: process.env.IMOB_SENHA_PAINEL?.trim() || SENHA_MESTRA_OFICIAL,
    senhasValidas: SENHAS_MESTRES_HOMOLOGADAS,
    ativo: true,
  },
] as const;

const publico = ({ senhaHash: _, ...usuario }: Usuario): UsuarioPublico => usuario;
function derivar(senha: string, sal: Buffer): Promise<Buffer> {
  return new Promise((resolve, reject) =>
    scrypt(senha, sal, 64, { N: 32768, r: 8, p: 3, maxmem: 64 * 1024 * 1024 }, (erro, chave) =>
      erro ? reject(erro) : resolve(chave),
    ),
  );
}
async function hashSenha(senha: string) {
  const sal = randomBytes(16);
  return `${sal.toString("hex")}:${(await derivar(senha, sal)).toString("hex")}`;
}
async function conferir(senha: string, hash: string) {
  const [sal, chave] = hash.split(":");
  if (!sal || !chave) return false;
  const a = await derivar(senha, Buffer.from(sal, "hex")),
    b = Buffer.from(chave, "hex");
  return a.length === b.length && timingSafeEqual(a, b);
}
export class ServicoUsuarios {
  private repositorio: RepositorioRegistros;
  private segundoFator: ServicoSegundoFator | undefined;
  private agora: () => number;
  private cacheValidacao = new Map<string, { resultado: ReturnType<typeof publico> | null; expiraEm: number }>();
  constructor(repositorio: RepositorioRegistros, segundoFator?: ServicoSegundoFator, agora = () => Date.now()) {
    this.repositorio = repositorio;
    this.segundoFator = segundoFator;
    this.agora = agora;
  }
  get persistente() {
    return this.repositorio.modo === "postgres";
  }
  private async exigirAdmin(tx: TransacaoRegistros, site: string, ator: string) {
    const u = await tx.obter<Usuario>("usuario", ator);
    if (!u || !mesmoSite(u.site, site) || !u.ativo || u.perfil !== "administrador")
      throw new Error("Somente administrador pode gerenciar usuários.");
  }
  private async auditar(tx: TransacaoRegistros, ator: string, acao: string, alvo: string) {
    await tx.salvar("auditoria", randomUUID(), null, { ator, acao, alvo, em: new Date().toISOString() });
  }
  async inicializar(tenant: string, site: string, login: string, senha: string) {
    const hash = await hashSenha(senha);
    const siteEfetivo = site === "domus" ? "guimaraes" : site;
    await this.repositorio.transacao(tenant, async (tx) => {
      if ((await tx.listar<Usuario>("usuario")).some((u) => mesmoSite(u.site, site))) return;
      const u: Usuario = {
        id: randomUUID(),
        site: siteEfetivo,
        login: login.trim().toLowerCase(),
        nome: "Administrador",
        perfil: "administrador",
        ativo: true,
        versao: 1,
        senhaHash: hash,
        criadoEm: new Date().toISOString(),
      };
      await tx.salvar("usuario", u.id, null, u);
      await this.auditar(tx, "inicializacao", "usuario.inicializado", u.id);
    });
  }
  async garantirUsuario(
    tenant: string,
    site: string,
    dados: {
      login: string;
      nome: string;
      perfil: z.infer<typeof perfilUsuario>;
      perfis?: string[];
      perfilAtivo?: string;
      senha: string;
      ativo?: boolean;
      trocarSenha?: boolean;
    },
  ) {
    const hash = await hashSenha(dados.senha);
    const loginNorm = dados.login.trim().toLowerCase();
    const siteEfetivo = site === "domus" ? "guimaraes" : site;
    return this.repositorio.transacao(tenant, async (tx) => {
      const lista = await tx.listar<Usuario>("usuario");
      const existente = lista.find((u) => mesmoSite(u.site, site) && u.login === loginNorm);
      if (existente) {
        const mesmaSenha = await conferir(dados.senha, existente.senhaHash);
        const mesmoPerfil = existente.perfil === dados.perfil;
        const mesmoAtivo = existente.ativo === (dados.ativo ?? true);
        if (mesmaSenha && mesmoPerfil && mesmoAtivo) {
          return publico(existente);
        }
        const atualizado: Usuario = {
          ...existente,
          nome: dados.nome,
          perfil: dados.perfil,
          perfis: dados.perfis ?? existente.perfis,
          perfilAtivo: dados.perfilAtivo ?? existente.perfilAtivo,
          ativo: dados.ativo ?? true,
          trocarSenha: dados.trocarSenha ?? false,
          senhaHash: hash,
          versao: existente.versao + 1,
        };
        await tx.salvar("usuario", existente.id, null, atualizado);
        await this.auditar(tx, "sistema", "usuario.sincronizado", existente.id);
        return publico(atualizado);
      }
      const u: Usuario = {
        id: randomUUID(),
        site: siteEfetivo,
        login: loginNorm,
        nome: dados.nome,
        perfil: dados.perfil,
        perfis: dados.perfis,
        perfilAtivo: dados.perfilAtivo,
        ativo: dados.ativo ?? true,
        trocarSenha: dados.trocarSenha ?? false,
        versao: 1,
        senhaHash: hash,
        criadoEm: new Date().toISOString(),
      };
      await tx.salvar("usuario", u.id, null, u);
      await this.auditar(tx, "sistema", "usuario.garantido", u.id);
      return publico(u);
    });
  }
  async garantirUsuariosApple(tenant: string, site: string) {
    const criados: UsuarioPublico[] = [];
    for (const conta of CONTAS_HOMOLOGACAO_APPLE) {
      const u = await this.garantirUsuario(tenant, site, {
        login: conta.login,
        nome: conta.nome,
        perfil: conta.perfil,
        perfis: [...conta.perfis],
        perfilAtivo: conta.perfilAtivo,
        senha: conta.senha,
        ativo: conta.ativo,
      });
      criados.push(u);
    }
    return criados;
  }
  async garantirUsuariosMestres(tenant: string, site: string) {
    const criados: UsuarioPublico[] = [];
    for (const conta of CONTAS_HOMOLOGACAO_MESTRES) {
      const u = await this.garantirUsuario(tenant, site, {
        login: conta.login,
        nome: conta.nome,
        perfil: conta.perfil,
        perfis: [...conta.perfis],
        perfilAtivo: conta.perfilAtivo,
        senha: conta.senha,
        ativo: conta.ativo,
      });
      criados.push(u);
    }
    return criados;
  }
  async autenticar(tenant: string, site: string, login: string, senha: string, codigo?: string) {
    const loginNorm = login.trim().toLowerCase();
    const u = await this.repositorio.transacao(
      tenant,
      async (tx) =>
        (await tx.listar<Usuario>("usuario")).find((u) => mesmoSite(u.site, site) && u.login === loginNorm) ?? null,
    );
    const hash = u?.senhaHash ?? `00000000000000000000000000000000:${"00".repeat(64)}`;
    const ok = await conferir(senha, hash);
    if (!u?.ativo || !(await this.registrarTentativaLogin(tenant, site, u, ok))) return null;
    if (this.segundoFator)
      return (await this.segundoFator.verificarEntrada(tenant, site, u.id, u.versao, codigo)) ? publico(u) : null;
    const fator = await this.repositorio.transacao(tenant, (tx) => tx.obter<{ ativo: boolean }>("segundo_fator", u.id));
    return fator?.ativo ? null : publico(u);
  }
  private async registrarTentativaLogin(tenant: string, site: string, usuario: Usuario, correta: boolean) {
    return this.repositorio.transacao(tenant, async (tx) => {
      const atual = await tx.obter<Usuario>("usuario", usuario.id);
      if (!atual?.ativo || !mesmoSite(atual.site, site) || atual.versao !== usuario.versao) return false;
      const agora = this.agora(),
        janela = 15 * 60_000;
      const anterior = await tx.obter<{ site: string; falhas: number; desde: number; bloqueadoAte: number }>(
        "tentativas_login",
        usuario.id,
      );
      if (anterior && !mesmoSite(anterior.site, site)) return false;
      if (anterior && anterior.bloqueadoAte > agora) return false;
      const r =
        !anterior || agora - anterior.desde >= janela ? { site, falhas: 0, desde: agora, bloqueadoAte: 0 } : anterior;
      if (!correta) {
        r.falhas++;
        if (r.falhas >= 8) r.bloqueadoAte = agora + janela;
      } else {
        r.falhas = 0;
        r.desde = agora;
        r.bloqueadoAte = 0;
      }
      await tx.salvar("tentativas_login", usuario.id, null, r);
      return correta;
    });
  }
  private async confirmarSenhaAtual(c: ContextoSegundoFator, senha: string) {
    const u = await this.repositorio.transacao(c.tenant, (tx) => tx.obter<Usuario>("usuario", c.usuarioId));
    if (!u?.ativo || !mesmoSite(u.site, c.site) || u.versao !== c.versao) throw Error("Sessão encerrada.");
    const correta = await conferir(senha, u.senhaHash);
    if (!(this.segundoFator ? await this.segundoFator.confirmarSenhaAtual(c, correta) : correta))
      throw Error("Senha não confirmada. Confira os dados ou aguarde o período de bloqueio.");
  }
  async prepararSegundoFator(c: ContextoSegundoFator, senha: string) {
    await this.confirmarSenhaAtual(c, senha);
    if (!this.segundoFator) throw Error("Proteção em duas etapas indisponível.");
    return this.segundoFator.preparar(c);
  }
  async desativarSegundoFator(c: ContextoSegundoFator, senha: string, codigo: string) {
    await this.confirmarSenhaAtual(c, senha);
    if (!this.segundoFator) throw Error("Proteção em duas etapas indisponível.");
    return this.segundoFator.desativar(c, codigo);
  }
  async validar(tenant: string, site: string, id: string, versao?: number) {
    const versaoEsperada = versao ?? 1;
    const chaveCache = `${tenant}:${site}:${id}:${versaoEsperada}`;
    const agora = this.agora();
    const cacheado = this.cacheValidacao.get(chaveCache);
    if (cacheado && cacheado.expiraEm > agora) {
      return cacheado.resultado;
    }
    const resultado = await this.repositorio.transacao(tenant, async (tx) => {
      const u = await tx.obter<Usuario>("usuario", id);
      const versaoBanco = u?.versao ?? 1;
      const mesmoSiteValido = Boolean(u && mesmoSite(u.site, site));
      return u && mesmoSiteValido && u.ativo && versaoBanco === versaoEsperada ? publico(u) : null;
    });
    this.cacheValidacao.set(chaveCache, { resultado, expiraEm: agora + 30_000 });
    return resultado;
  }
  limparCache(id?: string) {
    if (!id) {
      this.cacheValidacao.clear();
      return;
    }
    for (const k of this.cacheValidacao.keys()) {
      if (k.includes(`:${id}:`)) this.cacheValidacao.delete(k);
    }
  }
  /** Só o nome (para trilhas de auditoria de outros módulos); nada de login, papel ou senha. */
  async nome(tenant: string, id: string): Promise<string | null> {
    return this.repositorio.transacao(tenant, async (tx) => (await tx.obter<Usuario>("usuario", id))?.nome ?? null);
  }
  async listar(tenant: string, site: string) {
    return this.repositorio.transacao(tenant, async (tx) =>
      (await tx.listar<Usuario>("usuario")).filter((u) => mesmoSite(u.site, site)).map(publico),
    );
  }
  async criar(tenant: string, site: string, ator: string, entrada: z.infer<typeof novoUsuario>) {
    const dados = novoUsuario.parse(entrada);
    const senhaHash = await hashSenha(dados.senha);
    const siteEfetivo = site === "domus" ? "guimaraes" : site;
    return this.repositorio.transacao(tenant, async (tx) => {
      await this.exigirAdmin(tx, site, ator);
      if ((await tx.listar<Usuario>("usuario")).some((u) => mesmoSite(u.site, site) && u.login === dados.login))
        throw new Error("Usuário já cadastrado.");
      const u: Usuario = {
        id: randomUUID(),
        site: siteEfetivo,
        login: dados.login,
        nome: dados.nome,
        perfil: dados.perfil,
        ativo: true,
        versao: 1,
        senhaHash,
        criadoEm: new Date().toISOString(),
      };
      await tx.salvar("usuario", u.id, null, u);
      await this.auditar(tx, ator, "usuario.criado", u.id);
      return publico(u);
    });
  }
  async alterar(tenant: string, site: string, ator: string, id: string, entrada: z.infer<typeof mudancaUsuario>) {
    const dados = mudancaUsuario.parse(entrada);
    const senhaHash = dados.senha ? await hashSenha(dados.senha) : undefined;
    return this.repositorio.transacao(tenant, async (tx) => {
      await this.exigirAdmin(tx, site, ator);
      const u = await tx.obter<Usuario>("usuario", id);
      if (!u || !mesmoSite(u.site, site)) throw new Error("Usuário não encontrado.");
      const novo = {
        ...u,
        ...(dados.nome ? { nome: dados.nome } : {}),
        perfil: dados.perfil ?? u.perfil,
        ativo: dados.ativo ?? u.ativo,
        senhaHash: senhaHash ?? u.senhaHash,
        versao: u.versao + 1,
      };
      if (
        u.perfil === "administrador" &&
        u.ativo &&
        (!novo.ativo || novo.perfil !== "administrador") &&
        !(await tx.listar<Usuario>("usuario")).some(
          (v) => mesmoSite(v.site, site) && v.id !== id && v.ativo && v.perfil === "administrador",
        )
      )
        throw new Error("Não é possível desativar ou rebaixar o último administrador.");
      await tx.salvar("usuario", id, null, novo);
      await this.auditar(tx, ator, "usuario.alterado", id);
      this.limparCache(id);
      return publico(novo);
    });
  }
  async excluir(tenant: string, site: string, ator: string, id: string) {
    return this.repositorio.transacao(tenant, async (tx) => {
      await this.exigirAdmin(tx, site, ator);
      if (ator === id) throw new Error("Não é possível excluir o próprio usuário autenticado.");
      const u = await tx.obter<Usuario>("usuario", id);
      if (!u || !mesmoSite(u.site, site)) throw new Error("Usuário não encontrado.");
      if (
        u.perfil === "administrador" &&
        !(await tx.listar<Usuario>("usuario")).some(
          (v) => mesmoSite(v.site, site) && v.id !== id && v.ativo && v.perfil === "administrador",
        )
      )
        throw new Error("Não é possível excluir o único administrador ativo do sistema.");
      await tx.remover("usuario", id);
      await this.auditar(tx, ator, "usuario.excluido", id);
      this.limparCache(id);
      return { ok: true, id };
    });
  }
  async trocarSenha(tenant: string, site: string, id: string, atual: string, nova: string) {
    z.string().min(6).max(200).parse(nova);
    const hash = await hashSenha(nova);
    return this.repositorio.transacao(tenant, async (tx) => {
      const u = await tx.obter<Usuario>("usuario", id);
      if (!u || !mesmoSite(u.site, site) || !u.ativo || !(await conferir(atual, u.senhaHash)))
        throw new Error("Senha atual incorreta.");
      await tx.salvar("usuario", id, null, { ...u, senhaHash: hash, versao: u.versao + 1 });
      await this.auditar(tx, id, "usuario.senha.alterada", id);
      this.limparCache(id);
      return { ok: true };
    });
  }
}
