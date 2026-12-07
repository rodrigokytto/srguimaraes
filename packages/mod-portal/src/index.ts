import { createHash, randomBytes, randomUUID, scrypt, timingSafeEqual } from "node:crypto";
import { isDeepStrictEqual, promisify } from "node:util";
import type { RepositorioRegistros, TransacaoRegistros } from "@plataforma/db";
import { definirModulo, router } from "@plataforma/modulo-sdk";
import { z } from "zod";

import { type ContratoLocacao, dadosLocacao } from "./locacao-cadastro.ts";
import {
  competenciaLocacaoEntrada,
  type DespesaLocacao,
  decisaoDespesaLocacao,
  despesaLocacaoEntrada,
  fechamentoLocacaoEntrada,
  publicarLocacaoEntrada,
  type ReaberturaLocacao,
  reaberturaLocacaoEntrada,
} from "./locacao-operacao.ts";
import { simularRepasseLocacao } from "./locacao-repasse.ts";

export {
  competenciaLocacaoEntrada,
  decisaoDespesaLocacao,
  despesaLocacaoEntrada,
  fechamentoLocacaoEntrada,
  reaberturaLocacaoEntrada,
} from "./locacao-operacao.ts";

import type { DossieCredito } from "./credito.ts";
import { ErroPortal } from "./erro.ts";
import { entradaMensalidades, parcelasMensais } from "./recorrencia.ts";

export * from "./bancos.ts";
export * from "./credito.ts";
export * from "./emissao.ts";
export { ErroPortal } from "./erro.ts";
export * from "./inteligencia-credito.ts";
export { entradaMensalidades } from "./recorrencia.ts";
export * from "./tipos-bancarios.ts";

import type { EscopoPortal } from "./tipos-bancarios.ts";

const derivar = promisify(scrypt);
const hash = (v: string) => createHash("sha256").update(v).digest("hex");
const dinheiro = z.number().int().positive().max(1_000_000_000_000);
const texto = z.string().trim().min(2).max(200);
const data = z.string().date();
export const entradaCliente = z.object({
  nome: texto,
  login: z
    .string()
    .trim()
    .toLowerCase()
    .regex(/^[a-z0-9._@+-]{3,100}$/),
  papel: z.enum(["locatario", "proprietario", "comprador", "cliente"]),
  pessoaId: z.string().uuid().optional(),
});
export const entradaEdicaoCliente = entradaCliente
  .pick({ nome: true, login: true })
  .extend({ revisao: z.number().int().positive() })
  .strict();
export const entradaEdicaoContrato = z
  .object({
    revisao: z.number().int().positive(),
    referencia: texto,
    titulo: texto,
    inicio: data,
    fim: data.optional(),
    texto: z.string().trim().min(10).max(100000),
  })
  .strict()
  .refine((v) => !v.fim || v.fim >= v.inicio, "Fim anterior ao início.");
export const entradaManutencaoDocumento = z.discriminatedUnion("acao", [
  z
    .object({
      revisao: z.number().int().positive(),
      acao: z.literal("renomear"),
      nome: z
        .string()
        .trim()
        .min(5)
        .max(100)
        .regex(/^[^/\\<>:]+\.pdf$/i),
    })
    .strict(),
  z.object({ revisao: z.number().int().positive(), acao: z.enum(["arquivar", "restaurar"]) }).strict(),
]);
export const entradaContrato = z
  .object({
    clienteId: z.string().uuid(),
    referencia: texto,
    titulo: texto,
    inicio: data,
    fim: data.optional(),
    texto: z.string().trim().min(10).max(100000),
    negocioImobiliario: z.object({ imovelId: z.string().uuid(), valorNegocioCentavos: dinheiro }).strict().optional(),
  })
  .refine((v) => !v.fim || v.fim >= v.inicio, "Fim anterior ao início.");
export const entradaDocumento = z.object({
  clienteId: z.string().uuid(),
  contratoId: z.string().uuid().optional(),
  nome: z
    .string()
    .trim()
    .min(3)
    .max(100)
    .regex(/^[^/\\<>:]+\.pdf$/i),
  base64: z.string().min(12).max(2800000),
});
export const entradaCobranca = z.object({
  clienteId: z.string().uuid(),
  contratoId: z.string().uuid().optional(),
  descricao: texto,
  valorCentavos: dinheiro,
  vencimento: data,
  natureza: z.enum(["receber", "repasse"]),
  classificacao: z.enum(["comissao", "taxa", "terceiros"]).optional(),
  chave: z.string().min(3).max(100).optional(),
});
export const entradaConciliacao = z.object({
  referencia: z.string().trim().min(3).max(150),
  valorCentavos: dinheiro,
  data,
  evidencia: z.string().trim().min(10).max(500),
  tipo: z.enum(["liquidacao", "estorno"]),
});
export const entradaChamado = z.object({
  assunto: texto,
  categoria: z.enum(["financeiro", "manutencao", "contrato", "cadastro", "outro"]),
  mensagem: z.string().trim().min(10).max(5000),
});
export const entradaPagamento = z.object({
  favorecido: texto,
  valorCentavos: dinheiro,
  vencimento: data,
  instrucao: z.string().trim().min(10).max(1000),
  conexaoId: z.string().uuid().optional(),
});
export const decisaoPagamento = z.object({
  acao: z.enum(["aprovar", "rejeitar", "confirmar"]),
  evidencia: z.string().trim().min(10).max(500),
  protocolo: z.string().trim().min(3).max(150).optional(),
});
export const entradaProposta = z
  .object({
    instituicao: texto,
    valorImovelCentavos: dinheiro,
    entradaCentavos: z.number().int().nonnegative(),
    prazoMeses: z.number().int().min(12).max(420),
    taxaAnual: z.number().min(0).max(40),
    sistema: z.enum(["sac", "price"]),
  })
  .refine((v) => v.entradaCentavos < v.valorImovelCentavos, "A entrada deve ser menor que o valor do imóvel.");
export const decisaoProposta = z
  .object({
    situacao: z.enum(["documentacao", "enviada", "aprovada_banco", "recusada_banco", "cancelada"]),
    protocolo: z.string().trim().min(3).max(150).optional(),
    evidencia: z.string().trim().min(10).max(500),
  })
  .refine(
    (v) => !["enviada", "aprovada_banco", "recusada_banco"].includes(v.situacao) || !!v.protocolo,
    "Informe o protocolo da instituição.",
  );
type Cliente = z.infer<typeof entradaCliente> & {
  id: string;
  empresa: string;
  ativo: boolean;
  versao: number;
  criadoEm: string;
  revisaoCadastro?: number;
  senhaHash?: string;
  conviteHash?: string;
  conviteAte?: number;
  /** Conta excluída pelo próprio cliente no app (diretriz 5.1.1(v) da App Store e LGPD art. 18, VI). */
  contaExcluidaEm?: string;
};
export type ClientePublico = Omit<Cliente, "senhaHash" | "conviteHash" | "conviteAte">;
export type SessaoCliente = {
  tenant: string;
  empresa: string;
  clienteId: string;
  versao: number;
  expiraEm: number;
  sessaoId: string;
};
type Contrato = z.infer<typeof entradaContrato> & {
  locacaoOrigem?: ContratoLocacao;
  primeiraCompetencia?: string;
  id: string;
  empresa: string;
  criadoEm: string;
  revisao?: number;
  confirmacao?: { data: string; evidencia: string; autor: string };
};
export type Cobranca = z.infer<typeof entradaCobranca> & {
  id: string;
  empresa: string;
  criadoEm: string;
  cancelada: boolean;
  externa?: { conexaoId: string; id: string; clienteExterno: string };
};
type DocumentoPortal = z.infer<typeof entradaDocumento> & {
  id: string;
  empresa: string;
  criadoEm: string;
  tamanho: number;
  revisao?: number;
  arquivado?: boolean;
};
type Movimento = z.infer<typeof entradaConciliacao> & {
  id: string;
  empresa: string;
  clienteId: string;
  cobrancaId: string;
  origem: "equipe" | "provedor";
  criadoEm: string;
};
type Chamado = z.infer<typeof entradaChamado> & {
  id: string;
  empresa: string;
  clienteId: string;
  situacao: "aberto" | "respondido" | "encerrado";
  criadoEm: string;
  mensagens: { id: string; autor: "cliente" | "equipe"; texto: string; em: string }[];
};
type Pagamento = z.infer<typeof entradaPagamento> & {
  id: string;
  empresa: string;
  solicitante: string;
  revisor?: string;
  situacao: "solicitado" | "aprovado_internamente" | "rejeitado" | "executado_externamente";
  criadoEm: string;
  historico: { id: string; ator: string; acao: string; evidencia: string; protocolo?: string; em: string }[];
};
type Proposta = z.infer<typeof entradaProposta> & {
  id: string;
  empresa: string;
  clienteId: string;
  situacao: "solicitada" | z.infer<typeof decisaoProposta>["situacao"];
  criadoEm: string;
  historico: { id: string; situacao: string; protocolo?: string; evidencia: string; em: string }[];
};
const publico = (c: Cliente): ClientePublico => {
  const { senhaHash, conviteHash, conviteAte, ...r } = c;
  return r;
};
async function senhaHash(senha: string) {
  z.string().min(12).max(200).parse(senha);
  const sal = randomBytes(16).toString("hex");
  return `${sal}:${((await derivar(senha, sal, 64)) as Buffer).toString("hex")}`;
}
async function conferir(senha: string, esperado?: string) {
  if (senha.length > 200) return false;
  const [sal, h] = (esperado ?? `00000000000000000000000000000000:${"00".repeat(64)}`).split(":");
  const a = (await derivar(senha, sal!, 64)) as Buffer;
  const b = Buffer.from(h!, "hex");
  return a.length === b.length && timingSafeEqual(a, b);
}

