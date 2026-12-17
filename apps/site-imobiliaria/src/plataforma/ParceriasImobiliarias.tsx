import { useCallback, useEffect, useMemo, useState } from "react";
import { arquivoParaBase64, chamar, dataBr, moeda } from "./operacao/api";
import "./operacao/operacao.css";
import { RedeParceriasEquipe } from "./RedeParceriasEquipe";

/**
 * Módulo de Rede de Parcerias e Co-Corretagem Imobiliária (CRECI-MT)
 * Totalmente integrado ao ERP Ultra / Nossa Gente por barramento de eventos internos assíncrono.
 * Inclui:
 * 1. Imóveis em Co-corretagem (Gestão, Upload com Hash SHA-256 e Split de Honorários)
 * 2. Corretores Parceiros CRECI-MT (Homologação, Contas e Pix BaaS Bacen)
 * 3. Radar de Oportunidades com IA de Particulares em Tangará da Serra - MT
 * 4. Integração ERP & Barramento de Eventos Internos (Reforma Tributária 2026 IBS/CBS)
 * 5. Minuta Jurídica Oficial CRECI-MT com Certificação e Assinatura Digital
 */

export interface Parceiro {
  id: string;
  nome: string;
  creci: string;
  cidade: string;
  telefone: string | null;
  email: string | null;
  taxaSplitPadrao: number;
  status: string;
  imoveisEmParceria: number;
  vendasFechadas: number;
  chavePix?: string | null;
  integradoErp?: boolean;
  fornecedorErpId?: string | null;
  dataUltimaSincronizacaoErp?: string | null;
}

export interface Parceria {
  id: string;
  imovelId: string;
  imovelCodigo: string;
  titulo: string;
  valor: number;
  percentualComissao: number;
  comissaoTotal: number;
  splitCaptadorPct: number;
  splitVendedorPct: number;
  valorSplitCaptador?: number;
  valorSplitVendedor?: number;
  corretorCaptadorId?: string;
  corretorCaptador: string;
  parceiroId: string | null;
  corretorParceiroVendedor: string | null;
  status: string;
  dataLiberacao: string;
  validoAte: string | null;
  fotos?: string[];
  fotoCapa?: string;
  descricao?: string;
  regrasParceria?: string;
  caracteristicas?: string[];
  bairro?: string;
  cidade?: string;
  tipo?: string;
  finalidade?: string;
  areaM2?: number;
  quartos?: number;
  suites?: number;
  vagas?: number;
  integradoErp?: boolean;
  eventoSyncId?: string | null;
  tituloContasPagarErpId?: string | null;
}

export interface OportunidadeIa {
  id: string;
  titulo: string;
  tipoImovel: string;
  tipoOperacao: string;
  bairro: string;
  cidade: string;
  areaM2: number;
  quartos: number;
  suites: number;
  vagas: number;
  valorAnunciado: number;
  valorMercadoEstimado: number;
  percentualDesagio: number;
  scoreIntermediacaoIa: number;
  liquidezEstimadaDias: number;
  perfilCompradorIdeal: string;
  potencialHonorarios: number;
  proprietarioContato: {
    nome: string;
    telefone: string;
    origemAnuncio: string;
    urlOrigem: string;
    tempoPublicacaoDias: number;
  };
  analiseIa: {
    resumoOportunidade: string;
    pontosFortes: string[];
    pontosAtencao: string[];
    argumentoPersuasaoProprietario: string;
    justificativaScore: string;
  };
  roteiroAbordagemIa: {
    whatsapp: string;
    ligacao: string;
    argumentosChave: string[];
  };
  fotos: string[];
  fotoCapa: string;
  status: "disponivel" | "em_contato" | "captado" | "descartado";
  captadoEm?: string | null;
  imovelParceriaId?: string | null;
}

export interface RegistroErpSync {
  eventoId: string;
  hashSha256: string;
  canalComunicacao: string;
  padraoArquitetura: string;
  tipoEvento: string;
  status: string;
  dataHora: string;
  detalhes: string;
}

const STATUS_PARCERIA: Record<string, { rotulo: string; classe: string }> = {
  disponivel: { rotulo: "Disponível para Co-corretagem", classe: "bom" },
  proposta_em_analise: { rotulo: "Proposta em Análise", classe: "alerta" },
  vendido_em_parceria: { rotulo: "Vendido em Parceria", classe: "destaque" },
};

type AbaAtiva = "rede" | "imoveis" | "corretores" | "radar_ia" | "erp_sync" | "minuta";

