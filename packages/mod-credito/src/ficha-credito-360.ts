/**
 * Ficha de crédito 360 de uma pessoa (função pura): junta, por assunto, o resultado mais recente de cada fonte
 * consultada nos dossiês dela, com fonte, data, validade, base legal e o que falta para completar.
 *
 * Regras:
 * - Nada é estimado ou preenchido sem fonte: bloco sem consulta aparece "não consultado", com o caminho lícito.
 * - Consulta nova só acontece no dossiê (consentimento + trilha). A ficha só lê o que já foi consultado.
 * - Redes sociais não são buscadas por CPF: não há base legal para montar perfil de comportamento em rede social
 *   para crédito ou venda (LGPD, arts. 6º e 20). O bloco existe para deixar a regra visível para a equipe.
 * - Interesses e compras no grupo vêm do Cliente 360 (dados próprios, com consentimento por finalidade).
 */
import type { TipoConsulta } from "./bancos.ts";

export interface ConsultaDaFicha {
  id: string;
  tipo: TipoConsulta;
  pessoaId: string;
  situacao: "bloqueada_sem_consentimento" | "bloqueada_fonte_desconectada" | "realizada" | "erro";
  fonte: string | null;
  resumo: Record<string, string | number | boolean> | null;
  em: string;
}
export interface DossieDaFicha {
  id: string;
  numero: string;
  consultas: ConsultaDaFicha[];
}

export type SituacaoBloco =
  | "atualizado"
  | "desatualizado"
  | "nao_consultado"
  | "sem_consentimento"
  | "fonte_desligada"
  | "erro"
  | "fora_da_politica";

export interface BlocoFicha {
  chave: string;
  titulo: string;
  tipos: TipoConsulta[];
  situacao: SituacaoBloco;
  fonte: string | null;
  em: string | null;
  dossie: { id: string; numero: string } | null;
  dados: Record<string, string | number | boolean> | null;
  validadeDias: number | null;
  baseLegal: string;
  comoObter: string;
}

interface DefBloco {
  chave: string;
  titulo: string;
  tipos: TipoConsulta[];
  validadeDias: number;
  baseLegal: string;
  comoObter: string;
}

