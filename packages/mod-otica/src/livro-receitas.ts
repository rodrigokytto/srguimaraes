import { createHash } from "node:crypto";
import type { RepositorioRegistros } from "@plataforma/db";
import { z } from "zod";
import { hojeCuiaba } from "./datas.ts";
import { ErroOtica } from "./dominio.ts";
import { type Receita, receitaPendente, type ServicoReceitas } from "./receitas.ts";

/*
 * Livro de registro de receitas (Decreto 24.492/1934, art. 13: a ótica escritura as receitas aviadas).
 * Cada lançamento aponta para a receita gravada no schema otica (tabela isolada) e guarda só a referência e
 * o hash: os graus não são copiados para o registro genérico. O hash SHA-256 de cada lançamento cobre os valores
 * da receita e o hash do lançamento anterior (encadeado), então qualquer alteração aparece na verificação.
 * Ler a receita para escriturar ou verificar deixa trilha de acesso, como qualquer outra leitura.
 */

const TIPO = "livro_receita";

export const entradaLivro = z
  .object({
    receitaId: z.string().uuid(),
    pessoaId: z.string().uuid(),
    ordemServicoId: z.string().uuid().optional(),
    /** Data do aviamento (padrão: hoje, no fuso das lojas). */
    dataEntrada: z.string().date().optional(),
    responsavelTecnico: z
      .object({ nome: z.string().trim().min(2).max(120), registro: z.string().trim().min(2).max(40) })
      .strict(),
  })
  .strict();

export interface RegistroLivro {
  id: string;
  empresaId: string;
  numeroOrdem: number;
  dataEntrada: string;
  receitaId: string;
  pessoaId: string;
  lojaId: string;
  ordemServicoId: string | null;
  responsavelTecnico: { nome: string; registro: string };
  hashAnterior: string | null;
  hashSha256: string;
  autor: string;
  criadoEm: string;
}

/** Hash do lançamento: valores da receita + dados do lançamento + hash anterior (cadeia). */
export function hashLancamento(
  l: Pick<
    RegistroLivro,
    | "empresaId"
    | "numeroOrdem"
    | "dataEntrada"
    | "receitaId"
    | "pessoaId"
    | "ordemServicoId"
    | "responsavelTecnico"
    | "hashAnterior"
  >,
  r: Pick<Receita, "dataExame" | "validade" | "profissional" | "olhoDireito" | "olhoEsquerdo">,
) {
  const conteudo = JSON.stringify({
    empresaId: l.empresaId,
    numeroOrdem: l.numeroOrdem,
    dataEntrada: l.dataEntrada,
    receitaId: l.receitaId,
    pessoaId: l.pessoaId,
    ordemServicoId: l.ordemServicoId,
    responsavelTecnico: l.responsavelTecnico,
    receita: {
      dataExame: r.dataExame,
      validade: r.validade,
      profissional: r.profissional,
      od: r.olhoDireito,
      oe: r.olhoEsquerdo,
    },
    hashAnterior: l.hashAnterior,
  });
  return createHash("sha256").update(conteudo).digest("hex");
}

export class LivroReceitas {
  constructor(
    private readonly repo: RepositorioRegistros,
    private readonly receitas: ServicoReceitas,
    private readonly agora: () => Date = () => new Date(),
  ) {}

  async listar(tenant: string, empresa: string): Promise<RegistroLivro[]> {
    const lista = await this.repo.transacao(tenant, (tx) => tx.listar<RegistroLivro>(TIPO, empresa));
    return lista.filter((r) => r.empresaId === empresa).sort((a, b) => a.numeroOrdem - b.numeroOrdem);
  }

  async registrar(tenant: string, empresa: string, autor: string, dados: z.input<typeof entradaLivro>) {
    const d = entradaLivro.parse(dados);
    const r = await this.receitas.obter(tenant, empresa, autor, d.receitaId, d.pessoaId);
    if (!r || r.pessoaId !== d.pessoaId) throw new ErroOtica("Receita não encontrada para este cliente.");
    if (receitaPendente(r))
      throw new ErroOtica("Receita lida pela foto aguarda a conferência do optometrista antes de ir ao livro.");
    const agora = this.agora();
    return this.repo.transacao(tenant, async (tx) => {
      const atuais = (await tx.listar<RegistroLivro>(TIPO, empresa)).sort((a, b) => a.numeroOrdem - b.numeroOrdem);
      if (atuais.some((x) => x.receitaId === d.receitaId && x.ordemServicoId === (d.ordemServicoId ?? null)))
        throw new ErroOtica("Esta receita já está escriturada para este aviamento.");
      const anterior = atuais.at(-1) ?? null;
      const base = {
        empresaId: empresa,
        numeroOrdem: (anterior?.numeroOrdem ?? 0) + 1,
        dataEntrada: d.dataEntrada ?? hojeCuiaba(agora),
        receitaId: r.id,
        pessoaId: r.pessoaId,
        ordemServicoId: d.ordemServicoId ?? null,
        responsavelTecnico: d.responsavelTecnico,
        hashAnterior: anterior?.hashSha256 ?? null,
      };
      const registro: RegistroLivro = {
        ...base,
        // O id leva o número de ordem: duas escriturações simultâneas não ficam com o mesmo número.
        id: `${empresa}:${String(base.numeroOrdem).padStart(8, "0")}`,
        lojaId: r.lojaId,
        hashSha256: hashLancamento(base, r),
        autor,
        criadoEm: agora.toISOString(),
      };
      if (await tx.obter(TIPO, registro.id, empresa)) throw new ErroOtica("Número de ordem já usado: tente de novo.");
      await tx.salvar(TIPO, registro.id, empresa, registro);
      return registro;
    });
  }

  /** Recalcula a cadeia lendo cada receita (com trilha): aponta lançamento alterado, removido ou fora de ordem. */
  async verificar(tenant: string, empresa: string, autor: string) {
    const lista = await this.listar(tenant, empresa);
    const divergencias: { numeroOrdem: number; motivo: string }[] = [];
    let anterior: string | null = null;
    for (const [i, l] of lista.entries()) {
      if (l.numeroOrdem !== i + 1) divergencias.push({ numeroOrdem: l.numeroOrdem, motivo: "Numeração com lacuna." });
      if (l.hashAnterior !== anterior)
        divergencias.push({ numeroOrdem: l.numeroOrdem, motivo: "Encadeamento quebrado (hash anterior)." });
      const r = await this.receitas.obter(tenant, empresa, autor, l.receitaId, l.pessoaId);
      if (!r) divergencias.push({ numeroOrdem: l.numeroOrdem, motivo: "Receita do lançamento não encontrada." });
      else if (hashLancamento(l, r) !== l.hashSha256)
        divergencias.push({ numeroOrdem: l.numeroOrdem, motivo: "Hash não confere com a receita gravada." });
      anterior = l.hashSha256;
    }
    return { integro: divergencias.length === 0, lancamentos: lista.length, divergencias };
  }
}
