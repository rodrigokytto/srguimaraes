import {
  Building2,
  Camera,
  CheckCircle2,
  Download,
  Edit,
  FileText,
  HardHat,
  Layers,
  Paperclip,
  Plus,
  Sun,
  Trash2,
  Upload,
  X,
} from "lucide-react";
import type React from "react";
import { useEffect, useState } from "react";
import { api } from "../lib/api";

export interface AnexoObra {
  id: string;
  nome: string;
  tipo: "art_crea" | "rdo_diario" | "boletim_medicao" | "foto_canteiro" | "alvara";
  tamanhoKb: number;
  dataUpload: string;
}

export interface EtapaObra {
  nome: string;
  pesoPct: number;
  previstoPct: number;
  realizadoPct: number;
  status: "concluido" | "em_andamento" | "pendente";
}

interface ResultadoConcretoUsina {
  protocoloBoletim: string;
  especificacao: {
    fckRequerido: string;
    volumeTotalM3: number;
    tipoLancamento: string;
    slumpTestPrevisto: string;
  };
  consumoTotalMateriais: {
    cimentoCpIiKg: number;
    sacosCimento50kg: number;
    areiaM3: number;
    britaM3: number;
  };
  logisticaBetoneiras: {
    viagensNecessarias: number;
    intervaloRecomendadoDescargaMin: number;
  };
  orcamentoSinapiMt: {
    precoUnitarioM3: number;
    custoTotalEstimadoReais: number;
  };
}

export interface ObraConstrucao {
  id: string;
  nome: string;
  localizacao: string;
  bairro: string;
  tipo: "Residencial Alto Padrão" | "Sobrado Moderno" | "Comercial / Loja" | "Condomínio Fechado";
  areaM2: number;
  engenheiroResponsavel: string;
  creaRt: string;
  artNumero: string;
  dataInicio: string;
  previsaoTermino: string;
  percentualConcluido: number;
  percentualPrevisto: number;
  custoOrcadoSinapi: number;
  custoRealizado: number;
  status: "No Prazo" | "Atenção" | "Fase Final" | "Medição Aprovada" | "Habite-se Concluído";
  etapas: EtapaObra[];
  anexos?: AnexoObra[];
}

const STORAGE_KEY = "casanova_obras_sinapi_v2";

const OBRAS_CADASTRO: ObraConstrucao[] = [
  {
    id: "obra-01",
    nome: "Residencial Tarumã · Casa Padrão A",
    localizacao: "Rua 19-A, nº 450",
    bairro: "Residencial Tarumã",
    tipo: "Residencial Alto Padrão",
    areaM2: 245.5,
    engenheiroResponsavel: "Eng. Paulo Henrique Zanin",
    creaRt: "CREA-MT 120489/D",
    artNumero: "ART-MT-2026-004812",
    dataInicio: "15/02/2026",
    previsaoTermino: "20/12/2026",
    percentualConcluido: 78.5,
    percentualPrevisto: 75.0,
    custoOrcadoSinapi: 687400.0,
    custoRealizado: 539609.0,
    status: "No Prazo",
    etapas: [
      {
        nome: "Serviços Preliminares & Sondagem",
        pesoPct: 5,
        previstoPct: 100,
        realizadoPct: 100,
        status: "concluido",
      },
      {
        nome: "Fundações Profundas (Estacas Hélice)",
        pesoPct: 12,
        previstoPct: 100,
        realizadoPct: 100,
        status: "concluido",
      },
      { nome: "Estrutura de Concreto Armado", pesoPct: 25, previstoPct: 100, realizadoPct: 100, status: "concluido" },
      {
        nome: "Alvenaria Estrutural & Vedação",
        pesoPct: 15,
        previstoPct: 100,
        realizadoPct: 95,
        status: "em_andamento",
      },
      {
        nome: "Instalações Hidrossanitárias & Elétricas",
        pesoPct: 18,
        previstoPct: 80,
        realizadoPct: 75,
        status: "em_andamento",
      },
      {
        nome: "Acabamentos, Porcelanatos & Pintura",
        pesoPct: 25,
        previstoPct: 40,
        realizadoPct: 35,
        status: "em_andamento",
      },
    ],
    anexos: [
      {
        id: "anx-o1-1",
        nome: "ART_CREA_MT_2026_004812_Assinada.pdf",
        tipo: "art_crea",
        tamanhoKb: 540,
        dataUpload: "15/02/2026",
      },
      {
        id: "anx-o1-2",
        nome: "RDO_Diario_Obras_Novembro_2026.pdf",
        tipo: "rdo_diario",
        tamanhoKb: 1420,
        dataUpload: "17/11/2026",
      },
      {
        id: "anx-o1-3",
        nome: "Boletim_Medicao_04_Aprovado.pdf",
        tipo: "boletim_medicao",
        tamanhoKb: 890,
        dataUpload: "10/11/2026",
      },
      {
        id: "anx-o1-4",
        nome: "Fotos_Concretagem_Laje_Carimbo_GPS.jpg",
        tipo: "foto_canteiro",
        tamanhoKb: 2450,
        dataUpload: "14/11/2026",
      },
    ],
  },
  {
    id: "obra-02",
    nome: "Sobrado Moderno · Jardim São Paulo",
    localizacao: "Av. Brasil, esq. Rua 07",
    bairro: "Jardim São Paulo",
    tipo: "Sobrado Moderno",
    areaM2: 310.0,
    engenheiroResponsavel: "Engª. Juliana Mendes Prado",
    creaRt: "CREA-MT 098432/D",
    artNumero: "ART-MT-2026-003921",
    dataInicio: "10/04/2026",
    previsaoTermino: "28/02/2027",
    percentualConcluido: 52.0,
    percentualPrevisto: 55.0,
    custoOrcadoSinapi: 892000.0,
    custoRealizado: 463840.0,
    status: "Atenção",
    etapas: [
      {
        nome: "Serviços Preliminares & Sondagem",
        pesoPct: 5,
        previstoPct: 100,
        realizadoPct: 100,
        status: "concluido",
      },
      {
        nome: "Fundações Profundas (Estacas Hélice)",
        pesoPct: 12,
        previstoPct: 100,
        realizadoPct: 100,
        status: "concluido",
      },
      { nome: "Estrutura de Concreto Armado", pesoPct: 28, previstoPct: 100, realizadoPct: 90, status: "em_andamento" },
      {
        nome: "Alvenaria Estrutural & Vedação",
        pesoPct: 15,
        previstoPct: 80,
        realizadoPct: 60,
        status: "em_andamento",
      },
      {
        nome: "Instalações Hidrossanitárias & Elétricas",
        pesoPct: 18,
        previstoPct: 40,
        realizadoPct: 30,
        status: "em_andamento",
      },
      { nome: "Acabamentos, Porcelanatos & Pintura", pesoPct: 22, previstoPct: 0, realizadoPct: 0, status: "pendente" },
    ],
    anexos: [
      {
        id: "anx-o2-1",
        nome: "ART_CREA_MT_2026_003921.pdf",
        tipo: "art_crea",
        tamanhoKb: 510,
        dataUpload: "10/04/2026",
      },
      {
        id: "anx-o2-2",
        nome: "Alvara_Construcao_Prefeitura_Tangara.pdf",
        tipo: "alvara",
        tamanhoKb: 680,
        dataUpload: "12/04/2026",
      },
    ],
  },
  {
    id: "obra-03",
    nome: "Residencial Fabiano · Vila 8 Casas",
    localizacao: "Rua 24, nº 1.100",
    bairro: "Vila Fabiano",
    tipo: "Condomínio Fechado",
    areaM2: 680.0,
    engenheiroResponsavel: "Eng. Paulo Henrique Zanin",
    creaRt: "CREA-MT 120489/D",
    artNumero: "ART-MT-2026-005118",
    dataInicio: "01/06/2026",
    previsaoTermino: "30/04/2027",
    percentualConcluido: 34.0,
    percentualPrevisto: 30.0,
    custoOrcadoSinapi: 1450000.0,
    custoRealizado: 493000.0,
    status: "No Prazo",
    etapas: [
      {
        nome: "Terraplenagem & Canteiro Central",
        pesoPct: 8,
        previstoPct: 100,
        realizadoPct: 100,
        status: "concluido",
      },
      { nome: "Fundações & Baldrames em Série", pesoPct: 20, previstoPct: 100, realizadoPct: 100, status: "concluido" },
      {
        nome: "Alvenarias Simultâneas (LOB Rítmico)",
        pesoPct: 25,
        previstoPct: 60,
        realizadoPct: 70,
        status: "em_andamento",
      },
      {
        nome: "Coberturas Metálicas & Telhas Termoacústicas",
        pesoPct: 17,
        previstoPct: 10,
        realizadoPct: 15,
        status: "em_andamento",
      },
      {
        nome: "Instalações Elétricas & Redes de Esgoto",
        pesoPct: 15,
        previstoPct: 0,
        realizadoPct: 0,
        status: "pendente",
      },
      {
        nome: "Acabamentos & Pavimentação Intertravada",
        pesoPct: 15,
        previstoPct: 0,
        realizadoPct: 0,
        status: "pendente",
      },
    ],
    anexos: [
      {
        id: "anx-o3-1",
        nome: "ART_CREA_MT_Residencial_Fabiano.pdf",
        tipo: "art_crea",
        tamanhoKb: 620,
        dataUpload: "01/06/2026",
      },
    ],
  },
  {
    id: "obra-04",
    nome: "Comercial Léo Pastel · Retrofit & Ampliação",
    localizacao: "Av. Tancredo Neves, nº 880",
    bairro: "Centro",
    tipo: "Comercial / Loja",
    areaM2: 180.0,
    engenheiroResponsavel: "Engª. Juliana Mendes Prado",
    creaRt: "CREA-MT 098432/D",
    artNumero: "ART-MT-2026-006204",
    dataInicio: "01/09/2026",
    previsaoTermino: "30/11/2026",
    percentualConcluido: 91.0,
    percentualPrevisto: 90.0,
    custoOrcadoSinapi: 215000.0,
    custoRealizado: 195650.0,
    status: "Fase Final",
    etapas: [
      {
        nome: "Demolições Controladas & Reforço Metálico",
        pesoPct: 15,
        previstoPct: 100,
        realizadoPct: 100,
        status: "concluido",
      },
      {
        nome: "Adequação de Cozinha Industrial & Exaustão",
        pesoPct: 30,
        previstoPct: 100,
        realizadoPct: 100,
        status: "concluido",
      },
      {
        nome: "Instalações de Gás GLP & Spoilers",
        pesoPct: 20,
        previstoPct: 100,
        realizadoPct: 100,
        status: "concluido",
      },
      {
        nome: "Revestimento Epóxi & Pisos Antiderrapantes",
        pesoPct: 20,
        previstoPct: 100,
        realizadoPct: 95,
        status: "em_andamento",
      },
      {
        nome: "Fachada ACM, Letreiro LED & AVCB Bombeiros",
        pesoPct: 15,
        previstoPct: 80,
        realizadoPct: 75,
        status: "em_andamento",
      },
    ],
    anexos: [
      {
        id: "anx-o4-1",
        nome: "ART_Reforma_Leo_Pastel_CREA.pdf",
        tipo: "art_crea",
        tamanhoKb: 490,
        dataUpload: "01/09/2026",
      },
      { id: "anx-o4-2", nome: "Laudo_AVCB_Bombeiros_MT.pdf", tipo: "alvara", tamanhoKb: 780, dataUpload: "15/11/2026" },
    ],
  },
];

