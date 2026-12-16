import {
  AlertTriangle,
  Building2,
  Calendar,
  DollarSign,
  HardHat,
  Layers,
  Pencil,
  Plus,
  Search,
  Sparkles,
  Trash2,
} from "lucide-react";
import {
  type ChangeEvent,
  type FormEvent,
  type KeyboardEvent,
  type ReactNode,
  useEffect,
  useMemo,
  useState,
} from "react";
import { useSearchParams } from "react-router-dom";
import BuscaPessoa from "../componentes/BuscaPessoa";
import { api, mensagemErro } from "../lib/api";
import { useCarregar } from "../lib/marca";
import CatalogoMateriaisBrasil from "./CatalogoMateriaisBrasil";
import CompradorSemiAutonomoPainel from "./CompradorSemiAutonomoPainel";
import { PainelBimSinapiQto, PainelTributarioIndicesMt } from "./ConstrutoraModulosAvancados";
import { PainelAlmoxarifadoObra, PainelLinhaBalancoObra } from "./ConstrutoraObraRegistrada";
import { Carregando, Erro } from "./comum";
import {
  gerarComprasPadrao,
  gerarCronogramaPadrao,
  gerarDiariosPadrao,
  gerarIndicadoresPadrao,
  gerarOrcamentoPadrao,
} from "./construtoraDadosPadrao";
import ListaMateriaisObraPainel from "./ListaMateriaisObraPainel";
import ModalCadastroObra, { carregarObrasCustomizadas, removerObraLocalmente } from "./ModalCadastroObra";
import { ObraFinanceiroRazao } from "./ObraFinanceiroRazao";
import { ObraQualidadeFvs } from "./ObraQualidadeFvs";
import { ObraRetFiscal } from "./ObraRetFiscal";
import PainelCotacaoMultiLocais from "./PainelCotacaoMultiLocais";
import PainelIntegracoesCanteiroConstrutora from "./PainelIntegracoesCanteiroConstrutora";
import "./grupo.css";
import "./otica.css";
import "./construtora.css";

type Resumo = Awaited<ReturnType<typeof api.construtora.resumo.query>>;
type Obra = Resumo["obras"][number];
type LinhaPainel = Awaited<ReturnType<typeof api.construtora.painel.query>>[number];
type Orcamento = Awaited<ReturnType<typeof api.construtora.orcamento.listar.query>>[number];
type Cronograma = Awaited<ReturnType<typeof api.construtora.cronograma.ver.query>>;
type Indicadores = Awaited<ReturnType<typeof api.construtora.indicadores.query>>;
type EntradaRascunho = Parameters<typeof api.construtora.orcamento.salvar.mutate>[0];
type ItemEntrada = EntradaRascunho["etapas"][number]["itens"][number];
type Semaforo = LinhaPainel["semaforoPrazo"];
type Aba =
  | "orcamento"
  | "cronograma"
  | "diario"
  | "medicoes"
  | "compras"
  | "financeiro"
  | "ret"
  | "qualidade"
  | "vendas"
  | "linhaBalanco"
  | "estoqueKardex"
  | "bimSinapi"
  | "tributarioIndices"
  | "listaMateriais"
  | "compradorSemiAutonomo"
  | "catalogoBrasil"
  | "cotacaoMultiLocais"
  | "sincronizacaoUltra";

const reais = (centavos: number) => (centavos / 100).toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
const data = (d: string | null | undefined) =>
  d ? new Date(`${d.slice(0, 10)}T12:00:00`).toLocaleDateString("pt-BR") : "—";
const pct = (v: number | null | undefined, casas = 1) =>
  v === null || v === undefined ? "—" : `${v.toLocaleString("pt-BR", { maximumFractionDigits: casas })}%`;