export const BLOCOS_FICHA: DefBloco[] = [
  {
    chave: "identidade",
    titulo: "Identidade na Receita",
    tipos: ["cadastro_receita"],
    validadeDias: 30,
    baseLegal: "Proteção do crédito e prevenção a fraude (LGPD, art. 7º, X, e art. 11, II, g).",
    comoObter: 'No dossiê: consulta "CPF na Receita (SERPRO)". Exige data de nascimento no cadastro.',
  },
  {
    chave: "listas",
    titulo: "PEP e sanções públicas",
    tipos: ["pep_sancoes"],
    validadeDias: 7,
    baseLegal: "Obrigação legal de PLD/FT (Lei 9.613/1998; Resolução COFECI 1.336/2014).",
    comoObter: 'No dossiê: consulta "PEP e sanções" (Portal da Transparência, chave gratuita).',
  },
  {
    chave: "sancoes_onu",
    titulo: "Lista de sanções da ONU",
    tipos: ["sancoes_onu"],
    validadeDias: 1,
    baseLegal: "Cumprimento sem demora das sanções do Conselho de Segurança da ONU (Lei 13.810/2019).",
    comoObter: 'No dossiê: consulta "Sanções da ONU" (lista pública, atualizada todo dia).',
  },
  {
    chave: "sancoes_ofac",
    titulo: "Sanções da OFAC (EUA)",
    tipos: ["sancoes_ofac"],
    validadeDias: 1,
    baseLegal: "Diligência reforçada de PLD/FT (Lei 9.613/1998 e Resolução COFECI 1.336/2014).",
    comoObter: 'No dossiê: consulta "Sanções da OFAC" (lista pública dos EUA).',
  },
  {
    chave: "tcu",
    titulo: "Inabilitados e inidôneos do TCU",
    tipos: ["tcu_inabilitados", "tcu_inidoneos"],
    validadeDias: 1,
    baseLegal: "Listas públicas do TCU (Lei 8.443/1992, arts. 46 e 60); diligência de PLD.",
    comoObter: 'No dossiê: consultas "Inabilitados do TCU" e "Inidôneos do TCU".',
  },
  {
    chave: "lista_suja",
    titulo: "Lista Suja do trabalho escravo",
    tipos: ["lista_suja_mte"],
    validadeDias: 30,
    baseLegal: "Cadastro público do MTE (Portaria Interministerial MTE/MDHC/MIR nº 18/2024).",
    comoObter: 'No dossiê: consulta "Lista Suja do trabalho escravo".',
  },
  {
    chave: "obito",
    titulo: "Óbito",
    tipos: ["obito"],
    validadeDias: 30,
    baseLegal: "Prevenção a fraude (LGPD, art. 11, II, g) e proteção do crédito (art. 7º, X).",
    comoObter: 'No dossiê: consulta "Óbito" pelo fornecedor contratado.',
  },
  {
    chave: "datavalid",
    titulo: "Identidade na base oficial (Datavalid)",
    tipos: ["identidade_datavalid"],
    validadeDias: 30,
    baseLegal: "Prevenção a fraude na identificação (LGPD, art. 11, II, g).",
    comoObter: 'No dossiê: consulta "Identidade (Datavalid)", com contrato SERPRO.',
  },
  {
    chave: "processos",
    titulo: "Processos judiciais",
    tipos: ["processos_judiciais"],
    validadeDias: 15,
    baseLegal: "Processos públicos, usados para proteção do crédito e risco da compra (LGPD, art. 7º, X).",
    comoObter: 'No dossiê: consulta "Processos judiciais" pelo fornecedor contratado.',
  },
  {
    chave: "certidao_trabalhista",
    titulo: "Débitos trabalhistas (CNDT)",
    tipos: ["certidao_trabalhista"],
    validadeDias: 30,
    baseLegal: "Certidão pública (Lei 12.440/2011), relevante na compra de imóvel de vendedor com dívida.",
    comoObter: 'No dossiê: consulta "Débitos trabalhistas (CNDT)".',
  },
  {
    chave: "cnd_estadual",
    titulo: "Débitos estaduais (CND)",
    tipos: ["cnd_estadual"],
    validadeDias: 30,
    baseLegal: "Certidão pública da Fazenda estadual, para risco da compra e do crédito.",
    comoObter: 'No dossiê: consulta "Débitos estaduais (CND)".',
  },
  {
    chave: "divida_ativa",
    titulo: "Dívida ativa da União",
    tipos: ["divida_ativa_uniao"],
    validadeDias: 15,
    baseLegal: "Inscrições públicas da PGFN; risco de fraude à execução na compra (CTN, art. 185).",
    comoObter: 'No dossiê: consulta "Dívida ativa da União" (SERPRO, com contrato).',
  },
  {
    chave: "protestos",
    titulo: "Protestos em cartório",
    tipos: ["protestos"],
    validadeDias: 15,
    baseLegal: "Registro público (Lei 9.492/1997) usado para proteção do crédito (LGPD, art. 7º, X).",
    comoObter: 'No dossiê: consulta "Protestos (CENPROT)" pelo fornecedor homologado contratado.',
  },
  {
    chave: "mercado",
    titulo: "Score e restrições (birô e SCR)",
    tipos: ["biro", "scr"],
    validadeDias: 30,
    baseLegal: "Proteção do crédito (Lei 12.414/2011 e LGPD, art. 7º, X). SCR só por instituição financeira.",
    comoObter:
      "Birô pela Direct Data (Quod ou Boa Vista). SCR: relatório do Registrato entregue pela pessoa e registrado no dossiê.",
  },
  {
    chave: "financas",
    titulo: "Renda, dívidas bancárias, investimentos e gastos",
    tipos: ["open_finance", "extrato_bancario"],
    validadeDias: 30,
    baseLegal: "Consentimento da pessoa no app do banco (Res. Conjunta 1/2020) e no Cliente 360.",
    comoObter:
      'Pelo link da pessoa: conectar o banco (Open Finance) ou enviar o extrato OFX; depois, "Ler Open Finance" no dossiê.',
  },
  {
    chave: "vinculo",
    titulo: "Vínculo empregatício",
    tipos: ["vinculo_empregaticio"],
    validadeDias: 90,
    baseLegal: "Consentimento `analise_credito`; dado vindo do RH conveniado.",
    comoObter: 'No dossiê: consulta "Vínculo empregatício" (quando a pessoa é colaboradora de empresa conveniada).',
  },
  {
    chave: "patrimonio",
    titulo: "Imóveis no registro (ONR)",
    tipos: ["patrimonio_registro"],
    validadeDias: 180,
    baseLegal: "Registro público de imóveis (Lei 6.015/1973), para garantia e capacidade de pagamento.",
    comoObter:
      "Pesquisa Nacional de Bens no RI Digital (paga por UF); anexe o comprovante e registre o resultado aqui. Propriedade só com certidão de matrícula.",
  },
  {
    chave: "aluguel",
    titulo: "Histórico de aluguel na imobiliária",
    tipos: ["historico_locacao"],
    validadeDias: 30,
    baseLegal: "Dados próprios do contrato de locação, com consentimento `analise_credito`.",
    comoObter: 'No dossiê: consulta "Histórico de aluguel".',
  },
];

