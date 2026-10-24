import type { RepositorioRegistros } from "@plataforma/db";

/*
 * Construtoras e lançamentos da região: preço que a construtora não publica no site aparece nos dados abertos do
 * Minha Casa Minha Vida (Ministério das Cidades, no mínimo trimestral). São dados de empresa e de contrato
 * agregado, sem pessoa física. O catálogo dos sites das construtoras entra sem preço, só a oferta (status,
 * quartos, metragem).
 */

export interface Empreendimento {
  /** `mcmv:<cod_operacao>` ou `site:<construtora>:<slug>`. */
  id: string;
  origem: "mcmv" | "site";
  construtora: string;
  nome: string;
  cidade: string;
  endereco: string | null;
  /** Site: "Pronto para Morar", "Em Obras", "Lançamento"...; MCMV: "Concluído", "Não Concluído"... */
  situacao: string;
  modalidade: string | null;
  unidades: number | null;
  /** Valor contratado por unidade (MCMV): é o valor da obra contratada, não o preço de tabela ao comprador. */
  valorPorUnidade: number | null;
  assinadoEm: string | null;
  quartos: { min: number; max: number } | null;
  area: { min: number; max: number } | null;
  url: string | null;
}

/** Financiamentos MCMV com FGTS por município, ano e faixa (base sintética, sem contrato individual). */
export interface FinanciamentoMunicipal {
  cidade: string;
  ano: number;
  mes: number;
  faixa: string;
  unidades: number;
  valorFinanciado: number;
  valorSubsidio: number;
}

export interface ColetaConstrutoras {
  empreendimentos: Empreendimento[];
  financiamentos: FinanciamentoMunicipal[];
  /** Arquivo e data de referência de cada base, para a tela citar a fonte. */
  referencias: { fonte: string; arquivo: string; referencia: string | null }[];
}

interface Salvo extends ColetaConstrutoras {
  coletadoEm: string;
}

const media = (v: number, n: number) => (n ? Math.round(v / n) : null);

/** Resumo para a tela: por cidade, últimos 12 meses de financiamento e os empreendimentos das construtoras. */
export function resumirConstrutoras(s: Salvo | null, agora: Date) {
  if (!s) return null;
  const fim = agora.getUTCFullYear() * 12 + agora.getUTCMonth();
  const ultimoMes = Math.max(0, ...s.financiamentos.map((f) => f.ano * 12 + (f.mes - 1)));
  // Janela de 12 meses até o último mês publicado (a base tem atraso de alguns meses).
  const ate = Math.min(fim, ultimoMes);
  const janela = s.financiamentos.filter((f) => {
    const m = f.ano * 12 + (f.mes - 1);
    return m > ate - 12 && m <= ate;
  });
  const cidades = [...new Set(s.financiamentos.map((f) => f.cidade))].sort();
  const porCidade = cidades
    .map((cidade) => {
      const daCidade = janela.filter((f) => f.cidade === cidade);
      const unidades = daCidade.reduce((a, f) => a + f.unidades, 0);
      const faixas = [...new Set(daCidade.map((f) => f.faixa))].sort().map((faixa) => {
        const x = daCidade.filter((f) => f.faixa === faixa);
        const n = x.reduce((a, f) => a + f.unidades, 0);
        return {
          faixa,
          unidades: n,
          financiamentoMedio: media(
            x.reduce((a, f) => a + f.valorFinanciado, 0),
            n,
          ),
          subsidioMedio: media(
            x.reduce((a, f) => a + f.valorSubsidio, 0),
            n,
          ),
        };
      });
      const anos = [...new Set(s.financiamentos.filter((f) => f.cidade === cidade).map((f) => f.ano))]
        .sort()
        .slice(-4)
        .map((ano) => {
          const x = s.financiamentos.filter((f) => f.cidade === cidade && f.ano === ano);
          const n = x.reduce((a, f) => a + f.unidades, 0);
          return {
            ano,
            unidades: n,
            financiamentoMedio: media(
              x.reduce((a, f) => a + f.valorFinanciado, 0),
              n,
            ),
          };
        });
      return {
        cidade,
        unidades12m: unidades,
        financiamentoMedio12m: media(
          daCidade.reduce((a, f) => a + f.valorFinanciado, 0),
          unidades,
        ),
        faixas,
        anos,
      };
    })
    .filter((c) => c.anos.length);
  const construtoras = [...new Set(s.empreendimentos.map((e) => e.construtora))]
    .map((nome) => {
      const e = s.empreendimentos.filter((x) => x.construtora === nome);
      return {
        nome,
        empreendimentos: e.length,
        unidades: e.reduce((a, x) => a + (x.unidades ?? 0), 0),
        emAndamento: e.filter((x) => /n[aã]o conclu|obra|lan[cç]|planta|entrega/i.test(x.situacao)).length,
      };
    })
    .sort((a, b) => b.unidades - a.unidades || b.empreendimentos - a.empreendimentos);
  return {
    coletadoEm: s.coletadoEm,
    referencias: s.referencias,
    janela: {
      ate: `${Math.floor(ate / 12)}-${String((ate % 12) + 1).padStart(2, "0")}`,
    },
    porCidade,
    construtoras,
    // Mais recentes primeiro: lançamentos e obras em andamento interessam mais que os concluídos de 2010.
    empreendimentos: [...s.empreendimentos].sort(
      (a, b) =>
        (b.assinadoEm ?? "9999").localeCompare(a.assinadoEm ?? "9999") || a.construtora.localeCompare(b.construtora),
    ),
  };
}

export class ConstrutorasRegiao {
  private c;
  constructor(c: { repositorio: RepositorioRegistros; agora?: () => Date }) {
    this.c = c;
  }
  private agora() {
    return this.c.agora?.() ?? new Date();
  }
  async gravar(tenant: string, empresa: string, coleta: ColetaConstrutoras) {
    const salvo: Salvo = { ...coleta, coletadoEm: this.agora().toISOString() };
    await this.c.repositorio.transacao(tenant, (tx) => tx.salvar("mercado_construtoras", empresa, empresa, salvo));
    return {
      empreendimentos: coleta.empreendimentos.length,
      financiamentos: coleta.financiamentos.length,
    };
  }
  async consultar(tenant: string, empresa: string) {
    const s = await this.c.repositorio.transacao(tenant, (tx) => tx.obter<Salvo>("mercado_construtoras", empresa));
    return resumirConstrutoras(s, this.agora());
  }
}