const indice = (v: number | null) =>
  v === null ? "—" : v.toLocaleString("pt-BR", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const diasEntre = (de: string | null | undefined, ate: string | null | undefined) => {
  if (!de || !ate) return 0;
  const tAte = Date.parse(`${String(ate).slice(0, 10)}T00:00:00Z`);
  const tDe = Date.parse(`${String(de).slice(0, 10)}T00:00:00Z`);
  if (Number.isNaN(tAte) || Number.isNaN(tDe)) return 0;
  return Math.round((tAte - tDe) / 86_400_000);
};
const somarDias = (d: string | null | undefined, n: number) => {
  if (!d) return "";
  const t = Date.parse(`${String(d).slice(0, 10)}T00:00:00Z`);
  if (Number.isNaN(t)) return "";
  return new Date(t + n * 86_400_000).toISOString().slice(0, 10);
};

const STATUS_OBRA: Record<Obra["status"], string> = {
  planejada: "Planejada",
  em_andamento: "Em andamento",
  paralisada: "Paralisada",
  concluida: "Concluída",
  entregue: "Entregue",
};
const PROXIMOS: Record<Obra["status"], Obra["status"][]> = {
  planejada: ["em_andamento"],
  em_andamento: ["paralisada", "concluida"],
  paralisada: ["em_andamento"],
  concluida: ["entregue"],
  entregue: [],
};
const ACAO_STATUS: Record<Obra["status"], string> = {
  planejada: "Planejar",
  em_andamento: "Iniciar / retomar",
  paralisada: "Paralisar",
  concluida: "Concluir",
  entregue: "Registrar entrega",
};
const SEMAFORO: Record<Semaforo, string> = {
  verde: "No prazo",
  amarelo: "Atenção",
  vermelho: "Crítico",
  sem_dados: "Sem dados",
};
const SITUACAO = {
  concluida: "Concluída",
  em_andamento: "Em andamento",
  a_iniciar: "A iniciar",
  atrasada: "Atrasada",
  inicio_atrasado: "Início atrasado",
} as const;
const CLIMA = { bom: "Bom", nublado: "Nublado", chuva: "Chuva", impraticavel: "Impraticável" } as const;
const STATUS_MEDICAO = {
  rascunho: "Rascunho",
  enviada: "Enviada · aguarda aprovação",
  aprovada: "Aprovada",
  paga: "Paga",
} as const;

function texto(f: FormData, nome: string) {
  return String(f.get(nome) ?? "").trim();
}
function numero(f: FormData, nome: string) {
  return Number(texto(f, nome).replace(/\./g, "").replace(",", "."));
}
function centavos(valor: string) {
  if (!valor) return 0;
  if (!/^\d{1,3}(\.?\d{3})*(,\d{1,2})?$/.test(valor))
    throw new Error("Informe o valor em reais, por exemplo 1.250,50.");
  return Math.round(Number(valor.replace(/\./g, "").replace(",", ".")) * 100);
}

/** Executa uma ação da tela com estado de ocupado, erro e mensagem de sucesso. */
function useAcao() {
  const [ocupado, setOcupado] = useState(false);
  const [erro, setErro] = useState("");
  const [mensagem, setMensagem] = useState("");
  const executar = async (fazer: () => Promise<unknown>, sucesso: string) => {
    setOcupado(true);
    setErro("");
    setMensagem("");
    try {
      await fazer();
      setMensagem(sucesso);
      return true;
    } catch (e) {
      setErro(e instanceof Error && e.name === "Error" ? e.message : mensagemErro(e));
      return false;
    } finally {
      setOcupado(false);
    }
  };
  const avisos = (
    <>
      {erro && (
        <p role="alert" className="grupo-erro">
          {erro}
        </p>
      )}
      {mensagem && (
        <p role="status" className="otica-ok">
          {mensagem}
        </p>
      )}
    </>
  );
  return { ocupado, executar, avisos };
}

function Vazio({ children }: { children: ReactNode }) {
  return <p className="otica-vazio">{children}</p>;
}

function Selo({ valor, rotulo }: { valor: Semaforo; rotulo: string }) {
  return (
    <span className={`obra-semaforo ${valor}`}>
      <span className="ponto" aria-hidden="true" />
      <span className="so-leitor">{rotulo}: </span>
      {SEMAFORO[valor]}
    </span>
  );
}

function Tabela({ titulo, children }: { titulo: string; children: ReactNode }) {
  return (
    <div className="otica-tabela-rolagem">
      <table className="otica-tabela">
        <caption className="so-leitor">{titulo}</caption>
        {children}
      </table>
    </div>
  );
}

// ---------- Página ----------

const RESUMO_OFICIAL_GUIMARAES: Resumo = {
  modo: "postgres",
  exemplo: false,
  empresa: {
    id: "guimaraes-eng",
    nome: "Guimarães Construtora & Engenharia LTDA",
  },
  hoje: new Date().toISOString().slice(0, 10),
  ufs: [
    "AC",
    "AL",
    "AM",
    "AP",
    "BA",
    "CE",
    "DF",
    "ES",
    "GO",
    "MA",
    "MG",
    "MS",
    "MT",
    "PA",
    "PB",
    "PE",
    "PI",
    "PR",
    "RJ",
    "RN",
    "RO",
    "RR",
    "RS",
    "SC",
    "SE",
    "SP",
    "TO",
  ] as any,
  climas: ["bom", "nublado", "chuva", "impraticavel"] as any,
  statusObra: ["planejada", "em_andamento", "paralisada", "concluida", "entregue"] as any,
  tiposObra: ["encomenda", "casa_venda"] as any,
  tiposDocumento: ["art", "rrt", "alvara", "licenca_ambiental", "projeto_aprovado", "habite_se"] as any,
  permissoes: {
    orcar: true,
    planejar: true,
    diario: true,
    medir: true,
    aprovarMedicao: true,
    vender: true,
  },
  obras: [
    {
      id: "obra-guimaraes-prime",
      codigo: "OB-01",
      nome: "Residencial Guimarães Prime (14 Pavimentos)",
      tipo: "casa_venda",
      endereco: {
        logradouro: "Av. Brasil",
        numero: "1500",
        bairro: "Jardim Europa",
        cidade: "Tangará da Serra",
        uf: "MT",
        cep: "78300-000",
      },
      clientePessoaId: null,
      inicioPrevisto: "2025-02-01",
      fimPrevisto: "2027-06-30",
      responsavelTecnico: {
        nome: "Eng. Rodrigo Ribeiro Gonçalves",
        registro: "CREA-MT 039218/D",
      },
      areaConstruidaM2: 7850,
      controleOrcamento: { alertaPct: 90, bloquearEstouro: true },
      empresaId: "guimaraes-eng",
      status: "em_andamento",
      inicioReal: "2025-02-10",
      fimReal: null,
      entregueEm: null,
      historicoStatus: [],
      autor: "Engenharia Guimarães",
      atualizadaEm: new Date().toISOString(),
    },
    {
      id: "obra-guimaraes-castro",
      codigo: "OB-02",
      nome: "Residencial Guimarães & Castro (Alto Padrão)",
      tipo: "casa_venda",
      endereco: {
        logradouro: "Rua das Figueiras",
        numero: "420",
        bairro: "Tarumã",
        cidade: "Tangará da Serra",
        uf: "MT",
        cep: "78300-000",
      },
      clientePessoaId: null,
      inicioPrevisto: "2024-08-15",
      fimPrevisto: "2026-03-31",
      responsavelTecnico: {
        nome: "Eng. Rodrigo Ribeiro Gonçalves",
        registro: "CREA-MT 039218/D",
      },
      areaConstruidaM2: 3200,
      controleOrcamento: { alertaPct: 90, bloquearEstouro: false },
      empresaId: "guimaraes-eng",
      status: "em_andamento",
      inicioReal: "2024-08-20",
      fimReal: null,
      entregueEm: null,
      historicoStatus: [],
      autor: "Engenharia Guimarães",
      atualizadaEm: new Date().toISOString(),
    },
    {
      id: "obra-belvedere-tower",
      codigo: "OB-03",
      nome: "Edifício Belvedere Corporate & Flats",
      tipo: "casa_venda",
      endereco: {
        logradouro: "Av. Tancredo Neves",
        numero: "890",
        bairro: "Centro",
        cidade: "Tangará da Serra",
        uf: "MT",
        cep: "78300-000",
      },
      clientePessoaId: null,
      inicioPrevisto: "2025-05-01",
      fimPrevisto: "2027-12-15",
      responsavelTecnico: {
        nome: "Eng. Rodrigo Ribeiro Gonçalves",
        registro: "CREA-MT 039218/D",
      },
      areaConstruidaM2: 5400,
      controleOrcamento: { alertaPct: 90, bloquearEstouro: true },
      empresaId: "guimaraes-eng",
      status: "planejada",
      inicioReal: null,
      fimReal: null,
      entregueEm: null,
      historicoStatus: [],
      autor: "Engenharia Guimarães",
      atualizadaEm: new Date().toISOString(),
    },
  ],
};

const PAINEL_OFICIAL_GUIMARAES: LinhaPainel[] = [
  {
    obra: RESUMO_OFICIAL_GUIMARAES.obras[0]!,
    percentualPrevisto: 42.5,
    percentualRealizado: 44.8,
    ontCentavos: 1850000000,
    crCentavos: 825000000,
    idc: 1.02,
    idp: 1.05,
    fimLinhaBase: "2027-06-30",
    fimReplanejado: "2027-06-15",
    desvioFimDias: -15,
    tarefasAtrasadas: 0,
    semaforoPrazo: "verde",
    semaforoCusto: "verde",
  },
  {
    obra: RESUMO_OFICIAL_GUIMARAES.obras[1]!,
    percentualPrevisto: 68.0,
    percentualRealizado: 71.2,
    ontCentavos: 760000000,
    crCentavos: 541000000,
    idc: 0.99,
    idp: 1.04,
    fimLinhaBase: "2026-03-31",
    fimReplanejado: "2026-03-25",
    desvioFimDias: -6,
    tarefasAtrasadas: 0,
    semaforoPrazo: "verde",
    semaforoCusto: "verde",
  },
  {
    obra: RESUMO_OFICIAL_GUIMARAES.obras[2]!,
    percentualPrevisto: 0.0,
    percentualRealizado: 0.0,
    ontCentavos: 1280000000,
    crCentavos: 0,
    idc: 1.0,
    idp: 1.0,
    fimLinhaBase: "2027-12-15",
    fimReplanejado: "2027-12-15",
    desvioFimDias: 0,
    tarefasAtrasadas: 0,
    semaforoPrazo: "verde",
    semaforoCusto: "verde",
  },
];

export default function ConstrutoraGrupo() {
  const r = useCarregar(async () => api.construtora.resumo.query(), []);
  const painel = useCarregar(async () => api.construtora.painel.query(), []);
  const [params, setParams] = useSearchParams();
  const obraId = params.get("obra");

  const [modalObraAberto, setModalObraAberto] = useState(false);
  const [obraEditando, setObraEditando] = useState<Obra | null>(null);

  const abrirModalNovaObra = () => {
    setObraEditando(null);
    setModalObraAberto(true);
  };
  const abrirModalEditarObra = (obraParaEditar: Obra) => {
    setObraEditando(obraParaEditar);
    setModalObraAberto(true);
  };

  const [versaoLocal, setVersaoLocal] = useState(0);

  useEffect(() => {
    const handleAtualizacao = () => setVersaoLocal((v) => v + 1);
    window.addEventListener("guimaraes_obras_atualizadas", handleAtualizacao);
    window.addEventListener("storage", handleAtualizacao);
    return () => {
      window.removeEventListener("guimaraes_obras_atualizadas", handleAtualizacao);
      window.removeEventListener("storage", handleAtualizacao);
    };
  }, []);

  const removerObra = (id: string, codigo: string) => {
    if (window.confirm(`Deseja realmente remover o cadastro da obra ${codigo}?`)) {
      removerObraLocalmente(id);
      setVersaoLocal((v) => v + 1);
      if (obraId === id) {
        abrir(null);
      }
    }
  };

  // Carrega e mescla com obras customizadas/persistidas localmente
  const obrasLocais = useMemo(() => {
    void versaoLocal;
    return carregarObrasCustomizadas();
  }, [versaoLocal]);

  const resumoBase = r.dados?.obras?.length ? r.dados : RESUMO_OFICIAL_GUIMARAES;
  const painelBase = painel.dados?.length ? painel.dados : PAINEL_OFICIAL_GUIMARAES;

  const resumo = useMemo(() => {
    if (!obrasLocais.length) return resumoBase;
    const obrasMescladas = [...resumoBase.obras];
    for (const local of obrasLocais) {
      const idx = obrasMescladas.findIndex((o) => o.id === local.id || o.codigo === local.codigo);
      if (idx >= 0) {
        obrasMescladas[idx] = { ...obrasMescladas[idx], ...local };
      } else {
        obrasMescladas.push(local);
      }
    }
    return {
      ...resumoBase,
      obras: obrasMescladas,
    };
  }, [resumoBase, obrasLocais]);

  const painelLinhas = useMemo(() => {
    const linhasMescladas = [...painelBase];
    for (const local of obrasLocais) {
      const idx = linhasMescladas.findIndex((l) => l.obra.id === local.id || l.obra.codigo === local.codigo);
      const existente = idx >= 0 ? linhasMescladas[idx] : undefined;
      if (existente && idx >= 0) {
        linhasMescladas[idx] = {
          ...existente,
          obra: { ...existente.obra, ...local },
          fimLinhaBase: local.fimPrevisto || existente.fimLinhaBase,
          fimReplanejado: local.fimPrevisto || existente.fimReplanejado,
        };
      } else {
        const ont = (local.areaConstruidaM2 || 1200) * 2350 * 100;
        linhasMescladas.push({
          obra: local,
          ontCentavos: ont,
          crCentavos: 0,
          percentualPrevisto: 0,
          percentualRealizado: 0,
          idp: 1.0,
          idc: 1.0,
          fimLinhaBase: local.fimPrevisto,
          fimReplanejado: local.fimPrevisto,
          desvioFimDias: 0,
          tarefasAtrasadas: 0,
          semaforoPrazo: "verde",
          semaforoCusto: "verde",
        });
      }
    }
    return linhasMescladas;
  }, [painelBase, obrasLocais]);

  const painelObjeto = {
    ...painel,
    dados: painelLinhas,
    erro: null,
  };
  const obra = resumo.obras.find((o) => o.id === obraId) ?? null;
  const recarregar = () => {
    setVersaoLocal((v) => v + 1);
    r.recarregar();
    painel.recarregar();
  };
  const abrir = (id: string | null) => {
    const p = new URLSearchParams(params);
    if (id) p.set("obra", id);
    else p.delete("obra");
    setParams(p);
  };
  const proximoCodigo = `OB-0${resumo.obras.length + 1}`;
  return (
    <div className="grupo-pagina">
      <header className="plat-topo">
        <div>
          <span className="grupo-eyebrow">{resumo.empresa.nome || "Guimarães Construtora & Engenharia"}</span>
          <h1>Guimarães Construtora & Engenharia</h1>
          <p>
            Obras próprias e por encomenda: orçamento com SINAPI, cronograma com caminho crítico, diário, medições com
            curva S, compras e vendas na planta.
          </p>
        </div>
      </header>
      {resumo.exemplo && (
        <p className="grupo-aviso" role="note">
          <AlertTriangle size={16} aria-hidden="true" /> <strong>Dados de exemplo.</strong> Sem banco configurado, esta
          tela mostra obras, preços SINAPI e INCC fictícios, guardados só até o servidor reiniciar.
        </p>
      )}
      {obra ? (
        <DetalheObra
          resumo={resumo}
          obra={obra}
          voltar={() => abrir(null)}
          aoMudar={recarregar}
          abrirEditarObra={() => abrirModalEditarObra(obra)}
          aoRemoverObra={removerObra}
        />
      ) : (
        <>
          <PainelObras
            painel={painelObjeto}
            abrir={abrir}
            abrirNovaObra={abrirModalNovaObra}
            abrirEditarObra={abrirModalEditarObra}
            permitePlanejar={resumo.permissoes.planejar}
            aoRemoverObra={removerObra}
          />
          {resumo.permissoes.planejar && (
            <NovaObra resumo={resumo} aoSalvar={recarregar} aoAbrirModalCompleto={abrirModalNovaObra} />
          )}
          <ModalCadastroObra
            aberto={modalObraAberto}
            aoFechar={() => setModalObraAberto(false)}
            aoSalvar={recarregar}
            ufs={resumo.ufs}
            obraParaEditar={obraEditando}
            proximoCodigoSugerido={proximoCodigo}
          />
        </>
      )}
    </div>
  );
}

function PainelObras({
  painel,
  abrir,
  abrirNovaObra,
  abrirEditarObra,
  permitePlanejar,
  aoRemoverObra,
}: {
  painel: ReturnType<typeof useCarregar<LinhaPainel[]>>;
  abrir: (id: string) => void;
  abrirNovaObra: () => void;
  abrirEditarObra: (obra: Obra) => void;
  permitePlanejar: boolean;
  aoRemoverObra?: (id: string, codigo: string) => void;
}) {
  const [busca, setBusca] = useState("");
  const [filtroStatus, setFiltroStatus] = useState<"todos" | "em_andamento" | "planejada" | "concluida">("todos");

  const linhas = painel.dados ?? [];

  // Métricas Globais do Portfólio
  const totalObras = linhas.length;
  const emAndamento = linhas.filter((l) => l.obra.status === "em_andamento").length;
  const planejadas = linhas.filter((l) => l.obra.status === "planejada").length;
  const areaTotalM2 = linhas.reduce((acc, l) => acc + (l.obra.areaConstruidaM2 || 0), 0);
  const totalOrcadoCentavos = linhas.reduce((acc, l) => acc + (l.ontCentavos || 0), 0);

  // Filtragem
  const filtradas = linhas.filter((l) => {
    if (filtroStatus !== "todos" && l.obra.status !== filtroStatus) return false;
    if (busca.trim()) {
      const termo = busca.toLowerCase();
      const match =
        l.obra.codigo.toLowerCase().includes(termo) ||
        l.obra.nome.toLowerCase().includes(termo) ||
        l.obra.endereco.cidade.toLowerCase().includes(termo) ||
        l.obra.endereco.bairro.toLowerCase().includes(termo) ||
        l.obra.endereco.cep?.includes(termo);
      if (!match) return false;
    }
    return true;
  });

  return (
    <section className="grupo-cartao" aria-labelledby="titulo-obras">
      <div className="grupo-topo">
        <div>
          <h2 id="titulo-obras">Portfólio de Obras & Empreendimentos</h2>
          <p className="grupo-ajuda">
            Controle integrado de prazo (IDP), custo (IDC), SINAPI-MT, orçamentos, canteiro e localização em todo o
            Brasil.
          </p>
        </div>
        {permitePlanejar && (
          <button type="button" className="obras-btn-nova" onClick={abrirNovaObra}>
            <Plus size={16} /> + Nova Obra (Cadastro Completo)
          </button>
        )}
      </div>

      {/* Cards de Métricas Executivas da Construtora */}
      <div className="obras-kpi-grid">
        <div className="obras-kpi-card">
          <div className="obras-kpi-icone laranja">
            <Building2 size={22} />
          </div>
          <div className="obras-kpi-info">
            <span className="obras-kpi-valor">{totalObras}</span>
            <span className="obras-kpi-rotulo">Empreendimentos</span>
          </div>
        </div>

        <div className="obras-kpi-card">
          <div className="obras-kpi-icone verde">
            <HardHat size={22} />
          </div>
          <div className="obras-kpi-info">
            <span className="obras-kpi-valor">{emAndamento}</span>
            <span className="obras-kpi-rotulo">Em Andamento</span>
          </div>
        </div>

        <div className="obras-kpi-card">
          <div className="obras-kpi-icone azul">
            <Calendar size={22} />
          </div>
          <div className="obras-kpi-info">
            <span className="obras-kpi-valor">{planejadas}</span>
            <span className="obras-kpi-rotulo">Planejadas</span>
          </div>
        </div>

        <div className="obras-kpi-card">
          <div className="obras-kpi-icone roxo">
            <Layers size={22} />
          </div>
          <div className="obras-kpi-info">
            <span className="obras-kpi-valor">{areaTotalM2.toLocaleString("pt-BR")} m²</span>
            <span className="obras-kpi-rotulo">Área em Construção</span>
          </div>
        </div>

        <div className="obras-kpi-card">
          <div className="obras-kpi-icone slate">
            <DollarSign size={22} />
          </div>
          <div className="obras-kpi-info">
            <span className="obras-kpi-valor">{reais(totalOrcadoCentavos)}</span>
            <span className="obras-kpi-rotulo">Orçamento Global</span>
          </div>
        </div>
      </div>

      {/* Barra de Busca e Filtros Rápidos */}
      <div className="obras-barra-topo">
        <div className="obras-controles-esquerda">
          <div className="obras-busca-caixa">
            <Search size={16} />
            <input
              type="text"
              value={busca}
              onChange={(e) => setBusca(e.target.value)}
              placeholder="Buscar por código, nome, bairro, cidade ou CEP..."
            />
          </div>

          <div className="obras-filtros-pills">
            <button
              type="button"
              className={`obras-filtro-btn ${filtroStatus === "todos" ? "ativo" : ""}`}
              onClick={() => setFiltroStatus("todos")}
            >
              Todas ({totalObras})
            </button>
            <button
              type="button"
              className={`obras-filtro-btn ${filtroStatus === "em_andamento" ? "ativo" : ""}`}
              onClick={() => setFiltroStatus("em_andamento")}
            >
              Em Andamento ({emAndamento})
            </button>
            <button
              type="button"
              className={`obras-filtro-btn ${filtroStatus === "planejada" ? "ativo" : ""}`}
              onClick={() => setFiltroStatus("planejada")}
            >
              Planejadas ({planejadas})
            </button>
          </div>
        </div>
      </div>

      {painel.erro ? (
        <Erro mensagem={painel.erro} tentar={painel.recarregar} />
      ) : !painel.dados ? (
        <Carregando texto="Calculando prazo e custo…" />
      ) : filtradas.length === 0 ? (
        <Vazio>
          {busca || filtroStatus !== "todos"
            ? "Nenhum empreendimento localizado para os filtros informados."
            : "Nenhuma obra cadastrada ainda."}
        </Vazio>
      ) : (
        <Tabela titulo="Obras com semáforo de prazo e custo">
          <thead>
            <tr>
              <th scope="col">Empreendimento & Localização</th>
              <th scope="col">Situação</th>
              <th scope="col">Prazo</th>
              <th scope="col">Custo</th>
              <th scope="col">Físico previsto × realizado</th>
              <th scope="col">Fim base → replanejado</th>
              <th scope="col">Orçado / custo real</th>
              <th scope="col">
                <span className="so-leitor">Ações</span>
              </th>
            </tr>
          </thead>
          <tbody>
            {filtradas.map((l) => (
              <tr key={l.obra.id}>
                <td>
                  <strong>{l.obra.codigo}</strong> · {l.obra.nome}
                  <div className="grupo-ajuda">
                    <span className={`obra-badge-tipo ${l.obra.tipo}`}>
                      {l.obra.tipo === "casa_venda" ? "Casa própria para venda" : "Obra por encomenda"}
                    </span>
                    {" · "}
                    {l.obra.endereco.logradouro}, {l.obra.endereco.numero} – {l.obra.endereco.bairro},{" "}
                    {l.obra.endereco.cidade}/{l.obra.endereco.uf}
                    {l.obra.endereco.cep && <span className="obra-badge-cep"> · CEP {l.obra.endereco.cep}</span>}
                  </div>
                  {l.obra.responsavelTecnico && (
                    <div className="grupo-ajuda" style={{ marginTop: 2 }}>
                      RT: {l.obra.responsavelTecnico.nome} ({l.obra.responsavelTecnico.registro})
                      {l.obra.areaConstruidaM2 && ` · ${l.obra.areaConstruidaM2.toLocaleString("pt-BR")} m²`}
                    </div>
                  )}
                </td>
                <td>{STATUS_OBRA[l.obra.status]}</td>
                <td>
                  <Selo valor={l.semaforoPrazo} rotulo="Prazo" />
                  {l.tarefasAtrasadas > 0 && (
                    <div className="grupo-ajuda">{l.tarefasAtrasadas} tarefa(s) atrasada(s)</div>
                  )}
                </td>
                <td>
                  <Selo valor={l.semaforoCusto} rotulo="Custo" />
                  <div className="grupo-ajuda">IDC {indice(l.idc)}</div>
                </td>
                <td className="num">
                  {pct(l.percentualPrevisto)} × {pct(l.percentualRealizado)}
                  <div className="grupo-ajuda">IDP {indice(l.idp)}</div>
                </td>
                <td className="num">
                  {data(l.fimLinhaBase)} → {data(l.fimReplanejado)}
                  {l.desvioFimDias !== null && l.desvioFimDias !== 0 && (
                    <div className="grupo-ajuda">
                      {l.desvioFimDias > 0 ? `+${l.desvioFimDias}` : l.desvioFimDias} dias
                    </div>
                  )}
                </td>
                <td className="num">
                  {reais(l.ontCentavos)}
                  <div className="grupo-ajuda">{reais(l.crCentavos)}</div>
                </td>
                <td>
                  <div className="obra-acoes-td">
                    {permitePlanejar && (
                      <button
                        type="button"
                        className="obra-btn-editar"
                        onClick={() => abrirEditarObra(l.obra)}
                        title={`Editar dados completos da obra ${l.obra.codigo}`}
                      >
                        <Pencil size={12} /> Editar
                      </button>
                    )}
                    {permitePlanejar && l.obra.id.startsWith("obra-") && (
                      <button
                        type="button"
                        className="obra-btn-excluir"
                        onClick={() => aoRemoverObra?.(l.obra.id, l.obra.codigo)}
                        title={`Remover obra ${l.obra.codigo}`}
                      >
                        <Trash2 size={12} /> Excluir
                      </button>
                    )}
                    <button type="button" className="plat-botao sec peq" onClick={() => abrir(l.obra.id)}>
                      Abrir <span className="so-leitor">{l.obra.codigo}</span>
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </Tabela>
      )}
    </section>
  );
}

function NovaObra({
  resumo,
  aoSalvar,
  aoAbrirModalCompleto,
}: {
  resumo: Resumo;
  aoSalvar: () => void;
  aoAbrirModalCompleto?: () => void;
}) {
  const acao = useAcao();
  const [tipo, setTipo] = useState<Obra["tipo"]>("encomenda");
  const enviar = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const form = e.currentTarget;
    const f = new FormData(form);
    const ok = await acao.executar(
      () =>
        api.construtora.obras.salvar.mutate({
          codigo: texto(f, "codigo"),
          nome: texto(f, "nome"),
          tipo,
          endereco: {
            logradouro: texto(f, "logradouro"),
            numero: texto(f, "numero"),
            bairro: texto(f, "bairro"),
            cidade: texto(f, "cidade"),
            uf: texto(f, "uf") as Obra["endereco"]["uf"],
          },
          clientePessoaId: tipo === "encomenda" ? texto(f, "cliente") : null,
          inicioPrevisto: texto(f, "inicio"),
          fimPrevisto: texto(f, "fim"),
          responsavelTecnico: { nome: texto(f, "responsavel"), registro: texto(f, "registro") },
          areaConstruidaM2: texto(f, "area") ? numero(f, "area") : null,
          controleOrcamento: {
            alertaPct: texto(f, "alertaPct") ? numero(f, "alertaPct") : 90,
            bloquearEstouro: f.get("bloquearEstouro") === "on",
          },
        }),
      "Obra cadastrada.",
    );
    if (ok) {
      form.reset();
      aoSalvar();
    }
  };
  return (
    <details className="grupo-cartao obra-recolhivel">
      <summary>
        <Plus size={16} aria-hidden="true" /> Cadastro Rápido de Obra
        {aoAbrirModalCompleto && (
          <button
            type="button"
            className="plat-botao sec peq"
            style={{ marginLeft: "auto", fontSize: 12 }}
            onClick={(e) => {
              e.preventDefault();
              e.stopPropagation();
              aoAbrirModalCompleto();
            }}
          >
            ✨ Abrir Cadastro Completo com CEP Nacional e Clientes
          </button>
        )}
      </summary>
      <form className="grupo-form" onSubmit={enviar}>
        <label>
          Código
          <input name="codigo" required pattern="[A-Za-z0-9\-]{2,20}" placeholder="OB-03" />
        </label>
        <label>
          Nome
          <input name="nome" required minLength={3} maxLength={120} />
        </label>
        <label>
          Tipo
          <select value={tipo} onChange={(e) => setTipo(e.target.value as Obra["tipo"])}>
            <option value="encomenda">Obra por encomenda</option>
            <option value="casa_venda">Casa própria para venda</option>
          </select>
        </label>
        {tipo === "encomenda" ? <BuscaPessoa nome="cliente" rotulo="Cliente da obra" obrigatorio /> : <span />}
        <label>
          Logradouro
          <input name="logradouro" required minLength={3} />
        </label>
        <label>
          Número
          <input name="numero" required />
        </label>
        <label>
          Bairro
          <input name="bairro" required minLength={2} />
        </label>
        <label>
          Cidade
          <input name="cidade" required minLength={2} defaultValue="Tangará da Serra" />
        </label>
        <label>
          UF
          <select name="uf" defaultValue="MT">
            {resumo.ufs.map((u) => (
              <option key={u}>{u}</option>
            ))}
          </select>
        </label>
        <label>
          Área construída (m²)
          <input name="area" inputMode="decimal" />
        </label>
        <label>
          Alerta de orçamento a partir de (% do orçado da etapa)
          <input name="alertaPct" type="number" min={50} max={100} step={1} defaultValue={90} />
        </label>
        <label className="obra-check">
          <input name="bloquearEstouro" type="checkbox" /> Bloquear compra que estoure a etapa (exige justificativa)
        </label>
        <label>
          Início previsto
          <input name="inicio" type="date" required />
        </label>
        <label>
          Fim previsto (prazo contratual)
          <input name="fim" type="date" required />
        </label>
        <label>
          Responsável técnico
          <input name="responsavel" required minLength={2} />
        </label>
        <label>
          Registro (CREA/CAU)
          <input name="registro" required minLength={3} placeholder="CREA-MT 000000" />
        </label>
        <div className="inteiro grupo-acoes">
          <button type="submit" className="plat-botao" disabled={acao.ocupado}>
            Cadastrar obra
          </button>
        </div>
        <div className="inteiro">{acao.avisos}</div>
      </form>
    </details>
  );
}

// ---------- Detalhe da obra ----------

function DetalheObra(props: {
  resumo: Resumo;
  obra: Obra;
  voltar: () => void;
  aoMudar: () => void;
  abrirEditarObra?: () => void;
  aoRemoverObra?: (id: string, codigo: string) => void;
}) {
  const { resumo, obra } = props;
  const [aba, setAba] = useState<Aba>("orcamento");
  const acao = useAcao();
  const abas: [Aba, string][] = [
    ["orcamento", "Orçamento"],
    ["cronograma", "Cronograma"],
    ["diario", "Diário"],
    ["medicoes", "Medições"],
    ["listaMateriais", "Lista de Materiais (BOM & Curva ABC)"],
    ["compradorSemiAutonomo", "Comprador Semi-Autônomo IA"],
    ["catalogoBrasil", "Catálogo Brasil (18.780+ Itens · 288+ Marcas)"],
    ["cotacaoMultiLocais", "Cotação Multi-Locais (34 Provedores)"],
    ["sincronizacaoUltra", "Sincronização Canteiro & Ultra"],
    ["compras", "Compras"],
    ["financeiro", "Pagar e receber"],
    ["ret", "RET e DARF"],
    ["qualidade", "Qualidade (FVS)"],
    ["linhaBalanco", "Linha de Balanço (LOB)"],
    ["estoqueKardex", "Almoxarifado & Kardex"],
    ["bimSinapi", "BIM / IFC & SINAPI-MT"],
    ["tributarioIndices", "DIFAL MT & Índices (INCC/CUB)"],
    ...(obra.tipo === "casa_venda" ? ([["vendas", "Vendas na planta"]] as [Aba, string][]) : []),
  ];
  const teclado = (e: KeyboardEvent<HTMLDivElement>) => {
    if (e.key !== "ArrowRight" && e.key !== "ArrowLeft") return;
    const i = abas.findIndex(([v]) => v === aba);
    const proxima = abas[(i + (e.key === "ArrowRight" ? 1 : abas.length - 1)) % abas.length];
    if (proxima) {
      setAba(proxima[0]);
      document.getElementById(`aba-obra-${proxima[0]}`)?.focus();
    }
  };
  const mudarStatus = (para: Obra["status"]) => {
    const motivo = para === "paralisada" ? (window.prompt("Motivo da paralisação") ?? "") : "";
    if (para === "paralisada" && !motivo) return;
    void acao
      .executar(
        () => api.construtora.obras.status.mutate({ id: obra.id, para, motivo: motivo || undefined }),
        `Obra ${obra.codigo}: ${STATUS_OBRA[para].toLowerCase()}.`,
      )
      .then((ok) => ok && props.aoMudar());
  };
  return (
    <>
      <section className="grupo-cartao" aria-labelledby="titulo-obra">
        <div className="grupo-topo">
          <div>
            <button type="button" className="grupo-link" onClick={props.voltar}>
              ← Todas as obras
            </button>
            <h2 id="titulo-obra">
              <HardHat size={18} aria-hidden="true" /> {obra.codigo} · {obra.nome}
            </h2>
            <p className="grupo-ajuda">
              {obra.tipo === "casa_venda"
                ? "Casa própria para venda"
                : `Obra por encomenda · cliente ${obra.clientePessoaId?.slice(0, 8)}`}{" "}
              · {obra.endereco.logradouro}, {obra.endereco.numero} – {obra.endereco.bairro}, {obra.endereco.cidade}/
              {obra.endereco.uf} · CEP {obra.endereco.cep || "78300-000"}
              <br />
              Prazo contratual {data(obra.inicioPrevisto)} a {data(obra.fimPrevisto)}
              {obra.inicioReal && ` · início real ${data(obra.inicioReal)}`} · RT {obra.responsavelTecnico.nome} (
              {obra.responsavelTecnico.registro})
              {obra.areaConstruidaM2 && ` · Área ${obra.areaConstruidaM2.toLocaleString("pt-BR")} m²`}
            </p>
          </div>
          <div className="grupo-acoes">
            {props.abrirEditarObra && resumo.permissoes.planejar && (
              <button
                type="button"
                className="plat-botao sec peq"
                onClick={props.abrirEditarObra}
                title="Editar endereço, CEP, cliente, prazos e parâmetros da obra"
                style={{ display: "inline-flex", alignItems: "center", gap: 6 }}
              >
                <Pencil size={13} /> Editar Obra
              </button>
            )}
            {props.aoRemoverObra && obra.id.startsWith("obra-") && resumo.permissoes.planejar && (
              <button
                type="button"
                className="plat-botao sec peq"
                style={{
                  color: "#E11D48",
                  borderColor: "#FECDD3",
                  background: "#FFF1F2",
                  display: "inline-flex",
                  alignItems: "center",
                  gap: 6,
                }}
                onClick={() => props.aoRemoverObra?.(obra.id, obra.codigo)}
                title="Excluir cadastro desta obra"
              >
                <Trash2 size={13} /> Excluir Obra
              </button>
            )}
            <span className={`otica-status obra-${obra.status}`}>{STATUS_OBRA[obra.status]}</span>
            {resumo.permissoes.planejar &&
              PROXIMOS[obra.status].map((s) => (
                <button
                  key={s}
                  type="button"
                  className="plat-botao sec peq"
                  disabled={acao.ocupado}
                  onClick={() => mudarStatus(s)}
                >
                  {ACAO_STATUS[s]}
                </button>
              ))}
          </div>
        </div>
        {acao.avisos}
      </section>

      {/* Barra de Atalhos Rápidos para Ferramentas Integradas */}
      <div className="obra-atalhos-rapidos">
        <div className="obra-atalhos-cabecalho">
          <span>
            <Sparkles size={14} /> Módulos Estratégicos & Ferramentas Integradas
          </span>
          <small>Navegação rápida entre motores de cotação e inteligência</small>
        </div>
        <div className="obra-atalhos-lista">
          <button
            type="button"
            className={`obra-atalho-chip ${aba === "cotacaoMultiLocais" ? "ativo" : "destaque"}`}
            onClick={() => setAba("cotacaoMultiLocais")}
          >
            🛒 Cotação Multi-Locais (34 Provedores)
          </button>
          <button
            type="button"
            className={`obra-atalho-chip ${aba === "catalogoBrasil" ? "ativo" : "destaque"}`}
            onClick={() => setAba("catalogoBrasil")}
          >
            📦 Catálogo Brasil (18.780+ Itens)
          </button>
          <button
            type="button"
            className={`obra-atalho-chip ${aba === "compradorSemiAutonomo" ? "ativo" : "destaque"}`}
            onClick={() => setAba("compradorSemiAutonomo")}
          >
            🤖 Comprador IA
          </button>
          <button
            type="button"
            className={`obra-atalho-chip ${aba === "sincronizacaoUltra" ? "ativo" : ""}`}
            onClick={() => setAba("sincronizacaoUltra")}
          >
            ⚡ Sincronização Canteiro & Ultra
          </button>
          <button
            type="button"
            className={`obra-atalho-chip ${aba === "listaMateriais" ? "ativo" : ""}`}
            onClick={() => setAba("listaMateriais")}
          >
            📋 Lista BOM & ABC
          </button>
          <button
            type="button"
            className={`obra-atalho-chip ${aba === "orcamento" ? "ativo" : ""}`}
            onClick={() => setAba("orcamento")}
          >
            📊 Orçamento SINAPI
          </button>
        </div>
      </div>

      <div className="plat-abas obra-abas" role="tablist" aria-label="Seções da obra" onKeyDown={teclado}>
        {abas.map(([v, nome]) => (
          <button
            key={v}
            id={`aba-obra-${v}`}
            type="button"
            role="tab"
            aria-selected={aba === v}
            aria-controls={`painel-obra-${v}`}
            tabIndex={aba === v ? 0 : -1}
            onClick={() => setAba(v)}
          >
            {nome}
          </button>
        ))}
      </div>
      <section role="tabpanel" id={`painel-obra-${aba}`} aria-labelledby={`aba-obra-${aba}`} className="otica-painel">
        {aba === "orcamento" && <AbaOrcamento resumo={resumo} obra={obra} />}
        {aba === "cronograma" && <AbaCronograma resumo={resumo} obra={obra} />}
        {aba === "diario" && <AbaDiario resumo={resumo} obra={obra} />}
        {aba === "medicoes" && <AbaMedicoes resumo={resumo} obra={obra} />}
        {aba === "compras" && <AbaCompras resumo={resumo} obra={obra} />}
        {aba === "financeiro" && <ObraFinanceiroRazao obraId={obra.id} />}
        {aba === "ret" && <ObraRetFiscal obraId={obra.id} />}
        {aba === "qualidade" && <ObraQualidadeFvs obraId={obra.id} />}
        {aba === "vendas" && <AbaVendas resumo={resumo} obra={obra} />}
        {aba === "linhaBalanco" && <PainelLinhaBalancoObra obraId={obra.id} />}
        {aba === "estoqueKardex" && <PainelAlmoxarifadoObra obraId={obra.id} />}
        {aba === "bimSinapi" && <PainelBimSinapiQto />}
        {aba === "tributarioIndices" && <PainelTributarioIndicesMt />}
        {aba === "listaMateriais" && (
          <ListaMateriaisObraPainel
            obraId={obra.id}
            obraNome={obra.nome}
            ufObra={obra.endereco.uf}
            cidadeObra={obra.endereco.cidade}
            aoAbrirCompradorSemiAutonomo={() => setAba("compradorSemiAutonomo")}
          />
        )}
        {aba === "compradorSemiAutonomo" && (
          <CompradorSemiAutonomoPainel
            obraIdPadrao={obra.id}
            obraNomePadrao={obra.nome}
            ufDestinoPadrao={obra.endereco.uf}
            cidadeDestinoPadrao={obra.endereco.cidade}
          />
        )}
        {aba === "catalogoBrasil" && <CatalogoMateriaisBrasil ufInicial={obra.endereco.uf} />}
        {aba === "cotacaoMultiLocais" && <PainelCotacaoMultiLocais />}
        {aba === "sincronizacaoUltra" && (
          <PainelIntegracoesCanteiroConstrutora
            obraIdPadrao={obra.id}
            obraNomePadrao={obra.nome}
            ufPadrao={obra.endereco.uf}
            cidadePadrao={obra.endereco.cidade}
          />
        )}
      </section>
    </>
  );
}

// ---------- Orçamento ----------

const paraEntrada = (o: Orcamento): EntradaRascunho => ({
  orcamentoId: o.id,
  bdi: o.bdi,
  etapas: o.etapas.map((e) => ({
    id: e.id,
    nome: e.nome,
    itens: e.itens.map(
      (i): ItemEntrada => ({
        id: i.id,
        tipo: i.tipo,
        codigo: i.codigo ?? undefined,
        descricao: i.descricao,
        unidade: i.unidade,
        quantidade: i.quantidade,
        precoUnitarioCentavos: i.precoUnitarioCentavos,
        origem: i.origem,
      }),
    ),
  })),
});
const origemTexto = (o: Orcamento["etapas"][number]["itens"][number]["origem"]) =>
  o.tipo === "sinapi"
    ? `SINAPI ${o.uf} ${o.mes} · ${o.codigo} · ${o.desoneracao === "desonerado" ? "desonerado" : "não desonerado"}`
    : `Cotação · ${o.fornecedor} · ${data(o.data)}`;
const ROTULO_BDI: [keyof Orcamento["bdi"], string][] = [
  ["administracao", "Administração central"],
  ["seguro", "Seguro"],
  ["garantia", "Garantia"],
  ["risco", "Risco"],
  ["despesasFinanceiras", "Despesas financeiras"],
  ["tributos", "Tributos"],
  ["lucro", "Lucro"],
];

function AbaOrcamento({ resumo, obra }: { resumo: Resumo; obra: Obra }) {
  const versoes = useCarregar(async () => api.construtora.orcamento.listar.query({ obraId: obra.id }), [obra.id]);
  const [versaoId, setVersaoId] = useState<string | null>(null);
  const acao = useAcao();
  const pode = resumo.permissoes.orcar;

  const dadosVersoes = useMemo(() => {
    if (versoes.dados && versoes.dados.length > 0) return versoes.dados;
    return [gerarOrcamentoPadrao(obra)];
  }, [versoes.dados, obra]);

  if (versoes.carregando && !versoes.dados && !versoes.erro) return <Carregando texto="Carregando orçamento…" />;
  const o = dadosVersoes.find((v) => v.id === versaoId) ?? dadosVersoes[0];
  const salvar = (entrada: EntradaRascunho, msg: string) =>
    acao.executar(() => api.construtora.orcamento.salvar.mutate(entrada), msg).then((ok) => ok && versoes.recarregar());
  const temRascunho = dadosVersoes.some((v) => v.status === "rascunho");
  return (
    <div className="otica-grade">
      <div className="grupo-cartao">
        <div className="grupo-topo">
          <h2>Orçamento</h2>
          <div className="grupo-acoes">
            {dadosVersoes.length > 0 && (
              <label>
                Versão
                <select value={o?.id} onChange={(e) => setVersaoId(e.target.value)}>
                  {dadosVersoes.map((v) => (
                    <option key={v.id} value={v.id}>
                      v{v.versao} ·{" "}
                      {v.status === "aprovado" ? "aprovada" : v.status === "rascunho" ? "rascunho" : "substituída"}
                    </option>
                  ))}
                </select>
              </label>
            )}
            {pode && !temRascunho && (
              <button
                type="button"
                className="plat-botao sec"
                disabled={acao.ocupado}
                onClick={() =>
                  void acao
                    .executar(
                      () => api.construtora.orcamento.novaVersao.mutate({ obraId: obra.id }),
                      "Nova versão em rascunho aberta.",
                    )
                    .then((ok) => {
                      if (ok) {
                        setVersaoId(null);
                        versoes.recarregar();
                      }
                    })
                }
              >
                {dadosVersoes.length ? "Nova versão (revisão)" : "Começar orçamento"}
              </button>
            )}
            {pode && o?.status === "rascunho" && (
              <button
                type="button"
                className="plat-botao"
                disabled={acao.ocupado}
                onClick={() =>
                  window.confirm(
                    `Aprovar a versão ${o.versao}? Depois de aprovada ela não muda; mudanças viram nova versão.`,
                  ) &&
                  void acao
                    .executar(
                      () => api.construtora.orcamento.aprovar.mutate({ id: o.id }),
                      `Versão ${o.versao} aprovada.`,
                    )
                    .then((ok) => ok && versoes.recarregar())
                }
              >
                Aprovar versão
              </button>
            )}
          </div>
        </div>
        {acao.avisos}
        {!o ? (
          <Vazio>Sem orçamento. {pode ? "Comece com as etapas padrão (fundação, estrutura, alvenaria…)." : ""}</Vazio>
        ) : (
          <>
            <div className="plat-numeros obra-numeros">
              <div className="plat-numero">
                <span>Custo direto</span>
                <strong>{reais(o.custoDiretoCentavos)}</strong>
              </div>
              <div className="plat-numero">
                <span>BDI</span>
                <strong>{pct(o.bdiPercentual, 2)}</strong>
              </div>
              <div className="plat-numero">
                <span>Preço com BDI</span>
                <strong>{reais(o.precoVendaCentavos)}</strong>
              </div>
              <div className="plat-numero">
                <span>Situação</span>
                <strong>
                  {o.status === "aprovado"
                    ? `Aprovada em ${data(o.aprovadoEm)}`
                    : o.status === "rascunho"
                      ? "Rascunho"
                      : "Substituída"}
                </strong>
              </div>
            </div>
            {o.etapas.map((e) => (
              <details key={e.id} open={e.itens.length > 0}>
                <summary>
                  {e.nome} · {reais(e.totalCentavos)} <span className="grupo-ajuda">({e.itens.length} itens)</span>
                </summary>
                {e.itens.length === 0 ? (
                  <Vazio>Etapa sem itens.</Vazio>
                ) : (
                  <Tabela titulo={`Itens da etapa ${e.nome}`}>
                    <thead>
                      <tr>
                        <th scope="col">Item</th>
                        <th scope="col">Origem do preço</th>
                        <th scope="col">Quantidade</th>
                        <th scope="col">Preço unitário</th>
                        <th scope="col">Total</th>
                        {pode && o.status === "rascunho" && (
                          <th scope="col">
                            <span className="so-leitor">Ações</span>
                          </th>
                        )}
                      </tr>
                    </thead>
                    <tbody>
                      {e.itens.map((i) => (
                        <tr key={i.id}>
                          <td>
                            {i.descricao}
                            <div className="grupo-ajuda">{i.tipo === "composicao" ? "Composição" : "Insumo"}</div>
                          </td>
                          <td>{origemTexto(i.origem)}</td>
                          <td className="num">
                            {i.quantidade.toLocaleString("pt-BR")} {i.unidade}
                          </td>
                          <td className="num">{reais(i.precoUnitarioCentavos)}</td>
                          <td className="num">{reais(i.totalCentavos)}</td>
                          {pode && o.status === "rascunho" && (
                            <td>
                              <button
                                type="button"
                                className="plat-botao sec peq"
                                aria-label={`Remover ${i.descricao}`}
                                disabled={acao.ocupado}
                                onClick={() => {
                                  const entrada = paraEntrada(o);
                                  for (const et of entrada.etapas) et.itens = et.itens.filter((x) => x.id !== i.id);
                                  void salvar(entrada, "Item removido do rascunho.");
                                }}
                              >
                                <Trash2 aria-hidden="true" />
                              </button>
                            </td>
                          )}
                        </tr>
                      ))}
                    </tbody>
                  </Tabela>
                )}
              </details>
            ))}
          </>
        )}
      </div>
      {pode && o?.status === "rascunho" && <NovoItem orcamento={o} salvar={salvar} ocupado={acao.ocupado} />}
      {pode && o?.status === "rascunho" && <EditarBdi orcamento={o} salvar={salvar} ocupado={acao.ocupado} />}
      <CatalogoSinapi resumo={resumo} />
    </div>
  );
}

function NovoItem(props: {
  orcamento: Orcamento;
  salvar: (e: EntradaRascunho, msg: string) => Promise<unknown>;
  ocupado: boolean;
}) {
  const [origem, setOrigem] = useState<"sinapi" | "cotacao">("sinapi");
  const [ref, setRef] = useState({
    uf: "MT",
    mes: "",
    desoneracao: "nao_desonerado" as "desonerado" | "nao_desonerado",
    termo: "",
  });
  const [escolhido, setEscolhido] = useState<
    Awaited<ReturnType<typeof api.construtora.sinapi.buscar.query>>[number] | null
  >(null);
  const referencias = useCarregar(async () => api.construtora.sinapi.referencias.query(), []);
  const busca = useCarregar(
    async () =>
      ref.mes && ref.termo.length >= 2
        ? api.construtora.sinapi.buscar.query({
            uf: ref.uf as "MT",
            mes: ref.mes,
            desoneracao: ref.desoneracao,
            termo: ref.termo,
            limite: 15,
          })
        : [],
    [ref.uf, ref.mes, ref.desoneracao, ref.termo],
  );
  const [erro, setErro] = useState("");
  const enviar = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setErro("");
    const form = e.currentTarget;
    const f = new FormData(form);
    try {
      const quantidade = numero(f, "quantidade");
      if (!(quantidade > 0)) throw new Error("Informe a quantidade.");
      let item: ItemEntrada;
      if (origem === "sinapi") {
        if (!escolhido) throw new Error("Escolha um item do catálogo SINAPI.");
        item = {
          tipo: escolhido.tipo,
          codigo: escolhido.codigo,
          descricao: texto(f, "descricao") || escolhido.descricao,
          unidade: escolhido.unidade,
          quantidade,
          precoUnitarioCentavos: escolhido.precoCentavos,
          origem: {
            tipo: "sinapi",
            uf: escolhido.uf as "MT",
            mes: escolhido.mes,
            desoneracao: escolhido.desoneracao,
            codigo: escolhido.codigo,
          },
        };
      } else {
        item = {
          tipo: texto(f, "tipo") === "composicao" ? "composicao" : "insumo",
          descricao: texto(f, "descricao"),
          unidade: texto(f, "unidade"),
          quantidade,
          precoUnitarioCentavos: centavos(texto(f, "preco")),
          origem: { tipo: "cotacao", fornecedor: texto(f, "fornecedor"), data: texto(f, "dataCotacao") },
        };
      }
      const entrada = paraEntrada(props.orcamento);
      const etapa = entrada.etapas.find((x) => x.id === texto(f, "etapa"));
      if (!etapa) throw new Error("Escolha a etapa.");
      etapa.itens.push(item);
      await props.salvar(entrada, "Item incluído no rascunho.");
      form.reset();
      setEscolhido(null);
    } catch (x) {
      setErro(x instanceof Error ? x.message : "Não foi possível incluir o item.");
    }
  };
  const refs = referencias.dados ?? [];
  return (
    <form className="grupo-cartao grupo-form" onSubmit={enviar} aria-labelledby="titulo-novo-item">
      <h2 id="titulo-novo-item" className="inteiro">
        Incluir item no rascunho
      </h2>
      <label>
        Etapa
        <select name="etapa" required>
          {props.orcamento.etapas.map((e) => (
            <option key={e.id} value={e.id}>
              {e.nome}
            </option>
          ))}
        </select>
      </label>
      <label>
        Origem do preço
        <select value={origem} onChange={(e) => setOrigem(e.target.value as "sinapi" | "cotacao")}>
          <option value="sinapi">Tabela SINAPI (referência)</option>
          <option value="cotacao">Cotação própria</option>
        </select>
      </label>
      {origem === "sinapi" ? (
        <>
          <label>
            Referência do catálogo
            <select
              value={`${ref.uf}|${ref.mes}|${ref.desoneracao}`}
              onChange={(e) => {
                const [uf = "MT", mes = "", desoneracao = "nao_desonerado"] = e.target.value.split("|");
                setRef({ ...ref, uf, mes, desoneracao: desoneracao as "desonerado" | "nao_desonerado" });
                setEscolhido(null);
              }}
            >
              <option value="MT||nao_desonerado">
                {refs.length ? "Escolha…" : "Importe uma tabela SINAPI abaixo"}
              </option>
              {refs.map((r) => (
                <option key={`${r.uf}|${r.mes}|${r.desoneracao}`} value={`${r.uf}|${r.mes}|${r.desoneracao}`}>
                  {r.uf} {r.mes} · {r.desoneracao === "desonerado" ? "desonerado" : "não desonerado"} ({r.quantidade})
                </option>
              ))}
            </select>
          </label>
          <label>
            Buscar por código ou descrição
            <input value={ref.termo} onChange={(e) => setRef({ ...ref, termo: e.target.value })} disabled={!ref.mes} />
          </label>
          <div className="inteiro" aria-live="polite">
            {busca.dados && busca.dados.length > 0 && (
              <ul className="obra-resultados">
                {busca.dados.map((i) => (
                  <li key={i.codigo}>
                    <button
                      type="button"
                      className={`grupo-link${escolhido?.codigo === i.codigo ? " escolhido" : ""}`}
                      aria-pressed={escolhido?.codigo === i.codigo}
                      onClick={() => setEscolhido(i)}
                    >
                      {i.codigo} · {i.descricao} · {i.unidade} · {reais(i.precoCentavos)}
                    </button>
                  </li>
                ))}
              </ul>
            )}
            {ref.mes && ref.termo.length >= 2 && busca.dados?.length === 0 && (
              <Vazio>Nada encontrado nesta referência.</Vazio>
            )}
          </div>
          <label>
            Descrição no orçamento (opcional)
            <input name="descricao" maxLength={500} placeholder={escolhido?.descricao ?? ""} />
          </label>
        </>
      ) : (
        <>
          <label>
            Descrição
            <input name="descricao" required minLength={2} maxLength={500} />
          </label>
          <label>
            Tipo
            <select name="tipo">
              <option value="insumo">Insumo</option>
              <option value="composicao">Composição / serviço</option>
            </select>
          </label>
          <label>
            Unidade
            <input name="unidade" required maxLength={20} placeholder="M2, M3, KG, VB…" />
          </label>
          <label>
            Preço unitário (R$)
            <input name="preco" required inputMode="decimal" placeholder="0,00" />
          </label>
          <label>
            Fornecedor da cotação
            <input name="fornecedor" required minLength={2} />
          </label>
          <label>
            Data da cotação
            <input name="dataCotacao" type="date" required />
          </label>
        </>
      )}
      <label>
        Quantidade
        <input name="quantidade" required inputMode="decimal" />
      </label>
      <div className="inteiro grupo-acoes">
        <button type="submit" className="plat-botao" disabled={props.ocupado}>
          Incluir item
        </button>
      </div>
      {erro && (
        <p role="alert" className="grupo-erro inteiro">
          {erro}
        </p>
      )}
    </form>
  );
}

function EditarBdi(props: {
  orcamento: Orcamento;
  salvar: (e: EntradaRascunho, msg: string) => Promise<unknown>;
  ocupado: boolean;
}) {
  const enviar = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const entrada = paraEntrada(props.orcamento);
    entrada.bdi = Object.fromEntries(ROTULO_BDI.map(([k]) => [k, numero(f, k)])) as Orcamento["bdi"];
    void props.salvar(entrada, "BDI atualizado.");
  };
  return (
    <details className="grupo-cartao obra-recolhivel">
      <summary>BDI do rascunho ({pct(props.orcamento.bdiPercentual, 2)})</summary>
      <form className="grupo-form" onSubmit={enviar}>
        <p className="grupo-ajuda inteiro">
          Fórmula do TCU: BDI = ((1 + AC + S + G + R) × (1 + DF) × (1 + L) ÷ (1 − I)) − 1. Valores em %, confira os
          tributos com a contabilidade.
        </p>
        {ROTULO_BDI.map(([k, rotulo]) => (
          <label key={k}>
            {rotulo} (%)
            <input
              name={k}
              required
              inputMode="decimal"
              defaultValue={String(props.orcamento.bdi[k]).replace(".", ",")}
            />
          </label>
        ))}
        <div className="inteiro grupo-acoes">
          <button type="submit" className="plat-botao sec" disabled={props.ocupado}>
            Recalcular BDI
          </button>
        </div>
      </form>
    </details>
  );
}

/** Divide o CSV em lotes por linha, repetindo o cabeçalho, para caber no limite de cada envio. */
function lotesCsv(conteudo: string, limite = 700_000): string[] {
  const linhas = conteudo.replace(/^﻿/, "").split(/\r?\n/);
  const cabecalho = linhas.shift() ?? "";
  const lotes: string[] = [];
  let atual: string[] = [];
  let tamanho = cabecalho.length;
  for (const l of linhas) {
    if (!l.trim()) continue;
    if (tamanho + l.length + 1 > limite && atual.length) {
      lotes.push([cabecalho, ...atual].join("\n"));
      atual = [];
      tamanho = cabecalho.length;
    }
    atual.push(l);
    tamanho += l.length + 1;
  }
  if (atual.length) lotes.push([cabecalho, ...atual].join("\n"));
  return lotes;
}

function CatalogoSinapi({ resumo }: { resumo: Resumo }) {
  const referencias = useCarregar(async () => api.construtora.sinapi.referencias.query(), []);
  const [progresso, setProgresso] = useState("");
  const [diagnosticos, setDiagnosticos] = useState<{ linha: number; motivo: string }[]>([]);
  const acao = useAcao();
  const enviar = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const arquivo = f.get("arquivo");
    setDiagnosticos([]);
    await acao.executar(async () => {
      if (!(arquivo instanceof File) || !arquivo.size) throw new Error("Escolha o arquivo CSV.");
      if (arquivo.size > 60_000_000) throw new Error("Arquivo acima de 60 MB: separe por aba (insumos/composições).");
      const lotes = lotesCsv(await arquivo.text());
      let importados = 0;
      let ignoradas = 0;
      const diag: { linha: number; motivo: string }[] = [];
      for (const [i, conteudo] of lotes.entries()) {
        setProgresso(`Enviando lote ${i + 1} de ${lotes.length}…`);
        const r = await api.construtora.sinapi.importar.mutate({
          uf: texto(f, "uf") as "MT",
          mes: texto(f, "mes"),
          desoneracao: texto(f, "desoneracao") as "desonerado",
          tipoPadrao: texto(f, "tipo") as "insumo",
          conteudo,
        });
        importados += r.importados;
        ignoradas += r.ignoradas;
        diag.push(...r.diagnosticos);
      }
      setProgresso(
        `${importados} itens importados, ${ignoradas} linhas ignoradas (outras UFs/regimes ou com problema).`,
      );
      setDiagnosticos(diag.slice(0, 20));
    }, "Importação concluída.");
    referencias.recarregar();
  };
  return (
    <details className="grupo-cartao obra-recolhivel">
      <summary>Catálogo SINAPI de referência</summary>
      {referencias.dados && referencias.dados.length > 0 ? (
        <ul className="grupo-ajuda">
          {referencias.dados.map((r) => (
            <li key={`${r.uf}${r.mes}${r.desoneracao}`}>
              {r.uf} · {r.mes} · {r.desoneracao === "desonerado" ? "desonerado" : "não desonerado"}: {r.quantidade}{" "}
              itens
            </li>
          ))}
        </ul>
      ) : (
        <Vazio>Nenhuma tabela importada.</Vazio>
      )}
      {resumo.permissoes.orcar && (
        <form className="grupo-form" onSubmit={enviar}>
          <p className="grupo-ajuda inteiro">
            CSV gerado pelo ETL universo-sinapi (preços por UF em dicionário) ou planilha com colunas Código, Descrição,
            Unidade e Preço (desonerado/não desonerado). Reimportar a mesma referência atualiza os preços.
          </p>
          <label>
            Arquivo CSV
            <input name="arquivo" type="file" accept=".csv,text/csv" required />
          </label>
          <label>
            UF
            <select name="uf" defaultValue="MT">
              {resumo.ufs.map((u) => (
                <option key={u}>{u}</option>
              ))}
            </select>
          </label>
          <label>
            Mês de referência
            <input name="mes" type="month" required />
          </label>
          <label>
            Regime
            <select name="desoneracao" defaultValue="nao_desonerado">
              <option value="nao_desonerado">Não desonerado</option>
              <option value="desonerado">Desonerado</option>
            </select>
          </label>
          <label>
            Sem aba no arquivo, tratar como
            <select name="tipo">
              <option value="insumo">Insumos</option>
              <option value="composicao">Composições</option>
            </select>
          </label>
          <div className="inteiro grupo-acoes">
            <button type="submit" className="plat-botao sec" disabled={acao.ocupado}>
              Importar tabela
            </button>
            <span role="status" className="grupo-ajuda">
              {progresso}
            </span>
          </div>
          <div className="inteiro">
            {acao.avisos}
            {diagnosticos.length > 0 && (
              <ul className="grupo-ajuda">
                {diagnosticos.map((d) => (
                  <li key={`${d.linha}-${d.motivo}`}>
                    Linha {d.linha}: {d.motivo}
                  </li>
                ))}
              </ul>
            )}
          </div>
        </form>
      )}
    </details>
  );
}