const situacaoDe = (c: ConsultaDaFicha, validadeDias: number, agora: Date): SituacaoBloco => {
  if (c.situacao === "bloqueada_sem_consentimento") return "sem_consentimento";
  if (c.situacao === "bloqueada_fonte_desconectada") return "fonte_desligada";
  if (c.situacao === "erro") return "erro";
  return agora.getTime() - Date.parse(c.em) > validadeDias * 864e5 ? "desatualizado" : "atualizado";
};

export function montarFichaCredito360(e: {
  pessoaId: string;
  dossies: DossieDaFicha[];
  /** Tipos de consulta com fonte ligada neste ambiente. */
  fontesLigadas: ReadonlySet<TipoConsulta>;
  agora: Date;
}) {
  const todas = e.dossies.flatMap((d) =>
    d.consultas.filter((c) => c.pessoaId === e.pessoaId).map((c) => ({ c, dossie: { id: d.id, numero: d.numero } })),
  );
  const blocos: BlocoFicha[] = BLOCOS_FICHA.map((b) => {
    const candidatas = todas.filter((x) => b.tipos.includes(x.c.tipo)).sort((a, z) => z.c.em.localeCompare(a.c.em));
    // A realizada mais recente vale mais que um bloqueio posterior; o bloqueio aparece se nunca houve resultado.
    const melhor = candidatas.find((x) => x.c.situacao === "realizada") ?? candidatas[0];
    const ligada = b.tipos.some((t) => e.fontesLigadas.has(t));
    const base = {
      chave: b.chave,
      titulo: b.titulo,
      tipos: b.tipos,
      validadeDias: b.validadeDias,
      baseLegal: b.baseLegal,
      comoObter: b.comoObter,
    };
    if (!melhor)
      return {
        ...base,
        situacao: ligada ? "nao_consultado" : "fonte_desligada",
        fonte: null,
        em: null,
        dossie: null,
        dados: null,
      } satisfies BlocoFicha;
    return {
      ...base,
      situacao: situacaoDe(melhor.c, b.validadeDias, e.agora),
      fonte: melhor.c.fonte,
      em: melhor.c.em,
      dossie: melhor.dossie,
      dados: melhor.c.situacao === "realizada" ? melhor.c.resumo : null,
    } satisfies BlocoFicha;
  });
  blocos.push({
    chave: "redes_sociais",
    titulo: "Redes sociais",
    tipos: [],
    situacao: "fora_da_politica",
    fonte: null,
    em: null,
    dossie: null,
    dados: null,
    validadeDias: null,
    baseLegal:
      "Não há base legal para buscar perfis por CPF nem para pontuar crédito por comportamento em rede social (LGPD, arts. 6º, I a III, e 20).",
    comoObter:
      "Perfis só entram se a própria pessoa informar, no Cliente 360, para atendimento. Não entram na análise de crédito.",
  });
  const comDado = blocos.filter((b) => b.situacao === "atualizado" || b.situacao === "desatualizado").length;
  return {
    pessoaId: e.pessoaId,
    geradaEm: e.agora.toISOString(),
    completude: { comDado, total: BLOCOS_FICHA.length },
    blocos,
    aviso:
      "A ficha mostra só o que foi consultado nos dossiês, com fonte e data. Consulta nova se faz no dossiê, com consentimento.",
  };
}
