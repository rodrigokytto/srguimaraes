import type { z } from "zod";
import type { BarramentoEventos, TratadorEvento } from "./eventos.ts";
import type { RegistroServicos } from "./servicos.ts";
import type { ContextoPlataforma, RouterModulo } from "./trpc.ts";

/**
 * Ferramenta que o módulo oferece aos agentes de IA (publicada também via MCP).
 * O agente nunca acessa o banco direto: só chama ferramentas, que checam permissão e tenant.
 */
export interface FerramentaAgente<E extends z.ZodType = z.ZodType> {
  nome: string;
  descricao: string;
  entrada: E;
  permissao: string;
  /** true quando a ferramenta altera dados ou fala com o cliente — exige confirmação/auditoria. */
  efeitoColateral: boolean;
  /**
   * true quando a ferramenta consulta fonte paga (birô, SERPRO, Direct Data...). Fica fora do servidor MCP interno:
   * consulta paga só pela tela, por pessoa, com consentimento e trilha.
   */
  fontePaga?: boolean;
  executar(ctx: ContextoPlataforma & { tenantId: string }, entrada: z.infer<E>): Promise<unknown>;
}

/**
 * Agente de IA que o módulo declara: o que faz, quando roda, quem aprova e quais ferramentas usa. É a única
 * fonte da lista de agentes que a plataforma mostra (nada de vitrine com agente que não existe no código).
 */
export interface AgenteDeclarado {
  id: string;
  nome: string;
  resumo: string;
  gatilho: string;
  aprovacao: string;
  /** Nomes das ferramentas (FerramentaAgente ou rotinas do módulo) que o agente usa. */
  ferramentas: string[];
}

export interface DependenciasModulo {
  db: unknown;
  eventos: BarramentoEventos;
  servicos: RegistroServicos;
}

/** Contrato que todo módulo da plataforma implementa. */
export interface DefinicaoModulo {
  nome: string;
  versao: string;
  descricao: string;
  /** Módulos que precisam estar habilitados antes deste. */
  dependeDe: string[];
  /** Permissões que o módulo define (aparecem na tela de perfis de acesso). */
  permissoes: string[];
  eventosPublicados: string[];
  eventosConsumidos?: Record<string, TratadorEvento>;
  router: RouterModulo;
  ferramentas?: FerramentaAgente[];
  /** Agentes de IA que o módulo realmente executa. */
  agentes?: AgenteDeclarado[];
  /** Chamado na inicialização: registrar serviços, assinaturas extras etc. */
  iniciar?(deps: DependenciasModulo): void | Promise<void>;
}

export function definirModulo(definicao: DefinicaoModulo): DefinicaoModulo {
  if (!/^[a-z][a-z0-9-]*$/.test(definicao.nome)) {
    throw new Error(`Nome de módulo inválido: ${definicao.nome}`);
  }
  return definicao;
}