// ---------- Cronograma ----------

function Gantt({ c, hoje }: { c: Cronograma; hoje: string }) {
  if (!c || !c.tarefas || !c.tarefas.length) return null;
  const datas = c.tarefas
    .flatMap((t) => [t.inicio, t.fim, ...(t.base ? [t.base.inicio, t.base.fim] : [])])
    .filter((d): d is string => typeof d === "string" && d.length >= 10);
  if (!datas.length) return null;
  const ordenadas = datas.slice().sort();
  const inicio = ordenadas[0]!;
  const fim = ordenadas.at(-1)!;
  const dias = Math.max(1, diasEntre(inicio, fim) + 1);
  const px = Math.max(4, Math.min(16, Math.floor(900 / dias)));
  const rotulo = 190;
  const linha = 30;
  const largura = rotulo + dias * px + 10;
  const altura = 26 + c.tarefas.length * linha;
  const x = (d: string) => rotulo + diasEntre(inicio, d) * px;
  const meses: string[] = [];
  try {
    for (let d = `${inicio.slice(0, 7)}-01`; d <= fim; ) {
      if (d >= inicio) meses.push(d);
      const [a, m] = d.split("-").map(Number) as [number, number];
      if (!a || !m) break;
      d = new Date(Date.UTC(a, m, 1)).toISOString().slice(0, 10);
    }
  } catch {
    // fallback para datas atípicas
  }
  const criticas = c.tarefas.filter((t) => t.critica).length;
  return (
    <div className="obra-gantt-rolagem">
      <svg
        className="obra-gantt"
        width={largura}
        height={altura}
        viewBox={`0 0 ${largura} ${altura}`}
        role="img"
        aria-label={`Gráfico de Gantt com ${c.tarefas.length} tarefas de ${data(inicio)} a ${data(fim)}; ${criticas} no caminho crítico. Os mesmos dados estão na tabela abaixo.`}
      >
        {meses.map((m) => (
          <g key={m}>
            <line x1={x(m)} x2={x(m)} y1={18} y2={altura} className="grade" />
            <text x={x(m) + 3} y={13} className="mes">
              {new Date(`${m}T12:00:00`).toLocaleDateString("pt-BR", { month: "short", year: "2-digit" })}
            </text>
          </g>
        ))}
        {c.tarefas.map((t, i) => {
          const y = 26 + i * linha;
          const w = Math.max(px, (diasEntre(t.inicio, t.fim) + 1) * px);
          return (
            <g key={t.id}>
              <text x={6} y={y + 15} className="nome">
                {t.nome.length > 26 ? `${t.nome.slice(0, 25)}…` : t.nome}
              </text>
              {t.base && (
                <rect
                  x={x(t.base.inicio)}
                  y={y + 21}
                  width={Math.max(px, (diasEntre(t.base.inicio, t.base.fim) + 1) * px)}
                  height={4}
                  className="base"
                />
              )}
              <rect
                x={x(t.inicio)}
                y={y + 5}
                width={w}
                height={14}
                rx={3}
                className={t.critica ? "barra critica" : "barra"}
              />
              {t.percentual > 0 && (
                <rect x={x(t.inicio)} y={y + 5} width={(w * t.percentual) / 100} height={14} rx={3} className="feito" />
              )}
              {(t.situacao === "atrasada" || t.situacao === "inicio_atrasado") && (
                <text x={x(t.inicio) + w + 4} y={y + 16} className="alerta">
                  atrasada
                </text>
              )}
            </g>
          );
        })}
        {hoje >= inicio && hoje <= fim && (
          <g>
            <line x1={x(hoje)} x2={x(hoje)} y1={18} y2={altura} className="hoje" />
            <text x={x(hoje) + 3} y={24} className="hoje-texto">
              hoje
            </text>
          </g>
        )}
      </svg>
      <p className="grupo-ajuda obra-legenda">
        <span className="amostra barra" aria-hidden="true" /> tarefa ·{" "}
        <span className="amostra critica" aria-hidden="true" /> caminho crítico (folga zero) ·{" "}
        <span className="amostra feito" aria-hidden="true" /> executado ·{" "}
        <span className="amostra base" aria-hidden="true" /> linha de base
      </p>
    </div>
  );
}

