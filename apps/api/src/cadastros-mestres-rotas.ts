/**
 * Cadastros-base do grupo (funcionários, fornecedores e pedidos unificados).
 *
 * - Exige login da equipe. Funcionários (salário, CPF, Pix) só com `acesso.gerenciar`.
 * - Gravados no repositório do tenant (schema "dados"), separados por site. Nada é semeado: começam vazios.
 * - Números de matrícula e de pedido são sequenciais por site, nunca sorteados.
 */
import { randomUUID } from "node:crypto";
import type { RepositorioRegistros } from "@plataforma/db";
import type { FastifyInstance, FastifyRequest } from "fastify";
import { z } from "zod";
import type { Sessao } from "./acesso.ts";

export interface FuncionarioMestre {
  id: string;
  matricula: string;
  nome: string;
  cpf: string;
  cargo: string;
  departamento: string;
  unidade: string;
  regime: "CLT" | "PJ" | "Corretor Associado" | "Autônomo" | "Diretoria";
  salarioBase: number;
  comissaoPct: number;
  chavePix: string;
  telefone: string;
  email: string;
  status: "ativo" | "ferias" | "afastado";
  dataAdmissao: string;
  observacoes?: string;
}

export interface FornecedorMestre {
  id: string;
  razaoSocial: string;
  nomeFantasia: string;
  cnpj: string;
  inscricaoEstadual: string;
  categoria: string;
  telefone: string;
  email: string;
  endereco: string;
  cidade: string;
  uf: string;
  scoreConfiabilidade: number;
  condicaoPagamento: string;
  chavePix: string;
  status: "ativo" | "homologacao" | "bloqueado";
}

export interface PedidoUnificado {
  id: string;
  codigo: string;
  negocio: "imobiliaria" | "construtora" | "otica" | "barbearia" | "loja";
  tipo: string;
  titulo: string;
  solicitante: string;
  clienteOuFornecedor: string;
  telefoneContato?: string;
  valorTotal: number;
  status: "novo" | "em_atendimento" | "aprovado" | "entregue_obra" | "concluido" | "cancelado";
  nfeChave?: string;
  dataCriacao: string;
  previsaoEntrega?: string;
  itensResumo: string;
}

type ComSite<T> = T & { site: string };

const TIPO = {
  funcionario: "cadastro_funcionario",
  fornecedor: "cadastro_fornecedor",
  pedido: "pedido_unificado",
} as const;

const texto = (max: number) => z.string().trim().max(max);
const entradaFuncionario = z.object({
  matricula: texto(30).optional(),
  nome: texto(150).min(3),
  cpf: z.string().regex(/^\d{3}\.?\d{3}\.?\d{3}-?\d{2}$/, "CPF inválido."),
  cargo: texto(100).min(2),
  departamento: texto(100).default(""),
  unidade: texto(150).default(""),
  regime: z.enum(["CLT", "PJ", "Corretor Associado", "Autônomo", "Diretoria"]).default("CLT"),
  salarioBase: z.coerce.number().min(0).max(1_000_000).default(0),
  comissaoPct: z.coerce.number().min(0).max(100).default(0),
  chavePix: texto(150).default(""),
  telefone: texto(30).default(""),
  email: texto(150).default(""),
  status: z.enum(["ativo", "ferias", "afastado"]).default("ativo"),
  dataAdmissao: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/)
    .optional(),
  observacoes: texto(1000).default(""),
});
const entradaFornecedor = z.object({
  razaoSocial: texto(200).min(3),
  nomeFantasia: texto(200).default(""),
  cnpj: z.string().regex(/^\d{2}\.?\d{3}\.?\d{3}\/?\d{4}-?\d{2}$/, "CNPJ inválido."),
  inscricaoEstadual: texto(30).default(""),
  categoria: texto(100).default(""),
  telefone: texto(30).default(""),
  email: texto(150).default(""),
  endereco: texto(250).default(""),
  cidade: texto(100).default(""),
  uf: texto(2).default(""),
  /** Avaliação da equipe (0 a 100); sem avaliação, fica 0. */
  scoreConfiabilidade: z.coerce.number().min(0).max(100).default(0),
  condicaoPagamento: texto(100).default(""),
  chavePix: texto(150).default(""),
  status: z.enum(["ativo", "homologacao", "bloqueado"]).default("homologacao"),
});
const statusPedido = z.enum(["novo", "em_atendimento", "aprovado", "entregue_obra", "concluido", "cancelado"]);
const entradaPedido = z.object({
  negocio: z.enum(["imobiliaria", "construtora", "otica", "barbearia", "loja"]),
  tipo: texto(100).default(""),
  titulo: texto(200).min(3),
  solicitante: texto(150).default(""),
  clienteOuFornecedor: texto(200).default(""),
  telefoneContato: texto(30).default(""),
  valorTotal: z.coerce.number().min(0).max(100_000_000).default(0),
  status: statusPedido.default("novo"),
  nfeChave: z
    .string()
    .regex(/^\d{44}$/, "Chave de NF-e com 44 dígitos.")
    .optional(),
  previsaoEntrega: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/)
    .optional(),
  itensResumo: texto(2000).default(""),
});
const alteracaoPedido = z.object({
  status: statusPedido.optional(),
  previsaoEntrega: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/)
    .optional(),
  nfeChave: z
    .string()
    .regex(/^\d{44}$/)
    .optional(),
  itensResumo: texto(2000).optional(),
  valorTotal: z.coerce.number().min(0).max(100_000_000).optional(),
});

