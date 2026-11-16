/**
 * Patrimônio imobiliário pela Pesquisa Nacional de Bens do ONR (RI Digital), registrado pela equipe.
 *
 * A pesquisa por CPF nos registros de imóveis é pública e paga (emolumentos por UF), feita no portal do ONR. Não há
 * API aberta: a equipe faz a pesquisa, anexa o comprovante à central de documentos e registra aqui o resultado.
 * Uma ocorrência não prova propriedade atual (pode ser fiador, locatário ou outro direito): para afirmar
 * propriedade, é preciso certidão de matrícula. Por isso o resumo separa "ocorrências" de "matrículas conferidas".
 *
 * Só sai por consulta dentro de um dossiê (`patrimonio_registro`), com consentimento `analise_credito` e trilha.
 */
import type { RepositorioRegistros } from "@plataforma/db";
import { z } from "zod";
import type { FonteConsulta } from "./bancos.ts";

export const TIPO_PATRIMONIO = "patrimonio_onr";
const UF = z.enum([
  "AC",
  "AL",
  "AM",
  "AP",
  "BA",
  "CE",
  "DF",
  "ES",
  "GO",
  "MA",
  "MG",
  "MS",
  "MT",
  "PA",
  "PB",
  "PE",
  "PI",
  "PR",
  "RJ",
  "RN",
  "RO",
  "RR",
  "RS",
  "SC",
  "SE",
  "SP",
  "TO",
]);
const data = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Data no formato AAAA-MM-DD.");

export const entradaPatrimonio = z
  .object({
    pessoaId: z.string().uuid(),
    /** Protocolo da pesquisa no RI Digital. */
    protocolo: z.string().trim().min(3).max(60),
    pesquisadoEm: data,
    ufsPesquisadas: z.array(UF).min(1).max(27),
    /** Ocorrências do CPF nos cartórios (qualquer vínculo). */
    ocorrencias: z.number().int().nonnegative().max(500),
    /** Matrículas conferidas por certidão em que a pessoa é proprietária atual. */
    matriculasProprietario: z
      .array(
        z
          .object({
            cartorio: z.string().trim().min(3).max(120),
            matricula: z.string().trim().min(1).max(30),
            municipio: z.string().trim().min(2).max(80),
            onus: z.boolean(),
          })
          .strict(),
      )
      .max(100)
      .default([]),
    /** Documento do comprovante na central de documentos. */
    documentoId: z.string().uuid().nullable().default(null),
    observacao: z.string().trim().max(500).optional(),
  })
  .strict();
export type RegistroPatrimonio = z.infer<typeof entradaPatrimonio> & { registradoPor: string; registradoEm: string };

export class ServicoPatrimonio {
  private readonly repo: RepositorioRegistros;
  private readonly agora: () => Date;
  constructor(repo: RepositorioRegistros, agora: () => Date = () => new Date()) {
    this.repo = repo;
    this.agora = agora;
  }
  /** Guarda a pesquisa mais recente por pessoa (a anterior fica no histórico da trilha do dossiê). */
  async registrar(tenant: string, autor: string, entrada: unknown) {
    const e = entradaPatrimonio.parse(entrada);
    const r: RegistroPatrimonio = { ...e, registradoPor: autor, registradoEm: this.agora().toISOString() };
    await this.repo.transacao(tenant, (tx) => tx.salvar(TIPO_PATRIMONIO, e.pessoaId, null, r));
    return r;
  }
  async daPessoa(tenant: string, pessoaId: string) {
    return this.repo.transacao(tenant, (tx) => tx.obter<RegistroPatrimonio>(TIPO_PATRIMONIO, pessoaId));
  }
}

export class FontePatrimonioRegistro implements FonteConsulta {
  readonly tipo = "patrimonio_registro" as const;
  readonly nome = "Pesquisa Nacional de Bens (ONR) · registrada pela equipe";
  private readonly servico: ServicoPatrimonio;
  constructor(servico: ServicoPatrimonio) {
    this.servico = servico;
  }
  async consultar(tenantId: string, pessoaId: string) {
    const r = await this.servico.daPessoa(tenantId, pessoaId);
    if (!r) return { resumo: { pesquisado: false, fonte: this.nome } };
    const resumo: Record<string, string | number | boolean> = {
      pesquisado: true,
      ocorrenciasRegistro: r.ocorrencias,
      matriculasProprietario: r.matriculasProprietario.length,
      matriculasComOnus: r.matriculasProprietario.filter((m) => m.onus).length,
      ufsPesquisadas: r.ufsPesquisadas.join(", "),
      pesquisadoEm: r.pesquisadoEm,
      comprovanteAnexado: !!r.documentoId,
      fonte: this.nome,
    };
    return { resumo };
  }
}
