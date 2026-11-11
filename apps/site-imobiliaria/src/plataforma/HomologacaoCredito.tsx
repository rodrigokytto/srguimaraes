const canais: Record<string, { url: string; requisitos: string[] }> = {
  santander: {
    url: "https://developer.santander.com.br/",
    requisitos: [
      "Credenciamento como correspondente/parceiro e código de parceiro PGCom.",
      "Habilitação de Crédito Imobiliário e Usecasa, conforme convênio; empréstimo pessoal precisa de canal próprio confirmado.",
      "Contrato técnico vigente Corbans, OpenAPI/Postman, URLs de teste e produção, escopos, autenticação e certificados exigidos pelo produto.",
    ],
  },
  caixa: {
    url: "https://www.caixa.gov.br/atendimento/correspondente-caixa-aqui/Paginas/default.aspx",
    requisitos: ["Convênio CCA e especificação do canal de proposta habitacional autorizado para a empresa."],
  },
  bb: {
    url: "https://www.bb.com.br/site/developers/",
    requisitos: ["Produto de originação habilitado e contrato técnico de simulação, proposta e consulta de decisão."],
  },
  sicredi: {
    url: "https://developer.sicredi.com.br/pt",
    requisitos: [
      "Cooperativa responsável, produto habilitado e contrato da API de originação com os requisitos de certificado.",
    ],
  },
  sicoob: {
    url: "https://developers.sicoob.com.br/",
    requisitos: [
      "Cooperativa responsável e acesso à API de crédito contratada; APIs de cobrança não comprovam concessão.",
    ],
  },
  inter: {
    url: "https://developers.inter.co/",
    requisitos: ["Confirmação da API de originação disponível para a empresa, dos produtos e escopos contratados."],
  },
  itau: {
    url: "https://devportal.itau.com.br/",
    requisitos: ["Confirmação com o gerente PJ do produto de originação, parceria e contrato técnico aplicável."],
  },
  bradesco: {
    url: "https://banco.bradesco/html/classic/produtos-servicos/emprestimo-e-financiamento/encontre-seu-credito/simuladores-imoveis.shtm",
    requisitos: ["Canal técnico de correspondente/parceiro, contrato da API e acesso ao ambiente de homologação."],
  },
};
const preparacao = [
  "Titularidade da empresa, responsável e convênio confirmados pelo banco.",
  "Credenciais e certificados do ambiente de testes no cofre; nunca enviados por este relatório.",
  "Casos fictícios, critérios de aceite e contato técnico fornecidos pelo banco.",
  "Aceite do banco e liberação por empresa e produto antes de habilitar produção.",
];
const ensaios = [
  "Dossiê elegível, consentimento e autorização de encaminhamento conferidos.",
  "Simulação com taxas, CET, seguros, indexador, validade e prazo recebidos do banco.",
  "Envio com chave de idempotência: repetição não pode criar proposta duplicada.",
  "Protocolo, checklist documental e anexos privados vinculados ao dossiê correto.",
  "Pendências, crédito condicional, recusa e decisão final recebidos da instituição.",
  "Assinatura e aceite do titular quando exigidos; nenhuma concessão inferida pela IA.",
  "Eventos e histórico do dossiê conferidos no CRM e Cliente 360, respeitando permissões.",
  "Expiração de credencial, timeout, retorno duplicado e suspensão do canal sem afetar os demais módulos.",
];
export function baixarEvidenciaCredito(nome: string, dados: unknown) {
  const url = URL.createObjectURL(new Blob([JSON.stringify(dados, null, 2)], { type: "application/json" }));
  const link = document.createElement("a");
  link.href = url;
  link.download = nome;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
export function HomologacaoCredito({ bancos }: { bancos: { codigo: string; nome: string; conectado: boolean }[] }) {
  const ordenados = [...bancos].sort((a, b) => Number(b.codigo === "santander") - Number(a.codigo === "santander"));
  return (
    <section aria-labelledby="homologacao-canais">
      <h3 id="homologacao-canais">Homologação dos canais bancários</h3>
      <p>{bancos.length} canais em preparação · Santander como primeiro piloto.</p>
      <p>O roteiro organiza a validação. Baixá-lo não envia dados, não solicita crédito e não habilita o banco.</p>
      {ordenados.map((b) => {
        const canal = canais[b.codigo];
        if (!canal) return null;
        const requisitos = [...canal.requisitos, ...preparacao];
        return (
          <details key={b.codigo}>
            <summary>
              {b.nome}
              {b.codigo === "santander" ? " · primeiro piloto" : " · preparação"}
            </summary>
            <p>
              {b.conectado
                ? "Disponibilidade do adaptador deve ser confirmada por empresa e produto."
                : "Envio ainda não homologado para a empresa."}
            </p>
            <h4>O que solicitar ao banco</h4>
            <ol>
              {requisitos.map((r) => (
                <li key={r}>{r}</li>
              ))}
            </ol>
            <a href={canal.url} target="_blank" rel="noreferrer">
              Canal oficial de {b.nome}
            </a>
            <h4>Ensaios obrigatórios no ambiente de testes</h4>
            <ol>
              {ensaios.map((e) => (
                <li key={e}>{e}</li>
              ))}
            </ol>
            <button
              className="portal-botao secundario"
              type="button"
              onClick={() =>
                baixarEvidenciaCredito(`homologacao-${b.codigo}.json`, {
                  banco: b.codigo,
                  nome: b.nome,
                  geradoEm: new Date().toISOString(),
                  envioHabilitado: false,
                  finalidade: "Preparação de homologação; não comprova aceite do banco.",
                  canalOficial: canal.url,
                  requisitos,
                  ensaios,
                })
              }
            >
              Baixar roteiro {b.nome}
            </button>
          </details>
        );
      })}
    </section>
  );
}
