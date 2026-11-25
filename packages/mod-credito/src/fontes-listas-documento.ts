/**
 * Listas públicas oficiais cruzadas pelo CPF (ou CNPJ) do cadastro, baixadas inteiras e guardadas 12 horas em
 * memória. A lista nunca é gravada no banco; do cruzamento fica só a contagem e a referência do processo.
 *
 * - `tcu_inabilitados`: inabilitados para cargo em comissão ou função de confiança (Lei 8.443/1992, art. 60).
 * - `tcu_inidoneos`: declarados inidôneos para licitar com a União (Lei 8.443/1992, art. 46).
 * - `lista_suja_mte`: Cadastro de Empregadores que submeteram trabalhadores a condições análogas à de escravo
 *   (Portaria Interministerial MTE/MDHC/MIR nº 18/2024), publicado em PDF a cada semestre.
 * Sanção com data final no passado não conta.
 */
import type { FonteConsulta, TipoConsulta } from "./bancos.ts";
import { ErroDiligencia } from "./fontes-diligencia.ts";
import type { DadosConsultaOficial } from "./serpro.ts";

type Dados = (tenant: string, pessoaId: string) => Promise<DadosConsultaOficial | null>;

export interface RegistroListaDocumento {
  /** Só dígitos (CPF ou CNPJ). */
  documento: string;
  /** Processo, deliberação ou linha da lista. */
  referencia: string;
  /** AAAA-MM-DD; null = sem data final. */
  vigenteAte: string | null;
}
export interface ClienteListaDocumentos {
  obter(): Promise<{ atualizadaEm: string; registros: RegistroListaDocumento[] }>;
}

const HORAS = 12;

export class FonteListaPorDocumento implements FonteConsulta {
  private lista: { baixadaEm: number; atualizadaEm: string; indice: Map<string, RegistroListaDocumento[]> } | null =
    null;
  constructor(
    readonly tipo: TipoConsulta,
    readonly nome: string,
    private readonly c: { cliente: ClienteListaDocumentos; dados: Dados; agora?: () => Date },
  ) {}

  private async indice(agora: Date) {
    if (this.lista && agora.getTime() - this.lista.baixadaEm < HORAS * 36e5) return this.lista;
    const { atualizadaEm, registros } = await this.c.cliente.obter();
    if (!registros.length) throw new ErroDiligencia(`${this.nome}: lista vazia ou ilegível, tente de novo.`);
    const indice = new Map<string, RegistroListaDocumento[]>();
    for (const r of registros) {
      const doc = r.documento.replace(/\D/g, "");
      if (doc.length !== 11 && doc.length !== 14) continue;
      indice.set(doc, [...(indice.get(doc) ?? []), r]);
    }
    this.lista = { baixadaEm: agora.getTime(), atualizadaEm, indice };
    return this.lista;
  }

  async consultar(tenantId: string, pessoaId: string) {
    const p = await this.c.dados(tenantId, pessoaId);
    if (!p) throw new ErroDiligencia("Pessoa não encontrada no Cliente 360.");
    const doc = (p.documento ?? "").replace(/\D/g, "");
    if (doc.length !== 11 && doc.length !== 14) throw new ErroDiligencia("A pessoa não tem CPF ou CNPJ no cadastro.");
    const agora = (this.c.agora ?? (() => new Date()))();
    const hoje = agora.toISOString().slice(0, 10);
    const l = await this.indice(agora);
    const achados = (l.indice.get(doc) ?? []).filter((r) => !r.vigenteAte || r.vigenteAte >= hoje);
    const resumo: Record<string, string | number | boolean> = {
      listaConsultada: true,
      correspondencias: achados.length,
      listaAtualizadaEm: l.atualizadaEm,
      consultadoEm: agora.toISOString(),
      fonte: this.nome,
    };
    if (achados.length) {
      resumo.referencias = achados.map((r) => r.referencia).join("; ");
      const ate = achados.map((r) => r.vigenteAte).filter((x): x is string => !!x);
      if (ate.length) resumo.vigenteAte = ate.sort().at(-1) ?? "";
    }
    return { resumo };
  }
}
