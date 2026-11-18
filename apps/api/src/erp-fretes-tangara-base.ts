import { type DadosFreteLoja, novoFreteLoja } from "./erp-loja-operacao-modelo.ts";

export const REFERENCIAS_FRETES_TANGARA = [
  { titulo: "Prefeitura: mapas, bairros e CEPs", url: "https://tangaradaserra.mt.gov.br/cep-tangara-da-serra/" },
  {
    titulo: "Mapa municipal de abairramento",
    url: "https://tangaradaserra.mt.gov.br/wp-content/uploads/2020/10/mapa-de-tangara-da-serra-com-abairramento.pdf",
  },
  {
    titulo: "Lista numerada do abairramento de 2016",
    url: "https://www.conhecatangaradaserra.com.br/2016/02/tangara-com-abairramento-concluido-novo.html",
  },
  {
    titulo: "IBGE: formação administrativa e distritos",
    url: "https://cidades.ibge.gov.br/brasil/mt/tangara-da-serra/historico",
  },
] as const;

// A lista municipal distingue bairros dos loteamentos. Não inferir direções, CEPs ou geocercas.
export const BAIRROS_REFERENCIA_TANGARA = [
  "Centro",
  "Jardim Goiás",
  "Jardim Shangri-lá",
  "Jardim dos Ipês",
  "Jardim Alto da Boa Vista",
  "Jardim Aeroporto",
  "Jardim Nazaré",
  "Jardim Parque Universitário",
  "Jardim Rio Preto",
  "Jardim Cidade Alta",
  "Jardim Parque Figueira",
  "Jardim Esmeralda",
  "Jardim Monte Líbano",
  "Jardim Acácia",
  "Jardim Parque Tangará",
  "Jardim Santa Lúcia",
  "Jardim Morada do Sol",
  "Jardim Parque da Serra",
  "Jardim Buritis",
  "Jardim Dona Júlia",
  "Parque das Mansões",
  "Jardim Tarumã",
  "Jardim Tanaka",
  "Jardim Horizonte",
  "Jardim São Paulo",
  "Jardim Mituo",
  "Jardim Europa",
  "Jardim Floriza",
] as const;
export const DISTRITOS_REFERENCIA_TANGARA = ["Progresso", "São Joaquim", "São Jorge", "Tapirapuã"] as const;
const observacao =
  "Referência inicial, sujeita à conferência local. Agrupe ou classifique em Norte/Sul/Leste/Oeste após validar a cobertura operacional. Não representa geocerca nem rota homologada. Tarifas, prazos, dias de atendimento e CEPs não foram fornecidos; configurar antes de ativar.";

/** Importação somente por ação explícita no painel; nunca semear dados comerciais no GET. */
export const BASE_FRETES_TANGARA: DadosFreteLoja[] = [
  ...BAIRROS_REFERENCIA_TANGARA.map(
    (bairro, indice): DadosFreteLoja => ({
      ...novoFreteLoja(),
      codigo: `TGA-BAIRRO-${String(indice + 1).padStart(2, "0")}`,
      nome: `Região de atendimento · ${bairro}`,
      regiao: bairro === "Centro" ? "central" : "personalizada",
      bairros: [bairro],
      descricaoCobertura: `Bairro de referência: ${bairro}. Loteamentos, logradouros e limites a conferir no mapa municipal.`,
      diasAtendimento: [],
      fonteReferencia: REFERENCIAS_FRETES_TANGARA[1].url,
      observacoes: observacao,
    }),
  ),
  ...DISTRITOS_REFERENCIA_TANGARA.map(
    (distrito, indice): DadosFreteLoja => ({
      ...novoFreteLoja(),
      codigo: `TGA-DISTRITO-${String(indice + 1).padStart(2, "0")}`,
      nome: `Distrito · ${distrito}`,
      regiao: "rural",
      localidades: [distrito],
      descricaoCobertura: `Distrito de referência: ${distrito}. Cobertura de estradas, chácaras e localidades deve ser detalhada pela operação.`,
      diasAtendimento: [],
      fonteReferencia: REFERENCIAS_FRETES_TANGARA[3].url,
      observacoes: `${observacao} O histórico IBGE cita a divisão territorial de 2014; validar atualizações antes de operar.`,
    }),
  ),
];