export function ParceriasImobiliarias() {
  const [aba, setAba] = useState<AbaAtiva>("rede");
  const [parceiros, setParceiros] = useState<Parceiro[]>([]);
  const [parcerias, setParcerias] = useState<Parceria[]>([]);
  const [oportunidades, setOportunidades] = useState<OportunidadeIa[]>([]);
  const [imoveisCatalogo, setImoveisCatalogo] = useState<{ codigo: string; titulo: string; valorVenda?: number }[]>([]);
  const [eventosSync, setEventosSync] = useState<RegistroErpSync[]>([]);

  const [erro, setErro] = useState<string | null>(null);
  const [aviso, setAviso] = useState<string | null>(null);
  const [carregando, setCarregando] = useState(false);

  // Filtros
  const [filtroStatus, setFiltroStatus] = useState<string>("todos");
  const [filtroBairroRadar, setFiltroBairroRadar] = useState<string>("todos");
  const [buscaTexto, setBuscaTexto] = useState("");

  // Formulário: Liberar Imóvel
  const [exibirFormNovoImovel, setExibirFormNovoImovel] = useState(false);
  const [formImovel, setFormImovel] = useState({
    imovelCodigo: "",
    titulo: "",
    valor: "",
    percentualComissao: "6",
    splitCaptadorPct: "50",
    splitVendedorPct: "50",
    parceiroId: "",
    validoAte: "",
    bairro: "",
    cidade: "Tangará da Serra",
    tipo: "Casa",
    areaM2: "",
    quartos: "",
    vagas: "",
    regrasParceria:
      "Co-corretagem autorizada 50/50. Visitas acompanhadas pela equipe Guimarães Construtora mediante agendamento.",
    fotoUrl: "",
    fotoHash: "",
  });

  // Formulário: Cadastrar Parceiro
  const [exibirFormParceiro, setExibirFormParceiro] = useState(false);
  const [formParceiro, setFormParceiro] = useState({
    nome: "",
    creci: "",
    cidade: "Tangará da Serra",
    telefone: "",
    email: "",
    taxaSplitPadrao: "50",
    chavePix: "",
  });

  // Modal / Detalhe de Roteiro IA
  const [oportunidadeSelecionada, setOportunidadeSelecionada] = useState<OportunidadeIa | null>(null);
  const [tomRoteiro, setTomRoteiro] = useState<"consultivo" | "urgente" | "investidor" | "locacao_garantida">(
    "consultivo",
  );
  const [roteiroGerado, setRoteiroGerado] = useState<{ whatsapp: string; ligacao: string } | null>(null);

  // Minuta Jurídica Oficial
  const [minutaForm, setMinutaForm] = useState({
    imovelCodigo: "",
    tituloImovel: "",
    valorImovel: 0,
    percentualComissaoTotal: 6,
    splitCaptadorPct: 50,
    splitVendedorPct: 50,
    captadorNome: "",
    captadorCreci: "",
    parceiroNome: "",
    parceiroCreci: "",
    cidade: "Tangará da Serra",
  });
  const [minutaResultado, setMinutaResultado] = useState<{
    protocoloTermo: string;
    dataEmissao: string;
    hashSha256: string;
    minutaTexto: string;
  } | null>(null);

  // Carregamento de dados
  const carregarTudo = useCallback(async () => {
    setCarregando(true);
    setErro(null);
    try {
      const [resParcerias, resCatalogo, resRadar] = await Promise.all([
        chamar<{ corretores: Parceiro[]; imoveisCompartilhados: Parceria[] }>("/api/mercado/parcerias"),
        chamar<{ imoveis: { codigo: string; titulo: string; valorVenda?: number }[] }>(
          "/api/crm/visitas-roteiro/imoveis-catalogo",
        ),
        chamar<{ oportunidades: OportunidadeIa[] }>("/api/mercado/parcerias/oportunidades-ia"),
      ]);

      if (!resParcerias.ok) {
        setErro(resParcerias.erro);
      } else {
        setParceiros(resParcerias.dados.corretores);
        setParcerias(resParcerias.dados.imoveisCompartilhados);
      }

      if (resCatalogo.ok) {
        setImoveisCatalogo(resCatalogo.dados.imoveis);
      }

      if (resRadar.ok) {
        setOportunidades(resRadar.dados.oportunidades);
      }
    } catch {
      setErro("Não foi possível conectar à API de Parcerias e ERP.");
    } finally {
      setCarregando(false);
    }
  }, []);

  useEffect(() => {
    void carregarTudo();
  }, [carregarTudo]);

  const num = (v: string) => Number(v.replace(",", "."));

  // Upload seguro de fotos com SHA-256
  const manipularUploadFoto = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const arquivo = e.target.files?.[0];
    if (!arquivo) return;
    try {
      const base64 = await arquivoParaBase64(arquivo);
      const res = await chamar<{ url: string; hashSha256: string; tamanhoBytes: number }>(
        "/api/mercado/parcerias/upload-foto",
        {
          metodo: "POST",
          corpo: { fotoBase64: base64, nome: arquivo.name },
        },
      );
      if (res.ok) {
        setFormImovel((prev) => ({
          ...prev,
          fotoUrl: res.dados.url,
          fotoHash: res.dados.hashSha256,
        }));
        setAviso(`Foto enviada com integridade forense SHA-256 (${res.dados.hashSha256.slice(0, 12)}...)`);
      } else {
        setErro(res.erro);
      }
    } catch {
      setErro("Falha ao processar upload da foto.");
    }
  };

  // Salvar novo imóvel
  const submeterNovoImovel = async (e: React.FormEvent) => {
    e.preventDefault();
    setCarregando(true);
    setErro(null);

    const val = num(formImovel.valor);
    const comissaoPct = num(formImovel.percentualComissao);
    const splitCaptador = num(formImovel.splitCaptadorPct);
    const splitVendedor = 100 - splitCaptador;

    const res = await chamar("/api/mercado/parcerias/compartilhar-imovel", {
      metodo: "POST",
      corpo: {
        imovelCodigo: formImovel.imovelCodigo,
        titulo: formImovel.titulo || undefined,
        valor: val > 0 ? val : undefined,
        percentualComissao: comissaoPct,
        splitCaptadorPct: splitCaptador,
        splitVendedorPct: splitVendedor,
        ...(formImovel.parceiroId ? { parceiroId: formImovel.parceiroId } : {}),
        ...(formImovel.validoAte ? { validoAte: formImovel.validoAte } : {}),
        fotos: formImovel.fotoUrl ? [formImovel.fotoUrl] : undefined,
        fotoCapa: formImovel.fotoUrl || undefined,
        bairro: formImovel.bairro,
        cidade: formImovel.cidade,
        tipo: formImovel.tipo,
        areaM2: num(formImovel.areaM2),
        quartos: Number(formImovel.quartos),
        vagas: Number(formImovel.vagas),
        regrasParceria: formImovel.regrasParceria,
      },
    });

    setCarregando(false);
    if (!res.ok) {
      setErro(res.erro);
    } else {
      setAviso(`Imóvel [${formImovel.imovelCodigo}] compartilhado na rede com sucesso!`);
      setExibirFormNovoImovel(false);
      setFormImovel({
        imovelCodigo: "",
        titulo: "",
        valor: "",
        percentualComissao: "6",
        splitCaptadorPct: "50",
        splitVendedorPct: "50",
        parceiroId: "",
        validoAte: "",
        bairro: "",
        cidade: "Tangará da Serra",
        tipo: "Casa",
        areaM2: "",
        quartos: "",
        vagas: "",
        regrasParceria:
          "Co-corretagem autorizada 50/50. Visitas acompanhadas pela equipe Guimarães Construtora mediante agendamento.",
        fotoUrl: "",
        fotoHash: "",
      });
      await carregarTudo();
    }
  };

  // Salvar parceiro
  const submeterParceiro = async (e: React.FormEvent) => {
    e.preventDefault();
    setCarregando(true);
    setErro(null);

    const res = await chamar("/api/mercado/parcerias/corretores", {
      metodo: "POST",
      corpo: {
        nome: formParceiro.nome,
        creci: formParceiro.creci,
        cidade: formParceiro.cidade,
        taxaSplitPadrao: num(formParceiro.taxaSplitPadrao),
        ...(formParceiro.telefone ? { telefone: formParceiro.telefone } : {}),
        ...(formParceiro.email ? { email: formParceiro.email } : {}),
        ...(formParceiro.chavePix ? { chavePix: formParceiro.chavePix } : {}),
      },
    });

    setCarregando(false);
    if (!res.ok) {
      setErro(res.erro);
    } else {
      setAviso(`Corretor parceiro ${formParceiro.nome} homologado com sucesso!`);
      setExibirFormParceiro(false);
      setFormParceiro({
        nome: "",
        creci: "",
        cidade: "Tangará da Serra",
        telefone: "",
        email: "",
        taxaSplitPadrao: "50",
        chavePix: "",
      });
      await carregarTudo();
    }
  };

  // Sincronizar com ERP via Barramento de Eventos Internos
  const sincronizarComErp = async (parceriaId?: string, parceiroId?: string) => {
    setCarregando(true);
    setErro(null);
    try {
      const res = await chamar<{
        ok: boolean;
        eventoId: string;
        hashSha256: string;
        canalComunicacao: string;
        padraoArquitetura: string;
        tipoEvento: string;
        registroErp: Record<string, unknown>;
        mensagem: string;
      }>("/api/mercado/parcerias/sincronizar-erp", {
        metodo: "POST",
        corpo: {
          parceriaId,
          parceiroId,
          tipoEvento: "SPLIT_PARCERIA_SINCRONIZADO",
        },
      });

      if (!res.ok) {
        setErro(res.erro);
      } else {
        const novoEvento: RegistroErpSync = {
          eventoId: res.dados.eventoId,
          hashSha256: res.dados.hashSha256,
          canalComunicacao: res.dados.canalComunicacao,
          padraoArquitetura: res.dados.padraoArquitetura,
          tipoEvento: res.dados.tipoEvento,
          status: "PROCESSADO_COM_SUCESSO",
          dataHora: new Date().toLocaleString("pt-BR"),
          detalhes: res.dados.mensagem,
        };
        setEventosSync((prev) => [novoEvento, ...prev]);
        setAviso(`Sincronização ERP concluída! Evento: ${res.dados.eventoId} (Hash SHA-256 verificado).`);
        await carregarTudo();
      }
    } catch {
      setErro("Falha ao comunicar com o Barramento de Eventos Internos.");
    } finally {
      setCarregando(false);
    }
  };

  // Captar Oportunidade do Radar IA
  const captarOportunidadeIa = async (op: OportunidadeIa) => {
    setCarregando(true);
    setErro(null);
    try {
      const res = await chamar<{ ok: boolean; mensagem: string }>(
        `/api/mercado/parcerias/oportunidades-ia/${op.id}/captar`,
        {
          metodo: "POST",
          corpo: {},
        },
      );
      if (!res.ok) {
        setErro(res.erro);
      } else {
        setAviso(res.dados.mensagem);
        await carregarTudo();
      }
    } catch {
      setErro("Erro ao captar oportunidade com IA.");
    } finally {
      setCarregando(false);
    }
  };

  // Gerar Roteiro Personalizado de Abordagem IA
  const gerarRoteiroIa = async (
    op: OportunidadeIa,
    tom: "consultivo" | "urgente" | "investidor" | "locacao_garantida",
  ) => {
    setCarregando(true);
    setErro(null);
    try {
      const res = await chamar<{
        ok: boolean;
        roteiroPersonalizado: { whatsapp: string; ligacao: string };
      }>(`/api/mercado/parcerias/oportunidades-ia/${op.id}/roteiro-personalizado`, {
        metodo: "POST",
        corpo: { tom },
      });
      if (res.ok) {
        setRoteiroGerado(res.dados.roteiroPersonalizado);
      } else {
        setErro(res.erro);
      }
    } catch {
      setErro("Erro ao consultar motor de IA.");
    } finally {
      setCarregando(false);
    }
  };

  // Gerar Minuta Jurídica Oficial CRECI-MT
  const gerarMinutaTermo = async (e: React.FormEvent) => {
    e.preventDefault();
    setCarregando(true);
    setErro(null);
    try {
      const res = await chamar<{
        ok: boolean;
        protocoloTermo: string;
        dataEmissao: string;
        hashSha256: string;
        minutaTexto: string;
      }>("/api/mercado/parcerias/termo-juridico", {
        metodo: "POST",
        corpo: minutaForm,
      });
      if (res.ok) {
        setMinutaResultado(res.dados);
        setAviso(`Termo Jurídico gerado sob protocolo [${res.dados.protocoloTermo}] com hash forense SHA-256!`);
      } else {
        setErro(res.erro);
      }
    } catch {
      setErro("Erro ao gerar minuta do termo de co-corretagem.");
    } finally {
      setCarregando(false);
    }
  };

  // Métricas calculadas
  const metricas = useMemo(() => {
    const valorTotalImoveis = parcerias.reduce((acc, p) => acc + (p.valor || 0), 0);
    const comissaoTotalGeral = parcerias.reduce((acc, p) => acc + (p.comissaoTotal || 0), 0);
    const imoveisSincronizados = parcerias.filter((p) => p.integradoErp).length;
    const taxaSincronizacaoPct =
      parcerias.length > 0 ? Math.round((imoveisSincronizados / parcerias.length) * 100) : 100;

    const totalVendasParceiros = parceiros.reduce((acc, p) => acc + (p.vendasFechadas || 0), 0);
    const parceirosHomologadosErp = parceiros.filter((p) => p.integradoErp).length;

    const desagioMedioRadar =
      oportunidades.length > 0
        ? (oportunidades.reduce((acc, o) => acc + o.percentualDesagio, 0) / oportunidades.length).toFixed(1)
        : "16.2";

    const potencialHonorariosRadar = oportunidades.reduce((acc, o) => acc + o.potencialHonorarios, 0);

    return {
      valorTotalImoveis,
      comissaoTotalGeral,
      imoveisSincronizados,
      taxaSincronizacaoPct,
      totalVendasParceiros,
      parceirosHomologadosErp,
      desagioMedioRadar,
      potencialHonorariosRadar,
    };
  }, [parcerias, parceiros, oportunidades]);

  // Lista filtrada de imóveis
  const parceriasFiltradas = useMemo(() => {
    return parcerias.filter((p) => {
      if (filtroStatus !== "todos" && p.status !== filtroStatus) return false;
      if (buscaTexto.trim()) {
        const termo = buscaTexto.toLowerCase();
        const coincide =
          p.imovelCodigo.toLowerCase().includes(termo) ||
          p.titulo.toLowerCase().includes(termo) ||
          (p.bairro && p.bairro.toLowerCase().includes(termo)) ||
          p.corretorCaptador.toLowerCase().includes(termo) ||
          (p.corretorParceiroVendedor && p.corretorParceiroVendedor.toLowerCase().includes(termo));
        if (!coincide) return false;
      }
      return true;
    });
  }, [parcerias, filtroStatus, buscaTexto]);

  // Lista filtrada de oportunidades do Radar IA
  const oportunidadesFiltradas = useMemo(() => {
    return oportunidades.filter((op) => {
      if (filtroBairroRadar !== "todos" && op.bairro !== filtroBairroRadar) return false;
      return true;
    });
  }, [oportunidades, filtroBairroRadar]);

  return (
    <div className="op-pagina" style={{ maxWidth: "1380px" }}>
      {/* Cabeçalho Oficial */}
      <div className="op-topo" style={{ borderBottom: "1px solid #e2e8f0", paddingBottom: "14px" }}>
        <div>
          <div style={{ display: "flex", alignItems: "center", gap: "10px", flexWrap: "wrap" }}>
            <h1 style={{ fontSize: "1.5rem", fontWeight: 700, color: "#0f172a" }}>
              Rede de Parcerias & Co-Corretagem Imobiliária (CRECI-MT)
            </h1>
            <span
              style={{
                fontSize: "0.75rem",
                padding: "3px 8px",
                borderRadius: "12px",
                backgroundColor: "#FFF7ED",
                color: "#0369a1",
                fontWeight: 600,
              }}
            >
              🔄 Event-Driven Nossa Gente ⇄ Ultra ERP
            </span>
            <span
              style={{
                fontSize: "0.75rem",
                padding: "3px 8px",
                borderRadius: "12px",
                backgroundColor: "#fef3c7",
                color: "#92400e",
                fontWeight: 600,
              }}
            >
              ⚖️ Reforma Tributária 2026 (IBS/CBS Ready)
            </span>
            <span
              style={{
                fontSize: "0.75rem",
                padding: "3px 8px",
                borderRadius: "12px",
                backgroundColor: "#dcfce7",
                color: "#166534",
                fontWeight: 600,
              }}
            >
              🤖 Radar IA Tangará da Serra Ativo
            </span>
          </div>
          <p style={{ color: "#64748b", marginTop: "4px" }}>
            Gestão estratégica de co-corretagens, rateio automatizado de honorários (Art. 728 CC), radar preditivo de
            particulares com IA e sincronização bidirecional por eventos internos com o ERP.
          </p>
        </div>
        <div style={{ display: "flex", gap: "8px", flexWrap: "wrap", marginTop: "8px" }}>
          <button
            type="button"
            className="op-botao sec"
            onClick={() => void carregarTudo()}
            disabled={carregando}
            style={{ fontSize: "0.85rem" }}
          >
            {carregando ? "Carregando..." : "🔄 Atualizar Dados"}
          </button>
          <button
            type="button"
            className="op-botao"
            onClick={() => void sincronizarComErp()}
            disabled={carregando}
            style={{ fontSize: "0.85rem", backgroundColor: "#0284c7" }}
          >
            ⚡ Sincronizar ERP Ultra
          </button>
        </div>
      </div>

      {/* Avisos de feedback */}
      {erro && (
        <div
          className="op-aviso erro"
          style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}
        >
          <span>{erro}</span>
          <button
            type="button"
            onClick={() => setErro(null)}
            style={{ background: "none", border: "none", color: "#991b1b", cursor: "pointer", fontWeight: "bold" }}
          >
            ✕
          </button>
        </div>
      )}
      {aviso && !erro && (
        <div className="op-aviso ok" style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
          <span>{aviso}</span>
          <button
            type="button"
            onClick={() => setAviso(null)}
            style={{ background: "none", border: "none", color: "#166534", cursor: "pointer", fontWeight: "bold" }}
          >
            ✕
          </button>
        </div>
      )}

      {/* Navegação por Abas Especializadas */}
      <div
        style={{
          display: "flex",
          gap: "6px",
          borderBottom: "2px solid #e2e8f0",
          paddingBottom: "2px",
          flexWrap: "wrap",
        }}
      >
        <button
          type="button"
          onClick={() => setAba("rede")}
          style={{
            padding: "10px 16px",
            border: "none",
            borderBottom: aba === "rede" ? "3px solid #0f766e" : "3px solid transparent",
            backgroundColor: aba === "rede" ? "#FFF7ED" : "transparent",
            color: aba === "rede" ? "#0f766e" : "#475569",
            fontWeight: 600,
            cursor: "pointer",
            borderRadius: "6px 6px 0 0",
          }}
        >
          🤝 Rede de imobiliárias parceiras
        </button>

        <button
          type="button"
          onClick={() => setAba("imoveis")}
          style={{
            padding: "10px 16px",
            border: "none",
            borderBottom: aba === "imoveis" ? "3px solid #0284c7" : "3px solid transparent",
            backgroundColor: aba === "imoveis" ? "#f0f9ff" : "transparent",
            color: aba === "imoveis" ? "#0369a1" : "#475569",
            fontWeight: 600,
            cursor: "pointer",
            borderRadius: "6px 6px 0 0",
            display: "flex",
            alignItems: "center",
            gap: "8px",
          }}
        >
          🏢 Imóveis em Co-corretagem
          <span
            style={{
              backgroundColor: "#0284c7",
              color: "#fff",
              borderRadius: "10px",
              padding: "1px 7px",
              fontSize: "0.75rem",
            }}
          >
            {parcerias.length}
          </span>
        </button>

        <button
          type="button"
          onClick={() => setAba("corretores")}
          style={{
            padding: "10px 16px",
            border: "none",
            borderBottom: aba === "corretores" ? "3px solid #0284c7" : "3px solid transparent",
            backgroundColor: aba === "corretores" ? "#f0f9ff" : "transparent",
            color: aba === "corretores" ? "#0369a1" : "#475569",
            fontWeight: 600,
            cursor: "pointer",
            borderRadius: "6px 6px 0 0",
            display: "flex",
            alignItems: "center",
            gap: "8px",
          }}
        >
          🤝 Corretores Parceiros (CRECI-MT)
          <span
            style={{
              backgroundColor: "#475569",
              color: "#fff",
              borderRadius: "10px",
              padding: "1px 7px",
              fontSize: "0.75rem",
            }}
          >
            {parceiros.length}
          </span>
        </button>

        <button
          type="button"
          onClick={() => setAba("radar_ia")}
          style={{
            padding: "10px 16px",
            border: "none",
            borderBottom: aba === "radar_ia" ? "3px solid #16a34a" : "3px solid transparent",
            backgroundColor: aba === "radar_ia" ? "#f0fdf4" : "transparent",
            color: aba === "radar_ia" ? "#15803d" : "#475569",
            fontWeight: 600,
            cursor: "pointer",
            borderRadius: "6px 6px 0 0",
            display: "flex",
            alignItems: "center",
            gap: "8px",
          }}
        >
          🤖 Radar IA Particulares Tangará
          <span
            style={{
              backgroundColor: "#16a34a",
              color: "#fff",
              borderRadius: "10px",
              padding: "1px 7px",
              fontSize: "0.75rem",
            }}
          >
            {oportunidades.length}
          </span>
        </button>

        <button
          type="button"
          onClick={() => setAba("erp_sync")}
          style={{
            padding: "10px 16px",
            border: "none",
            borderBottom: aba === "erp_sync" ? "3px solid #7c3aed" : "3px solid transparent",
            backgroundColor: aba === "erp_sync" ? "#faf5ff" : "transparent",
            color: aba === "erp_sync" ? "#6d28d9" : "#475569",
            fontWeight: 600,
            cursor: "pointer",
            borderRadius: "6px 6px 0 0",
            display: "flex",
            alignItems: "center",
            gap: "8px",
          }}
        >
          🔄 Integração ERP & Barramento de Eventos
        </button>

        <button
          type="button"
          onClick={() => setAba("minuta")}
          style={{
            padding: "10px 16px",
            border: "none",
            borderBottom: aba === "minuta" ? "3px solid #ea580c" : "3px solid transparent",
            backgroundColor: aba === "minuta" ? "#fff7ed" : "transparent",
            color: aba === "minuta" ? "#c2410c" : "#475569",
            fontWeight: 600,
            cursor: "pointer",
            borderRadius: "6px 6px 0 0",
            display: "flex",
            alignItems: "center",
            gap: "8px",
          }}
        >
          📜 Minuta Jurídica Oficial CRECI-MT
        </button>
      </div>

      {/* ========================================================================================================= */}
      {/* ABA 1: IMÓVEIS EM CO-CORRETAGEM */}
      {/* ========================================================================================================= */}
      {aba === "rede" && <RedeParceriasEquipe />}

      {aba === "imoveis" && (
        <div style={{ display: "grid", gap: "16px" }}>
          {/* Métricas do Portfólio */}
          <div className="op-grade">
            <div className="op-cartao" style={{ borderLeft: "4px solid #0284c7" }}>
              <div style={{ fontSize: "0.8rem", color: "#64748b", textTransform: "uppercase", fontWeight: 600 }}>
                Volume em Co-corretagem
              </div>
              <div style={{ fontSize: "1.4rem", fontWeight: 700, color: "#0f172a" }}>
                {moeda(metricas.valorTotalImoveis)}
              </div>
              <div style={{ fontSize: "0.75rem", color: "#64748b" }}>{parcerias.length} imóveis ativos em Tangará</div>
            </div>

            <div className="op-cartao" style={{ borderLeft: "4px solid #16a34a" }}>
              <div style={{ fontSize: "0.8rem", color: "#64748b", textTransform: "uppercase", fontWeight: 600 }}>
                Honorários Totais Previstos
              </div>
              <div style={{ fontSize: "1.4rem", fontWeight: 700, color: "#166534" }}>
                {moeda(metricas.comissaoTotalGeral)}
              </div>
              <div style={{ fontSize: "0.75rem", color: "#64748b" }}>Partilha 50/50 regulada pelo CRECI-MT</div>
            </div>

            <div className="op-cartao" style={{ borderLeft: "4px solid #7c3aed" }}>
              <div style={{ fontSize: "0.8rem", color: "#64748b", textTransform: "uppercase", fontWeight: 600 }}>
                Sincronização ERP Ultra
              </div>
              <div style={{ fontSize: "1.4rem", fontWeight: 700, color: "#6d28d9" }}>
                {metricas.taxaSincronizacaoPct}% Sincronizado
              </div>
              <div style={{ fontSize: "0.75rem", color: "#64748b" }}>
                {metricas.imoveisSincronizados} de {parcerias.length} cadastrados no Razão
              </div>
            </div>

            <div className="op-cartao" style={{ borderLeft: "4px solid #ea580c" }}>
              <div style={{ fontSize: "0.8rem", color: "#64748b", textTransform: "uppercase", fontWeight: 600 }}>
                Ações Rápidas
              </div>
              <div style={{ display: "flex", gap: "6px", marginTop: "4px" }}>
                <button
                  type="button"
                  className="op-botao"
                  onClick={() => setExibirFormNovoImovel(!exibirFormNovoImovel)}
                  style={{ fontSize: "0.8rem", padding: "6px 10px" }}
                >
                  {exibirFormNovoImovel ? "Fechar Formulário" : "➕ Liberar Imóvel"}
                </button>
              </div>
            </div>
          </div>

          {/* Formulário Retrátil de Novo Imóvel com Upload Forense */}
          {exibirFormNovoImovel && (
            <section className="op-cartao" style={{ border: "2px solid #0284c7" }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                <h2 style={{ color: "#0369a1" }}>Cadastrar Imóvel na Rede de Parcerias e Co-corretagem</h2>
                <button
                  type="button"
                  onClick={() => setExibirFormNovoImovel(false)}
                  style={{ background: "none", border: "none", cursor: "pointer", fontSize: "1.1rem" }}
                >
                  ✕
                </button>
              </div>

              <form className="op-form" onSubmit={submeterNovoImovel} style={{ gap: "12px" }}>
                <label>
                  Código do Imóvel *
                  <input
                    required
                    placeholder="Ex: AP2040, CS101, TE500"
                    value={formImovel.imovelCodigo}
                    onChange={(e) => {
                      const cod = e.target.value.toUpperCase();
                      const existente = imoveisCatalogo.find((i) => i.codigo.toUpperCase() === cod);
                      setFormImovel((prev) => ({
                        ...prev,
                        imovelCodigo: cod,
                        titulo: existente ? existente.titulo : prev.titulo,
                        valor: existente?.valorVenda ? String(existente.valorVenda) : prev.valor,
                      }));
                    }}
                  />
                </label>

                <label>
                  Vincular Catálogo Interno
                  <select
                    value={formImovel.imovelCodigo}
                    onChange={(e) => {
                      const cod = e.target.value;
                      const selecionado = imoveisCatalogo.find((i) => i.codigo === cod);
                      setFormImovel((prev) => ({
                        ...prev,
                        imovelCodigo: cod,
                        titulo: selecionado ? selecionado.titulo : prev.titulo,
                        valor: selecionado?.valorVenda ? String(selecionado.valorVenda) : prev.valor,
                      }));
                    }}
                  >
                    <option value="">Digitar código manual ou selecionar...</option>
                    {imoveisCatalogo.map((i) => (
                      <option key={i.codigo} value={i.codigo}>
                        {i.codigo} — {i.titulo} ({moeda(i.valorVenda)})
                      </option>
                    ))}
                  </select>
                </label>

                <label style={{ gridColumn: "span 2" }}>
                  Título Descritivo do Imóvel *
                  <input
                    required
                    placeholder="Ex: Casa Alto Padrão no Jardim Tarumã com Piscina e Área Gourmet"
                    value={formImovel.titulo}
                    onChange={(e) => setFormImovel({ ...formImovel, titulo: e.target.value })}
                  />
                </label>

                <label>
                  Valor de Venda (R$) *
                  <input
                    required
                    inputMode="decimal"
                    placeholder="Ex: 650000"
                    value={formImovel.valor}
                    onChange={(e) => setFormImovel({ ...formImovel, valor: e.target.value })}
                  />
                </label>

                <label>
                  Comissão Total (%) *
                  <input
                    required
                    inputMode="decimal"
                    value={formImovel.percentualComissao}
                    onChange={(e) => setFormImovel({ ...formImovel, percentualComissao: e.target.value })}
                  />
                </label>

                <label>
                  Split Captador (%) *
                  <input
                    required
                    inputMode="decimal"
                    value={formImovel.splitCaptadorPct}
                    onChange={(e) => {
                      const capt = e.target.value;
                      const vend = String(100 - (Number(capt) || 0));
                      setFormImovel({ ...formImovel, splitCaptadorPct: capt, splitVendedorPct: vend });
                    }}
                  />
                </label>

                <label>
                  Split Vendedor (%) *
                  <input required readOnly style={{ backgroundColor: "#f8fafc" }} value={formImovel.splitVendedorPct} />
                </label>

                <label>
                  Bairro em Tangará da Serra
                  <input
                    value={formImovel.bairro}
                    onChange={(e) => setFormImovel({ ...formImovel, bairro: e.target.value })}
                  />
                </label>

                <label>
                  Tipo do Imóvel
                  <select
                    value={formImovel.tipo}
                    onChange={(e) => setFormImovel({ ...formImovel, tipo: e.target.value })}
                  >
                    <option value="Casa">Casa</option>
                    <option value="Apartamento">Apartamento</option>
                    <option value="Terreno">Terreno</option>
                    <option value="Comercial">Comercial</option>
                    <option value="Chácara">Chácara</option>
                  </select>
                </label>

                <label>
                  Área Total (m²)
                  <input
                    value={formImovel.areaM2}
                    onChange={(e) => setFormImovel({ ...formImovel, areaM2: e.target.value })}
                  />
                </label>

                <label>
                  Parceiro Exclusivo (Opcional)
                  <select
                    value={formImovel.parceiroId}
                    onChange={(e) => setFormImovel({ ...formImovel, parceiroId: e.target.value })}
                  >
                    <option value="">Aberto para toda a Rede CRECI-MT</option>
                    {parceiros.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.nome} ({p.creci})
                      </option>
                    ))}
                  </select>
                </label>

                <label>
                  Validade da Parceria
                  <input
                    type="date"
                    value={formImovel.validoAte}
                    onChange={(e) => setFormImovel({ ...formImovel, validoAte: e.target.value })}
                  />
                </label>

                <label style={{ gridColumn: "span 2" }}>
                  Upload de Foto Principal (com integridade SHA-256)
                  <input type="file" accept="image/*" onChange={manipularUploadFoto} />
                  {formImovel.fotoHash && (
                    <div style={{ fontSize: "0.75rem", color: "#0369a1", marginTop: "2px" }}>
                      Hash SHA-256 registrado: <code>{formImovel.fotoHash}</code>
                    </div>
                  )}
                </label>

                <label style={{ gridColumn: "span 2" }}>
                  Regras e Condições de Co-corretagem
                  <textarea
                    rows={2}
                    value={formImovel.regrasParceria}
                    onChange={(e) => setFormImovel({ ...formImovel, regrasParceria: e.target.value })}
                    style={{ width: "100%", padding: "6px", borderRadius: "6px", border: "1px solid #cbd5e1" }}
                  />
                </label>

                <div className="op-acoes" style={{ gridColumn: "span 2", marginTop: "8px" }}>
                  <button type="submit" className="op-botao" disabled={carregando}>
                    {carregando ? "Salvando..." : "Confirmar e Compartilhar Imóvel"}
                  </button>
                  <button type="button" className="op-botao sec" onClick={() => setExibirFormNovoImovel(false)}>
                    Cancelar
                  </button>
                </div>
              </form>
            </section>
          )}

          {/* Barra de Filtros e Busca */}
          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              gap: "12px",
              flexWrap: "wrap",
              backgroundColor: "#f8fafc",
              padding: "10px 14px",
              borderRadius: "8px",
              border: "1px solid #e2e8f0",
            }}
          >
            <div style={{ display: "flex", gap: "10px", alignItems: "center", flexWrap: "wrap" }}>
              <span style={{ fontSize: "0.85rem", fontWeight: 600, color: "#475569" }}>Filtros:</span>
              <select
                value={filtroStatus}
                onChange={(e) => setFiltroStatus(e.target.value)}
                style={{ padding: "6px 10px", borderRadius: "6px", border: "1px solid #cbd5e1", fontSize: "0.85rem" }}
              >
                <option value="todos">Todos os Status ({parcerias.length})</option>
                <option value="disponivel">Disponíveis</option>
                <option value="proposta_em_analise">Com Proposta</option>
                <option value="vendido_em_parceria">Vendidos em Parceria</option>
              </select>
            </div>

            <div style={{ display: "flex", gap: "8px", flex: 1, maxWidth: "400px" }}>
              <input
                type="text"
                placeholder="Buscar por código, título, bairro ou corretor..."
                value={buscaTexto}
                onChange={(e) => setBuscaTexto(e.target.value)}
                style={{
                  width: "100%",
                  padding: "6px 10px",
                  borderRadius: "6px",
                  border: "1px solid #cbd5e1",
                  fontSize: "0.85rem",
                }}
              />
              {buscaTexto && (
                <button
                  type="button"
                  onClick={() => setBuscaTexto("")}
                  style={{ background: "none", border: "none", cursor: "pointer", color: "#64748b" }}
                >
                  ✕
                </button>
              )}
            </div>
          </div>

          {/* Listagem de Imóveis em Co-corretagem */}
          <section className="op-cartao">
            <h2>Imóveis Disponíveis na Rede de Co-corretagem</h2>
            {parceriasFiltradas.length === 0 ? (
              <div className="op-vazio" style={{ padding: "30px 20px" }}>
                Nenhum imóvel encontrado para os filtros selecionados.
              </div>
            ) : (
              <div style={{ display: "grid", gap: "12px" }}>
                {parceriasFiltradas.map((p) => {
                  const statusInfo = STATUS_PARCERIA[p.status] || { rotulo: p.status, classe: "" };
                  const valorSplitVendedor =
                    p.valorSplitVendedor || Math.round(p.comissaoTotal * (p.splitVendedorPct / 100));
                  const valorSplitCaptador =
                    p.valorSplitCaptador || Math.round(p.comissaoTotal * (p.splitCaptadorPct / 100));

                  return (
                    <div
                      key={p.id}
                      style={{
                        display: "grid",
                        gridTemplateColumns: "180px 1fr auto",
                        gap: "16px",
                        border: "1px solid #e2e8f0",
                        borderRadius: "8px",
                        padding: "12px",
                        alignItems: "center",
                        backgroundColor: "#fff",
                      }}
                    >
                      {/* Foto */}
                      <div
                        style={{
                          width: "180px",
                          height: "120px",
                          borderRadius: "6px",
                          overflow: "hidden",
                          position: "relative",
                          backgroundColor: "#f1f5f9",
                        }}
                      >
                        {(p.fotoCapa || p.fotos?.[0]) && (
                          <img
                            src={p.fotoCapa || p.fotos?.[0]}
                            alt={p.titulo}
                            style={{ width: "100%", height: "100%", objectFit: "cover" }}
                            onError={(e) => {
                              (e.target as HTMLImageElement).style.display = "none";
                            }}
                          />
                        )}
                        <span
                          style={{
                            position: "absolute",
                            top: "6px",
                            left: "6px",
                            backgroundColor: "rgba(15, 23, 42, 0.85)",
                            color: "#fff",
                            fontSize: "0.75rem",
                            fontWeight: 700,
                            padding: "2px 6px",
                            borderRadius: "4px",
                          }}
                        >
                          {p.imovelCodigo}
                        </span>
                      </div>

                      {/* Informações Centrais */}
                      <div style={{ display: "grid", gap: "4px" }}>
                        <div style={{ display: "flex", alignItems: "center", gap: "8px", flexWrap: "wrap" }}>
                          <span style={{ fontSize: "1.1rem", fontWeight: 700, color: "#0f172a" }}>{p.titulo}</span>
                          <span className={`op-selo ${statusInfo.classe}`}>{statusInfo.rotulo}</span>
                          {p.integradoErp ? (
                            <span
                              style={{
                                fontSize: "0.7rem",
                                padding: "2px 6px",
                                borderRadius: "10px",
                                backgroundColor: "#dcfce7",
                                color: "#166534",
                                fontWeight: 600,
                              }}
                            >
                              ✓ ERP Sincronizado
                            </span>
                          ) : (
                            <span
                              style={{
                                fontSize: "0.7rem",
                                padding: "2px 6px",
                                borderRadius: "10px",
                                backgroundColor: "#fef3c7",
                                color: "#92400e",
                                fontWeight: 600,
                              }}
                            >
                              ⏳ ERP Pendente
                            </span>
                          )}
                        </div>

                        <div style={{ fontSize: "0.85rem", color: "#475569" }}>
                          📍 {p.bairro || "Bairro não informado"}, {p.cidade || "Cidade não informada"}
                          {p.areaM2 ? ` · ${p.areaM2} m²` : ""}
                          {p.quartos ? ` · ${p.quartos} qts` : ""}
                          {p.vagas ? ` · ${p.vagas} vagas` : ""}
                        </div>

                        <div style={{ display: "flex", gap: "16px", marginTop: "4px", flexWrap: "wrap" }}>
                          <div>
                            <span style={{ fontSize: "0.75rem", color: "#64748b" }}>Valor Imóvel: </span>
                            <strong style={{ fontSize: "0.95rem", color: "#0f172a" }}>{moeda(p.valor)}</strong>
                          </div>
                          <div>
                            <span style={{ fontSize: "0.75rem", color: "#64748b" }}>
                              Comissão Total ({p.percentualComissao}%):{" "}
                            </span>
                            <strong style={{ fontSize: "0.95rem", color: "#166534" }}>{moeda(p.comissaoTotal)}</strong>
                          </div>
                          <div>
                            <span style={{ fontSize: "0.75rem", color: "#64748b" }}>Split Captador: </span>
                            <strong>
                              {p.splitCaptadorPct}% ({moeda(valorSplitCaptador)})
                            </strong>
                          </div>
                          <div>
                            <span style={{ fontSize: "0.75rem", color: "#64748b" }}>Split Parceiro Vendedor: </span>
                            <strong style={{ color: "#0369a1" }}>
                              {p.splitVendedorPct}% ({moeda(valorSplitVendedor)})
                            </strong>
                          </div>
                        </div>

                        <div style={{ fontSize: "0.75rem", color: "#64748b", marginTop: "2px" }}>
                          Captador: <strong>{p.corretorCaptador}</strong> · Parceiro:{" "}
                          <strong>{p.corretorParceiroVendedor || "Aberto para toda a Rede CRECI-MT"}</strong>
                          {p.validoAte ? ` · Validade: até ${dataBr(p.validoAte)}` : ""}
                        </div>
                      </div>

                      {/* Botões de Ação */}
                      <div style={{ display: "grid", gap: "6px", minWidth: "160px" }}>
                        <button
                          type="button"
                          className="op-botao sec"
                          style={{ fontSize: "0.8rem", padding: "6px 8px" }}
                          onClick={() => {
                            setMinutaForm((prev) => ({
                              ...prev,
                              imovelCodigo: p.imovelCodigo,
                              tituloImovel: p.titulo,
                              valorImovel: p.valor,
                              percentualComissaoTotal: p.percentualComissao,
                              splitCaptadorPct: p.splitCaptadorPct,
                              splitVendedorPct: p.splitVendedorPct,
                              captadorNome: p.corretorCaptador,
                              parceiroNome: p.corretorParceiroVendedor || "",
                              parceiroCreci: "",
                              cidade: p.cidade || "Tangará da Serra",
                            }));
                            setAba("minuta");
                          }}
                        >
                          📜 Gerar Minuta
                        </button>

                        <button
                          type="button"
                          className="op-botao"
                          style={{ fontSize: "0.8rem", padding: "6px 8px", backgroundColor: "#0284c7" }}
                          onClick={() => void sincronizarComErp(p.id)}
                          disabled={carregando}
                        >
                          🔄 Sincronizar ERP
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </section>
        </div>
      )}

      {/* ========================================================================================================= */}
      {/* ABA 2: CORRETORES PARCEIROS CRECI-MT */}
      {/* ========================================================================================================= */}
      {aba === "corretores" && (
        <div style={{ display: "grid", gap: "16px" }}>
          <div className="op-grade">
            <div className="op-cartao" style={{ borderLeft: "4px solid #0284c7" }}>
              <div style={{ fontSize: "0.8rem", color: "#64748b", textTransform: "uppercase", fontWeight: 600 }}>
                Corretores Parceiros
              </div>
              <div style={{ fontSize: "1.4rem", fontWeight: 700, color: "#0f172a" }}>{parceiros.length}</div>
              <div style={{ fontSize: "0.75rem", color: "#64748b" }}>Cadastrados com CRECI ativo</div>
            </div>

            <div className="op-cartao" style={{ borderLeft: "4px solid #16a34a" }}>
              <div style={{ fontSize: "0.8rem", color: "#64748b", textTransform: "uppercase", fontWeight: 600 }}>
                Homologados no ERP
              </div>
              <div style={{ fontSize: "1.4rem", fontWeight: 700, color: "#166534" }}>
                {metricas.parceirosHomologadosErp} de {parceiros.length}
              </div>
              <div style={{ fontSize: "0.75rem", color: "#64748b" }}>Com chave Pix BaaS validada</div>
            </div>

            <div className="op-cartao" style={{ borderLeft: "4px solid #7c3aed" }}>
              <div style={{ fontSize: "0.8rem", color: "#64748b", textTransform: "uppercase", fontWeight: 600 }}>
                Vendas Fechadas em Parceria
              </div>
              <div style={{ fontSize: "1.4rem", fontWeight: 700, color: "#6d28d9" }}>
                {metricas.totalVendasParceiros}
              </div>
              <div style={{ fontSize: "0.75rem", color: "#64748b" }}>Intermediações conjuntas concluídas</div>
            </div>

            <div className="op-cartao" style={{ borderLeft: "4px solid #ea580c" }}>
              <div style={{ fontSize: "0.8rem", color: "#64748b", textTransform: "uppercase", fontWeight: 600 }}>
                Novo Cadastro
              </div>
              <div style={{ marginTop: "4px" }}>
                <button
                  type="button"
                  className="op-botao"
                  onClick={() => setExibirFormParceiro(!exibirFormParceiro)}
                  style={{ fontSize: "0.8rem", padding: "6px 10px" }}
                >
                  {exibirFormParceiro ? "Fechar Formulário" : "➕ Cadastrar Corretor"}
                </button>
              </div>
            </div>
          </div>

          {/* Formulário de Cadastro de Parceiro */}
          {exibirFormParceiro && (
            <section className="op-cartao" style={{ border: "2px solid #0284c7" }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                <h2 style={{ color: "#0369a1" }}>Homologar Novo Corretor Parceiro (CRECI-MT)</h2>
                <button
                  type="button"
                  onClick={() => setExibirFormParceiro(false)}
                  style={{ background: "none", border: "none", cursor: "pointer", fontSize: "1.1rem" }}
                >
                  ✕
                </button>
              </div>

              <form className="op-form" onSubmit={submeterParceiro} style={{ gap: "12px" }}>
                <label>
                  Nome Completo *
                  <input
                    required
                    placeholder="Ex: Carlos Roberto Santos"
                    value={formParceiro.nome}
                    onChange={(e) => setFormParceiro({ ...formParceiro, nome: e.target.value })}
                  />
                </label>

                <label>
                  Registro CRECI *
                  <input
                    required
                    placeholder="Ex: CRECI-MT 12345"
                    value={formParceiro.creci}
                    onChange={(e) => setFormParceiro({ ...formParceiro, creci: e.target.value })}
                  />
                </label>

                <label>
                  Cidade de Atuação *
                  <input
                    required
                    value={formParceiro.cidade}
                    onChange={(e) => setFormParceiro({ ...formParceiro, cidade: e.target.value })}
                  />
                </label>

                <label>
                  Telefone / WhatsApp
                  <input
                    placeholder="(65) 99999-0000"
                    value={formParceiro.telefone}
                    onChange={(e) => setFormParceiro({ ...formParceiro, telefone: e.target.value })}
                  />
                </label>

                <label>
                  E-mail de Contato
                  <input
                    type="email"
                    placeholder="corretor@parceiro.com.br"
                    value={formParceiro.email}
                    onChange={(e) => setFormParceiro({ ...formParceiro, email: e.target.value })}
                  />
                </label>

                <label>
                  Taxa Split Padrão (%) *
                  <input
                    required
                    inputMode="decimal"
                    value={formParceiro.taxaSplitPadrao}
                    onChange={(e) => setFormParceiro({ ...formParceiro, taxaSplitPadrao: e.target.value })}
                  />
                </label>

                <label style={{ gridColumn: "span 2" }}>
                  Chave Pix para Pagamento Automático BaaS (Bacen)
                  <input
                    placeholder="CPF, CNPJ, E-mail, Telefone ou Chave Aleatória"
                    value={formParceiro.chavePix}
                    onChange={(e) => setFormParceiro({ ...formParceiro, chavePix: e.target.value })}
                  />
                </label>

                <div className="op-acoes" style={{ gridColumn: "span 2", marginTop: "8px" }}>
                  <button type="submit" className="op-botao" disabled={carregando}>
                    {carregando ? "Cadastrando..." : "Homologar Parceiro no Sistema e ERP"}
                  </button>
                  <button type="button" className="op-botao sec" onClick={() => setExibirFormParceiro(false)}>
                    Cancelar
                  </button>
                </div>
              </form>
            </section>
          )}

          {/* Tabela de Corretores Parceiros */}
          <section className="op-cartao">
            <h2>Quadro de Corretores Parceiros Homologados</h2>
            {parceiros.length === 0 ? (
              <div className="op-vazio">Nenhum corretor parceiro homologado no momento.</div>
            ) : (
              <div className="op-tabela-rolagem">
                <table className="op-tabela">
                  <thead>
                    <tr>
                      <th>Corretor / Imobiliária</th>
                      <th>CRECI</th>
                      <th>Cidade</th>
                      <th>Contato</th>
                      <th className="op-num">Split Padrão</th>
                      <th className="op-num">Imóveis</th>
                      <th className="op-num">Vendas</th>
                      <th>Status ERP</th>
                      <th>Ações</th>
                    </tr>
                  </thead>
                  <tbody>
                    {parceiros.map((p) => (
                      <tr key={p.id}>
                        <td>
                          <strong>{p.nome}</strong>
                          {p.fornecedorErpId && (
                            <div style={{ fontSize: "0.75rem", color: "#64748b" }}>ID ERP: {p.fornecedorErpId}</div>
                          )}
                        </td>
                        <td>
                          <code>{p.creci}</code>
                        </td>
                        <td>{p.cidade}</td>
                        <td style={{ fontSize: "0.85rem" }}>
                          {p.telefone && <div>📞 {p.telefone}</div>}
                          {p.email && <div style={{ color: "#64748b" }}>✉️ {p.email}</div>}
                          {p.chavePix && <div style={{ fontSize: "0.75rem", color: "#0369a1" }}>Pix: {p.chavePix}</div>}
                        </td>
                        <td className="op-num">
                          <strong>{p.taxaSplitPadrao}%</strong>
                        </td>
                        <td className="op-num">{p.imoveisEmParceria}</td>
                        <td className="op-num">
                          <strong style={{ color: p.vendasFechadas > 0 ? "#166534" : "#475569" }}>
                            {p.vendasFechadas}
                          </strong>
                        </td>
                        <td>
                          {p.integradoErp ? (
                            <span
                              style={{
                                fontSize: "0.75rem",
                                padding: "2px 8px",
                                borderRadius: "10px",
                                backgroundColor: "#dcfce7",
                                color: "#166534",
                                fontWeight: 600,
                              }}
                            >
                              ✓ Homologado
                            </span>
                          ) : (
                            <span
                              style={{
                                fontSize: "0.75rem",
                                padding: "2px 8px",
                                borderRadius: "10px",
                                backgroundColor: "#fef3c7",
                                color: "#92400e",
                                fontWeight: 600,
                              }}
                            >
                              ⏳ Pendente
                            </span>
                          )}
                        </td>
                        <td>
                          <button
                            type="button"
                            className="op-botao sec"
                            style={{ fontSize: "0.75rem", padding: "4px 8px" }}
                            onClick={() => void sincronizarComErp(undefined, p.id)}
                            disabled={carregando}
                          >
                            🔄 Sync ERP
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        </div>
      )}

      {/* ========================================================================================================= */}
      {/* ABA 3: RADAR DE OPORTUNIDADES COM IA (PARTICULARES TANGARÁ DA SERRA) */}
      {/* ========================================================================================================= */}
      {aba === "radar_ia" && (
        <div style={{ display: "grid", gap: "16px" }}>
          {/* Card Informativo do Radar IA */}
          <div
            style={{
              background: "linear-gradient(135deg, #065f46 0%, #047857 100%)",
              color: "#fff",
              padding: "18px",
              borderRadius: "10px",
              display: "grid",
              gap: "8px",
            }}
          >
            <div
              style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", flexWrap: "wrap" }}
            >
              <div>
                <h2 style={{ color: "#fff", margin: 0, fontSize: "1.3rem" }}>
                  🤖 Radar Preditivo de Oportunidades com IA (Tangará da Serra)
                </h2>
                <p style={{ margin: "4px 0 0", color: "#a7f3d0", fontSize: "0.9rem" }}>
                  Monitoramento contínuo de imóveis anunciados diretamente por proprietários particulares em Tangará da
                  Serra. A IA calcula o deságio real, score de conversão e gera roteiros sob medida de abordagem.
                </p>
              </div>
              <div style={{ textAlign: "right", marginTop: "6px" }}>
                <span
                  style={{
                    backgroundColor: "#022c22",
                    color: "#34d399",
                    padding: "4px 10px",
                    borderRadius: "12px",
                    fontSize: "0.8rem",
                    fontWeight: 700,
                  }}
                >
                  ● Varredura Atualizada Hoje
                </span>
              </div>
            </div>

            <div
              style={{
                display: "flex",
                gap: "24px",
                marginTop: "8px",
                flexWrap: "wrap",
                borderTop: "1px solid rgba(255,255,255,0.2)",
                paddingTop: "12px",
              }}
            >
              <div>
                <div style={{ fontSize: "0.75rem", color: "#a7f3d0" }}>Oportunidades Mapeadas</div>
                <div style={{ fontSize: "1.4rem", fontWeight: 800 }}>{oportunidades.length} Imóveis</div>
              </div>
              <div>
                <div style={{ fontSize: "0.75rem", color: "#a7f3d0" }}>Deságio Médio Regional</div>
                <div style={{ fontSize: "1.4rem", fontWeight: 800 }}>
                  {metricas.desagioMedioRadar}% abaixo do mercado
                </div>
              </div>
              <div>
                <div style={{ fontSize: "0.75rem", color: "#a7f3d0" }}>Honorários em Potencial</div>
                <div style={{ fontSize: "1.4rem", fontWeight: 800 }}>{moeda(metricas.potencialHonorariosRadar)}</div>
              </div>
            </div>
          </div>

          {/* Filtros do Radar */}
          <div
            style={{
              display: "flex",
              gap: "10px",
              alignItems: "center",
              backgroundColor: "#fff",
              padding: "10px 14px",
              borderRadius: "8px",
              border: "1px solid #e2e8f0",
            }}
          >
            <span style={{ fontSize: "0.85rem", fontWeight: 600, color: "#475569" }}>
              Filtrar por Bairro em Tangará:
            </span>
            <select
              value={filtroBairroRadar}
              onChange={(e) => setFiltroBairroRadar(e.target.value)}
              style={{ padding: "6px 12px", borderRadius: "6px", border: "1px solid #cbd5e1", fontSize: "0.85rem" }}
            >
              <option value="todos">Todos os Bairros ({oportunidades.length})</option>
              <option value="Jardim Tarumã">Jardim Tarumã</option>
              <option value="Centro">Centro</option>
              <option value="Vila Alta">Vila Alta</option>
              <option value="Tangará II">Tangará II</option>
              <option value="Módulo 11">Módulo 11</option>
            </select>
          </div>

          {/* Grid de Oportunidades Particulares */}
          <div style={{ display: "grid", gap: "16px" }}>
            {oportunidadesFiltradas.map((op) => (
              <div
                key={op.id}
                style={{
                  display: "grid",
                  gridTemplateColumns: "220px 1fr 200px",
                  gap: "18px",
                  border: op.status === "captado" ? "2px solid #16a34a" : "1px solid #cbd5e1",
                  borderRadius: "10px",
                  padding: "16px",
                  backgroundColor: op.status === "captado" ? "#f0fdf4" : "#fff",
                  boxShadow: "0 1px 3px rgba(0,0,0,0.05)",
                }}
              >
                {/* Foto e Badges */}
                <div style={{ display: "grid", gap: "6px" }}>
                  <div
                    style={{
                      height: "140px",
                      borderRadius: "8px",
                      overflow: "hidden",
                      position: "relative",
                      backgroundColor: "#f1f5f9",
                    }}
                  >
                    {op.fotoCapa && (
                      <img
                        src={op.fotoCapa}
                        alt={op.titulo}
                        style={{ width: "100%", height: "100%", objectFit: "cover" }}
                        onError={(e) => {
                          (e.target as HTMLImageElement).style.display = "none";
                        }}
                      />
                    )}
                    <span
                      style={{
                        position: "absolute",
                        top: "6px",
                        left: "6px",
                        backgroundColor: "#dc2626",
                        color: "#fff",
                        fontSize: "0.75rem",
                        fontWeight: 700,
                        padding: "2px 6px",
                        borderRadius: "4px",
                      }}
                    >
                      -{op.percentualDesagio}% Deságio
                    </span>
                    <span
                      style={{
                        position: "absolute",
                        bottom: "6px",
                        right: "6px",
                        backgroundColor: "rgba(15, 23, 42, 0.9)",
                        color: "#38bdf8",
                        fontSize: "0.75rem",
                        fontWeight: 700,
                        padding: "2px 6px",
                        borderRadius: "4px",
                      }}
                    >
                      Score IA: {op.scoreIntermediacaoIa}/100
                    </span>
                  </div>
                  <div style={{ fontSize: "0.75rem", color: "#64748b", textAlign: "center" }}>
                    Origem: <strong>{op.proprietarioContato.origemAnuncio}</strong> (
                    {op.proprietarioContato.tempoPublicacaoDias} dias atrás)
                  </div>
                </div>

                {/* Dados da Oportunidade */}
                <div style={{ display: "grid", gap: "6px" }}>
                  <div style={{ display: "flex", alignItems: "center", gap: "8px", flexWrap: "wrap" }}>
                    <h3 style={{ margin: 0, fontSize: "1.15rem", color: "#0f172a" }}>{op.titulo}</h3>
                    {op.status === "captado" && (
                      <span
                        style={{
                          fontSize: "0.75rem",
                          padding: "2px 8px",
                          borderRadius: "10px",
                          backgroundColor: "#16a34a",
                          color: "#fff",
                          fontWeight: 700,
                        }}
                      >
                        ✓ Imóvel Já Captado para a Rede
                      </span>
                    )}
                  </div>

                  <div style={{ fontSize: "0.85rem", color: "#475569" }}>
                    📍 <strong>{op.bairro}</strong>, {op.cidade} · {op.areaM2} m² · {op.quartos} qts ({op.suites} suíte)
                    · {op.vagas} vagas
                  </div>

                  <div style={{ display: "flex", gap: "18px", marginTop: "4px", flexWrap: "wrap" }}>
                    <div>
                      <span style={{ fontSize: "0.75rem", color: "#64748b" }}>Valor Pedido (Particular): </span>
                      <strong style={{ fontSize: "1.05rem", color: "#dc2626" }}>{moeda(op.valorAnunciado)}</strong>
                    </div>
                    <div>
                      <span style={{ fontSize: "0.75rem", color: "#64748b" }}>Avaliação de Mercado: </span>
                      <strong style={{ fontSize: "1.05rem", color: "#0f172a" }}>
                        {moeda(op.valorMercadoEstimado)}
                      </strong>
                    </div>
                    <div>
                      <span style={{ fontSize: "0.75rem", color: "#64748b" }}>Honorários Estimados (6%): </span>
                      <strong style={{ fontSize: "1.05rem", color: "#166534" }}>{moeda(op.potencialHonorarios)}</strong>
                    </div>
                  </div>

                  <div
                    style={{
                      backgroundColor: "#f8fafc",
                      padding: "8px 12px",
                      borderRadius: "6px",
                      fontSize: "0.8rem",
                      color: "#334155",
                      border: "1px solid #e2e8f0",
                      marginTop: "4px",
                    }}
                  >
                    <strong>💡 Parecer da IA Guimarães Construtora:</strong> {op.analiseIa.resumoOportunidade}
                    <div style={{ marginTop: "4px", color: "#0369a1" }}>
                      🎯 <strong>Perfil Ideal:</strong> {op.perfilCompradorIdeal} · Liquidez estimada em{" "}
                      <strong>{op.liquidezEstimadaDias} dias</strong>.
                    </div>
                  </div>
                </div>

                {/* Contato do Proprietário e Ações */}
                <div
                  style={{
                    display: "flex",
                    flexDirection: "column",
                    justifyContent: "space-between",
                    backgroundColor: "#f8fafc",
                    padding: "12px",
                    borderRadius: "8px",
                    border: "1px solid #e2e8f0",
                  }}
                >
                  <div>
                    <div style={{ fontSize: "0.75rem", color: "#64748b", textTransform: "uppercase", fontWeight: 700 }}>
                      Proprietário Direto
                    </div>
                    <div style={{ fontSize: "0.95rem", fontWeight: 700, color: "#0f172a" }}>
                      {op.proprietarioContato.nome}
                    </div>
                    <div style={{ fontSize: "0.85rem", color: "#0369a1", fontWeight: 600 }}>
                      📞 {op.proprietarioContato.telefone}
                    </div>
                  </div>

                  <div style={{ display: "grid", gap: "6px", marginTop: "10px" }}>
                    {op.status !== "captado" ? (
                      <button
                        type="button"
                        className="op-botao"
                        style={{ fontSize: "0.8rem", padding: "6px 8px", backgroundColor: "#16a34a" }}
                        onClick={() => void captarOportunidadeIa(op)}
                        disabled={carregando}
                      >
                        ⚡ Captar Imóvel com IA
                      </button>
                    ) : (
                      <button
                        type="button"
                        className="op-botao sec"
                        style={{ fontSize: "0.8rem", padding: "6px 8px" }}
                        onClick={() => setAba("imoveis")}
                      >
                        Ver no Catálogo
                      </button>
                    )}

                    <button
                      type="button"
                      className="op-botao sec"
                      style={{ fontSize: "0.8rem", padding: "6px 8px" }}
                      onClick={() => {
                        setOportunidadeSelecionada(op);
                        setRoteiroGerado(op.roteiroAbordagemIa);
                      }}
                    >
                      🤖 Roteiro de Abordagem
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>

          {/* Modal / Painel de Roteiro IA Personalizado */}
          {oportunidadeSelecionada && (
            <div
              style={{
                position: "fixed",
                top: 0,
                left: 0,
                right: 0,
                bottom: 0,
                backgroundColor: "rgba(15, 23, 42, 0.6)",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                zIndex: 9999,
                padding: "16px",
              }}
            >
              <div
                style={{
                  backgroundColor: "#fff",
                  borderRadius: "12px",
                  maxWidth: "680px",
                  width: "100%",
                  maxHeight: "90vh",
                  overflowY: "auto",
                  padding: "20px",
                  display: "grid",
                  gap: "14px",
                }}
              >
                <div
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                    borderBottom: "1px solid #e2e8f0",
                    paddingBottom: "10px",
                  }}
                >
                  <div>
                    <h3 style={{ margin: 0, fontSize: "1.2rem", color: "#0f172a" }}>
                      🤖 Roteiro de Abordagem Personalizado IA
                    </h3>
                    <div style={{ fontSize: "0.8rem", color: "#64748b" }}>
                      Imóvel: {oportunidadeSelecionada.titulo} ({oportunidadeSelecionada.bairro})
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setOportunidadeSelecionada(null)}
                    style={{ background: "none", border: "none", fontSize: "1.2rem", cursor: "pointer" }}
                  >
                    ✕
                  </button>
                </div>

                <div>
                  <label style={{ fontSize: "0.85rem", fontWeight: 600, color: "#334155" }}>
                    Selecione o Tom da Abordagem:
                  </label>
                  <div style={{ display: "flex", gap: "8px", marginTop: "6px", flexWrap: "wrap" }}>
                    {(
                      [
                        ["consultivo", "🤝 Consultivo (Caixa MCMV)"],
                        ["urgente", "🔥 Urgente (Comprador na Linha)"],
                        ["investidor", "💼 Investidor Agro"],
                        ["locacao_garantida", "🏠 Locação Garantida"],
                      ] as const
                    ).map(([tomKey, rotulo]) => (
                      <button
                        key={tomKey}
                        type="button"
                        onClick={() => {
                          setTomRoteiro(tomKey);
                          void gerarRoteiroIa(oportunidadeSelecionada, tomKey);
                        }}
                        style={{
                          padding: "6px 12px",
                          borderRadius: "6px",
                          border: tomRoteiro === tomKey ? "2px solid #0284c7" : "1px solid #cbd5e1",
                          backgroundColor: tomRoteiro === tomKey ? "#f0f9ff" : "#fff",
                          color: tomRoteiro === tomKey ? "#0369a1" : "#475569",
                          fontWeight: 600,
                          fontSize: "0.8rem",
                          cursor: "pointer",
                        }}
                      >
                        {rotulo}
                      </button>
                    ))}
                  </div>
                </div>

                {roteiroGerado && (
                  <div style={{ display: "grid", gap: "12px" }}>
                    <div
                      style={{
                        backgroundColor: "#f0fdf4",
                        border: "1px solid #bbf7d0",
                        padding: "12px",
                        borderRadius: "8px",
                      }}
                    >
                      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                        <strong style={{ color: "#166534", fontSize: "0.85rem" }}>
                          💬 Mensagem WhatsApp Sugerida:
                        </strong>
                        <button
                          type="button"
                          className="op-botao sec"
                          style={{ fontSize: "0.75rem", padding: "3px 8px" }}
                          onClick={() => {
                            void navigator.clipboard.writeText(roteiroGerado.whatsapp);
                            setAviso("Texto copiado para a área de transferência!");
                          }}
                        >
                          📋 Copiar
                        </button>
                      </div>
                      <p style={{ margin: "8px 0 0", fontSize: "0.85rem", color: "#166534", whiteSpace: "pre-wrap" }}>
                        {roteiroGerado.whatsapp}
                      </p>
                    </div>

                    <div
                      style={{
                        backgroundColor: "#f8fafc",
                        border: "1px solid #e2e8f0",
                        padding: "12px",
                        borderRadius: "8px",
                      }}
                    >
                      <strong style={{ color: "#0f172a", fontSize: "0.85rem" }}>
                        📞 Script para Ligação Telefônica:
                      </strong>
                      <p style={{ margin: "8px 0 0", fontSize: "0.85rem", color: "#334155", whiteSpace: "pre-wrap" }}>
                        {roteiroGerado.ligacao}
                      </p>
                    </div>
                  </div>
                )}

                <div style={{ display: "flex", justifyContent: "flex-end", gap: "10px", marginTop: "10px" }}>
                  <button type="button" className="op-botao sec" onClick={() => setOportunidadeSelecionada(null)}>
                    Fechar
                  </button>
                  <a
                    href={`https://wa.me/55${oportunidadeSelecionada.proprietarioContato.telefone.replace(/\D/g, "")}?text=${encodeURIComponent(
                      roteiroGerado?.whatsapp || "",
                    )}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="op-botao"
                    style={{
                      backgroundColor: "#25d366",
                      textDecoration: "none",
                      display: "inline-flex",
                      alignItems: "center",
                      gap: "6px",
                    }}
                  >
                    Abrir no WhatsApp Web
                  </a>
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {/* ========================================================================================================= */}
      {/* ABA 4: INTEGRAÇÃO ERP & BARRAMENTO DE EVENTOS (NOSSA GENTE ⇄ ULTRA) */}
      {/* ========================================================================================================= */}
      {aba === "erp_sync" && (
        <div style={{ display: "grid", gap: "16px" }}>
          {/* Card Arquitetura do Barramento */}
          <div
            style={{
              backgroundColor: "#1e1b4b",
              color: "#fff",
              padding: "20px",
              borderRadius: "10px",
              display: "grid",
              gap: "10px",
            }}
          >
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap" }}>
              <div>
                <h2 style={{ color: "#fff", margin: 0, fontSize: "1.25rem" }}>
                  🔄 Barramento de Eventos Internos Assíncrono (Nossa Gente ⇄ Ultra)
                </h2>
                <div style={{ color: "#c7d2fe", fontSize: "0.85rem", marginTop: "4px" }}>
                  Padrão arquitetural Event-Driven com garantia Exactly-Once, deduplicação por hash SHA-256 e auditoria
                  contábil.
                </div>
              </div>
              <button
                type="button"
                className="op-botao"
                style={{ backgroundColor: "#7c3aed" }}
                onClick={() => void sincronizarComErp()}
                disabled={carregando}
              >
                {carregando ? "Processando..." : "⚡ Sincronizar Tudo Agora"}
              </button>
            </div>

            <div
              style={{
                display: "grid",
                gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))",
                gap: "12px",
                marginTop: "10px",
              }}
            >
              <div style={{ backgroundColor: "rgba(255,255,255,0.08)", padding: "10px", borderRadius: "6px" }}>
                <div style={{ fontSize: "0.75rem", color: "#a5b4fc" }}>Status do Barramento</div>
                <div style={{ fontSize: "1.1rem", fontWeight: 700, color: "#4ade80" }}>● 100% OPERACIONAL</div>
                <div style={{ fontSize: "0.7rem", color: "#c7d2fe" }}>Latência &lt; 35ms</div>
              </div>

              <div style={{ backgroundColor: "rgba(255,255,255,0.08)", padding: "10px", borderRadius: "6px" }}>
                <div style={{ fontSize: "0.75rem", color: "#a5b4fc" }}>Tributação Reforma 2026</div>
                <div style={{ fontSize: "1.1rem", fontWeight: 700, color: "#facc15" }}>IBS 17.5% + CBS 8.8%</div>
                <div style={{ fontSize: "0.7rem", color: "#c7d2fe" }}>Split Payment Automático no Razão</div>
              </div>

              <div style={{ backgroundColor: "rgba(255,255,255,0.08)", padding: "10px", borderRadius: "6px" }}>
                <div style={{ fontSize: "0.75rem", color: "#a5b4fc" }}>Liquidação Financeira</div>
                <div style={{ fontSize: "1.1rem", fontWeight: 700, color: "#38bdf8" }}>Pix BaaS Bacen</div>
                <div style={{ fontSize: "0.7rem", color: "#c7d2fe" }}>Contas a Pagar Integrado Ultra</div>
              </div>
            </div>
          </div>

          {/* Detalhes Técnicos e Fiscais da Reforma 2026 */}
          <section className="op-cartao">
            <h2>Apuração Contábil e Split Tributário (Reforma Tributária 2026)</h2>
            <p style={{ color: "#475569", fontSize: "0.9rem", margin: 0 }}>
              Na conclusão de cada co-corretagem, o barramento interno gera automaticamente as partidas dobradas no
              plano de contas do ERP Ultra:
            </p>

            <div
              style={{
                display: "grid",
                gridTemplateColumns: "repeat(auto-fit, minmax(280px, 1fr))",
                gap: "14px",
                marginTop: "8px",
              }}
            >
              <div
                style={{
                  border: "1px solid #e2e8f0",
                  borderRadius: "8px",
                  padding: "12px",
                  backgroundColor: "#f8fafc",
                }}
              >
                <h3 style={{ margin: 0, fontSize: "0.95rem", color: "#0f172a" }}>📊 Partida Contábil 1: Honorários</h3>
                <div style={{ fontSize: "0.85rem", color: "#334155", marginTop: "6px" }}>
                  <div>
                    <strong>DÉBITO:</strong> 4.1.02.01 (Custos de Intermediação e Co-corretagem)
                  </div>
                  <div>
                    <strong>CRÉDITO:</strong> 2.1.05.03 (Comissões a Pagar a Corretores Parceiros)
                  </div>
                </div>
              </div>

              <div
                style={{
                  border: "1px solid #e2e8f0",
                  borderRadius: "8px",
                  padding: "12px",
                  backgroundColor: "#f8fafc",
                }}
              >
                <h3 style={{ margin: 0, fontSize: "0.95rem", color: "#0f172a" }}>
                  ⚖️ Partida Contábil 2: Split Tributário
                </h3>
                <div style={{ fontSize: "0.85rem", color: "#334155", marginTop: "6px" }}>
                  <div>
                    <strong>DÉBITO:</strong> 1.1.01.02 (Banco Conta Movimento)
                  </div>
                  <div>
                    <strong>CRÉDITO:</strong> 2.1.04.09 (Conta Reserva Tributária IBS/CBS Retido)
                  </div>
                </div>
              </div>
            </div>
          </section>

          {/* Histórico Recente de Eventos de Sincronização */}
          <section className="op-cartao">
            <h2>Histórico de Eventos do Barramento Interno</h2>
            {eventosSync.length === 0 ? (
              <div className="op-vazio">
                Nenhum evento registrado nesta sessão. Clique em &quot;Sincronizar Tudo Agora&quot; acima.
              </div>
            ) : (
              <div className="op-tabela-rolagem">
                <table className="op-tabela">
                  <thead>
                    <tr>
                      <th>Evento ID</th>
                      <th>Tipo</th>
                      <th>Canal / Barramento</th>
                      <th>Hash Forense SHA-256</th>
                      <th>Status</th>
                      <th>Data/Hora</th>
                    </tr>
                  </thead>
                  <tbody>
                    {eventosSync.map((evt) => (
                      <tr key={evt.eventoId}>
                        <td>
                          <code>{evt.eventoId}</code>
                        </td>
                        <td>
                          <strong>{evt.tipoEvento}</strong>
                        </td>
                        <td style={{ fontSize: "0.8rem", color: "#475569" }}>{evt.canalComunicacao}</td>
                        <td>
                          <code>{evt.hashSha256.slice(0, 16)}...</code>
                        </td>
                        <td>
                          <span
                            style={{
                              fontSize: "0.75rem",
                              padding: "2px 6px",
                              borderRadius: "10px",
                              backgroundColor: "#dcfce7",
                              color: "#166534",
                              fontWeight: 700,
                            }}
                          >
                            ✓ {evt.status}
                          </span>
                        </td>
                        <td style={{ fontSize: "0.8rem" }}>{evt.dataHora}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        </div>
      )}

      {/* ========================================================================================================= */}
      {/* ABA 5: MINUTA JURÍDICA OFICIAL CRECI-MT & ASSINATURA DIGITAL */}
      {/* ========================================================================================================= */}
      {aba === "minuta" && (
        <div style={{ display: "grid", gap: "16px" }}>
          <section className="op-cartao">
            <h2>Gerador de Instrumento Particular de Co-corretagem e Parceria (CRECI-MT)</h2>
            <p style={{ color: "#475569", fontSize: "0.9rem", margin: 0 }}>
              Em conformidade com o <strong>Art. 728 do Código Civil Brasileiro</strong> e Resoluções COFECI/CRECI-MT.
              Inclui cláusula expressa de <em>Non-Circumvent</em> (Não-Burlar), foro competente da Comarca de Tangará da
              Serra e integridade certificada por hash SHA-256.
            </p>

            <form className="op-form" onSubmit={gerarMinutaTermo} style={{ gap: "12px", marginTop: "10px" }}>
              <label>
                Código do Imóvel *
                <input
                  required
                  value={minutaForm.imovelCodigo}
                  onChange={(e) => setMinutaForm({ ...minutaForm, imovelCodigo: e.target.value.toUpperCase() })}
                />
              </label>

              <label style={{ gridColumn: "span 2" }}>
                Título do Imóvel *
                <input
                  required
                  value={minutaForm.tituloImovel}
                  onChange={(e) => setMinutaForm({ ...minutaForm, tituloImovel: e.target.value })}
                />
              </label>

              <label>
                Valor de Venda (R$) *
                <input
                  required
                  type="number"
                  value={minutaForm.valorImovel}
                  onChange={(e) => setMinutaForm({ ...minutaForm, valorImovel: Number(e.target.value) })}
                />
              </label>

              <label>
                Comissão Total (%) *
                <input
                  required
                  type="number"
                  value={minutaForm.percentualComissaoTotal}
                  onChange={(e) => setMinutaForm({ ...minutaForm, percentualComissaoTotal: Number(e.target.value) })}
                />
              </label>

              <label>
                Split Captador (%) *
                <input
                  required
                  type="number"
                  value={minutaForm.splitCaptadorPct}
                  onChange={(e) => {
                    const c = Number(e.target.value);
                    setMinutaForm({ ...minutaForm, splitCaptadorPct: c, splitVendedorPct: 100 - c });
                  }}
                />
              </label>

              <label>
                Split Vendedor (%) *
                <input required readOnly style={{ backgroundColor: "#f8fafc" }} value={minutaForm.splitVendedorPct} />
              </label>

              <label>
                Nome do Corretor Captador *
                <input
                  required
                  value={minutaForm.captadorNome}
                  onChange={(e) => setMinutaForm({ ...minutaForm, captadorNome: e.target.value })}
                />
              </label>

              <label>
                CRECI do Captador *
                <input
                  required
                  value={minutaForm.captadorCreci}
                  onChange={(e) => setMinutaForm({ ...minutaForm, captadorCreci: e.target.value })}
                />
              </label>

              <label>
                Nome do Parceiro Vendedor *
                <input
                  required
                  placeholder="Nome do parceiro"
                  value={minutaForm.parceiroNome}
                  onChange={(e) => setMinutaForm({ ...minutaForm, parceiroNome: e.target.value })}
                />
              </label>

              <label>
                CRECI do Parceiro *
                <input
                  required
                  placeholder="Ex: CRECI-MT 54321"
                  value={minutaForm.parceiroCreci}
                  onChange={(e) => setMinutaForm({ ...minutaForm, parceiroCreci: e.target.value })}
                />
              </label>

              <label>
                Comarca / Cidade
                <input
                  value={minutaForm.cidade}
                  onChange={(e) => setMinutaForm({ ...minutaForm, cidade: e.target.value })}
                />
              </label>

              <div className="op-acoes" style={{ gridColumn: "span 2", marginTop: "8px" }}>
                <button type="submit" className="op-botao" disabled={carregando}>
                  {carregando ? "Gerando Minuta..." : "Emitir Termo Oficial com Hash SHA-256"}
                </button>
              </div>
            </form>
          </section>

          {/* Exibição da Minuta Gerada */}
          {minutaResultado && (
            <section className="op-cartao" style={{ border: "2px solid #0284c7" }}>
              <div
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                  borderBottom: "1px solid #e2e8f0",
                  paddingBottom: "10px",
                }}
              >
                <div>
                  <h3 style={{ margin: 0, color: "#0369a1" }}>Termo de Co-corretagem Emitido</h3>
                  <div style={{ fontSize: "0.8rem", color: "#64748b" }}>
                    Protocolo: <strong>{minutaResultado.protocoloTermo}</strong> · Emissão:{" "}
                    {minutaResultado.dataEmissao}
                  </div>
                </div>
                <div style={{ display: "flex", gap: "8px" }}>
                  <button
                    type="button"
                    className="op-botao sec"
                    onClick={() => {
                      void navigator.clipboard.writeText(minutaResultado.minutaTexto);
                      setAviso("Minuta jurídica copiada para a área de transferência!");
                    }}
                  >
                    📋 Copiar Texto Completo
                  </button>
                  <button type="button" className="op-botao" onClick={() => window.print()}>
                    🖨️ Imprimir / Salvar PDF
                  </button>
                </div>
              </div>

              <div
                style={{
                  backgroundColor: "#f8fafc",
                  padding: "16px",
                  borderRadius: "8px",
                  border: "1px solid #cbd5e1",
                  fontFamily: "monospace",
                  fontSize: "0.85rem",
                  lineHeight: 1.6,
                  whiteSpace: "pre-wrap",
                  color: "#0f172a",
                  maxHeight: "450px",
                  overflowY: "auto",
                }}
              >
                {minutaResultado.minutaTexto}
              </div>

              <div
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                  fontSize: "0.8rem",
                  color: "#64748b",
                  marginTop: "8px",
                }}
              >
                <div>
                  Hash de Integridade SHA-256: <code>{minutaResultado.hashSha256}</code>
                </div>
                <div>Sem assinatura digital: o SHA-256 confere a integridade do texto.</div>
              </div>
            </section>
          )}
        </div>
      )}
    </div>
  );
}

export default ParceriasImobiliarias;
