import { createHash, randomUUID } from "node:crypto";
import { RegistrosMemoria, type RepositorioRegistros } from "@plataforma/db";
import { z } from "zod";

export const STATUS_LIGACAO = ["atendida", "ocupado", "nao_atendida", "caixa_postal", "falha"] as const;
export type StatusLigacao = (typeof STATUS_LIGACAO)[number];

export const SENTIMENTO_LIGACAO = ["positivo", "neutro", "negativo", "indeciso"] as const;
export type SentimentoLigacao = (typeof SENTIMENTO_LIGACAO)[number];

export const registroLigacaoSchema = z.object({
  id: z.string().default(() => randomUUID()),
  empresaId: z.string().uuid(),
  pessoaId: z.string().uuid(),
  oportunidadeId: z.string().uuid().optional(),
  direcao: z.enum(["inbound", "outbound"]),
  telefoneOrigem: z.string().trim().min(8),
  telefoneDestino: z.string().trim().min(8),
  status: z.enum(STATUS_LIGACAO),
  duracaoSegundos: z.number().int().min(0),
  gravacaoUrl: z.string().url().optional(),
  hashGravacao: z.string().optional(),
  resumoTranscricao: z.string().trim().optional(),
  sentimento: z.enum(SENTIMENTO_LIGACAO).default("neutro"),
  responsavelNome: z.string().trim().min(2),
  iniciadaEm: z.string(),
  finalizadaEm: z.string(),
});
export type RegistroLigacao = z.infer<typeof registroLigacaoSchema>;

export const entradaRegistrarLigacao = z.object({
  empresaId: z.string().uuid(),
  pessoaId: z.string().uuid(),
  oportunidadeId: z.string().uuid().optional(),
  direcao: z.enum(["inbound", "outbound"]),
  telefoneOrigem: z.string().trim().min(8),
  telefoneDestino: z.string().trim().min(8),
  status: z.enum(STATUS_LIGACAO),
  duracaoSegundos: z.number().int().min(0),
  gravacaoUrl: z.string().url().optional(),
  resumoTranscricao: z.string().trim().optional(),
  sentimento: z.enum(SENTIMENTO_LIGACAO).default("neutro"),
  responsavelNome: z.string().trim().min(2),
  iniciadaEm: z.string(),
  finalizadaEm: z.string(),
});
export type EntradaRegistrarLigacao = z.infer<typeof entradaRegistrarLigacao>;

// biome-ignore lint/complexity/noStaticOnlyClass: serviço com persistência estática
export class ServicoTelefoniaCrm {
  private static repo: RepositorioRegistros = new RegistrosMemoria();

  static configurar(repositorio: RepositorioRegistros | null) {
    if (repositorio) {
      ServicoTelefoniaCrm.repo = repositorio;
    }
  }

  static async registrar(tenantId: string, entrada: EntradaRegistrarLigacao): Promise<RegistroLigacao> {
    const id = randomUUID();
    let hashGravacao: string | undefined;

    if (entrada.gravacaoUrl) {
      hashGravacao = createHash("sha256")
        .update(entrada.gravacaoUrl + id)
        .digest("hex");
    }

    const ligacao: RegistroLigacao = {
      id,
      ...entrada,
      hashGravacao,
    };

    await ServicoTelefoniaCrm.repo.transacao(tenantId, async (tx) => {
      await tx.salvar("crm_telefonia_ligacao", ligacao.id, null, ligacao);
    });

    return ligacao;
  }

  static async listarPorPessoa(tenantId: string, pessoaId: string): Promise<RegistroLigacao[]> {
    const todos = await ServicoTelefoniaCrm.repo.transacao(tenantId, async (tx) =>
      tx.listar<RegistroLigacao>("crm_telefonia_ligacao"),
    );

    return todos.filter((l) => l.pessoaId === pessoaId).sort((a, b) => b.iniciadaEm.localeCompare(a.iniciadaEm));
  }

  static async listarPorOportunidade(tenantId: string, oportunidadeId: string): Promise<RegistroLigacao[]> {
    const todos = await ServicoTelefoniaCrm.repo.transacao(tenantId, async (tx) =>
      tx.listar<RegistroLigacao>("crm_telefonia_ligacao"),
    );

    return todos
      .filter((l) => l.oportunidadeId === oportunidadeId)
      .sort((a, b) => b.iniciadaEm.localeCompare(a.iniciadaEm));
  }
}