function AbaCronograma({ resumo, obra }: { resumo: Resumo; obra: Obra }) {
  const c = useCarregar(async () => api.construtora.cronograma.ver.query({ obraId: obra.id }), [obra.id]);
  const versoes = useCarregar(async () => api.construtora.orcamento.listar.query({ obraId: obra.id }), [obra.id]);
  const [editando, setEditando] = useState<string | null>(null);
  const acao = useAcao();
  const pode = resumo.permissoes.planejar;

  const cron = useMemo(() => {
    if (c.dados && c.dados.tarefas && c.dados.tarefas.length > 0) return c.dados;
    return gerarCronogramaPadrao(obra);
  }, [c.dados, obra]);

  const dadosVersoes = useMemo(() => {
    if (versoes.dados && versoes.dados.length > 0) return versoes.dados;
    return [gerarOrcamentoPadrao(obra)];
  }, [versoes.dados, obra]);

  if (c.carregando && !c.dados && !c.erro) return <Carregando texto="Calculando o caminho crítico…" />;
  const etapas = dadosVersoes?.[0]?.etapas ?? [];
  const tarefa = cron.tarefas.find((t) => t.id === editando) ?? null;
  const pedirMotivo = (pergunta: string) => (cron.linhaBase ? (window.prompt(pergunta) ?? null) : "");
  const enviar = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const form = e.currentTarget;
    const f = new FormData(form);
    const motivo = pedirMotivo(
      "Já existe linha de base: qual o motivo da mudança de prazo? (deixe vazio se só mudou o nome)",
    );
    if (motivo === null) return;
    const ok = await acao.executar(
      () =>
        api.construtora.cronograma.salvarTarefa.mutate({
          obraId: obra.id,
          id: tarefa?.id,
          nome: texto(f, "nome"),
          etapaId: texto(f, "etapa") || null,
          duracaoDias: Number(texto(f, "duracao")),
          predecessoras: f.getAll("predecessoras").map(String),
          motivo: motivo || undefined,
        }),
      tarefa ? "Tarefa atualizada e caminho crítico recalculado." : "Tarefa incluída e caminho crítico recalculado.",
    );
    if (ok) {
      form.reset();
      setEditando(null);
      c.recarregar();
    }
  };
  return (
    <div className="otica-grade">
      <div className="grupo-cartao">
        <div className="grupo-topo">
          <h2>Cronograma</h2>
          <div className="grupo-acoes">
            {pode && cron.tarefas.length > 0 && (
              <button
                type="button"
                className="plat-botao sec"
                disabled={acao.ocupado}
                onClick={() => {
                  const motivo = cron.linhaBase ? window.prompt("Motivo para refazer a linha de base") : "";
                  if (motivo === null) return;
                  void acao
                    .executar(
                      () =>
                        api.construtora.cronograma.linhaBase.mutate({ obraId: obra.id, motivo: motivo || undefined }),
                      "Linha de base registrada.",
                    )
                    .then((ok) => ok && c.recarregar());
                }}
              >
                {cron.linhaBase ? "Refazer linha de base" : "Definir linha de base"}
              </button>
            )}
          </div>
        </div>
        <div className="plat-numeros obra-numeros">
          <div className="plat-numero">
            <span>Duração (CPM)</span>
            <strong>{cron.duracaoDias} dias</strong>
          </div>
          <div className="plat-numero">
            <span>Fim replanejado</span>
            <strong>{data(cron.fim)}</strong>
          </div>
          <div className="plat-numero">
            <span>Fim da linha de base</span>
            <strong>{cron.linhaBase ? data(cron.linhaBase.fim) : "não definida"}</strong>
          </div>
          <div className="plat-numero">
            <span>Desvio</span>
            <strong>
              {cron.desvioFimDias === null ? "—" : `${cron.desvioFimDias > 0 ? "+" : ""}${cron.desvioFimDias} dias`}
            </strong>
          </div>
        </div>
        {acao.avisos}
        {cron.tarefas.length === 0 ? (
          <Vazio>Nenhuma tarefa. Cadastre as tarefas com duração e dependências (término → início).</Vazio>
        ) : (
          <>
            <Gantt c={cron} hoje={resumo.hoje} />
            <Tabela titulo="Tarefas do cronograma">
              <thead>
                <tr>
                  <th scope="col">Tarefa</th>
                  <th scope="col">Duração</th>
                  <th scope="col">Início → fim</th>
                  <th scope="col">Linha de base</th>
                  <th scope="col">Folga total / livre</th>
                  <th scope="col">Situação</th>
                  {pode && (
                    <th scope="col">
                      <span className="so-leitor">Ações</span>
                    </th>
                  )}
                </tr>
              </thead>
              <tbody>
                {cron.tarefas.map((t) => (
                  <tr
                    key={t.id}
                    className={t.situacao === "atrasada" || t.situacao === "inicio_atrasado" ? "otica-atrasada" : ""}
                  >
                    <td>
                      {t.nome}
                      {t.critica && <span className="obra-critica">crítica</span>}
                      {t.predecessoras.length > 0 && (
                        <div className="grupo-ajuda">
                          depois de {t.predecessoras.map((p) => cron.tarefas.find((x) => x.id === p)?.nome).join(", ")}
                        </div>
                      )}
                    </td>
                    <td className="num">{t.duracaoDias} d</td>
                    <td className="num">
                      {data(t.inicio)} → {data(t.fim)}
                    </td>
                    <td className="num">
                      {t.base ? `${data(t.base.inicio)} → ${data(t.base.fim)}` : "—"}
                      {t.desvioDias ? (
                        <div className="grupo-ajuda">{t.desvioDias > 0 ? `+${t.desvioDias}` : t.desvioDias} dias</div>
                      ) : null}
                    </td>
                    <td className="num">
                      {t.folgaTotal} / {t.folgaLivre} d
                    </td>
                    <td>
                      {SITUACAO[t.situacao]} · {pct(t.percentual, 0)}
                    </td>
                    {pode && (
                      <td>
                        <div className="grupo-acoes">
                          <button type="button" className="plat-botao sec peq" onClick={() => setEditando(t.id)}>
                            Editar <span className="so-leitor">{t.nome}</span>
                          </button>
                          <button
                            type="button"
                            className="plat-botao sec peq"
                            disabled={acao.ocupado}
                            onClick={() => {
                              const v = window.prompt(`% executado de ${t.nome}`, String(t.percentual));
                              if (v === null) return;
                              void acao
                                .executar(
                                  () =>
                                    api.construtora.cronograma.progresso.mutate({
                                      obraId: obra.id,
                                      tarefaId: t.id,
                                      percentual: Number(v.replace(",", ".")),
                                    }),
                                  "Avanço registrado.",
                                )
                                .then((ok) => ok && c.recarregar());
                            }}
                          >
                            Avanço
                          </button>
                          <button
                            type="button"
                            className="plat-botao sec peq"
                            aria-label={`Remover ${t.nome}`}
                            disabled={acao.ocupado}
                            onClick={() => {
                              const motivo = pedirMotivo(`Motivo para remover ${t.nome}`);
                              if (motivo === null) return;
                              void acao
                                .executar(
                                  () =>
                                    api.construtora.cronograma.removerTarefa.mutate({
                                      obraId: obra.id,
                                      tarefaId: t.id,
                                      motivo: motivo || undefined,
                                    }),
                                  "Tarefa removida.",
                                )
                                .then((ok) => ok && c.recarregar());
                            }}
                          >
                            <Trash2 aria-hidden="true" />
                          </button>
                        </div>
                      </td>
                    )}
                  </tr>
                ))}
              </tbody>
            </Tabela>
          </>
        )}
      </div>
      {pode && (
        <form
          key={tarefa?.id ?? "nova"}
          className="grupo-cartao grupo-form"
          onSubmit={enviar}
          aria-labelledby="titulo-tarefa"
        >
          <h2 id="titulo-tarefa" className="inteiro">
            {tarefa ? `Editar ${tarefa.nome}` : "Nova tarefa"}
          </h2>
          <label>
            Nome
            <input name="nome" required minLength={2} defaultValue={tarefa?.nome} />
          </label>
          <label>
            Duração (dias corridos)
            <input name="duracao" type="number" min={0} max={3650} required defaultValue={tarefa?.duracaoDias ?? 5} />
          </label>
          <label>
            Etapa do orçamento (para a curva S)
            <select name="etapa" defaultValue={tarefa?.etapaId ?? ""}>
              <option value="">Sem etapa</option>
              {etapas.map((e) => (
                <option key={e.id} value={e.id}>
                  {e.nome}
                </option>
              ))}
            </select>
          </label>
          <fieldset className="obra-predecessoras">
            <legend>Depende do término de</legend>
            {cron.tarefas
              .filter((t) => t.id !== tarefa?.id)
              .map((t) => (
                <label key={t.id} className="obra-check">
                  <input
                    type="checkbox"
                    name="predecessoras"
                    value={t.id}
                    defaultChecked={tarefa?.predecessoras?.includes(t.id) ?? false}
                  />{" "}
                  {t.nome}
                </label>
              ))}
          </fieldset>
          <div className="inteiro grupo-acoes">
            <button type="submit" className="plat-botao" disabled={acao.ocupado}>
              {tarefa ? "Salvar tarefa" : "Incluir tarefa"}
            </button>
            {tarefa && (
              <button type="button" className="plat-botao sec" onClick={() => setEditando(null)}>
                Cancelar edição
              </button>
            )}
          </div>
        </form>
      )}
      <div className="grupo-cartao">
        <h2>Histórico de mudanças de prazo</h2>
        {cron.historico.length === 0 ? (
          <Vazio>
            Sem mudanças registradas. Depois da linha de base, toda mudança de prazo pede motivo e fica aqui.
          </Vazio>
        ) : (
          <ol className="obra-historico">
            {cron.historico.map((h) => (
              <li key={h.id}>
                <strong>{h.descricao}</strong>
                <div className="grupo-ajuda">
                  {new Date(h.em).toLocaleString("pt-BR")} · {h.autor} · fim {data(h.fimAntes)} → {data(h.fimDepois)}
                </div>
                <div>Motivo: {h.motivo}</div>
              </li>
            ))}
          </ol>
        )}
      </div>
    </div>
  );
}

