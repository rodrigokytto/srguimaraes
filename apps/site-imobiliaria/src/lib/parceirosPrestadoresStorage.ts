/**
 * Gestão e Persistência de Parceiros & Prestadores Credenciados - Resolve Casa Nova
 * Tangará da Serra (MT) · Grupo Casa Nova & Kytto
 */

export interface ParceiroPrestador {
  id: string;
  protocolo: string;
  tipoPessoa: "fisica" | "juridica" | "mei";
  nomeCompleto: string;
  cpfCnpj: string;
  razaoSocial?: string;
  whatsapp: string;
  email: string;
  especialidades: string[];
  bairrosAtendimento: string[];
  possuiVeiculo: boolean;
  tipoVeiculo: "moto" | "carro" | "utilitario" | "nenhum";
  possuiFerramentas: "completas" | "parciais" | "nenhuma";
  anosExperiencia: number;
  chavePix: string;
  tipoChavePix: "cpf_cnpj" | "celular" | "email" | "aleatoria";
  descricaoExperiencia?: string;
  status: "pendente_homologacao" | "homologado_ativo" | "em_analise" | "bloqueado";
  cadastradoEm: string;
  homologadoEm?: string;
  avaliacoesMedia?: number;
  totalAtendimentos?: number;
  observacoesInternas?: string;
}

const CHAVE_STORAGE = "casanova_resolve_parceiros_prestadores_v1";

export const ESPECIALIDADES_HOMOLOGADAS = [
  "Eletricista Residencial / Predial (NR-10)",
  "Encanador & Instalações Hidráulicas (Samae)",
  "Pedreiro & Alvenaria Estrutural",
  "Pintor Imobiliário & Acabamento Fino",
  "Técnico de Climatização & Ar-Condicionado",
  "Montador de Móveis & Esquadrias",
  "Serralheiro & Soldador",
  "Calheiro & Telhadista",
  "Gesseiro & Drywall",
  "Vidraceiro & Box Blindex",
  "Jardineiro & Paisagista",
  "Limpeza Pós-Obra & Higienização",
  "Mestre de Obras & Construtor",
  "Instalador de Fechaduras Digitais & CFTV",
];

export const PARCEIROS_INICIAIS: ParceiroPrestador[] = [
  {
    id: "parc-101",
    protocolo: "PARC-2026-00101",
    tipoPessoa: "mei",
    nomeCompleto: "Marcos Vinicius de Oliveira",
    cpfCnpj: "41.982.341/0001-92",
    razaoSocial: "MV Climatização & Elétrica MEI",
    whatsapp: "65999881122",
    email: "marcos.clima.tga@gmail.com",
    especialidades: ["Técnico de Climatização & Ar-Condicionado", "Eletricista Residencial / Predial (NR-10)"],
    bairrosAtendimento: ["Centro Comercial", "Jardim Europa", "Vila Alta", "Toda Tangará da Serra"],
    possuiVeiculo: true,
    tipoVeiculo: "utilitario",
    possuiFerramentas: "completas",
    anosExperiencia: 8,
    chavePix: "41982341000192",
    tipoChavePix: "cpf_cnpj",
    descricaoExperiencia: "Especialista em climatização inverter, carga de gás R-410A e padrões Energisa MT.",
    status: "homologado_ativo",
    cadastradoEm: "10/11/2026 09:30",
    homologadoEm: "10/11/2026 14:00",
    avaliacoesMedia: 4.9,
    totalAtendimentos: 24,
    observacoesInternas: "Credenciamento aprovado com NR-10 e NR-35 válidas até 2027.",
  },
  {
    id: "parc-102",
    protocolo: "PARC-2026-00102",
    tipoPessoa: "fisica",
    nomeCompleto: "Antônio Carlos Ferreira",
    cpfCnpj: "654.321.987-00",
    whatsapp: "65996654321",
    email: "antonio.ferreira.obras@outlook.com",
    especialidades: ["Pedreiro & Alvenaria Estrutural", "Pintor Imobiliário & Acabamento Fino"],
    bairrosAtendimento: ["Tarumã", "Cidade Alta", "Tangará II", "Jardim Tarumã"],
    possuiVeiculo: true,
    tipoVeiculo: "carro",
    possuiFerramentas: "completas",
    anosExperiencia: 15,
    chavePix: "65996654321",
    tipoChavePix: "celular",
    descricaoExperiencia: "Construção civil pesada, assentamento de porcelanato 120x120 e reboco fino.",
    status: "homologado_ativo",
    cadastradoEm: "12/11/2026 11:15",
    homologadoEm: "12/11/2026 16:30",
    avaliacoesMedia: 4.8,
    totalAtendimentos: 19,
    observacoesInternas: "Excelente histórico de entregas em obras residenciais no Tarumã.",
  },
  {
    id: "parc-103",
    protocolo: "PARC-2026-00103",
    tipoPessoa: "juridica",
    nomeCompleto: "Rodrigo Gonçalves",
    cpfCnpj: "32.456.789/0001-10",
    razaoSocial: "R. Gonçalves Soluções Hidráulicas & Elétricas EIRELI",
    whatsapp: "14997462929",
    email: "rodrigo.goncalves@kytto.com.br",
    especialidades: ["Encanador & Instalações Hidráulicas (Samae)", "Instalador de Fechaduras Digitais & CFTV"],
    bairrosAtendimento: ["Toda Tangará da Serra"],
    possuiVeiculo: true,
    tipoVeiculo: "utilitario",
    possuiFerramentas: "completas",
    anosExperiencia: 12,
    chavePix: "14997462929",
    tipoChavePix: "celular",
    descricaoExperiencia: "Redes hidráulicas prediais, barriletes, caixas d'água e automação de controle de acesso.",
    status: "homologado_ativo",
    cadastradoEm: "15/11/2026 14:00",
    homologadoEm: "15/11/2026 14:30",
    avaliacoesMedia: 5.0,
    totalAtendimentos: 7,
    observacoesInternas: "Parceiro homologado prioritário para atendimentos do balcão e condomínios.",
  },
  {
    id: "parc-104",
    protocolo: "PARC-2026-00104",
    tipoPessoa: "mei",
    nomeCompleto: "Cleber Silva Santos",
    cpfCnpj: "51.123.456/0001-88",
    razaoSocial: "Cleber Montagens & Reparos MEI",
    whatsapp: "65998123456",
    email: "cleber.montador@yahoo.com.br",
    especialidades: ["Montador de Móveis & Esquadrias", "Calheiro & Telhadista"],
    bairrosAtendimento: ["Centro Comercial", "Vila Alta", "Jardim Europa"],
    possuiVeiculo: true,
    tipoVeiculo: "moto",
    possuiFerramentas: "completas",
    anosExperiencia: 6,
    chavePix: "cleber.montador@yahoo.com.br",
    tipoChavePix: "email",
    descricaoExperiencia: "Montagem de cozinhas planejadas, armários, conserto de calhas e rufos metálicos.",
    status: "pendente_homologacao",
    cadastradoEm: "16/11/2026 08:20",
    avaliacoesMedia: 0,
    totalAtendimentos: 0,
    observacoesInternas: "Cadastro recebido pelo portal público. Aguardando conferência de CNH e certidão MEI.",
  },
];