export class ServicoPortal {
  readonly repositorio: RepositorioRegistros;
  private producao: boolean;
  private agora: () => Date;
  private loginDescontinuado: (login: string) => boolean;
  constructor(
    repositorio: RepositorioRegistros,
    producao: boolean,
    agora = () => new Date(),
    loginDescontinuado: (login: string) => boolean = () => false,
  ) {
    this.repositorio = repositorio;
    this.producao = producao;
    this.agora = agora;
    this.loginDescontinuado = loginDescontinuado;
  }
  get persistente() {
    return this.repositorio.modo === "postgres";
  }
  private gravavel() {
    if (this.producao && !this.persistente) throw new ErroPortal("Portal exige persistência em produção.", 503);
  }
  private async auditar(tx: TransacaoRegistros, e: EscopoPortal, acao: string, alvo: string) {
    await tx.salvar("auditoria", randomUUID(), e.empresa, {
      empresa: e.empresa,
      ator: e.ator,
      acao,
      alvo,
      em: this.agora().toISOString(),
    });
  }
  private async cliente(tx: TransacaoRegistros, empresa: string, id: string) {
    const c = await tx.obter<Cliente>("cliente", id);
    if (!c || c.empresa !== empresa || !c.ativo) throw new ErroPortal("Cliente não disponível.", 404);
    return c;
  }
  private async sessao(tx: TransacaoRegistros, s: SessaoCliente) {
    const guardada = await tx.obter<SessaoCliente>("sessao", s.sessaoId);
    const c = await this.cliente(tx, s.empresa, s.clienteId);
    if (
      this.loginDescontinuado(c.login) ||
      !guardada ||
      guardada.clienteId !== c.id ||
      guardada.empresa !== s.empresa ||
      guardada.expiraEm <= this.agora().getTime() ||
      guardada.versao !== c.versao ||
      s.versao !== c.versao
    )
      throw new ErroPortal("Entre novamente.", 401);
    return c;
  }
  async convidar(e: EscopoPortal, entrada: z.input<typeof entradaCliente>) {
    this.gravavel();
    const d = entradaCliente.parse(entrada);
    const codigo = randomBytes(24).toString("base64url");
    return this.repositorio.transacao(e.tenant, async (tx) => {
      if ((await tx.listar<Cliente>("cliente", e.empresa)).some((c) => c.login === d.login))
        throw new ErroPortal("Login já cadastrado nesta empresa.");
      const c: Cliente = {
        ...d,
        id: randomUUID(),
        empresa: e.empresa,
        ativo: true,
        versao: 1,
        criadoEm: this.agora().toISOString(),
        conviteHash: hash(codigo),
        conviteAte: this.agora().getTime() + 24 * 3600000,
      };
      await tx.salvar("cliente", c.id, e.empresa, c);
      await this.auditar(tx, e, "cliente.convidado", c.id);
      return { cliente: publico(c), codigo, expiraEm: c.conviteAte! };
    });
  }
  async recuperar(e: EscopoPortal, id: string) {
    this.gravavel();
    const codigo = randomBytes(24).toString("base64url");
    return this.repositorio.transacao(e.tenant, async (tx) => {
      const c = await this.cliente(tx, e.empresa, id);
      c.versao++;
      delete c.senhaHash;
      c.conviteHash = hash(codigo);
      c.conviteAte = this.agora().getTime() + 24 * 3600000;
      await tx.salvar("cliente", id, e.empresa, c);
      await this.auditar(tx, e, "cliente.acesso.recuperado", id);
      return { codigo, expiraEm: c.conviteAte };
    });
  }
  async desativar(e: EscopoPortal, id: string) {
    this.gravavel();
    return this.repositorio.transacao(e.tenant, async (tx) => {
      const c = await this.cliente(tx, e.empresa, id);
      c.ativo = false;
      c.versao++;
      await tx.salvar("cliente", id, e.empresa, c);
      await this.auditar(tx, e, "cliente.desativado", id);
      return publico(c);
    });
  }
  async editarCliente(e: EscopoPortal, id: string, entrada: z.input<typeof entradaEdicaoCliente>) {
    this.gravavel();
    const d = entradaEdicaoCliente.parse(entrada);
    return this.repositorio.transacao(e.tenant, async (tx) => {
      const c = await this.cliente(tx, e.empresa, id);
      if ((c.revisaoCadastro ?? 1) !== d.revisao)
        throw new ErroPortal("Cadastro alterado por outra pessoa. Atualize a lista antes de editar.", 409);
      if ((await tx.listar<Cliente>("cliente", e.empresa)).some((x) => x.id !== id && x.login === d.login))
        throw new ErroPortal("Login já cadastrado nesta empresa.", 409);
      if (c.login !== d.login) c.versao++;
      c.nome = d.nome;
      c.login = d.login;
      c.revisaoCadastro = d.revisao + 1;
      await tx.salvar("cliente", id, e.empresa, c);
      await this.auditar(tx, e, "cliente.editado", id);
      return publico(c);
    });
  }
  async reativarCliente(e: EscopoPortal, id: string) {
    this.gravavel();
    return this.repositorio.transacao(e.tenant, async (tx) => {
      const c = await tx.obter<Cliente>("cliente", id, e.empresa);
      if (!c || c.empresa !== e.empresa) throw new ErroPortal("Cliente não disponível.", 404);
      if (c.contaExcluidaEm)
        throw new ErroPortal("O cliente excluiu a própria conta. Para voltar, envie um novo convite.", 409);
      if (c.ativo) throw new ErroPortal("O acesso já está ativo. Atualize a lista.", 409);
      const codigo = randomBytes(24).toString("base64url");
      c.ativo = true;
      c.versao++;
      c.revisaoCadastro = (c.revisaoCadastro ?? 1) + 1;
      delete c.senhaHash;
      c.conviteHash = hash(codigo);
      c.conviteAte = this.agora().getTime() + 24 * 3600000;
      await tx.salvar("cliente", id, e.empresa, c);
      await this.auditar(tx, e, "cliente.reativado", id);
      return { cliente: publico(c), codigo, expiraEm: c.conviteAte };
    });
  }
  async ativar(tenant: string, empresa: string, codigo: string, senha: string) {
    this.gravavel();
    z.string().min(20).max(100).parse(codigo);
    const derivada = await senhaHash(senha);
    return this.repositorio.transacao(tenant, async (tx) => {
      const c = (await tx.listar<Cliente>("cliente", empresa)).find(
        (c) => c.ativo && c.conviteHash === hash(codigo) && (c.conviteAte ?? 0) > this.agora().getTime(),
      );
      if (!c) throw new ErroPortal("Código inválido ou vencido. Solicite novo acesso à equipe.");
      c.senhaHash = derivada;
      delete c.conviteHash;
      delete c.conviteAte;
      c.versao++;
      await tx.salvar("cliente", c.id, empresa, c);
      await this.auditar(tx, { tenant, empresa, ator: c.id }, "cliente.ativado", c.id);
      return publico(c);
    });
  }
  async garantirCliente(
    tenant: string,
    empresa: string,
    dados: {
      nome: string;
      login: string;
      papel: "locatario" | "proprietario" | "comprador" | "cliente";
      senha: string;
      ativo?: boolean;
    },
  ) {
    this.gravavel();
    const loginLimpo = dados.login.trim().toLowerCase();
    const hashDerivado = await senhaHash(dados.senha);
    return this.repositorio.transacao(tenant, async (tx) => {
      const lista = await tx.listar<Cliente>("cliente", empresa);
      const existente = lista.find((c) => c.login === loginLimpo);
      if (existente) {
        existente.nome = dados.nome;
        existente.papel = dados.papel;
        existente.ativo = dados.ativo ?? true;
        existente.senhaHash = hashDerivado;
        delete existente.conviteHash;
        delete existente.conviteAte;
        delete existente.contaExcluidaEm;
        existente.versao++;
        await tx.salvar("cliente", existente.id, empresa, existente);
        await this.auditar(tx, { tenant, empresa, ator: "sistema" }, "cliente.sincronizado", existente.id);
        return publico(existente);
      }
      const c: Cliente = {
        id: randomUUID(),
        empresa,
        nome: dados.nome,
        login: loginLimpo,
        papel: dados.papel,
        ativo: dados.ativo ?? true,
        versao: 1,
        criadoEm: this.agora().toISOString(),
        senhaHash: hashDerivado,
      };
      await tx.salvar("cliente", c.id, empresa, c);
      await this.auditar(tx, { tenant, empresa, ator: "sistema" }, "cliente.criado", c.id);
      return publico(c);
    });
  }
  async entrar(tenant: string, empresa: string, login: string, senha: string) {
    this.gravavel();
    const loginLimpo = login.trim().toLowerCase();
    // Só cliente convidado e ativado entra. Até 27/11/2026 havia logins "mestres" (com nomes de pessoas) que, com a
    // senha do painel ou uma senha fixa no código, criavam cliente e abriam sessão em qualquer empresa.
    const c = await this.repositorio.transacao(
      tenant,
      async (tx) => (await tx.listar<Cliente>("cliente", empresa)).find((item) => item.login === loginLimpo) ?? null,
    );

    const ok = await conferir(senha, c?.senhaHash);
    if (!ok || !c?.ativo || !c.senhaHash || this.loginDescontinuado(c.login)) return null;
    const token = `${tenant}.${randomBytes(32).toString("base64url")}`;
    return this.repositorio.transacao(tenant, async (tx) => {
      const atual = await this.cliente(tx, empresa, c!.id);
      if (atual.versao !== c!.versao) return null;
      const s: SessaoCliente = {
        tenant,
        empresa,
        clienteId: c!.id,
        versao: c!.versao,
        expiraEm: this.agora().getTime() + 2 * 3600000,
        sessaoId: hash(token),
      };
      await tx.salvar("sessao", s.sessaoId, empresa, s);
      await this.auditar(tx, { tenant, empresa, ator: c!.id }, "cliente.login", c!.id);
      return { token, expiraEm: s.expiraEm, cliente: publico(c!) };
    });
  }
  async validar(token?: string): Promise<SessaoCliente | null> {
    if (!token || !/^[\da-f]{8}-[\da-f]{4}-[\da-f]{4}-[\da-f]{4}-[\da-f]{12}\.[\w-]{43}$/i.test(token)) return null;
    try {
      return await this.repositorio.transacao(token.slice(0, 36), async (tx) => {
        const s = await tx.obter<SessaoCliente>("sessao", hash(token));
        if (!s) return null;
        await this.sessao(tx, s);
        return s;
      });
    } catch (e) {
      if (e instanceof ErroPortal) return null;
      throw e;
    }
  }
  async sair(s: SessaoCliente) {
    this.gravavel();
    return this.repositorio.transacao(s.tenant, async (tx) => {
      await tx.salvar("sessao", s.sessaoId, s.empresa, { ...s, expiraEm: 0 });
      return { ok: true };
    });
  }
  async trocarSenha(s: SessaoCliente, atual: string, nova: string) {
    this.gravavel();
    const h = await senhaHash(nova);
    return this.repositorio.transacao(s.tenant, async (tx) => {
      const c = await this.sessao(tx, s);
      if (!(await conferir(atual, c.senhaHash))) throw new ErroPortal("Senha atual incorreta.");
      c.senhaHash = h;
      c.versao++;
      await tx.salvar("cliente", c.id, s.empresa, c);
      await this.auditar(tx, { tenant: s.tenant, empresa: s.empresa, ator: c.id }, "cliente.senha.alterada", c.id);
      return { ok: true };
    });
  }
  /**
   * Exclusão da conta pelo próprio cliente, dentro do app. Confirma a senha, encerra todas as sessões (versão nova)
   * e apaga senha, código de ativação e login; o login fica livre para um novo convite. O nome continua só como
   * vínculo de contratos, recibos e cobranças que a imobiliária precisa guardar por obrigação legal (LGPD art. 16,
   * I; Lei 8.245/1991; prazos fiscais). A equipe vê o pedido na auditoria ("cliente.conta.excluida").
   */
  async excluirConta(s: SessaoCliente, senha: string) {
    this.gravavel();
    return this.repositorio.transacao(s.tenant, async (tx) => {
      const c = await this.sessao(tx, s);
      if (!(await conferir(senha, c.senhaHash))) throw new ErroPortal("Senha incorreta.");
      const em = this.agora().toISOString();
      c.ativo = false;
      c.versao++;
      c.contaExcluidaEm = em;
      c.login = `excluido-${c.id}`;
      delete c.senhaHash;
      delete c.conviteHash;
      delete c.conviteAte;
      await tx.salvar("cliente", c.id, s.empresa, c);
      await tx.salvar("sessao", s.sessaoId, s.empresa, { ...s, expiraEm: 0 });
      await this.auditar(tx, { tenant: s.tenant, empresa: s.empresa, ator: c.id }, "cliente.conta.excluida", c.id);
      return {
        ok: true,
        excluidaEm: em,
        mantidos:
          "Contratos, recibos e cobranças continuam guardados pela imobiliária pelo prazo legal, só para cumprir obrigações legais.",
      };
    });
  }
  async contrato(e: EscopoPortal, entrada: z.input<typeof entradaContrato>) {
    this.gravavel();
    const d = entradaContrato.parse(entrada);
    return this.repositorio.transacao(e.tenant, async (tx) => {
      const participante = await this.cliente(tx, e.empresa, d.clienteId);
      if (d.negocioImobiliario && participante.papel !== "comprador")
        throw new ErroPortal("O contrato de compra e venda exige um cliente com papel de comprador.");
      if ((await tx.listar<Contrato>("contrato", e.empresa)).some((c) => c.referencia === d.referencia))
        throw new ErroPortal("Referência de contrato já cadastrada.");
      const c: Contrato = { ...d, id: randomUUID(), empresa: e.empresa, criadoEm: this.agora().toISOString() };
      await tx.salvar("contrato", c.id, e.empresa, c);
      await this.auditar(tx, e, "contrato.publicado", c.id);
      return c;
    });
  }
  async publicarLocacao(e: EscopoPortal, origem: ContratoLocacao, entrada: z.input<typeof publicarLocacaoEntrada>) {
    this.gravavel();
    const d = publicarLocacaoEntrada.parse(entrada);
    const {
      id: _id,
      revisao: _rev,
      estado: _estado,
      criadoPor: _autor,
      criadoEm: _em,
      atualizadoEm: _atualizado,
      ...dados
    } = origem;
    const termos = dadosLocacao.parse(dados);
    return this.repositorio.transacao(e.tenant, async (tx) => {
      const cliente = await this.cliente(tx, e.empresa, d.clienteId);
      if (
        cliente.papel !== "locatario" ||
        !cliente.pessoaId ||
        !termos.partes.some((p) => p.papel === "locatario" && p.pessoaId === cliente.pessoaId)
      )
        throw new ErroPortal("O acesso do portal deve pertencer ao locatário do cadastro.");
      if (!termos.inicio || !termos.fim || !termos.valorAluguelCentavos || !termos.diaVencimento || !termos.imovelId)
        throw new ErroPortal("Complete imóvel, prazo, aluguel e vencimento.");
      if (d.primeiraCompetencia < termos.inicio.slice(0, 7) || d.primeiraCompetencia > termos.fim.slice(0, 7))
        throw new ErroPortal("Primeira competência fora da vigência.");
      if (termos.taxaPrimeiraLocacaoCentavos === null)
        throw new ErroPortal("Informe a taxa inicial, mesmo quando zero.");
      simularRepasseLocacao(termos, {
        recebidoCentavos: termos.valorAluguelCentavos,
        despesasCentavos: 0,
        primeiraLocacao: false,
      });
      const anteriores = await tx.listar<Contrato>("contrato", e.empresa);
      const anterior = anteriores.find((c) => c.locacaoOrigem?.id === origem.id);
      if (anterior) {
        if (
          !isDeepStrictEqual(anterior.locacaoOrigem, origem) ||
          anterior.clienteId !== d.clienteId ||
          anterior.texto !== d.texto ||
          anterior.titulo !== d.titulo ||
          anterior.primeiraCompetencia !== d.primeiraCompetencia
        )
          throw new ErroPortal(
            "Origem já publicada com outra versão ou condições. Registre aditivo em fluxo próprio.",
            409,
          );
        return anterior;
      }
      if (anteriores.some((c) => c.referencia === termos.referencia))
        throw new ErroPortal("Referência de contrato já cadastrada.", 409);
      const c: Contrato = {
        ...d,
        id: randomUUID(),
        empresa: e.empresa,
        criadoEm: this.agora().toISOString(),
        revisao: 1,
        referencia: termos.referencia,
        inicio: termos.inicio,
        fim: termos.fim,
        locacaoOrigem: structuredClone(origem),
      };
      await tx.salvar("contrato", c.id, e.empresa, c);
      await this.auditar(tx, e, "locacao.publicada", c.id);
      return c;
    });
  }
  async registrarDespesaLocacao(e: EscopoPortal, entrada: z.input<typeof despesaLocacaoEntrada>) {
    this.gravavel();
    const d = despesaLocacaoEntrada.parse(entrada);
    return this.repositorio.transacao(e.tenant, async (tx) => {
      await this.apuracaoLocacao(tx, e, d);
      const chave = hash(`${e.empresa}:${d.id}`);
      const anterior = await tx.obter<DespesaLocacao>("locacao.despesa", chave, e.empresa);
      if (anterior) {
        const {
          autor: _autor,
          em: _em,
          revisao: _revisao,
          situacao: _situacao,
          decisao: _decisao,
          ...original
        } = anterior;
        if (!isDeepStrictEqual(original, d))
          throw new ErroPortal("Identificador da despesa já utilizado com outros dados.", 409);
        return anterior;
      }
      const despesa: DespesaLocacao = {
        ...d,
        autor: e.ator,
        em: this.agora().toISOString(),
        revisao: 1,
        situacao: "pendente",
      };
      await tx.salvar("locacao.despesa", chave, e.empresa, despesa);
      await this.auditar(tx, e, "locacao.despesa.criada", d.id);
      return despesa;
    });
  }
  async decidirDespesaLocacao(e: EscopoPortal, entrada: z.input<typeof decisaoDespesaLocacao>) {
    this.gravavel();
    const d = decisaoDespesaLocacao.parse(entrada);
    return this.repositorio.transacao(e.tenant, async (tx) => {
      const chave = hash(`${e.empresa}:${d.id}`);
      const despesa = await tx.obter<DespesaLocacao>("locacao.despesa", chave, e.empresa);
      if (!despesa) throw new ErroPortal("Despesa indisponível.", 404);
      if (despesa.revisao !== d.revisao) throw new ErroPortal("Despesa alterada. Atualize antes de decidir.", 409);
      if (despesa.situacao !== "pendente" && !(despesa.situacao === "aprovada" && d.acao === "cancelar"))
        throw new ErroPortal("Despesa já decidida.", 409);
      if ((d.acao === "aprovar" || despesa.situacao === "aprovada") && despesa.autor === e.ator)
        throw new ErroPortal("Outro usuário deve conferir esta despesa.", 403);
      const atualizado: DespesaLocacao = {
        ...despesa,
        revisao: d.revisao + 1,
        situacao: d.acao === "aprovar" ? "aprovada" : d.acao === "rejeitar" ? "rejeitada" : "cancelada",
        decisao: { ator: e.ator, motivo: d.motivo, em: this.agora().toISOString() },
      };
      await tx.salvar("locacao.despesa.versao", `${chave}:${despesa.revisao}`, e.empresa, despesa);
      await tx.salvar("locacao.despesa", chave, e.empresa, atualizado);
      await this.auditar(tx, e, `locacao.despesa.${d.acao}`, d.id);
      return atualizado;
    });
  }
  async reabrirLocacao(e: EscopoPortal, entrada: z.input<typeof reaberturaLocacaoEntrada>) {
    this.gravavel();
    const d = reaberturaLocacaoEntrada.parse(entrada);
    return this.repositorio.transacao(e.tenant, async (tx) => {
      const a = await this.apuracaoLocacao(tx, e, d);
      if (a.impressao !== d.impressaoEsperada)
        throw new ErroPortal("A prévia mudou. Apure novamente antes de autorizar.", 409);
      const f = await tx.obter<{ impressao: string; autor: string; revisao?: number }>(
        "locacao.fechamento",
        a.chave,
        e.empresa,
      );
      if (!f || f.impressao !== d.impressaoAnterior) throw new ErroPortal("Fechamento alterado ou indisponível.", 409);
      if (f.autor === e.ator) throw new ErroPortal("Outro usuário deve autorizar a reabertura.", 403);
      if (!a.fechamentoDesatualizado) throw new ErroPortal("Fechamento não possui alterações para revisar.", 409);
      const anterior = await tx.obter<ReaberturaLocacao>("locacao.reabertura", a.chave, e.empresa);
      if (
        anterior?.impressaoAnterior === f.impressao &&
        anterior.revisaoAnterior === (f.revisao ?? 1) &&
        anterior.impressaoNova === a.impressao
      )
        return anterior;
      const r: ReaberturaLocacao = {
        impressaoAnterior: f.impressao,
        impressaoNova: a.impressao,
        revisaoAnterior: f.revisao ?? 1,
        autor: e.ator,
        motivo: d.motivo,
        em: this.agora().toISOString(),
      };
      await tx.salvar("locacao.reabertura", a.chave, e.empresa, r);
      await this.auditar(tx, e, "locacao.fechamento.reabertura", a.chave);
      return r;
    });
  }
  async historicoFechamentoLocacao(e: EscopoPortal, entrada: z.input<typeof competenciaLocacaoEntrada>) {
    const d = competenciaLocacaoEntrada.parse(entrada);
    return this.repositorio.transacao(e.tenant, async (tx) => {
      const a = await this.apuracaoLocacao(tx, e, d);
      type Versao = {
        id: string;
        contratoId: string;
        competencia: string;
        impressao: string;
        revisao?: number;
        autor: string;
        em: string;
      };
      const anterior = await tx.obter<Versao>("locacao.fechamento", a.chave, e.empresa);
      const versoes = (await tx.listar<Versao>("locacao.fechamento.versao", e.empresa)).filter((v) => v.id === a.chave);
      if (anterior) versoes.push(anterior);
      await this.auditar(tx, e, "locacao.fechamento.historico", a.chave);
      return versoes
        .map((v) => ({ revisao: v.revisao ?? 1, impressao: v.impressao, autor: v.autor, em: v.em }))
        .sort((a, b) => b.revisao - a.revisao)
        .slice(0, 50);
    });
  }
  private async apuracaoLocacao(tx: TransacaoRegistros, e: EscopoPortal, d: z.infer<typeof competenciaLocacaoEntrada>) {
    const contrato = await tx.obter<Contrato>("contrato", d.contratoId, e.empresa);
    if (!contrato?.locacaoOrigem || !contrato.confirmacao)
      throw new ErroPortal("Selecione locação vinculada e conferida.");
    const cobrancas = (await tx.listar<Cobranca>("cobranca", e.empresa)).filter(
      (c) => c.contratoId === contrato.id && c.chave === `locacao:${contrato.id}:${d.competencia}`,
    );
    if (cobrancas.length !== 1 || cobrancas[0]!.cancelada) throw new ErroPortal("Competência sem mensalidade válida.");
    const cobranca = cobrancas[0]!;
    const movimentos = (await tx.listar<Movimento>("movimento", e.empresa))
      .filter((m) => m.cobrancaId === cobranca.id)
      .sort((a, b) => a.id.localeCompare(b.id));
    const recebidoCentavos = movimentos.reduce(
      (s, m) => s + (m.tipo === "liquidacao" ? m.valorCentavos : -m.valorCentavos),
      0,
    );
    const despesas = (await tx.listar<DespesaLocacao>("locacao.despesa", e.empresa))
      .filter((x) => x.contratoId === contrato.id && x.competencia === d.competencia)
      .sort((a, b) => a.id.localeCompare(b.id));
    const soma = despesas
      .filter((x) => x.situacao === "aprovada")
      .reduce((total, x) => total + BigInt(x.valorCentavos), 0n);
    const despesasCentavos = Number(soma);
    const despesasPendentes = despesas.filter((x) => x.situacao === "pendente").length;
    const impressao = hash(
      JSON.stringify({
        cobranca,
        movimentos,
        despesas,
        origem: contrato.locacaoOrigem,
        primeira: contrato.primeiraCompetencia,
      }),
    );
    const chave = hash(`${e.empresa}:${contrato.id}:${d.competencia}`);
    const anterior = await tx.obter<{ id: string; impressao: string; revisao?: number }>(
      "locacao.fechamento",
      chave,
      e.empresa,
    );
    const reabertura = await tx.obter<ReaberturaLocacao>("locacao.reabertura", chave, e.empresa);
    const reaberturaAutorizada =
      !!anterior &&
      reabertura?.impressaoAnterior === anterior.impressao &&
      reabertura.revisaoAnterior === (anterior.revisao ?? 1) &&
      reabertura.impressaoNova === impressao;
    let resultado: Omit<ReturnType<typeof simularRepasseLocacao>, "modo" | "aviso"> | null = null;
    let pendencia: string | null = null;
    try {
      if (soma > 1000000000000n) throw new ErroPortal("Total de despesas superior ao limite permitido.");
      const {
        modo: _modo,
        aviso: _aviso,
        ...valores
      } = simularRepasseLocacao(contrato.locacaoOrigem, {
        recebidoCentavos,
        despesasCentavos,
        primeiraLocacao: d.competencia === contrato.primeiraCompetencia,
      });
      resultado = valores;
    } catch (erro) {
      pendencia = erro instanceof Error ? erro.message : "Não foi possível calcular.";
    }
    return {
      contratoId: contrato.id,
      competencia: d.competencia,
      origemRevisao: contrato.locacaoOrigem.revisao,
      cobrancaId: cobranca.id,
      valorCentavos: cobranca.valorCentavos,
      recebidoCentavos,
      movimentos: movimentos.map(({ id, valorCentavos, data, tipo, origem, referencia }) => ({
        id,
        valorCentavos,
        data,
        tipo,
        origem,
        referencia,
      })),
      impressao,
      chave,
      resultado,
      pendencia,
      despesas,
      despesasPendentes,
      reaberturaAutorizada,
      fechamentoImpressao: anterior?.impressao ?? null,
      fechamentoRevisao: anterior?.revisao ?? (anterior ? 1 : 0),
      fechamentoId: reaberturaAutorizada ? null : (anterior?.id ?? null),
      fechamentoDesatualizado: !!anterior && anterior.impressao !== impressao,
    };
  }
  async apurarLocacao(e: EscopoPortal, entrada: z.input<typeof competenciaLocacaoEntrada>) {
    const d = competenciaLocacaoEntrada.parse(entrada);
    return this.repositorio.transacao(e.tenant, async (tx) => {
      const a = await this.apuracaoLocacao(tx, e, d);
      await this.auditar(tx, e, "locacao.apuracao.consultada", d.contratoId);
      return a;
    });
  }
  async fecharLocacao(e: EscopoPortal, entrada: z.input<typeof fechamentoLocacaoEntrada>) {
    this.gravavel();
    const d = fechamentoLocacaoEntrada.parse(entrada);
    return this.repositorio.transacao(e.tenant, async (tx) => {
      const a = await this.apuracaoLocacao(tx, e, d);
      if (a.impressao !== d.impressaoEsperada)
        throw new ErroPortal("A prévia mudou. Apure novamente antes de confirmar.", 409);
      if (a.fechamentoDesatualizado && !a.reaberturaAutorizada)
        throw new ErroPortal("Movimentos alterados após fechamento. Revisão e ajuste necessários.", 409);
      if (a.despesasPendentes) throw new ErroPortal("Há despesas pendentes de decisão.");
      if (!a.resultado || a.recebidoCentavos !== a.valorCentavos || !a.movimentos.length)
        throw new ErroPortal("Liquidação integral e deduções válidas são necessárias para fechar.");
      const r = {
        id: a.chave,
        impressao: a.impressao,
        contratoId: d.contratoId,
        competencia: d.competencia,
        origemRevisao: a.origemRevisao,
        movimentos: a.movimentos,
        resultado: a.resultado,
        despesas: a.despesas,
        revisao: a.fechamentoRevisao + 1,
        situacao: "aguarda_fiscal_e_autorizacao" as const,
        autor: e.ator,
        em: this.agora().toISOString(),
      };
      const anterior = await tx.obter<typeof r>("locacao.fechamento", a.chave, e.empresa);
      if (anterior && !a.reaberturaAutorizada) return anterior;
      if (anterior)
        await tx.salvar("locacao.fechamento.versao", `${a.chave}:${anterior.revisao ?? 1}`, e.empresa, anterior);
      await tx.salvar("locacao.fechamento", a.chave, e.empresa, r);
      await this.auditar(tx, e, "locacao.fechamento.registrado", r.id);
      return r;
    });
  }
  async editarContrato(e: EscopoPortal, id: string, entrada: z.input<typeof entradaEdicaoContrato>) {
    this.gravavel();
    const d = entradaEdicaoContrato.parse(entrada);
    return this.repositorio.transacao(e.tenant, async (tx) => {
      const c = await tx.obter<Contrato>("contrato", id, e.empresa);
      if (!c || c.empresa !== e.empresa) throw new ErroPortal("Contrato não disponível.", 404);
      if (c.locacaoOrigem) throw new ErroPortal("Cópia locatícia imutável. Registre aditivo em fluxo próprio.", 409);
      if (c.confirmacao)
        throw new ErroPortal("Contrato conferido não pode ser sobrescrito. Registre um novo contrato ou aditivo.", 409);
      if ((c.revisao ?? 1) !== d.revisao)
        throw new ErroPortal("Contrato alterado. Atualize a lista antes de editar.", 409);
      if ((await tx.listar<Contrato>("contrato", e.empresa)).some((x) => x.id !== id && x.referencia === d.referencia))
        throw new ErroPortal("Referência de contrato já cadastrada.", 409);
      await tx.salvar("contrato.versao", randomUUID(), e.empresa, {
        contrato: c,
        autor: e.ator,
        em: this.agora().toISOString(),
      });
      const { revisao, ...campos } = d;
      const atualizado: Contrato = { ...c, ...campos, fim: d.fim, revisao: revisao + 1 };
      await tx.salvar("contrato", id, e.empresa, atualizado);
      await this.auditar(tx, e, "contrato.editado", id);
      return atualizado;
    });
  }
  async versoesContrato(e: EscopoPortal, id: string) {
    return this.repositorio.transacao(e.tenant, async (tx) => {
      const c = await tx.obter<Contrato>("contrato", id, e.empresa);
      if (!c || c.empresa !== e.empresa) throw new ErroPortal("Contrato não disponível.", 404);
      const versoes = (await tx.listar<{ contrato: Contrato; autor: string; em: string }>("contrato.versao", e.empresa))
        .filter((v) => v.contrato.id === id)
        .sort((a, b) => (b.contrato.revisao ?? 1) - (a.contrato.revisao ?? 1));
      return { total: versoes.length, versoes: versoes.slice(0, 10) };
    });
  }
  async manterDocumento(e: EscopoPortal, id: string, entrada: z.input<typeof entradaManutencaoDocumento>) {
    this.gravavel();
    const d = entradaManutencaoDocumento.parse(entrada);
    return this.repositorio.transacao(e.tenant, async (tx) => {
      const doc = await tx.obter<DocumentoPortal>("documento", id, e.empresa);
      if (!doc || doc.empresa !== e.empresa) throw new ErroPortal("Documento não disponível.", 404);
      if ((doc.revisao ?? 1) !== d.revisao)
        throw new ErroPortal("Documento alterado. Atualize a lista antes de continuar.", 409);
      if (d.acao === "renomear") doc.nome = d.nome;
      else doc.arquivado = d.acao === "arquivar";
      doc.revisao = d.revisao + 1;
      await tx.salvar("documento", id, e.empresa, doc);
      await this.auditar(tx, e, `documento.${d.acao}`, id);
      const { base64, ...meta } = doc;
      return meta;
    });
  }
  async confirmarContrato(e: EscopoPortal, id: string, entrada: { data: string; evidencia: string; revisao?: number }) {
    this.gravavel();
    const d = z
      .object({ data, evidencia: z.string().trim().min(10).max(500), revisao: z.number().int().positive().optional() })
      .parse(entrada);
    if (d.data > this.agora().toISOString().slice(0, 10)) throw new ErroPortal("Confirmação não pode estar no futuro.");
    return this.repositorio.transacao(e.tenant, async (tx) => {
      const c = await tx.obter<Contrato>("contrato", id);
      if (!c || c.empresa !== e.empresa) throw new ErroPortal("Contrato não disponível.", 404);
      if ((d.revisao ?? 1) !== (c.revisao ?? 1))
        throw new ErroPortal("Contrato alterado. Confira a versão atual antes de confirmar.", 409);
      if (c.confirmacao && (c.confirmacao.data !== d.data || c.confirmacao.evidencia !== d.evidencia))
        throw new ErroPortal("Confirmação já registrada com outros dados.", 409);
      if (!c.confirmacao) {
        c.confirmacao = { data: d.data, evidencia: d.evidencia, autor: e.ator };
        await tx.salvar("contrato", id, e.empresa, c);
        await this.auditar(tx, e, "contrato.confirmado", id);
      }
      return { id, confirmado: true };
    });
  }
  async fechamento(tenant: string, empresa: string, id: string) {
    return this.repositorio.transacao(tenant, async (tx) => {
      const c = await tx.obter<Contrato>("contrato", id);
      if (!c || c.empresa !== empresa) return null;
      const cliente = await tx.obter<Cliente>("cliente", c.clienteId);
      if (!cliente || cliente.empresa !== empresa) return null;
      const cobrancas = (await tx.listar<Cobranca>("cobranca", empresa)).filter(
        (cobranca) =>
          cobranca.contratoId === id &&
          cobranca.natureza === "receber" &&
          ["comissao", "taxa"].includes(cobranca.classificacao ?? ""),
      );
      let receitaLiquidaCentavos = 0;
      for (const cobranca of cobrancas) receitaLiquidaCentavos += await this.liquidado(tx, cobranca);
      return {
        contratoId: id,
        clienteId: c.clienteId,
        pessoaId: cliente.pessoaId ?? null,
        confirmado: !!c.confirmacao,
        receitaLiquidaCentavos,
      };
    });
  }
  /**
   * Histórico de pagamento de aluguel de uma pessoa do Cliente 360, para a mesa de crédito (fonte
   * `historico_locacao`). Usa só cobranças de locação (`locacao:<contrato>:<competência>`) de clientes do portal com
   * papel locatário vinculados à pessoa, em todas as empresas do tenant. Uma competência conta como paga na data em
   * que as liquidações (menos estornos) cobrem o valor; o atraso é essa data menos o vencimento. Competências ainda
   * não vencidas ficam de fora. Não devolve nomes, contratos nem valores individuais.
   */
  async historicoPagamentosLocacao(tenant: string, pessoaId: string) {
    const hoje = this.agora().toLocaleDateString("en-CA", { timeZone: "America/Cuiaba" });
    return this.repositorio.transacao(tenant, async (tx) => {
      const clientes = (await tx.listar<Cliente>("cliente")).filter(
        (c) => c.pessoaId === pessoaId && c.papel === "locatario",
      );
      const ids = new Set(clientes.map((c) => c.id));
      const cobrancas = ids.size
        ? (await tx.listar<Cobranca>("cobranca")).filter(
            (c) => ids.has(c.clienteId) && !c.cancelada && c.chave?.startsWith("locacao:") && c.vencimento <= hoje,
          )
        : [];
      const movimentos = cobrancas.length ? await tx.listar<Movimento>("movimento") : [];
      const dias = (a: string, b: string) =>
        Math.round((Date.parse(`${b}T12:00:00Z`) - Date.parse(`${a}T12:00:00Z`)) / 864e5);
      let emDia = 0,
        atraso1a30 = 0,
        atrasoMais30 = 0,
        emAberto = 0,
        somaAtraso = 0,
        pagas = 0,
        valores = 0;
      for (const c of cobrancas) {
        valores += c.valorCentavos;
        const ms = movimentos
          .filter((m) => m.cobrancaId === c.id)
          .sort((a, b) => a.data.localeCompare(b.data) || a.criadoEm.localeCompare(b.criadoEm));
        let saldo = 0,
          quitadaEm: string | null = null;
        for (const m of ms) {
          saldo += m.tipo === "liquidacao" ? m.valorCentavos : -m.valorCentavos;
          if (saldo >= c.valorCentavos) quitadaEm ??= m.data;
          else quitadaEm = null;
        }
        if (!quitadaEm) {
          emAberto++;
          continue;
        }
        const atraso = Math.max(0, dias(c.vencimento, quitadaEm));
        pagas++;
        somaAtraso += atraso;
        if (atraso === 0) emDia++;
        else if (atraso <= 30) atraso1a30++;
        else atrasoMais30++;
      }
      const competencias = cobrancas.map((c) => c.vencimento.slice(0, 7)).sort();
      return {
        contratos: new Set(cobrancas.map((c) => c.contratoId)).size,
        competencias: cobrancas.length,
        emDia,
        atraso1a30,
        atrasoMais30,
        emAberto,
        mediaDiasAtraso: pagas ? Math.round((somaAtraso / pagas) * 10) / 10 : 0,
        aluguelMedioCentavos: cobrancas.length ? Math.round(valores / cobrancas.length) : 0,
        desde: competencias[0] ?? null,
        ate: competencias.at(-1) ?? null,
      };
    });
  }
  async historicoImobiliario(tenant: string, empresa: string) {
    return this.repositorio.transacao(tenant, async (tx) => {
      const contratos = await tx.listar<Contrato>("contrato", empresa);
      const clientes = new Map((await tx.listar<Cliente>("cliente", empresa)).map((c) => [c.id, c]));
      const confirmados = contratos.filter((c) => c.confirmacao);
      const validos = confirmados.filter(
        (c) => c.negocioImobiliario && clientes.get(c.clienteId)?.papel === "comprador",
      );
      return {
        itens: validos.map((c) => ({
          contratoId: c.id,
          imovelId: c.negocioImobiliario!.imovelId,
          confirmadoEm: c.confirmacao!.data,
          valorNegocioCentavos: c.negocioImobiliario!.valorNegocioCentavos,
        })),
        semVinculo: confirmados.length - validos.length,
      };
    });
  }
  async compradorContrato(e: EscopoPortal, contratoId: string) {
    return this.repositorio.transacao(e.tenant, async (tx) => {
      const c = await tx.obter<Contrato>("contrato", contratoId, e.empresa);
      if (!c?.confirmacao || !c.negocioImobiliario || c.empresa !== e.empresa)
        throw new ErroPortal("Contrato imobiliário confirmado não encontrado.", 404);
      const cliente = await this.cliente(tx, e.empresa, c.clienteId);
      if (cliente.papel !== "comprador") throw new ErroPortal("Vínculo de comprador não confirmado.");
      await this.auditar(tx, e, "grafo.comprador.consultado", contratoId);
      return {
        contratoId: c.id,
        nome: cliente.nome,
        pessoaId: cliente.pessoaId ?? null,
        confirmadoEm: c.confirmacao.data,
      };
    });
  }
  async publicarDocumento(e: EscopoPortal, entrada: z.input<typeof entradaDocumento>) {
    this.gravavel();
    const d = entradaDocumento.parse(entrada);
    const bytes = Buffer.from(d.base64, "base64");
    if (
      bytes.length > 2 * 1024 * 1024 ||
      bytes.subarray(0, 5).toString() !== "%PDF-" ||
      bytes.toString("base64") !== d.base64
    )
      throw new ErroPortal("Envie PDF válido com até 2 MB.");
    return this.repositorio.transacao(e.tenant, async (tx) => {
      await this.cliente(tx, e.empresa, d.clienteId);
      if (d.contratoId) {
        const c = await tx.obter<Contrato>("contrato", d.contratoId);
        if (!c || c.empresa !== e.empresa || c.clienteId !== d.clienteId)
          throw new ErroPortal("Contrato não disponível.", 404);
      }
      const doc: DocumentoPortal = {
        ...d,
        id: randomUUID(),
        empresa: e.empresa,
        criadoEm: this.agora().toISOString(),
        tamanho: bytes.length,
      };
      await tx.salvar("documento", doc.id, e.empresa, doc);
      await this.auditar(tx, e, "documento.publicado", doc.id);
      const { base64, ...meta } = doc;
      return meta;
    });
  }
  async baixarDocumento(s: SessaoCliente, id: string) {
    return this.repositorio.transacao(s.tenant, async (tx) => {
      await this.sessao(tx, s);
      const doc = await tx.obter<DocumentoPortal>("documento", id);
      if (!doc || doc.arquivado || doc.empresa !== s.empresa || doc.clienteId !== s.clienteId)
        throw new ErroPortal("Documento não disponível.", 404);
      return doc;
    });
  }
  private async prepararMensalidades(tx: TransacaoRegistros, e: EscopoPortal, d: z.infer<typeof entradaMensalidades>) {
    const contrato = await tx.obter<Contrato>("contrato", d.contratoId, e.empresa);
    if (!contrato || contrato.empresa !== e.empresa) throw new ErroPortal("Contrato não disponível.", 404);
    if ((contrato.revisao ?? 1) !== d.revisaoContrato)
      throw new ErroPortal("O contrato mudou. Atualize a lista e confira novamente.", 409);
    if (!contrato.confirmacao) throw new ErroPortal("Confira o contrato antes de gerar mensalidades.");
    const cliente = await this.cliente(tx, e.empresa, contrato.clienteId);
    if (cliente.papel !== "locatario") throw new ErroPortal("Selecione contrato de locatário.");
    if (
      contrato.locacaoOrigem &&
      (d.valorCentavos !== contrato.locacaoOrigem.valorAluguelCentavos ||
        d.diaVencimento !== contrato.locacaoOrigem.diaVencimento)
    )
      throw new ErroPortal("Valor e vencimento devem coincidir com os termos da locação publicada.");
    if (contrato.primeiraCompetencia && d.competenciaInicial < contrato.primeiraCompetencia)
      throw new ErroPortal("Competência anterior à primeira competência contratada.");
    const parcelas = parcelasMensais(d);
    if (parcelas.some((p) => p.vencimento < contrato.inicio || (contrato.fim && p.vencimento > contrato.fim)))
      throw new ErroPortal(
        "Os vencimentos devem estar dentro do período do contrato. Confira valores e proporcionalidade manualmente.",
      );
    const existentes = new Map((await tx.listar<Cobranca>("cobranca", e.empresa)).map((c) => [c.chave, c]));
    const itens = parcelas.map((p) => {
      const dados = {
        clienteId: contrato.clienteId,
        contratoId: contrato.id,
        descricao: `Aluguel · ${p.competencia}`,
        valorCentavos: p.valorCentavos,
        vencimento: p.vencimento,
        natureza: "receber" as const,
        classificacao: "terceiros" as const,
        chave: p.chave,
      };
      const anterior = existentes.get(p.chave);
      if (
        anterior &&
        (anterior.cancelada || Object.entries(dados).some(([k, v]) => anterior[k as keyof Cobranca] !== v))
      )
        throw new ErroPortal(
          `Competência ${p.competencia} já registrada com divergência ou cancelada. Confira a cobrança existente.`,
          409,
        );
      return { parcela: p, dados, anterior };
    });
    return itens;
  }
  async preverMensalidades(e: EscopoPortal, entrada: z.input<typeof entradaMensalidades>) {
    const d = entradaMensalidades.parse(entrada);
    return this.repositorio.transacao(e.tenant, async (tx) => {
      const itens = await this.prepararMensalidades(tx, e, d);
      return {
        parcelas: itens.map((i) => ({ ...i.parcela, existente: !!i.anterior })),
        totalCentavos: d.quantidade * d.valorCentavos,
      };
    });
  }
  async gerarMensalidades(e: EscopoPortal, entrada: z.input<typeof entradaMensalidades>) {
    this.gravavel();
    const d = entradaMensalidades.parse(entrada);
    return this.repositorio.transacao(e.tenant, async (tx) => {
      const itens = await this.prepararMensalidades(tx, e, d);
      const cobrancas: Cobranca[] = [];
      for (const item of itens) {
        if (item.anterior) {
          cobrancas.push(item.anterior);
          continue;
        }
        const c: Cobranca = {
          ...item.dados,
          id: randomUUID(),
          empresa: e.empresa,
          criadoEm: this.agora().toISOString(),
          cancelada: false,
        };
        await tx.salvar("cobranca", c.id, e.empresa, c);
        await this.auditar(tx, e, "locacao.mensalidade.criada", c.id);
        cobrancas.push(c);
      }
      return cobrancas;
    });
  }
  async cobrar(e: EscopoPortal, entrada: z.input<typeof entradaCobranca>) {
    this.gravavel();
    const d = entradaCobranca.parse(entrada);
    return this.repositorio.transacao(e.tenant, async (tx) => {
      await this.cliente(tx, e.empresa, d.clienteId);
      if (d.contratoId) {
        const c = await tx.obter<Contrato>("contrato", d.contratoId);
        if (!c || c.empresa !== e.empresa || c.clienteId !== d.clienteId)
          throw new ErroPortal("Contrato não disponível.", 404);
      }
      if (d.chave) {
        const anterior = (await tx.listar<Cobranca>("cobranca", e.empresa)).find((c) => c.chave === d.chave);
        if (anterior) {
          const { id, empresa, criadoEm, cancelada, externa, ...orig } = anterior;
          if (JSON.stringify(orig) !== JSON.stringify(d))
            throw new ErroPortal("Chave de cobrança já utilizada com outros dados.", 409);
          return anterior;
        }
      }
      const c: Cobranca = {
        ...d,
        id: randomUUID(),
        empresa: e.empresa,
        criadoEm: this.agora().toISOString(),
        cancelada: false,
      };
      await tx.salvar("cobranca", c.id, e.empresa, c);
      await this.auditar(tx, e, "cobranca.criada", c.id);
      return c;
    });
  }
  private async obterCobranca(tx: TransacaoRegistros, empresa: string, id: string) {
    const c = await tx.obter<Cobranca>("cobranca", id);
    if (!c || c.empresa !== empresa) throw new ErroPortal("Cobrança não disponível.", 404);
    return c;
  }
  private async liquidado(tx: TransacaoRegistros, c: Cobranca) {
    return (await tx.listar<Movimento>("movimento", c.empresa))
      .filter((m) => m.cobrancaId === c.id)
      .reduce((a, m) => a + (m.tipo === "liquidacao" ? m.valorCentavos : -m.valorCentavos), 0);
  }
  async cancelarCobranca(e: EscopoPortal, id: string, motivo: string, confirmadoProvedor = false) {
    this.gravavel();
    z.string().trim().min(10).max(500).parse(motivo);
    return this.repositorio.transacao(e.tenant, async (tx) => {
      const c = await this.obterCobranca(tx, e.empresa, id);
      if (!c.externa && (await tx.obter("emissao", id)))
        throw new ErroPortal("Consulte o resultado da emissão antes de cancelar.");
      if (c.externa && !confirmadoProvedor) throw new ErroPortal("Cancele primeiro no provedor e concilie a situação.");
      if (await this.liquidado(tx, c))
        throw new ErroPortal("Cobrança possui liquidação. Confira o estorno antes de cancelar.");
      c.cancelada = true;
      await tx.salvar("cobranca", id, e.empresa, c);
      await this.auditar(tx, e, "cobranca.cancelada", id);
      await tx.salvar("cancelamento", id, e.empresa, { id, motivo, ator: e.ator, em: this.agora().toISOString() });
      return c;
    });
  }
  async conciliar(
    e: EscopoPortal,
    id: string,
    entrada: z.input<typeof entradaConciliacao>,
    origem: "equipe" | "provedor" = "equipe",
  ) {
    this.gravavel();
    const d = entradaConciliacao.parse(entrada);
    return this.repositorio.transacao(e.tenant, async (tx) => {
      const c = await this.obterCobranca(tx, e.empresa, id);
      const chave = hash(`${e.empresa}:${d.referencia}`);
      const antigo = await tx.obter<Movimento>("movimento", chave);
      if (antigo) {
        if (
          antigo.cobrancaId !== id ||
          antigo.valorCentavos !== d.valorCentavos ||
          antigo.tipo !== d.tipo ||
          antigo.data !== d.data ||
          antigo.origem !== origem
        )
          throw new ErroPortal("Referência de conciliação conflitante.", 409);
        return antigo;
      }
      if (!c.externa && (await tx.obter("emissao", id)))
        throw new ErroPortal("Emissão em conferência; consulte o provedor antes de conciliar.");
      if (c.externa && origem !== "provedor")
        throw new ErroPortal("Cobrança integrada exige conciliação pelo provedor.");
      if (c.cancelada) throw new ErroPortal("Cobrança cancelada.");
      if (d.data > this.agora().toISOString().slice(0, 10))
        throw new ErroPortal("Liquidação não pode estar no futuro.");
      const liquidado = await this.liquidado(tx, c);
      if (d.tipo === "liquidacao" && liquidado + d.valorCentavos > c.valorCentavos)
        throw new ErroPortal("Valor excede o saldo da cobrança.");
      if (d.tipo === "estorno" && d.valorCentavos > liquidado)
        throw new ErroPortal("Estorno excede o valor liquidado.");
      const m: Movimento = {
        ...d,
        id: chave,
        empresa: e.empresa,
        clienteId: c.clienteId,
        cobrancaId: c.id,
        origem,
        criadoEm: this.agora().toISOString(),
      };
      await tx.salvar("movimento", chave, e.empresa, m);
      await this.auditar(tx, e, `cobranca.${d.tipo}`, c.id);
      return m;
    });
  }
  async vincularExterna(e: EscopoPortal, id: string, externa: NonNullable<Cobranca["externa"]>) {
    this.gravavel();
    return this.repositorio.transacao(e.tenant, async (tx) => {
      const c = await this.obterCobranca(tx, e.empresa, id);
      if (await tx.obter("emissao", id))
        throw new ErroPortal("Use a consulta da emissão para recuperar o vínculo oficial.");
      if (c.cancelada || (await this.liquidado(tx, c)))
        throw new ErroPortal("Vincule somente cobranças abertas sem liquidação.");
      if (c.natureza !== "receber") throw new ErroPortal("Integração de cobrança só para recebimentos.");
      if (
        (await tx.listar<Cobranca>("cobranca", e.empresa)).some(
          (v) => v.id !== id && v.externa?.conexaoId === externa.conexaoId && v.externa.id === externa.id,
        )
      )
        throw new ErroPortal("Pagamento externo já vinculado.");
      if (c.externa && JSON.stringify(c.externa) !== JSON.stringify(externa))
        throw new ErroPortal("Não é possível substituir um vínculo externo.");
      c.externa = externa;
      await tx.salvar("cobranca", id, e.empresa, c);
      await this.auditar(tx, e, "cobranca.vinculada", id);
      return c;
    });
  }
  async buscarCobranca(e: EscopoPortal, id: string) {
    return this.repositorio.transacao(e.tenant, (tx) => this.obterCobranca(tx, e.empresa, id));
  }
  async chamado(s: SessaoCliente, entrada: z.input<typeof entradaChamado>) {
    this.gravavel();
    const d = entradaChamado.parse(entrada);
    return this.repositorio.transacao(s.tenant, async (tx) => {
      await this.sessao(tx, s);
      const em = this.agora().toISOString();
      const c: Chamado = {
        ...d,
        id: randomUUID(),
        empresa: s.empresa,
        clienteId: s.clienteId,
        situacao: "aberto",
        criadoEm: em,
        mensagens: [{ id: randomUUID(), autor: "cliente", texto: d.mensagem, em }],
      };
      await tx.salvar("chamado", c.id, s.empresa, c);
      await this.auditar(tx, { tenant: s.tenant, empresa: s.empresa, ator: s.clienteId }, "chamado.aberto", c.id);
      return c;
    });
  }
  async responder(e: EscopoPortal, id: string, mensagem: string, encerrar = false, clienteId?: string) {
    this.gravavel();
    z.string().trim().min(2).max(5000).parse(mensagem);
    return this.repositorio.transacao(e.tenant, async (tx) => {
      const c = await tx.obter<Chamado>("chamado", id);
      if (!c || c.empresa !== e.empresa || (clienteId && c.clienteId !== clienteId))
        throw new ErroPortal("Chamado não disponível.", 404);
      c.mensagens.push({
        id: randomUUID(),
        autor: clienteId ? "cliente" : "equipe",
        texto: mensagem,
        em: this.agora().toISOString(),
      });
      c.situacao = encerrar ? "encerrado" : clienteId ? "aberto" : "respondido";
      await tx.salvar("chamado", id, e.empresa, c);
      await this.auditar(tx, e, "chamado.respondido", id);
      return c;
    });
  }
  async solicitarPagamento(e: EscopoPortal, entrada: z.input<typeof entradaPagamento>) {
    this.gravavel();
    const d = entradaPagamento.parse(entrada);
    return this.repositorio.transacao(e.tenant, async (tx) => {
      if (d.conexaoId) {
        const c = await tx.obter<{ empresa: string; ativo: boolean }>("conexao", d.conexaoId);
        if (!c || c.empresa !== e.empresa || !c.ativo) throw new ErroPortal("Conexão não disponível.", 404);
      }
      const p: Pagamento = {
        ...d,
        id: randomUUID(),
        empresa: e.empresa,
        solicitante: e.ator,
        situacao: "solicitado",
        criadoEm: this.agora().toISOString(),
        historico: [],
      };
      await tx.salvar("pagamento", p.id, e.empresa, p);
      await this.auditar(tx, e, "pagamento.solicitado", p.id);
      return p;
    });
  }
  async decidirPagamento(e: EscopoPortal, id: string, entrada: z.input<typeof decisaoPagamento>) {
    this.gravavel();
    const d = decisaoPagamento.parse(entrada);
    return this.repositorio.transacao(e.tenant, async (tx) => {
      const p = await tx.obter<Pagamento>("pagamento", id);
      if (!p || p.empresa !== e.empresa) throw new ErroPortal("Pagamento não disponível.", 404);
      if (d.acao === "aprovar") {
        if (p.situacao !== "solicitado") throw new ErroPortal("Pagamento não está aguardando revisão.");
        if (p.solicitante === e.ator) throw new ErroPortal("A aprovação exige outra pessoa.");
        p.revisor = e.ator;
        p.situacao = "aprovado_internamente";
      }
      if (d.acao === "rejeitar") {
        if (!["solicitado", "aprovado_internamente"].includes(p.situacao))
          throw new ErroPortal("Pagamento já finalizado.");
        p.situacao = "rejeitado";
      }
      if (d.acao === "confirmar") {
        if (p.situacao !== "aprovado_internamente" || !d.protocolo)
          throw new ErroPortal("Exige aprovação independente e protocolo externo.");
        p.situacao = "executado_externamente";
      }
      p.historico.push({ id: randomUUID(), ...d, ator: e.ator, em: this.agora().toISOString() });
      await tx.salvar("pagamento", id, e.empresa, p);
      await this.auditar(tx, e, `pagamento.${d.acao}`, id);
      return p;
    });
  }
  async proposta(s: SessaoCliente, entrada: z.input<typeof entradaProposta>) {
    this.gravavel();
    const d = entradaProposta.parse(entrada);
    return this.repositorio.transacao(s.tenant, async (tx) => {
      await this.sessao(tx, s);
      const p: Proposta = {
        ...d,
        id: randomUUID(),
        empresa: s.empresa,
        clienteId: s.clienteId,
        situacao: "solicitada",
        criadoEm: this.agora().toISOString(),
        historico: [],
      };
      await tx.salvar("proposta", p.id, s.empresa, p);
      await this.auditar(tx, { tenant: s.tenant, empresa: s.empresa, ator: s.clienteId }, "credito.solicitado", p.id);
      return p;
    });
  }
  async decidirProposta(e: EscopoPortal, id: string, entrada: z.input<typeof decisaoProposta>) {
    this.gravavel();
    const d = decisaoProposta.parse(entrada);
    const permitidas: Record<Proposta["situacao"], string[]> = {
      solicitada: ["documentacao", "cancelada"],
      documentacao: ["enviada", "cancelada"],
      enviada: ["documentacao", "aprovada_banco", "recusada_banco", "cancelada"],
      aprovada_banco: [],
      recusada_banco: [],
      cancelada: [],
    };
    return this.repositorio.transacao(e.tenant, async (tx) => {
      const p = await tx.obter<Proposta>("proposta", id);
      if (!p || p.empresa !== e.empresa) throw new ErroPortal("Proposta não disponível.", 404);
      if (!permitidas[p.situacao].includes(d.situacao)) throw new ErroPortal("Transição de proposta inválida.");
      p.situacao = d.situacao;
      p.historico.push({ id: randomUUID(), ...d, em: this.agora().toISOString() });
      await tx.salvar("proposta", id, e.empresa, p);
      await this.auditar(tx, e, `credito.${d.situacao}`, id);
      return p;
    });
  }
  private async dados(tx: TransacaoRegistros, empresa: string, clienteId?: string) {
    const [contratos, cobrancas, movimentos, chamados, propostas] = await Promise.all([
      tx.listar<Contrato>("contrato", empresa),
      tx.listar<Cobranca>("cobranca", empresa),
      tx.listar<Movimento>("movimento", empresa),
      tx.listar<Chamado>("chamado", empresa),
      tx.listar<Proposta>("proposta", empresa),
    ]);
    const filtrar = <T extends { clienteId: string }>(v: T[]) =>
      v.filter((x) => !clienteId || x.clienteId === clienteId);
    const ms = filtrar(movimentos).sort((a, b) => a.data.localeCompare(b.data) || a.criadoEm.localeCompare(b.criadoEm));
    const cs = filtrar(cobrancas).map((c) => {
      const liquidadoCentavos = ms
        .filter((m) => m.cobrancaId === c.id)
        .reduce((a, m) => a + (m.tipo === "liquidacao" ? m.valorCentavos : -m.valorCentavos), 0);
      const saldoCentavos = c.cancelada ? 0 : c.valorCentavos - liquidadoCentavos;
      return {
        ...c,
        liquidadoCentavos,
        saldoCentavos,
        situacao: c.cancelada
          ? "cancelada"
          : !saldoCentavos
            ? "paga"
            : liquidadoCentavos
              ? "parcial"
              : c.vencimento < this.agora().toLocaleDateString("en-CA", { timeZone: "America/Cuiaba" })
                ? "vencida"
                : "aberta",
      };
    });
    const documentos = filtrar(await tx.listar<DocumentoPortal>("documento", empresa))
      .filter((d) => !clienteId || !d.arquivado)
      .map(({ base64, ...meta }) => meta);
    const creditos = filtrar(await tx.listar<DossieCredito>("credito_dossie", empresa)).map((d) => ({
      id: d.id,
      clienteId: d.clienteId,
      referencia: d.referencia,
      produto: d.produto,
      situacao: d.situacao,
      atualizadoEm: d.atualizadoEm,
      instituicoes: d.instituicoes.map((i) => ({
        instituicao: i.instituicao,
        situacao: i.situacao,
        validade: i.validade,
      })),
    }));
    return {
      creditos,
      documentos,
      contratos: filtrar(contratos),
      cobrancas: cs,
      movimentos: ms,
      chamados: filtrar(chamados),
      propostas: filtrar(propostas),
      totais: {
        aPagarCentavos: cs.filter((c) => c.natureza === "receber").reduce((a, c) => a + c.saldoCentavos, 0),
        repassesPendentesCentavos: cs.filter((c) => c.natureza === "repasse").reduce((a, c) => a + c.saldoCentavos, 0),
      },
    };
  }
  async painel(s: SessaoCliente) {
    return this.repositorio.transacao(s.tenant, async (tx) => {
      const c = await this.sessao(tx, s);
      const dados = await this.dados(tx, s.empresa, s.clienteId);
      return {
        cliente: publico(c),
        persistente: this.persistente,
        ...dados,
        contratos: dados.contratos.map(({ locacaoOrigem: _origem, ...contrato }) => contrato),
      };
    });
  }
  async resumo(e: EscopoPortal) {
    return this.repositorio.transacao(e.tenant, async (tx) => ({
      ...(await this.dados(tx, e.empresa)),
      empresaId: e.empresa,
      persistente: this.persistente,
      clientes: (await tx.listar<Cliente>("cliente", e.empresa)).map(publico),
      pagamentos: await tx.listar<Pagamento>("pagamento", e.empresa),
    }));
  }
}
export const moduloPortal = definirModulo({
  nome: "portal",
  versao: "0.1.0",
  descricao: "Portal individual, cobranças, extratos, atendimento e crédito",
  dependeDe: ["core", "imobiliaria"],
  permissoes: ["portal.gerenciar", "portal.financeiro"],
  eventosPublicados: [],
  router: router({}),
});
export type PainelCliente = Awaited<ReturnType<ServicoPortal["painel"]>>;
export type ResumoPortal = Awaited<ReturnType<ServicoPortal["resumo"]>>;

export * from "./automacao-cobranca.ts";
export * from "./banco-do-brasil.ts";
export * from "./comparacao-instituicoes.ts";
export * from "./efi.ts";
export * from "./emprestimos.ts";
export * from "./locacao-cadastro.ts";
export * from "./locacao-postgres.ts";
export * from "./mercado-pago.ts";
export * from "./sicredi.ts";
