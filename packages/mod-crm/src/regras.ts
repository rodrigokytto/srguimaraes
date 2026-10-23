/**
 * Regras de contato do CRM — lógica pura e testável.
 * O motor de próxima melhor ação e os agentes de IA passam por aqui antes de abordar o cliente.
 */

export interface ContatoAtivo {
  pessoaId: string;
  empresaId: string;
  ocorridaEm: Date;
}

export interface PoliticaContato {
  /** Máximo de contatos ativos (iniciados pela empresa) por pessoa em todo o grupo. */
  maximoNoPeriodo: number;
  periodoDias: number;
  /** Intervalo mínimo entre dois contatos ativos, em horas. */
  intervaloMinimoHoras: number;
}

export const POLITICA_PADRAO: PoliticaContato = {
  maximoNoPeriodo: 4,
  periodoDias: 30,
  intervaloMinimoHoras: 48,
};

/**
 * O limite é do grupo, não de cada empresa: o cliente não pode receber mensagem da
 * imobiliária, da ótica e da construtora na mesma semana só porque são CNPJs diferentes.
 */
export function respeitaLimiteContato(
  historico: ContatoAtivo[],
  pessoaId: string,
  agora: Date = new Date(),
  politica: PoliticaContato = POLITICA_PADRAO,
): { permitido: boolean; motivo?: string; liberadoEm?: Date } {
  const daPessoa = historico
    .filter((c) => c.pessoaId === pessoaId && c.ocorridaEm <= agora)
    .sort((a, b) => b.ocorridaEm.getTime() - a.ocorridaEm.getTime());

  const inicioPeriodo = new Date(agora.getTime() - politica.periodoDias * 86_400_000);
  const noPeriodo = daPessoa.filter((c) => c.ocorridaEm > inicioPeriodo);
  if (noPeriodo.length >= politica.maximoNoPeriodo) {
    const maisAntigo = noPeriodo[politica.maximoNoPeriodo - 1]!;
    return {
      permitido: false,
      motivo: `Limite de ${politica.maximoNoPeriodo} contatos em ${politica.periodoDias} dias atingido.`,
      liberadoEm: new Date(
        Math.max(
          maisAntigo.ocorridaEm.getTime() + politica.periodoDias * 86_400_000,
          noPeriodo[0]!.ocorridaEm.getTime() + politica.intervaloMinimoHoras * 3_600_000,
        ),
      ),
    };
  }

  const ultimo = daPessoa[0];
  if (ultimo) {
    const liberadoEm = new Date(ultimo.ocorridaEm.getTime() + politica.intervaloMinimoHoras * 3_600_000);
    if (liberadoEm > agora) {
      return {
        permitido: false,
        motivo: `Intervalo mínimo de ${politica.intervaloMinimoHoras}h entre contatos.`,
        liberadoEm,
      };
    }
  }
  return { permitido: true };
}

/**
 * Oferta cruzada (ex.: cliente da ótica recebendo oferta de imóvel) só com consentimento
 * explícito para compartilhamento no grupo. Oferta da própria empresa onde o cliente já tem vínculo não precisa.
 */
export function exigeConsentimentoGrupo(empresaDaOferta: string, empresasComVinculo: string[]): boolean {
  return !empresasComVinculo.includes(empresaDaOferta);
}
