/**
 * Catálogo das fontes do dossiê: o que cada uma consulta, quem fornece, custo de referência e tempo de cache.
 * Serve à tela de Consulta CPF e ao painel de fontes. "Ligada" vem do servidor (chave configurada), nunca daqui.
 * Preços são os públicos dos fornecedores em novembro de 2026; o valor cobrado é o do contrato da empresa.
 */
import type { TipoConsulta } from "./bancos.ts";

export interface ItemCatalogoFonte {
  tipo: TipoConsulta;
  titulo: string;
  oQueConsulta: string;
  fornecedor: string;
  custoReferencia: string;
  cacheDias: number | null;
  /** Variáveis de ambiente que ligam a fonte (nomes, nunca valores). */
  liga: string;
  /** A consulta depende de ação da pessoa ou da equipe fora do sistema. */
  manual: boolean;
}

export const CATALOGO_FONTES: readonly ItemCatalogoFonte[] = [
  {
    tipo: "cadastro_receita",
    titulo: "CPF na Receita",
    oQueConsulta: "Situação cadastral, nome e nascimento na Receita Federal",
    fornecedor: "SERPRO Consulta CPF (v3)",
    custoReferencia: "por faixa de volume (Loja SERPRO)",
    cacheDias: 30,
    liga: "SERPRO_CPF_MODO, SERPRO_CPF_CHAVE, SERPRO_CPF_SEGREDO, SERPRO_CPF_URL",
    manual: false,
  },
  {
    tipo: "pep_sancoes",
    titulo: "PEP e sanções",
    oQueConsulta: "Pessoa exposta politicamente e sanções CEIS, CNEP e CEAF",
    fornecedor: "Portal da Transparência (CGU)",
    custoReferencia: "grátis",
    cacheDias: 7,
    liga: "PORTAL_TRANSPARENCIA_CHAVE",
    manual: false,
  },
  {
    tipo: "sancoes_onu",
    titulo: "Sanções da ONU",
    oQueConsulta: "Lista consolidada do Conselho de Segurança (Lei 13.810/2019)",
    fornecedor: "ONU (lista pública)",
    custoReferencia: "grátis",
    cacheDias: null,
    liga: "ligada por padrão (SANCOES_ONU_URL=desligado desliga)",
    manual: false,
  },
  {
    tipo: "protestos",
    titulo: "Protestos",
    oQueConsulta: "Protestos em cartório no país (IEPTB/CENPROT)",
    fornecedor: "Direct Data (homologada CENPROT)",
    custoReferencia: "R$ 3,50",
    cacheDias: 3,
    liga: "PROTESTOS_DIRECTD_TOKEN",
    manual: false,
  },
  {
    tipo: "processos_judiciais",
    titulo: "Processos judiciais",
    oQueConsulta: "Processos por CPF, com polo, classe e situação",
    fornecedor: "Direct Data",
    custoReferencia: "R$ 1,50",
    cacheDias: 7,
    liga: "DIRECTD_TOKEN (ou PROTESTOS_DIRECTD_TOKEN)",
    manual: false,
  },
  {
    tipo: "obito",
    titulo: "Óbito",
    oQueConsulta: "Registro de óbito para o CPF",
    fornecedor: "Direct Data",
    custoReferencia: "R$ 0,36",
    cacheDias: 30,
    liga: "DIRECTD_TOKEN (ou PROTESTOS_DIRECTD_TOKEN)",
    manual: false,
  },
  {
    tipo: "certidao_trabalhista",
    titulo: "Débitos trabalhistas (CNDT)",
    oQueConsulta: "Certidão do Banco Nacional de Devedores Trabalhistas (TST)",
    fornecedor: "Direct Data",
    custoReferencia: "R$ 0,36",
    cacheDias: 15,
    liga: "DIRECTD_TOKEN (ou PROTESTOS_DIRECTD_TOKEN)",
    manual: false,
  },
  {
    tipo: "cnd_estadual",
    titulo: "Débitos estaduais (CND)",
    oQueConsulta: "Certidão negativa de débitos estaduais (UF em CND_ESTADUAL_UF)",
    fornecedor: "Direct Data",
    custoReferencia: "R$ 0,36",
    cacheDias: 15,
    liga: "DIRECTD_TOKEN e CND_ESTADUAL_UF (padrão MT)",
    manual: false,
  },
  {
    tipo: "divida_ativa_uniao",
    titulo: "Dívida ativa da União",
    oQueConsulta: "Inscrições na PGFN, situação e valor em cobrança",
    fornecedor: "SERPRO Consulta Dívida Ativa",
    custoReferencia: "por contrato",
    cacheDias: 7,
    liga: "SERPRO_DIVIDA_ATIVA_CHAVE, SERPRO_DIVIDA_ATIVA_SEGREDO, SERPRO_DIVIDA_ATIVA_URL",
    manual: false,
  },
  {
    tipo: "identidade_datavalid",
    titulo: "Identidade (Datavalid)",
    oQueConsulta: "Conferência de nome e nascimento na base oficial (e face, quando houver selfie)",
    fornecedor: "SERPRO Datavalid",
    custoReferencia: "por contrato",
    cacheDias: null,
    liga: "DATAVALID_CHAVE, DATAVALID_SEGREDO, DATAVALID_URL",
    manual: false,
  },
  {
    tipo: "biro",
    titulo: "Birô de crédito",
    oQueConsulta: "Score e pendências financeiras",
    fornecedor: "Serasa, Boa Vista ou Quod (contrato da empresa)",
    custoReferencia: "por contrato",
    cacheDias: 15,
    liga: "entra com o contrato e o adaptador do birô escolhido",
    manual: false,
  },
  {
    tipo: "scr",
    titulo: "SCR (Banco Central)",
    oQueConsulta: "Endividamento no sistema financeiro",
    fornecedor: "Banco parceiro ou Registrato do próprio cliente",
    custoReferencia: "—",
    cacheDias: null,
    liga: "sem API para imobiliária: pelo banco parceiro ou pelo Open Finance",
    manual: true,
  },
  {
    tipo: "open_finance",
    titulo: "Open Finance",
    oQueConsulta: "Renda, dívidas em banco, investimentos e gastos, autorizados pela pessoa",
    fornecedor: "Pluggy (receptora autorizada)",
    custoReferencia: "por contrato",
    cacheDias: null,
    liga: "PLUGGY_CLIENT_ID, PLUGGY_CLIENT_SECRET",
    manual: true,
  },
  {
    tipo: "vinculo_empregaticio",
    titulo: "Vínculo empregatício",
    oQueConsulta: "Renda, admissão e cargo vindos do RH conveniado",
    fornecedor: "RH conveniado (carga própria)",
    custoReferencia: "grátis",
    cacheDias: null,
    liga: "carga do RH",
    manual: false,
  },
  {
    tipo: "historico_locacao",
    titulo: "Histórico de aluguel",
    oQueConsulta: "Pagamentos de aluguel na carteira da imobiliária",
    fornecedor: "Dados próprios",
    custoReferencia: "grátis",
    cacheDias: null,
    liga: "sempre ligada",
    manual: false,
  },
  {
    tipo: "patrimonio_registro",
    titulo: "Imóveis no registro (ONR)",
    oQueConsulta: "Pesquisa Nacional de Bens registrada pela equipe, com comprovante",
    fornecedor: "ONR / RI Digital (pesquisa paga por UF)",
    custoReferencia: "emolumentos por UF",
    cacheDias: null,
    liga: "sempre ligada (registro manual)",
    manual: true,
  },
];
