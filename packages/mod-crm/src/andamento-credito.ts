import type { RepositorioRegistros } from "@plataforma/db";
import { z } from "zod";

const entrada = z.strictObject({
  pessoaId: z.string().uuid(),
  empresaId: z.string().uuid(),
  dossieId: z.string().uuid(),
  versao: z.number().int().positive(),
  ocorridoEm: z.string().datetime(),
  etapa: z.enum(["documentacao", "revisao", "acompanhamento", "encerrado"]),
});
export type AndamentoCreditoCrm = z.infer<typeof entrada>;
/** Contexto complementar: não cria oportunidade duplicada nem altera a ação definida pelo corretor. */
export class AndamentosCreditoCrm {
  private repo: RepositorioRegistros;
  constructor(repo: RepositorioRegistros) {
    this.repo = repo;
  }
  async receber(tenant: string, bruto: AndamentoCreditoCrm) {
    const dado = entrada.parse(bruto);
    return this.repo.transacao(tenant, async (tx) => {
      const anterior = await tx.obter<AndamentoCreditoCrm>("andamento_credito", dado.dossieId, dado.empresaId);
      if (anterior && anterior.versao >= dado.versao) return { atualizado: false };
      await tx.salvar("andamento_credito", dado.dossieId, dado.empresaId, dado);
      return { atualizado: true };
    });
  }
  async listar(tenant: string, empresa: string, pessoa: string | string[]) {
    const dados = await this.repo.transacao(tenant, (tx) =>
      tx.listar<AndamentoCreditoCrm>("andamento_credito", empresa),
    );
    const pessoas = new Set(Array.isArray(pessoa) ? pessoa : [pessoa]);
    return dados.filter((d) => pessoas.has(d.pessoaId)).sort((a, b) => b.ocorridoEm.localeCompare(a.ocorridoEm));
  }
}