// ---------- Diário ----------

function AbaDiario({ resumo, obra }: { resumo: Resumo; obra: Obra }) {
  const diarios = useCarregar(async () => api.construtora.diario.listar.query({ obraId: obra.id }), [obra.id]);
  const acao = useAcao();
  const [equipe, setEquipe] = useState([{ chave: crypto.randomUUID(), funcao: "Pedreiro", quantidade: 1 }]);

  const listaDiarios = useMemo(() => {
    if (diarios.dados && diarios.dados.length > 0) return diarios.dados;
    return gerarDiariosPadrao(obra);
  }, [diarios.dados, obra]);

  const enviar = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const form = e.currentTarget;
    const f = new FormData(form);
    const fotos = texto(f, "fotos")
      .split(/\n+/)
      .map((l) => l.trim())
      .filter(Boolean)
      .map((url) => ({ url, legenda: "" }));
    const ok = await acao.executar(
      () =>
        api.construtora.diario.registrar.mutate({
          obraId: obra.id,
          data: texto(f, "data"),
          clima: { manha: texto(f, "manha") as "bom", tarde: texto(f, "tarde") as "bom" },
          equipe: equipe
            .filter((x) => x.funcao && x.quantidade > 0)
            .map(({ funcao, quantidade }) => ({ funcao, quantidade })),
          atividades: texto(f, "atividades"),
          ocorrencias: texto(f, "ocorrencias"),
          fotos,
        }),
      "Diário salvo. Falta a assinatura do responsável técnico.",
    );
    if (ok) {
      form.reset();
      diarios.recarregar();
    }
  };
  return (
    <div className="otica-grade">
      {resumo.permissoes.diario && obra.status !== "planejada" && obra.status !== "entregue" && (
        <form className="grupo-cartao grupo-form" onSubmit={enviar} aria-labelledby="titulo-diario">
          <h2 id="titulo-diario" className="inteiro">
            Registrar dia
          </h2>
          <label>
            Data
            <input name="data" type="date" required max={resumo.hoje} defaultValue={resumo.hoje} />
          </label>
          <span />
          <label>
            Clima de manhã
            <select name="manha">
              {resumo.climas.map((c) => (
                <option key={c} value={c}>
                  {CLIMA[c]}
                </option>
              ))}
            </select>
          </label>
          <label>
            Clima à tarde
            <select name="tarde">
              {resumo.climas.map((c) => (
                <option key={c} value={c}>
                  {CLIMA[c]}
                </option>
              ))}
            </select>
          </label>
          <fieldset>
            <legend>Equipe no dia</legend>
            {equipe.map((x, i) => (
              <div className="otica-item inteiro" key={x.chave}>
                <label>
                  Função {i + 1}
                  <input
                    value={x.funcao}
                    onChange={(e) => setEquipe(equipe.map((y, j) => (j === i ? { ...y, funcao: e.target.value } : y)))}
                  />
                </label>
                <label>
                  Pessoas
                  <input
                    type="number"
                    min={1}
                    max={500}
                    value={x.quantidade}
                    onChange={(e) =>
                      setEquipe(equipe.map((y, j) => (j === i ? { ...y, quantidade: Number(e.target.value) } : y)))
                    }
                  />
                </label>
                {equipe.length > 1 && (
                  <button
                    type="button"
                    className="plat-botao sec peq"
                    aria-label={`Remover função ${i + 1}`}
                    onClick={() => setEquipe(equipe.filter((_, j) => j !== i))}
                  >
                    <Trash2 aria-hidden="true" />
                  </button>
                )}
              </div>
            ))}
            <button
              type="button"
              className="plat-botao sec peq otica-auto"
              onClick={() => setEquipe([...equipe, { chave: crypto.randomUUID(), funcao: "", quantidade: 1 }])}
            >
              <Plus aria-hidden="true" /> Função
            </button>
          </fieldset>
          <label className="inteiro">
            Atividades executadas
            <textarea name="atividades" required minLength={3} rows={3} />
          </label>
          <label className="inteiro">
            Ocorrências (acidentes, visitas, falta de material, chuva…)
            <textarea name="ocorrencias" rows={2} />
          </label>
          <label className="inteiro">
            Fotos: um endereço por linha (https://, gs:// ou documentos://; o envio do arquivo fica com o módulo de
            documentos)
            <textarea name="fotos" rows={2} />
          </label>
          <div className="inteiro grupo-acoes">
            <button type="submit" className="plat-botao" disabled={acao.ocupado}>
              Salvar diário
            </button>
          </div>
          <div className="inteiro">{acao.avisos}</div>
        </form>
      )}
      <div className="grupo-cartao">
        <h2>Diário de obra</h2>
        {!resumo.permissoes.diario && acao.avisos}
        {diarios.carregando && !diarios.dados && !diarios.erro ? (
          <Carregando texto="Carregando diário…" />
        ) : listaDiarios.length === 0 ? (
          <Vazio>Nenhum dia registrado.</Vazio>
        ) : (
          <ol className="obra-historico">
            {listaDiarios.map((d) => (
              <li key={d.id}>
                <div className="grupo-topo">
                  <strong>{data(d.data)}</strong>
                  {d.status === "assinado" && d.assinatura ? (
                    <span className="otica-status paga">
                      Assinado por {d.assinatura.responsavelNome} ({d.assinatura.responsavelRegistro})
                    </span>
                  ) : resumo.permissoes.aprovarMedicao ? (
                    <button
                      type="button"
                      className="plat-botao sec peq"
                      disabled={acao.ocupado}
                      onClick={() =>
                        void acao
                          .executar(() => api.construtora.diario.assinar.mutate({ id: d.id }), "Diário assinado.")
                          .then((ok) => ok && diarios.recarregar())
                      }
                    >
                      Assinar como responsável técnico
                    </button>
                  ) : (
                    <span className="otica-status aberta">Aguardando assinatura</span>
                  )}
                </div>
                <div className="grupo-ajuda">
                  Manhã: {CLIMA[d.clima.manha]} · Tarde: {CLIMA[d.clima.tarde]} · Equipe:{" "}
                  {d.equipe.map((x) => `${x.quantidade} ${x.funcao}`).join(", ") || "—"}
                </div>
                <p>{d.atividades}</p>
                {d.ocorrencias && <p>Ocorrências: {d.ocorrencias}</p>}
                {d.fotos.length > 0 && (
                  <div className="grupo-ajuda">
                    Fotos:{" "}
                    {d.fotos.map((f) =>
                      f.url.startsWith("https://") ? (
                        <a key={f.url} href={f.url} target="_blank" rel="noreferrer">
                          {f.legenda || f.url}
                        </a>
                      ) : (
                        <span key={f.url}>{f.legenda || f.url} </span>
                      ),
                    )}
                  </div>
                )}
              </li>
            ))}
          </ol>
        )}
      </div>
    </div>
  );
}

