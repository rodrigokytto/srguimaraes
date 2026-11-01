import { randomUUID } from "node:crypto";
import type { RepositorioRegistros } from "@plataforma/db";
import { z } from "zod";

const conferencia = z.enum(["nao_verificado", "pendente", "declarado_disponivel"]);
export const dadosImplantacao = z
  .object({
    regime: z.enum(["nao_informado", "simples", "normal", "mei"]),
    uf: z.enum([
      "AC",
      "AL",
      "AP",
      "AM",
      "BA",
      "CE",
      "DF",
      "ES",
      "GO",
      "MA",
      "MT",
      "MS",
      "MG",
      "PA",
      "PB",
      "PR",
      "PE",
      "PI",
      "RJ",
      "RN",
      "RS",
      "RO",
      "RR",
      "SC",
      "SP",
      "SE",
      "TO",
    ]),
    municipioIbge: z.string().regex(/^\d{7}$/, "Informe o código IBGE de sete dígitos."),
    inscricaoEstadual: z
      .string()
      .trim()
      .max(30)
      .regex(/^[\d.\-/ ]*$/),
    inscricaoMunicipal: z
      .string()
      .trim()
      .max(30)
      .regex(/^[\d.\-/ ]*$/),
    certificado: conferencia,
    credenciamento: conferencia,
    csc: conferencia,
  })
  .strict();
export const entradaImplantacao = z
  .object({ revisao: z.number().int().nonnegative(), dados: dadosImplantacao })
  .strict();
type Registro = { revisao: number; dados: z.infer<typeof dadosImplantacao>; atualizadoEm: string; autor: string };
export class ImplantacaoFiscal {
  private repo: RepositorioRegistros;
  constructor(repo: RepositorioRegistros) {
    this.repo = repo;
  }
  obter(tenant: string, empresa: string) {
    return this.repo.transacao(
      tenant,
      async (tx) => (await tx.obter<Registro>("implantacao_fiscal", empresa, empresa)) ?? null,
    );
  }
  async salvar(tenant: string, empresa: string, autor: string, entrada: z.input<typeof entradaImplantacao>) {
    const d = entradaImplantacao.parse(entrada);
    return this.repo.transacao(tenant, async (tx) => {
      const anterior = await tx.obter<Registro>("implantacao_fiscal", empresa, empresa);
      if ((anterior?.revisao ?? 0) !== d.revisao)
        throw Error("Cadastro atualizado por outra pessoa. Recarregue antes de salvar.");
      const registro: Registro = {
        revisao: d.revisao + 1,
        dados: d.dados,
        atualizadoEm: new Date().toISOString(),
        autor,
      };
      await tx.salvar("implantacao_fiscal", empresa, empresa, registro);
      await tx.salvar("implantacao_fiscal_historico", randomUUID(), empresa, registro);
      return registro;
    });
  }
}