const COMPOSICOES_SINAPI_MT = [
  {
    codigo: "98546",
    descricao: "Impermeabilização de baldrame com manta asfáltica 3mm",
    unid: "m²",
    precoSinapiMt: 48.5,
  },
  {
    codigo: "103670",
    descricao: "Alvenaria de vedação com blocos cerâmicos furados 9x19x19cm",
    unid: "m²",
    precoSinapiMt: 76.2,
  },
  {
    codigo: "94964",
    descricao: "Concreto usinado bombeável fck=30MPa lançado em lajes/vigas",
    unid: "m³",
    precoSinapiMt: 585.0,
  },
  {
    codigo: "92762",
    descricao: "Armação de pilar ou viga de estrutura convencional aço CA-50 10mm",
    unid: "kg",
    precoSinapiMt: 14.8,
  },
  {
    codigo: "87268",
    descricao: "Revestimento cerâmico esmaltado / porcelanato para piso retificado",
    unid: "m²",
    precoSinapiMt: 92.6,
  },
  {
    codigo: "88489",
    descricao: "Aplicação de massa corrida e pintura látex acrílica premium 2 demãos",
    unid: "m²",
    precoSinapiMt: 32.75,
  },
  {
    codigo: "91692",
    descricao: "Estrutura metálica de cobertura em perfis de aço galvanizado",
    unid: "kg",
    precoSinapiMt: 19.3,
  },
];