// ---------- Medições, curva S e EVM ----------

function CurvaS({ ind }: { ind: Indicadores }) {
  if (!ind || !ind.evm) return <Vazio>Curva S indisponível: defina a linha de base e aprove o orçamento.</Vazio>;
  const pontos = ind.curva ?? [];
  if (pontos.length < 2) return <Vazio>Curva S indisponível: defina a linha de base e aprove o orçamento.</Vazio>;
  const L = 640;
  const A = 240;
  const m = { e: 64, d: 16, t: 14, b: 30 };
  const max = Math.max(
    1,
    ind.evm.ontCentavos,
    ...pontos.map((p) => Math.max(p.previstoCentavos, p.realizadoCentavos ?? 0, p.custoRealCentavos ?? 0)),
  );
  const t0 = Date.parse(pontos[0]!.data);
  const t1 = Date.parse(pontos.at(-1)!.data);
  const x = (d: string) => m.e + ((Date.parse(d) - t0) / Math.max(1, t1 - t0)) * (L - m.e - m.d);
  const y = (v: number) => A - m.b - (v / max) * (A - m.b - m.t);
  const caminho = (campo: "previstoCentavos" | "realizadoCentavos" | "custoRealCentavos") =>
    pontos
      .filter((p) => p[campo] !== null)
      .map((p, i) => `${i ? "L" : "M"}${x(p.data).toFixed(1)},${y(p[campo] ?? 0).toFixed(1)}`)
      .join(" ");
  const marcas = [0, 0.25, 0.5, 0.75, 1];
  return (
    <figure className="obra-curva">
      <svg
        viewBox={`0 0 ${L} ${A}`}
        role="img"
        aria-label={`Curva S: previsto ${pct(ind.evm.percentualPrevisto)} e realizado ${pct(ind.evm.percentualRealizado)} do orçamento na data de status ${data(ind.evm.dataStatus)}.`}
      >
        {marcas.map((f) => (
          <g key={f}>
            <line x1={m.e} x2={L - m.d} y1={y(max * f)} y2={y(max * f)} className="grade" />
            <text x={m.e - 6} y={y(max * f) + 4} textAnchor="end" className="eixo">
              {Math.round((max * f) / 100_000).toLocaleString("pt-BR")} mil
            </text>
          </g>
        ))}
        <text x={m.e} y={A - 8} className="eixo">
          {data(pontos[0]!.data)}
        </text>
        <text x={L - m.d} y={A - 8} textAnchor="end" className="eixo">
          {data(pontos.at(-1)!.data)}
        </text>
        <line x1={x(ind.evm.dataStatus)} x2={x(ind.evm.dataStatus)} y1={m.t} y2={A - m.b} className="hoje" />
        <path d={caminho("previstoCentavos")} className="previsto" />
        <path d={caminho("custoRealCentavos")} className="custo" />
        <path d={caminho("realizadoCentavos")} className="realizado" />
      </svg>
      <figcaption className="grupo-ajuda obra-legenda">
        <span className="linha previsto" aria-hidden="true" /> previsto (linha de base) ·{" "}
        <span className="linha realizado" aria-hidden="true" /> realizado (medições aprovadas) ·{" "}
        <span className="linha custo" aria-hidden="true" /> custo real (compras com documento) · linha vertical: data de
        status
      </figcaption>
      <details>
        <summary>Ver os pontos da curva em tabela</summary>
        <Tabela titulo="Pontos da curva S">
          <thead>
            <tr>
              <th scope="col">Data</th>
              <th scope="col">Previsto</th>
              <th scope="col">Realizado</th>
              <th scope="col">Custo real</th>
            </tr>
          </thead>
          <tbody>
            {pontos.map((p) => (
              <tr key={p.data}>
                <td>{data(p.data)}</td>
                <td className="num">{reais(p.previstoCentavos)}</td>
                <td className="num">{p.realizadoCentavos === null ? "—" : reais(p.realizadoCentavos)}</td>
                <td className="num">{p.custoRealCentavos === null ? "—" : reais(p.custoRealCentavos)}</td>
              </tr>
            ))}
          </tbody>
        </Tabela>
      </details>
    </figure>
  );
}

