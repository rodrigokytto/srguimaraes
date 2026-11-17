import {
  Bot,
  Copy,
  DollarSign,
  Download,
  Edit2,
  ExternalLink,
  Eye,
  Gift,
  MapPin,
  MessageSquare,
  Pause,
  Play,
  Plus,
  QrCode,
  RefreshCw,
  Search,
  Send,
  ShieldCheck,
  Tag,
  Trash2,
  Users,
  X,
  Zap,
} from "lucide-react";
import type React from "react";
import { useEffect, useMemo, useState } from "react";
import { type CupomPromocional, type RegraCupom, servicoCuponsErpKytto } from "../../../api/src/erp-cupons-servico.ts";

interface PropsPainelCupons {
  empresaAtivaId: string;
  exibirToast: (msg: string) => void;
}

export function PainelCuponsPromocoesErpKytto({ empresaAtivaId, exibirToast }: PropsPainelCupons) {
  // Estado principal de dados
  const [cupons, setCupons] = useState<CupomPromocional[]>(() => servicoCuponsErpKytto.listarCupons(empresaAtivaId));
  const [busca, setBusca] = useState("");
  const [filtroStatus, setFiltroStatus] = useState<string>("todos");
  const [filtroTipo, setFiltroTipo] = useState<string>("todos");

  // Modais
  const [modalCriarEditarAberto, setModalCriarEditarAberto] = useState(false);
  const [cupomEmEdicao, setCupomEmEdicao] = useState<CupomPromocional | null>(null);

  const [modalDistribuirAberto, setModalDistribuirAberto] = useState(false);
  const [cupomParaDistribuir, setCupomParaDistribuir] = useState<CupomPromocional | null>(null);
  const [tomCopyIa, setTomCopyIa] = useState<"amigavel" | "urgencia" | "corporativo">("amigavel");
  const [copyMensagem, setCopyMensagem] = useState("");
  const [tipoDestinatario, setTipoDestinatario] = useState<"leads_recentes" | "clientes_resolve" | "manual">(
    "leads_recentes",
  );
  const [telefoneManual, setTelefoneManual] = useState("65996604681");
  const [disparandoCampanha, setDisparandoCampanha] = useState(false);

  const [modalQrAberto, setModalQrAberto] = useState(false);
  const [cupomQr, setCupomQr] = useState<CupomPromocional | null>(null);

  const [modalIaChatAberto, setModalIaChatAberto] = useState(false);
  const [chatMensagem, setChatMensagem] = useState("Olá, vocês têm algum cupom de desconto para reforma em Tangará?");
  const [chatHistorico, setChatHistorico] = useState<
    { id: string; autor: "cliente" | "casito"; texto: string; link?: string; horario: string }[]
  >([
    {
      id: "msg-0",
      autor: "casito",
      texto:
        "👋 Olá! Eu sou o Casito, mascote da Casa Nova! Como posso ajudar você hoje com reformas, manutenções ou imóveis em Tangará da Serra?",
      horario: "Agora",
    },
  ]);
  const [processandoIaChat, setProcessandoIaChat] = useState(false);

  // Formulário de Criação / Edição
  const [formCodigo, setFormCodigo] = useState("");
  const [formTitulo, setFormTitulo] = useState("");
  const [formDescricao, setFormDescricao] = useState("");
  const [formTipoDesconto, setFormTipoDesconto] = useState<CupomPromocional["tipoDesconto"]>("porcentagem");
  const [formValorDesconto, setFormValorDesconto] = useState<number>(10);
  const [formValorMinimo, setFormValorMinimo] = useState<number>(150);
  const [formValorMaximoDesconto, setFormValorMaximoDesconto] = useState<number>(100);
  const [formLimiteGlobal, setFormLimiteGlobal] = useState<number>(100);
  const [formLimitePorCpf, setFormLimitePorCpf] = useState<number>(1);
  const [formApenasPrimeiraCompra, setFormApenasPrimeiraCompra] = useState<boolean>(false);
  const [formBairros, setFormBairros] = useState<string[]>(["todos"]);
  const [formCategorias, setFormCategorias] = useState<string[]>(["todas"]);
  const [formDataInicio, setFormDataInicio] = useState<string>(() => new Date().toISOString().slice(0, 10));
  const [formDataFim, setFormDataFim] = useState<string>(() => {
    const d = new Date();
    d.setDate(d.getDate() + 30);
    return d.toISOString().slice(0, 10);
  });
  const [formStatus, setFormStatus] = useState<CupomPromocional["status"]>("ativo");

  // Recarregar cupons ao trocar de empresa
  useEffect(() => {
    setCupons(servicoCuponsErpKytto.listarCupons(empresaAtivaId));
  }, [empresaAtivaId]);

  // Métricas Consolidadas
  const metricas = useMemo(() => {
    const totalAtivos = cupons.filter((c) => c.status === "ativo").length;
    const totalEconomizado = cupons.reduce((acc, c) => acc + c.totalEconomizadoCentavos, 0);
    const totalVendas = cupons.reduce((acc, c) => acc + c.totalVendasGeradasCentavos, 0);
    const totalUsados = cupons.reduce((acc, c) => acc + c.regras.usosAtuais, 0);
    return {
      totalAtivos,
      totalEconomizadoReais: totalEconomizado / 100,
      totalVendasReais: totalVendas / 100,
      totalUsados,
    };
  }, [cupons]);

  // Lista Filtrada
  const cuponsFiltrados = useMemo(() => {
    return cupons.filter((c) => {
      if (filtroStatus !== "todos" && c.status !== filtroStatus) return false;
      if (filtroTipo !== "todos" && c.tipoDesconto !== filtroTipo) return false;
      if (busca.trim()) {
        const termo = busca.toLowerCase();
        return (
          c.codigo.toLowerCase().includes(termo) ||
          c.titulo.toLowerCase().includes(termo) ||
          c.descricao.toLowerCase().includes(termo)
        );
      }
      return true;
    });
  }, [cupons, filtroStatus, filtroTipo, busca]);

  // Abrir Modal de Criação
  const abrirCriarNovo = () => {
    setCupomEmEdicao(null);
    setFormCodigo("");
    setFormTitulo("");
    setFormDescricao("");
    setFormTipoDesconto("porcentagem");
    setFormValorDesconto(10);
    setFormValorMinimo(150);
    setFormValorMaximoDesconto(100);
    setFormLimiteGlobal(100);
    setFormLimitePorCpf(1);
    setFormApenasPrimeiraCompra(false);
    setFormBairros(["todos"]);
    setFormCategorias(["todas"]);
    setFormDataInicio(new Date().toISOString().slice(0, 10));
    const d = new Date();
    d.setDate(d.getDate() + 30);
    setFormDataFim(d.toISOString().slice(0, 10));
    setFormStatus("ativo");
    setModalCriarEditarAberto(true);
  };

  // Abrir Modal de Edição
  const abrirEditar = (cupom: CupomPromocional) => {
    setCupomEmEdicao(cupom);
    setFormCodigo(cupom.codigo);
    setFormTitulo(cupom.titulo);
    setFormDescricao(cupom.descricao);
    setFormTipoDesconto(cupom.tipoDesconto);
    setFormValorDesconto(cupom.tipoDesconto === "porcentagem" ? cupom.valorDesconto : cupom.valorDesconto / 100);
    setFormValorMinimo(cupom.regras.valorMinimoPedidoCentavos / 100);
    setFormValorMaximoDesconto(
      cupom.regras.valorMaximoDescontoCentavos ? cupom.regras.valorMaximoDescontoCentavos / 100 : 0,
    );
    setFormLimiteGlobal(cupom.regras.limiteUsoGlobal);
    setFormLimitePorCpf(cupom.regras.limitePorCpf);
    setFormApenasPrimeiraCompra(cupom.regras.apenasPrimeiraCompra);
    setFormBairros(cupom.regras.bairrosPermitidos);
    setFormCategorias(cupom.regras.categoriasPermitidas);
    setFormDataInicio(new Date(cupom.regras.dataInicioIso).toISOString().slice(0, 10));
    setFormDataFim(new Date(cupom.regras.dataFimIso).toISOString().slice(0, 10));
    setFormStatus(cupom.status);
    setModalCriarEditarAberto(true);
  };

  // Salvar Cupom (Criar ou Atualizar)
  const salvarCupom = (e: React.FormEvent) => {
    e.preventDefault();
    try {
      if (!formCodigo.trim()) {
        exibirToast("Informe o código alfanumérico do cupom.");
        return;
      }

      const valorDescontoCentavos =
        formTipoDesconto === "porcentagem" ? formValorDesconto : Math.round(formValorDesconto * 100);

      const dadosRegra: RegraCupom = {
        valorMinimoPedidoCentavos: Math.round(formValorMinimo * 100),
        valorMaximoDescontoCentavos:
          formValorMaximoDesconto > 0 ? Math.round(formValorMaximoDesconto * 100) : undefined,
        limiteUsoGlobal: formLimiteGlobal,
        usosAtuais: cupomEmEdicao ? cupomEmEdicao.regras.usosAtuais : 0,
        limitePorCpf: formLimitePorCpf,
        apenasPrimeiraCompra: formApenasPrimeiraCompra,
        bairrosPermitidos: formBairros.length ? formBairros : ["todos"],
        categoriasPermitidas: formCategorias.length ? formCategorias : ["todas"],
        dataInicioIso: new Date(formDataInicio).toISOString(),
        dataFimIso: new Date(formDataFim).toISOString(),
      };

      if (cupomEmEdicao) {
        servicoCuponsErpKytto.atualizarCupom(cupomEmEdicao.id, {
          codigo: formCodigo,
          titulo: formTitulo,
          descricao: formDescricao,
          tipoDesconto: formTipoDesconto,
          valorDesconto: valorDescontoCentavos,
          status: formStatus,
          regras: dadosRegra,
        });
        exibirToast(`Cupom ${formCodigo.toUpperCase()} atualizado com sucesso!`);
      } else {
        servicoCuponsErpKytto.criarCupom({
          empresaId: empresaAtivaId === "todos" ? "resolve_tga" : empresaAtivaId,
          codigo: formCodigo,
          titulo: formTitulo,
          descricao: formDescricao,
          tipoDesconto: formTipoDesconto,
          valorDesconto: valorDescontoCentavos,
          status: formStatus,
          regras: dadosRegra,
        });
        exibirToast(`Cupom ${formCodigo.toUpperCase()} criado e publicado com sucesso!`);
      }

      setCupons(servicoCuponsErpKytto.listarCupons(empresaAtivaId));
      setModalCriarEditarAberto(false);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : String(err);
      exibirToast(`Erro: ${msg}`);
    }
  };

  // Alternar Status (Publicar / Pausar)
  const alternarStatus = (cupom: CupomPromocional) => {
    const novo = cupom.status === "ativo" ? "pausado" : "ativo";
    servicoCuponsErpKytto.alterarStatus(cupom.id, novo);
    setCupons(servicoCuponsErpKytto.listarCupons(empresaAtivaId));
    exibirToast(`Cupom ${cupom.codigo} ${novo === "ativo" ? "ativado/publicado" : "pausado"} com sucesso!`);
  };

  // Excluir Cupom
  const excluirCupom = (cupom: CupomPromocional) => {
    if (window.confirm(`Deseja realmente excluir o cupom '${cupom.codigo}'? Esta ação removerá o código da loja.`)) {
      servicoCuponsErpKytto.excluirCupom(cupom.id);
      setCupons(servicoCuponsErpKytto.listarCupons(empresaAtivaId));
      exibirToast(`Cupom ${cupom.codigo} excluído com sucesso.`);
    }
  };

  // Copiar Link Direto para a Loja
  const copiarLinkLoja = (codigo: string) => {
    const link = `https://casanova.kytto.com.br/loja-resolve?cupom=${codigo}`;
    navigator.clipboard.writeText(link);
    exibirToast(`Link copiado: ${link}`);
  };

  // Copiar Código do Cupom
  const copiarCodigo = (codigo: string) => {
    navigator.clipboard.writeText(codigo);
    exibirToast(`Código ${codigo} copiado para a área de transferência!`);
  };

  // Abrir Modal de Distribuição WhatsApp
  const abrirDistribuirWhats = (cupom: CupomPromocional) => {
    setCupomParaDistribuir(cupom);
    const dadosCopy = servicoCuponsErpKytto.gerarCopyIaCasito(cupom.id, tomCopyIa);
    setCopyMensagem(dadosCopy.copyPrincipal);
    setModalDistribuirAberto(true);
  };

  // Mudar Tom da Copy e Regenerar com IA
  const regenerarCopyIa = (novoTom: "amigavel" | "urgencia" | "corporativo") => {
    setTomCopyIa(novoTom);
    if (cupomParaDistribuir) {
      const dados = servicoCuponsErpKytto.gerarCopyIaCasito(cupomParaDistribuir.id, novoTom);
      setCopyMensagem(dados.copyPrincipal);
      exibirToast(`Copy regenerada com estilo '${novoTom.toUpperCase()}'!`);
    }
  };

  // Disparar Campanha via WhatsApp
  const dispararCampanhaWhats = async () => {
    if (!cupomParaDistribuir) return;
    setDisparandoCampanha(true);

    try {
      const telefones =
        tipoDestinatario === "manual" ? [telefoneManual] : ["65996604681", "65999883320", "65999025800", "65999871239"];

      const res = await servicoCuponsErpKytto.distribuirCupomWhatsApp(cupomParaDistribuir.id, {
        telefones,
        mensagemCustomizada: copyMensagem,
        tom: tomCopyIa,
        nomeCampanha: `Distribuição Cupom ${cupomParaDistribuir.codigo}`,
      });

      exibirToast(res.mensagemRetorno);
      setCupons(servicoCuponsErpKytto.listarCupons(empresaAtivaId));
      setModalDistribuirAberto(false);
    } catch (e: unknown) {
      const msg = e instanceof Error ? e.message : String(e);
      exibirToast(`Erro no envio: ${msg}`);
    } finally {
      setDisparandoCampanha(false);
    }
  };

  // Abrir Modal de QR Code
  const abrirQrCode = (cupom: CupomPromocional) => {
    setCupomQr(cupom);
    setModalQrAberto(true);
  };

  // Enviar Mensagem no Teste do Chat com Casito
  const enviarChatTeste = () => {
    if (!chatMensagem.trim()) return;

    const textoEnvio = chatMensagem;
    setChatHistorico((prev) => [
      ...prev,
      {
        id: `msg_${Date.now()}_user`,
        autor: "cliente",
        texto: textoEnvio,
        horario: new Date().toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" }),
      },
    ]);
    setChatMensagem("");
    setProcessandoIaChat(true);

    setTimeout(() => {
      // Simulação via Casito Brain
      const cupomDestaque = cupons.find((c) => c.status === "ativo") || cupons[0];
      const link = `https://casanova.kytto.com.br/loja-resolve?cupom=${cupomDestaque?.codigo || "RESOLVE10"}`;

      let respostaTexto = "";
      if (
        textoEnvio.toLowerCase().includes("reforma") ||
        textoEnvio.toLowerCase().includes("cupom") ||
        textoEnvio.toLowerCase().includes("desconto")
      ) {
        respostaTexto = `Com certeza! 🎉 O Casito liberou o cupom especial *${cupomDestaque?.codigo}* garantindo *${
          cupomDestaque?.tipoDesconto === "porcentagem" ? `${cupomDestaque.valorDesconto}% OFF` : "Desconto Especial"
        }* em reformas e manutenções na Loja Resolve em Tangará da Serra!\n\nVocê pode aplicar clicando no link direto: ${link}\n\nO técnico já vai até seu endereço com nota fiscal e garantia de 90 dias. Deseja que eu agende agora? 🛠️✨`;
      } else {
        respostaTexto = `Entendido! Na Casa Nova você conta com corretores credenciados e técnicos da Loja Resolve para cuidar do seu patrimônio com agilidade. Posso te enviar um cupom de desconto para seu próximo serviço? 🏡🔑`;
      }

      setChatHistorico((prev) => [
        ...prev,
        {
          id: `msg-casito-${Date.now()}`,
          autor: "casito",
          texto: respostaTexto,
          link,
          horario: new Date().toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" }),
        },
      ]);
      setProcessandoIaChat(false);
    }, 1200);
  };

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
      {/* 1. Header com Métricas e Status dos Servidores */}
      <div
        style={{
          background: "linear-gradient(135deg, #091e3a 0%, #1e3a8a 100%)",
          borderRadius: 14,
          padding: "24px",
          color: "#ffffff",
          boxShadow: "0 10px 25px -5px rgba(9, 30, 58, 0.3)",
        }}
      >
        <div
          style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 16 }}
        >
          <div>
            <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 6 }}>
              <span
                style={{
                  background: "#10b981",
                  color: "#ffffff",
                  fontSize: 11,
                  fontWeight: 800,
                  padding: "3px 8px",
                  borderRadius: 20,
                  textTransform: "uppercase",
                  letterSpacing: "0.5px",
                }}
              >
                ● E-commerce & Fidelização
              </span>
              <span
                style={{
                  background: "rgba(255,255,255,0.15)",
                  color: "#cbd5e1",
                  fontSize: 11,
                  fontWeight: 600,
                  padding: "3px 8px",
                  borderRadius: 20,
                  display: "flex",
                  alignItems: "center",
                  gap: 4,
                }}
              >
                <Bot size={12} /> IA Casito Conectada
              </span>
            </div>
            <h2 style={{ fontSize: 24, fontWeight: 800, margin: "0 0 6px", color: "#ffffff" }}>
              Gestão de Cupons, Campanhas & Promoções 360°
            </h2>
            <p style={{ margin: 0, fontSize: 13, color: "#94a3b8", maxWidth: 650 }}>
              Crie regras estritas de desconto, limites de uso por CPF, restrição por bairro em Tangará da Serra e
              dispare campanhas ativas pelo Servidor Kytto / Meta com proteção anti-ban e inteligência neural.
            </p>
          </div>

          <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
            <button
              type="button"
              onClick={() => setModalIaChatAberto(true)}
              style={{
                background: "rgba(255,255,255,0.12)",
                color: "#ffffff",
                border: "1px solid rgba(255,255,255,0.25)",
                borderRadius: 8,
                padding: "10px 16px",
                fontSize: 13,
                fontWeight: 700,
                cursor: "pointer",
                display: "flex",
                alignItems: "center",
                gap: 8,
                transition: "all 0.2s ease",
              }}
            >
              <Bot size={16} color="#38bdf8" /> Testar com IA Casito
            </button>
            <button
              type="button"
              onClick={abrirCriarNovo}
              style={{
                background: "#10b981",
                color: "#ffffff",
                border: "none",
                borderRadius: 8,
                padding: "10px 18px",
                fontSize: 13,
                fontWeight: 800,
                cursor: "pointer",
                display: "flex",
                alignItems: "center",
                gap: 8,
                boxShadow: "0 4px 12px rgba(16, 185, 129, 0.4)",
              }}
            >
              <Plus size={16} /> Novo Cupom Promocional
            </button>
          </div>
        </div>

        {/* 4 Cards de Métricas */}
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))",
            gap: 16,
            marginTop: 24,
            paddingTop: 20,
            borderTop: "1px solid rgba(255,255,255,0.12)",
          }}
        >
          <div style={{ background: "rgba(255,255,255,0.06)", borderRadius: 10, padding: "14px 16px" }}>
            <div
              style={{ fontSize: 11, color: "#94a3b8", fontWeight: 600, display: "flex", alignItems: "center", gap: 6 }}
            >
              <Tag size={13} color="#38bdf8" /> Cupons Ativos em Circulação
            </div>
            <div style={{ fontSize: 24, fontWeight: 800, color: "#ffffff", marginTop: 4 }}>
              {metricas.totalAtivos}{" "}
              <span style={{ fontSize: 12, fontWeight: 500, color: "#94a3b8" }}>de {cupons.length}</span>
            </div>
          </div>

          <div style={{ background: "rgba(255,255,255,0.06)", borderRadius: 10, padding: "14px 16px" }}>
            <div
              style={{ fontSize: 11, color: "#94a3b8", fontWeight: 600, display: "flex", alignItems: "center", gap: 6 }}
            >
              <DollarSign size={13} color="#10b981" /> Vendas Alavancadas (GMV)
            </div>
            <div style={{ fontSize: 22, fontWeight: 800, color: "#10b981", marginTop: 4 }}>
              {metricas.totalVendasReais.toLocaleString("pt-BR", { style: "currency", currency: "BRL" })}
            </div>
          </div>

          <div style={{ background: "rgba(255,255,255,0.06)", borderRadius: 10, padding: "14px 16px" }}>
            <div
              style={{ fontSize: 11, color: "#94a3b8", fontWeight: 600, display: "flex", alignItems: "center", gap: 6 }}
            >
              <Gift size={13} color="#f59e0b" /> Economia Concedida aos Clientes
            </div>
            <div style={{ fontSize: 22, fontWeight: 800, color: "#f59e0b", marginTop: 4 }}>
              {metricas.totalEconomizadoReais.toLocaleString("pt-BR", { style: "currency", currency: "BRL" })}
            </div>
          </div>

          <div style={{ background: "rgba(255,255,255,0.06)", borderRadius: 10, padding: "14px 16px" }}>
            <div
              style={{ fontSize: 11, color: "#94a3b8", fontWeight: 600, display: "flex", alignItems: "center", gap: 6 }}
            >
              <Zap size={13} color="#a855f7" /> Servidor WhatsApp Primário
            </div>
            <div
              style={{
                fontSize: 13,
                fontWeight: 800,
                color: "#ffffff",
                marginTop: 6,
                display: "flex",
                alignItems: "center",
                gap: 6,
              }}
            >
              <span
                style={{ display: "inline-block", width: 8, height: 8, borderRadius: "50%", background: "#10b981" }}
              />
              Servidor Kytto (16ms) · Anti-Ban
            </div>
          </div>
        </div>
      </div>

      {/* 2. Barra de Filtros e Busca */}
      <div
        style={{
          background: "#ffffff",
          borderRadius: 12,
          border: "1px solid #e2e8f0",
          padding: "16px 20px",
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          flexWrap: "wrap",
          gap: 12,
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 12, flex: 1, minWidth: 260 }}>
          <div style={{ position: "relative", width: "100%", maxWidth: 380 }}>
            <Search
              size={16}
              color="#94a3b8"
              style={{ position: "absolute", left: 12, top: "50%", transform: "translateY(-50%)" }}
            />
            <input
              type="text"
              placeholder="Buscar por código, título ou palavra-chave..."
              value={busca}
              onChange={(e) => setBusca(e.target.value)}
              style={{
                width: "100%",
                padding: "9px 12px 9px 36px",
                borderRadius: 8,
                border: "1px solid #cbd5e1",
                fontSize: 13,
                outline: "none",
              }}
            />
          </div>

          <select
            value={filtroStatus}
            onChange={(e) => setFiltroStatus(e.target.value)}
            style={{
              padding: "9px 12px",
              borderRadius: 8,
              border: "1px solid #cbd5e1",
              fontSize: 13,
              fontWeight: 600,
              color: "#334155",
              background: "#ffffff",
            }}
          >
            <option value="todos">Todos os Status</option>
            <option value="ativo">● Ativos</option>
            <option value="pausado">⏸ Pausados</option>
            <option value="agendado">⏳ Agendados</option>
            <option value="expirado">✕ Expirados</option>
            <option value="esgotado">✕ Esgotados</option>
          </select>

          <select
            value={filtroTipo}
            onChange={(e) => setFiltroTipo(e.target.value)}
            style={{
              padding: "9px 12px",
              borderRadius: 8,
              border: "1px solid #cbd5e1",
              fontSize: 13,
              fontWeight: 600,
              color: "#334155",
              background: "#ffffff",
            }}
          >
            <option value="todos">Todos os Tipos de Desconto</option>
            <option value="porcentagem">% Porcentagem OFF</option>
            <option value="valor_fixo">R$ Valor Fixo OFF</option>
            <option value="frete_gratis">🚚 Deslocamento / Frete Grátis</option>
          </select>
        </div>

        <div style={{ fontSize: 13, color: "#64748b", fontWeight: 600 }}>
          Exibindo <strong>{cuponsFiltrados.length}</strong> cupom(ns)
        </div>
      </div>

      {/* 3. Grid de Cupons */}
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(340px, 1fr))", gap: 18 }}>
        {cuponsFiltrados.map((cupom) => {
          const percUsado = Math.min(100, Math.round((cupom.regras.usosAtuais / cupom.regras.limiteUsoGlobal) * 100));
          const isAtivo = cupom.status === "ativo";

          return (
            <div
              key={cupom.id}
              style={{
                background: "#ffffff",
                borderRadius: 12,
                border: isAtivo ? "1px solid #cbd5e1" : "1px solid #e2e8f0",
                boxShadow: isAtivo ? "0 4px 12px rgba(0,0,0,0.03)" : "none",
                display: "flex",
                flexDirection: "column",
                overflow: "hidden",
                transition: "transform 0.15s ease",
              }}
            >
              {/* Topo do Card */}
              <div
                style={{
                  padding: "16px 18px",
                  background: isAtivo ? "#f8fafc" : "#f1f5f9",
                  borderBottom: "1px solid #e2e8f0",
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                }}
              >
                <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                  <button
                    type="button"
                    onClick={() => copiarCodigo(cupom.codigo)}
                    title="Clique para copiar o código"
                    style={{
                      fontFamily: "monospace",
                      fontSize: 16,
                      fontWeight: 800,
                      color: "#091e3a",
                      background: "#ffffff",
                      border: "1px dashed #0284c7",
                      padding: "4px 10px",
                      borderRadius: 6,
                      cursor: "pointer",
                      display: "flex",
                      alignItems: "center",
                      gap: 6,
                    }}
                  >
                    {cupom.codigo} <Copy size={13} color="#0284c7" />
                  </button>

                  <span
                    style={{
                      fontSize: 11,
                      fontWeight: 700,
                      padding: "2px 8px",
                      borderRadius: 12,
                      background:
                        cupom.status === "ativo"
                          ? "#dcfce7"
                          : cupom.status === "pausado"
                            ? "#fef3c7"
                            : cupom.status === "expirado"
                              ? "#fee2e2"
                              : "#e2e8f0",
                      color:
                        cupom.status === "ativo"
                          ? "#15803d"
                          : cupom.status === "pausado"
                            ? "#b45309"
                            : cupom.status === "expirado"
                              ? "#b91c1c"
                              : "#475569",
                    }}
                  >
                    ● {cupom.status.toUpperCase()}
                  </span>
                </div>

                <div style={{ fontSize: 18, fontWeight: 900, color: "#16a34a" }}>
                  {cupom.tipoDesconto === "porcentagem"
                    ? `${cupom.valorDesconto}% OFF`
                    : cupom.tipoDesconto === "valor_fixo"
                      ? `R$ ${(cupom.valorDesconto / 100).toFixed(0)} OFF`
                      : cupom.tipoDesconto === "frete_gratis"
                        ? "FRETE FREE"
                        : "BRINDE"}
                </div>
              </div>

              {/* Corpo do Card */}
              <div style={{ padding: "16px 18px", flex: 1, display: "flex", flexDirection: "column", gap: 12 }}>
                <div>
                  <h4 style={{ margin: "0 0 4px", fontSize: 15, fontWeight: 800, color: "#0f172a" }}>{cupom.titulo}</h4>
                  <p style={{ margin: 0, fontSize: 12, color: "#64748b", lineHeight: 1.4 }}>{cupom.descricao}</p>
                </div>

                {/* Regras e Badges */}
                <div style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>
                  <span
                    style={{
                      fontSize: 11,
                      fontWeight: 600,
                      background: "#f1f5f9",
                      color: "#334155",
                      padding: "3px 8px",
                      borderRadius: 4,
                      display: "flex",
                      alignItems: "center",
                      gap: 4,
                    }}
                  >
                    <DollarSign size={11} color="#0284c7" /> Mín: R${" "}
                    {(cupom.regras.valorMinimoPedidoCentavos / 100).toFixed(2)}
                  </span>

                  {cupom.regras.valorMaximoDescontoCentavos && (
                    <span
                      style={{
                        fontSize: 11,
                        fontWeight: 600,
                        background: "#f1f5f9",
                        color: "#334155",
                        padding: "3px 8px",
                        borderRadius: 4,
                      }}
                    >
                      Teto: R$ {(cupom.regras.valorMaximoDescontoCentavos / 100).toFixed(2)}
                    </span>
                  )}

                  <span
                    style={{
                      fontSize: 11,
                      fontWeight: 600,
                      background: "#f1f5f9",
                      color: "#334155",
                      padding: "3px 8px",
                      borderRadius: 4,
                      display: "flex",
                      alignItems: "center",
                      gap: 4,
                    }}
                  >
                    <Users size={11} color="#64748b" /> Limite: {cupom.regras.limitePorCpf}/CPF
                  </span>

                  {cupom.regras.apenasPrimeiraCompra && (
                    <span
                      style={{
                        fontSize: 11,
                        fontWeight: 700,
                        background: "#fef3c7",
                        color: "#b45309",
                        padding: "3px 8px",
                        borderRadius: 4,
                        display: "flex",
                        alignItems: "center",
                        gap: 4,
                      }}
                    >
                      ⭐ 1ª Compra
                    </span>
                  )}

                  <span
                    style={{
                      fontSize: 11,
                      fontWeight: 600,
                      background: "#f1f5f9",
                      color: "#334155",
                      padding: "3px 8px",
                      borderRadius: 4,
                      display: "flex",
                      alignItems: "center",
                      gap: 4,
                    }}
                  >
                    <MapPin size={11} color="#ef4444" />
                    {cupom.regras.bairrosPermitidos.includes("todos")
                      ? "Todos os Bairros (TGA)"
                      : `${cupom.regras.bairrosPermitidos.length} Bairro(s) TGA`}
                  </span>
                </div>

                {/* Barra de Progresso de Utilizações */}
                <div style={{ marginTop: "auto", paddingTop: 8 }}>
                  <div
                    style={{
                      display: "flex",
                      justifyContent: "space-between",
                      fontSize: 11,
                      color: "#64748b",
                      marginBottom: 4,
                    }}
                  >
                    <span>
                      Utilizações:{" "}
                      <strong>
                        {cupom.regras.usosAtuais} de {cupom.regras.limiteUsoGlobal}
                      </strong>
                    </span>
                    <span>{percUsado}%</span>
                  </div>
                  <div style={{ width: "100%", height: 6, background: "#e2e8f0", borderRadius: 3, overflow: "hidden" }}>
                    <div
                      style={{
                        width: `${percUsado}%`,
                        height: "100%",
                        background: percUsado >= 90 ? "#ef4444" : "#10b981",
                        borderRadius: 3,
                      }}
                    />
                  </div>
                </div>
              </div>

              {/* Rodapé com Botões de Ação */}
              <div
                style={{
                  padding: "12px 18px",
                  background: "#f8fafc",
                  borderTop: "1px solid #e2e8f0",
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                  gap: 8,
                }}
              >
                <div style={{ display: "flex", gap: 6 }}>
                  <button
                    type="button"
                    onClick={() => abrirDistribuirWhats(cupom)}
                    title="Distribuir via Servidor Kytto & IA"
                    style={{
                      background: "#25d366",
                      color: "#ffffff",
                      border: "none",
                      borderRadius: 6,
                      padding: "7px 12px",
                      fontSize: 12,
                      fontWeight: 700,
                      cursor: "pointer",
                      display: "flex",
                      alignItems: "center",
                      gap: 6,
                    }}
                  >
                    <MessageSquare size={14} /> WhatsApp
                  </button>

                  <button
                    type="button"
                    onClick={() => abrirQrCode(cupom)}
                    title="Gerar e Baixar QR Code do Cupom"
                    style={{
                      background: "#ffffff",
                      color: "#0f172a",
                      border: "1px solid #cbd5e1",
                      borderRadius: 6,
                      padding: "7px 9px",
                      cursor: "pointer",
                    }}
                  >
                    <QrCode size={14} />
                  </button>

                  <button
                    type="button"
                    onClick={() => copiarLinkLoja(cupom.codigo)}
                    title="Copiar Link da Loja Resolve com cupom embutido"
                    style={{
                      background: "#ffffff",
                      color: "#0f172a",
                      border: "1px solid #cbd5e1",
                      borderRadius: 6,
                      padding: "7px 9px",
                      cursor: "pointer",
                    }}
                  >
                    <ExternalLink size={14} />
                  </button>
                </div>

                <div style={{ display: "flex", gap: 6 }}>
                  <button
                    type="button"
                    onClick={() => alternarStatus(cupom)}
                    title={cupom.status === "ativo" ? "Pausar Cupom" : "Ativar/Publicar Cupom"}
                    style={{
                      background: "#ffffff",
                      color: cupom.status === "ativo" ? "#b45309" : "#15803d",
                      border: "1px solid #cbd5e1",
                      borderRadius: 6,
                      padding: "7px 9px",
                      cursor: "pointer",
                    }}
                  >
                    {cupom.status === "ativo" ? <Pause size={14} /> : <Play size={14} />}
                  </button>

                  <button
                    type="button"
                    onClick={() => abrirEditar(cupom)}
                    title="Editar Regras e Conteúdo"
                    style={{
                      background: "#ffffff",
                      color: "#0284c7",
                      border: "1px solid #cbd5e1",
                      borderRadius: 6,
                      padding: "7px 9px",
                      cursor: "pointer",
                    }}
                  >
                    <Edit2 size={14} />
                  </button>

                  <button
                    type="button"
                    onClick={() => excluirCupom(cupom)}
                    title="Excluir Cupom"
                    style={{
                      background: "#ffffff",
                      color: "#dc2626",
                      border: "1px solid #cbd5e1",
                      borderRadius: 6,
                      padding: "7px 9px",
                      cursor: "pointer",
                    }}
                  >
                    <Trash2 size={14} />
                  </button>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* 4. Modal de Criação / Edição de Cupom */}
      {modalCriarEditarAberto && (
        <div
          style={{
            position: "fixed",
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            background: "rgba(15, 23, 42, 0.7)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            zIndex: 9999,
            padding: "20px",
          }}
        >
          <div
            style={{
              background: "#ffffff",
              borderRadius: 14,
              width: "100%",
              maxWidth: 680,
              maxHeight: "90vh",
              overflowY: "auto",
              boxShadow: "0 25px 50px -12px rgba(0, 0, 0, 0.25)",
            }}
          >
            <div
              style={{
                padding: "20px 24px",
                borderBottom: "1px solid #e2e8f0",
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                background: "#f8fafc",
              }}
            >
              <div>
                <h3 style={{ margin: 0, fontSize: 18, fontWeight: 800, color: "#091e3a" }}>
                  {cupomEmEdicao ? `Editar Cupom '${cupomEmEdicao.codigo}'` : "Novo Cupom Promocional"}
                </h3>
                <p style={{ margin: "4px 0 0", fontSize: 12, color: "#64748b" }}>
                  Defina as regras comerciais, restrições e limites de desconto para a Loja Resolve e WhatsApp.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setModalCriarEditarAberto(false)}
                style={{ background: "none", border: "none", cursor: "pointer", color: "#64748b" }}
              >
                <X size={20} />
              </button>
            </div>

            <form onSubmit={salvarCupom} style={{ padding: "24px", display: "flex", flexDirection: "column", gap: 18 }}>
              {/* Linha 1: Código e Tipo */}
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 16 }}>
                <div>
                  <label style={{ display: "block", fontSize: 12, fontWeight: 700, color: "#334155", marginBottom: 6 }}>
                    Código do Cupom (ex: RESOLVE10) *
                  </label>
                  <input
                    type="text"
                    required
                    value={formCodigo}
                    onChange={(e) => setFormCodigo(e.target.value.toUpperCase().replace(/\s+/g, ""))}
                    placeholder="EX: REFORMA20"
                    style={{
                      width: "100%",
                      padding: "9px 12px",
                      borderRadius: 8,
                      border: "1px solid #cbd5e1",
                      fontFamily: "monospace",
                      fontWeight: 700,
                      textTransform: "uppercase",
                      fontSize: 14,
                    }}
                  />
                </div>

                <div>
                  <label style={{ display: "block", fontSize: 12, fontWeight: 700, color: "#334155", marginBottom: 6 }}>
                    Tipo de Desconto *
                  </label>
                  <select
                    value={formTipoDesconto}
                    onChange={(e) => setFormTipoDesconto(e.target.value as CupomPromocional["tipoDesconto"])}
                    style={{
                      width: "100%",
                      padding: "9px 12px",
                      borderRadius: 8,
                      border: "1px solid #cbd5e1",
                      fontWeight: 600,
                      fontSize: 13,
                    }}
                  >
                    <option value="porcentagem">Porcentagem (%) de Desconto</option>
                    <option value="valor_fixo">Valor Fixo (R$) de Desconto</option>
                    <option value="frete_gratis">Deslocamento / Frete Grátis</option>
                  </select>
                </div>
              </div>

              {/* Linha 2: Valor do Desconto e Título */}
              <div style={{ display: "grid", gridTemplateColumns: "1fr 2fr", gap: 16 }}>
                <div>
                  <label style={{ display: "block", fontSize: 12, fontWeight: 700, color: "#334155", marginBottom: 6 }}>
                    {formTipoDesconto === "porcentagem" ? "Percentual (%)" : "Valor do Desconto (R$)"} *
                  </label>
                  <input
                    type="number"
                    required
                    min={1}
                    value={formValorDesconto}
                    onChange={(e) => setFormValorDesconto(Number(e.target.value))}
                    style={{
                      width: "100%",
                      padding: "9px 12px",
                      borderRadius: 8,
                      border: "1px solid #cbd5e1",
                      fontWeight: 700,
                      fontSize: 14,
                    }}
                  />
                </div>

                <div>
                  <label style={{ display: "block", fontSize: 12, fontWeight: 700, color: "#334155", marginBottom: 6 }}>
                    Título Comercial *
                  </label>
                  <input
                    type="text"
                    required
                    value={formTitulo}
                    onChange={(e) => setFormTitulo(e.target.value)}
                    placeholder="Ex: 15% OFF em Manutenções de Ar Condicionado"
                    style={{
                      width: "100%",
                      padding: "9px 12px",
                      borderRadius: 8,
                      border: "1px solid #cbd5e1",
                      fontSize: 13,
                    }}
                  />
                </div>
              </div>

              {/* Linha 3: Descrição */}
              <div>
                <label style={{ display: "block", fontSize: 12, fontWeight: 700, color: "#334155", marginBottom: 6 }}>
                  Descrição e Condições Visíveis ao Cliente
                </label>
                <textarea
                  rows={2}
                  value={formDescricao}
                  onChange={(e) => setFormDescricao(e.target.value)}
                  placeholder="Explique o benefício de forma clara para o cliente..."
                  style={{
                    width: "100%",
                    padding: "9px 12px",
                    borderRadius: 8,
                    border: "1px solid #cbd5e1",
                    fontSize: 13,
                    resize: "vertical",
                  }}
                />
              </div>

              {/* Seção de Regras Estritas */}
              <div style={{ background: "#f8fafc", padding: "16px", borderRadius: 10, border: "1px solid #e2e8f0" }}>
                <h4
                  style={{
                    margin: "0 0 12px",
                    fontSize: 13,
                    fontWeight: 800,
                    color: "#091e3a",
                    display: "flex",
                    alignItems: "center",
                    gap: 6,
                  }}
                >
                  <ShieldCheck size={16} color="#0284c7" /> Regras de Validação & Limites
                </h4>

                <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))", gap: 14 }}>
                  <div>
                    <label
                      style={{ display: "block", fontSize: 11, fontWeight: 700, color: "#475569", marginBottom: 4 }}
                    >
                      Valor Mínimo do Pedido (R$)
                    </label>
                    <input
                      type="number"
                      min={0}
                      value={formValorMinimo}
                      onChange={(e) => setFormValorMinimo(Number(e.target.value))}
                      style={{
                        width: "100%",
                        padding: "7px 10px",
                        borderRadius: 6,
                        border: "1px solid #cbd5e1",
                        fontSize: 13,
                      }}
                    />
                  </div>

                  <div>
                    <label
                      style={{ display: "block", fontSize: 11, fontWeight: 700, color: "#475569", marginBottom: 4 }}
                    >
                      Teto Máximo de Desconto (R$)
                    </label>
                    <input
                      type="number"
                      min={0}
                      placeholder="0 = Sem teto"
                      value={formValorMaximoDesconto}
                      onChange={(e) => setFormValorMaximoDesconto(Number(e.target.value))}
                      style={{
                        width: "100%",
                        padding: "7px 10px",
                        borderRadius: 6,
                        border: "1px solid #cbd5e1",
                        fontSize: 13,
                      }}
                    />
                  </div>

                  <div>
                    <label
                      style={{ display: "block", fontSize: 11, fontWeight: 700, color: "#475569", marginBottom: 4 }}
                    >
                      Limite Global de Usos
                    </label>
                    <input
                      type="number"
                      min={1}
                      value={formLimiteGlobal}
                      onChange={(e) => setFormLimiteGlobal(Number(e.target.value))}
                      style={{
                        width: "100%",
                        padding: "7px 10px",
                        borderRadius: 6,
                        border: "1px solid #cbd5e1",
                        fontSize: 13,
                      }}
                    />
                  </div>

                  <div>
                    <label
                      style={{ display: "block", fontSize: 11, fontWeight: 700, color: "#475569", marginBottom: 4 }}
                    >
                      Limite de Usos por CPF
                    </label>
                    <input
                      type="number"
                      min={1}
                      value={formLimitePorCpf}
                      onChange={(e) => setFormLimitePorCpf(Number(e.target.value))}
                      style={{
                        width: "100%",
                        padding: "7px 10px",
                        borderRadius: 6,
                        border: "1px solid #cbd5e1",
                        fontSize: 13,
                      }}
                    />
                  </div>
                </div>

                <div style={{ marginTop: 12 }}>
                  <label
                    style={{
                      display: "flex",
                      alignItems: "center",
                      gap: 8,
                      fontSize: 12,
                      fontWeight: 700,
                      color: "#334155",
                      cursor: "pointer",
                    }}
                  >
                    <input
                      type="checkbox"
                      checked={formApenasPrimeiraCompra}
                      onChange={(e) => setFormApenasPrimeiraCompra(e.target.checked)}
                      style={{ width: 16, height: 16, accentColor: "#091e3a" }}
                    />
                    Cupom exclusivo para novos clientes (1ª compra na Casa Nova)
                  </label>
                </div>
              </div>

              {/* Linha de Datas e Status */}
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 14 }}>
                <div>
                  <label style={{ display: "block", fontSize: 12, fontWeight: 700, color: "#334155", marginBottom: 6 }}>
                    Data Início Vigência
                  </label>
                  <input
                    type="date"
                    value={formDataInicio}
                    onChange={(e) => setFormDataInicio(e.target.value)}
                    style={{
                      width: "100%",
                      padding: "8px 10px",
                      borderRadius: 8,
                      border: "1px solid #cbd5e1",
                      fontSize: 13,
                    }}
                  />
                </div>

                <div>
                  <label style={{ display: "block", fontSize: 12, fontWeight: 700, color: "#334155", marginBottom: 6 }}>
                    Data Término Vigência
                  </label>
                  <input
                    type="date"
                    value={formDataFim}
                    onChange={(e) => setFormDataFim(e.target.value)}
                    style={{
                      width: "100%",
                      padding: "8px 10px",
                      borderRadius: 8,
                      border: "1px solid #cbd5e1",
                      fontSize: 13,
                    }}
                  />
                </div>

                <div>
                  <label style={{ display: "block", fontSize: 12, fontWeight: 700, color: "#334155", marginBottom: 6 }}>
                    Status do Cupom
                  </label>
                  <select
                    value={formStatus}
                    onChange={(e) => setFormStatus(e.target.value as CupomPromocional["status"])}
                    style={{
                      width: "100%",
                      padding: "8px 10px",
                      borderRadius: 8,
                      border: "1px solid #cbd5e1",
                      fontSize: 13,
                      fontWeight: 600,
                    }}
                  >
                    <option value="ativo">● Ativo (Publicado)</option>
                    <option value="pausado">⏸ Pausado</option>
                    <option value="agendado">⏳ Agendado</option>
                  </select>
                </div>
              </div>

              {/* Botões Finais do Modal */}
              <div
                style={{
                  display: "flex",
                  justifyContent: "flex-end",
                  gap: 12,
                  marginTop: 12,
                  paddingTop: 16,
                  borderTop: "1px solid #e2e8f0",
                }}
              >
                <button
                  type="button"
                  onClick={() => setModalCriarEditarAberto(false)}
                  style={{
                    background: "#f1f5f9",
                    color: "#475569",
                    border: "none",
                    borderRadius: 8,
                    padding: "10px 18px",
                    fontSize: 13,
                    fontWeight: 700,
                    cursor: "pointer",
                  }}
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  style={{
                    background: "#091e3a",
                    color: "#ffffff",
                    border: "none",
                    borderRadius: 8,
                    padding: "10px 22px",
                    fontSize: 13,
                    fontWeight: 800,
                    cursor: "pointer",
                    boxShadow: "0 4px 12px rgba(9, 30, 58, 0.3)",
                  }}
                >
                  {cupomEmEdicao ? "Salvar Modificações" : "Criar e Publicar Cupom"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* 5. Modal de Distribuição WhatsApp WAHA & IA Casito */}
      {modalDistribuirAberto && cupomParaDistribuir && (
        <div
          style={{
            position: "fixed",
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            background: "rgba(15, 23, 42, 0.7)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            zIndex: 9999,
            padding: "20px",
          }}
        >
          <div
            style={{
              background: "#ffffff",
              borderRadius: 14,
              width: "100%",
              maxWidth: 720,
              maxHeight: "92vh",
              overflowY: "auto",
              boxShadow: "0 25px 50px -12px rgba(0, 0, 0, 0.25)",
            }}
          >
            <div
              style={{
                padding: "20px 24px",
                borderBottom: "1px solid #e2e8f0",
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                background: "#091e3a",
                color: "#ffffff",
              }}
            >
              <div>
                <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                  <span
                    style={{
                      background: "#25d366",
                      color: "#ffffff",
                      fontSize: 11,
                      fontWeight: 800,
                      padding: "2px 8px",
                      borderRadius: 12,
                    }}
                  >
                    ● WhatsApp Servidor Kytto
                  </span>
                  <span style={{ fontSize: 12, color: "#94a3b8" }}>Proteção Anti-Ban Ativa</span>
                </div>
                <h3 style={{ margin: "6px 0 0", fontSize: 18, fontWeight: 800, color: "#ffffff" }}>
                  Disparo de Campanha: Cupom {cupomParaDistribuir.codigo}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setModalDistribuirAberto(false)}
                style={{ background: "none", border: "none", cursor: "pointer", color: "#94a3b8" }}
              >
                <X size={20} />
              </button>
            </div>

            <div style={{ padding: "24px", display: "flex", flexDirection: "column", gap: 18 }}>
              {/* Seletor de Servidor e Tom da IA */}
              <div style={{ display: "grid", gridTemplateColumns: "1.2fr 1fr", gap: 16 }}>
                <div>
                  <label style={{ display: "block", fontSize: 12, fontWeight: 700, color: "#334155", marginBottom: 6 }}>
                    Servidor WhatsApp de Disparo
                  </label>
                  <div
                    style={{
                      padding: "10px 14px",
                      borderRadius: 8,
                      background: "#f8fafc",
                      border: "1px solid #cbd5e1",
                      fontSize: 13,
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "space-between",
                    }}
                  >
                    <div>
                      <strong style={{ color: "#091e3a" }}>Servidor Kytto (Primário)</strong>
                      <div style={{ fontSize: 11, color: "#64748b" }}>Proxy HTTPS Caddy · Latência: 16ms</div>
                    </div>
                    <span
                      style={{
                        fontSize: 11,
                        fontWeight: 800,
                        color: "#16a34a",
                        background: "#dcfce7",
                        padding: "3px 8px",
                        borderRadius: 10,
                      }}
                    >
                      ONLINE
                    </span>
                  </div>
                </div>

                <div>
                  <label style={{ display: "block", fontSize: 12, fontWeight: 700, color: "#334155", marginBottom: 6 }}>
                    Público-Alvo
                  </label>
                  <select
                    value={tipoDestinatario}
                    onChange={(e) =>
                      setTipoDestinatario(e.target.value as "manual" | "leads_recentes" | "clientes_resolve")
                    }
                    style={{
                      width: "100%",
                      padding: "10px 12px",
                      borderRadius: 8,
                      border: "1px solid #cbd5e1",
                      fontSize: 13,
                      fontWeight: 600,
                    }}
                  >
                    <option value="leads_recentes">Leads Recentes WhatsApp (4 contatos)</option>
                    <option value="clientes_resolve">Base Clientes Loja Resolve</option>
                    <option value="manual">Telefone Específico (Teste Rápido)</option>
                  </select>
                </div>
              </div>

              {tipoDestinatario === "manual" && (
                <div>
                  <label style={{ display: "block", fontSize: 12, fontWeight: 700, color: "#334155", marginBottom: 6 }}>
                    Número com DDD (ex: 65996604681)
                  </label>
                  <input
                    type="text"
                    value={telefoneManual}
                    onChange={(e) => setTelefoneManual(e.target.value)}
                    placeholder="65996604681"
                    style={{
                      width: "100%",
                      padding: "9px 12px",
                      borderRadius: 8,
                      border: "1px solid #cbd5e1",
                      fontSize: 13,
                    }}
                  />
                </div>
              )}

              {/* Botões de Estilo da Copy IA */}
              <div>
                <div
                  style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 8 }}
                >
                  <label style={{ fontSize: 12, fontWeight: 700, color: "#334155" }}>
                    Copy Persuasiva Gerada pela IA Casito
                  </label>
                  <div style={{ display: "flex", gap: 6 }}>
                    <button
                      type="button"
                      onClick={() => regenerarCopyIa("amigavel")}
                      style={{
                        padding: "4px 10px",
                        borderRadius: 6,
                        border: "none",
                        background: tomCopyIa === "amigavel" ? "#091e3a" : "#f1f5f9",
                        color: tomCopyIa === "amigavel" ? "#ffffff" : "#475569",
                        fontSize: 11,
                        fontWeight: 700,
                        cursor: "pointer",
                      }}
                    >
                      🤝 Amigável
                    </button>
                    <button
                      type="button"
                      onClick={() => regenerarCopyIa("urgencia")}
                      style={{
                        padding: "4px 10px",
                        borderRadius: 6,
                        border: "none",
                        background: tomCopyIa === "urgencia" ? "#091e3a" : "#f1f5f9",
                        color: tomCopyIa === "urgencia" ? "#ffffff" : "#475569",
                        fontSize: 11,
                        fontWeight: 700,
                        cursor: "pointer",
                      }}
                    >
                      🚨 Urgência
                    </button>
                    <button
                      type="button"
                      onClick={() => regenerarCopyIa("corporativo")}
                      style={{
                        padding: "4px 10px",
                        borderRadius: 6,
                        border: "none",
                        background: tomCopyIa === "corporativo" ? "#091e3a" : "#f1f5f9",
                        color: tomCopyIa === "corporativo" ? "#ffffff" : "#475569",
                        fontSize: 11,
                        fontWeight: 700,
                        cursor: "pointer",
                      }}
                    >
                      🏢 Corporativo
                    </button>
                  </div>
                </div>

                <textarea
                  rows={6}
                  value={copyMensagem}
                  onChange={(e) => setCopyMensagem(e.target.value)}
                  style={{
                    width: "100%",
                    padding: "12px",
                    borderRadius: 8,
                    border: "1px solid #cbd5e1",
                    fontSize: 13,
                    fontFamily: "inherit",
                    lineHeight: 1.5,
                  }}
                />
              </div>

              {/* Box de Prévia do WhatsApp */}
              <div style={{ background: "#e5ddd5", borderRadius: 10, padding: "16px" }}>
                <div
                  style={{
                    fontSize: 11,
                    fontWeight: 700,
                    color: "#54656f",
                    marginBottom: 8,
                    display: "flex",
                    alignItems: "center",
                    gap: 6,
                  }}
                >
                  <Eye size={13} /> Prévia da Mensagem (WhatsApp Oficial)
                </div>
                <div
                  style={{
                    background: "#ffffff",
                    borderRadius: "8px 8px 8px 0",
                    padding: "12px 14px",
                    maxWidth: "85%",
                    boxShadow: "0 1px 2px rgba(0,0,0,0.15)",
                    fontSize: 13,
                    color: "#111b21",
                    whiteSpace: "pre-wrap",
                    lineHeight: 1.45,
                  }}
                >
                  {copyMensagem}
                  <div style={{ textAlign: "right", fontSize: 10, color: "#667781", marginTop: 4 }}>
                    {new Date().toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" })} ✓✓
                  </div>
                </div>
              </div>

              {/* Informações Anti-Ban */}
              <div
                style={{
                  background: "#f0fdf4",
                  border: "1px solid #bbf7d0",
                  borderRadius: 8,
                  padding: "12px 14px",
                  fontSize: 12,
                  color: "#166534",
                  display: "flex",
                  alignItems: "center",
                  gap: 10,
                }}
              >
                <ShieldCheck size={18} color="#16a34a" />
                <div>
                  <strong>Proteção Anti-Meta em Operação:</strong> Digitação simulada com jitter dinâmico (~3.8s),
                  spin-syntax léxica ativa e trava automática para não violar o horário silencioso (21h às 08h).
                </div>
              </div>

              {/* Botões do Modal */}
              <div
                style={{
                  display: "flex",
                  justifyContent: "flex-end",
                  gap: 12,
                  paddingTop: 12,
                  borderTop: "1px solid #e2e8f0",
                }}
              >
                <button
                  type="button"
                  onClick={() => setModalDistribuirAberto(false)}
                  style={{
                    background: "#f1f5f9",
                    color: "#475569",
                    border: "none",
                    borderRadius: 8,
                    padding: "10px 18px",
                    fontSize: 13,
                    fontWeight: 700,
                    cursor: "pointer",
                  }}
                >
                  Cancelar
                </button>
                <button
                  type="button"
                  disabled={disparandoCampanha}
                  onClick={dispararCampanhaWhats}
                  style={{
                    background: "#25d366",
                    color: "#ffffff",
                    border: "none",
                    borderRadius: 8,
                    padding: "10px 22px",
                    fontSize: 13,
                    fontWeight: 800,
                    cursor: "pointer",
                    display: "flex",
                    alignItems: "center",
                    gap: 8,
                    boxShadow: "0 4px 12px rgba(37, 211, 102, 0.4)",
                  }}
                >
                  {disparandoCampanha ? (
                    <>
                      <RefreshCw size={16} className="animar-spin" /> Disparando pelo Servidor...
                    </>
                  ) : (
                    <>
                      <Send size={16} /> Disparar Campanha pelo Servidor Kytto
                    </>
                  )}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* 6. Modal de QR Code do Cupom */}
      {modalQrAberto && cupomQr && (
        <div
          style={{
            position: "fixed",
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            background: "rgba(15, 23, 42, 0.7)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            zIndex: 9999,
            padding: "20px",
          }}
        >
          <div
            style={{
              background: "#ffffff",
              borderRadius: 14,
              width: "100%",
              maxWidth: 460,
              padding: "28px",
              boxShadow: "0 25px 50px -12px rgba(0, 0, 0, 0.25)",
              textAlign: "center",
            }}
          >
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 16 }}>
              <h3 style={{ margin: 0, fontSize: 17, fontWeight: 800, color: "#091e3a" }}>QR Code Promocional</h3>
              <button
                type="button"
                onClick={() => setModalQrAberto(false)}
                style={{ background: "none", border: "none", cursor: "pointer", color: "#64748b" }}
              >
                <X size={20} />
              </button>
            </div>

            <div
              style={{
                background: "#f8fafc",
                borderRadius: 12,
                border: "2px solid #091e3a",
                padding: "20px",
                display: "inline-block",
                marginBottom: 16,
              }}
            >
              <img
                src={`https://api.qrserver.com/v1/create-qr-code/?size=200x200&data=https://casanova.kytto.com.br/loja-resolve?cupom=${cupomQr.codigo}`}
                alt={`QR Code Cupom ${cupomQr.codigo}`}
                style={{ width: 190, height: 190, display: "block" }}
              />
              <div
                style={{
                  fontFamily: "monospace",
                  fontSize: 18,
                  fontWeight: 900,
                  color: "#091e3a",
                  marginTop: 12,
                  letterSpacing: "1px",
                }}
              >
                {cupomQr.codigo}
              </div>
            </div>

            <p style={{ margin: "0 0 16px", fontSize: 13, color: "#475569" }}>
              Aponte a câmera do celular para abrir a Loja Resolve com o desconto de{" "}
              <strong>
                {cupomQr.tipoDesconto === "porcentagem"
                  ? `${cupomQr.valorDesconto}% OFF`
                  : `R$ ${(cupomQr.valorDesconto / 100).toFixed(0)} OFF`}
              </strong>{" "}
              já aplicado na sacola!
            </p>

            <div style={{ display: "flex", gap: 10, justifyContent: "center" }}>
              <button
                type="button"
                onClick={() => copiarLinkLoja(cupomQr.codigo)}
                style={{
                  background: "#f1f5f9",
                  color: "#091e3a",
                  border: "1px solid #cbd5e1",
                  borderRadius: 8,
                  padding: "9px 16px",
                  fontSize: 13,
                  fontWeight: 700,
                  cursor: "pointer",
                  display: "flex",
                  alignItems: "center",
                  gap: 6,
                }}
              >
                <Copy size={15} /> Copiar Link
              </button>

              <button
                type="button"
                onClick={() => window.print()}
                style={{
                  background: "#091e3a",
                  color: "#ffffff",
                  border: "none",
                  borderRadius: 8,
                  padding: "9px 18px",
                  fontSize: 13,
                  fontWeight: 800,
                  cursor: "pointer",
                  display: "flex",
                  alignItems: "center",
                  gap: 6,
                }}
              >
                <Download size={15} /> Imprimir Cartaz
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 7. Modal de Teste da IA Casito */}
      {modalIaChatAberto && (
        <div
          style={{
            position: "fixed",
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            background: "rgba(15, 23, 42, 0.7)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            zIndex: 9999,
            padding: "20px",
          }}
        >
          <div
            style={{
              background: "#ffffff",
              borderRadius: 14,
              width: "100%",
              maxWidth: 580,
              height: "75vh",
              display: "flex",
              flexDirection: "column",
              overflow: "hidden",
              boxShadow: "0 25px 50px -12px rgba(0, 0, 0, 0.25)",
            }}
          >
            {/* Topo do Chat */}
            <div
              style={{
                padding: "16px 20px",
                background: "#091e3a",
                color: "#ffffff",
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
              }}
            >
              <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                <div
                  style={{
                    width: 36,
                    height: 36,
                    borderRadius: "50%",
                    background: "#0284c7",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                  }}
                >
                  <Bot size={20} color="#ffffff" />
                </div>
                <div>
                  <h3 style={{ margin: 0, fontSize: 15, fontWeight: 800, color: "#ffffff" }}>
                    IA Casito · Atendimento WhatsApp
                  </h3>
                  <div style={{ fontSize: 11, color: "#38bdf8", display: "flex", alignItems: "center", gap: 4 }}>
                    <span
                      style={{
                        display: "inline-block",
                        width: 6,
                        height: 6,
                        borderRadius: "50%",
                        background: "#10b981",
                      }}
                    />
                    Reconhecimento de Cupons Ativo
                  </div>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setModalIaChatAberto(false)}
                style={{ background: "none", border: "none", cursor: "pointer", color: "#94a3b8" }}
              >
                <X size={20} />
              </button>
            </div>

            {/* Mensagens */}
            <div
              style={{
                flex: 1,
                padding: "20px",
                background: "#f8fafc",
                overflowY: "auto",
                display: "flex",
                flexDirection: "column",
                gap: 14,
              }}
            >
              {chatHistorico.map((m, _idx) => (
                <div
                  key={m.id}
                  style={{
                    alignSelf: m.autor === "cliente" ? "flex-end" : "flex-start",
                    maxWidth: "80%",
                    background: m.autor === "cliente" ? "#091e3a" : "#ffffff",
                    color: m.autor === "cliente" ? "#ffffff" : "#0f172a",
                    padding: "12px 16px",
                    borderRadius: m.autor === "cliente" ? "12px 12px 0 12px" : "12px 12px 12px 0",
                    border: m.autor === "cliente" ? "none" : "1px solid #e2e8f0",
                    fontSize: 13,
                    lineHeight: 1.5,
                    boxShadow: "0 2px 4px rgba(0,0,0,0.04)",
                  }}
                >
                  <div style={{ whiteSpace: "pre-wrap" }}>{m.texto}</div>
                  {m.link && (
                    <a
                      href={m.link}
                      target="_blank"
                      rel="noopener noreferrer"
                      style={{
                        display: "inline-flex",
                        alignItems: "center",
                        gap: 6,
                        color: "#0284c7",
                        fontWeight: 700,
                        marginTop: 8,
                        fontSize: 12,
                        textDecoration: "underline",
                      }}
                    >
                      <ExternalLink size={13} /> Abrir Loja com Cupom
                    </a>
                  )}
                  <div
                    style={{
                      fontSize: 10,
                      color: m.autor === "cliente" ? "#94a3b8" : "#64748b",
                      textAlign: "right",
                      marginTop: 4,
                    }}
                  >
                    {m.horario}
                  </div>
                </div>
              ))}
              {processandoIaChat && (
                <div
                  style={{
                    alignSelf: "flex-start",
                    color: "#64748b",
                    fontSize: 12,
                    display: "flex",
                    alignItems: "center",
                    gap: 6,
                  }}
                >
                  <RefreshCw size={13} className="animar-spin" /> Casito está digitando com jitter humano...
                </div>
              )}
            </div>

            {/* Input do Chat */}
            <div
              style={{
                padding: "14px 18px",
                borderTop: "1px solid #e2e8f0",
                background: "#ffffff",
                display: "flex",
                gap: 10,
              }}
            >
              <input
                type="text"
                value={chatMensagem}
                onChange={(e) => setChatMensagem(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && enviarChatTeste()}
                placeholder="Pergunte ao Casito sobre cupons ou reformas..."
                style={{
                  flex: 1,
                  padding: "10px 14px",
                  borderRadius: 8,
                  border: "1px solid #cbd5e1",
                  fontSize: 13,
                  outline: "none",
                }}
              />
              <button
                type="button"
                onClick={enviarChatTeste}
                disabled={processandoIaChat}
                style={{
                  background: "#091e3a",
                  color: "#ffffff",
                  border: "none",
                  borderRadius: 8,
                  padding: "10px 16px",
                  cursor: "pointer",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                }}
              >
                <Send size={16} />
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
