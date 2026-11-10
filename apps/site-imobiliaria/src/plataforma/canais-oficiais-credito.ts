import type { DossieCredito } from "@plataforma/api/catalogo";

export const canaisOficiais = {
  imobiliario: [
    ["Caixa", "https://www.caixa.gov.br/voce/habitacao/financiamento-de-imoveis/Paginas/default.aspx"],
    ["Banco do Brasil", "https://www.bb.com.br/site/pra-voce/financiamentos/financiamento-imobiliario"],
    ["Sicredi", "https://www.sicredi.com.br/site/credito/para-voce/credito-imobiliario/"],
    ["Sicoob", "https://www.sicoob.com.br/web/sicoobcredisg/credito-voce/financiamento-imobiliario"],
    ["Itaú", "https://www.itau.com.br/emprestimos-financiamentos/credito-imobiliario"],
    [
      "Bradesco",
      "https://banco.bradesco/html/classic/produtos-servicos/emprestimo-e-financiamento/encontre-seu-credito/simuladores-imoveis.shtm",
    ],
  ],
  garantia: [
    ["Inter", "https://www.inter.co/pra-voce/emprestimos/home-equity/"],
    [
      "Caixa",
      "https://www.caixa.gov.br/voce/credito-financiamento/emprestimo/emprestimo-com-garantia-de-imovel/Paginas/default.aspx",
    ],
    [
      "Bradesco",
      "https://banco.bradesco/html/classic/produtos-servicos/emprestimo-e-financiamento/credito-pessoal/credimovel.shtm",
    ],
  ],
  pessoal: [
    ["Santander", "https://www.santander.com.br/creditos-e-financiamentos/para-voce/credito-pessoal"],
    ["Inter", "https://inter.co/emprestimos"],
  ],
} as const;
export type ProdutoCanal = keyof typeof canaisOficiais;

export const modalidadesCanal: Partial<Record<DossieCredito["produto"], ProdutoCanal>> = {
  imobiliario: "imobiliario",
  home_equity: "garantia",
  emprestimo_pessoal: "pessoal",
};