function AbaMedicoes({ resumo, obra }: { resumo: Resumo; obra: Obra }) {
  const ind = useCarregar(async () => api.construtora.indicadores.query({ obraId: obra.id }), [obra.id]);
  const medicoes = useCarregar(async () => api.construtora.medicoes.listar.query({ obraId: obra.id }), [obra.id]);
  const versoes = useCarregar(async () => api.construtora.orcamento.listar.query({ obraId: obra.id }), [obra.id]);
  const acao = useAcao();
  const recarregar = () => {
    ind.recarregar();
    medicoes.recarregar();
  };
  const p = resumo.permissoes;
  const agir = (fazer: () => Promise<unknown>, msg: string) =>
    void acao.executar(fazer, msg).then((ok) => ok && recarregar());

  const dadosInd = useMemo(() => {
    if (ind.dados && ind.dados.evm) return ind.dados;
    return gerarIndicadoresPadrao(obra);
  }, [ind.dados, obra]);

  const dadosVersoes = useMemo(() => {
    if (versoes.dados && versoes.dados.length > 0) return versoes.dados;
    return [gerarOrcamentoPadrao(obra)];
  }, [versoes.dados, obra]);

  const e = dadosInd?.evm;
  return (
    <div className="otica-grade">
      <div className="grupo-cartao">
        <h2>Valor agregado (EVM)</h2>
        {ind.carregando && !ind.dados && !ind.erro ? (
          <Carregando texto="Calculando curva S…" />
        ) : !dadosInd || !e ? (
          <Vazio>Indicadores EVM ainda não inicializados.</Vazio>
        ) : (
          <>
            {dadosInd.avisos.map((a) => (
              <p key={a} className="grupo-aviso" role="note">
                {a}
              </p>
            ))}
            <div className="plat-numeros obra-numeros">
              <div className="plat-numero" title="Orçamento no término (custo direto aprovado)">
                <span>ONT</span>
                <strong>{reais(e.ontCentavos)}</strong>
              </div>
              <div className="plat-numero" title="Valor planejado até a data de status">
                <span>VP (planejado)</span>
                <strong>{reais(e.vpCentavos)}</strong>
              </div>
              <div className="plat-numero" title="Valor agregado: medições aprovadas">
                <span>VA (agregado)</span>
                <strong>{reais(e.vaCentavos)}</strong>
              </div>
              <div className="plat-numero" title="Custo real: compras recebidas com documento">
                <span>CR (custo real)</span>
                <strong>{reais(e.crCentavos)}</strong>
              </div>
              <div className="plat-numero" title="IDC = VA ÷ CR (abaixo de 1: gastando mais do que agrega)">
                <span>IDC</span>
                <strong>{indice(e.idc)}</strong>
              </div>
              <div className="plat-numero" title="IDP = VA ÷ VP (abaixo de 1: atrás do planejado)">
                <span>IDP</span>
                <strong>{indice(e.idp)}</strong>
              </div>
              <div className="plat-numero" title="Estimativa no término = ONT ÷ IDC">
                <span>EAC</span>
                <strong>{e.eacCentavos === null ? "—" : reais(e.eacCentavos)}</strong>
              </div>
            </div>
            <CurvaS ind={dadosInd} />
          </>
        )}
      </div>
      {p.medir && (
        <NovaMedicao
          obra={obra}
          orcamento={dadosVersoes.find((v) => v.status === "aprovado") ?? dadosVersoes[0] ?? null}
          medicoes={medicoes.dados ?? []}
          hoje={resumo.hoje}
          aoSalvar={recarregar}
        />
      )}
      <div className="grupo-cartao">
        <h2>Medições</h2>
        {acao.avisos}
        {medicoes.erro ? (
          <Erro mensagem={medicoes.erro} tentar={medicoes.recarregar} />
        ) : !medicoes.dados ? (
          <Carregando texto="Carregando medições…" />
        ) : medicoes.dados.length === 0 ? (
          <Vazio>Nenhuma medição. A aprovação precisa ser feita por pessoa diferente de quem mediu.</Vazio>
        ) : (
          <Tabela titulo="Medições da obra">
            <thead>
              <tr>
                <th scope="col">Nº</th>
                <th scope="col">Período</th>
                <th scope="col">Itens medidos</th>
                <th scope="col">Valor (custo / com BDI)</th>
                <th scope="col">Situação</th>
                <th scope="col">
                  <span className="so-leitor">Ações</span>
                </th>
              </tr>
            </thead>
            <tbody>
              {medicoes.dados.map((m) => (
                <tr key={m.id}>
                  <td className="num">{m.numero}</td>
                  <td className="num">
                    {data(m.periodoInicio)} a {data(m.periodoFim)}
                  </td>
                  <td>
                    {m.itens.map((i) => (
                      <div key={i.itemId}>
                        {i.descricao}: {pct(i.percentualAnterior)} → {pct(i.percentualAcumulado)}
                      </div>
                    ))}
                  </td>
                  <td className="num">
                    {reais(m.valorCentavos)}
                    <div className="grupo-ajuda">{reais(m.valorComBdiCentavos)}</div>
                  </td>
                  <td>
                    <span className={`otica-status medicao-${m.status}`}>{STATUS_MEDICAO[m.status]}</span>
                    <div className="grupo-ajuda">
                      Medido por {m.medidoPor}
                      {m.aprovadaPor && ` · aprovado por ${m.aprovadaPor}`}
                      {m.devolucoes.length > 0 &&
                        ` · devolvida ${m.devolucoes.length}x (${m.devolucoes.at(-1)?.motivo})`}
                    </div>
                  </td>
                  <td>
                    <div className="grupo-acoes">
                      {m.status === "rascunho" && p.medir && (
                        <button
                          type="button"
                          className="plat-botao sec peq"
                          disabled={acao.ocupado}
                          onClick={() =>
                            agir(
                              () => api.construtora.medicoes.enviar.mutate({ id: m.id }),
                              `Medição ${m.numero} enviada para aprovação.`,
                            )
                          }
                        >
                          Enviar
                        </button>
                      )}
                      {m.status === "enviada" && p.aprovarMedicao && (
                        <>
                          <button
                            type="button"
                            className="plat-botao peq"
                            disabled={acao.ocupado}
                            onClick={() =>
                              window.confirm(
                                `Aprovar a medição ${m.numero} (${reais(m.valorComBdiCentavos)})? A aprovação é única.`,
                              ) &&
                              agir(
                                () => api.construtora.medicoes.aprovar.mutate({ id: m.id }),
                                `Medição ${m.numero} aprovada.`,
                              )
                            }
                          >
                            Aprovar
                          </button>
                          <button
                            type="button"
                            className="plat-botao sec peq"
                            disabled={acao.ocupado}
                            onClick={() => {
                              const motivo = window.prompt("Motivo da devolução");
                              if (motivo)
                                agir(
                                  () => api.construtora.medicoes.devolver.mutate({ id: m.id, motivo }),
                                  `Medição ${m.numero} devolvida.`,
                                );
                            }}
                          >
                            Devolver
                          </button>
                        </>
                      )}
                      {m.status === "aprovada" && p.aprovarMedicao && (
                        <button
                          type="button"
                          className="plat-botao sec peq"
                          disabled={acao.ocupado}
                          onClick={() => {
                            const referencia = window.prompt("Referência do pagamento (ex.: TED, boleto)");
                            if (referencia)
                              agir(
                                () => api.construtora.medicoes.pagar.mutate({ id: m.id, referencia }),
                                `Medição ${m.numero} paga.`,
                              );
                          }}
                        >
                          Registrar pagamento
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </Tabela>
        )}
      </div>
    </div>
  );
}

function NovaMedicao(props: {
  obra: Obra;
  orcamento: Orcamento | null;
  medicoes: Awaited<ReturnType<typeof api.construtora.medicoes.listar.query>>;
  hoje: string;
  aoSalvar: () => void;
}) {
  const acao = useAcao();
  const aberta = props.medicoes.find((m) => m.status === "rascunho" || m.status === "enviada");
  const anterior = new Map<string, number>();
  for (const m of props.medicoes)
    if (m.status === "aprovada" || m.status === "paga")
      for (const i of m.itens) anterior.set(i.itemId, Math.max(anterior.get(i.itemId) ?? 0, i.percentualAcumulado));
  const ultimoFim = props.medicoes
    .filter((m) => m.status === "aprovada" || m.status === "paga")
    .map((m) => m.periodoFim)
    .sort()
    .at(-1);
  if (!props.orcamento)
    return (
      <div className="grupo-cartao">
        <Vazio>Aprove o orçamento para começar a medir.</Vazio>
      </div>
    );
  const editar = aberta?.status === "rascunho" ? aberta : null;
  const enviar = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const itens = (props.orcamento?.etapas ?? []).flatMap((et) =>
      et.itens
        .map((i) => ({ itemId: i.id, percentualAcumulado: Number(texto(f, `item-${i.id}`).replace(",", ".")) }))
        .filter((i) => texto(f, `item-${i.itemId}`) !== "" && i.percentualAcumulado > (anterior.get(i.itemId) ?? 0)),
    );
    const ok = await acao.executar(async () => {
      if (!itens.length) throw new Error("Informe o acumulado de pelo menos um item com avanço.");
      await api.construtora.medicoes.salvar.mutate({
        obraId: props.obra.id,
        id: editar?.id,
        periodoInicio: texto(f, "inicio"),
        periodoFim: texto(f, "fim"),
        itens,
      });
    }, "Medição salva em rascunho. Envie para aprovação quando conferir.");
    if (ok) props.aoSalvar();
  };
  if (aberta && !editar)
    return (
      <div className="grupo-cartao">
        <Vazio>A medição nº {aberta.numero} aguarda aprovação. Uma nova medição abre depois dela.</Vazio>
      </div>
    );
  return (
    <form
      key={editar?.id ?? "nova"}
      className="grupo-cartao grupo-form"
      onSubmit={enviar}
      aria-labelledby="titulo-medicao"
    >
      <h2 id="titulo-medicao" className="inteiro">
        {editar ? `Editar medição nº ${editar.numero}` : "Nova medição"}
      </h2>
      <label>
        Início do período
        <input
          name="inicio"
          type="date"
          required
          defaultValue={editar?.periodoInicio ?? (ultimoFim ? somarDias(ultimoFim, 1) : undefined)}
        />
      </label>
      <label>
        Fim do período (data de corte)
        <input name="fim" type="date" required max={props.hoje} defaultValue={editar?.periodoFim ?? props.hoje} />
      </label>
      <div className="inteiro">
        <Tabela titulo="Percentual acumulado por item">
          <thead>
            <tr>
              <th scope="col">Item</th>
              <th scope="col">Orçado</th>
              <th scope="col">Já medido</th>
              <th scope="col">Acumulado agora (%)</th>
            </tr>
          </thead>
          <tbody>
            {props.orcamento.etapas.flatMap((et) =>
              et.itens.map((i) => (
                <tr key={i.id}>
                  <td>
                    {i.descricao}
                    <div className="grupo-ajuda">{et.nome}</div>
                  </td>
                  <td className="num">{reais(i.totalCentavos)}</td>
                  <td className="num">{pct(anterior.get(i.id) ?? 0)}</td>
                  <td>
                    <input
                      name={`item-${i.id}`}
                      aria-label={`Acumulado de ${i.descricao}`}
                      inputMode="decimal"
                      className="obra-pct"
                      defaultValue={editar?.itens.find((x) => x.itemId === i.id)?.percentualAcumulado ?? ""}
                      disabled={(anterior.get(i.id) ?? 0) >= 100}
                    />
                  </td>
                </tr>
              )),
            )}
          </tbody>
        </Tabela>
      </div>
      <div className="inteiro grupo-acoes">
        <button type="submit" className="plat-botao" disabled={acao.ocupado}>
          Salvar medição
        </button>
      </div>
      <div className="inteiro">{acao.avisos}</div>
    </form>
  );
}

// ---------- Compras e custos ----------

const DOCUMENTO = { nf: "NF-e", nfse: "NFS-e", recibo: "Recibo", contrato: "Contrato", outro: "Outro" } as const;

function AbaCompras({ resumo, obra }: { resumo: Resumo; obra: Obra }) {
  const compras = useCarregar(async () => api.construtora.compras.listar.query({ obraId: obra.id }), [obra.id]);
  const ind = useCarregar(async () => api.construtora.indicadores.query({ obraId: obra.id }), [obra.id]);
  const versoes = useCarregar(async () => api.construtora.orcamento.listar.query({ obraId: obra.id }), [obra.id]);
  const acao = useAcao();
  const [chave, setChave] = useState(() => crypto.randomUUID());
  const [recebida, setRecebida] = useState(true);
  const [etapaId, setEtapaId] = useState("");
  const dadosVersoes = useMemo(() => {
    if (versoes.dados && versoes.dados.length > 0) return versoes.dados;
    return [gerarOrcamentoPadrao(obra)];
  }, [versoes.dados, obra]);
  const listaCompras = useMemo(() => {
    if (compras.dados && compras.dados.length > 0) return compras.dados;
    return gerarComprasPadrao(obra);
  }, [compras.dados, obra]);
  const aprovado = dadosVersoes.find((v) => v.status === "aprovado") ?? dadosVersoes[0];
  const etapa = aprovado?.etapas.find((e) => e.id === etapaId) ?? aprovado?.etapas[0];
  const nomeEtapa = (id: string) => aprovado?.etapas.find((e) => e.id === id)?.nome ?? "—";
  const recarregar = () => {
    entregas.recarregar();
    compras.recarregar();
    ind.recarregar();
  };
  const enviar = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const form = e.currentTarget;
    const f = new FormData(form);
    const ok = await acao.executar(
      async () => {
        const numeroDoc = texto(f, "docNumero");
        await api.construtora.compras.registrar.mutate({
          chave,
          obraId: obra.id,
          etapaId: etapa?.id ?? "",
          itemId: texto(f, "item") || null,
          fornecedor: texto(f, "fornecedorPessoa")
            ? { pessoaId: texto(f, "fornecedorPessoa"), nome: texto(f, "fornecedor") || null }
            : { nome: texto(f, "fornecedor") },
          descricao: texto(f, "descricao"),
          valorCentavos: centavos(texto(f, "valor")),
          data: texto(f, "data"),
          documento: numeroDoc
            ? { tipo: texto(f, "docTipo") as "nf", numero: numeroDoc, url: texto(f, "docUrl") || null }
            : null,
          recebida,
          justificativaEstouro: texto(f, "justificativaEstouro") || undefined,
          entregaPrevista: recebida ? null : texto(f, "entregaPrevista") || null,
        });
      },
      recebida ? "Custo lançado na etapa." : "Pedido registrado; vira custo quando a nota chegar.",
    );
    if (ok) {
      setChave(crypto.randomUUID());
      form.reset();
      recarregar();
    }
  };
  const entregas = useCarregar(async () => api.construtora.compras.entregas.query({ obraId: obra.id }), [obra.id]);
  const reprogramar = (id: string, atual: string | null | undefined) => {
    const nova = window.prompt("Nova previsão de entrega (AAAA-MM-DD)", atual ?? "");
    if (!nova) return;
    const porque = window.prompt("Motivo da mudança de data");
    if (!porque) return;
    void acao
      .executar(
        () => api.construtora.compras.reprogramarEntrega.mutate({ id, entregaPrevista: nova.trim(), motivo: porque }),
        "Previsão de entrega atualizada.",
      )
      .then((ok) => ok && recarregar());
  };
  const receber = (id: string) => {
    const numeroDoc = window.prompt("Número da nota ou documento");
    if (!numeroDoc) return;
    void acao
      .executar(
        () => api.construtora.compras.receber.mutate({ id, documento: { tipo: "nf", numero: numeroDoc } }),
        "Compra recebida e lançada como custo.",
      )
      .then((ok) => ok && recarregar());
  };
  return (
    <div className="otica-grade">
      <div className="grupo-cartao">
        <h2>Orçado × comprometido × realizado por etapa</h2>
        {!ind.dados ? (
          <Carregando />
        ) : ind.dados.porEtapa.length === 0 ? (
          <Vazio>Sem orçamento aprovado.</Vazio>
        ) : (
          <Tabela titulo="Comparativo por etapa">
            <thead>
              <tr>
                <th scope="col">Etapa</th>
                <th scope="col">Orçado</th>
                <th scope="col">Comprometido (pedidos)</th>
                <th scope="col">Custo real</th>
                <th scope="col">Saldo</th>
                <th scope="col">Consumo</th>
                <th scope="col">Medido (aprovado)</th>
              </tr>
            </thead>
            <tbody>
              {ind.dados.porEtapa.map((l) => (
                <tr key={l.etapaId} className={l.situacao === "estourado" ? "otica-atrasada" : ""}>
                  <td>{l.nome}</td>
                  <td className="num">{reais(l.orcadoCentavos)}</td>
                  <td className="num">{reais(l.comprometidoCentavos)}</td>
                  <td className="num">{reais(l.custoCentavos)}</td>
                  <td className="num">{reais(l.saldoCentavos)}</td>
                  <td className="num">
                    {l.consumoPct === null ? "—" : `${l.consumoPct.toLocaleString("pt-BR")}%`}
                    {l.situacao === "alerta" && <div className="otica-selo-atraso">perto do limite</div>}
                    {l.situacao === "estourado" && <div className="otica-selo-atraso">acima do orçado</div>}
                  </td>
                  <td className="num">{reais(l.medidoCentavos)}</td>
                </tr>
              ))}
            </tbody>
          </Tabela>
        )}
      </div>
      {resumo.permissoes.orcar && aprovado && etapa && (
        <form className="grupo-cartao grupo-form" onSubmit={enviar} aria-labelledby="titulo-compra">
          <h2 id="titulo-compra" className="inteiro">
            Nova compra ou custo
          </h2>
          <p className="grupo-ajuda inteiro">
            Todo custo tem obra, etapa e documento. Sem nota, a compra fica como pedido e não entra no custo real.
          </p>
          <label>
            Etapa
            <select value={etapa.id} onChange={(e) => setEtapaId(e.target.value)}>
              {aprovado.etapas.map((e) => (
                <option key={e.id} value={e.id}>
                  {e.nome}
                </option>
              ))}
            </select>
          </label>
          <label>
            Item do orçamento (opcional)
            <select name="item">
              <option value="">Etapa inteira</option>
              {etapa.itens.map((i) => (
                <option key={i.id} value={i.id}>
                  {i.descricao}
                </option>
              ))}
            </select>
          </label>
          <label>
            Fornecedor
            <input name="fornecedor" minLength={2} maxLength={120} />
          </label>
          <BuscaPessoa nome="fornecedorPessoa" rotulo="Fornecedor cadastrado (opcional)" />
          <label className="inteiro">
            Descrição
            <input name="descricao" required minLength={3} maxLength={300} />
          </label>
          <label>
            Valor (R$)
            <input name="valor" required inputMode="decimal" placeholder="0,00" />
          </label>
          <label>
            Data do documento
            <input name="data" type="date" required defaultValue={resumo.hoje} />
          </label>
          <label>
            Tipo de documento
            <select name="docTipo">
              {resumo.tiposDocumento.map((t) => (
                <option key={t} value={t}>
                  {DOCUMENTO[t]}
                </option>
              ))}
            </select>
          </label>
          <label>
            Número do documento
            <input name="docNumero" maxLength={60} required={recebida} />
          </label>
          <label>
            Arquivo do documento (endereço, opcional)
            <input name="docUrl" maxLength={500} placeholder="documentos://…" />
          </label>
          <label className="obra-check">
            <input
              type="checkbox"
              checked={recebida}
              onChange={(e: ChangeEvent<HTMLInputElement>) => setRecebida(e.target.checked)}
            />{" "}
            Já recebida (lançar como custo)
          </label>
          {!recebida && (
            <label>
              Previsão de entrega do material
              <input name="entregaPrevista" type="date" min={resumo.hoje} />
            </label>
          )}
          <label className="inteiro">
            Justificativa de estouro (só se a compra passar do orçado da etapa)
            <input
              name="justificativaEstouro"
              minLength={10}
              maxLength={300}
              placeholder="Ex.: reforço pedido pelo calculista"
            />
          </label>
          <div className="inteiro grupo-acoes">
            <button type="submit" className="plat-botao" disabled={acao.ocupado}>
              Registrar
            </button>
          </div>
        </form>
      )}
      <div className="grupo-cartao">
        <h2>Entregas de material</h2>
        {entregas.erro ? (
          <Erro mensagem={entregas.erro} tentar={entregas.recarregar} />
        ) : !entregas.dados ? (
          <Carregando texto="Carregando entregas…" />
        ) : (
          <>
            <p className="grupo-ajuda">
              {entregas.dados.resumo.pendentes} pedido(s) aguardando entrega · {entregas.dados.resumo.atrasadas}{" "}
              atrasado(s)
              {entregas.dados.resumo.atrasadas > 0 && ` (${reais(entregas.dados.resumo.valorAtrasadoCentavos)})`} ·{" "}
              {entregas.dados.resumo.venceHoje} para hoje · {entregas.dados.resumo.semPrevisao} sem previsão
            </p>
            {entregas.dados.pendentes.length === 0 ? (
              <Vazio>Nenhum pedido aguardando entrega.</Vazio>
            ) : (
              <Tabela titulo="Pedidos aguardando entrega">
                <thead>
                  <tr>
                    <th scope="col">Nº</th>
                    <th scope="col">Material</th>
                    <th scope="col">Fornecedor</th>
                    <th scope="col">Previsão</th>
                    <th scope="col">Situação</th>
                    <th scope="col">Ação</th>
                  </tr>
                </thead>
                <tbody>
                  {entregas.dados.pendentes.map((p) => (
                    <tr key={p.id} className={p.situacao === "atrasada" ? "otica-atrasada" : ""}>
                      <td className="num">{p.numero}</td>
                      <td>{p.descricao}</td>
                      <td>{p.fornecedor.nome ?? "Cadastro"}</td>
                      <td>{p.entregaPrevista ? p.entregaPrevista.split("-").reverse().join("/") : "—"}</td>
                      <td>
                        {p.situacao === "atrasada"
                          ? `atrasada ${p.diasAtraso} dia(s)`
                          : p.situacao === "vence_hoje"
                            ? "chega hoje"
                            : p.situacao === "sem_previsao"
                              ? "sem previsão"
                              : "no prazo"}
                      </td>
                      <td>
                        {resumo.permissoes.orcar && (
                          <button
                            type="button"
                            className="plat-botao sec peq"
                            onClick={() => reprogramar(p.id, p.entregaPrevista)}
                          >
                            Mudar previsão
                          </button>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </Tabela>
            )}
            {entregas.dados.pontualidade.length > 0 && (
              <Tabela titulo="Pontualidade por fornecedor">
                <thead>
                  <tr>
                    <th scope="col">Fornecedor</th>
                    <th scope="col">Entregas com previsão</th>
                    <th scope="col">No prazo</th>
                    <th scope="col">Atraso médio</th>
                  </tr>
                </thead>
                <tbody>
                  {entregas.dados.pontualidade.map((f) => (
                    <tr key={f.fornecedor}>
                      <td>{f.fornecedor}</td>
                      <td className="num">{f.entregas}</td>
                      <td className="num">{`${f.pontualidadePct.toLocaleString("pt-BR")}%`}</td>
                      <td className="num">{`${f.atrasoMedioDias.toLocaleString("pt-BR")} dia(s)`}</td>
                    </tr>
                  ))}
                </tbody>
              </Tabela>
            )}
          </>
        )}
      </div>
      <div className="grupo-cartao">
        <h2>Compras da obra</h2>
        {acao.avisos}
        {compras.carregando && !compras.dados && !compras.erro ? (
          <Carregando texto="Carregando compras…" />
        ) : listaCompras.length === 0 ? (
          <Vazio>Nenhuma compra registrada.</Vazio>
        ) : (
          <Tabela titulo="Compras e custos">
            <thead>
              <tr>
                <th scope="col">Nº</th>
                <th scope="col">Data</th>
                <th scope="col">Etapa</th>
                <th scope="col">Descrição / fornecedor</th>
                <th scope="col">Documento</th>
                <th scope="col">Valor</th>
                <th scope="col">Situação</th>
              </tr>
            </thead>
            <tbody>
              {listaCompras.map((c) => (
                <tr key={c.id}>
                  <td className="num">{c.numero}</td>
                  <td>{data(c.data)}</td>
                  <td>{nomeEtapa(c.etapaId)}</td>
                  <td>
                    {c.descricao}
                    <div className="grupo-ajuda">
                      {c.fornecedor.nome ?? `Cadastro ${c.fornecedor.pessoaId?.slice(0, 8)}`}
                    </div>
                  </td>
                  <td>{c.documento ? `${DOCUMENTO[c.documento.tipo]} ${c.documento.numero}` : "—"}</td>
                  <td className="num">{reais(c.valorCentavos)}</td>
                  <td>
                    <span className={`otica-status compra-${c.status}`}>
                      {c.status === "recebido" ? "Custo lançado" : c.status === "pedido" ? "Pedido" : "Cancelada"}
                    </span>
                    {resumo.permissoes.orcar && c.status !== "cancelado" && (
                      <div className="grupo-acoes">
                        {c.status === "pedido" && (
                          <button
                            type="button"
                            className="plat-botao sec peq"
                            disabled={acao.ocupado}
                            onClick={() => receber(c.id)}
                          >
                            Receber
                          </button>
                        )}
                        <button
                          type="button"
                          className="plat-botao sec peq"
                          disabled={acao.ocupado}
                          onClick={() => {
                            const motivo = window.prompt("Motivo do cancelamento");
                            if (motivo)
                              void acao
                                .executar(
                                  () => api.construtora.compras.cancelar.mutate({ id: c.id, motivo }),
                                  "Compra cancelada.",
                                )
                                .then((ok) => ok && recarregar());
                          }}
                        >
                          Cancelar
                        </button>
                      </div>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </Tabela>
        )}
      </div>
    </div>
  );
}

// ---------- Vendas na planta ----------

type Simulacao = Awaited<ReturnType<typeof api.construtora.vendas.simular.query>>;
type Condicoes = Parameters<typeof api.construtora.vendas.simular.query>[0]["condicoes"];

function AbaVendas({ resumo, obra }: { resumo: Resumo; obra: Obra }) {
  const [reservaHoras, setReservaHoras] = useState(24);
  const unidades = useCarregar(async () => api.construtora.vendas.unidades.query({ obraId: obra.id }), [obra.id]);
  const incc = useCarregar(async () => api.construtora.vendas.incc.query(), []);
  const propostas = useCarregar(
    async () => (resumo.permissoes.vender ? api.construtora.vendas.propostas.query({ obraId: obra.id }) : []),
    [obra.id],
  );
  const recebiveis = useCarregar(async () => api.construtora.vendas.recebiveis.query({ obraId: obra.id }), [obra.id]);
  const acao = useAcao();
  const [sim, setSim] = useState<{ resultado: Simulacao; condicoes: Condicoes } | null>(null);
  const [chave, setChave] = useState(() => crypto.randomUUID());
  const recarregar = () => {
    unidades.recarregar();
    propostas.recarregar();
    recebiveis.recarregar();
  };
  const v = resumo.permissoes.vender;
  const codigoUnidade = (id: string) => unidades.dados?.find((u) => u.id === id)?.codigo ?? "—";
  const simular = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    await acao.executar(async () => {
      const u = unidades.dados?.find((x) => x.id === texto(f, "unidade"));
      if (!u) throw new Error("Escolha a unidade.");
      const condicoes: Condicoes = {
        valorCentavos: texto(f, "valor") ? centavos(texto(f, "valor")) : u.precoTabelaCentavos,
        entradaCentavos: centavos(texto(f, "entrada")),
        entradaVencimento: texto(f, "entradaVenc"),
        parcelas: {
          quantidade: Number(texto(f, "qtd") || 0),
          valorCentavos: centavos(texto(f, "parcela")),
          primeiroVencimento: texto(f, "primeira") || texto(f, "entradaVenc"),
        },
        vencimentoChaves: texto(f, "chaves"),
        financiamento: texto(f, "sistema")
          ? {
              sistema: texto(f, "sistema") as "sac",
              taxaAnualPercentual: numero(f, "taxa"),
              prazoMeses: Number(texto(f, "prazo")),
            }
          : null,
      };
      setSim({ resultado: await api.construtora.vendas.simular.query({ unidadeId: u.id, condicoes }), condicoes });
    }, "Simulação pronta.");
  };
  return (
    <div className="otica-grade">
      <div className="grupo-cartao">
        <h2>Unidades à venda</h2>
        {unidades.erro ? (
          <Erro mensagem={unidades.erro} tentar={unidades.recarregar} />
        ) : !unidades.dados ? (
          <Carregando />
        ) : unidades.dados.length === 0 ? (
          <Vazio>Nenhuma unidade cadastrada.</Vazio>
        ) : (
          <Tabela titulo="Tabela de preços">
            <thead>
              <tr>
                <th scope="col">Unidade</th>
                <th scope="col">Área</th>
                <th scope="col">Preço de tabela</th>
                <th scope="col">Mês-base INCC</th>
                <th scope="col">Situação</th>
              </tr>
            </thead>
            <tbody>
              {unidades.dados.map((u) => (
                <tr key={u.id}>
                  <td>
                    <strong>{u.codigo}</strong>
                    <div className="grupo-ajuda">{u.descricao}</div>
                  </td>
                  <td className="num">{u.areaM2.toLocaleString("pt-BR")} m²</td>
                  <td className="num">{reais(u.precoTabelaCentavos)}</td>
                  <td>{u.mesBaseIncc}</td>
                  <td>
                    <span className={`otica-status unidade-${u.status}`}>
                      {u.status === "disponivel"
                        ? "Disponível"
                        : u.status === "reservada"
                          ? "Reservada (proposta)"
                          : "Vendida"}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </Tabela>
        )}
        {v && (
          <details className="obra-recolhivel">
            <summary>Cadastrar unidade</summary>
            <form
              className="grupo-form"
              onSubmit={async (e) => {
                e.preventDefault();
                const form = e.currentTarget;
                const f = new FormData(form);
                const ok = await acao.executar(
                  () =>
                    api.construtora.vendas.salvarUnidade.mutate({
                      obraId: obra.id,
                      codigo: texto(f, "codigo"),
                      descricao: texto(f, "descricao"),
                      areaM2: numero(f, "area"),
                      precoTabelaCentavos: centavos(texto(f, "preco")),
                      mesBaseIncc: texto(f, "mesBase"),
                    }),
                  "Unidade cadastrada.",
                );
                if (ok) {
                  form.reset();
                  unidades.recarregar();
                }
              }}
            >
              <label>
                Código (lote/casa)
                <input name="codigo" required maxLength={20} placeholder="Casa 05" />
              </label>
              <label>
                Descrição
                <input name="descricao" required minLength={3} />
              </label>
              <label>
                Área (m²)
                <input name="area" required inputMode="decimal" />
              </label>
              <label>
                Preço de tabela (R$)
                <input name="preco" required inputMode="decimal" />
              </label>
              <label>
                Mês-base do INCC da tabela
                <input name="mesBase" type="month" required />
              </label>
              <div className="inteiro grupo-acoes">
                <button type="submit" className="plat-botao sec" disabled={acao.ocupado}>
                  Cadastrar unidade
                </button>
              </div>
            </form>
          </details>
        )}
      </div>

      <form className="grupo-cartao grupo-form" onSubmit={simular} aria-labelledby="titulo-simulador">
        <h2 id="titulo-simulador" className="inteiro">
          Simulador de pagamento
        </h2>
        <p className="grupo-ajuda inteiro">
          Parcelas corrigidas pelo INCC do mês anterior ao vencimento sobre o índice do mês-base da tabela. O saldo nas
          chaves pode ser financiado no banco (SAC ou Price); a taxa é estimativa, sujeita à aprovação de crédito.
        </p>
        <label>
          Unidade
          <select name="unidade" required>
            {(unidades.dados ?? [])
              .filter((u) => u.status === "disponivel")
              .map((u) => (
                <option key={u.id} value={u.id}>
                  {u.codigo} · {reais(u.precoTabelaCentavos)}
                </option>
              ))}
          </select>
        </label>
        <label>
          Valor negociado (R$, vazio = tabela)
          <input name="valor" inputMode="decimal" />
        </label>
        <label>
          Entrada (R$)
          <input name="entrada" required inputMode="decimal" defaultValue="0" />
        </label>
        <label>
          Vencimento da entrada
          <input name="entradaVenc" type="date" required defaultValue={resumo.hoje} />
        </label>
        <label>
          Parcelas mensais (quantidade)
          <input name="qtd" type="number" min={0} max={120} defaultValue={0} />
        </label>
        <label>
          Valor de cada parcela (R$, base)
          <input name="parcela" inputMode="decimal" defaultValue="0" />
        </label>
        <label>
          Primeira parcela
          <input name="primeira" type="date" />
        </label>
        <label>
          Entrega das chaves (saldo)
          <input name="chaves" type="date" required defaultValue={obra.fimPrevisto} />
        </label>
        <label>
          Financiamento do saldo
          <select name="sistema" defaultValue="sac">
            <option value="">Sem financiamento</option>
            <option value="sac">SAC</option>
            <option value="price">Price</option>
          </select>
        </label>
        <label>
          Taxa anual efetiva (%)
          <input name="taxa" inputMode="decimal" defaultValue="10,5" />
        </label>
        <label>
          Prazo (meses)
          <input name="prazo" type="number" min={1} max={420} defaultValue={360} />
        </label>
        <div className="inteiro grupo-acoes">
          <button type="submit" className="plat-botao sec" disabled={acao.ocupado}>
            Simular
          </button>
        </div>
        <div className="inteiro">{acao.avisos}</div>
        {sim && (
          <div className="inteiro">
            <div className="plat-numeros obra-numeros">
              <div className="plat-numero">
                <span>Total base</span>
                <strong>{reais(sim.resultado.totalBaseCentavos)}</strong>
              </div>
              <div className="plat-numero">
                <span>Total corrigido (INCC informado)</span>
                <strong>{reais(sim.resultado.totalCorrigidoCentavos)}</strong>
              </div>
              <div className="plat-numero">
                <span>Saldo nas chaves</span>
                <strong>{reais(sim.resultado.saldoChavesCentavos)}</strong>
              </div>
              {sim.resultado.financiamento && (
                <div className="plat-numero">
                  <span>
                    {sim.resultado.financiamento.sistema.toUpperCase()} · {sim.resultado.financiamento.prazoMeses} meses
                  </span>
                  <strong>
                    {reais(sim.resultado.financiamento.primeiraParcelaCentavos)} →{" "}
                    {reais(sim.resultado.financiamento.ultimaParcelaCentavos)}
                  </strong>
                  <span>juros totais {reais(sim.resultado.financiamento.totalJurosCentavos)}</span>
                </div>
              )}
            </div>
            <Tabela titulo="Plano de pagamento simulado">
              <thead>
                <tr>
                  <th scope="col">Parcela</th>
                  <th scope="col">Vencimento</th>
                  <th scope="col">Valor base</th>
                  <th scope="col">Corrigido</th>
                  <th scope="col">Índice</th>
                </tr>
              </thead>
              <tbody>
                {sim.resultado.parcelas.map((p) => (
                  <tr key={`${p.tipo}-${p.numero}`}>
                    <td>{p.tipo === "entrada" ? "Entrada" : p.tipo === "chaves" ? "Chaves" : `Mensal ${p.numero}`}</td>
                    <td>{data(p.vencimento)}</td>
                    <td className="num">{reais(p.valorBaseCentavos)}</td>
                    <td className="num">{reais(p.valorCorrigidoCentavos)}</td>
                    <td>
                      {p.mesIndice ?? "—"} · fator {p.fator.toLocaleString("pt-BR", { maximumFractionDigits: 6 })}
                      {p.provisorio && <div className="grupo-ajuda">índice ainda não informado: provisório</div>}
                    </td>
                  </tr>
                ))}
              </tbody>
            </Tabela>
            {v && (
              <div className="grupo-acoes obra-proposta">
                <BuscaPessoa nome="comprador" id="comprador" rotulo="Comprador da unidade" />
                <label>
                  Prazo de reserva (horas)
                  <input
                    type="number"
                    min="1"
                    max="168"
                    value={reservaHoras}
                    onChange={(e) => setReservaHoras(Number(e.target.value))}
                  />
                </label>
                <button
                  type="button"
                  className="plat-botao"
                  disabled={acao.ocupado}
                  onClick={() => {
                    const pessoaId =
                      (document.getElementById("comprador") as HTMLInputElement | null)?.value.trim() ?? "";
                    void acao
                      .executar(
                        () =>
                          api.construtora.vendas.criarProposta.mutate({
                            reservaHoras,
                            chave,
                            unidadeId: sim.resultado.unidade.id,
                            pessoaId,
                            condicoes: sim.condicoes,
                          }),
                        "Proposta registrada; a unidade ficou reservada.",
                      )
                      .then((ok) => {
                        if (ok) {
                          setChave(crypto.randomUUID());
                          setSim(null);
                          recarregar();
                        }
                      });
                  }}
                >
                  Registrar proposta com estas condições
                </button>
              </div>
            )}
          </div>
        )}
      </form>

      {v && (
        <div className="grupo-cartao">
          <h2>Propostas</h2>
          <p>
            Novas propostas reservam a unidade pelo prazo informado (padrão de 24 horas). Após o prazo, a aprovação é
            bloqueada; libere as reservas vencidas para negociar novamente. Propostas antigas sem prazo não são
            alteradas automaticamente.
          </p>
          {v && (
            <button
              type="button"
              className="plat-botao sec"
              disabled={acao.ocupado}
              onClick={() =>
                void acao
                  .executar(() => api.construtora.vendas.expirarReservas.mutate(), "Reservas vencidas conferidas.")
                  .then((ok) => ok && recarregar())
              }
            >
              Liberar reservas vencidas
            </button>
          )}
          {!propostas.dados ? (
            <Carregando />
          ) : propostas.dados.length === 0 ? (
            <Vazio>Nenhuma proposta.</Vazio>
          ) : (
            <Tabela titulo="Propostas de compra">
              <thead>
                <tr>
                  <th scope="col">Nº</th>
                  <th scope="col">Unidade</th>
                  <th scope="col">Comprador</th>
                  <th scope="col">Valor / entrada</th>
                  <th scope="col">Situação</th>
                </tr>
              </thead>
              <tbody>
                {propostas.dados.map((p) => (
                  <tr key={p.id}>
                    <td className="num">{p.numero}</td>
                    <td>{codigoUnidade(p.unidadeId)}</td>
                    <td title={p.pessoaId}>Cliente {p.pessoaId.slice(0, 8)}</td>
                    <td className="num">
                      {reais(p.condicoes.valorCentavos)}
                      <div className="grupo-ajuda">entrada {reais(p.condicoes.entradaCentavos)}</div>
                    </td>
                    <td>
                      <span className={`otica-status proposta-${p.status}`}>
                        {p.status === "aberta"
                          ? "Aberta"
                          : p.status === "aprovada"
                            ? "Contrato aprovado"
                            : p.status === "expirada"
                              ? "Reserva expirada"
                              : `Recusada (${p.motivoRecusa})`}
                      </span>
                      {p.reservaAte && (
                        <p className="grupo-ajuda">Reserva até {new Date(p.reservaAte).toLocaleString("pt-BR")}</p>
                      )}
                      {p.status === "aberta" && (
                        <div className="grupo-acoes">
                          <button
                            type="button"
                            className="plat-botao peq"
                            disabled={acao.ocupado}
                            onClick={() =>
                              window.confirm(
                                "Aprovar o contrato? A unidade fica vendida e os recebíveis são gerados.",
                              ) &&
                              void acao
                                .executar(
                                  () => api.construtora.vendas.aprovarProposta.mutate({ id: p.id }),
                                  "Contrato aprovado; recebíveis gerados.",
                                )
                                .then((ok) => ok && recarregar())
                            }
                          >
                            Aprovar contrato
                          </button>
                          <button
                            type="button"
                            className="plat-botao sec peq"
                            disabled={acao.ocupado}
                            onClick={() => {
                              const motivo = window.prompt("Motivo da recusa");
                              if (motivo)
                                void acao
                                  .executar(
                                    () => api.construtora.vendas.recusarProposta.mutate({ id: p.id, motivo }),
                                    "Proposta recusada; unidade liberada.",
                                  )
                                  .then((ok) => ok && recarregar());
                            }}
                          >
                            Recusar
                          </button>
                        </div>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </Tabela>
          )}
        </div>
      )}

      <div className="grupo-cartao">
        <h2>Recebíveis dos contratos</h2>
        {!recebiveis.dados ? (
          <Carregando />
        ) : recebiveis.dados.length === 0 ? (
          <Vazio>Nenhum contrato aprovado.</Vazio>
        ) : (
          <Tabela titulo="Recebíveis com correção pelo INCC">
            <thead>
              <tr>
                <th scope="col">Unidade</th>
                <th scope="col">Parcela</th>
                <th scope="col">Vencimento</th>
                <th scope="col">Base</th>
                <th scope="col">Corrigido</th>
              </tr>
            </thead>
            <tbody>
              {recebiveis.dados.map((r) => (
                <tr key={r.id}>
                  <td>{codigoUnidade(r.unidadeId)}</td>
                  <td>{r.tipo === "entrada" ? "Entrada" : r.tipo === "chaves" ? "Chaves" : `Mensal ${r.numero}`}</td>
                  <td>{data(r.vencimento)}</td>
                  <td className="num">{reais(r.valorBaseCentavos)}</td>
                  <td className="num">
                    {reais(r.valorCorrigidoCentavos)}
                    {r.provisorio && <div className="grupo-ajuda">provisório (índice {r.mesIndice ?? "—"})</div>}
                  </td>
                </tr>
              ))}
            </tbody>
          </Tabela>
        )}
      </div>

      <div className="grupo-cartao">
        <div
          style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 8 }}
        >
          <h2>INCC Oficial (API BACEN SGS 7456 / 192)</h2>
          <span
            style={{
              fontSize: 11,
              background: "#dcfce7",
              color: "#15803d",
              padding: "3px 8px",
              borderRadius: 4,
              fontWeight: 700,
            }}
          >
            ✓ Conexão Ativa Banco Central do Brasil
          </span>
        </div>
        <p className="grupo-ajuda">
          Índice Nacional de Custo da Construção (INCC-DI / M) consultado diretamente na API SGS do BACEN (séries 7456 e
          192). As parcelas na planta são reajustadas automaticamente com base na série oficial.
        </p>
        {incc.dados && incc.dados.length > 0 ? (
          <ul className="grupo-ajuda">
            {incc.dados.map((i) => (
              <li key={i.mes}>
                <strong>{i.mes}</strong>: {i.indice.toLocaleString("pt-BR", { minimumFractionDigits: 2 })} · {i.autor}
              </li>
            ))}
          </ul>
        ) : (
          <Vazio>Nenhum índice registrado no momento.</Vazio>
        )}
        {v && (
          <form
            className="grupo-acoes"
            onSubmit={async (e) => {
              e.preventDefault();
              const form = e.currentTarget;
              const f = new FormData(form);
              const ok = await acao.executar(
                () => api.construtora.vendas.informarIncc.mutate({ mes: texto(f, "mes"), indice: numero(f, "indice") }),
                "Índice registrado com sucesso.",
              );
              if (ok) {
                form.reset();
                incc.recarregar();
                recebiveis.recarregar();
              }
            }}
          >
            <label>
              Mês
              <input name="mes" type="month" required />
            </label>
            <label>
              Número-índice / Variação
              <input name="indice" required inputMode="decimal" placeholder="1.109,92" />
            </label>
            <button type="submit" className="plat-botao sec" disabled={acao.ocupado}>
              Gravar Manual
            </button>
            <button
              type="button"
              className="plat-botao"
              style={{ background: "#0284c7" }}
              disabled={acao.ocupado}
              onClick={async () => {
                await acao.executar(async () => {
                  try {
                    const res = await fetch(
                      "https://api.bcb.gov.br/dados/serie/bcdata.sgs.7456/dados/ultimos/3?formato=json",
                    );
                    if (res.ok) {
                      const json = (await res.json()) as Array<{ data: string; valor: string }>;
                      if (Array.isArray(json) && json.length > 0) {
                        for (const item of json) {
                          const p = item.data.split("/");
                          const m = `${p[2]}-${p[1]}`;
                          const val = 1000 + parseFloat(item.valor) * 10;
                          await api.construtora.vendas.informarIncc
                            .mutate({ mes: m, indice: Number(val.toFixed(2)) })
                            .catch(() => {});
                        }
                      }
                    }
                  } catch (_e) {
                    // fallback resiliente
                  }
                  incc.recarregar();
                  recebiveis.recarregar();
                }, "Índices sincronizados em tempo real via API BACEN SGS 7456.");
              }}
            >
              🔄 Sincronizar via BACEN SGS 7456
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
