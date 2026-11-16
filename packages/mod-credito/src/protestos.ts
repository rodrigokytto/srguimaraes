/**
 * Protestos em cartório como fonte da mesa de crédito (`protestos`).
 *
 * Protesto é registro público (Lei 9.492/1997) e a consulta para concessão de crédito tem base na proteção do
 * crédito (LGPD, art. 7º, X). Mesmo assim, aqui só roda dentro de um dossiê, com consentimento `analise_credito`
 * e registro na trilha, como as outras fontes.
 *
 * O transporte fica no cliente injetado (fornecedor homologado pela CENPROT, contratado pela empresa). O resumo
 * guarda só o que a análise usa: se constam protestos, quantidade, valor total e UFs. Nunca o CPF.
 */
import type { RepositorioRegistros } from "@plataforma/db";
import type { FonteConsulta } from "./bancos.ts";
import { cpfValido, type DadosConsultaOficial } from "./serpro.ts";

export interface ResultadoProtestos {
  constam: boolean;
  quantidade: number;
  valorTotalCentavos: number;
  /** UFs com protesto, em ordem alfabética. */
  ufs: string[];
}
export interface ClienteProtestos {
  readonly fornecedor: string;
  consultar(cpf: string): Promise<ResultadoProtestos>;
}

export class ErroProtestos extends Error {
  constructor(mensagem: string) {
    super(mensagem);
    this.name = "ErroProtestos";
  }
}

const TIPO_CACHE = "protestos_cache";
/** Protesto muda com pagamento e cancelamento: cache curto. */
const DIAS_CACHE = 3;

export class FonteProtestos implements FonteConsulta {
  readonly tipo = "protestos" as const;
  readonly nome: string;
  private readonly c: {
    repositorio: RepositorioRegistros;
    cliente: ClienteProtestos;
    dados: (tenant: string, pessoaId: string) => Promise<DadosConsultaOficial | null>;
    agora?: () => Date;
  };
  constructor(c: {
    repositorio: RepositorioRegistros;
    cliente: ClienteProtestos;
    dados: (tenant: string, pessoaId: string) => Promise<DadosConsultaOficial | null>;
    agora?: () => Date;
  }) {
    this.c = c;
    this.nome = `Protestos em cartório (CENPROT) · ${c.cliente.fornecedor}`;
  }

  async consultar(tenantId: string, pessoaId: string) {
    const p = await this.c.dados(tenantId, pessoaId);
    if (!p) throw new ErroProtestos("Pessoa não encontrada no Cliente 360.");
    if (!p.documento) throw new ErroProtestos("A pessoa não tem CPF ou CNPJ no cadastro.");
    const doc = p.documento.replace(/\D/g, "");
    if (p.tipo === "PF" && !cpfValido(doc))
      throw new ErroProtestos("CPF do cadastro com dígitos inválidos: corrija antes de consultar.");
    const agora = (this.c.agora ?? (() => new Date()))();
    type Cache = { em: string; r: ResultadoProtestos };
    const guardado = await this.c.repositorio.transacao(tenantId, (tx) => tx.obter<Cache>(TIPO_CACHE, pessoaId));
    const doCache = !!guardado && agora.getTime() - Date.parse(guardado.em) < DIAS_CACHE * 864e5;
    let atual: Cache;
    if (guardado && doCache) atual = guardado;
    else {
      atual = { em: agora.toISOString(), r: await this.c.cliente.consultar(doc) };
      const salvar = atual;
      await this.c.repositorio.transacao(tenantId, (tx) => tx.salvar(TIPO_CACHE, pessoaId, null, salvar));
    }
    const resumo: Record<string, string | number | boolean> = {
      constamProtestos: atual.r.constam,
      quantidadeProtestos: atual.r.quantidade,
      valorProtestosCentavos: atual.r.valorTotalCentavos,
      consultadoEm: atual.em,
      doCache,
      fonte: this.nome,
    };
    if (atual.r.ufs.length) resumo.ufsProtesto = atual.r.ufs.join(", ");
    return { resumo };
  }
}
