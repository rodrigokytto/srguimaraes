import {
  Building2,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Download,
  Edit,
  ExternalLink,
  FileText,
  HardHat,
  Layers,
  Maximize2,
  Minimize2,
  Paperclip,
  Plus,
  Printer,
  RefreshCw,
  ShieldAlert,
  Sparkles,
  Sun,
  Trash2,
  TrendingUp,
  Upload,
  X,
} from "lucide-react";
import AbaExplosao10Niveis from "./obras-sinapi/AbaExplosao10Niveis";
import AbaFisicoFinanceiroCurvaS from "./obras-sinapi/AbaFisicoFinanceiroCurvaS";
import AbaGanttCaminhoCritico from "./obras-sinapi/AbaGanttCaminhoCritico";
import AbaListaTecnicaEap from "./obras-sinapi/AbaListaTecnicaEap";
import AbaMatrizRiscosIa from "./obras-sinapi/AbaMatrizRiscosIa";
import AbaMedicoesPagamentosBaixa from "./obras-sinapi/AbaMedicoesPagamentosBaixa";
import { OBRAS_CADASTRO_COMPLETO } from "./obras-sinapi/dadosObrasCompletas";
import { gerarObraCompletaComIa } from "./obras-sinapi/geradorAutomaticoIaObras";
import ModalEdicaoServicoTecnico from "./obras-sinapi/ModalEdicaoServicoTecnico";
import ModalGeradorIaObra from "./obras-sinapi/ModalGeradorIaObra";
import ModalImportacaoPlanilha from "./obras-sinapi/ModalImportacaoPlanilha";
import { calcularPrazosCronogramaComIa, formatarDataBr } from "./obras-sinapi/motorIaPrazosCronograma";
import type {
  AnexoObra,
  EtapaObra,
  IaCronogramaInfo,
  LinhaImportacaoPlanilha,
  MedicaoObraItem,
  ObraConstrucao,
  RdoObraItem,
  RequisicaoGeracaoIa,
  ServicoTecnicoObra,
} from "./obras-sinapi/tiposObrasSinapi";

export type {
  AnexoObra,
  EtapaObra,
  IaCronogramaInfo,
  LinhaImportacaoPlanilha,
  MedicaoObraItem,
  ObraConstrucao,
  RdoObraItem,
  RequisicaoGeracaoIa,
  ServicoTecnicoObra,
};

import type React from "react";
import { useEffect, useState } from "react";
import { api } from "../lib/api";

const STORAGE_KEY = "guimaraes_obras_sinapi_v5";
const _OBRAS_CADASTRO = OBRAS_CADASTRO_COMPLETO;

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

