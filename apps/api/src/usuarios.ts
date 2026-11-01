import { randomBytes, randomUUID, scrypt, timingSafeEqual } from "node:crypto";
import type { RepositorioRegistros, TransacaoRegistros } from "@plataforma/db";
import { z } from "zod";

const perfilUsuario = z.enum([
  "administrador",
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
]);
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
type Usuario = {
  id: string;
  site: string;
  login: string;
  nome: string;
  perfil: z.infer<typeof perfilUsuario>;
  ativo: boolean;
  versao: number;
  senhaHash: string;
  criadoEm: string;
};
export type UsuarioPublico = Omit<Usuario, "senhaHash">;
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
  constructor(repositorio: RepositorioRegistros) {
    this.repositorio = repositorio;
  }
  get persistente() {
    return this.repositorio.modo === "postgres";
  }
  private async exigirAdmin(tx: TransacaoRegistros, site: string, ator: string) {
    const u = await tx.obter<Usuario>("usuario", ator);
    if (!u || u.site !== site || !u.ativo || u.perfil !== "administrador")
      throw new Error("Somente administrador pode gerenciar usuários.");
  }
  private async auditar(tx: TransacaoRegistros, ator: string, acao: string, alvo: string) {
    await tx.salvar("auditoria", randomUUID(), null, { ator, acao, alvo, em: new Date().toISOString() });
  }
  async inicializar(tenant: string, site: string, login: string, senha: string) {
    const hash = await hashSenha(senha);
    await this.repositorio.transacao(tenant, async (tx) => {
      if ((await tx.listar<Usuario>("usuario")).some((u) => u.site === site)) return;
      const u: Usuario = {
        id: randomUUID(),
        site,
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
  async autenticar(tenant: string, site: string, login: string, senha: string) {
    const u = await this.repositorio.transacao(
      tenant,
      async (tx) =>
        (await tx.listar<Usuario>("usuario")).find((u) => u.site === site && u.login === login.trim().toLowerCase()) ??
        null,
    );
    const hash = u?.senhaHash ?? `00000000000000000000000000000000:${"00".repeat(64)}`;
    const ok = await conferir(senha, hash);
    if (!u?.ativo || !ok) return null;
    // Retorno conservador: esta revisão não conhece a validação do fator e não pode ignorá-lo.
    const fator = await this.repositorio.transacao(tenant, (tx) => tx.obter<{ ativo: boolean }>("segundo_fator", u.id));
    return fator?.ativo ? null : publico(u);
  }
  async validar(tenant: string, site: string, id: string, versao: number) {
    return this.repositorio.transacao(tenant, async (tx) => {
      const u = await tx.obter<Usuario>("usuario", id);
      return u && u.site === site && u.ativo && u.versao === versao ? publico(u) : null;
    });
  }
  /** Só o nome (para trilhas de auditoria de outros módulos); nada de login, papel ou senha. */
  async nome(tenant: string, id: string): Promise<string | null> {
    return this.repositorio.transacao(tenant, async (tx) => (await tx.obter<Usuario>("usuario", id))?.nome ?? null);
  }
  async listar(tenant: string, site: string) {
    return this.repositorio.transacao(tenant, async (tx) =>
      (await tx.listar<Usuario>("usuario")).filter((u) => u.site === site).map(publico),
    );
  }
  async criar(tenant: string, site: string, ator: string, entrada: z.infer<typeof novoUsuario>) {
    const dados = novoUsuario.parse(entrada);
    const senhaHash = await hashSenha(dados.senha);
    return this.repositorio.transacao(tenant, async (tx) => {
      await this.exigirAdmin(tx, site, ator);
      if ((await tx.listar<Usuario>("usuario")).some((u) => u.site === site && u.login === dados.login))
        throw new Error("Usuário já cadastrado.");
      const u: Usuario = {
        id: randomUUID(),
        site,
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
      if (!u || u.site !== site) throw new Error("Usuário não encontrado.");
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
          (v) => v.site === site && v.id !== id && v.ativo && v.perfil === "administrador",
        )
      )
        throw new Error("Não é possível desativar ou rebaixar o último administrador.");
      await tx.salvar("usuario", id, null, novo);
      await this.auditar(tx, ator, "usuario.alterado", id);
      return publico(novo);
    });
  }
  async trocarSenha(tenant: string, site: string, id: string, atual: string, nova: string) {
    z.string().min(12).max(200).parse(nova);
    const hash = await hashSenha(nova);
    return this.repositorio.transacao(tenant, async (tx) => {
      const u = await tx.obter<Usuario>("usuario", id);
      if (!u || u.site !== site || !u.ativo || !(await conferir(atual, u.senhaHash)))
        throw new Error("Senha atual incorreta.");
      await tx.salvar("usuario", id, null, { ...u, senhaHash: hash, versao: u.versao + 1 });
      await this.auditar(tx, id, "usuario.senha.alterada", id);
      return { ok: true };
    });
  }
}