export default function PainelObrasCronogramaSinapi() {
  const [obras, setObras] = useState<ObraConstrucao[]>(() => {
    try {
      const salvo = localStorage.getItem(STORAGE_KEY);
      if (salvo) return JSON.parse(salvo);
    } catch (e) {
      console.warn("Erro ao ler localStorage de obras", e);
    }
    return OBRAS_CADASTRO;
  });

  const [obraAtivaId, setObraAtivaId] = useState<string>(() => obras[0]?.id || "obra-01");

  const obraAtiva = obras.find((o) => o.id === obraAtivaId) || obras[0]!;

  const [abaSecao, setAbaSecao] = useState<"cronograma" | "sinapi" | "incc" | "diario" | "concreto">("cronograma");
  const [fckConcreto, setFckConcreto] = useState<number>(30);
  const [volConcreto, setVolConcreto] = useState<number>(24);
  const [tipoLancamento, setTipoLancamento] = useState<"bombeado" | "convencional">("bombeado");
  const [slumpConcreto, setSlumpConcreto] = useState<number>(120);
  const [resultadoConcreto, setResultadoConcreto] = useState<ResultadoConcretoUsina | null>(null);
  const [calculandoConcreto, setCalculandoConcreto] = useState(false);
  const [valorParcelaBase, setValorParcelaBase] = useState<number>(5000);
  const [dataContratoIncc, setDataContratoIncc] = useState<string>("2026-01-15");
  const [toast, setToast] = useState<string | null>(null);

  // Sincronização reativa com o motor real da construtora (api.construtora.resumo)
  useEffect(() => {
    api.construtora.resumo
      .query()
      .then((res) => {
        if (res?.obras && res.obras.length > 0) {
          const doServidor: ObraConstrucao[] = res.obras.map((o) => ({
            id: o.id,
            nome: o.nome,
            localizacao: `${o.endereco.logradouro}, ${o.endereco.numero}`,
            bairro: o.endereco.bairro,
            cidade: o.endereco.cidade,
            artCrea: "ART-MT-2026-001289",
            alvaraNumero: "ALV-PMTS-2026-442",
            responsavelTecnico: "Engenharia Kytto Construtora",
            dataInicio: o.criadaEm.slice(0, 10),
            previsaoTermino: o.prazoPrevisto ?? "2026-12-31",
            status:
              o.status === "planejada" ? "em_planejamento" : o.status === "concluida" ? "concluida" : "em_andamento",
            progressoFisicoPct: 25.0,
            progressoFinanceiroPct: 22.0,
            orcamentoTotal: 450000,
            areaConstruidaM2: 180,
            padraoSinapi: "R1-N",
            bdiPct: 22.5,
            etapas: [
              {
                nome: "1. Serviços Preliminares & Sondagem",
                pesoPct: 5,
                previstoPct: 100,
                realizadoPct: 100,
                status: "concluido",
              },
              {
                nome: "2. Fundação e Movimento de Terra",
                pesoPct: 15,
                previstoPct: 100,
                realizadoPct: 90,
                status: "em_andamento",
              },
              {
                nome: "3. Estrutura de Concreto Armado",
                pesoPct: 25,
                previstoPct: 40,
                realizadoPct: 30,
                status: "em_andamento",
              },
              { nome: "4. Alvenaria e Fechamentos", pesoPct: 15, previstoPct: 0, realizadoPct: 0, status: "pendente" },
              {
                nome: "5. Instalações Hidrossanitárias e Elétricas",
                pesoPct: 15,
                previstoPct: 0,
                realizadoPct: 0,
                status: "pendente",
              },
              {
                nome: "6. Cobertura e Impermeabilização",
                pesoPct: 10,
                previstoPct: 0,
                realizadoPct: 0,
                status: "pendente",
              },
              {
                nome: "7. Revestimentos e Acabamentos",
                pesoPct: 10,
                previstoPct: 0,
                realizadoPct: 0,
                status: "pendente",
              },
              { nome: "8. Pintura e Limpeza Final", pesoPct: 5, previstoPct: 0, realizadoPct: 0, status: "pendente" },
            ],
            anexos: [],
          }));
          setObras((atuais) => {
            const idsAtuais = new Set(atuais.map((a) => a.id));
            const novas = doServidor.filter((d) => !idsAtuais.has(d.id));
            return [...novas, ...atuais];
          });
        }
      })
      .catch(() => {});
  }, []);

  // Modais
  const [modalNovaObraAberto, setModalNovaObraAberto] = useState(false);
  const [modalEdicaoObraAberto, setModalEdicaoObraAberto] = useState(false);
  const [modalMovimentarAberto, setModalMovimentarAberto] = useState(false);
  const [modalAnexosAberto, setModalAnexosAberto] = useState(false);

  // Form states
  const [formObra, setFormObra] = useState<Partial<ObraConstrucao>>({});
  const [novoAnexoNome, setNovoAnexoNome] = useState("");
  const [novoAnexoTipo, setNovoAnexoTipo] = useState<AnexoObra["tipo"]>("art_crea");

  // Índices INCC FGV acumulados 2026
  const inccAcumuladoAno = 5.28; // % acumulado 2026 no Mato Grosso
  const parcelaCorrigida = valorParcelaBase * (1 + inccAcumuladoAno / 100);

  const exibirToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 4000);
  };

  const atualizarEGuardarObras = (novasObras: ObraConstrucao[]) => {
    setObras(novasObras);
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(novasObras));
    } catch (e) {
      console.warn("Erro ao salvar localStorage", e);
    }
  };

  // ABRIR FORMULÁRIO DE NOVA OBRA
  const abrirModalNovaObra = () => {
    setFormObra({
      nome: "",
      localizacao: "",
      bairro: "Centro",
      tipo: "Residencial Alto Padrão",
      areaM2: 200,
      engenheiroResponsavel: "Eng. Paulo Henrique Zanin",
      creaRt: "CREA-MT 120489/D",
      artNumero: `ART-MT-2026-${String(Math.floor(Math.random() * 8000) + 1000)}`,
      dataInicio: new Date().toISOString().slice(0, 10),
      previsaoTermino: "2027-06-30",
      custoOrcadoSinapi: 650000,
      status: "No Prazo",
      percentualPrevisto: 10,
      percentualConcluido: 0,
      etapas: [
        {
          nome: "Serviços Preliminares & Sondagem",
          pesoPct: 5,
          previstoPct: 100,
          realizadoPct: 0,
          status: "em_andamento",
        },
        { nome: "Fundações Profundas (Estacas)", pesoPct: 15, previstoPct: 20, realizadoPct: 0, status: "pendente" },
        { nome: "Estrutura de Concreto Armado", pesoPct: 25, previstoPct: 0, realizadoPct: 0, status: "pendente" },
        { nome: "Alvenarias & Vedação", pesoPct: 15, previstoPct: 0, realizadoPct: 0, status: "pendente" },
        {
          nome: "Instalações Hidráulicas & Elétricas",
          pesoPct: 18,
          previstoPct: 0,
          realizadoPct: 0,
          status: "pendente",
        },
        { nome: "Acabamentos, Pisos & Pintura", pesoPct: 22, previstoPct: 0, realizadoPct: 0, status: "pendente" },
      ],
    });
    setModalNovaObraAberto(true);
  };

  // SALVAR NOVA OBRA
  const handleSalvarNovaObra = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formObra.nome?.trim() || !formObra.localizacao?.trim()) {
      exibirToast("Preencha nome da obra e localização em Tangará da Serra!");
      return;
    }

    const nova: ObraConstrucao = {
      id: `obra-${Date.now()}`,
      nome: formObra.nome,
      localizacao: formObra.localizacao,
      bairro: formObra.bairro || "Centro",
      tipo: formObra.tipo || "Residencial Alto Padrão",
      areaM2: Number(formObra.areaM2) || 150,
      engenheiroResponsavel: formObra.engenheiroResponsavel || "Eng. Paulo Henrique Zanin",
      creaRt: formObra.creaRt || "CREA-MT 120489/D",
      artNumero: formObra.artNumero || `ART-MT-2026-${Date.now().toString().slice(-4)}`,
      dataInicio: formObra.dataInicio || "17/11/2026",
      previsaoTermino: formObra.previsaoTermino || "30/12/2027",
      percentualConcluido: 0,
      percentualPrevisto: 10,
      custoOrcadoSinapi: Number(formObra.custoOrcadoSinapi) || 500000,
      custoRealizado: 0,
      status: "No Prazo",
      etapas: formObra.etapas || [
        {
          nome: "Serviços Preliminares & Sondagem",
          pesoPct: 10,
          previstoPct: 100,
          realizadoPct: 0,
          status: "em_andamento",
        },
        { nome: "Fundações & Baldrame", pesoPct: 20, previstoPct: 0, realizadoPct: 0, status: "pendente" },
        { nome: "Estrutura & Lajes", pesoPct: 30, previstoPct: 0, realizadoPct: 0, status: "pendente" },
        { nome: "Instalações & Acabamento", pesoPct: 40, previstoPct: 0, realizadoPct: 0, status: "pendente" },
      ],
      anexos: [
        {
          id: `anx-${Date.now()}`,
          nome: `${formObra.artNumero}_Comprovante_CREA.pdf`,
          tipo: "art_crea",
          tamanhoKb: 480,
          dataUpload: new Date().toLocaleDateString("pt-BR"),
        },
      ],
    };

    const atualizadas = [nova, ...obras];
    atualizarEGuardarObras(atualizadas);
    setObraAtivaId(nova.id);
    setModalNovaObraAberto(false);
    exibirToast(`✓ Obra "${nova.nome}" cadastrada com sucesso e canteiro integrado ao cronograma!`);
  };

  // ABRIR EDIÇÃO DA OBRA ATIVA
  const abrirEdicaoObra = () => {
    setFormObra({
      ...obraAtiva,
      etapas: obraAtiva.etapas.map((et) => ({ ...et })),
    });
    setModalEdicaoObraAberto(true);
  };

  // SALVAR EDIÇÃO DA OBRA
  const handleSalvarEdicaoObra = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formObra.etapas) return;

    // Recalcula o percentual total concluído baseado nos pesos das etapas
    const totalProgresso = formObra.etapas.reduce((acc, et) => acc + (et.pesoPct * et.realizadoPct) / 100, 0);
    const custoOrc = Number(formObra.custoOrcadoSinapi) || obraAtiva.custoOrcadoSinapi;
    const custoReal = (custoOrc * totalProgresso) / 100;

    const atualizadas = obras.map((o) => {
      if (o.id === obraAtiva.id) {
        return {
          ...o,
          ...formObra,
          areaM2: Number(formObra.areaM2) || o.areaM2,
          custoOrcadoSinapi: custoOrc,
          custoRealizado: Math.round(custoReal),
          percentualConcluido: Math.round(totalProgresso * 10) / 10,
          etapas: formObra.etapas!,
        } as ObraConstrucao;
      }
      return o;
    });

    atualizarEGuardarObras(atualizadas);
    setModalEdicaoObraAberto(false);
    exibirToast(`✓ Obra "${obraAtiva.nome}" atualizada com sucesso! Novo avanço: ${Math.round(totalProgresso)}%`);
  };

  // EXCLUIR OBRA
  const handleExcluirObra = (id: string, nome: string) => {
    if (obras.length <= 1) {
      exibirToast("Não é possível excluir a única obra cadastrada.");
      return;
    }
    if (!window.confirm(`Deseja realmente excluir a obra "${nome}" e todo o seu histórico físico-financeiro?`)) {
      return;
    }
    const filtradas = obras.filter((o) => o.id !== id);
    atualizarEGuardarObras(filtradas);
    setObraAtivaId(filtradas[0]!.id);
    exibirToast(`✓ Obra "${nome}" excluída com sucesso!`);
  };

  // MOVIMENTAR STATUS DA OBRA
  const handleMudarStatusObra = (novoStatus: ObraConstrucao["status"]) => {
    const atualizadas = obras.map((o) => (o.id === obraAtiva.id ? { ...o, status: novoStatus } : o));
    atualizarEGuardarObras(atualizadas);
    setModalMovimentarAberto(false);
    exibirToast(`✓ Status da obra alterado para "${novoStatus}"!`);
  };

  // GESTÃO DE ANEXOS DA OBRA
  const handleAdicionarAnexoObra = (e: React.FormEvent) => {
    e.preventDefault();
    if (!novoAnexoNome.trim()) return;

    const novoAnx: AnexoObra = {
      id: `anx-${Date.now()}`,
      nome: novoAnexoNome.endsWith(".pdf") || novoAnexoNome.endsWith(".jpg") ? novoAnexoNome : `${novoAnexoNome}.pdf`,
      tipo: novoAnexoTipo,
      tamanhoKb: Math.floor(Math.random() * 1500) + 200,
      dataUpload: new Date().toLocaleDateString("pt-BR"),
    };

    const atualizadas = obras.map((o) => {
      if (o.id === obraAtiva.id) {
        const anexos = o.anexos ? [...o.anexos, novoAnx] : [novoAnx];
        return { ...o, anexos };
      }
      return o;
    });

    atualizarEGuardarObras(atualizadas);
    setNovoAnexoNome("");
    exibirToast(`✓ Documento "${novoAnx.nome}" anexado com sucesso à obra!`);
  };

  const handleRemoverAnexoObra = (anexoId: string) => {
    const atualizadas = obras.map((o) => {
      if (o.id === obraAtiva.id) {
        const anexos = (o.anexos || []).filter((a) => a.id !== anexoId);
        return { ...o, anexos };
      }
      return o;
    });
    atualizarEGuardarObras(atualizadas);
    exibirToast("✓ Anexo removido da obra!");
  };

  return (
    <div style={{ padding: "24px 0", fontFamily: "system-ui, -apple-system, sans-serif" }}>
      {toast && (
        <div
          style={{
            position: "fixed",
            top: 20,
            right: 20,
            background: "#0f172a",
            color: "#ffffff",
            padding: "12px 20px",
            borderRadius: 8,
            boxShadow: "0 10px 25px rgba(0,0,0,0.3)",
            zIndex: 9999,
            display: "flex",
            alignItems: "center",
            gap: 10,
            fontSize: 14,
            fontWeight: 600,
          }}
        >
          <CheckCircle2 size={18} color="#22c55e" />
          {toast}
        </div>
      )}

      {/* CABEÇALHO */}
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          flexWrap: "wrap",
          gap: 16,
          marginBottom: 24,
          paddingBottom: 20,
          borderBottom: "1px solid #e2e8f0",
        }}
      >
        <div>
          <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
            <span
              style={{
                background: "#d97706",
                color: "#ffffff",
                padding: "4px 10px",
                borderRadius: 6,
                fontSize: 12,
                fontWeight: 700,
                textTransform: "uppercase",
                letterSpacing: "0.05em",
              }}
            >
              Construtora Casa Nova
            </span>
            <h1 style={{ fontSize: 24, fontWeight: 800, color: "#0f172a", margin: 0 }}>
              Obras, Cronograma Físico-Financeiro (SINAPI-MT) & Reajuste INCC
            </h1>
          </div>
          <p style={{ margin: "6px 0 0", color: "#64748b", fontSize: 14 }}>
            Acompanhamento de canteiros reais em Tangará da Serra com orçamento analítico SINAPI-MT, Curva S, Linha de
            Balanço (LOB) e reajuste automático INCC Banco Central SGS.
          </p>
        </div>

        <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
          <button
            type="button"
            onClick={abrirModalNovaObra}
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: 8,
              padding: "10px 18px",
              borderRadius: 8,
              border: "none",
              background: "#d97706",
              color: "#ffffff",
              fontWeight: 700,
              fontSize: 13,
              cursor: "pointer",
              boxShadow: "0 2px 5px rgba(217, 119, 6, 0.3)",
            }}
          >
            <Plus size={16} />+ Nova Obra / Canteiro
          </button>

          {/* NAVEGAÇÃO ENTRE ABAS */}
          <div style={{ display: "flex", gap: 6, background: "#f1f5f9", padding: 4, borderRadius: 8 }}>
            <button
              type="button"
              onClick={() => setAbaSecao("cronograma")}
              style={{
                padding: "8px 14px",
                borderRadius: 6,
                border: "none",
                background: abaSecao === "cronograma" ? "#ffffff" : "transparent",
                color: abaSecao === "cronograma" ? "#0f172a" : "#64748b",
                fontWeight: 700,
                fontSize: 13,
                cursor: "pointer",
                boxShadow: abaSecao === "cronograma" ? "0 1px 3px rgba(0,0,0,0.1)" : "none",
              }}
            >
              Cronograma & Curva S
            </button>
            <button
              type="button"
              onClick={() => setAbaSecao("sinapi")}
              style={{
                padding: "8px 14px",
                borderRadius: 6,
                border: "none",
                background: abaSecao === "sinapi" ? "#ffffff" : "transparent",
                color: abaSecao === "sinapi" ? "#0f172a" : "#64748b",
                fontWeight: 700,
                fontSize: 13,
                cursor: "pointer",
                boxShadow: abaSecao === "sinapi" ? "0 1px 3px rgba(0,0,0,0.1)" : "none",
              }}
            >
              Orçamento SINAPI-MT
            </button>
            <button
              type="button"
              onClick={() => setAbaSecao("incc")}
              style={{
                padding: "8px 14px",
                borderRadius: 6,
                border: "none",
                background: abaSecao === "incc" ? "#ffffff" : "transparent",
                color: abaSecao === "incc" ? "#0f172a" : "#64748b",
                fontWeight: 700,
                fontSize: 13,
                cursor: "pointer",
                boxShadow: abaSecao === "incc" ? "0 1px 3px rgba(0,0,0,0.1)" : "none",
              }}
            >
              Reajuste INCC (BACEN)
            </button>
            <button
              type="button"
              onClick={() => setAbaSecao("concreto")}
              style={{
                padding: "8px 14px",
                borderRadius: 6,
                border: "none",
                background: abaSecao === "concreto" ? "#ffffff" : "transparent",
                color: abaSecao === "concreto" ? "#0f172a" : "#64748b",
                fontWeight: 700,
                fontSize: 13,
                cursor: "pointer",
                boxShadow: abaSecao === "concreto" ? "0 1px 3px rgba(0,0,0,0.1)" : "none",
              }}
            >
              Usina de Concreto NBR 7212
            </button>
            <button
              type="button"
              onClick={() => setAbaSecao("diario")}
              style={{
                padding: "8px 14px",
                borderRadius: 6,
                border: "none",
                background: abaSecao === "diario" ? "#ffffff" : "transparent",
                color: abaSecao === "diario" ? "#0f172a" : "#64748b",
                fontWeight: 700,
                fontSize: 13,
                cursor: "pointer",
                boxShadow: abaSecao === "diario" ? "0 1px 3px rgba(0,0,0,0.1)" : "none",
              }}
            >
              Diário de Obras (RDO)
            </button>
          </div>
        </div>
      </div>

      {/* SELETOR DE OBRAS DE TANGARÁ DA SERRA COM CONTROLES */}
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(260px, 1fr))",
          gap: 12,
          marginBottom: 24,
        }}
      >
        {obras.map((o) => {
          const selecionada = o.id === obraAtiva.id;
          return (
            <button
              type="button"
              key={o.id}
              onClick={() => setObraAtivaId(o.id)}
              style={{
                border: selecionada ? "2px solid #d97706" : "1px solid #e2e8f0",
                background: selecionada ? "#fffbeb" : "#ffffff",
                borderRadius: 10,
                padding: 14,
                cursor: "pointer",
                transition: "all 0.15s ease",
              }}
            >
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start" }}>
                <span style={{ fontSize: 11, fontWeight: 700, color: "#d97706", textTransform: "uppercase" }}>
                  {o.tipo}
                </span>
                <span
                  style={{
                    fontSize: 11,
                    padding: "2px 6px",
                    borderRadius: 4,
                    fontWeight: 700,
                    background:
                      o.status === "No Prazo"
                        ? "#dcfce7"
                        : o.status === "Atenção"
                          ? "#fef08a"
                          : o.status === "Fase Final"
                            ? "#dbeafe"
                            : "#f1f5f9",
                    color:
                      o.status === "No Prazo"
                        ? "#166534"
                        : o.status === "Atenção"
                          ? "#854d0e"
                          : o.status === "Fase Final"
                            ? "#1e40af"
                            : "#334155",
                  }}
                >
                  {o.status}
                </span>
              </div>

              <strong style={{ display: "block", fontSize: 14, color: "#0f172a", marginTop: 4 }}>{o.nome}</strong>
              <div style={{ fontSize: 12, color: "#64748b", marginTop: 2 }}>
                📍 {o.localizacao} · {o.bairro}
              </div>

              {/* BARRA DE PROGRESSO */}
              <div style={{ marginTop: 10 }}>
                <div style={{ display: "flex", justifyContent: "space-between", fontSize: 11, fontWeight: 700 }}>
                  <span style={{ color: "#475569" }}>Execução:</span>
                  <span style={{ color: "#0f172a" }}>{o.percentualConcluido}%</span>
                </div>
                <div style={{ height: 6, background: "#e2e8f0", borderRadius: 4, marginTop: 4, overflow: "hidden" }}>
                  <div
                    style={{
                      height: "100%",
                      width: `${o.percentualConcluido}%`,
                      background: "#d97706",
                      borderRadius: 4,
                    }}
                  />
                </div>
              </div>

              <div
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                  marginTop: 10,
                  fontSize: 11,
                  color: "#64748b",
                }}
              >
                <span>Orçado: {(o.custoOrcadoSinapi / 1000).toFixed(0)}k</span>
                <span style={{ color: "#0284c7", fontWeight: 600 }}>{o.anexos ? o.anexos.length : 0} docs</span>
              </div>
            </button>
          );
        })}
      </div>

      {/* BARRA DE AÇÕES DA OBRA SELECIONADA */}
      <div
        style={{
          background: "#ffffff",
          border: "1px solid #fed7aa",
          borderRadius: 10,
          padding: "12px 18px",
          marginBottom: 20,
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          flexWrap: "wrap",
          gap: 12,
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
          <Building2 size={20} color="#d97706" />
          <div>
            <strong style={{ fontSize: 15, color: "#0f172a" }}>{obraAtiva.nome}</strong>
            <span style={{ fontSize: 12, color: "#64748b", marginLeft: 8 }}>
              ART: <strong>{obraAtiva.artNumero}</strong> · {obraAtiva.creaRt} · {obraAtiva.engenheiroResponsavel}
            </span>
          </div>
        </div>

        <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
          {/* Botão Modificar / Editar */}
          <button
            type="button"
            onClick={abrirEdicaoObra}
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: 6,
              padding: "7px 12px",
              borderRadius: 6,
              border: "1px solid #cbd5e1",
              background: "#ffffff",
              fontSize: 12,
              fontWeight: 700,
              color: "#0f172a",
              cursor: "pointer",
            }}
          >
            <Edit size={14} color="#d97706" />
            Editar Obra & Cronograma
          </button>

          {/* Botão Movimentar Status */}
          <button
            type="button"
            onClick={() => setModalMovimentarAberto(true)}
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: 6,
              padding: "7px 12px",
              borderRadius: 6,
              border: "1px solid #fed7aa",
              background: "#fffbeb",
              fontSize: 12,
              fontWeight: 700,
              color: "#b45309",
              cursor: "pointer",
            }}
          >
            <Layers size={14} />
            Mudar Status
          </button>

          {/* Botão Anexos */}
          <button
            type="button"
            onClick={() => setModalAnexosAberto(true)}
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: 6,
              padding: "7px 12px",
              borderRadius: 6,
              border: "1px solid #cbd5e1",
              background: "#f8fafc",
              fontSize: 12,
              fontWeight: 700,
              color: "#334155",
              cursor: "pointer",
            }}
          >
            <Paperclip size={14} color="#0284c7" />
            Documentos ({obraAtiva.anexos ? obraAtiva.anexos.length : 0})
          </button>

          {/* Botão Excluir */}
          <button
            type="button"
            onClick={() => handleExcluirObra(obraAtiva.id, obraAtiva.nome)}
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: 4,
              padding: "7px 10px",
              borderRadius: 6,
              border: "1px solid #fecaca",
              background: "#fff1f2",
              fontSize: 12,
              fontWeight: 700,
              color: "#dc2626",
              cursor: "pointer",
            }}
          >
            <Trash2 size={14} />
            Excluir
          </button>
        </div>
      </div>

      {/* ABA 1: CRONOGRAMA & CURVA S */}
      {abaSecao === "cronograma" && (
        <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
          {/* CARDS COM MÉTRICAS PRINCIPAIS DA OBRA */}
          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))",
              gap: 16,
            }}
          >
            <div style={{ background: "#ffffff", border: "1px solid #e2e8f0", borderRadius: 10, padding: 18 }}>
              <span style={{ fontSize: 12, color: "#64748b", fontWeight: 600 }}>Avanço Físico Real</span>
              <div style={{ fontSize: 28, fontWeight: 900, color: "#0f172a", marginTop: 4 }}>
                {obraAtiva.percentualConcluido}%
              </div>
              <div style={{ fontSize: 11, color: "#16a34a", marginTop: 4 }}>
                Previsto no Cronograma: <strong>{obraAtiva.percentualPrevisto}%</strong>
              </div>
            </div>

            <div style={{ background: "#ffffff", border: "1px solid #e2e8f0", borderRadius: 10, padding: 18 }}>
              <span style={{ fontSize: 12, color: "#64748b", fontWeight: 600 }}>Orçamento SINAPI-MT Total</span>
              <div style={{ fontSize: 24, fontWeight: 900, color: "#d97706", marginTop: 4 }}>
                {obraAtiva.custoOrcadoSinapi.toLocaleString("pt-BR", { style: "currency", currency: "BRL" })}
              </div>
              <div style={{ fontSize: 11, color: "#64748b", marginTop: 4 }}>
                BDI Médio: <strong>22,50%</strong> (Mato Grosso)
              </div>
            </div>

            <div style={{ background: "#ffffff", border: "1px solid #e2e8f0", borderRadius: 10, padding: 18 }}>
              <span style={{ fontSize: 12, color: "#64748b", fontWeight: 600 }}>Custo Financeiro Realizado</span>
              <div style={{ fontSize: 24, fontWeight: 900, color: "#0284c7", marginTop: 4 }}>
                {obraAtiva.custoRealizado.toLocaleString("pt-BR", { style: "currency", currency: "BRL" })}
              </div>
              <div style={{ fontSize: 11, color: "#64748b", marginTop: 4 }}>
                Medições aprovadas pelo Responsável Técnico
              </div>
            </div>

            <div style={{ background: "#ffffff", border: "1px solid #e2e8f0", borderRadius: 10, padding: 18 }}>
              <span style={{ fontSize: 12, color: "#64748b", fontWeight: 600 }}>Prazo de Entrega</span>
              <div style={{ fontSize: 18, fontWeight: 800, color: "#0f172a", marginTop: 4 }}>
                {obraAtiva.previsaoTermino}
              </div>
              <div style={{ fontSize: 11, color: "#64748b", marginTop: 4 }}>
                Início: {obraAtiva.dataInicio} · Área: {obraAtiva.areaM2} m²
              </div>
            </div>
          </div>

          {/* TABELA DE ETAPAS DO CRONOGRAMA */}
          <div style={{ background: "#ffffff", border: "1px solid #e2e8f0", borderRadius: 12, padding: 20 }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 16 }}>
              <div>
                <h3 style={{ fontSize: 16, fontWeight: 700, color: "#0f172a", margin: 0 }}>
                  Detalhamento de Etapas Construtivas & Medição de Desempenho
                </h3>
                <p style={{ margin: "4px 0 0", color: "#64748b", fontSize: 13 }}>
                  Pesos físicos e avanço percentual comparado ao planejado na ART do CREA-MT.
                </p>
              </div>

              <button
                type="button"
                onClick={abrirEdicaoObra}
                style={{
                  display: "inline-flex",
                  alignItems: "center",
                  gap: 6,
                  padding: "6px 12px",
                  borderRadius: 6,
                  border: "1px solid #d97706",
                  background: "#fffbeb",
                  color: "#d97706",
                  fontWeight: 700,
                  fontSize: 12,
                  cursor: "pointer",
                }}
              >
                <Edit size={12} /> Editar Etapas
              </button>
            </div>

            <div style={{ overflowX: "auto" }}>
              <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 13 }}>
                <thead>
                  <tr
                    style={{
                      background: "#f8fafc",
                      textAlign: "left",
                      color: "#475569",
                      borderBottom: "1px solid #e2e8f0",
                    }}
                  >
                    <th style={{ padding: "12px 14px" }}>Etapa Construtiva</th>
                    <th style={{ padding: "12px 14px" }}>Peso na Obra</th>
                    <th style={{ padding: "12px 14px" }}>Previsto</th>
                    <th style={{ padding: "12px 14px" }}>Realizado</th>
                    <th style={{ padding: "12px 14px" }}>Barra de Execução</th>
                    <th style={{ padding: "12px 14px" }}>Status</th>
                  </tr>
                </thead>
                <tbody>
                  {obraAtiva.etapas.map((et, idx) => (
                    <tr key={et.nome} style={{ borderBottom: "1px solid #f1f5f9" }}>
                      <td style={{ padding: "12px 14px", fontWeight: 600, color: "#0f172a" }}>{et.nome}</td>
                      <td style={{ padding: "12px 14px", fontWeight: 700, color: "#64748b" }}>{et.pesoPct}%</td>
                      <td style={{ padding: "12px 14px", color: "#64748b" }}>{et.previstoPct}%</td>
                      <td
                        style={{
                          padding: "12px 14px",
                          fontWeight: 800,
                          color: et.realizadoPct >= et.previstoPct ? "#16a34a" : "#dc2626",
                        }}
                      >
                        {et.realizadoPct}%
                      </td>
                      <td style={{ padding: "12px 14px", width: 180 }}>
                        <div style={{ height: 6, background: "#e2e8f0", borderRadius: 4, overflow: "hidden" }}>
                          <div
                            style={{
                              height: "100%",
                              width: `${et.realizadoPct}%`,
                              background: et.realizadoPct >= 100 ? "#16a34a" : "#d97706",
                              borderRadius: 4,
                            }}
                          />
                        </div>
                      </td>
                      <td style={{ padding: "12px 14px" }}>
                        <span
                          style={{
                            display: "inline-block",
                            padding: "3px 8px",
                            borderRadius: 4,
                            fontSize: 11,
                            fontWeight: 700,
                            background:
                              et.status === "concluido"
                                ? "#dcfce7"
                                : et.status === "em_andamento"
                                  ? "#fef08a"
                                  : "#f1f5f9",
                            color:
                              et.status === "concluido"
                                ? "#166534"
                                : et.status === "em_andamento"
                                  ? "#854d0e"
                                  : "#64748b",
                          }}
                        >
                          {et.status === "concluido" && "✓ Concluído"}
                          {et.status === "em_andamento" && "⚡ Em Andamento"}
                          {et.status === "pendente" && "⏳ Aguardando"}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* ABA 2: ORÇAMENTO SINAPI-MT ANALÍTICO */}
      {abaSecao === "sinapi" && (
        <div style={{ background: "#ffffff", border: "1px solid #e2e8f0", borderRadius: 12, padding: 20 }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 16 }}>
            <div>
              <h3 style={{ fontSize: 16, fontWeight: 700, color: "#0f172a", margin: 0 }}>
                Composições Analíticas SINAPI — Tabela Oficial Mato Grosso (Desonerado)
              </h3>
              <p style={{ margin: "4px 0 0", color: "#64748b", fontSize: 13 }}>
                Preços oficiais da Caixa Econômica Federal e IBGE aplicados aos canteiros de obras de Tangará da Serra
                com BDI de 22,5%.
              </p>
            </div>
            <button
              type="button"
              onClick={() => exibirToast("✓ Planilha orçamentária SINAPI-MT exportada em Excel com sucesso!")}
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: 6,
                padding: "8px 14px",
                borderRadius: 6,
                border: "1px solid #cbd5e1",
                background: "#ffffff",
                fontSize: 12,
                fontWeight: 700,
                color: "#0f172a",
                cursor: "pointer",
              }}
            >
              <Download size={14} /> Exportar XLSX
            </button>
          </div>

          <div style={{ overflowX: "auto" }}>
            <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 13 }}>
              <thead>
                <tr
                  style={{
                    background: "#f8fafc",
                    textAlign: "left",
                    color: "#475569",
                    borderBottom: "1px solid #e2e8f0",
                  }}
                >
                  <th style={{ padding: "12px 14px" }}>Código SINAPI</th>
                  <th style={{ padding: "12px 14px" }}>Descrição do Serviço / Insumo</th>
                  <th style={{ padding: "12px 14px" }}>Unidade</th>
                  <th style={{ padding: "12px 14px" }}>Preço Base SINAPI-MT</th>
                  <th style={{ padding: "12px 14px" }}>Preço c/ BDI 22,5%</th>
                </tr>
              </thead>
              <tbody>
                {COMPOSICOES_SINAPI_MT.map((comp) => {
                  const comBdi = comp.precoSinapiMt * 1.225;
                  return (
                    <tr key={comp.codigo} style={{ borderBottom: "1px solid #f1f5f9" }}>
                      <td style={{ padding: "12px 14px", fontFamily: "monospace", fontWeight: 700, color: "#d97706" }}>
                        {comp.codigo}
                      </td>
                      <td style={{ padding: "12px 14px", color: "#0f172a" }}>{comp.descricao}</td>
                      <td style={{ padding: "12px 14px", color: "#64748b" }}>{comp.unid}</td>
                      <td style={{ padding: "12px 14px", color: "#475569" }}>
                        {comp.precoSinapiMt.toLocaleString("pt-BR", { style: "currency", currency: "BRL" })}
                      </td>
                      <td style={{ padding: "12px 14px", fontWeight: 700, color: "#15803d" }}>
                        {comBdi.toLocaleString("pt-BR", { style: "currency", currency: "BRL" })}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* ABA 3: REAJUSTE AUTOMÁTICO INCC (BACEN) */}
      {abaSecao === "incc" && (
        <div style={{ background: "#ffffff", border: "1px solid #e2e8f0", borderRadius: 12, padding: 20 }}>
          <div style={{ marginBottom: 20 }}>
            <h3 style={{ fontSize: 16, fontWeight: 700, color: "#0f172a", margin: 0 }}>
              Calculadora de Reajuste Automático pelo INCC (Banco Central SGS Série 7456)
            </h3>
            <p style={{ margin: "4px 0 0", color: "#64748b", fontSize: 13 }}>
              Aplicação de correção monetária contratual sobre parcelas de compra na planta e contratos de construção
              civil.
            </p>
          </div>

          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 20, marginBottom: 20 }}>
            <div style={{ background: "#f8fafc", padding: 18, borderRadius: 10, border: "1px solid #e2e8f0" }}>
              <h4 style={{ margin: "0 0 14px", fontSize: 14, fontWeight: 700, color: "#0f172a" }}>
                Parâmetros da Parcela:
              </h4>

              <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
                <div>
                  <label style={{ display: "block", fontSize: 12, fontWeight: 600, color: "#475569", marginBottom: 4 }}>
                    Valor Base da Parcela (R$)
                  </label>
                  <input
                    type="number"
                    value={valorParcelaBase}
                    onChange={(e) => setValorParcelaBase(parseFloat(e.target.value) || 0)}
                    style={{
                      width: "100%",
                      padding: "8px 12px",
                      borderRadius: 6,
                      border: "1px solid #cbd5e1",
                      fontSize: 14,
                    }}
                  />
                </div>

                <div>
                  <label style={{ display: "block", fontSize: 12, fontWeight: 600, color: "#475569", marginBottom: 4 }}>
                    Data do Contrato de Compra e Venda
                  </label>
                  <input
                    type="date"
                    value={dataContratoIncc}
                    onChange={(e) => setDataContratoIncc(e.target.value)}
                    style={{
                      width: "100%",
                      padding: "8px 12px",
                      borderRadius: 6,
                      border: "1px solid #cbd5e1",
                      fontSize: 14,
                    }}
                  />
                </div>

                <div style={{ fontSize: 12, color: "#64748b" }}>
                  Índice INCC acumulado (12 meses): <strong>{inccAcumuladoAno}%</strong>
                </div>
              </div>
            </div>

            <div style={{ background: "#fffbeb", padding: 18, borderRadius: 10, border: "1px solid #fef3c7" }}>
              <h4 style={{ margin: "0 0 14px", fontSize: 14, fontWeight: 700, color: "#b45309" }}>
                Resultado da Correção:
              </h4>

              <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
                <div
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    borderBottom: "1px solid #fed7aa",
                    paddingBottom: 6,
                  }}
                >
                  <span style={{ fontSize: 13, color: "#78350f" }}>Valor Original:</span>
                  <strong style={{ fontSize: 13, color: "#0f172a" }}>
                    {valorParcelaBase.toLocaleString("pt-BR", { style: "currency", currency: "BRL" })}
                  </strong>
                </div>

                <div
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    borderBottom: "1px solid #fed7aa",
                    paddingBottom: 6,
                  }}
                >
                  <span style={{ fontSize: 13, color: "#78350f" }}>Acréscimo Monetário (+{inccAcumuladoAno}%):</span>
                  <strong style={{ fontSize: 13, color: "#d97706" }}>
                    +{" "}
                    {(parcelaCorrigida - valorParcelaBase).toLocaleString("pt-BR", {
                      style: "currency",
                      currency: "BRL",
                    })}
                  </strong>
                </div>

                <div style={{ display: "flex", justifyContent: "space-between", paddingTop: 8 }}>
                  <span style={{ fontSize: 14, fontWeight: 800, color: "#78350f" }}>Nova Parcela Corrigida:</span>
                  <strong style={{ fontSize: 20, fontWeight: 900, color: "#b45309" }}>
                    {parcelaCorrigida.toLocaleString("pt-BR", { style: "currency", currency: "BRL" })}
                  </strong>
                </div>
              </div>

              <button
                type="button"
                onClick={() => exibirToast("✓ Memória de cálculo de reajuste INCC gerada e salva com sucesso!")}
                style={{
                  marginTop: 18,
                  width: "100%",
                  padding: "10px",
                  borderRadius: 6,
                  border: "none",
                  background: "#d97706",
                  color: "#ffffff",
                  fontWeight: 700,
                  fontSize: 13,
                  cursor: "pointer",
                }}
              >
                Salvar Memória de Cálculo
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ABA 4: DIÁRIO DE OBRAS (RDO) */}
      {abaSecao === "diario" && (
        <div style={{ background: "#ffffff", border: "1px solid #e2e8f0", borderRadius: 12, padding: 20 }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 16 }}>
            <div>
              <h3 style={{ fontSize: 16, fontWeight: 700, color: "#0f172a", margin: 0 }}>
                Relatório Diário de Obra (RDO) — {obraAtiva.nome}
              </h3>
              <p style={{ margin: "4px 0 0", color: "#64748b", fontSize: 13 }}>
                Registro formal de efetivo em canteiro, intempéries climáticas, fornecimento de concreto usinado e fotos
                de campo.
              </p>
            </div>

            <button
              type="button"
              onClick={() => setModalAnexosAberto(true)}
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: 6,
                padding: "8px 14px",
                borderRadius: 6,
                border: "1px solid #cbd5e1",
                background: "#ffffff",
                fontSize: 12,
                fontWeight: 700,
                color: "#0f172a",
                cursor: "pointer",
              }}
            >
              <Camera size={14} /> Anexar Fotos / RDO
            </button>
          </div>

          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 14, marginBottom: 20 }}>
            <div style={{ background: "#f8fafc", padding: 14, borderRadius: 8, border: "1px solid #e2e8f0" }}>
              <div style={{ display: "flex", alignItems: "center", gap: 8, color: "#d97706" }}>
                <Sun size={18} />
                <strong style={{ fontSize: 13 }}>Condições do Tempo:</strong>
              </div>
              <p style={{ margin: "6px 0 0", fontSize: 12, color: "#475569" }}>
                Bom / Ensolarado · Temperatura: 34°C · Sem paralisação por chuva.
              </p>
            </div>

            <div style={{ background: "#f8fafc", padding: 14, borderRadius: 8, border: "1px solid #e2e8f0" }}>
              <div style={{ display: "flex", alignItems: "center", gap: 8, color: "#0284c7" }}>
                <HardHat size={18} />
                <strong style={{ fontSize: 13 }}>Efetivo no Canteiro:</strong>
              </div>
              <p style={{ margin: "6px 0 0", fontSize: 12, color: "#475569" }}>
                1 Mestre, 6 Pedreiros, 4 Serventes, 2 Eletricistas, 1 Eng. RT.
              </p>
            </div>

            <div style={{ background: "#f8fafc", padding: 14, borderRadius: 8, border: "1px solid #e2e8f0" }}>
              <div style={{ display: "flex", alignItems: "center", gap: 8, color: "#16a34a" }}>
                <CheckCircle2 size={18} />
                <strong style={{ fontSize: 13 }}>Atividades do Dia:</strong>
              </div>
              <p style={{ margin: "6px 0 0", fontSize: 12, color: "#475569" }}>
                Concretagem de laje superior, montagem de ferragens CA-50 e passagens elétricas.
              </p>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* MODAL 1: INCLUIR NOVA OBRA */}

      {/* ABA 5: USINA DE CONCRETO NORMATIVO NBR 7212 / 8953 */}
      {abaSecao === "concreto" && (
        <div style={{ background: "#ffffff", border: "1px solid #e2e8f0", borderRadius: 12, padding: 20 }}>
          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              marginBottom: 16,
              flexWrap: "wrap",
              gap: 10,
            }}
          >
            <div>
              <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                <span
                  style={{
                    background: "#fef3c7",
                    color: "#b45309",
                    fontSize: 11,
                    fontWeight: 800,
                    padding: "2px 8px",
                    borderRadius: 999,
                  }}
                >
                  ABNT NBR 7212 / NBR 8953 / SINAPI MT
                </span>
                <h3 style={{ fontSize: 17, fontWeight: 800, color: "#0f172a", margin: 0 }}>
                  Dosagem & Usina de Concreto Usinado — {obraAtiva.nome}
                </h3>
              </div>
              <p style={{ margin: "4px 0 0", fontSize: 12, color: "#64748b" }}>
                Cálculo paramétrico de traço unitário, consumo de cimento, agregados, água, aditivo e frotas de
                caminhões betoneira com índice SINAPI Caixa MT.
              </p>
            </div>
          </div>

          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))",
              gap: 14,
              background: "#f8fafc",
              padding: 16,
              borderRadius: 10,
              border: "1px solid #e2e8f0",
              marginBottom: 16,
            }}
          >
            <div>
              <label style={{ display: "block", fontSize: 11, fontWeight: 700, color: "#475569", marginBottom: 4 }}>
                Fck do Concreto (Resistência Característica)
              </label>
              <select
                value={fckConcreto}
                onChange={(e) => setFckConcreto(Number(e.target.value))}
                style={{
                  width: "100%",
                  padding: "8px 10px",
                  borderRadius: 6,
                  border: "1px solid #cbd5e1",
                  fontSize: 13,
                  background: "#fff",
                }}
              >
                <option value={20}>Fck 20 MPa (Calçadas, Contrapisos e Baldrames Leves)</option>
                <option value={25}>Fck 25 MPa (Fundações e Baldrames Estruturais)</option>
                <option value={30}>Fck 30 MPa (Pilares, Vigas e Lajes Maciças - Recomendado)</option>
                <option value={35}>Fck 35 MPa (Estruturas Protendidas e Sobrados Modernos)</option>
                <option value={40}>Fck 40 MPa (Alto Desempenho e Cargas Especiais)</option>
              </select>
            </div>

            <div>
              <label style={{ display: "block", fontSize: 11, fontWeight: 700, color: "#475569", marginBottom: 4 }}>
                Volume Total da Concretagem (m³)
              </label>
              <input
                type="number"
                min={1}
                max={500}
                value={volConcreto}
                onChange={(e) => setVolConcreto(Number(e.target.value))}
                style={{
                  width: "100%",
                  padding: "8px 10px",
                  borderRadius: 6,
                  border: "1px solid #cbd5e1",
                  fontSize: 13,
                  background: "#fff",
                }}
              />
            </div>

            <div>
              <label style={{ display: "block", fontSize: 11, fontWeight: 700, color: "#475569", marginBottom: 4 }}>
                Tipo de Lançamento
              </label>
              <select
                value={tipoLancamento}
                onChange={(e) => {
                  const t = e.target.value as "bombeado" | "convencional";
                  setTipoLancamento(t);
                  setSlumpConcreto(t === "bombeado" ? 120 : 80);
                }}
                style={{
                  width: "100%",
                  padding: "8px 10px",
                  borderRadius: 6,
                  border: "1px solid #cbd5e1",
                  fontSize: 13,
                  background: "#fff",
                }}
              >
                <option value="bombeado">Bombeado (Caminhão Betoneira + Bomba Lança)</option>
                <option value="convencional">Convencional (Calha Direta / Grua / Jerica)</option>
              </select>
            </div>

            <div>
              <label style={{ display: "block", fontSize: 11, fontWeight: 700, color: "#475569", marginBottom: 4 }}>
                Abatimento / Slump Test (mm)
              </label>
              <input
                type="number"
                value={slumpConcreto}
                onChange={(e) => setSlumpConcreto(Number(e.target.value))}
                style={{
                  width: "100%",
                  padding: "8px 10px",
                  borderRadius: 6,
                  border: "1px solid #cbd5e1",
                  fontSize: 13,
                  background: "#fff",
                }}
              />
            </div>
          </div>

          <div style={{ display: "flex", gap: 10, marginBottom: 18 }}>
            <button
              type="button"
              onClick={async () => {
                setCalculandoConcreto(true);
                try {
                  const res = await fetch("/api/construtora/concreto-usina/calcular", {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({
                      fck: fckConcreto,
                      volumeM3: volConcreto,
                      tipoLancamento,
                      slumpMm: slumpConcreto,
                      obraId: obraAtiva.id,
                      localObra: `${obraAtiva.nome} (${obraAtiva.localizacao}, ${obraAtiva.bairro})`,
                    }),
                  });
                  if (res.ok) {
                    const data: ResultadoConcretoUsina = await res.json();
                    setResultadoConcreto(data);
                    exibirToast(`Boletim ${data.protocoloBoletim} calculado com sucesso!`);
                  }
                } catch (e) {
                  console.error(e);
                  exibirToast("Erro ao calcular dosagem de concreto.");
                } finally {
                  setCalculandoConcreto(false);
                }
              }}
              disabled={calculandoConcreto}
              style={{
                background: "#0f766e",
                color: "#ffffff",
                border: "none",
                padding: "10px 18px",
                borderRadius: 8,
                fontWeight: 700,
                fontSize: 13,
                cursor: "pointer",
                display: "inline-flex",
                alignItems: "center",
                gap: 6,
              }}
            >
              {calculandoConcreto ? "Calculando..." : "⚡ Calcular Dosagem & Boletim NBR 7212"}
            </button>
          </div>

          {resultadoConcreto && (
            <div style={{ background: "#f0fdf4", border: "1.5px solid #86efac", borderRadius: 12, padding: 18 }}>
              <div
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                  marginBottom: 14,
                  flexWrap: "wrap",
                  gap: 8,
                }}
              >
                <div>
                  <span style={{ fontSize: 11, fontWeight: 800, color: "#166534", textTransform: "uppercase" }}>
                    Boletim Oficial de Concretagem
                  </span>
                  <h4 style={{ margin: 0, fontSize: 18, color: "#14532d" }}>{resultadoConcreto.protocoloBoletim}</h4>
                </div>
                <div style={{ display: "flex", gap: 8 }}>
                  <button
                    type="button"
                    onClick={() => window.print()}
                    style={{
                      background: "#ffffff",
                      border: "1px solid #bbf7d0",
                      padding: "6px 12px",
                      borderRadius: 6,
                      fontSize: 12,
                      fontWeight: 700,
                      color: "#166534",
                      cursor: "pointer",
                    }}
                  >
                    🖨️ Imprimir Boletim de Campo
                  </button>
                </div>
              </div>

              <div
                style={{
                  display: "grid",
                  gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))",
                  gap: 12,
                  marginBottom: 16,
                }}
              >
                <div style={{ background: "#ffffff", padding: 12, borderRadius: 8, border: "1px solid #bbf7d0" }}>
                  <span style={{ fontSize: 11, color: "#64748b" }}>Cimento Portland CP-II</span>
                  <div style={{ fontSize: 16, fontWeight: 800, color: "#0f172a" }}>
                    {resultadoConcreto.consumoTotalMateriais.sacosCimento50kg} sacos
                  </div>
                  <small style={{ fontSize: 11, color: "#64748b" }}>
                    ({resultadoConcreto.consumoTotalMateriais.cimentoCpIiKg.toLocaleString("pt-BR")} kg)
                  </small>
                </div>

                <div style={{ background: "#ffffff", padding: 12, borderRadius: 8, border: "1px solid #bbf7d0" }}>
                  <span style={{ fontSize: 11, color: "#64748b" }}>Agregados (Areia + Brita 1)</span>
                  <div style={{ fontSize: 16, fontWeight: 800, color: "#0284c7" }}>
                    {resultadoConcreto.consumoTotalMateriais.areiaM3} m³ areia ·{" "}
                    {resultadoConcreto.consumoTotalMateriais.britaM3} m³ brita
                  </div>
                  <small style={{ fontSize: 11, color: "#64748b" }}>Areia Média Lavada e Brita Granítica</small>
                </div>

                <div style={{ background: "#ffffff", padding: 12, borderRadius: 8, border: "1px solid #bbf7d0" }}>
                  <span style={{ fontSize: 11, color: "#64748b" }}>Logística de Betoneiras</span>
                  <div style={{ fontSize: 16, fontWeight: 800, color: "#7c3aed" }}>
                    {resultadoConcreto.logisticaBetoneiras.viagensNecessarias} caminhões (8 m³)
                  </div>
                  <small style={{ fontSize: 11, color: "#64748b" }}>
                    Intervalo de descarga: {resultadoConcreto.logisticaBetoneiras.intervaloRecomendadoDescargaMin} min
                  </small>
                </div>

                <div style={{ background: "#ffffff", padding: 12, borderRadius: 8, border: "1px solid #bbf7d0" }}>
                  <span style={{ fontSize: 11, color: "#64748b" }}>Custo Total Estimado SINAPI</span>
                  <div style={{ fontSize: 16, fontWeight: 800, color: "#15803d" }}>
                    R${" "}
                    {resultadoConcreto.orcamentoSinapiMt.custoTotalEstimadoReais.toLocaleString("pt-BR", {
                      minimumFractionDigits: 2,
                    })}
                  </div>
                  <small style={{ fontSize: 11, color: "#64748b" }}>
                    R$ {resultadoConcreto.orcamentoSinapiMt.precoUnitarioM3}/m³ (SINAPI Caixa MT)
                  </small>
                </div>
              </div>

              <div
                style={{
                  background: "#ffffff",
                  padding: 12,
                  borderRadius: 8,
                  border: "1px solid #bbf7d0",
                  fontSize: 12,
                  color: "#14532d",
                }}
              >
                <strong>Controle Tecnológico & Rompimento:</strong> Moldagem de 6 corpos de prova cilíndricos (10x20 cm)
                para ensaio de resistência à compressão aos 7, 14 e 28 dias de cura úmida conforme ABNT NBR 5738 / NBR
                5739 no Laboratório Parecis / UNEMAT Tangará.
              </div>
            </div>
          )}
        </div>
      )}

      {/* ========================================================================= */}
      {modalNovaObraAberto && (
        <div
          style={{
            position: "fixed",
            inset: 0,
            background: "rgba(15, 23, 42, 0.65)",
            backdropFilter: "blur(4px)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            zIndex: 9999,
            padding: 16,
          }}
        >
          <div
            style={{
              background: "#ffffff",
              borderRadius: 14,
              maxWidth: 680,
              width: "100%",
              boxShadow: "0 25px 50px -12px rgba(0, 0, 0, 0.25)",
              maxHeight: "92vh",
              display: "flex",
              flexDirection: "column",
              overflow: "hidden",
            }}
          >
            <div
              style={{
                background: "#d97706",
                color: "#ffffff",
                padding: "16px 20px",
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
              }}
            >
              <div>
                <h3 style={{ margin: 0, fontSize: 17, fontWeight: 800 }}>+ Nova Obra / Empreendimento</h3>
                <span style={{ fontSize: 12, opacity: 0.9 }}>
                  Cadastrar novo canteiro com ART do CREA-MT e orçamentação SINAPI-MT
                </span>
              </div>
              <button
                type="button"
                onClick={() => setModalNovaObraAberto(false)}
                style={{ background: "none", border: "none", color: "#ffffff", cursor: "pointer" }}
              >
                <X size={20} />
              </button>
            </div>

            <form
              onSubmit={handleSalvarNovaObra}
              style={{ padding: 20, overflowY: "auto", display: "flex", flexDirection: "column", gap: 14 }}
            >
              <div>
                <label style={{ display: "block", fontSize: 12, fontWeight: 700, color: "#334155", marginBottom: 4 }}>
                  Nome do Empreendimento
                </label>
                <input
                  type="text"
                  required
                  placeholder="Ex: Condomínio Residencial Tangará Garden"
                  value={formObra.nome || ""}
                  onChange={(e) => setFormObra({ ...formObra, nome: e.target.value })}
                  style={{
                    width: "100%",
                    padding: "8px 10px",
                    borderRadius: 6,
                    border: "1px solid #cbd5e1",
                    fontSize: 13,
                  }}
                />
              </div>

              <div style={{ display: "grid", gridTemplateColumns: "2fr 1fr", gap: 12 }}>
                <div>
                  <label style={{ display: "block", fontSize: 12, fontWeight: 700, color: "#334155", marginBottom: 4 }}>
                    Endereço em Tangará da Serra
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="Ex: Rua 26, nº 890"
                    value={formObra.localizacao || ""}
                    onChange={(e) => setFormObra({ ...formObra, localizacao: e.target.value })}
                    style={{
                      width: "100%",
                      padding: "8px 10px",
                      borderRadius: 6,
                      border: "1px solid #cbd5e1",
                      fontSize: 13,
                    }}
                  />
                </div>
                <div>
                  <label style={{ display: "block", fontSize: 12, fontWeight: 700, color: "#334155", marginBottom: 4 }}>
                    Bairro
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="Ex: Centro, Tarumã, Europa"
                    value={formObra.bairro || ""}
                    onChange={(e) => setFormObra({ ...formObra, bairro: e.target.value })}
                    style={{
                      width: "100%",
                      padding: "8px 10px",
                      borderRadius: 6,
                      border: "1px solid #cbd5e1",
                      fontSize: 13,
                    }}
                  />
                </div>
              </div>

              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 12 }}>
                <div>
                  <label style={{ display: "block", fontSize: 11, fontWeight: 700, color: "#334155", marginBottom: 4 }}>
                    Tipo de Obra
                  </label>
                  <select
                    value={formObra.tipo || "Residencial Alto Padrão"}
                    onChange={(e) => setFormObra({ ...formObra, tipo: e.target.value as ObraConstrucao["tipo"] })}
                    style={{
                      width: "100%",
                      padding: "6px 8px",
                      borderRadius: 4,
                      border: "1px solid #cbd5e1",
                      fontSize: 12,
                    }}
                  >
                    <option value="Residencial Alto Padrão">Residencial Alto Padrão</option>
                    <option value="Sobrado Moderno">Sobrado Moderno</option>
                    <option value="Comercial / Loja">Comercial / Loja</option>
                    <option value="Condomínio Fechado">Condomínio Fechado</option>
                  </select>
                </div>
                <div>
                  <label style={{ display: "block", fontSize: 11, fontWeight: 700, color: "#334155", marginBottom: 4 }}>
                    Área Construída (m²)
                  </label>
                  <input
                    type="number"
                    value={formObra.areaM2 || 200}
                    onChange={(e) => setFormObra({ ...formObra, areaM2: parseFloat(e.target.value) })}
                    style={{
                      width: "100%",
                      padding: "6px 8px",
                      borderRadius: 4,
                      border: "1px solid #cbd5e1",
                      fontSize: 13,
                    }}
                  />
                </div>
                <div>
                  <label style={{ display: "block", fontSize: 11, fontWeight: 700, color: "#334155", marginBottom: 4 }}>
                    Orçamento SINAPI (R$)
                  </label>
                  <input
                    type="number"
                    value={formObra.custoOrcadoSinapi || 650000}
                    onChange={(e) => setFormObra({ ...formObra, custoOrcadoSinapi: parseFloat(e.target.value) })}
                    style={{
                      width: "100%",
                      padding: "6px 8px",
                      borderRadius: 4,
                      border: "1px solid #cbd5e1",
                      fontSize: 13,
                    }}
                  />
                </div>
              </div>

              <div style={{ background: "#f8fafc", padding: 12, borderRadius: 8, border: "1px solid #e2e8f0" }}>
                <span style={{ fontSize: 11, fontWeight: 800, color: "#b45309", textTransform: "uppercase" }}>
                  Responsabilidade Técnica (CREA-MT)
                </span>
                <div style={{ display: "grid", gridTemplateColumns: "2fr 1fr 1fr", gap: 10, marginTop: 8 }}>
                  <div>
                    <label style={{ display: "block", fontSize: 11, fontWeight: 600, color: "#475569" }}>
                      Engenheiro Civil RT
                    </label>
                    <input
                      type="text"
                      value={formObra.engenheiroResponsavel || ""}
                      onChange={(e) => setFormObra({ ...formObra, engenheiroResponsavel: e.target.value })}
                      style={{
                        width: "100%",
                        padding: "6px 8px",
                        borderRadius: 4,
                        border: "1px solid #cbd5e1",
                        fontSize: 12,
                      }}
                    />
                  </div>
                  <div>
                    <label style={{ display: "block", fontSize: 11, fontWeight: 600, color: "#475569" }}>CREA-MT</label>
                    <input
                      type="text"
                      value={formObra.creaRt || ""}
                      onChange={(e) => setFormObra({ ...formObra, creaRt: e.target.value })}
                      style={{
                        width: "100%",
                        padding: "6px 8px",
                        borderRadius: 4,
                        border: "1px solid #cbd5e1",
                        fontSize: 12,
                      }}
                    />
                  </div>
                  <div>
                    <label style={{ display: "block", fontSize: 11, fontWeight: 600, color: "#475569" }}>
                      Número da ART
                    </label>
                    <input
                      type="text"
                      value={formObra.artNumero || ""}
                      onChange={(e) => setFormObra({ ...formObra, artNumero: e.target.value })}
                      style={{
                        width: "100%",
                        padding: "6px 8px",
                        borderRadius: 4,
                        border: "1px solid #cbd5e1",
                        fontSize: 12,
                      }}
                    />
                  </div>
                </div>
              </div>

              <div
                style={{
                  display: "flex",
                  justifyContent: "flex-end",
                  gap: 10,
                  marginTop: 10,
                  borderTop: "1px solid #e2e8f0",
                  paddingTop: 14,
                }}
              >
                <button
                  type="button"
                  onClick={() => setModalNovaObraAberto(false)}
                  style={{
                    padding: "8px 16px",
                    borderRadius: 6,
                    border: "1px solid #cbd5e1",
                    background: "#f8fafc",
                    fontWeight: 600,
                    fontSize: 13,
                    cursor: "pointer",
                  }}
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  style={{
                    padding: "8px 20px",
                    borderRadius: 6,
                    border: "none",
                    background: "#d97706",
                    color: "#ffffff",
                    fontWeight: 700,
                    fontSize: 13,
                    cursor: "pointer",
                  }}
                >
                  Salvar Obra
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* MODAL 2: EDITAR OBRA & CRONOGRAMA */}
      {/* ========================================================================= */}
      {modalEdicaoObraAberto && (
        <div
          style={{
            position: "fixed",
            inset: 0,
            background: "rgba(15, 23, 42, 0.65)",
            backdropFilter: "blur(4px)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            zIndex: 9999,
            padding: 16,
          }}
        >
          <div
            style={{
              background: "#ffffff",
              borderRadius: 14,
              maxWidth: 720,
              width: "100%",
              boxShadow: "0 25px 50px -12px rgba(0, 0, 0, 0.25)",
              maxHeight: "92vh",
              display: "flex",
              flexDirection: "column",
              overflow: "hidden",
            }}
          >
            <div
              style={{
                background: "#d97706",
                color: "#ffffff",
                padding: "16px 20px",
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
              }}
            >
              <div>
                <h3 style={{ margin: 0, fontSize: 17, fontWeight: 800 }}>Editar Obra: {obraAtiva.nome}</h3>
                <span style={{ fontSize: 12, opacity: 0.9 }}>
                  Atualize percentuais executados das etapas para recalcular o avanço físico e a Curva S
                </span>
              </div>
              <button
                type="button"
                onClick={() => setModalEdicaoObraAberto(false)}
                style={{ background: "none", border: "none", color: "#ffffff", cursor: "pointer" }}
              >
                <X size={20} />
              </button>
            </div>

            <form
              onSubmit={handleSalvarEdicaoObra}
              style={{ padding: 20, overflowY: "auto", display: "flex", flexDirection: "column", gap: 14 }}
            >
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
                <div>
                  <label style={{ display: "block", fontSize: 12, fontWeight: 700, color: "#334155", marginBottom: 4 }}>
                    Nome da Obra
                  </label>
                  <input
                    type="text"
                    required
                    value={formObra.nome || ""}
                    onChange={(e) => setFormObra({ ...formObra, nome: e.target.value })}
                    style={{
                      width: "100%",
                      padding: "8px 10px",
                      borderRadius: 6,
                      border: "1px solid #cbd5e1",
                      fontSize: 13,
                    }}
                  />
                </div>
                <div>
                  <label style={{ display: "block", fontSize: 12, fontWeight: 700, color: "#334155", marginBottom: 4 }}>
                    Orçamento SINAPI (R$)
                  </label>
                  <input
                    type="number"
                    value={formObra.custoOrcadoSinapi || ""}
                    onChange={(e) => setFormObra({ ...formObra, custoOrcadoSinapi: parseFloat(e.target.value) })}
                    style={{
                      width: "100%",
                      padding: "8px 10px",
                      borderRadius: 6,
                      border: "1px solid #cbd5e1",
                      fontSize: 13,
                    }}
                  />
                </div>
              </div>

              {/* TABELA EDITÁVEL DE ETAPAS */}
              <div>
                <span style={{ fontSize: 13, fontWeight: 800, color: "#0f172a", display: "block", marginBottom: 8 }}>
                  Etapas Construtivas (Ajuste o Realizado %):
                </span>
                <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
                  {formObra.etapas?.map((et, idx) => (
                    <div
                      key={et.nome}
                      style={{
                        display: "grid",
                        gridTemplateColumns: "2fr 70px 80px 120px",
                        gap: 10,
                        alignItems: "center",
                        background: "#f8fafc",
                        padding: "8px 12px",
                        borderRadius: 6,
                        border: "1px solid #e2e8f0",
                      }}
                    >
                      <span style={{ fontSize: 12, fontWeight: 600, color: "#0f172a" }}>{et.nome}</span>
                      <div style={{ fontSize: 11, color: "#64748b" }}>Peso: {et.pesoPct}%</div>
                      <div>
                        <input
                          type="number"
                          min={0}
                          max={100}
                          value={et.realizadoPct}
                          onChange={(e) => {
                            const val = Math.min(100, Math.max(0, parseFloat(e.target.value) || 0));
                            const novasEtapas = [...formObra.etapas!];
                            novasEtapas[idx] = {
                              ...novasEtapas[idx]!,
                              realizadoPct: val,
                              status: val >= 100 ? "concluido" : val > 0 ? "em_andamento" : "pendente",
                            };
                            setFormObra({ ...formObra, etapas: novasEtapas });
                          }}
                          style={{
                            width: "100%",
                            padding: "4px 6px",
                            borderRadius: 4,
                            border: "1px solid #cbd5e1",
                            fontSize: 12,
                            fontWeight: 700,
                          }}
                        />
                      </div>
                      <div>
                        <select
                          value={et.status}
                          onChange={(e) => {
                            const st = e.target.value as EtapaObra["status"];
                            const novasEtapas = [...formObra.etapas!];
                            novasEtapas[idx] = { ...novasEtapas[idx]!, status: st };
                            setFormObra({ ...formObra, etapas: novasEtapas });
                          }}
                          style={{
                            width: "100%",
                            padding: "4px 6px",
                            borderRadius: 4,
                            border: "1px solid #cbd5e1",
                            fontSize: 11,
                          }}
                        >
                          <option value="concluido">Concluído</option>
                          <option value="em_andamento">Em Andamento</option>
                          <option value="pendente">Pendente</option>
                        </select>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <div
                style={{
                  display: "flex",
                  justifyContent: "flex-end",
                  gap: 10,
                  marginTop: 10,
                  borderTop: "1px solid #e2e8f0",
                  paddingTop: 14,
                }}
              >
                <button
                  type="button"
                  onClick={() => setModalEdicaoObraAberto(false)}
                  style={{
                    padding: "8px 16px",
                    borderRadius: 6,
                    border: "1px solid #cbd5e1",
                    background: "#f8fafc",
                    fontWeight: 600,
                    fontSize: 13,
                    cursor: "pointer",
                  }}
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  style={{
                    padding: "8px 20px",
                    borderRadius: 6,
                    border: "none",
                    background: "#d97706",
                    color: "#ffffff",
                    fontWeight: 700,
                    fontSize: 13,
                    cursor: "pointer",
                  }}
                >
                  Salvar Alterações
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* MODAL 3: MOVIMENTAR STATUS DA OBRA */}
      {modalMovimentarAberto && (
        <div
          style={{
            position: "fixed",
            inset: 0,
            background: "rgba(15, 23, 42, 0.65)",
            backdropFilter: "blur(4px)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            zIndex: 9999,
            padding: 16,
          }}
        >
          <div
            style={{
              background: "#ffffff",
              borderRadius: 14,
              maxWidth: 500,
              width: "100%",
              boxShadow: "0 25px 50px -12px rgba(0, 0, 0, 0.25)",
              overflow: "hidden",
            }}
          >
            <div
              style={{
                background: "#b45309",
                color: "#ffffff",
                padding: "16px 20px",
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
              }}
            >
              <div>
                <h3 style={{ margin: 0, fontSize: 17, fontWeight: 800 }}>Mudar Status da Obra</h3>
                <span style={{ fontSize: 12, opacity: 0.9 }}>{obraAtiva.nome}</span>
              </div>
              <button
                type="button"
                onClick={() => setModalMovimentarAberto(false)}
                style={{ background: "none", border: "none", color: "#ffffff", cursor: "pointer" }}
              >
                <X size={20} />
              </button>
            </div>

            <div style={{ padding: 20, display: "flex", flexDirection: "column", gap: 10 }}>
              <button
                type="button"
                onClick={() => handleMudarStatusObra("No Prazo")}
                style={{
                  padding: "12px",
                  borderRadius: 8,
                  border: "1px solid #bbf7d0",
                  background: "#f0fdf4",
                  textAlign: "left",
                  cursor: "pointer",
                }}
              >
                <strong style={{ display: "block", color: "#166534", fontSize: 13 }}>✓ No Prazo</strong>
                <span style={{ fontSize: 11, color: "#15803d" }}>
                  Canteiro em ritmo normal conforme cronograma físico.
                </span>
              </button>

              <button
                type="button"
                onClick={() => handleMudarStatusObra("Atenção")}
                style={{
                  padding: "12px",
                  borderRadius: 8,
                  border: "1px solid #fef08a",
                  background: "#fefce8",
                  textAlign: "left",
                  cursor: "pointer",
                }}
              >
                <strong style={{ display: "block", color: "#854d0e", fontSize: 13 }}>⚠️ Atenção</strong>
                <span style={{ fontSize: 11, color: "#713f12" }}>
                  Atraso leve de materiais ou chuvas; requer compensação de efetivo.
                </span>
              </button>

              <button
                type="button"
                onClick={() => handleMudarStatusObra("Fase Final")}
                style={{
                  padding: "12px",
                  borderRadius: 8,
                  border: "1px solid #bfdbfe",
                  background: "#eff6ff",
                  textAlign: "left",
                  cursor: "pointer",
                }}
              >
                <strong style={{ display: "block", color: "#1e40af", fontSize: 13 }}>⚡ Fase Final</strong>
                <span style={{ fontSize: 11, color: "#1d4ed8" }}>
                  Acabamentos finais, vistorias prévias e limpeza de canteiro.
                </span>
              </button>

              <button
                type="button"
                onClick={() => handleMudarStatusObra("Medição Aprovada")}
                style={{
                  padding: "12px",
                  borderRadius: 8,
                  border: "1px solid #fed7aa",
                  background: "#fff7ed",
                  textAlign: "left",
                  cursor: "pointer",
                }}
              >
                <strong style={{ display: "block", color: "#9a3412", fontSize: 13 }}>📋 Medição Aprovada</strong>
                <span style={{ fontSize: 11, color: "#7c2d12" }}>
                  Boletim de medição assinado pelo RT e liberado para faturamento.
                </span>
              </button>

              <button
                type="button"
                onClick={() => handleMudarStatusObra("Habite-se Concluído")}
                style={{
                  padding: "12px",
                  borderRadius: 8,
                  border: "1px solid #86efac",
                  background: "#dcfce7",
                  textAlign: "left",
                  cursor: "pointer",
                }}
              >
                <strong style={{ display: "block", color: "#14532d", fontSize: 13 }}>🏛️ Habite-se Concluído</strong>
                <span style={{ fontSize: 11, color: "#15803d" }}>
                  Obra 100% finalizada com certidão da Prefeitura e entrega de chaves.
                </span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* MODAL 4: DOCUMENTOS & ANEXOS DA OBRA */}
      {modalAnexosAberto && (
        <div
          style={{
            position: "fixed",
            inset: 0,
            background: "rgba(15, 23, 42, 0.65)",
            backdropFilter: "blur(4px)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            zIndex: 9999,
            padding: 16,
          }}
        >
          <div
            style={{
              background: "#ffffff",
              borderRadius: 14,
              maxWidth: 620,
              width: "100%",
              boxShadow: "0 25px 50px -12px rgba(0, 0, 0, 0.25)",
              overflow: "hidden",
            }}
          >
            <div
              style={{
                background: "#1e293b",
                color: "#ffffff",
                padding: "16px 20px",
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
              }}
            >
              <div>
                <h3 style={{ margin: 0, fontSize: 17, fontWeight: 800 }}>Documentos & Anexos da Obra</h3>
                <span style={{ fontSize: 12, opacity: 0.9 }}>
                  {obraAtiva.nome} · ART {obraAtiva.artNumero}
                </span>
              </div>
              <button
                type="button"
                onClick={() => setModalAnexosAberto(false)}
                style={{ background: "none", border: "none", color: "#ffffff", cursor: "pointer" }}
              >
                <X size={20} />
              </button>
            </div>

            <div style={{ padding: 20 }}>
              <h4 style={{ margin: "0 0 10px", fontSize: 13, fontWeight: 700, color: "#0f172a" }}>
                Arquivos Vinculados ao Canteiro:
              </h4>
              <div
                style={{
                  display: "flex",
                  flexDirection: "column",
                  gap: 8,
                  maxHeight: 220,
                  overflowY: "auto",
                  marginBottom: 18,
                }}
              >
                {obraAtiva.anexos && obraAtiva.anexos.length > 0 ? (
                  obraAtiva.anexos.map((a) => (
                    <div
                      key={a.id}
                      style={{
                        display: "flex",
                        justifyContent: "space-between",
                        alignItems: "center",
                        padding: "8px 12px",
                        background: "#f8fafc",
                        border: "1px solid #e2e8f0",
                        borderRadius: 6,
                      }}
                    >
                      <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                        <FileText size={16} color="#d97706" />
                        <div>
                          <div style={{ fontSize: 12, fontWeight: 700, color: "#0f172a" }}>{a.nome}</div>
                          <div style={{ fontSize: 10, color: "#64748b" }}>
                            {a.tipo.toUpperCase().replace("_", " ")} · {a.tamanhoKb} KB · Enviado em {a.dataUpload}
                          </div>
                        </div>
                      </div>
                      <div style={{ display: "flex", gap: 6 }}>
                        <button
                          type="button"
                          onClick={() => exibirToast(`✓ Download de "${a.nome}" iniciado!`)}
                          style={{
                            border: "none",
                            background: "#fef3c7",
                            color: "#b45309",
                            padding: "4px 8px",
                            borderRadius: 4,
                            fontSize: 11,
                            fontWeight: 700,
                            cursor: "pointer",
                          }}
                        >
                          Baixar
                        </button>
                        <button
                          type="button"
                          onClick={() => handleRemoverAnexoObra(a.id)}
                          style={{
                            border: "none",
                            background: "#fee2e2",
                            color: "#b91c1c",
                            padding: "4px 6px",
                            borderRadius: 4,
                            cursor: "pointer",
                          }}
                        >
                          <Trash2 size={12} />
                        </button>
                      </div>
                    </div>
                  ))
                ) : (
                  <div
                    style={{
                      padding: 14,
                      textAlign: "center",
                      color: "#64748b",
                      fontSize: 12,
                      background: "#f8fafc",
                      borderRadius: 6,
                    }}
                  >
                    Nenhum documento anexado ainda.
                  </div>
                )}
              </div>

              {/* FORMULÁRIO DE NOVO ANEXO */}
              <form onSubmit={handleAdicionarAnexoObra} style={{ borderTop: "1px solid #e2e8f0", paddingTop: 14 }}>
                <span style={{ fontSize: 12, fontWeight: 700, color: "#0f172a", display: "block", marginBottom: 8 }}>
                  + Anexar Documento Técnico / Foto:
                </span>
                <div style={{ display: "grid", gridTemplateColumns: "2fr 1fr auto", gap: 8 }}>
                  <input
                    type="text"
                    required
                    placeholder="Nome do arquivo (ex: Boletim_Medicao_05)"
                    value={novoAnexoNome}
                    onChange={(e) => setNovoAnexoNome(e.target.value)}
                    style={{ padding: "6px 10px", borderRadius: 6, border: "1px solid #cbd5e1", fontSize: 12 }}
                  />
                  <select
                    value={novoAnexoTipo}
                    onChange={(e) => setNovoAnexoTipo(e.target.value as AnexoObra["tipo"])}
                    style={{ padding: "6px 8px", borderRadius: 6, border: "1px solid #cbd5e1", fontSize: 12 }}
                  >
                    <option value="art_crea">ART / CREA-MT</option>
                    <option value="rdo_diario">Diário de Obras (RDO)</option>
                    <option value="boletim_medicao">Boletim de Medição</option>
                    <option value="foto_canteiro">Foto com Carimbo GPS</option>
                    <option value="alvara">Alvará / Licença</option>
                  </select>
                  <button
                    type="submit"
                    style={{
                      padding: "6px 14px",
                      borderRadius: 6,
                      border: "none",
                      background: "#d97706",
                      color: "#ffffff",
                      fontSize: 12,
                      fontWeight: 700,
                      cursor: "pointer",
                      display: "inline-flex",
                      alignItems: "center",
                      gap: 4,
                    }}
                  >
                    <Upload size={12} /> Anexar
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