export default function PainelObrasCronogramaSinapi() {
  const [obras, setObras] = useState<ObraConstrucao[]>(() => {
    try {
      const salvo = localStorage.getItem(STORAGE_KEY);
      if (salvo) {
        const parsed: ObraConstrucao[] = JSON.parse(salvo);
        // Hidrata com serviços analíticos caso venha sem
        return parsed.map((p) => {
          if (!p.servicosTecnicos || p.servicosTecnicos.length === 0) {
            const padrao = OBRAS_CADASTRO_COMPLETO.find((o) => o.id === p.id);
            if (padrao) return padrao;
            return calcularPrazosCronogramaComIa(p).obraAtualizada;
          }
          return p;
        });
      }
    } catch (e) {
      console.warn("Erro ao ler localStorage de obras", e);
    }
    return OBRAS_CADASTRO_COMPLETO;
  });

  // Comercial Léo Pastel (obra-04) como preferencial caso exista
  const [obraAtivaId, setObraAtivaId] = useState<string>(() => {
    const lp = obras.find((o) => o.id === "obra-04");
    return lp ? lp.id : obras[0]?.id || "obra-04";
  });

  const obraAtiva = obras.find((o) => o.id === obraAtivaId) || obras[0]!;

  const [abaSecao, setAbaSecao] = useState<
    | "eap_10_niveis"
    | "medicoes_pagamentos"
    | "gantt"
    | "fisico_financeiro"
    | "ia_riscos"
    | "cronograma"
    | "lista_tecnica"
    | "sinapi"
    | "incc"
    | "diario"
    | "concreto"
    | "medicoes"
    | "curva_s"
    | "portal_cliente"
  >("eap_10_niveis");

  // Estado de Tela Cheia e Suporte a Nova Guia
  const [isFullScreen, setIsFullScreen] = useState(false);
  const [subAbaFinanceiro, setSubAbaFinanceiro] = useState<
    "contas_pagar" | "contas_receber" | "medicoes" | "evidencias" | "controle_custos"
  >("contas_pagar");

  // Leitura de parâmetros de URL para abertura direta de obra e tela cheia
  useEffect(() => {
    try {
      const params = new URLSearchParams(window.location.search);
      const qObra = params.get("obraId");
      const qAba = params.get("aba");
      const qFull = params.get("fullscreen") === "true";
      if (qObra) {
        setObraAtivaId(qObra);
      }
      if (qAba) {
        if (qAba === "controle_custos") {
          setAbaSecao("medicoes_pagamentos");
          setSubAbaFinanceiro("controle_custos");
        } else {
          setAbaSecao(qAba as any);
        }
      }
      if (qFull) {
        setIsFullScreen(true);
      }
    } catch (_) {}
  }, []);

  // Atalho de teclado ESC para sair de tela cheia
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" && isFullScreen) {
        setIsFullScreen(false);
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isFullScreen]);

  // Função para abrir obra em nova guia / aba com tela cheia
  const handleAbrirNovaGuia = (obraId?: string, aba?: string) => {
    const oId = obraId || obraAtiva.id;
    const ab = aba || "eap_10_niveis";
    const url = `/plataforma/obras-sinapi-cronograma?obraId=${encodeURIComponent(oId)}&aba=${encodeURIComponent(ab)}&fullscreen=true`;
    window.open(url, "_blank");
  };

  // Novos estados para Gerador IA, Importação e Edição Técnica
  const [modalGeradorIaAberto, setModalGeradorIaAberto] = useState(false);
  const [modalImportacaoAberto, setModalImportacaoAberto] = useState(false);
  const [modalEdicaoServicoAberto, setModalEdicaoServicoAberto] = useState(false);
  const [servicoEmEdicao, setServicoEmEdicao] = useState<ServicoTecnicoObra | null>(null);
  const [etapasExpandidasModal, setEtapasExpandidasModal] = useState<Record<string, boolean>>({});
  const [_etapasExpandidasPrincipal, _setEtapasExpandidasPrincipal] = useState<Record<string, boolean>>({});

  // MÓDULO MEDIÇÕES E RETENÇÕES TÉCNICAS (Caução 5%, INSS RFB 2110/22, ISSQN Tangará LC 163/12)
  const [medicoes, setMedicoes] = useState<MedicaoObraItem[]>([
    {
      id: "med-taruma-01",
      obraId: "obra-01",
      numero: "BM-01",
      dataMedicao: "15/04/2026",
      etapaReferencia: "Serviços Preliminares & Sondagem (100%)",
      percentualAvanco: 5.0,
      valorBruto: 34370.0,
      retencaoCaucaoPct: 5.0,
      retencaoCaucaoValor: 1718.5,
      retencaoInssPct: 4.4,
      retencaoInssValor: 1512.28,
      retencaoIssPct: 1.2,
      retencaoIssValor: 412.44,
      valorLiquidoLiberado: 30726.78,
      status: "paga",
      observacoes: "Homologado pelo Eng. Paulo Henrique Zanin com liberação Caixa.",
    },
    {
      id: "med-taruma-02",
      obraId: "obra-01",
      numero: "BM-02",
      dataMedicao: "20/07/2026",
      etapaReferencia: "Fundações Profundas e Baldrames (100%)",
      percentualAvanco: 12.0,
      valorBruto: 82488.0,
      retencaoCaucaoPct: 5.0,
      retencaoCaucaoValor: 4124.4,
      retencaoInssPct: 4.4,
      retencaoInssValor: 3629.47,
      retencaoIssPct: 1.2,
      retencaoIssValor: 989.86,
      valorLiquidoLiberado: 73744.27,
      status: "paga",
      observacoes: "Ensaio de esclerometria e corpos de prova de concreto aprovados.",
    },
    {
      id: "med-taruma-03",
      obraId: "obra-01",
      numero: "BM-03",
      dataMedicao: "15/10/2026",
      etapaReferencia: "Estrutura de Concreto Armado e Lajes (100%)",
      percentualAvanco: 25.0,
      valorBruto: 171850.0,
      retencaoCaucaoPct: 5.0,
      retencaoCaucaoValor: 8592.5,
      retencaoInssPct: 4.4,
      retencaoInssValor: 7561.4,
      retencaoIssPct: 1.2,
      retencaoIssValor: 2062.2,
      valorLiquidoLiberado: 153633.9,
      status: "paga",
      observacoes: "Desforma concluída sem patologias ou flechas.",
    },
    {
      id: "med-taruma-04",
      obraId: "obra-01",
      numero: "BM-04",
      dataMedicao: "15/11/2026",
      etapaReferencia: "Alvenaria Estrutural (95%) e Instalações (75%)",
      percentualAvanco: 27.75,
      valorBruto: 190753.0,
      retencaoCaucaoPct: 5.0,
      retencaoCaucaoValor: 9537.65,
      retencaoInssPct: 4.4,
      retencaoInssValor: 8393.13,
      retencaoIssPct: 1.2,
      retencaoIssValor: 2289.04,
      valorLiquidoLiberado: 170533.18,
      status: "aprovada",
      observacoes: "Medição aprovada pela fiscalização. Aguardando crédito em conta escrow.",
    },
  ]);

  // MÓDULO RDO INTERATIVO (DIÁRIO DE OBRA NR-18 / CREA-MT)
  const [rdos, setRdos] = useState<RdoObraItem[]>([
    {
      id: "rdo-01",
      obraId: "obra-01",
      data: "17/11/2026",
      climaManha: "ensolarado",
      climaTarde: "ensolarado",
      praticabilidade: "praticavel",
      temperaturaGraus: 34,
      efetivoTotal: 14,
      detalheEfetivo: "1 Eng. RT, 1 Mestre, 6 Pedreiros, 4 Serventes, 2 Eletricistas",
      equipamentosAtivos: "1 Betoneira 400L, Andaimes fachadeiros, Serra circular de bancada",
      ddsRealizado: true,
      temaDds: "NR-35: Trabalho em altura e inspeção do cinto paraquedista",
      acidentes: 0,
      atividadesDia: "Assentamento de porcelanatos nos banheiros suítes e enfiação elétrica do pavimento superior.",
      fotosQtd: 4,
    },
    {
      id: "rdo-02",
      obraId: "obra-01",
      data: "16/11/2026",
      climaManha: "ensolarado",
      climaTarde: "nublado",
      praticabilidade: "praticavel",
      temperaturaGraus: 32,
      efetivoTotal: 14,
      detalheEfetivo: "1 Eng. RT, 1 Mestre, 6 Pedreiros, 4 Serventes, 2 Eletricistas",
      equipamentosAtivos: "1 Betoneira 400L, Martelete rompedor 5kg",
      ddsRealizado: true,
      temaDds: "NR-10: Segurança em instalações e desenergização de circuitos",
      acidentes: 0,
      atividadesDia: "Passagem de tubulações de água fria e quente (PPR) e fixação de caixas 4x2.",
      fotosQtd: 3,
    },
  ]);

  // ESTADO DE FORMULÁRIO DE NOVA MEDIÇÃO
  const [formMedicao, setFormMedicao] = useState({
    numero: "BM-05",
    etapaReferencia: "Acabamentos, Porcelanatos & Pintura",
    percentualAvanco: 10,
    valorBruto: 68740,
    retencaoCaucaoPct: 5,
    retencaoInssPct: 4.4,
    retencaoIssPct: 1.2,
    observacoes: "Medição de avanço quinzenal de acabamento.",
  });
  const [modalNovaMedicaoAberto, setModalNovaMedicaoAberto] = useState(false);

  // ESTADO DE FORMULÁRIO DE NOVO RDO
  const [formRdo, setFormRdo] = useState({
    data: new Date().toLocaleDateString("pt-BR"),
    climaManha: "ensolarado" as const,
    climaTarde: "ensolarado" as const,
    temperaturaGraus: 33,
    efetivoTotal: 12,
    detalheEfetivo: "1 Mestre, 5 Pedreiros, 4 Serventes, 2 Eletricistas",
    equipamentosAtivos: "1 Betoneira 400L, Andaime metálico",
    ddsRealizado: true,
    temaDds: "NR-06: Higienização e conservação de protetores auriculares e óculos",
    atividadesDia: "",
  });
  const [modalNovoRdoAberto, setModalNovoRdoAberto] = useState(false);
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
          const doServidor: ObraConstrucao[] = res.obras.map((o: any) => ({
            id: o.id,
            nome: o.nome,
            localizacao: `${o.endereco?.logradouro || "Avenida Brasil"}, ${o.endereco?.numero || "S/N"}`,
            bairro: o.endereco?.bairro || "Centro",
            tipo: "Residencial Alto Padrão",
            areaM2: 180,
            engenheiroResponsavel: "Engenharia Kytto Construtora",
            creaRt: "CREA-MT 12.845/D",
            artNumero: "ART-MT-2026-001289",
            dataInicio: o.criadaEm ? o.criadaEm.slice(0, 10) : "2026-01-15",
            previsaoTermino: o.prazoPrevisto ?? "2026-12-31",
            percentualConcluido: 25.0,
            percentualPrevisto: 30.0,
            custoOrcadoSinapi: 450000,
            custoRealizado: 112500,
            status: "No Prazo",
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

  // RECALCULAR PRAZOS VIA IA E ENGENHARIA CPM
  const handleRecalcularPrazosIa = (obraAlvoId?: string) => {
    const id = obraAlvoId || obraAtiva.id;
    const obraParaRecalcular = obras.find((o) => o.id === id) || obraAtiva;
    const { obraAtualizada, iaInfo } = calcularPrazosCronogramaComIa(obraParaRecalcular);

    const atualizadas = obras.map((o) => (o.id === id ? obraAtualizada : o));
    atualizarEGuardarObras(atualizadas);
    if (formObra.id === id) {
      setFormObra({
        ...obraAtualizada,
        etapas: obraAtualizada.etapas.map((et) => ({ ...et })),
      });
    }
    exibirToast(
      `⚡ Prazos recalculados pela IA! Duração: ${iaInfo.totalDiasUteis} dias úteis (${iaInfo.dataInicioProjeto} a ${iaInfo.dataTerminoCalculada}) · ${iaInfo.caminhoCriticoIds.length} serviços no caminho crítico.`,
    );
  };

  // GERAR OBRA COMPLETA VIA IA
  const handleGerarComIa = (req: RequisicaoGeracaoIa) => {
    const novaObra = gerarObraCompletaComIa(req);
    const atualizadas = [novaObra, ...obras];
    atualizarEGuardarObras(atualizadas);
    setObraAtivaId(novaObra.id);
    setAbaSecao("lista_tecnica");
    exibirToast(
      `✨ Obra "${novaObra.nome}" gerada automaticamente pela IA com ${novaObra.servicosTecnicos?.length} serviços e cronograma físico-financeiro!`,
    );
  };

  // CONFIRMAR IMPORTAÇÃO DE PLANILHA
  const handleConfirmarImportacao = (
    servicosImportados: ServicoTecnicoObra[],
    modo: "substituir_ativa" | "criar_nova",
    nomeNovaObra?: string,
  ) => {
    if (modo === "substituir_ativa") {
      const { obraAtualizada } = calcularPrazosCronogramaComIa(obraAtiva, servicosImportados);
      const atualizadas = obras.map((o) => (o.id === obraAtiva.id ? obraAtualizada : o));
      atualizarEGuardarObras(atualizadas);
      setAbaSecao("lista_tecnica");
      exibirToast(`✓ ${servicosImportados.length} serviços importados e integrados à obra "${obraAtiva.nome}"!`);
    } else {
      const novaId = `obra-imp-${Date.now()}`;
      const servicosComNovoId = servicosImportados.map((s, idx) => ({
        ...s,
        id: `srv-${novaId}-${idx + 1}`,
        obraId: novaId,
      }));
      const novaObraBase: ObraConstrucao = {
        id: novaId,
        nome: nomeNovaObra || "Nova Obra Importada SINAPI",
        localizacao: "Av. Brasil, nº 1000",
        bairro: "Centro",
        tipo: "Comercial / Loja",
        areaM2: 200,
        engenheiroResponsavel: "Eng. Paulo Henrique Zanin",
        creaRt: "CREA-MT 120489/D",
        artNumero: `ART-MT-2026-${Date.now().toString().slice(-6)}`,
        dataInicio: formatarDataBr(new Date()),
        previsaoTermino: "",
        percentualConcluido: 0,
        percentualPrevisto: 10,
        custoOrcadoSinapi: 0,
        custoRealizado: 0,
        status: "No Prazo",
        etapas: [],
        servicosTecnicos: servicosComNovoId,
      };
      const { obraAtualizada } = calcularPrazosCronogramaComIa(novaObraBase, servicosComNovoId);
      const atualizadas = [obraAtualizada, ...obras];
      atualizarEGuardarObras(atualizadas);
      setObraAtivaId(novaId);
      setAbaSecao("lista_tecnica");
      exibirToast(`✓ Nova obra "${obraAtualizada.nome}" criada com sucesso a partir da planilha importada!`);
    }
  };

  // EXPORTAR EAP EM CSV
  const handleExportarEapCsv = () => {
    const servicos = obraAtiva.servicosTecnicos || [];
    if (servicos.length === 0) {
      exibirToast("Esta obra ainda não possui serviços técnicos para exportar.");
      return;
    }
    const cabecalho =
      "Item EAP;Código SINAPI;Descrição;Macro-Etapa;Quantidade;Unidade;Preço Unitário (R$);Total Orçado (R$);Duração (dias úteis);Início;Término;Caminho Crítico;Realizado (%);Custo Realizado (R$);Status\r\n";
    const linhas = servicos
      .map(
        (s) =>
          `"${s.itemEap}";"${s.codigoSinapi}";"${s.descricao.replace(/"/g, '""')}";"${s.etapaNome}";"${s.quantidade}";"${s.unidade}";"${s.custoUnitario.toFixed(2)}";"${s.custoTotal.toFixed(2)}";"${s.duracaoDias}";"${s.dataInicio}";"${s.dataFim}";"${s.caminhoCritico ? "SIM" : "NÃO"}";"${s.realizadoPct}%";"${s.custoRealizado.toFixed(2)}";"${s.status}"`,
      )
      .join("\r\n");

    const blob = new Blob([`\uFEFF${cabecalho}${linhas}`], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.setAttribute("href", url);
    link.setAttribute("download", `EAP_Cronograma_${obraAtiva.nome.replace(/[^a-zA-Z0-9]/g, "_")}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    exibirToast("✓ Planilha EAP e Cronograma SINAPI exportados em CSV com sucesso!");
  };

  // ATUALIZAR SERVIÇOS DA OBRA ATIVA
  const handleAtualizarServicosDaObraAtiva = (novosServicos: ServicoTecnicoObra[]) => {
    const { obraAtualizada } = calcularPrazosCronogramaComIa(obraAtiva, novosServicos);
    const atualizadas = obras.map((o) => (o.id === obraAtiva.id ? obraAtualizada : o));
    atualizarEGuardarObras(atualizadas);
  };

  // EDITAR SERVIÇO TÉCNICO
  const handleEditarServico = (servico: ServicoTecnicoObra) => {
    setServicoEmEdicao(servico);
    setModalEdicaoServicoAberto(true);
  };

  // ADICIONAR NOVO SERVIÇO TÉCNICO
  const handleAdicionarServico = (etapaNome?: string) => {
    const etapaPadrao = etapaNome || obraAtiva.etapas?.[0]?.nome || "Serviços Preliminares";
    const novoServico: ServicoTecnicoObra = {
      id: `srv-${Date.now()}`,
      obraId: obraAtiva.id,
      itemEap: `${(obraAtiva.servicosTecnicos?.length || 0) + 1}.0`,
      codigoSinapi: "SINAPI-NOVO",
      descricao: "Novo Serviço Técnico Analítico",
      etapaNome: etapaPadrao,
      unidade: "m²",
      quantidade: 50,
      custoUnitario: 85.0,
      custoTotal: 4250.0,
      produtividadeDiaria: 10,
      equipePadrao: "1 Pedreiro + 1 Servente",
      equipeQtdOperarios: 2,
      duracaoDias: 5,
      dataInicio: formatarDataBr(new Date()),
      dataFim: formatarDataBr(new Date(Date.now() + 5 * 86400000)),
      predecessoras: [],
      caminhoCritico: false,
      folgaDias: 2,
      realizadoPct: 0,
      custoRealizado: 0,
      status: "pendente",
    };
    setServicoEmEdicao(novoServico);
    setModalEdicaoServicoAberto(true);
  };

  // SALVAR SERVIÇO TÉCNICO APÓS EDIÇÃO
  const handleSalvarServicoTecnico = (servicoAtualizado: ServicoTecnicoObra) => {
    const listaExistente = obraAtiva.servicosTecnicos || [];
    const existe = listaExistente.some((s) => s.id === servicoAtualizado.id);
    const novaLista = existe
      ? listaExistente.map((s) => (s.id === servicoAtualizado.id ? servicoAtualizado : s))
      : [...listaExistente, servicoAtualizado];

    handleAtualizarServicosDaObraAtiva(novaLista);
    setModalEdicaoServicoAberto(false);
    setServicoEmEdicao(null);
    exibirToast(`✓ Serviço "${servicoAtualizado.descricao}" salvo com sucesso!`);
  };

  // ALTERAR PERCENTUAL EXECUTADO DE UM SERVIÇO DIRETO NA TABELA
  const handleAlterarPercentualServico = (servicoId: string, percentual: number) => {
    const listaExistente = obraAtiva.servicosTecnicos || [];
    const novaLista = listaExistente.map((s) => {
      if (s.id === servicoId) {
        const realizadoPct = Math.min(100, Math.max(0, percentual));
        const custoRealizado = (s.custoTotal * realizadoPct) / 100;
        const status: ServicoTecnicoObra["status"] =
          realizadoPct >= 100 ? "concluido" : realizadoPct > 0 ? "em_andamento" : "pendente";
        return {
          ...s,
          realizadoPct,
          custoRealizado,
          status,
        };
      }
      return s;
    });

    handleAtualizarServicosDaObraAtiva(novaLista);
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
      artNumero: `ART-MT-2026-${String(1000 + (Date.now() % 8000))}`,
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
    <div
      style={
        isFullScreen
          ? {
              position: "fixed",
              top: 0,
              left: 0,
              right: 0,
              bottom: 0,
              zIndex: 99999,
              background: "#f8fafc",
              overflowY: "auto",
              padding: "16px 24px",
              fontFamily: "system-ui, -apple-system, sans-serif",
            }
          : { padding: "24px 0", fontFamily: "system-ui, -apple-system, sans-serif" }
      }
    >
      {/* BARRA SUPERIOR EM TELA CHEIA */}
      {isFullScreen && (
        <div
          style={{
            position: "sticky",
            top: 0,
            zIndex: 1000,
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            background: "#ffffff",
            padding: "12px 20px",
            borderRadius: 10,
            border: "1px solid #fed7aa",
            boxShadow: "0 4px 14px rgba(0,0,0,0.06)",
            marginBottom: 20,
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
            <span
              style={{
                background: "#e0531a",
                color: "#ffffff",
                padding: "4px 10px",
                borderRadius: 6,
                fontSize: 11,
                fontWeight: 800,
                letterSpacing: "0.05em",
              }}
            >
              MODO TELA CHEIA ATIVO
            </span>
            <strong style={{ fontSize: 16, color: "#0f172a" }}>{obraAtiva.nome}</strong>
            <span style={{ fontSize: 13, color: "#64748b" }}>
              · {obraAtiva.localizacao} · ART {obraAtiva.artNumero}
            </span>
          </div>

          <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
            <button
              type="button"
              onClick={() => handleAbrirNovaGuia(obraAtiva.id, abaSecao)}
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: 6,
                padding: "8px 14px",
                borderRadius: 6,
                border: "1px solid #cbd5e1",
                background: "#ffffff",
                color: "#0f172a",
                fontSize: 12,
                fontWeight: 700,
                cursor: "pointer",
              }}
            >
              <ExternalLink size={14} color="#e0531a" />
              Abrir em Nova Guia
            </button>
            <button
              type="button"
              onClick={() => setIsFullScreen(false)}
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: 6,
                padding: "8px 16px",
                borderRadius: 6,
                border: "none",
                background: "#0f172a",
                color: "#ffffff",
                fontSize: 12,
                fontWeight: 700,
                cursor: "pointer",
                boxShadow: "0 2px 6px rgba(15, 23, 42, 0.2)",
              }}
            >
              <Minimize2 size={14} />
              Sair da Tela Cheia (ESC)
            </button>
          </div>
        </div>
      )}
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
                background: "#B85828",
                color: "#ffffff",
                padding: "4px 10px",
                borderRadius: 6,
                fontSize: 12,
                fontWeight: 700,
                textTransform: "uppercase",
                letterSpacing: "0.05em",
              }}
            >
              Guimarães Construtora & Engenharia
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

        <div style={{ display: "flex", alignItems: "center", gap: 10, flexWrap: "wrap" }}>
          {/* BOTÕES DE AÇÃO RÁPIDA IA & IMPORTAÇÃO */}
          <button
            type="button"
            onClick={() => setModalGeradorIaAberto(true)}
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: 8,
              padding: "10px 16px",
              borderRadius: 8,
              border: "none",
              background: "linear-gradient(135deg, #d97706 0%, #b45309 100%)",
              color: "#ffffff",
              fontWeight: 800,
              fontSize: 13,
              cursor: "pointer",
              boxShadow: "0 2px 6px rgba(217, 119, 6, 0.4)",
            }}
          >
            <Sparkles size={16} /> ✨ Gerar Obra com IA
          </button>

          <button
            type="button"
            onClick={() => setModalImportacaoAberto(true)}
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: 8,
              padding: "10px 16px",
              borderRadius: 8,
              border: "none",
              background: "#0284c7",
              color: "#ffffff",
              fontWeight: 700,
              fontSize: 13,
              cursor: "pointer",
              boxShadow: "0 2px 6px rgba(2, 132, 199, 0.3)",
            }}
          >
            <Upload size={16} /> 📥 Importar Planilha
          </button>

          <button
            type="button"
            onClick={() => handleRecalcularPrazosIa(obraAtiva.id)}
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: 8,
              padding: "10px 16px",
              borderRadius: 8,
              border: "1px solid #d97706",
              background: "#fffbeb",
              color: "#b45309",
              fontWeight: 700,
              fontSize: 13,
              cursor: "pointer",
            }}
            title="Recalcula todas as durações, produtividades e caminho crítico com IA"
          >
            <RefreshCw size={15} /> ⚡ Recalcular Prazos IA
          </button>

          <button
            type="button"
            onClick={abrirModalNovaObra}
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: 8,
              padding: "10px 18px",
              borderRadius: 8,
              border: "1px solid #cbd5e1",
              background: "#f8fafc",
              color: "#334155",
              fontWeight: 700,
              fontSize: 13,
              cursor: "pointer",
            }}
          >
            <Plus size={16} />+ Nova Obra Manual
          </button>
        </div>
      </div>

      {/* BARRA DE NAVEGAÇÃO DE ABAS DEDICADA & RESPONSIVA */}
      <div
        style={{
          background: "#ffffff",
          borderRadius: 12,
          border: "1px solid #e2e8f0",
          padding: "10px 14px",
          marginBottom: 20,
          boxShadow: "0 1px 3px rgba(0,0,0,0.03)",
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          flexWrap: "wrap",
          gap: 12,
        }}
      >
        {/* GRUPO PRINCIPAL DE ABAS DE ENGENHARIA */}
        <div style={{ display: "flex", flexWrap: "wrap", gap: 6, alignItems: "center" }}>
          {/* ABAS DE DESTAQUE EXECUTIVO */}
          <button
            type="button"
            onClick={() => setAbaSecao("eap_10_niveis")}
            style={{
              padding: "8px 14px",
              borderRadius: 6,
              border: "none",
              background: abaSecao === "eap_10_niveis" ? "#e0531a" : "transparent",
              color: abaSecao === "eap_10_niveis" ? "#ffffff" : "#0f172a",
              fontWeight: 800,
              fontSize: 13,
              cursor: "pointer",
              boxShadow: abaSecao === "eap_10_niveis" ? "0 2px 6px rgba(224, 83, 26, 0.35)" : "none",
            }}
          >
            💥 EAP Analítica (10 Níveis)
          </button>

          <button
            type="button"
            onClick={() => {
              setAbaSecao("medicoes_pagamentos");
              setSubAbaFinanceiro("contas_pagar");
            }}
            style={{
              padding: "8px 14px",
              borderRadius: 6,
              border: "none",
              background:
                abaSecao === "medicoes_pagamentos" && subAbaFinanceiro !== "controle_custos"
                  ? "#e0531a"
                  : "transparent",
              color:
                abaSecao === "medicoes_pagamentos" && subAbaFinanceiro !== "controle_custos" ? "#ffffff" : "#0f172a",
              fontWeight: 800,
              fontSize: 13,
              cursor: "pointer",
              boxShadow:
                abaSecao === "medicoes_pagamentos" && subAbaFinanceiro !== "controle_custos"
                  ? "0 2px 6px rgba(224, 83, 26, 0.35)"
                  : "none",
            }}
          >
            💳 Medições, Evidências & Baixa
          </button>

          <button
            type="button"
            onClick={() => {
              setAbaSecao("medicoes_pagamentos");
              setSubAbaFinanceiro("controle_custos");
            }}
            style={{
              padding: "8px 14px",
              borderRadius: 6,
              border: "none",
              background:
                abaSecao === "medicoes_pagamentos" && subAbaFinanceiro === "controle_custos"
                  ? "#0f172a"
                  : "transparent",
              color:
                abaSecao === "medicoes_pagamentos" && subAbaFinanceiro === "controle_custos" ? "#ffffff" : "#0f172a",
              fontWeight: 800,
              fontSize: 13,
              cursor: "pointer",
              boxShadow:
                abaSecao === "medicoes_pagamentos" && subAbaFinanceiro === "controle_custos"
                  ? "0 2px 6px rgba(15, 23, 42, 0.35)"
                  : "none",
            }}
          >
            🎯 Controle de Custos & Pontos de Atenção
          </button>

          <button
            type="button"
            onClick={() => setAbaSecao("gantt")}
            style={{
              padding: "8px 14px",
              borderRadius: 6,
              border: "none",
              background: abaSecao === "gantt" ? "#e0531a" : "transparent",
              color: abaSecao === "gantt" ? "#ffffff" : "#0f172a",
              fontWeight: 800,
              fontSize: 13,
              cursor: "pointer",
              boxShadow: abaSecao === "gantt" ? "0 2px 6px rgba(224, 83, 26, 0.35)" : "none",
            }}
          >
            📅 Gantt & CPM (IA)
          </button>

          <button
            type="button"
            onClick={() => setAbaSecao("fisico_financeiro")}
            style={{
              padding: "8px 14px",
              borderRadius: 6,
              border: "none",
              background: abaSecao === "fisico_financeiro" || abaSecao === "curva_s" ? "#e0531a" : "transparent",
              color: abaSecao === "fisico_financeiro" || abaSecao === "curva_s" ? "#ffffff" : "#0f172a",
              fontWeight: 800,
              fontSize: 13,
              cursor: "pointer",
              boxShadow:
                abaSecao === "fisico_financeiro" || abaSecao === "curva_s"
                  ? "0 2px 6px rgba(224, 83, 26, 0.35)"
                  : "none",
            }}
          >
            📊 Físico-Financeiro & Curva S
          </button>

          <button
            type="button"
            onClick={() => setAbaSecao("lista_tecnica")}
            style={{
              padding: "8px 14px",
              borderRadius: 6,
              border: "none",
              background: abaSecao === "lista_tecnica" ? "#e0531a" : "transparent",
              color: abaSecao === "lista_tecnica" ? "#ffffff" : "#0f172a",
              fontWeight: 800,
              fontSize: 13,
              cursor: "pointer",
              boxShadow: abaSecao === "lista_tecnica" ? "0 2px 6px rgba(224, 83, 26, 0.35)" : "none",
            }}
          >
            📋 EAP Base ({obraAtiva.servicosTecnicos?.length || 0})
          </button>

          <button
            type="button"
            onClick={() => setAbaSecao("ia_riscos")}
            style={{
              padding: "8px 14px",
              borderRadius: 6,
              border: "none",
              background: abaSecao === "ia_riscos" ? "#e0531a" : "transparent",
              color: abaSecao === "ia_riscos" ? "#ffffff" : "#0f172a",
              fontWeight: 800,
              fontSize: 13,
              cursor: "pointer",
              boxShadow: abaSecao === "ia_riscos" ? "0 2px 6px rgba(224, 83, 26, 0.35)" : "none",
            }}
          >
            🧠 Análise de Riscos IA
          </button>

          <div style={{ width: 1, height: 24, background: "#cbd5e1", margin: "0 4px" }} />

          <button
            type="button"
            onClick={() => setAbaSecao("cronograma")}
            style={{
              padding: "8px 12px",
              borderRadius: 6,
              border: "none",
              background: abaSecao === "cronograma" ? "#ffffff" : "transparent",
              color: abaSecao === "cronograma" ? "#0f172a" : "#64748b",
              fontWeight: 600,
              fontSize: 12,
              cursor: "pointer",
              boxShadow: abaSecao === "cronograma" ? "0 1px 3px rgba(0,0,0,0.1)" : "none",
            }}
          >
            Etapas
          </button>
          <button
            type="button"
            onClick={() => setAbaSecao("sinapi")}
            style={{
              padding: "8px 12px",
              borderRadius: 6,
              border: "none",
              background: abaSecao === "sinapi" ? "#ffffff" : "transparent",
              color: abaSecao === "sinapi" ? "#0f172a" : "#64748b",
              fontWeight: 600,
              fontSize: 12,
              cursor: "pointer",
              boxShadow: abaSecao === "sinapi" ? "0 1px 3px rgba(0,0,0,0.1)" : "none",
            }}
          >
            SINAPI-MT
          </button>
          <button
            type="button"
            onClick={() => setAbaSecao("incc")}
            style={{
              padding: "8px 12px",
              borderRadius: 6,
              border: "none",
              background: abaSecao === "incc" ? "#ffffff" : "transparent",
              color: abaSecao === "incc" ? "#0f172a" : "#64748b",
              fontWeight: 600,
              fontSize: 12,
              cursor: "pointer",
              boxShadow: abaSecao === "incc" ? "0 1px 3px rgba(0,0,0,0.1)" : "none",
            }}
          >
            INCC
          </button>
          <button
            type="button"
            onClick={() => setAbaSecao("concreto")}
            style={{
              padding: "8px 12px",
              borderRadius: 6,
              border: "none",
              background: abaSecao === "concreto" ? "#ffffff" : "transparent",
              color: abaSecao === "concreto" ? "#0f172a" : "#64748b",
              fontWeight: 600,
              fontSize: 12,
              cursor: "pointer",
              boxShadow: abaSecao === "concreto" ? "0 1px 3px rgba(0,0,0,0.1)" : "none",
            }}
          >
            Usina Concreto
          </button>
          <button
            type="button"
            onClick={() => setAbaSecao("diario")}
            style={{
              padding: "8px 12px",
              borderRadius: 6,
              border: "none",
              background: abaSecao === "diario" ? "#ffffff" : "transparent",
              color: abaSecao === "diario" ? "#0f172a" : "#64748b",
              fontWeight: 600,
              fontSize: 12,
              cursor: "pointer",
              boxShadow: abaSecao === "diario" ? "0 1px 3px rgba(0,0,0,0.1)" : "none",
            }}
          >
            Diário RDO
          </button>
          <button
            type="button"
            onClick={() => setAbaSecao("portal_cliente")}
            style={{
              padding: "8px 12px",
              borderRadius: 6,
              border: "none",
              background: abaSecao === "portal_cliente" ? "#ffffff" : "transparent",
              color: abaSecao === "portal_cliente" ? "#0f172a" : "#64748b",
              fontWeight: 600,
              fontSize: 12,
              cursor: "pointer",
              boxShadow: abaSecao === "portal_cliente" ? "0 1px 3px rgba(0,0,0,0.1)" : "none",
            }}
          >
            Portal Cliente
          </button>
        </div>

        {/* CONTROLES DE JANELA (TELA CHEIA & NOVA GUIA) */}
        <div style={{ display: "flex", alignItems: "center", gap: 8, flexShrink: 0 }}>
          <button
            type="button"
            onClick={() => setIsFullScreen((prev) => !prev)}
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: 5,
              padding: "8px 12px",
              borderRadius: 6,
              border: "1px solid #cbd5e1",
              background: "#ffffff",
              color: "#0f172a",
              fontWeight: 700,
              fontSize: 12,
              cursor: "pointer",
            }}
            title="Alternar modo tela cheia na mesma tela"
          >
            {isFullScreen ? <Minimize2 size={14} /> : <Maximize2 size={14} />}
            {isFullScreen ? "Sair Tela Cheia" : "Tela Cheia"}
          </button>

          <button
            type="button"
            onClick={() => handleAbrirNovaGuia(obraAtiva.id, abaSecao)}
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: 5,
              padding: "8px 12px",
              borderRadius: 6,
              border: "1px solid #fed7aa",
              background: "#fff7ed",
              color: "#c2410c",
              fontWeight: 700,
              fontSize: 12,
              cursor: "pointer",
            }}
            title="Abrir obra e EAP 10 níveis em nova aba do navegador"
          >
            <ExternalLink size={14} />
            Nova Guia
          </button>
        </div>
      </div>

      {/* SELETOR DE OBRAS DE TANGARÁ DA SERRA COM CONTROLES */}
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(280px, 1fr))",
          gap: 14,
          marginBottom: 24,
        }}
      >
        {obras.map((o) => {
          const selecionada = o.id === obraAtiva.id;
          return (
            <div
              key={o.id}
              style={{
                border: selecionada ? "2px solid #e0531a" : "1px solid #e2e8f0",
                background: selecionada ? "#fffaf7" : "#ffffff",
                borderRadius: 12,
                padding: "14px 16px",
                boxShadow: selecionada ? "0 4px 12px rgba(224, 83, 26, 0.12)" : "0 1px 3px rgba(0,0,0,0.03)",
                transition: "all 0.15s ease",
                display: "flex",
                flexDirection: "column",
                justifyContent: "space-between",
              }}
            >
              {/* CLIQUE NO CABEÇALHO / CORPO PARA SELECIONAR E EXPLODIR EM 10 NÍVEIS */}
              <div
                onClick={() => {
                  setObraAtivaId(o.id);
                  setAbaSecao("eap_10_niveis");
                }}
                style={{ cursor: "pointer" }}
              >
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start" }}>
                  <span style={{ fontSize: 11, fontWeight: 800, color: "#e0531a", textTransform: "uppercase" }}>
                    {o.tipo}
                  </span>
                  <span
                    style={{
                      fontSize: 11,
                      padding: "2px 8px",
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

                <strong style={{ display: "block", fontSize: 15, color: "#0f172a", marginTop: 6 }}>{o.nome}</strong>
                <div style={{ fontSize: 12, color: "#64748b", marginTop: 2 }}>
                  📍 {o.localizacao} · {o.bairro}
                </div>

                {/* BARRA DE PROGRESSO */}
                <div style={{ marginTop: 10 }}>
                  <div style={{ display: "flex", justifyContent: "space-between", fontSize: 11, fontWeight: 700 }}>
                    <span style={{ color: "#64748b" }}>Execução Físico-Financeira:</span>
                    <span style={{ color: "#0f172a" }}>{o.percentualConcluido}%</span>
                  </div>
                  <div style={{ height: 6, background: "#e2e8f0", borderRadius: 4, marginTop: 4, overflow: "hidden" }}>
                    <div
                      style={{
                        height: "100%",
                        width: `${o.percentualConcluido}%`,
                        background: "#e0531a",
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
                    paddingBottom: 10,
                    borderBottom: "1px solid #f1f5f9",
                  }}
                >
                  <span>Orçado: {(o.custoOrcadoSinapi / 1000).toFixed(0)}k</span>
                  <span style={{ color: "#e0531a", fontWeight: 700 }}>
                    {o.servicosTecnicos?.length || 24} serviços EAP
                  </span>
                </div>
              </div>

              {/* BOTÕES DE AÇÃO RÁPIDA DENTRO DO CARD */}
              <div
                style={{
                  display: "grid",
                  gridTemplateColumns: "1fr 1fr",
                  gap: 6,
                  marginTop: 10,
                }}
              >
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    setObraAtivaId(o.id);
                    setAbaSecao("eap_10_niveis");
                  }}
                  style={{
                    display: "inline-flex",
                    alignItems: "center",
                    justifyContent: "center",
                    gap: 4,
                    padding: "7px 8px",
                    borderRadius: 6,
                    border: "1px solid #fed7aa",
                    background: "#fff7ed",
                    color: "#c2410c",
                    fontSize: 11,
                    fontWeight: 800,
                    cursor: "pointer",
                  }}
                  title="Explodir esta obra em até 10 níveis hierárquicos da EAP"
                >
                  💥 10 Níveis EAP
                </button>

                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    setObraAtivaId(o.id);
                    setAbaSecao("eap_10_niveis");
                    setIsFullScreen(true);
                  }}
                  style={{
                    display: "inline-flex",
                    alignItems: "center",
                    justifyContent: "center",
                    gap: 4,
                    padding: "7px 8px",
                    borderRadius: 6,
                    border: "1px solid #cbd5e1",
                    background: "#ffffff",
                    color: "#0f172a",
                    fontSize: 11,
                    fontWeight: 700,
                    cursor: "pointer",
                  }}
                  title="Abrir esta obra em tela cheia na mesma tela"
                >
                  <Maximize2 size={12} /> Tela Cheia
                </button>

                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    handleAbrirNovaGuia(o.id, "eap_10_niveis");
                  }}
                  style={{
                    display: "inline-flex",
                    alignItems: "center",
                    justifyContent: "center",
                    gap: 4,
                    padding: "7px 8px",
                    borderRadius: 6,
                    border: "1px solid #e2e8f0",
                    background: "#f8fafc",
                    color: "#334155",
                    fontSize: 11,
                    fontWeight: 700,
                    cursor: "pointer",
                  }}
                  title="Abrir em nova aba / guia com tela cheia"
                >
                  <ExternalLink size={12} /> Nova Guia
                </button>

                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    setObraAtivaId(o.id);
                    setAbaSecao("medicoes_pagamentos");
                  }}
                  style={{
                    display: "inline-flex",
                    alignItems: "center",
                    justifyContent: "center",
                    gap: 4,
                    padding: "7px 8px",
                    borderRadius: 6,
                    border: "1px solid #bbf7d0",
                    background: "#f0fdf4",
                    color: "#166534",
                    fontSize: 11,
                    fontWeight: 800,
                    cursor: "pointer",
                  }}
                  title="Realizar medições, anexar fotos/ART e dar baixa em pagamentos"
                >
                  💳 Medir/Pagar
                </button>
              </div>
            </div>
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
            <Paperclip size={14} color="#E0531A" />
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
              <div style={{ fontSize: 24, fontWeight: 900, color: "#E0531A", marginTop: 4 }}>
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
                  {obraAtiva.etapas.map((et, _idx) => (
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

      {/* ABA: EXPLOSÃO ANALÍTICA EM ATÉ 10 NÍVEIS DA EAP */}
      {abaSecao === "eap_10_niveis" && (
        <AbaExplosao10Niveis
          obra={obraAtiva}
          isFullScreen={isFullScreen}
          onToggleFullScreen={() => setIsFullScreen((prev) => !prev)}
          onAbrirNovaGuia={() => handleAbrirNovaGuia(obraAtiva.id, "eap_10_niveis")}
          onAbrirModalMedicao={() => setAbaSecao("medicoes_pagamentos")}
          onAbrirModalPagamento={() => setAbaSecao("medicoes_pagamentos")}
          onAbrirModalEvidencias={() => setAbaSecao("medicoes_pagamentos")}
        />
      )}

      {/* ABA: MEDIÇÕES TÉCNICAS, EVIDÊNCIAS & BAIXA COMPLETA EM CONTAS A PAGAR */}
      {abaSecao === "medicoes_pagamentos" && (
        <AbaMedicoesPagamentosBaixa
          obra={obraAtiva}
          subAbaInicial={subAbaFinanceiro}
          onAtualizarObra={(obraAtualizada) => {
            const atualizadas = obras.map((o) => (o.id === obraAtualizada.id ? obraAtualizada : o));
            atualizarEGuardarObras(atualizadas);
          }}
          onExibirToast={exibirToast}
        />
      )}

      {/* ABA: LISTA TÉCNICA & EAP DE SERVIÇOS (IA) */}
      {abaSecao === "lista_tecnica" && (
        <AbaListaTecnicaEap
          obra={obraAtiva}
          onAtualizarServicos={handleAtualizarServicosDaObraAtiva}
          onRecalcularPrazosIa={() => handleRecalcularPrazosIa(obraAtiva.id)}
          onAbrirImportacao={() => setModalImportacaoAberto(true)}
          onExportarCsv={handleExportarEapCsv}
          onEditarServico={(s) => {
            setServicoEmEdicao(s);
            setModalEdicaoServicoAberto(true);
          }}
          onCriarNovoServico={() => {
            const novoSrv: ServicoTecnicoObra = {
              id: `srv-${obraAtiva.id}-${Date.now()}`,
              obraId: obraAtiva.id,
              etapaNome: obraAtiva.etapas[0]?.nome || "Serviços Gerais",
              itemEap: `${(obraAtiva.servicosTecnicos?.length || 0) + 1}`,
              codigoSinapi: `SINAPI-${93000 + Math.floor(Math.random() * 5000)}`,
              descricao: "Novo Serviço de Engenharia Especializado",
              unidade: "m²",
              quantidade: 50,
              custoUnitario: 120,
              custoTotal: 6000,
              produtividadeDiaria: 15,
              equipePadrao: "1 Oficial + 1 Servente",
              equipeQtdOperarios: 2,
              duracaoDias: 4,
              dataInicio: obraAtiva.dataInicio,
              dataFim: obraAtiva.previsaoTermino,
              predecessoras: [],
              caminhoCritico: false,
              folgaDias: 2,
              realizadoPct: 0,
              custoRealizado: 0,
              status: "pendente",
            };
            setServicoEmEdicao(novoSrv);
            setModalEdicaoServicoAberto(true);
          }}
        />
      )}

      {/* ABA: GANTT & CAMINHO CRÍTICO (IA) */}
      {abaSecao === "gantt" && (
        <AbaGanttCaminhoCritico
          obra={obraAtiva}
          onRecalcularPrazosIa={() => handleRecalcularPrazosIa(obraAtiva.id)}
          onAbrirFinanceiro={(tipo, _servicoId) => {
            setSubAbaFinanceiro(tipo === "receber" ? "contas_receber" : "contas_pagar");
            setAbaSecao("medicoes_pagamentos");
          }}
          onAnexarComprovante={(_tituloId) => {
            setSubAbaFinanceiro("evidencias");
            setAbaSecao("medicoes_pagamentos");
          }}
        />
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
              <h3 style={{ fontSize: 16, fontWeight: 700, color: "#0f172a", margin: 0 }}>
                Relatório Diário de Obra (RDO) — {obraAtiva.nome}
              </h3>
              <p style={{ margin: "4px 0 0", color: "#64748b", fontSize: 13 }}>
                Registro pericial diário de efetivo, intempéries climáticas, DDS (NR-18/NR-35), equipamentos ativos e
                fotos do canteiro.
              </p>
            </div>

            <div style={{ display: "flex", gap: 8 }}>
              <button
                type="button"
                onClick={() => setModalNovoRdoAberto(true)}
                style={{
                  display: "inline-flex",
                  alignItems: "center",
                  gap: 6,
                  padding: "8px 14px",
                  borderRadius: 6,
                  border: "none",
                  background: "#E0531A",
                  fontSize: 12,
                  fontWeight: 700,
                  color: "#ffffff",
                  cursor: "pointer",
                }}
              >
                <Plus size={14} /> Novo RDO do Dia
              </button>
              <button
                type="button"
                onClick={() => window.print()}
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
                <Printer size={14} /> Imprimir Diário
              </button>
            </div>
          </div>

          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(auto-fit, minmax(260px, 1fr))",
              gap: 14,
              marginBottom: 20,
            }}
          >
            <div style={{ background: "#f8fafc", padding: 14, borderRadius: 8, border: "1px solid #e2e8f0" }}>
              <div style={{ display: "flex", alignItems: "center", gap: 8, color: "#d97706" }}>
                <Sun size={18} />
                <strong style={{ fontSize: 13 }}>Clima & Temperatura (Tangará da Serra)</strong>
              </div>
              <p style={{ margin: "6px 0 0", fontSize: 12, color: "#475569" }}>
                Manhã: Ensolarado (31°C) · Tarde: Ensolarado (34°C) · Sem chuvas impeditivas. Condição: Canteiro 100%
                praticável.
              </p>
            </div>

            <div style={{ background: "#f8fafc", padding: 14, borderRadius: 8, border: "1px solid #e2e8f0" }}>
              <div style={{ display: "flex", alignItems: "center", gap: 8, color: "#E0531A" }}>
                <HardHat size={18} />
                <strong style={{ fontSize: 13 }}>Efetivo Total em Canteiro</strong>
              </div>
              <p style={{ margin: "6px 0 0", fontSize: 12, color: "#475569" }}>
                14 profissionais: 1 Eng. RT, 1 Mestre de Obras, 6 Pedreiros, 4 Serventes, 2 Eletricistas prediais.
              </p>
            </div>

            <div style={{ background: "#f8fafc", padding: 14, borderRadius: 8, border: "1px solid #e2e8f0" }}>
              <div style={{ display: "flex", alignItems: "center", gap: 8, color: "#16a34a" }}>
                <ShieldAlert size={18} />
                <strong style={{ fontSize: 13 }}>Segurança do Trabalho (SSO / NR-18)</strong>
              </div>
              <p style={{ margin: "6px 0 0", fontSize: 12, color: "#475569" }}>
                DDS Realizado (NR-35 Trabalho em Altura) · 0 Acidentes de trabalho com ou sem afastamento · 100% EPIs
                ativos.
              </p>
            </div>
          </div>

          <h4 style={{ fontSize: 14, fontWeight: 700, color: "#1e293b", margin: "16px 0 10px" }}>
            Histórico de RDOs Homologados da Obra:
          </h4>
          <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
            {rdos.map((r) => (
              <div
                key={r.id}
                style={{
                  background: "#f8fafc",
                  border: "1px solid #e2e8f0",
                  borderRadius: 8,
                  padding: "12px 16px",
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                  flexWrap: "wrap",
                  gap: 12,
                }}
              >
                <div>
                  <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                    <span style={{ fontWeight: 800, fontSize: 13, color: "#0f172a" }}>Data: {r.data}</span>
                    <span
                      style={{
                        fontSize: 11,
                        background: "#FFF7ED",
                        color: "#0369a1",
                        padding: "2px 6px",
                        borderRadius: 4,
                        fontWeight: 700,
                      }}
                    >
                      {r.temperaturaGraus}°C · {r.climaManha} / {r.climaTarde}
                    </span>
                    <span
                      style={{
                        fontSize: 11,
                        background: "#dcfce7",
                        color: "#15803d",
                        padding: "2px 6px",
                        borderRadius: 4,
                        fontWeight: 700,
                      }}
                    >
                      ✓ 0 Acidentes
                    </span>
                  </div>
                  <p style={{ margin: "6px 0 0", fontSize: 12, color: "#475569" }}>
                    <strong>Atividades:</strong> {r.atividadesDia}
                  </p>
                  <div style={{ fontSize: 11, color: "#64748b", marginTop: 4 }}>
                    Efetivo ({r.efetivoTotal} prof.): {r.detalheEfetivo} | DDS: "{r.temaDds}"
                  </div>
                </div>
                <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                  <button
                    type="button"
                    onClick={() =>
                      exibirToast(`✓ RDO do dia ${r.data} assinado digitalmente pelo RT CREA-MT ${obraAtiva.creaRt}`)
                    }
                    style={{
                      background: "#ffffff",
                      border: "1px solid #cbd5e1",
                      padding: "6px 10px",
                      borderRadius: 6,
                      fontSize: 11,
                      fontWeight: 700,
                      color: "#334155",
                      cursor: "pointer",
                    }}
                  >
                    📋 Ver Assinatura RT
                  </button>
                </div>
              </div>
            ))}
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
                  <div style={{ fontSize: 16, fontWeight: 800, color: "#E0531A" }}>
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

      {/* ABA 6: MEDIÇÕES & RETENÇÕES TÉCNICAS (Caução 5%, INSS RFB 2110/22, ISSQN LC 163/12) */}
      {abaSecao === "medicoes" && (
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
                    background: "#dbeafe",
                    color: "#1e40af",
                    fontSize: 11,
                    fontWeight: 800,
                    padding: "2px 8px",
                    borderRadius: 999,
                  }}
                >
                  IN RFB 2.110/2022 · LC Tangará 163/2012 · Garantia Contratual
                </span>
                <h3 style={{ fontSize: 17, fontWeight: 800, color: "#0f172a", margin: 0 }}>
                  Boletins de Medição & Retenções Técnicas — {obraAtiva.nome}
                </h3>
              </div>
              <p style={{ margin: "4px 0 0", fontSize: 12, color: "#64748b" }}>
                Controle físico-financeiro de medições, caução técnica de garantia (5%), retenção de INSS patronal e
                ISSQN com dedução de materiais.
              </p>
            </div>

            <div style={{ display: "flex", gap: 8 }}>
              <button
                type="button"
                onClick={() => setModalNovaMedicaoAberto(true)}
                style={{
                  background: "#16a34a",
                  color: "#ffffff",
                  border: "none",
                  padding: "8px 14px",
                  borderRadius: 6,
                  fontWeight: 700,
                  fontSize: 12,
                  cursor: "pointer",
                  display: "inline-flex",
                  alignItems: "center",
                  gap: 6,
                }}
              >
                <Plus size={14} /> Nova Medição Técnica
              </button>
              <button
                type="button"
                onClick={() => window.print()}
                style={{
                  background: "#ffffff",
                  border: "1px solid #cbd5e1",
                  padding: "8px 14px",
                  borderRadius: 6,
                  fontSize: 12,
                  fontWeight: 700,
                  color: "#0f172a",
                  cursor: "pointer",
                  display: "inline-flex",
                  alignItems: "center",
                  gap: 6,
                }}
              >
                <Printer size={14} /> Folha de Medição
              </button>
            </div>
          </div>

          {/* CARDS EXECUTIVOS DE MEDIÇÕES */}
          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))",
              gap: 14,
              marginBottom: 20,
            }}
          >
            <div style={{ background: "#f8fafc", padding: 14, borderRadius: 8, border: "1px solid #e2e8f0" }}>
              <span style={{ fontSize: 11, color: "#64748b", fontWeight: 700 }}>Total Medido Bruto</span>
              <div style={{ fontSize: 18, fontWeight: 800, color: "#0f172a", marginTop: 4 }}>
                {medicoes
                  .reduce((acc, m) => acc + m.valorBruto, 0)
                  .toLocaleString("pt-BR", { style: "currency", currency: "BRL" })}
              </div>
              <small style={{ fontSize: 11, color: "#64748b" }}>{medicoes.length} boletins homologados</small>
            </div>

            <div style={{ background: "#f8fafc", padding: 14, borderRadius: 8, border: "1px solid #e2e8f0" }}>
              <span style={{ fontSize: 11, color: "#64748b", fontWeight: 700 }}>Caução Técnica Retida (5%)</span>
              <div style={{ fontSize: 18, fontWeight: 800, color: "#d97706", marginTop: 4 }}>
                {medicoes
                  .reduce((acc, m) => acc + m.retencaoCaucaoValor, 0)
                  .toLocaleString("pt-BR", { style: "currency", currency: "BRL" })}
              </div>
              <small style={{ fontSize: 11, color: "#d97706" }}>Garantia até entrega final da obra</small>
            </div>

            <div style={{ background: "#f8fafc", padding: 14, borderRadius: 8, border: "1px solid #e2e8f0" }}>
              <span style={{ fontSize: 11, color: "#64748b", fontWeight: 700 }}>Tributos Retidos na Fonte</span>
              <div style={{ fontSize: 18, fontWeight: 800, color: "#7c3aed", marginTop: 4 }}>
                {medicoes
                  .reduce((acc, m) => acc + m.retencaoInssValor + m.retencaoIssValor, 0)
                  .toLocaleString("pt-BR", { style: "currency", currency: "BRL" })}
              </div>
              <small style={{ fontSize: 11, color: "#7c3aed" }}>INSS (RFB) + ISSQN Tangará da Serra</small>
            </div>

            <div style={{ background: "#f8fafc", padding: 14, borderRadius: 8, border: "1px solid #e2e8f0" }}>
              <span style={{ fontSize: 11, color: "#64748b", fontWeight: 700 }}>Líquido Total Pago / Liberado</span>
              <div style={{ fontSize: 18, fontWeight: 800, color: "#16a34a", marginTop: 4 }}>
                {medicoes
                  .reduce((acc, m) => acc + m.valorLiquidoLiberado, 0)
                  .toLocaleString("pt-BR", { style: "currency", currency: "BRL" })}
              </div>
              <small style={{ fontSize: 11, color: "#16a34a" }}>Crédito financeiro ao construtor</small>
            </div>
          </div>

          {/* TABELA DE BOLETINS DE MEDIÇÃO */}
          <div style={{ overflowX: "auto", border: "1px solid #e2e8f0", borderRadius: 8 }}>
            <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 12 }}>
              <thead>
                <tr style={{ background: "#f1f5f9", textAlign: "left", color: "#475569" }}>
                  <th style={{ padding: "10px 12px" }}>Boletim</th>
                  <th style={{ padding: "10px 12px" }}>Data</th>
                  <th style={{ padding: "10px 12px" }}>Etapa / Avanço</th>
                  <th style={{ padding: "10px 12px", textAlign: "right" }}>Valor Bruto</th>
                  <th style={{ padding: "10px 12px", textAlign: "right" }}>Caução (5%)</th>
                  <th style={{ padding: "10px 12px", textAlign: "right" }}>INSS Retido (4.4%)</th>
                  <th style={{ padding: "10px 12px", textAlign: "right" }}>ISSQN (1.2%)</th>
                  <th style={{ padding: "10px 12px", textAlign: "right" }}>Valor Líquido</th>
                  <th style={{ padding: "10px 12px", textAlign: "center" }}>Status</th>
                  <th style={{ padding: "10px 12px", textAlign: "center" }}>Ação</th>
                </tr>
              </thead>
              <tbody>
                {medicoes.map((m) => (
                  <tr key={m.id} style={{ borderTop: "1px solid #e2e8f0" }}>
                    <td style={{ padding: "10px 12px", fontWeight: 700, color: "#0f172a" }}>{m.numero}</td>
                    <td style={{ padding: "10px 12px", color: "#64748b" }}>{m.dataMedicao}</td>
                    <td style={{ padding: "10px 12px" }}>
                      <div style={{ fontWeight: 600, color: "#1e293b" }}>{m.etapaReferencia}</div>
                      <small style={{ color: "#64748b" }}>{m.observacoes}</small>
                    </td>
                    <td style={{ padding: "10px 12px", textAlign: "right", fontWeight: 700 }}>
                      {m.valorBruto.toLocaleString("pt-BR", { style: "currency", currency: "BRL" })}
                    </td>
                    <td style={{ padding: "10px 12px", textAlign: "right", color: "#d97706" }}>
                      {m.retencaoCaucaoValor.toLocaleString("pt-BR", { style: "currency", currency: "BRL" })}
                    </td>
                    <td style={{ padding: "10px 12px", textAlign: "right", color: "#7c3aed" }}>
                      {m.retencaoInssValor.toLocaleString("pt-BR", { style: "currency", currency: "BRL" })}
                    </td>
                    <td style={{ padding: "10px 12px", textAlign: "right", color: "#E0531A" }}>
                      {m.retencaoIssValor.toLocaleString("pt-BR", { style: "currency", currency: "BRL" })}
                    </td>
                    <td style={{ padding: "10px 12px", textAlign: "right", fontWeight: 800, color: "#16a34a" }}>
                      {m.valorLiquidoLiberado.toLocaleString("pt-BR", { style: "currency", currency: "BRL" })}
                    </td>
                    <td style={{ padding: "10px 12px", textAlign: "center" }}>
                      <span
                        style={{
                          padding: "3px 8px",
                          borderRadius: 999,
                          fontSize: 11,
                          fontWeight: 700,
                          background: m.status === "paga" ? "#dcfce7" : "#fef3c7",
                          color: m.status === "paga" ? "#166534" : "#b45309",
                        }}
                      >
                        {m.status === "paga" ? "✓ Pago" : "Aprovado"}
                      </span>
                    </td>
                    <td style={{ padding: "10px 12px", textAlign: "center" }}>
                      <button
                        type="button"
                        onClick={() =>
                          exibirToast(`✓ Folha de Liberação do ${m.numero} emitida com assinatura do RT CREA-MT!`)
                        }
                        style={{
                          background: "#ffffff",
                          border: "1px solid #cbd5e1",
                          padding: "4px 8px",
                          borderRadius: 4,
                          fontSize: 11,
                          fontWeight: 700,
                          color: "#334155",
                          cursor: "pointer",
                        }}
                      >
                        📄 Recibo
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* ABA: CURVA S & EVM AVANÇADO DA OBRA */}
      {(abaSecao === "fisico_financeiro" || abaSecao === "curva_s") && <AbaFisicoFinanceiroCurvaS obra={obraAtiva} />}

      {/* ABA: MATRIZ DE RISCOS & ANÁLISE DE IA (TANGARÁ DA SERRA/MT) */}
      {abaSecao === "ia_riscos" && (
        <AbaMatrizRiscosIa obra={obraAtiva} onRecalcularIa={() => handleRecalcularPrazosIa(obraAtiva.id)} />
      )}

      {/* ABA: PORTAL DO CLIENTE (ACOMPANHAMENTO EM TEMPO REAL) */}
      {abaSecao === "portal_cliente" && (
        <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
          <div style={{ background: "#ffffff", border: "1px solid #e2e8f0", borderRadius: 12, padding: 24 }}>
            {/* CABEÇALHO DO CLIENTE */}
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                borderBottom: "2px solid #E0531A",
                paddingBottom: 16,
                marginBottom: 20,
              }}
            >
              <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
                <img
                  src="/marcas/guimaraes/logo-oficial-guimaraes.svg"
                  alt="Guimarães Construtora"
                  style={{ height: 44, width: "auto" }}
                />
                <div>
                  <h3 style={{ margin: 0, fontSize: 17, fontWeight: 900, color: "#0B192C" }}>
                    PORTAL DO CLIENTE · GUIMARÃES CONSTRUTORA
                  </h3>
                  <span style={{ fontSize: 12, color: "#E0531A", fontWeight: 700 }}>
                    Acompanhamento em Tempo Real da sua Construção
                  </span>
                </div>
              </div>

              <span
                style={{
                  fontSize: 12,
                  fontWeight: 800,
                  padding: "4px 10px",
                  borderRadius: 999,
                  background: "#ecfdf5",
                  color: "#047857",
                }}
              >
                ✓ {obraAtiva.status}
              </span>
            </div>

            {/* DADOS DA OBRA DO CLIENTE */}
            <div style={{ display: "grid", gridTemplateColumns: "2fr 1fr", gap: 16, marginBottom: 24 }}>
              <div>
                <h4 style={{ margin: "0 0 6px", fontSize: 18, fontWeight: 900, color: "#0B192C" }}>{obraAtiva.nome}</h4>
                <div style={{ fontSize: 13, color: "#475569", lineHeight: 1.5 }}>
                  Local: <strong>{obraAtiva.localizacao}</strong> · {obraAtiva.bairro}
                  <br />
                  Área Construída: <strong>{obraAtiva.areaM2} m²</strong> · Tipo: <strong>{obraAtiva.tipo}</strong>
                  <br />
                  Responsável Técnico: <strong>{obraAtiva.engenheiroResponsavel}</strong> ({obraAtiva.creaRt} ·{" "}
                  {obraAtiva.artNumero})
                </div>
              </div>

              <div
                style={{
                  background: "#F8FAFC",
                  borderRadius: 10,
                  padding: 14,
                  border: "1px solid #e2e8f0",
                  textAlign: "center",
                }}
              >
                <span style={{ fontSize: 11, color: "#64748b", display: "block" }}>EVOLUÇÃO GLOBAL DA OBRA</span>
                <div style={{ fontSize: 32, fontWeight: 900, color: "#E0531A", margin: "4px 0" }}>
                  {obraAtiva.percentualConcluido}%
                </div>
                <div style={{ width: "100%", height: 8, background: "#e2e8f0", borderRadius: 999, overflow: "hidden" }}>
                  <div style={{ width: `${obraAtiva.percentualConcluido}%`, height: "100%", background: "#E0531A" }} />
                </div>
                <span style={{ fontSize: 11, color: "#64748b", marginTop: 6, display: "block" }}>
                  Previsão de Conclusão: <strong>{obraAtiva.previsaoTermino}</strong>
                </span>
              </div>
            </div>

            {/* TIMELINE DE ETAPAS */}
            <div style={{ marginBottom: 24 }}>
              <h5 style={{ margin: "0 0 12px", fontSize: 14, fontWeight: 800, color: "#0B192C" }}>
                Status por Etapa da Edificação
              </h5>
              <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
                {obraAtiva.etapas.map((et, idx) => (
                  <div
                    key={idx}
                    style={{
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "space-between",
                      padding: "10px 14px",
                      borderRadius: 8,
                      background:
                        et.status === "concluido" ? "#f8fafc" : et.status === "em_andamento" ? "#FFF7ED" : "#ffffff",
                      border: `1px solid ${et.status === "em_andamento" ? "#FED7AA" : "#e2e8f0"}`,
                    }}
                  >
                    <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                      <span style={{ fontSize: 16 }}>
                        {et.status === "concluido" ? "✅" : et.status === "em_andamento" ? "⏳" : "⚪"}
                      </span>
                      <div>
                        <strong style={{ fontSize: 13, color: "#0B192C" }}>{et.nome}</strong>
                        <span style={{ fontSize: 11, color: "#64748b", display: "block" }}>
                          Peso no Projeto: {et.pesoPct}%
                        </span>
                      </div>
                    </div>

                    <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
                      <div
                        style={{ width: 120, height: 6, background: "#e2e8f0", borderRadius: 999, overflow: "hidden" }}
                      >
                        <div
                          style={{
                            width: `${et.realizadoPct}%`,
                            height: "100%",
                            background: et.status === "concluido" ? "#059669" : "#E0531A",
                          }}
                        />
                      </div>
                      <strong style={{ fontSize: 12, color: "#0B192C", minWidth: 40, textAlign: "right" }}>
                        {et.realizadoPct}%
                      </strong>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* FOTOS DO CANTEIRO & DOCUMENTOS DISPONÍVEIS */}
            <div>
              <h5 style={{ margin: "0 0 12px", fontSize: 14, fontWeight: 800, color: "#0B192C" }}>
                Galeria de Registros Fotográficos e Laudos da Engenharia
              </h5>
              <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))", gap: 12 }}>
                {(obraAtiva.anexos || []).map((anx) => (
                  <div
                    key={anx.id}
                    style={{ border: "1px solid #e2e8f0", borderRadius: 8, padding: 12, background: "#f8fafc" }}
                  >
                    <div style={{ fontSize: 12, fontWeight: 700, color: "#0B192C", marginBottom: 4 }}>{anx.nome}</div>
                    <span style={{ fontSize: 11, color: "#64748b" }}>
                      Data: {anx.dataUpload} · {anx.tamanhoKb} KB
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>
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
      {/* MODAL 2: EDITAR OBRA & CRONOGRAMA COM LISTA TÉCNICA E IA */}
      {/* ========================================================================= */}
      {modalEdicaoObraAberto && (
        <div
          style={{
            position: "fixed",
            inset: 0,
            background: "rgba(15, 23, 42, 0.75)",
            backdropFilter: "blur(6px)",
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
              borderRadius: 16,
              maxWidth: 960,
              width: "100%",
              boxShadow: "0 25px 60px -15px rgba(0, 0, 0, 0.35)",
              maxHeight: "92vh",
              display: "flex",
              flexDirection: "column",
              overflow: "hidden",
              border: "1px solid #cbd5e1",
            }}
          >
            {/* CABEÇALHO DO MODAL */}
            <div
              style={{
                background: "linear-gradient(135deg, #1e293b 0%, #0f172a 100%)",
                color: "#ffffff",
                padding: "18px 24px",
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                borderBottom: "1px solid #334155",
              }}
            >
              <div>
                <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 4 }}>
                  <HardHat size={20} color="#f59e0b" />
                  <h3 style={{ margin: 0, fontSize: 18, fontWeight: 800, color: "#f8fafc" }}>
                    Editar Obra: {obraAtiva.nome}
                  </h3>
                  <span
                    style={{
                      fontSize: 11,
                      fontWeight: 700,
                      padding: "2px 8px",
                      borderRadius: 12,
                      background: "rgba(245, 158, 11, 0.2)",
                      color: "#fbbf24",
                      border: "1px solid rgba(245, 158, 11, 0.4)",
                    }}
                  >
                    SINAPI-MT & CPM
                  </span>
                </div>
                <span style={{ fontSize: 12, color: "#94a3b8" }}>
                  Ajuste quantitativos, percentuais executados, recalcule durações por IA e gerencie serviços técnicos
                  analíticos
                </span>
              </div>
              <button
                type="button"
                onClick={() => setModalEdicaoObraAberto(false)}
                style={{
                  background: "rgba(255, 255, 255, 0.1)",
                  border: "none",
                  color: "#ffffff",
                  cursor: "pointer",
                  borderRadius: 8,
                  padding: 6,
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                }}
              >
                <X size={20} />
              </button>
            </div>

            {/* BARRA DE AÇÕES RÁPIDAS DE ENGENHARIA */}
            <div
              style={{
                background: "#f8fafc",
                padding: "12px 24px",
                borderBottom: "1px solid #e2e8f0",
                display: "flex",
                flexWrap: "wrap",
                gap: 10,
                alignItems: "center",
                justifyContent: "space-between",
              }}
            >
              <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
                <button
                  type="button"
                  onClick={() => handleRecalcularPrazosIa(obraAtiva.id)}
                  style={{
                    display: "inline-flex",
                    alignItems: "center",
                    gap: 6,
                    padding: "6px 12px",
                    borderRadius: 8,
                    border: "1px solid #8b5cf6",
                    background: "#ede9fe",
                    color: "#6d28d9",
                    fontSize: 12,
                    fontWeight: 700,
                    cursor: "pointer",
                  }}
                >
                  <Sparkles size={14} /> Recalcular Prazos com IA
                </button>
                <button
                  type="button"
                  onClick={() => setModalImportacaoAberto(true)}
                  style={{
                    display: "inline-flex",
                    alignItems: "center",
                    gap: 6,
                    padding: "6px 12px",
                    borderRadius: 8,
                    border: "1px solid #cbd5e1",
                    background: "#ffffff",
                    color: "#334155",
                    fontSize: 12,
                    fontWeight: 600,
                    cursor: "pointer",
                  }}
                >
                  <Upload size={14} /> Importar Planilha
                </button>
                <button
                  type="button"
                  onClick={() => handleAdicionarServico()}
                  style={{
                    display: "inline-flex",
                    alignItems: "center",
                    gap: 6,
                    padding: "6px 12px",
                    borderRadius: 8,
                    border: "1px solid #cbd5e1",
                    background: "#ffffff",
                    color: "#334155",
                    fontSize: 12,
                    fontWeight: 600,
                    cursor: "pointer",
                  }}
                >
                  <Plus size={14} /> Adicionar Serviço Analítico
                </button>
              </div>

              <div style={{ fontSize: 12, color: "#64748b" }}>
                <span style={{ fontWeight: 700, color: "#0f172a" }}>
                  {(obraAtiva.servicosTecnicos || []).length} serviços
                </span>{" "}
                técnicos cadastrados
              </div>
            </div>

            {/* CORPO DO FORMULÁRIO */}
            <form
              onSubmit={handleSalvarEdicaoObra}
              style={{
                padding: "20px 24px",
                overflowY: "auto",
                display: "flex",
                flexDirection: "column",
                gap: 18,
              }}
            >
              {/* DADOS GERAIS */}
              <div style={{ display: "grid", gridTemplateColumns: "1.5fr 1fr 1fr", gap: 14 }}>
                <div>
                  <label style={{ display: "block", fontSize: 12, fontWeight: 700, color: "#334155", marginBottom: 5 }}>
                    Nome da Obra
                  </label>
                  <input
                    type="text"
                    required
                    value={formObra.nome || ""}
                    onChange={(e) => setFormObra({ ...formObra, nome: e.target.value })}
                    style={{
                      width: "100%",
                      padding: "8px 12px",
                      borderRadius: 8,
                      border: "1px solid #cbd5e1",
                      fontSize: 13,
                      background: "#ffffff",
                    }}
                  />
                </div>
                <div>
                  <label style={{ display: "block", fontSize: 12, fontWeight: 700, color: "#334155", marginBottom: 5 }}>
                    Orçamento SINAPI Total (R$)
                  </label>
                  <input
                    type="number"
                    value={formObra.custoOrcadoSinapi || ""}
                    onChange={(e) => setFormObra({ ...formObra, custoOrcadoSinapi: parseFloat(e.target.value) || 0 })}
                    style={{
                      width: "100%",
                      padding: "8px 12px",
                      borderRadius: 8,
                      border: "1px solid #cbd5e1",
                      fontSize: 13,
                      fontWeight: 700,
                    }}
                  />
                </div>
                <div>
                  <label style={{ display: "block", fontSize: 12, fontWeight: 700, color: "#334155", marginBottom: 5 }}>
                    Data de Início da Obra
                  </label>
                  <input
                    type="date"
                    value={formObra.dataInicio || ""}
                    onChange={(e) => setFormObra({ ...formObra, dataInicio: e.target.value })}
                    style={{
                      width: "100%",
                      padding: "8px 12px",
                      borderRadius: 8,
                      border: "1px solid #cbd5e1",
                      fontSize: 13,
                    }}
                  />
                </div>
              </div>

              {/* CARD DE INFORMAÇÕES DE ENGENHARIA & CPM */}
              <div
                style={{
                  background: "#f0fdf4",
                  border: "1px solid #bbf7d0",
                  borderRadius: 10,
                  padding: "12px 16px",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "space-between",
                  flexWrap: "wrap",
                  gap: 12,
                }}
              >
                <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                  <TrendingUp size={20} color="#16a34a" />
                  <div>
                    <span style={{ fontSize: 12, fontWeight: 800, color: "#166534", display: "block" }}>
                      Diagnóstico do Caminho Crítico (CPM) & Produtividade
                    </span>
                    <span style={{ fontSize: 11, color: "#15803d" }}>
                      Os serviços no caminho crítico determinam a data final da obra. Atrasos neles impactam a entrega
                      final.
                    </span>
                  </div>
                </div>
                <div style={{ display: "flex", gap: 16 }}>
                  <div>
                    <span style={{ fontSize: 10, color: "#475569", display: "block" }}>DURAÇÃO TOTAL IA</span>
                    <span style={{ fontSize: 14, fontWeight: 800, color: "#0f172a" }}>
                      {obraAtiva.duracaoEstimadaIaDias || 120} dias úteis
                    </span>
                  </div>
                  <div>
                    <span style={{ fontSize: 10, color: "#475569", display: "block" }}>CRÍTICOS</span>
                    <span style={{ fontSize: 14, fontWeight: 800, color: "#dc2626" }}>
                      {(obraAtiva.servicosTecnicos || []).filter((s) => s.caminhoCritico).length} serviços
                    </span>
                  </div>
                </div>
              </div>

              {/* TABELA DE ETAPAS CONSTRUTIVAS COM SUB-TABELA DE SERVIÇOS TÉCNICOS */}
              <div>
                <div
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                    marginBottom: 10,
                  }}
                >
                  <span style={{ fontSize: 14, fontWeight: 800, color: "#0f172a" }}>
                    Etapas Construtivas & Sub-serviços Analíticos
                  </span>
                  <span style={{ fontSize: 11, color: "#64748b" }}>
                    Clique na seta para expandir os serviços analíticos de cada etapa
                  </span>
                </div>

                <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
                  {formObra.etapas?.map((et, idx) => {
                    const servicosDaEtapa = (obraAtiva.servicosTecnicos || []).filter((s) => s.etapaNome === et.nome);
                    const estaExpandida = etapasExpandidasModal[et.nome] ?? false;

                    return (
                      <div
                        key={et.nome}
                        style={{
                          background: "#ffffff",
                          borderRadius: 10,
                          border: "1px solid #e2e8f0",
                          overflow: "hidden",
                        }}
                      >
                        {/* CABEÇALHO DA ETAPA */}
                        <div
                          style={{
                            display: "grid",
                            gridTemplateColumns: "32px 1.8fr 90px 100px 140px",
                            gap: 10,
                            alignItems: "center",
                            background: "#f8fafc",
                            padding: "10px 14px",
                            borderBottom: estaExpandida ? "1px solid #e2e8f0" : "none",
                          }}
                        >
                          <button
                            type="button"
                            onClick={() =>
                              setEtapasExpandidasModal((prev) => ({
                                ...prev,
                                [et.nome]: !estaExpandida,
                              }))
                            }
                            style={{
                              background: "none",
                              border: "none",
                              cursor: "pointer",
                              display: "flex",
                              alignItems: "center",
                              justifyContent: "center",
                              color: "#475569",
                              padding: 2,
                            }}
                            title="Expandir / Recolher serviços analíticos"
                          >
                            {estaExpandida ? <ChevronUp size={18} /> : <ChevronDown size={18} />}
                          </button>

                          <div>
                            <span style={{ fontSize: 13, fontWeight: 700, color: "#0f172a", display: "block" }}>
                              {et.nome}
                            </span>
                            <span style={{ fontSize: 11, color: "#64748b" }}>
                              {servicosDaEtapa.length} serviços técnicos vinculados
                            </span>
                          </div>

                          <div style={{ fontSize: 11, color: "#64748b" }}>
                            Peso: <strong>{et.pesoPct}%</strong>
                          </div>

                          <div>
                            <div style={{ display: "flex", alignItems: "center", gap: 4 }}>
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
                                  padding: "5px 8px",
                                  borderRadius: 6,
                                  border: "1px solid #cbd5e1",
                                  fontSize: 12,
                                  fontWeight: 700,
                                  textAlign: "center",
                                }}
                              />
                              <span style={{ fontSize: 12, fontWeight: 700, color: "#64748b" }}>%</span>
                            </div>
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
                                padding: "6px 8px",
                                borderRadius: 6,
                                border: "1px solid #cbd5e1",
                                fontSize: 12,
                                fontWeight: 600,
                                background:
                                  et.status === "concluido"
                                    ? "#dcfce7"
                                    : et.status === "em_andamento"
                                      ? "#eff6ff"
                                      : "#f1f5f9",
                                color:
                                  et.status === "concluido"
                                    ? "#166534"
                                    : et.status === "em_andamento"
                                      ? "#1d4ed8"
                                      : "#475569",
                              }}
                            >
                              <option value="concluido">✓ Concluído</option>
                              <option value="em_andamento">⏳ Em Andamento</option>
                              <option value="pendente">⏱ Pendente</option>
                            </select>
                          </div>
                        </div>

                        {/* SUB-TABELA DE SERVIÇOS TÉCNICOS QUANDO EXPANDIDA */}
                        {estaExpandida && (
                          <div style={{ padding: "10px 14px", background: "#fafafa" }}>
                            {servicosDaEtapa.length === 0 ? (
                              <div
                                style={{
                                  padding: "12px 16px",
                                  fontSize: 12,
                                  color: "#64748b",
                                  textAlign: "center",
                                  background: "#ffffff",
                                  borderRadius: 6,
                                  border: "1px dashed #cbd5e1",
                                }}
                              >
                                Nenhum serviço analítico individual cadastrado para esta etapa.{" "}
                                <button
                                  type="button"
                                  onClick={() => handleAdicionarServico(et.nome)}
                                  style={{
                                    color: "#d97706",
                                    fontWeight: 700,
                                    background: "none",
                                    border: "none",
                                    cursor: "pointer",
                                    textDecoration: "underline",
                                  }}
                                >
                                  Clique aqui para adicionar
                                </button>
                              </div>
                            ) : (
                              <div style={{ overflowX: "auto" }}>
                                <table
                                  style={{
                                    width: "100%",
                                    borderCollapse: "collapse",
                                    fontSize: 11,
                                    background: "#ffffff",
                                    borderRadius: 6,
                                    overflow: "hidden",
                                    border: "1px solid #e2e8f0",
                                  }}
                                >
                                  <thead>
                                    <tr style={{ background: "#f1f5f9", color: "#475569", textAlign: "left" }}>
                                      <th style={{ padding: "6px 10px", width: 50 }}>EAP</th>
                                      <th style={{ padding: "6px 10px", width: 80 }}>SINAPI</th>
                                      <th style={{ padding: "6px 10px" }}>Descrição do Serviço</th>
                                      <th style={{ padding: "6px 10px", width: 80, textAlign: "right" }}>Qtd / Un</th>
                                      <th style={{ padding: "6px 10px", width: 80, textAlign: "right" }}>Duração IA</th>
                                      <th style={{ padding: "6px 10px", width: 75, textAlign: "center" }}>CPM</th>
                                      <th style={{ padding: "6px 10px", width: 85, textAlign: "center" }}>Realizado</th>
                                      <th style={{ padding: "6px 10px", width: 60, textAlign: "center" }}>Ação</th>
                                    </tr>
                                  </thead>
                                  <tbody>
                                    {servicosDaEtapa.map((srv) => (
                                      <tr
                                        key={srv.id}
                                        style={{
                                          borderTop: "1px solid #f1f5f9",
                                          background: srv.caminhoCritico ? "rgba(239, 68, 68, 0.04)" : "transparent",
                                        }}
                                      >
                                        <td style={{ padding: "6px 10px", fontWeight: 700, color: "#334155" }}>
                                          {srv.itemEap}
                                        </td>
                                        <td style={{ padding: "6px 10px", fontFamily: "monospace", color: "#64748b" }}>
                                          {srv.codigoSinapi}
                                        </td>
                                        <td style={{ padding: "6px 10px", color: "#0f172a", fontWeight: 500 }}>
                                          {srv.descricao}
                                        </td>
                                        <td style={{ padding: "6px 10px", textAlign: "right", color: "#475569" }}>
                                          {srv.quantidade.toLocaleString("pt-BR")} {srv.unidade}
                                        </td>
                                        <td style={{ padding: "6px 10px", textAlign: "right", color: "#475569" }}>
                                          {srv.duracaoDias} d
                                        </td>
                                        <td style={{ padding: "6px 10px", textAlign: "center" }}>
                                          {srv.caminhoCritico ? (
                                            <span
                                              style={{
                                                fontSize: 9,
                                                fontWeight: 800,
                                                background: "#fee2e2",
                                                color: "#b91c1c",
                                                padding: "2px 5px",
                                                borderRadius: 4,
                                                border: "1px solid #fca5a5",
                                              }}
                                            >
                                              CRÍTICO
                                            </span>
                                          ) : (
                                            <span style={{ fontSize: 10, color: "#94a3b8" }}>+{srv.folgaDias}d</span>
                                          )}
                                        </td>
                                        <td style={{ padding: "6px 10px", textAlign: "center" }}>
                                          <div
                                            style={{
                                              display: "flex",
                                              alignItems: "center",
                                              justifyContent: "center",
                                              gap: 3,
                                            }}
                                          >
                                            <input
                                              type="number"
                                              min={0}
                                              max={100}
                                              value={srv.realizadoPct}
                                              onChange={(e) => {
                                                const p = Math.min(100, Math.max(0, parseFloat(e.target.value) || 0));
                                                handleAlterarPercentualServico(srv.id, p);
                                              }}
                                              style={{
                                                width: 48,
                                                padding: "2px 4px",
                                                borderRadius: 4,
                                                border: "1px solid #cbd5e1",
                                                fontSize: 11,
                                                fontWeight: 700,
                                                textAlign: "center",
                                              }}
                                            />
                                            <span style={{ fontSize: 10, color: "#64748b" }}>%</span>
                                          </div>
                                        </td>
                                        <td style={{ padding: "6px 10px", textAlign: "center" }}>
                                          <button
                                            type="button"
                                            onClick={() => handleEditarServico(srv)}
                                            style={{
                                              background: "none",
                                              border: "none",
                                              color: "#d97706",
                                              cursor: "pointer",
                                              fontSize: 11,
                                              fontWeight: 700,
                                              padding: "2px 6px",
                                            }}
                                            title="Editar serviço analítico completo"
                                          >
                                            Editar
                                          </button>
                                        </td>
                                      </tr>
                                    ))}
                                  </tbody>
                                </table>
                              </div>
                            )}

                            <div style={{ marginTop: 8, display: "flex", justifyContent: "flex-end" }}>
                              <button
                                type="button"
                                onClick={() => handleAdicionarServico(et.nome)}
                                style={{
                                  display: "inline-flex",
                                  alignItems: "center",
                                  gap: 4,
                                  fontSize: 11,
                                  fontWeight: 600,
                                  color: "#0284c7",
                                  background: "#f0f9ff",
                                  border: "1px solid #bae6fd",
                                  borderRadius: 6,
                                  padding: "4px 8px",
                                  cursor: "pointer",
                                }}
                              >
                                <Plus size={12} /> Novo Serviço em {et.nome}
                              </button>
                            </div>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* BOTÕES DE SALVAR */}
              <div
                style={{
                  display: "flex",
                  justifyContent: "flex-end",
                  gap: 12,
                  marginTop: 10,
                  borderTop: "1px solid #e2e8f0",
                  paddingTop: 16,
                }}
              >
                <button
                  type="button"
                  onClick={() => setModalEdicaoObraAberto(false)}
                  style={{
                    padding: "9px 18px",
                    borderRadius: 8,
                    border: "1px solid #cbd5e1",
                    background: "#f8fafc",
                    fontWeight: 600,
                    fontSize: 13,
                    cursor: "pointer",
                    color: "#334155",
                  }}
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  style={{
                    padding: "9px 22px",
                    borderRadius: 8,
                    border: "none",
                    background: "#d97706",
                    color: "#ffffff",
                    fontWeight: 700,
                    fontSize: 13,
                    cursor: "pointer",
                    boxShadow: "0 2px 4px rgba(217, 119, 6, 0.2)",
                  }}
                >
                  Salvar Alterações
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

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

      {/* MODAL 5: NOVA MEDIÇÃO TÉCNICA COM RETENÇÕES */}
      {modalNovaMedicaoAberto && (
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
              maxWidth: 580,
              width: "100%",
              boxShadow: "0 25px 50px -12px rgba(0, 0, 0, 0.25)",
              overflow: "hidden",
            }}
          >
            <div
              style={{
                background: "#15803d",
                color: "#ffffff",
                padding: "16px 20px",
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
              }}
            >
              <div>
                <h3 style={{ margin: 0, fontSize: 17, fontWeight: 800 }}>+ Lançar Nova Medição Técnica</h3>
                <span style={{ fontSize: 12, opacity: 0.9 }}>
                  {obraAtiva.nome} · Apuração com Retenções Técnicas e Fiscais
                </span>
              </div>
              <button
                type="button"
                onClick={() => setModalNovaMedicaoAberto(false)}
                style={{ background: "none", border: "none", color: "#ffffff", cursor: "pointer" }}
              >
                <X size={20} />
              </button>
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                const bruto = Number(formMedicao.valorBruto) || 0;
                const caucao = (bruto * (Number(formMedicao.retencaoCaucaoPct) || 5)) / 100;
                const inss = (bruto * (Number(formMedicao.retencaoInssPct) || 4.4)) / 100;
                const iss = (bruto * (Number(formMedicao.retencaoIssPct) || 1.2)) / 100;
                const liquido = bruto - caucao - inss - iss;

                const nova: MedicaoObraItem = {
                  id: `med-${Date.now()}`,
                  obraId: obraAtiva.id,
                  numero: formMedicao.numero,
                  dataMedicao: new Date().toLocaleDateString("pt-BR"),
                  etapaReferencia: formMedicao.etapaReferencia,
                  percentualAvanco: Number(formMedicao.percentualAvanco) || 10,
                  valorBruto: bruto,
                  retencaoCaucaoPct: Number(formMedicao.retencaoCaucaoPct) || 5,
                  retencaoCaucaoValor: Math.round(caucao * 100) / 100,
                  retencaoInssPct: Number(formMedicao.retencaoInssPct) || 4.4,
                  retencaoInssValor: Math.round(inss * 100) / 100,
                  retencaoIssPct: Number(formMedicao.retencaoIssPct) || 1.2,
                  retencaoIssValor: Math.round(iss * 100) / 100,
                  valorLiquidoLiberado: Math.round(liquido * 100) / 100,
                  status: "aprovada",
                  observacoes: formMedicao.observacoes,
                };

                setMedicoes([...medicoes, nova]);
                setModalNovaMedicaoAberto(false);
                exibirToast(
                  `✓ ${nova.numero} homologado com sucesso! Líquido liberado: R$ ${nova.valorLiquidoLiberado.toLocaleString("pt-BR")}`,
                );
              }}
              style={{ padding: 20, display: "flex", flexDirection: "column", gap: 14 }}
            >
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
                <div>
                  <label style={{ display: "block", fontSize: 11, fontWeight: 700, color: "#475569", marginBottom: 4 }}>
                    Número do Boletim
                  </label>
                  <input
                    type="text"
                    required
                    value={formMedicao.numero}
                    onChange={(e) => setFormMedicao({ ...formMedicao, numero: e.target.value })}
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
                  <label style={{ display: "block", fontSize: 11, fontWeight: 700, color: "#475569", marginBottom: 4 }}>
                    Avanço da Medição (%)
                  </label>
                  <input
                    type="number"
                    min={1}
                    max={100}
                    value={formMedicao.percentualAvanco}
                    onChange={(e) => setFormMedicao({ ...formMedicao, percentualAvanco: Number(e.target.value) })}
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

              <div>
                <label style={{ display: "block", fontSize: 11, fontWeight: 700, color: "#475569", marginBottom: 4 }}>
                  Etapa de Referência
                </label>
                <input
                  type="text"
                  required
                  value={formMedicao.etapaReferencia}
                  onChange={(e) => setFormMedicao({ ...formMedicao, etapaReferencia: e.target.value })}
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
                <label style={{ display: "block", fontSize: 11, fontWeight: 700, color: "#475569", marginBottom: 4 }}>
                  Valor Bruto Medido (R$)
                </label>
                <input
                  type="number"
                  required
                  min={1}
                  value={formMedicao.valorBruto}
                  onChange={(e) => setFormMedicao({ ...formMedicao, valorBruto: Number(e.target.value) })}
                  style={{
                    width: "100%",
                    padding: "8px 10px",
                    borderRadius: 6,
                    border: "1px solid #cbd5e1",
                    fontSize: 14,
                    fontWeight: 700,
                  }}
                />
              </div>

              <div
                style={{
                  display: "grid",
                  gridTemplateColumns: "1fr 1fr 1fr",
                  gap: 10,
                  background: "#f8fafc",
                  padding: 12,
                  borderRadius: 8,
                  border: "1px solid #e2e8f0",
                }}
              >
                <div>
                  <span style={{ fontSize: 11, color: "#64748b" }}>Retenção Caução (5%)</span>
                  <div style={{ fontWeight: 700, color: "#d97706", fontSize: 13 }}>
                    R${" "}
                    {(Number(formMedicao.valorBruto) * 0.05 || 0).toLocaleString("pt-BR", { minimumFractionDigits: 2 })}
                  </div>
                </div>
                <div>
                  <span style={{ fontSize: 11, color: "#64748b" }}>INSS (4.4% s/ total)</span>
                  <div style={{ fontWeight: 700, color: "#7c3aed", fontSize: 13 }}>
                    R${" "}
                    {(Number(formMedicao.valorBruto) * 0.044 || 0).toLocaleString("pt-BR", {
                      minimumFractionDigits: 2,
                    })}
                  </div>
                </div>
                <div>
                  <span style={{ fontSize: 11, color: "#64748b" }}>ISSQN Tangará (1.2%)</span>
                  <div style={{ fontWeight: 700, color: "#E0531A", fontSize: 13 }}>
                    R${" "}
                    {(Number(formMedicao.valorBruto) * 0.012 || 0).toLocaleString("pt-BR", {
                      minimumFractionDigits: 2,
                    })}
                  </div>
                </div>
              </div>

              <div>
                <label style={{ display: "block", fontSize: 11, fontWeight: 700, color: "#475569", marginBottom: 4 }}>
                  Observações do Engenheiro RT
                </label>
                <textarea
                  rows={2}
                  value={formMedicao.observacoes}
                  onChange={(e) => setFormMedicao({ ...formMedicao, observacoes: e.target.value })}
                  style={{
                    width: "100%",
                    padding: "8px 10px",
                    borderRadius: 6,
                    border: "1px solid #cbd5e1",
                    fontSize: 12,
                  }}
                />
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
                  onClick={() => setModalNovaMedicaoAberto(false)}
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
                    background: "#15803d",
                    color: "#ffffff",
                    fontWeight: 700,
                    fontSize: 13,
                    cursor: "pointer",
                  }}
                >
                  Homologar Medição
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL 6: NOVO RDO DO DIA */}
      {modalNovoRdoAberto && (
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
              maxWidth: 580,
              width: "100%",
              boxShadow: "0 25px 50px -12px rgba(0, 0, 0, 0.25)",
              overflow: "hidden",
            }}
          >
            <div
              style={{
                background: "#E0531A",
                color: "#ffffff",
                padding: "16px 20px",
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
              }}
            >
              <div>
                <h3 style={{ margin: 0, fontSize: 17, fontWeight: 800 }}>+ Novo Relatório Diário de Obra (RDO)</h3>
                <span style={{ fontSize: 12, opacity: 0.9 }}>
                  {obraAtiva.nome} · Apontamento de Canteiro e Segurança NR-18
                </span>
              </div>
              <button
                type="button"
                onClick={() => setModalNovoRdoAberto(false)}
                style={{ background: "none", border: "none", color: "#ffffff", cursor: "pointer" }}
              >
                <X size={20} />
              </button>
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                const novo: RdoObraItem = {
                  id: `rdo-${Date.now()}`,
                  obraId: obraAtiva.id,
                  data: formRdo.data,
                  climaManha: formRdo.climaManha,
                  climaTarde: formRdo.climaTarde,
                  praticabilidade: "praticavel",
                  temperaturaGraus: Number(formRdo.temperaturaGraus) || 33,
                  efetivoTotal: Number(formRdo.efetivoTotal) || 12,
                  detalheEfetivo: formRdo.detalheEfetivo,
                  equipamentosAtivos: formRdo.equipamentosAtivos,
                  ddsRealizado: formRdo.ddsRealizado,
                  temaDds: formRdo.temaDds,
                  acidentes: 0,
                  atividadesDia: formRdo.atividadesDia || "Execução de alvenaria e instalações prediais.",
                  fotosQtd: 1,
                };
                setRdos([novo, ...rdos]);
                setModalNovoRdoAberto(false);
                exibirToast(`✓ RDO do dia ${novo.data} salvo com sucesso!`);
              }}
              style={{ padding: 20, display: "flex", flexDirection: "column", gap: 14 }}
            >
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
                <div>
                  <label style={{ display: "block", fontSize: 11, fontWeight: 700, color: "#475569", marginBottom: 4 }}>
                    Data do Apontamento
                  </label>
                  <input
                    type="text"
                    required
                    value={formRdo.data}
                    onChange={(e) => setFormRdo({ ...formRdo, data: e.target.value })}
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
                  <label style={{ display: "block", fontSize: 11, fontWeight: 700, color: "#475569", marginBottom: 4 }}>
                    Temperatura (°C)
                  </label>
                  <input
                    type="number"
                    value={formRdo.temperaturaGraus}
                    onChange={(e) => setFormRdo({ ...formRdo, temperaturaGraus: Number(e.target.value) })}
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

              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
                <div>
                  <label style={{ display: "block", fontSize: 11, fontWeight: 700, color: "#475569", marginBottom: 4 }}>
                    Clima Manhã
                  </label>
                  <select
                    value={formRdo.climaManha}
                    onChange={(e) => setFormRdo({ ...formRdo, climaManha: e.target.value as any })}
                    style={{
                      width: "100%",
                      padding: "8px 10px",
                      borderRadius: 6,
                      border: "1px solid #cbd5e1",
                      fontSize: 13,
                    }}
                  >
                    <option value="ensolarado">Ensolarado / Bom</option>
                    <option value="nublado">Nublado</option>
                    <option value="chuva_fraca">Chuva Fraca</option>
                    <option value="chuva_forte">Chuva Forte / Impeditiva</option>
                  </select>
                </div>
                <div>
                  <label style={{ display: "block", fontSize: 11, fontWeight: 700, color: "#475569", marginBottom: 4 }}>
                    Clima Tarde
                  </label>
                  <select
                    value={formRdo.climaTarde}
                    onChange={(e) => setFormRdo({ ...formRdo, climaTarde: e.target.value as any })}
                    style={{
                      width: "100%",
                      padding: "8px 10px",
                      borderRadius: 6,
                      border: "1px solid #cbd5e1",
                      fontSize: 13,
                    }}
                  >
                    <option value="ensolarado">Ensolarado / Bom</option>
                    <option value="nublado">Nublado</option>
                    <option value="chuva_fraca">Chuva Fraca</option>
                    <option value="chuva_forte">Chuva Forte / Impeditiva</option>
                  </select>
                </div>
              </div>

              <div>
                <label style={{ display: "block", fontSize: 11, fontWeight: 700, color: "#475569", marginBottom: 4 }}>
                  Efetivo em Campo ({formRdo.efetivoTotal} prof.)
                </label>
                <input
                  type="text"
                  value={formRdo.detalheEfetivo}
                  onChange={(e) => setFormRdo({ ...formRdo, detalheEfetivo: e.target.value })}
                  style={{
                    width: "100%",
                    padding: "8px 10px",
                    borderRadius: 6,
                    border: "1px solid #cbd5e1",
                    fontSize: 12,
                  }}
                />
              </div>

              <div>
                <label style={{ display: "block", fontSize: 11, fontWeight: 700, color: "#475569", marginBottom: 4 }}>
                  Tema do DDS (Diálogo Diário de Segurança)
                </label>
                <input
                  type="text"
                  value={formRdo.temaDds}
                  onChange={(e) => setFormRdo({ ...formRdo, temaDds: e.target.value })}
                  style={{
                    width: "100%",
                    padding: "8px 10px",
                    borderRadius: 6,
                    border: "1px solid #cbd5e1",
                    fontSize: 12,
                  }}
                />
              </div>

              <div>
                <label style={{ display: "block", fontSize: 11, fontWeight: 700, color: "#475569", marginBottom: 4 }}>
                  Atividades Realizadas no Dia
                </label>
                <textarea
                  rows={3}
                  required
                  placeholder="Descreva as tarefas e frentes avançadas no dia..."
                  value={formRdo.atividadesDia}
                  onChange={(e) => setFormRdo({ ...formRdo, atividadesDia: e.target.value })}
                  style={{
                    width: "100%",
                    padding: "8px 10px",
                    borderRadius: 6,
                    border: "1px solid #cbd5e1",
                    fontSize: 12,
                  }}
                />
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
                  onClick={() => setModalNovoRdoAberto(false)}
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
                    background: "#E0531A",
                    color: "#ffffff",
                    fontWeight: 700,
                    fontSize: 13,
                    cursor: "pointer",
                  }}
                >
                  Salvar RDO
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* MODAL 7: GERADOR DE OBRA COMPLETA VIA IA */}
      <ModalGeradorIaObra
        aberto={modalGeradorIaAberto}
        onFechar={() => setModalGeradorIaAberto(false)}
        onGerar={handleGerarComIa}
      />

      {/* ========================================================================= */}
      {/* MODAL 8: IMPORTADOR DE PLANILHAS ORÇAMENTÁRIAS / TABELAS */}
      <ModalImportacaoPlanilha
        aberto={modalImportacaoAberto}
        obraAtiva={obraAtiva}
        onFechar={() => setModalImportacaoAberto(false)}
        onConfirmarImportacao={handleConfirmarImportacao}
      />

      {/* ========================================================================= */}
      {/* MODAL 9: EDIÇÃO DE SERVIÇO TÉCNICO ANALÍTICO */}
      {servicoEmEdicao && (
        <ModalEdicaoServicoTecnico
          aberto={modalEdicaoServicoAberto}
          servico={servicoEmEdicao}
          etapasDisponiveis={(obraAtiva.etapas || []).map((e: EtapaObra) => e.nome)}
          onFechar={() => {
            setModalEdicaoServicoAberto(false);
            setServicoEmEdicao(null);
          }}
          onSalvar={handleSalvarServicoTecnico}
        />
      )}
    </div>
  );
}
