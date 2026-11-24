/** Catálogo de contratação. A existência deste registro não comprova conexão. */
export const CATALOGO_BUREAUS = [
  {
    id: "serasa",
    nome: "Serasa Experian",
    produto: "Relatório PF/PJ e score conforme contrato",
    url: "https://www.serasaexperian.com.br/portal-integracao/",
    documentacao: "https://developer.serasaexperian.com.br/",
    requisitos: ["Contrato e produto habilitado", "Layout oficial do produto", "Credenciais de homologação e produção", "Documentos de teste autorizados"],
  },
  {
    id: "equifax",
    nome: "Equifax Boa Vista",
    produto: "API Reports — Acerta / Define conforme contrato",
    url: "https://www.equifax.com.br/",
    documentacao: "https://developer.equifax.com/node/127747",
    requisitos: ["Cadastro empresarial e contrato", "Acesso à referência da API Reports", "Produto PF/PJ habilitado", "Credenciais e sandbox"],
  },
  {
    id: "spc",
    nome: "SPC Brasil",
    produto: "Consulta de crédito conforme produto contratado",
    url: "https://www.spcbrasil.org.br/",
    documentacao: "https://www.spcbrasil.org.br/",
    requisitos: ["Confirmar canal comercial e produto", "Documentação oficial e credenciais", "Ambiente e casos de homologação"],
  },
  {
    id: "quod",
    nome: "Quod",
    produto: "Crédito PF/PJ por API conforme contrato",
    url: "https://www.quod.com.br/lp/analise-credito",
    documentacao: "https://cloud.inteligencia.quod.com.br/quod-studio",
    requisitos: ["Cadastro empresarial e plano com API", "Documentação do produto contratado", "Credenciais e homologação"],
  },
].map((provedor) => ({
  ...provedor,
  estado: "aguardando_contratacao" as const,
  consultaDisponivel: false as const,
  emailCadastro: "rodrigo.goncalves@kytto.com.br",
  dadosCadastro: ["CNPJ", "Razão social", "Telefone comercial", "Responsável legal", "Volume mensal estimado"],
}));