export interface ConfigCadastrosMestres {
  sessao: (autorizacao: string | undefined) => Promise<Sessao | null>;
  repositorio: RepositorioRegistros;
  agora?: () => Date;
}

class ErroCadastro extends Error {
  readonly status: number;
  constructor(mensagem: string, status: number) {
    super(mensagem);
    this.status = status;
  }
}

export async function registrarCadastrosMestresRotas(app: FastifyInstance, config: ConfigCadastrosMestres) {
  const agora = config.agora ?? (() => new Date());
  const repo = config.repositorio;
  await app.register(async (r) => {
    r.setErrorHandler((erro, _req, reply) => {
      if (erro instanceof ErroCadastro) return reply.code(erro.status).send({ erro: erro.message });
      if (erro instanceof z.ZodError)
        return reply.code(400).send({ erro: erro.issues[0]?.message ?? "Confira os dados." });
      app.log.error({ codigo: "cadastros.falhou" }, "Falha nos cadastros-base");
      return reply.code(500).send({ erro: "Não foi possível concluir." });
    });
    const sessao = async (req: FastifyRequest, permissao?: string) => {
      const s = await config.sessao(req.headers.authorization);
      if (!s) throw new ErroCadastro("Entre no painel da equipe.", 401);
      if (permissao && !s.permissoes.includes(permissao)) throw new ErroCadastro("Somente administrador.", 403);
      return s;
    };
    const listar = <T>(s: Sessao, tipo: string) =>
      repo.transacao(s.tenantId, (tx) => tx.listar<ComSite<T>>(tipo)).then((l) => l.filter((x) => x.site === s.site));
    const salvar = <T extends { id: string }>(s: Sessao, tipo: string, v: T) =>
      repo.transacao(s.tenantId, (tx) => tx.salvar(tipo, v.id, null, { ...v, site: s.site }));
    const obter = async <T>(s: Sessao, tipo: string, id: string) => {
      const v = await repo.transacao(s.tenantId, (tx) => tx.obter<ComSite<T>>(tipo, id));
      if (!v || v.site !== s.site) throw new ErroCadastro("Cadastro não encontrado.", 404);
      return v;
    };
    const semSite = <T>({ site: _s, ...resto }: ComSite<T>) => resto as T;
    const recentes = <T extends { id: string }>(l: T[], campo: keyof T) =>
      l.sort((a, b) => String(b[campo]).localeCompare(String(a[campo])));

    // Funcionários: dados de RH, só administrador.
    r.get("/painel/cadastros-mestres/funcionarios", async (req) => {
      const s = await sessao(req, "acesso.gerenciar");
      const funcionarios = recentes((await listar<FuncionarioMestre>(s, TIPO.funcionario)).map(semSite), "matricula");
      return { sucesso: true, total: funcionarios.length, funcionarios };
    });
    r.post("/painel/cadastros-mestres/funcionarios", async (req, reply) => {
      const s = await sessao(req, "acesso.gerenciar");
      const d = entradaFuncionario.parse(req.body);
      const todos = await listar<FuncionarioMestre>(s, TIPO.funcionario);
      const cpf = d.cpf.replace(/\D/g, "");
      if (todos.some((f) => f.cpf.replace(/\D/g, "") === cpf)) throw new ErroCadastro("CPF já cadastrado.", 409);
      const ano = agora().getFullYear();
      const novo: FuncionarioMestre = {
        ...d,
        id: randomUUID(),
        matricula: d.matricula || `MAT-${ano}-${String(todos.length + 1).padStart(3, "0")}`,
        dataAdmissao: d.dataAdmissao ?? agora().toISOString().slice(0, 10),
      };
      await salvar(s, TIPO.funcionario, novo);
      return reply.code(201).send({ sucesso: true, funcionario: novo });
    });
    r.delete<{ Params: { id: string } }>("/painel/cadastros-mestres/funcionarios/:id", async (req) => {
      const s = await sessao(req, "acesso.gerenciar");
      await obter(s, TIPO.funcionario, req.params.id);
      await repo.transacao(s.tenantId, (tx) => tx.remover(TIPO.funcionario, req.params.id));
      return { sucesso: true };
    });

    // Fornecedores.
    r.get("/painel/cadastros-mestres/fornecedores", async (req) => {
      const s = await sessao(req);
      const fornecedores = recentes(
        (await listar<FornecedorMestre>(s, TIPO.fornecedor)).map(semSite),
        "razaoSocial",
      ).reverse();
      return { sucesso: true, total: fornecedores.length, fornecedores };
    });
    r.post("/painel/cadastros-mestres/fornecedores", async (req, reply) => {
      const s = await sessao(req);
      const d = entradaFornecedor.parse(req.body);
      const cnpj = d.cnpj.replace(/\D/g, "");
      if ((await listar<FornecedorMestre>(s, TIPO.fornecedor)).some((f) => f.cnpj.replace(/\D/g, "") === cnpj))
        throw new ErroCadastro("CNPJ já cadastrado.", 409);
      const novo: FornecedorMestre = { ...d, id: randomUUID(), nomeFantasia: d.nomeFantasia || d.razaoSocial };
      await salvar(s, TIPO.fornecedor, novo);
      return reply.code(201).send({ sucesso: true, fornecedor: novo });
    });
    r.delete<{ Params: { id: string } }>("/painel/cadastros-mestres/fornecedores/:id", async (req) => {
      const s = await sessao(req);
      await obter(s, TIPO.fornecedor, req.params.id);
      await repo.transacao(s.tenantId, (tx) => tx.remover(TIPO.fornecedor, req.params.id));
      return { sucesso: true };
    });

    // Pedidos unificados.
    r.get("/painel/cadastros-mestres/pedidos-unificados", async (req) => {
      const s = await sessao(req);
      const pedidos = recentes((await listar<PedidoUnificado>(s, TIPO.pedido)).map(semSite), "dataCriacao");
      return { sucesso: true, total: pedidos.length, pedidos };
    });
    r.post("/painel/cadastros-mestres/pedidos-unificados", async (req, reply) => {
      const s = await sessao(req);
      const d = entradaPedido.parse(req.body);
      const todos = await listar<PedidoUnificado>(s, TIPO.pedido);
      const prefixo = d.negocio.slice(0, 4).toUpperCase();
      const seq = todos.filter((p) => p.negocio === d.negocio).length + 1;
      const novo: PedidoUnificado = {
        ...d,
        tipo: d.tipo || "Pedido",
        solicitante: d.solicitante || s.usuarioId,
        id: randomUUID(),
        codigo: `PED-${prefixo}-${agora().getFullYear()}-${String(seq).padStart(4, "0")}`,
        dataCriacao: agora().toISOString(),
      };
      await salvar(s, TIPO.pedido, novo);
      return reply.code(201).send({ sucesso: true, pedido: novo });
    });
    r.patch<{ Params: { id: string } }>("/painel/cadastros-mestres/pedidos-unificados/:id", async (req) => {
      const s = await sessao(req);
      const atual = semSite(await obter<PedidoUnificado>(s, TIPO.pedido, req.params.id));
      const pedido: PedidoUnificado = { ...atual, ...alteracaoPedido.parse(req.body) };
      await salvar(s, TIPO.pedido, pedido);
      return { sucesso: true, pedido };
    });
  });
}