export function carregarParceirosPrestadores(): ParceiroPrestador[] {
  if (typeof window === "undefined") return PARCEIROS_INICIAIS;
  try {
    const salvo = localStorage.getItem(CHAVE_STORAGE);
    if (!salvo) {
      localStorage.setItem(CHAVE_STORAGE, JSON.stringify(PARCEIROS_INICIAIS));
      return PARCEIROS_INICIAIS;
    }
    const lista = JSON.parse(salvo);
    if (!Array.isArray(lista) || lista.length === 0) {
      localStorage.setItem(CHAVE_STORAGE, JSON.stringify(PARCEIROS_INICIAIS));
      return PARCEIROS_INICIAIS;
    }
    return lista;
  } catch {
    return PARCEIROS_INICIAIS;
  }
}

export function salvarParceiroPrestador(
  dados: Omit<ParceiroPrestador, "id" | "protocolo" | "cadastradoEm" | "status">,
): ParceiroPrestador {
  const lista = carregarParceirosPrestadores();
  const proximoNum = 100 + lista.length + 1;
  const novo: ParceiroPrestador = {
    ...dados,
    id: `parc-${proximoNum}`,
    protocolo: `PARC-2026-${String(proximoNum).padStart(5, "0")}`,
    status: "pendente_homologacao",
    cadastradoEm: new Date().toLocaleString("pt-BR", {
      day: "2-digit",
      month: "2-digit",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    }),
    avaliacoesMedia: 0,
    totalAtendimentos: 0,
  };

  const novaLista = [novo, ...lista];
  if (typeof window !== "undefined") {
    try {
      localStorage.setItem(CHAVE_STORAGE, JSON.stringify(novaLista));
    } catch {
      // storage quota safe
    }
  }
  return novo;
}

export function atualizarStatusParceiro(
  id: string,
  status: ParceiroPrestador["status"],
  obs?: string,
): ParceiroPrestador | null {
  const lista = carregarParceirosPrestadores();
  const idx = lista.findIndex((p) => p.id === id);
  if (idx === -1) return null;

  const atualizado: ParceiroPrestador = {
    ...lista[idx]!,
    status,
    observacoesInternas: obs ?? lista[idx]!.observacoesInternas,
    homologadoEm:
      status === "homologado_ativo"
        ? new Date().toLocaleString("pt-BR", {
            day: "2-digit",
            month: "2-digit",
            year: "numeric",
            hour: "2-digit",
            minute: "2-digit",
          })
        : lista[idx]!.homologadoEm,
  };

  lista[idx] = atualizado;
  if (typeof window !== "undefined") {
    try {
      localStorage.setItem(CHAVE_STORAGE, JSON.stringify(lista));
    } catch {
      // storage quota safe
    }
  }
  return atualizado;
}
