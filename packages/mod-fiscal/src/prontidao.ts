type Entrada = {
  perfilCadastrado: boolean;
  servicoCadastrado: boolean;
  ambiente: "homologacao" | "producao";
  pendenciasNfse: string[];
};
/** Diagnóstico da implementação/configuração, não atestado de autorização ou consulta à SEFAZ. */
export function diagnosticarProntidao(e: Entrada) {
  const pendencias = [
    ...new Set([
      ...e.pendenciasNfse,
      ...(!e.perfilCadastrado ? ["Cadastrar o perfil fiscal desta empresa."] : []),
      ...(!e.servicoCadastrado ? ["Conferir os parâmetros fiscais do serviço com o responsável fiscal."] : []),
    ]),
  ];
  return [
    {
      id: "nfce",
      nome: "NFC-e",
      estado: "nao_implementado",
      autoridade: "SEFAZ da UF do estabelecimento",
      pendencias: [
        "Implementar emissão e eventos do modelo 65.",
        "Conferir certificado, credenciamento e CSC em canal seguro.",
        "Homologar autorização, rejeição e consulta após falha antes de liberar produção.",
      ],
    },
    {
      id: "nfe",
      nome: "NF-e",
      estado: "nao_implementado",
      autoridade: "SEFAZ da UF do estabelecimento",
      pendencias: [
        "Implementar emissão e eventos do modelo 55.",
        "Validar operação, cadastro tributário, numeração e certificado.",
      ],
    },
    {
      id: "nfse",
      nome: "NFS-e",
      estado: pendencias.length
        ? "pendente"
        : e.ambiente === "homologacao"
          ? "homologacao_configurada"
          : "producao_configurada",
      autoridade: "Município / padrão nacional aplicável",
      pendencias,
    },
    {
      id: "classificacao",
      nome: "Classificação fiscal em massa",
      estado: "nao_implementado",
      autoridade: "Revisão do responsável fiscal",
      pendencias: [
        "Implementar prévia, revisão e aplicação versionada por estabelecimento, operação e vigência.",
        "Não aplicar sugestões de tributação automaticamente.",
      ],
    },
    {
      id: "sped",
      nome: "Escrituração e SPED",
      estado: "nao_implementado",
      autoridade: "Obrigação específica do estabelecimento",
      pendencias: [
        "Definir obrigações aplicáveis, regime e período com o responsável fiscal.",
        "Implementar conciliação, geração e validação no programa oficial aplicável.",
        "Arquivo exportado não equivale a declaração transmitida.",
      ],
    },
  ];
}
