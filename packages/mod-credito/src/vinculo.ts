/**
 * Vínculo empregatício como fonte de consulta da mesa de crédito.
 *
 * Os dados vêm do RH (renda, admissão, cargo, empregador, estado civil, escolaridade e CNH) e ficam no schema
 * `credito`, um registro por pessoa. Não aparecem no Cliente 360 nem no resumo de atendimento: só saem por uma
 * consulta dentro de um dossiê, com consentimento `analise_credito` vigente e registro na trilha (`consultar`).
 * O resumo leva só o que a análise usa; o número da CNH sai mascarado.
 */
import type { RepositorioRegistros } from "@plataforma/db";
import { z } from "zod";
import type { FonteConsulta } from "./bancos.ts";

export const TIPO_REGISTRO_VINCULO = "vinculo_empregaticio";

export class ErroVinculo extends Error {
  constructor(mensagem: string) {
    super(mensagem);
    this.name = "ErroVinculo";
  }
}

const data = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Data no formato AAAA-MM-DD.");
const texto = (max: number) => z.string().trim().min(1).max(max);

export const entradaVinculo = z
  .object({
    pessoaId: z.string().uuid(),
    /** De onde veio o vínculo (sistema de RH e id do colaborador lá), para auditoria e atualização. */
    origem: z.object({ sistema: texto(40), idExterno: texto(120) }).strict(),
    empregador: texto(200).optional(),
    cargo: texto(200).optional(),
    admissao: data.optional(),
    situacao: texto(60).optional(),
    salarioMensalCentavos: z.number().int().nonnegative().max(10_000_000_000).optional(),
    /** Códigos do RH (ex.: TOTVS RM), sem tradução: a mesa interpreta. */
    estadoCivil: texto(4).optional(),
    grauInstrucao: texto(4).optional(),
    cnh: z
      .object({
        numero: z
          .string()
          .regex(/^\d{5,15}$/)
          .optional(),
        categoria: texto(5).optional(),
        emissao: data.optional(),
        validade: data.optional(),
      })
      .strict()
      .optional(),
  })
  .strict();
export type Vinculo = z.infer<typeof entradaVinculo>;
type RegistroVinculo = Vinculo & { atualizadoEm: string };

function mesesEntre(inicio: string, agora: Date): number {
  const [a, m, d] = inicio.split("-").map(Number) as [number, number, number];
  let meses = (agora.getUTCFullYear() - a) * 12 + (agora.getUTCMonth() + 1 - m);
  if (agora.getUTCDate() < d) meses--;
  return Math.max(0, meses);
}

/** O que a análise de crédito enxerga do vínculo. Campos ausentes não aparecem (nada é inventado). */
export function resumoVinculo(v: Vinculo, agora = new Date()): Record<string, string | number | boolean> {
  const r: Record<string, string | number | boolean> = {};
  if (v.empregador) r.empregador = v.empregador;
  if (v.cargo) r.cargo = v.cargo;
  if (v.situacao) r.situacao = v.situacao;
  if (v.salarioMensalCentavos !== undefined) r.rendaMensalCentavos = v.salarioMensalCentavos;
  if (v.admissao) {
    r.admissao = v.admissao;
    r.tempoVinculoMeses = mesesEntre(v.admissao, agora);
  }
  if (v.estadoCivil) r.estadoCivil = v.estadoCivil;
  if (v.grauInstrucao) r.grauInstrucao = v.grauInstrucao;
  if (v.cnh?.categoria) r.cnhCategoria = v.cnh.categoria;
  if (v.cnh?.validade) {
    r.cnhValidade = v.cnh.validade;
    r.cnhVencida = v.cnh.validade < agora.toISOString().slice(0, 10);
  }
  if (v.cnh?.numero) r.cnhFinal = v.cnh.numero.slice(-4);
  r.fonte = v.origem.sistema;
  return r;
}

/** Grava (ou substitui) o vínculo da pessoa no schema do crédito. */
export async function salvarVinculo(repo: RepositorioRegistros, tenantId: string, v: Vinculo, agora = new Date()) {
  const valor: RegistroVinculo = { ...entradaVinculo.parse(v), atualizadoEm: agora.toISOString() };
  await repo.transacao(tenantId, (tx) => tx.salvar(TIPO_REGISTRO_VINCULO, valor.pessoaId, null, valor));
}

type Identidade = (tenantId: string, pessoaId: string) => Promise<{ pessoaId: string; aliases: string[] } | null>;

export class FonteVinculoEmpregaticio implements FonteConsulta {
  readonly tipo = "vinculo_empregaticio" as const;
  readonly nome = "Vínculo empregatício (RH)";
  private readonly repo: RepositorioRegistros;
  private readonly identidade: Identidade | null;
  private readonly agora: () => Date;

  constructor(repo: RepositorioRegistros, identidade: Identidade | null, agora: () => Date = () => new Date()) {
    this.repo = repo;
    this.identidade = identidade;
    this.agora = agora;
  }

  async consultar(tenantId: string, pessoaId: string) {
    // A pessoa pode ter sido unificada depois da carga: procura também nos ids antigos dela.
    const ident = this.identidade ? await this.identidade(tenantId, pessoaId).catch(() => null) : null;
    const ids = [...new Set([pessoaId, ...(ident ? [ident.pessoaId, ...ident.aliases] : [])])];
    const achado = await this.repo.transacao(tenantId, async (tx) => {
      const lista = await Promise.all(ids.map((id) => tx.obter<RegistroVinculo>(TIPO_REGISTRO_VINCULO, id)));
      return (
        lista.filter((v): v is RegistroVinculo => !!v).sort((a, b) => (a.atualizadoEm < b.atualizadoEm ? 1 : -1))[0] ??
        null
      );
    });
    if (!achado) throw new ErroVinculo("Sem vínculo empregatício registrado para esta pessoa.");
    return { resumo: resumoVinculo(achado, this.agora()) };
  }
}
