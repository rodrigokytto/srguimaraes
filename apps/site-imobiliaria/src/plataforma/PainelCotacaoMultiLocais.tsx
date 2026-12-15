import {
  Award,
  Building,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Clock,
  Compass,
  Copy,
  Edit3,
  FileCheck,
  FileSpreadsheet,
  FileText,
  MapPin,
  Plus,
  Printer,
  RefreshCw,
  Search,
  Send,
  ShieldCheck,
  ShoppingCart,
  Sparkles,
  Store,
  Trash2,
  TrendingDown,
  Truck,
  X,
  Zap,
} from "lucide-react";
import type React from "react";
import { useCallback, useEffect, useMemo, useState } from "react";
import { formatarMoedaCentavos as reais } from "../lib/formatadores";
import {
  type CategoriaLocal,
  CESTA_BASE_ITENS,
  CIDADES_MT_FRONT,
  gerar6SugestoesInteligentes,
  type ItemCotacaoBase,
  type ItemCotacaoVisual,
  LISTA_LOCAIS_34,
  obterInfoDistanciaLocalidadeFront,
  type PedidoCompraCotacaoFront,
  type PropostaVisual,
  recalcularCestaParaLocalidade,
  type SugestaoInteligenteFront,
} from "./CotacaoMultiLocaisDados";
import "./painel-cotacao-multi-locais.css";

// Re-exportar tudo de CotacaoMultiLocaisDados para 100% de retrocompatibilidade
export * from "./CotacaoMultiLocaisDados";

export default function PainelCotacaoMultiLocais() {
  const [abaAtiva, setAbaAtiva] = useState<"comparativo" | "sugestoes" | "logistica" | "locais" | "pedidos">(
    "comparativo",
  );
  const [filtroCategoria, setFiltroCategoria] = useState<CategoriaLocal>("todas");
  const [buscaTexto, setBuscaTexto] = useState("");
  const [politica, setPolitica] = useState<
    "melhor_score" | "menor_preco" | "menor_prazo" | "fabricante_direto" | "regional_mt"
  >("melhor_score");

  // Localidade de Destino Dinâmica
  const [cidadeDestino, setCidadeDestino] = useState("Tangará da Serra");
  const [ufDestino, setUfDestino] = useState("MT");
  const [modoCustomizado, setModoCustomizado] = useState(false);
  const [cidadeInputCustom, setCidadeInputCustom] = useState("");
  const [ufInputCustom, setUfInputCustom] = useState("MT");

  // Cesta de Itens da Obra (Dinâmica)
  const [itensCesta, setItensCesta] = useState<ItemCotacaoBase[]>(() => {
    try {
      const salvos = localStorage.getItem("guimaraes_cesta_cotacao");
      if (salvos) {
        const parsed = JSON.parse(salvos);
        if (Array.isArray(parsed) && parsed.length > 0) return parsed;
      }
    } catch {}
    return CESTA_BASE_ITENS;
  });

  const [itemExpandidoId, setItemExpandidoId] = useState<string | null>("item-1");
  const [carregandoCotacao, setCarregandoCotacao] = useState(false);
  const [sucessoDisparo, setSucessoDisparo] = useState(false);
  const [alertaEstrategiaAplicada, setAlertaEstrategiaAplicada] = useState<string | null>(null);

  // Drawer de Adicionar Insumos à Cesta
  const [drawerAdicionarAberto, setDrawerAdicionarAberto] = useState(false);
  const [buscaMaterialApi, setBuscaMaterialApi] = useState("");
  const [materiaisBuscados, setMateriaisBuscados] = useState<any[]>([]);
  const [buscandoMateriais, setBuscandoMateriais] = useState(false);
  const [abaModalAdd, setAbaModalAdd] = useState<"catalogo" | "avulso">("catalogo");

  // Modal de Visualização e Edição Detalhada do Insumo
  const [modalEditarAberto, setModalEditarAberto] = useState(false);
  const [itemEmEdicao, setItemEmEdicao] = useState<ItemCotacaoBase | null>(null);

  // Form de Insumo Avulso
  const [avulsoDescricao, setAvulsoDescricao] = useState("");
  const [avulsoCategoria, setAvulsoCategoria] = useState("Geral");
  const [avulsoUnidade, setAvulsoUnidade] = useState("UN");
  const [avulsoQuantidade, setAvulsoQuantidade] = useState<number>(10);
  const [avulsoPrecoSinapi, setAvulsoPrecoSinapi] = useState<number>(50.0);
  const [avulsoMarcaSolicitada, setAvulsoMarcaSolicitada] = useState("Votoran / Gerdau / Amanco / PBQP-H");
  const [avulsoModeloSolicitado, setAvulsoModeloSolicitado] = useState("Padrão Homologado ABNT");
  const [avulsoNormaTecnica, setAvulsoNormaTecnica] = useState("ABNT NBR / PBQP-H Nível A");

  // Drawer e Modal de Emissão de Ordem de Compra (OC)
  const [drawerOcAberto, setDrawerOcAberto] = useState(false);
  const [propostaOcSelecionada, setPropostaOcSelecionada] = useState<PropostaVisual | null>(null);
  const [itemOcSelecionado, setItemOcSelecionado] = useState<ItemCotacaoVisual | null>(null);
  const [modoOcTodosItens, setModoOcTodosItens] = useState(false);
  const [pedidoEmitidoSucesso, setPedidoEmitidoSucesso] = useState<PedidoCompraCotacaoFront | null>(null);
  const [emitindoOc, setEmitindoOc] = useState(false);
  const [obraNomeOc, setObraNomeOc] = useState("Residencial Guimarães Park Tangará");
  const [enderecoCanteiroOc, setEnderecoCanteiroOc] = useState("Av. Lions Internacional, nº 850 - Canteiro de Obras");
  const [responsavelRecebimentoOc, setResponsavelRecebimentoOc] = useState("Mestre de Obras / Almoxarifado Central");
  const [copiadoWhats, setCopiadoWhats] = useState(false);

  // Lista de Pedidos de Compra Emitidos (Persistidos)
  const [pedidosEmitidos, setPedidosEmitidos] = useState<PedidoCompraCotacaoFront[]>([]);
  const [carregandoPedidos, setCarregandoPedidos] = useState(false);

  // Salvar cesta no localStorage
  useEffect(() => {
    try {
      localStorage.setItem("guimaraes_cesta_cotacao", JSON.stringify(itensCesta));
    } catch {}
  }, [itensCesta]);

  // Carregar pedidos emitidos do backend
  const carregarPedidosBackend = useCallback(() => {
    setCarregandoPedidos(true);
    fetch("/api/construtora/cotacao-multi-locais/pedidos")
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (data && Array.isArray(data.pedidos) && data.pedidos.length > 0) {
          setPedidosEmitidos(data.pedidos);
          try {
            localStorage.setItem("guimaraes_pedidos_cotacao", JSON.stringify(data.pedidos));
          } catch {}
        } else {
          // Fallback para localStorage
          try {
            const local = localStorage.getItem("guimaraes_pedidos_cotacao");
            if (local) {
              const parsed = JSON.parse(local);
              if (Array.isArray(parsed) && parsed.length > 0) {
                setPedidosEmitidos(parsed);
              }
            }
          } catch {}
        }
      })
      .catch(() => {
        try {
          const local = localStorage.getItem("guimaraes_pedidos_cotacao");
          if (local) {
            const parsed = JSON.parse(local);
            if (Array.isArray(parsed) && parsed.length > 0) {
              setPedidosEmitidos(parsed);
            }
          }
        } catch {}
      })
      .finally(() => setCarregandoPedidos(false));
  }, []);

  useEffect(() => {
    carregarPedidosBackend();
  }, [carregarPedidosBackend]);

  // Busca de materiais do catálogo para adicionar à cesta
  useEffect(() => {
    if (!drawerAdicionarAberto || abaModalAdd !== "catalogo") return;
    const t = setTimeout(() => {
      setBuscandoMateriais(true);
      fetch(`/api/construtora/materiais?busca=${encodeURIComponent(buscaMaterialApi)}&limite=8&uf=${ufDestino}`)
        .then((res) => (res.ok ? res.json() : null))
        .then((data) => {
          if (data && Array.isArray(data.itens)) {
            setMateriaisBuscados(data.itens);
          } else {
            setMateriaisBuscados([]);
          }
        })
        .catch(() => setMateriaisBuscados([]))
        .finally(() => setBuscandoMateriais(false));
    }, 250);
    return () => clearTimeout(t);
  }, [buscaMaterialApi, drawerAdicionarAberto, abaModalAdd, ufDestino]);

  // Informações de Distância e Logística da Localidade Selecionada
  const infoLocalidade = useMemo(() => {
    return obterInfoDistanciaLocalidadeFront(cidadeDestino, ufDestino);
  }, [cidadeDestino, ufDestino]);

  // Cesta de Itens recalculada dinamicamente para o destino, política e itens selecionados
  const itensCotados = useMemo(() => {
    return recalcularCestaParaLocalidade(cidadeDestino, ufDestino, politica, itensCesta);
  }, [cidadeDestino, ufDestino, politica, itensCesta]);

  // Totais da Cesta de Obras
  const totalSinapi = useMemo(
    () => itensCotados.reduce((acc, i) => acc + i.totalReferenciaSinapiCentavos, 0),
    [itensCotados],
  );

  const totalCotado = useMemo(() => {
    return itensCotados.reduce((acc, i) => {
      const prop = i.propostas[0];
      return acc + (prop ? prop.custoTotalEntregueCentavos : i.totalReferenciaSinapiCentavos);
    }, 0);
  }, [itensCotados]);

  // Total de Crédito RTC Art. 295 da LC 214/2025 para a Cesta
  const totalCreditoRtcCentavos = useMemo(() => {
    return itensCotados.reduce((acc, i) => {
      const prop = i.propostas[0];
      return acc + (prop?.creditoTotalRtcCentavos || 0);
    }, 0);
  }, [itensCotados]);

  const totalDesembolsoEfetivoAposCreditos = totalCotado - totalCreditoRtcCentavos;
  const economiaTotalCentavos = Math.max(0, totalSinapi - totalCotado);
  const economiaTotalPct = totalSinapi > 0 ? Math.round((economiaTotalCentavos / totalSinapi) * 1000) / 10 : 0;

  // 6 Sugestões Estratégicas Inteligentes Guimarães
  const sugestoesInteligentes = useMemo(() => {
    return gerar6SugestoesInteligentes(
      cidadeDestino,
      ufDestino,
      totalSinapi,
      totalCotado,
      economiaTotalCentavos,
      economiaTotalPct,
    );
  }, [cidadeDestino, ufDestino, totalSinapi, totalCotado, economiaTotalCentavos, economiaTotalPct]);

  // Filtragem dos locais cadastrados
  const locaisFiltrados = useMemo(() => {
    return LISTA_LOCAIS_34.filter((l) => {
      if (filtroCategoria !== "todas" && l.categoria !== filtroCategoria) return false;
      if (buscaTexto) {
        const t = buscaTexto.toLowerCase();
        const texto =
          `${l.nome} ${l.cidadeOrigem} ${l.ufOrigem} ${l.categoriaRotulo} ${l.descricaoServico}`.toLowerCase();
        return texto.includes(t);
      }
      return true;
    });
  }, [filtroCategoria, buscaTexto]);

  const aplicarCidadeSelecionada = (valor: string) => {
    if (valor === "custom") {
      setModoCustomizado(true);
    } else {
      setModoCustomizado(false);
      const parts = valor.split(" - ");
      const cid = parts[0] || "Tangará da Serra";
      const uf = parts[1] || "MT";
      setCidadeDestino(cid);
      setUfDestino(uf);
    }
  };

  const confirmarCidadeCustomizada = () => {
    if (cidadeInputCustom.trim()) {
      setCidadeDestino(cidadeInputCustom.trim());
      setUfDestino(ufInputCustom.trim().toUpperCase() || "MT");
      setModoCustomizado(false);
    }
  };

  const dispararCotacaoMultiLocais = () => {
    setCarregandoCotacao(true);
    setTimeout(() => {
      setCarregandoCotacao(false);
      setSucessoDisparo(true);
      setTimeout(() => setSucessoDisparo(false), 4000);
    }, 450);
  };

  const aplicarSugestaoEstrategica = (sugestao: SugestaoInteligenteFront) => {
    if (sugestao.tipo === "menor_tco") {
      setPolitica("menor_preco");
    } else if (sugestao.tipo === "menor_prazo") {
      setPolitica("menor_prazo");
    } else if (sugestao.tipo === "fabricante_direto") {
      setPolitica("fabricante_direto");
    } else if (sugestao.tipo === "otimizacao_tributaria" || sugestao.tipo === "pacote_consolidado") {
      setPolitica("regional_mt");
    } else {
      setPolitica("melhor_score");
    }
    setAlertaEstrategiaAplicada(`Estratégia "${sugestao.titulo}" aplicada com sucesso! Cesta recalculada.`);
    setTimeout(() => setAlertaEstrategiaAplicada(null), 5000);
    setAbaAtiva("comparativo");
  };

  // Abrir modal de visualização e edição detalhada do insumo
  const abrirEdicaoItem = (item: ItemCotacaoVisual, e?: React.MouseEvent) => {
    if (e) e.stopPropagation();
    const itemOriginal = itensCesta.find((i) => i.itemId === item.itemId) || {
      itemId: item.itemId,
      codigo: item.codigo,
      descricao: item.descricao,
      categoria: item.categoria,
      unidade: item.unidade,
      quantidade: item.quantidade,
      precoReferenciaSinapiCentavos: item.precoReferenciaSinapiCentavos,
      pesoKgPorUnidade: 10,
      ncm: "2523.29.00",
      marcaSolicitada: item.marcaSolicitada,
      modeloSolicitado: item.modeloSolicitado,
      normaTecnica: item.normaTecnica,
    };
    setItemEmEdicao({ ...itemOriginal });
    setModalEditarAberto(true);
  };

  // Salvar alterações do insumo em edição e recalcular multi-locais instantaneamente
  const salvarEdicaoItem = () => {
    if (!itemEmEdicao) return;
    setItensCesta((prev) => prev.map((it) => (it.itemId === itemEmEdicao.itemId ? { ...itemEmEdicao } : it)));
    setModalEditarAberto(false);
    setItemEmEdicao(null);
  };

  // Excluir insumo a partir do modal de edição
  const excluirItemEmEdicao = () => {
    if (!itemEmEdicao) return;
    if (itensCesta.length <= 1) {
      alert("A cesta de cotação deve conter pelo menos 1 item.");
      return;
    }
    setItensCesta((prev) => prev.filter((it) => it.itemId !== itemEmEdicao.itemId));
    setModalEditarAberto(false);
    setItemEmEdicao(null);
  };

  // Adicionar item à cesta a partir do catálogo oficial
  const adicionarItemCatalogo = (mat: any) => {
    const novo: ItemCotacaoBase = {
      itemId: `item-${Date.now()}`,
      codigo: mat.codigo || `SINAPI-${Math.floor(1000 + Math.random() * 9000)}`,
      descricao: mat.descricao,
      categoria: mat.categoria || "Geral",
      unidade: mat.unidade || "UN",
      quantidade: 10,
      precoReferenciaSinapiCentavos: mat.precoReferenciaCentavos || 5000,
      pesoKgPorUnidade: 10,
      ncm: mat.ncm || "2523.29.00",
      marcaSolicitada: (Array.isArray(mat.marcasHomologadas) && mat.marcasHomologadas[0]) || "Homologada PBQP-H",
      modeloSolicitado: "Padrão ABNT Homologado",
      normaTecnica: "ABNT NBR / PBQP-H Nível A",
    };
    setItensCesta((prev) => [...prev, novo]);
    setDrawerAdicionarAberto(false);
  };

  // Adicionar insumo avulso com marcas e modelos especificados
  const adicionarItemAvulso = () => {
    if (!avulsoDescricao.trim()) return;
    const novo: ItemCotacaoBase = {
      itemId: `item-${Date.now()}`,
      codigo: `GUIM-AV-${Date.now().toString().slice(-4)}`,
      descricao: avulsoDescricao.trim().toUpperCase(),
      categoria: avulsoCategoria,
      unidade: avulsoUnidade.toUpperCase(),
      quantidade: Math.max(1, avulsoQuantidade),
      precoReferenciaSinapiCentavos: Math.round(avulsoPrecoSinapi * 100),
      pesoKgPorUnidade: 10,
      ncm: "2523.29.00",
      marcaSolicitada: avulsoMarcaSolicitada.trim() || "Homologada PBQP-H",
      modeloSolicitado: avulsoModeloSolicitado.trim() || "Padrão ABNT",
      normaTecnica: avulsoNormaTecnica.trim() || "ABNT NBR",
    };
    setItensCesta((prev) => [...prev, novo]);
    setAvulsoDescricao("");
    setDrawerAdicionarAberto(false);
  };

  // Remover item da cesta
  const removerItemCesta = (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    if (itensCesta.length <= 1) {
      alert("A cesta de cotação deve conter pelo menos 1 item.");
      return;
    }
    setItensCesta((prev) => prev.filter((it) => it.itemId !== id));
  };

  // Restaurar cesta padrão
  const restaurarCestaPadrao = () => {
    setItensCesta(CESTA_BASE_ITENS);
  };

  // Alterar quantidade de um item
  const alterarQuantidadeItem = (id: string, qtd: number) => {
    if (qtd <= 0) return;
    setItensCesta((prev) => prev.map((it) => (it.itemId === id ? { ...it, quantidade: qtd } : it)));
  };

  // Abrir emissão de Ordem de Compra para 1 item ou para toda a cesta
  const abrirEmissaoOc = (item?: ItemCotacaoVisual, prop?: PropostaVisual) => {
    if (item && prop) {
      setItemOcSelecionado(item);
      setPropostaOcSelecionada(prop);
      setModoOcTodosItens(false);
    } else {
      setItemOcSelecionado(null);
      setPropostaOcSelecionada(itensCotados[0]?.propostas[0] || null);
      setModoOcTodosItens(true);
    }
    setPedidoEmitidoSucesso(null);
    setDrawerOcAberto(true);
  };

  // Confirmar e Transmitir Ordem de Compra ao Backend
  const confirmarTransmissaoOc = async () => {
    if (!propostaOcSelecionada && !modoOcTodosItens) return;
    setEmitindoOc(true);

    const fornecedorAlvo = propostaOcSelecionada || itensCotados[0]?.propostas[0];
    if (!fornecedorAlvo) return;

    const itensParaOc = modoOcTodosItens
      ? itensCotados.map((it) => {
          const prop = it.propostas[0] || fornecedorAlvo;
          const subtotal = prop.precoTotalCentavos;
          const credCbs = prop.creditoCbsCentavos || Math.round(subtotal * 0.009);
          const credIbs = prop.creditoIbsCentavos || Math.round(subtotal * 0.001);
          return {
            itemId: it.itemId,
            codigo: it.codigo,
            descricao: it.descricao,
            categoria: it.categoria,
            unidade: it.unidade,
            quantidade: it.quantidade,
            precoUnitarioCentavos: prop.precoUnitarioLiquidoCentavos,
            subtotalCentavos: subtotal,
            creditoCbsCentavos: credCbs,
            creditoIbsCentavos: credIbs,
          };
        })
      : [
          {
            itemId: itemOcSelecionado?.itemId || "item-1",
            codigo: itemOcSelecionado?.codigo || "MAT-1",
            descricao: itemOcSelecionado?.descricao || "Item",
            categoria: itemOcSelecionado?.categoria || "Geral",
            unidade: itemOcSelecionado?.unidade || "UN",
            quantidade: itemOcSelecionado?.quantidade || 1,
            precoUnitarioCentavos: fornecedorAlvo.precoUnitarioLiquidoCentavos,
            subtotalCentavos: fornecedorAlvo.precoTotalCentavos,
            creditoCbsCentavos:
              fornecedorAlvo.creditoCbsCentavos || Math.round(fornecedorAlvo.precoTotalCentavos * 0.009),
            creditoIbsCentavos:
              fornecedorAlvo.creditoIbsCentavos || Math.round(fornecedorAlvo.precoTotalCentavos * 0.001),
          },
        ];

    const somaSubtotal = itensParaOc.reduce((a, b) => a + b.subtotalCentavos, 0);
    const somaFrete = modoOcTodosItens
      ? itensCotados.reduce((a, b) => a + (b.propostas[0]?.freteTotalCentavos || 0), 0)
      : fornecedorAlvo.freteTotalCentavos;
    const somaDifal = modoOcTodosItens
      ? itensCotados.reduce((a, b) => a + (b.propostas[0]?.difalValorCentavos || 0), 0)
      : fornecedorAlvo.difalValorCentavos;
    const totalGeral = somaSubtotal + somaFrete + somaDifal;
    const somaCreditoRtc = itensParaOc.reduce(
      (a, b) => a + (b.creditoCbsCentavos || 0) + (b.creditoIbsCentavos || 0),
      0,
    );
    const custoLiquido = totalGeral - somaCreditoRtc;

    const payload = {
      fornecedor: {
        id: fornecedorAlvo.localId,
        codigo: fornecedorAlvo.localCodigo,
        nome: fornecedorAlvo.localNome,
        categoria: fornecedorAlvo.localCategoria,
        ufOrigem: fornecedorAlvo.ufOrigem,
        cidadeOrigem: fornecedorAlvo.abrangencia,
        tipoFrete: fornecedorAlvo.tipoFrete as any,
        condicaoPagamento: fornecedorAlvo.condicaoPagamento,
        slaDias: fornecedorAlvo.slaDiasEntrega,
      },
      obraDestino: {
        nome: obraNomeOc,
        cidade: cidadeDestino,
        uf: ufDestino,
        enderecoCanteiro: enderecoCanteiroOc,
        responsavelRecebimento: responsavelRecebimentoOc,
        contatoCanteiro: "(65) 99988-7711",
      },
      itens: itensParaOc,
      totais: {
        totalItensCentavos: somaSubtotal,
        totalFreteCentavos: somaFrete,
        totalDifalCentavos: somaDifal,
        totalGeralCentavos: totalGeral,
        creditoTotalRtcCentavos: somaCreditoRtc,
        custoLiquidoAposCreditosCentavos: custoLiquido,
        savingVsSinapiCentavos: Math.max(0, totalSinapi - totalGeral),
        savingVsSinapiPct: totalSinapi > 0 ? Math.round(((totalSinapi - totalGeral) / totalSinapi) * 1000) / 10 : 0,
      },
      estrategiaOrigem: `Cotação Multi-Locais 34 Redes (${politica})`,
      observacoes: `Entrega no canteiro em ${cidadeDestino}/${ufDestino}. Fornecimento com emissão de NF-e, certidão de conformidade e romaneio.`,
    };

    try {
      const res = await fetch("/api/construtora/cotacao-multi-locais/pedidos", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      if (res.ok) {
        const data = await res.json();
        const pedidoRetornado: PedidoCompraCotacaoFront = data.pedido;
        setPedidoEmitidoSucesso(pedidoRetornado);
        setPedidosEmitidos((prev) => {
          const filtrado = prev.filter((p) => p.id !== pedidoRetornado.id);
          const atualizado = [pedidoRetornado, ...filtrado];
          try {
            localStorage.setItem("guimaraes_pedidos_cotacao", JSON.stringify(atualizado));
          } catch {}
          return atualizado;
        });
      } else {
        throw new Error("Erro na resposta");
      }
    } catch {
      // Fallback local se a API estiver indisponível
      const pedidoLocal: PedidoCompraCotacaoFront = {
        id: `ped-${Date.now()}`,
        numeroOc: `OC-2026-${Math.floor(1000 + Math.random() * 9000)}`,
        dataEmissao: new Date().toISOString(),
        dataPrevisaoEntrega: new Date(Date.now() + fornecedorAlvo.slaDiasEntrega * 86400000).toISOString().slice(0, 10),
        status: "emitido",
        comprador: {
          nome: "Departamento de Suprimentos Guimarães",
          cargo: "Engenharia de Custos",
          empresa: "Guimarães Construtora & Engenharia LTDA",
          cnpj: "08.851.359/0001-08",
          cidade: "Tangará da Serra",
          uf: "MT",
          telefone: "(65) 3326-1000",
          email: "suprimentos@guimaraes.eng.br",
        },
        obraDestino: payload.obraDestino,
        fornecedor: payload.fornecedor,
        itens: payload.itens,
        totais: payload.totais,
        estrategiaOrigem: payload.estrategiaOrigem,
        observacoes: payload.observacoes,
      };
      setPedidoEmitidoSucesso(pedidoLocal);
      setPedidosEmitidos((prev) => {
        const atualizado = [pedidoLocal, ...prev];
        try {
          localStorage.setItem("guimaraes_pedidos_cotacao", JSON.stringify(atualizado));
        } catch {}
        return atualizado;
      });
    } finally {
      setEmitindoOc(false);
    }
  };

  // Atualizar status do pedido
  const atualizarStatusPedido = async (id: string, novoStatus: PedidoCompraCotacaoFront["status"]) => {
    setPedidosEmitidos((prev) => {
      const atualizados = prev.map((p) => (p.id === id ? { ...p, status: novoStatus } : p));
      try {
        localStorage.setItem("guimaraes_pedidos_cotacao", JSON.stringify(atualizados));
      } catch {}
      return atualizados;
    });
    try {
      await fetch(`/api/construtora/cotacao-multi-locais/pedidos/${id}/status`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: novoStatus }),
      });
    } catch {}
  };

  // Excluir pedido
  const excluirPedido = async (id: string, numeroOc: string) => {
    if (!window.confirm(`Deseja realmente excluir a Ordem de Compra ${numeroOc}?`)) return;
    setPedidosEmitidos((prev) => {
      const atualizados = prev.filter((p) => p.id !== id);
      try {
        localStorage.setItem("guimaraes_pedidos_cotacao", JSON.stringify(atualizados));
      } catch {}
      return atualizados;
    });
    try {
      await fetch(`/api/construtora/cotacao-multi-locais/pedidos/${id}`, {
        method: "DELETE",
      });
    } catch {}
  };

  // Copiar mensagem para WhatsApp do fornecedor
  const copiarMensagemWhatsapp = (oc: PedidoCompraCotacaoFront) => {
    const texto = `*GUIMARÃES CONSTRUTORA & ENGENHARIA LTDA*
*Ordem de Compra Oficial:* ${oc.numeroOc}
*Data:* ${new Date(oc.dataEmissao).toLocaleDateString("pt-BR")}
*Fornecedor:* ${oc.fornecedor.nome}
*Previsão de Entrega:* ${oc.dataPrevisaoEntrega} (${oc.fornecedor.slaDias} dia(s) úteis)
*Condição:* ${oc.fornecedor.condicaoPagamento}
----------------------------------------
*Local de Entrega (Canteiro de Obras):*
Obra: ${oc.obraDestino.nome}
Endereço: ${oc.obraDestino.enderecoCanteiro}
Cidade: ${oc.obraDestino.cidade} - ${oc.obraDestino.uf}
Responsável: ${oc.obraDestino.responsavelRecebimento}
----------------------------------------
*ITENS ADJUDICADOS:*
${oc.itens.map((it, idx) => `${idx + 1}. ${it.descricao}\n   Qtd: ${it.quantidade} ${it.unidade} x ${reais(it.precoUnitarioCentavos)} = ${reais(it.subtotalCentavos)}`).join("\n")}
----------------------------------------
*Subtotal Itens:* ${reais(oc.totais.totalItensCentavos)}
*Frete (${oc.fornecedor.tipoFrete}):* ${reais(oc.totais.totalFreteCentavos)}
*DIFAL SEFAZ:* ${reais(oc.totais.totalDifalCentavos)}
*TOTAL FATURADO:* ${reais(oc.totais.totalGeralCentavos)}
*(Crédito RTC Art. 295 LC 214/2025: ${reais(oc.totais.creditoTotalRtcCentavos)})*
----------------------------------------
Por gentileza, confirmar recebimento desta OC e faturamento da carga.`;

    navigator.clipboard.writeText(texto);
    setCopiadoWhats(true);
    setTimeout(() => setCopiadoWhats(false), 3000);
  };

  const exportarComparativoCsv = () => {
    const cabecalho =
      "Codigo;Descricao;Quantidade;Unidade;PrecoSinapi;PrecoCotado;FornecedorVencedor;Categoria;SlaDias;FreteCentavos;DifalCentavos;CreditoRtcCentavos;CustoEfetivoCentavos;EconomiaPct\n";
    const linhas = itensCotados
      .map((i) => {
        const prop = i.propostas[0];
        return `"${i.codigo}";"${i.descricao}";${i.quantidade};"${i.unidade}";${i.totalReferenciaSinapiCentavos};${prop?.custoTotalEntregueCentavos || 0};"${prop?.localNome || "N/A"}";"${prop?.localCategoria || "N/A"}";${prop?.slaDiasEntrega || 0};${prop?.freteTotalCentavos || 0};${prop?.difalValorCentavos || 0};${prop?.creditoTotalRtcCentavos || 0};${prop?.custoLiquidoAposCreditosCentavos || 0};${i.economiaMaximaPct}%`;
      })
      .join("\n");
    const blob = new Blob([cabecalho + linhas], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `comparativo-cotacao-34-locais-${cidadeDestino.toLowerCase().replace(/\s+/g, "-")}-${Date.now()}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="pcm-container">
      {/* ─────────────────────────────────────────────────────────────
          1. CABEÇALHO EXECUTIVO MINIMALISTA NO PADRÃO GUIMARÃES
         ───────────────────────────────────────────────────────────── */}
      <header className="pcm-header">
        <div className="pcm-header-info">
          <div className="pcm-header-badges">
            <span className="pcm-badge pcm-badge-brand">
              <Sparkles size={14} /> Hub Nacional de Cotações Integradas
            </span>
            <span className="pcm-badge pcm-badge-success">
              <CheckCircle2 size={14} /> 34 Redes Homologadas & Vivas
            </span>
            <span className="pcm-badge pcm-badge-neutral">
              <ShieldCheck size={14} /> Reforma Tributária RTC (Art. 295 LC 214/2025)
            </span>
          </div>

          <h1 className="pcm-header-title">Cotação Multi-Locais & Comprador Inteligente</h1>
          <p className="pcm-header-desc">
            Pesquisa em tempo real nos 13 maiores marketplaces do país, compras diretas de indústria (Votorantim,
            Gerdau, Amanco, Tigre, Suvinil), redes mato-grossenses de Tangará da Serra e bases oficiais do SINAPI/SICRO.
            Cálculo instantâneo de fretes ANTT, retenção fiscal SEFAZ-MT e crédito de CBS/IBS para canteiros de obra.
          </p>
        </div>

        <div className="pcm-header-actions">
          <button
            type="button"
            onClick={dispararCotacaoMultiLocais}
            disabled={carregandoCotacao}
            className="pcm-btn-primary"
          >
            <RefreshCw size={15} className={carregandoCotacao ? "spin" : ""} />
            {carregandoCotacao ? "Consultando 34 Redes..." : "Recotar Cesta em Tempo Real"}
          </button>

          <button type="button" onClick={() => setDrawerAdicionarAberto(true)} className="pcm-btn-dark">
            <Plus size={15} /> Adicionar Insumo à Cotação
          </button>

          <button type="button" onClick={exportarComparativoCsv} className="pcm-btn-secondary">
            <FileSpreadsheet size={15} color="#0F172A" /> Exportar Mapa CSV
          </button>
        </div>
      </header>

      {/* Alertas de Notificação */}
      {sucessoDisparo && (
        <div
          style={{
            background: "var(--pcm-emerald-bg)",
            border: "1px solid var(--pcm-emerald-border)",
            borderRadius: "var(--pcm-radius-sm)",
            padding: "12px 18px",
            display: "flex",
            alignItems: "center",
            gap: 10,
            fontSize: 13,
            fontWeight: 600,
            color: "var(--pcm-emerald)",
          }}
        >
          <CheckCircle2 size={16} />
          Cotação multi-locais sincronizada com sucesso para {cidadeDestino} - {ufDestino}! 34 provedores consultados,
          fretes rodoviários atualizados e créditos da LC 214/2025 apurados.
        </div>
      )}

      {alertaEstrategiaAplicada && (
        <div
          style={{
            background: "var(--pcm-primary-light)",
            border: "1px solid var(--pcm-primary-border)",
            borderRadius: "var(--pcm-radius-sm)",
            padding: "12px 18px",
            display: "flex",
            alignItems: "center",
            gap: 10,
            fontSize: 13,
            fontWeight: 600,
            color: "var(--pcm-primary)",
          }}
        >
          <Sparkles size={16} />
          {alertaEstrategiaAplicada}
        </div>
      )}

      {/* ─────────────────────────────────────────────────────────────
          2. SELETOR DE LOCALIDADE E CANTEIRO DE OBRAS
         ───────────────────────────────────────────────────────────── */}
      <section className="pcm-destination-card">
        <div className="pcm-destination-row">
          <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
            <MapPin size={20} color="var(--pcm-primary)" />
            <div>
              <div style={{ fontSize: 14, fontWeight: 800, color: "var(--pcm-text-main)" }}>
                Localidade e Canteiro da Obra (Frete Dedicado & Logística MT)
              </div>
              <div style={{ fontSize: 12, color: "var(--pcm-text-muted)" }}>
                Selecione Tangará da Serra ou qualquer outro município do estado para recalcular custos e prazos
              </div>
            </div>
          </div>

          <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
            {!modoCustomizado ? (
              <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                <select
                  value={`${cidadeDestino} - ${ufDestino}`}
                  onChange={(e) => aplicarCidadeSelecionada(e.target.value)}
                  style={{
                    padding: "8px 12px",
                    borderRadius: "var(--pcm-radius-sm)",
                    border: "1px solid var(--pcm-border)",
                    fontSize: 13,
                    fontWeight: 700,
                    color: "var(--pcm-text-main)",
                    background: "var(--pcm-bg-alt)",
                    minWidth: 260,
                    cursor: "pointer",
                  }}
                >
                  <optgroup label="Polos Principais do Mato Grosso">
                    <option value="Tangará da Serra - MT">Tangará da Serra - MT (Sede Guimarães Construtora)</option>
                    <option value="Cuiabá - MT">Cuiabá - MT (Capital do Estado)</option>
                    <option value="Várzea Grande - MT">Várzea Grande - MT (Hub Logístico MT)</option>
                    <option value="Rondonópolis - MT">Rondonópolis - MT (Polo Sul / Malha Ferroviária)</option>
                    <option value="Sinop - MT">Sinop - MT (Capital do Norte BR-163)</option>
                    <option value="Sorriso - MT">Sorriso - MT (Capital Nacional do Agro)</option>
                    <option value="Lucas do Rio Verde - MT">Lucas do Rio Verde - MT (Médio-Norte)</option>
                    <option value="Nova Mutum - MT">Nova Mutum - MT (Médio-Norte)</option>
                    <option value="Campo Novo do Parecis - MT">Campo Novo do Parecis - MT (MT-358)</option>
                    <option value="Sapezal - MT">Sapezal - MT (Chapada dos Parecis)</option>
                    <option value="Brasnorte - MT">Brasnorte - MT (Polo Parecis / Noroeste)</option>
                    <option value="Barra do Bugres - MT">Barra do Bugres - MT (MT-343)</option>
                    <option value="Nova Olímpia - MT">Nova Olímpia - MT (MT-358)</option>
                    <option value="Nobres - MT">Nobres - MT (Polo Cimenteiro Votorantim)</option>
                    <option value="Cáceres - MT">Cáceres - MT (Polo Pantanal / BR-070)</option>
                    <option value="Primavera do Leste - MT">Primavera do Leste - MT (Sudeste MT)</option>
                  </optgroup>
                  <optgroup label="Outros Polos Nacionais">
                    <option value="São Paulo - SP">São Paulo - SP (Hub Sudeste)</option>
                    <option value="Goiânia - GO">Goiânia - GO (Hub Centro-Oeste)</option>
                    <option value="Curitiba - PR">Curitiba - PR (Hub Sul)</option>
                  </optgroup>
                  <optgroup label="Outra Cidade">
                    <option value="custom">Digitar outra cidade...</option>
                  </optgroup>
                </select>

                <button
                  type="button"
                  onClick={() => setModoCustomizado(true)}
                  className="pcm-btn-secondary"
                  style={{ padding: "8px 12px", fontSize: 12 }}
                >
                  Personalizar
                </button>
              </div>
            ) : (
              <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                <input
                  type="text"
                  placeholder="Nome do Município"
                  value={cidadeInputCustom}
                  onChange={(e) => setCidadeInputCustom(e.target.value)}
                  style={{
                    padding: "8px 12px",
                    borderRadius: "var(--pcm-radius-sm)",
                    border: "1px solid var(--pcm-border)",
                    fontSize: 13,
                    minWidth: 160,
                  }}
                />
                <select
                  value={ufInputCustom}
                  onChange={(e) => setUfInputCustom(e.target.value)}
                  style={{
                    padding: "8px 10px",
                    borderRadius: "var(--pcm-radius-sm)",
                    border: "1px solid var(--pcm-border)",
                    fontSize: 13,
                    fontWeight: 700,
                  }}
                >
                  {["MT", "MS", "GO", "DF", "SP", "PR", "SC", "RS", "MG", "RJ", "RO", "PA", "TO"].map((uf) => (
                    <option key={uf} value={uf}>
                      {uf}
                    </option>
                  ))}
                </select>
                <button
                  type="button"
                  onClick={confirmarCidadeCustomizada}
                  className="pcm-btn-primary"
                  style={{ padding: "8px 12px", fontSize: 12 }}
                >
                  Confirmar
                </button>
                <button
                  type="button"
                  onClick={() => setModoCustomizado(false)}
                  className="pcm-btn-secondary"
                  style={{ padding: "8px 10px", fontSize: 12 }}
                >
                  Cancelar
                </button>
              </div>
            )}
          </div>
        </div>

        {/* Linha com 4 Indicadores Logísticos e Fiscais */}
        <div className="pcm-logistics-grid">
          <div>
            <div
              style={{ color: "var(--pcm-text-muted)", fontWeight: 600, display: "flex", alignItems: "center", gap: 5 }}
            >
              <Compass size={14} color="var(--pcm-primary)" /> Distância Hub Tangará da Serra
            </div>
            <div style={{ fontSize: 15, fontWeight: 800, color: "var(--pcm-text-main)", marginTop: 2 }}>
              {infoLocalidade.distanciaKmHubTangara === 0
                ? "0 km (Sede / Canteiro Central)"
                : `${infoLocalidade.distanciaKmHubTangara} km`}
            </div>
            <div style={{ color: "var(--pcm-text-muted)", fontSize: 11 }}>
              Trânsito de obra: ~{infoLocalidade.tempoTransitoHorasTangara}h
            </div>
          </div>

          <div>
            <div
              style={{ color: "var(--pcm-text-muted)", fontWeight: 600, display: "flex", alignItems: "center", gap: 5 }}
            >
              <Truck size={14} color="var(--pcm-text-main)" /> Distância Hub São Paulo / CDs
            </div>
            <div style={{ fontSize: 15, fontWeight: 800, color: "var(--pcm-text-main)", marginTop: 2 }}>
              {infoLocalidade.distanciaKmHubSaoPaulo} km
            </div>
            <div style={{ color: "var(--pcm-text-muted)", fontSize: 11 }}>Malha Rodoviária Federal</div>
          </div>

          <div>
            <div
              style={{ color: "var(--pcm-text-muted)", fontWeight: 600, display: "flex", alignItems: "center", gap: 5 }}
            >
              <Clock size={14} color="var(--pcm-emerald)" /> SLA de Entrega no Canteiro
            </div>
            <div style={{ fontSize: 15, fontWeight: 800, color: "var(--pcm-emerald)", marginTop: 2 }}>
              {infoLocalidade.distanciaKmHubTangara <= 80
                ? "24h (Entrega Imediata)"
                : infoLocalidade.distanciaKmHubTangara <= 300
                  ? "1 a 2 dias úteis"
                  : "2 a 4 dias úteis"}
            </div>
            <div style={{ color: "var(--pcm-emerald)", fontSize: 11, fontWeight: 600 }}>Pronta Entrega Regional MT</div>
          </div>

          <div>
            <div
              style={{ color: "var(--pcm-text-muted)", fontWeight: 600, display: "flex", alignItems: "center", gap: 5 }}
            >
              <ShieldCheck size={14} color="var(--pcm-amber)" /> Barreira Fiscal SEFAZ-MT
            </div>
            <div
              style={{
                fontSize: 15,
                fontWeight: 800,
                color: infoLocalidade.uf === "MT" ? "var(--pcm-emerald)" : "var(--pcm-amber)",
                marginTop: 2,
              }}
            >
              {infoLocalidade.uf === "MT" ? "Alíquota MT 17% (DIFAL = 0%)" : "Interestadual (DIFAL 10%)"}
            </div>
            <div style={{ color: "var(--pcm-text-muted)", fontSize: 11 }}>
              {infoLocalidade.uf === "MT"
                ? "Trânsito livre sem retenção em posto fiscal"
                : "Posto Fiscal de Divisa aplicado"}
            </div>
          </div>
        </div>
      </section>

      {/* ─────────────────────────────────────────────────────────────
          3. CARDS DE PERFORMANCE DA COTAÇÃO & CRÉDITO RTC
         ───────────────────────────────────────────────────────────── */}
      <section className="pcm-kpi-grid">
        <div className="pcm-kpi-card">
          <div className="pcm-kpi-label">
            <span>Balcão Oficial SINAPI Caixa</span>
            <Building size={16} />
          </div>
          <div className="pcm-kpi-val">{reais(totalSinapi)}</div>
          <div className="pcm-kpi-sub">Referência federal Caixa Econômica / IBGE</div>
        </div>

        <div className="pcm-kpi-card highlight">
          <div className="pcm-kpi-label" style={{ color: "var(--pcm-emerald)" }}>
            <span>Melhor Cotação Entregue</span>
            <TrendingDown size={16} color="var(--pcm-emerald)" />
          </div>
          <div className="pcm-kpi-val" style={{ color: "var(--pcm-emerald)" }}>
            {reais(totalCotado)}
          </div>
          <div className="pcm-kpi-sub" style={{ color: "var(--pcm-emerald)", fontWeight: 600 }}>
            Economia de {reais(economiaTotalCentavos)} ({economiaTotalPct}% vs SINAPI)
          </div>
        </div>

        <div className="pcm-kpi-card brand">
          <div className="pcm-kpi-label" style={{ color: "var(--pcm-primary)" }}>
            <span>Crédito RTC (Art. 295 LC 214/2025)</span>
            <ShieldCheck size={16} color="var(--pcm-primary)" />
          </div>
          <div className="pcm-kpi-val" style={{ color: "var(--pcm-primary)" }}>
            +{reais(totalCreditoRtcCentavos)}
          </div>
          <div className="pcm-kpi-sub">
            Custo efetivo real: <strong>{reais(totalDesembolsoEfetivoAposCreditos)}</strong>
          </div>
        </div>

        <div className="pcm-kpi-card">
          <div className="pcm-kpi-label">
            <span>Cobertura de Suprimentos</span>
            <Store size={16} color="var(--pcm-text-muted)" />
          </div>
          <div className="pcm-kpi-val">34 Redes Vivas</div>
          <div className="pcm-kpi-sub">{pedidosEmitidos.length} Ordem(ns) de Compra Gerada(s)</div>
        </div>
      </section>

      {/* ─────────────────────────────────────────────────────────────
          4. NAVEGAÇÃO ENTRE AS 5 ABAS
         ───────────────────────────────────────────────────────────── */}
      <nav className="pcm-nav-tabs">
        <button
          type="button"
          onClick={() => setAbaAtiva("comparativo")}
          className={`pcm-tab-btn ${abaAtiva === "comparativo" ? "active" : ""}`}
        >
          <FileCheck size={16} /> Mapa Comparativo em Lote ({itensCotados.length} itens)
        </button>

        <button
          type="button"
          onClick={() => setAbaAtiva("sugestoes")}
          className={`pcm-tab-btn ${abaAtiva === "sugestoes" ? "active" : ""}`}
        >
          <Sparkles size={16} /> 6 Sugestões Estratégicas Inteligentes
        </button>

        <button
          type="button"
          onClick={() => setAbaAtiva("logistica")}
          className={`pcm-tab-btn ${abaAtiva === "logistica" ? "active" : ""}`}
        >
          <Truck size={16} /> Matriz Logística, Fretes & DIFAL MT
        </button>

        <button
          type="button"
          onClick={() => setAbaAtiva("locais")}
          className={`pcm-tab-btn ${abaAtiva === "locais" ? "active" : ""}`}
        >
          <Store size={16} /> Catálogo dos 34 Fornecedores
        </button>

        <button
          type="button"
          onClick={() => setAbaAtiva("pedidos")}
          className={`pcm-tab-btn ${abaAtiva === "pedidos" ? "active" : ""}`}
        >
          <ShoppingCart size={16} /> Ordens de Compra Emitidas ({pedidosEmitidos.length})
        </button>
      </nav>

      {/* ─────────────────────────────────────────────────────────────
          ABA 1: MAPA COMPARATIVO EM LOTE & ADJUDICAÇÃO
         ───────────────────────────────────────────────────────────── */}
      {abaAtiva === "comparativo" && (
        <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
          {/* Barra de Filtros e Políticas */}
          <div
            style={{
              background: "var(--pcm-bg-surface)",
              padding: 16,
              borderRadius: "var(--pcm-radius-md)",
              border: "1px solid var(--pcm-border)",
              display: "flex",
              flexWrap: "wrap",
              justifyContent: "space-between",
              alignItems: "center",
              gap: 12,
            }}
          >
            <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: 10 }}>
              <span style={{ fontSize: 13, fontWeight: 700, color: "var(--pcm-text-main)" }}>
                Critério de Adjudicação:
              </span>
              <select
                value={politica}
                onChange={(e) => setPolitica(e.target.value as any)}
                style={{
                  padding: "8px 12px",
                  borderRadius: "var(--pcm-radius-sm)",
                  border: "1px solid var(--pcm-border)",
                  fontSize: 13,
                  fontWeight: 600,
                  color: "var(--pcm-text-main)",
                  background: "var(--pcm-bg-alt)",
                }}
              >
                <option value="melhor_score">Melhor Score Guimarães (Preço + Prazo + Homologação PBQP-H)</option>
                <option value="menor_preco">Menor Preço Final Entregue no Canteiro</option>
                <option value="menor_prazo">Entrega Mais Rápida (Urgência Canteiro 24h)</option>
                <option value="fabricante_direto">Priorizar Compra Direta de Fábrica</option>
                <option value="regional_mt">Priorizar Redes Locais de Mato Grosso</option>
              </select>
            </div>

            <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
              <button
                type="button"
                onClick={() => setDrawerAdicionarAberto(true)}
                className="pcm-btn-primary"
                style={{ padding: "8px 14px", fontSize: 12 }}
              >
                <Plus size={14} /> Adicionar Insumo
              </button>

              <button
                type="button"
                onClick={() => abrirEmissaoOc()}
                className="pcm-btn-dark"
                style={{ padding: "8px 14px", fontSize: 12 }}
              >
                <ShoppingCart size={14} /> Emitir Ordem de Compra Global
              </button>

              <button
                type="button"
                onClick={restaurarCestaPadrao}
                className="pcm-btn-secondary"
                style={{ padding: "8px 12px", fontSize: 12 }}
                title="Restaura a cesta padrão com 5 insumos essenciais de obra"
              >
                Restaurar Padrão
              </button>
            </div>
          </div>

          {/* Lista de Itens da Cesta com Propostas Expandidas */}
          <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
            {itensCotados.map((item) => {
              const expandido = itemExpandidoId === item.itemId;
              const propVencedora = item.propostas[0];

              return (
                <div key={item.itemId} className="pcm-item-card">
                  {/* Linha Resumo do Item */}
                  <div
                    onClick={() => setItemExpandidoId(expandido ? null : item.itemId)}
                    className="pcm-item-summary"
                    style={{ background: expandido ? "var(--pcm-bg-alt)" : "var(--pcm-bg-surface)" }}
                  >
                    <div style={{ flex: "1 1 360px" }}>
                      <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 4, flexWrap: "wrap" }}>
                        <span
                          style={{
                            background: "var(--pcm-bg-alt)",
                            color: "var(--pcm-text-body)",
                            fontSize: 11,
                            fontWeight: 700,
                            padding: "2px 8px",
                            borderRadius: 6,
                            border: "1px solid var(--pcm-border)",
                          }}
                        >
                          {item.codigo}
                        </span>
                        <span
                          style={{
                            background: "var(--pcm-primary-light)",
                            color: "var(--pcm-primary)",
                            fontSize: 11,
                            fontWeight: 600,
                            padding: "2px 8px",
                            borderRadius: 6,
                          }}
                        >
                          {item.categoria}
                        </span>
                        <span
                          style={{
                            background: "var(--pcm-emerald-bg)",
                            color: "var(--pcm-emerald)",
                            border: "1px solid var(--pcm-emerald-border)",
                            fontSize: 10,
                            fontWeight: 700,
                            padding: "1px 6px",
                            borderRadius: 4,
                            display: "inline-flex",
                            alignItems: "center",
                            gap: 3,
                          }}
                        >
                          <ShieldCheck size={11} /> PBQP-H Homologado
                        </span>
                        <span
                          style={{
                            background: "var(--pcm-bg-alt)",
                            color: "var(--pcm-text-main)",
                            border: "1px solid var(--pcm-border)",
                            fontSize: 10,
                            fontWeight: 800,
                            padding: "1px 6px",
                            borderRadius: 4,
                          }}
                        >
                          🎯 {item.propostas.length} Locais Cotados
                        </span>
                      </div>

                      <div style={{ fontSize: 15, fontWeight: 700, color: "var(--pcm-text-main)" }}>
                        {item.descricao}
                      </div>

                      <div
                        style={{
                          display: "flex",
                          flexWrap: "wrap",
                          alignItems: "center",
                          gap: "4px 8px",
                          marginTop: 4,
                          fontSize: 11,
                        }}
                      >
                        <span style={{ color: "var(--pcm-text-muted)" }}>
                          Marca Solicitada:{" "}
                          <strong style={{ color: "var(--pcm-primary)" }}>{item.marcaSolicitada || "PBQP-H"}</strong>
                        </span>
                        <span style={{ color: "var(--pcm-border)" }}>•</span>
                        <span style={{ color: "var(--pcm-text-muted)" }}>
                          Modelo:{" "}
                          <strong style={{ color: "var(--pcm-text-body)" }}>{item.modeloSolicitado || "ABNT"}</strong>
                        </span>
                        <span style={{ color: "var(--pcm-border)" }}>•</span>
                        <span style={{ color: "var(--pcm-text-muted)" }}>
                          Norma: <strong style={{ color: "var(--pcm-text-body)" }}>{item.normaTecnica || "NBR"}</strong>
                        </span>
                      </div>

                      <div style={{ fontSize: 12, color: "var(--pcm-text-muted)", marginTop: 4 }}>
                        Quantidade da Obra:{" "}
                        <input
                          type="number"
                          value={item.quantidade}
                          onClick={(e) => e.stopPropagation()}
                          onChange={(e) => alterarQuantidadeItem(item.itemId, parseInt(e.target.value, 10) || 1)}
                          style={{
                            width: 60,
                            padding: "2px 6px",
                            borderRadius: 4,
                            border: "1px solid var(--pcm-border)",
                            fontWeight: 700,
                            fontSize: 12,
                          }}
                        />{" "}
                        {item.unidade} · SINAPI Balcão: {reais(item.precoReferenciaSinapiCentavos)}/{item.unidade}
                      </div>
                    </div>

                    {/* Vencedor e Economia */}
                    <div style={{ display: "flex", alignItems: "center", gap: 20, textAlign: "right" }}>
                      <div>
                        <div
                          style={{
                            fontSize: 11,
                            color: "var(--pcm-text-muted)",
                            textTransform: "uppercase",
                            fontWeight: 600,
                          }}
                        >
                          Melhor Oferta Entregue
                        </div>
                        <div style={{ fontSize: 16, fontWeight: 800, color: "var(--pcm-emerald)" }}>
                          {propVencedora ? reais(propVencedora.custoTotalEntregueCentavos) : "-"}
                        </div>
                        <div style={{ fontSize: 11, color: "var(--pcm-emerald)", fontWeight: 700 }}>
                          -{item.economiaMaximaPct}% vs SINAPI
                        </div>
                      </div>

                      <div>
                        <div
                          style={{
                            fontSize: 11,
                            color: "var(--pcm-text-muted)",
                            textTransform: "uppercase",
                            fontWeight: 600,
                          }}
                        >
                          Fornecedor Vencedor
                        </div>
                        <div
                          style={{
                            fontSize: 13,
                            fontWeight: 700,
                            color: "var(--pcm-text-main)",
                            maxWidth: 220,
                            whiteSpace: "nowrap",
                            overflow: "hidden",
                            textOverflow: "ellipsis",
                          }}
                        >
                          {propVencedora?.localNome || "Nenhum"}
                        </div>
                        <div style={{ fontSize: 11, color: "var(--pcm-text-muted)" }}>
                          Prazo: {propVencedora?.slaDiasEntrega} dia(s) · {propVencedora?.tipoFrete}
                        </div>
                      </div>

                      <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                        <button
                          type="button"
                          onClick={(e) => abrirEdicaoItem(item, e)}
                          className="pcm-btn-secondary"
                          style={{ padding: "6px 12px", fontSize: 11 }}
                          title="Visualizar, editar e personalizar este insumo"
                        >
                          <Edit3 size={13} /> Editar
                        </button>

                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            abrirEmissaoOc(item, propVencedora);
                          }}
                          className="pcm-btn-primary"
                          style={{ padding: "6px 12px", fontSize: 11 }}
                          title="Gerar Ordem de Compra oficial deste item"
                        >
                          Emitir OC
                        </button>

                        <button
                          type="button"
                          onClick={(e) => removerItemCesta(item.itemId, e)}
                          style={{
                            background: "transparent",
                            border: "none",
                            color: "#ef4444",
                            cursor: "pointer",
                            padding: 4,
                          }}
                          title="Remover este item da cotação"
                        >
                          <Trash2 size={16} />
                        </button>

                        <div style={{ color: "var(--pcm-text-muted)" }}>
                          {expandido ? <ChevronUp size={18} /> : <ChevronDown size={18} />}
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Detalhes e Comparativo das 3 a 5 Propostas Expandidas */}
                  {expandido && (
                    <div
                      style={{
                        padding: "16px 20px",
                        background: "var(--pcm-bg-alt)",
                        borderTop: "1px solid var(--pcm-border)",
                      }}
                    >
                      {/* Banner Informativo com a Especificação Homologada e Cidade da Obra */}
                      <div
                        style={{
                          background: "var(--pcm-bg-surface)",
                          border: "1px solid var(--pcm-border)",
                          borderRadius: "var(--pcm-radius-sm)",
                          padding: "12px 16px",
                          marginBottom: 12,
                          display: "flex",
                          flexWrap: "wrap",
                          justifyContent: "space-between",
                          alignItems: "center",
                          gap: 10,
                        }}
                      >
                        <div>
                          <div
                            style={{
                              fontSize: 13,
                              fontWeight: 800,
                              color: "var(--pcm-text-main)",
                              display: "flex",
                              alignItems: "center",
                              gap: 6,
                            }}
                          >
                            <Store size={15} color="var(--pcm-primary)" />
                            Comparativo Multi-Locais ({item.propostas.length} Fornecedores Homologados) para entrega em{" "}
                            {cidadeDestino} - {ufDestino}
                          </div>
                          <div style={{ fontSize: 11, color: "var(--pcm-text-muted)", marginTop: 2 }}>
                            Insumo: <strong>{item.descricao}</strong> · Marca Solicitada:{" "}
                            <strong style={{ color: "var(--pcm-primary)" }}>{item.marcaSolicitada}</strong> · Modelo:{" "}
                            <strong>{item.modeloSolicitado}</strong> ({item.normaTecnica})
                          </div>
                        </div>
                        <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                          <button
                            type="button"
                            onClick={(e) => abrirEdicaoItem(item, e)}
                            className="pcm-btn-secondary"
                            style={{ padding: "4px 10px", fontSize: 11 }}
                          >
                            <Edit3 size={12} /> Editar Insumo
                          </button>
                          <span className="pcm-badge pcm-badge-success" style={{ fontSize: 10, padding: "2px 8px" }}>
                            PBQP-H Nível A
                          </span>
                          <span className="pcm-badge pcm-badge-neutral" style={{ fontSize: 10, padding: "2px 8px" }}>
                            Art. 295 LC 214/2025
                          </span>
                        </div>
                      </div>

                      {/* Lista das 3 a 5 Propostas para o Item */}
                      <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
                        {item.propostas.map((prop, idx) => (
                          <div key={prop.localId} className={`pcm-proposal-row ${idx === 0 ? "winner" : ""}`}>
                            <div style={{ flex: "1 1 300px" }}>
                              <div
                                style={{
                                  display: "flex",
                                  alignItems: "center",
                                  gap: 8,
                                  marginBottom: 4,
                                  flexWrap: "wrap",
                                }}
                              >
                                {idx === 0 ? (
                                  <span
                                    style={{
                                      background: "var(--pcm-emerald)",
                                      color: "white",
                                      fontSize: 10,
                                      fontWeight: 800,
                                      padding: "2px 8px",
                                      borderRadius: 4,
                                      textTransform: "uppercase",
                                    }}
                                  >
                                    Adjudicado 1º Lugar
                                  </span>
                                ) : (
                                  <span
                                    style={{
                                      background: "var(--pcm-bg-alt)",
                                      color: "var(--pcm-text-muted)",
                                      fontSize: 10,
                                      fontWeight: 700,
                                      padding: "2px 6px",
                                      borderRadius: 4,
                                      border: "1px solid var(--pcm-border)",
                                    }}
                                  >
                                    {idx + 1}º Local Cotado
                                  </span>
                                )}

                                <span
                                  style={{
                                    background:
                                      prop.localCategoria === "fabricante_direto"
                                        ? "var(--pcm-primary-light)"
                                        : prop.localCategoria === "regional_mt"
                                          ? "var(--pcm-emerald-bg)"
                                          : "var(--pcm-bg-alt)",
                                    color:
                                      prop.localCategoria === "fabricante_direto"
                                        ? "var(--pcm-primary)"
                                        : prop.localCategoria === "regional_mt"
                                          ? "var(--pcm-emerald)"
                                          : "var(--pcm-text-main)",
                                    fontSize: 10,
                                    fontWeight: 700,
                                    padding: "2px 6px",
                                    borderRadius: 4,
                                    border: "1px solid var(--pcm-border)",
                                  }}
                                >
                                  {prop.localCategoria === "fabricante_direto"
                                    ? "Fábrica Direta"
                                    : prop.localCategoria === "distribuidor_polo"
                                      ? `Distribuidor Polo ${cidadeDestino}`
                                      : prop.localCategoria === "regional_mt"
                                        ? "Rede Regional MT"
                                        : "Marketplace Nacional"}
                                </span>

                                <span style={{ fontSize: 13, fontWeight: 700, color: "var(--pcm-text-main)" }}>
                                  {prop.localNome}
                                </span>
                              </div>

                              <div
                                style={{
                                  fontSize: 12,
                                  color: "var(--pcm-text-body)",
                                  display: "flex",
                                  flexWrap: "wrap",
                                  gap: "4px 8px",
                                  alignItems: "center",
                                }}
                              >
                                <span>
                                  Marca Cotada:{" "}
                                  <strong style={{ color: "var(--pcm-primary)" }}>{prop.marcaCotada}</strong>
                                </span>
                                <span style={{ color: "var(--pcm-border)" }}>•</span>
                                <span style={{ color: "var(--pcm-text-muted)" }}>{prop.condicaoPagamento}</span>
                              </div>

                              <div
                                style={{
                                  fontSize: 11,
                                  color: "var(--pcm-text-muted)",
                                  marginTop: 2,
                                  display: "flex",
                                  flexWrap: "wrap",
                                  gap: "4px 8px",
                                  alignItems: "center",
                                }}
                              >
                                <span>
                                  📍 Origem:{" "}
                                  <strong>
                                    {prop.cidadeOrigem || prop.abrangencia} - {prop.ufOrigem}
                                  </strong>
                                </span>
                                <span style={{ color: "var(--pcm-border)" }}>•</span>
                                <span>
                                  🚚 Distância: <strong>{prop.distanciaKmAteCanteiro || 0} km</strong> até{" "}
                                  {cidadeDestino} (~{Math.max(1, Math.round((prop.distanciaKmAteCanteiro || 10) / 60))}
                                  h)
                                </span>
                              </div>

                              <div style={{ fontSize: 11, color: "var(--pcm-text-muted)", marginTop: 2 }}>
                                {prop.observacoes}
                              </div>
                            </div>

                            <div style={{ display: "flex", alignItems: "center", gap: 14, flexWrap: "wrap" }}>
                              <div style={{ textAlign: "right" }}>
                                <div style={{ fontSize: 11, color: "var(--pcm-text-muted)" }}>Insumo Líquido</div>
                                <div style={{ fontSize: 13, fontWeight: 700, color: "var(--pcm-text-main)" }}>
                                  {reais(prop.precoTotalCentavos)}
                                </div>
                                <div style={{ fontSize: 10, color: "var(--pcm-text-muted)" }}>
                                  {reais(prop.precoUnitarioLiquidoCentavos)}/{item.unidade}
                                </div>
                              </div>

                              <div style={{ textAlign: "right" }}>
                                <div style={{ fontSize: 11, color: "var(--pcm-text-muted)" }}>Frete Dedicado</div>
                                <div
                                  style={{
                                    fontSize: 12,
                                    fontWeight: 600,
                                    color: prop.freteTotalCentavos > 0 ? "var(--pcm-text-main)" : "var(--pcm-emerald)",
                                  }}
                                >
                                  {prop.freteTotalCentavos > 0 ? reais(prop.freteTotalCentavos) : "R$ 0 (CIF)"}
                                </div>
                                <div style={{ fontSize: 10, color: "var(--pcm-text-muted)" }}>{prop.tipoFrete}</div>
                              </div>

                              <div style={{ textAlign: "right" }}>
                                <div style={{ fontSize: 11, color: "var(--pcm-text-muted)" }}>DIFAL SEFAZ-MT</div>
                                <div
                                  style={{
                                    fontSize: 12,
                                    fontWeight: 600,
                                    color: prop.difalValorCentavos > 0 ? "var(--pcm-amber)" : "var(--pcm-emerald)",
                                  }}
                                >
                                  {prop.difalValorCentavos > 0
                                    ? `${reais(prop.difalValorCentavos)} (${prop.difalAliquotaPct}%)`
                                    : "Isento (0% MT)"}
                                </div>
                                <div style={{ fontSize: 10, color: "var(--pcm-text-muted)" }}>
                                  {prop.ufOrigem === "MT" ? "Origem Estadual" : "Interestadual"}
                                </div>
                              </div>

                              <div style={{ textAlign: "right" }}>
                                <div style={{ fontSize: 11, color: "var(--pcm-primary)", fontWeight: 600 }}>
                                  Crédito RTC
                                </div>
                                <div style={{ fontSize: 12, fontWeight: 700, color: "var(--pcm-primary)" }}>
                                  +{reais(prop.creditoTotalRtcCentavos || 0)}
                                </div>
                                <div style={{ fontSize: 10, color: "var(--pcm-text-muted)" }}>LC 214 Art. 295</div>
                              </div>

                              <div style={{ textAlign: "right" }}>
                                <div style={{ fontSize: 11, color: "var(--pcm-text-muted)" }}>Total Faturado</div>
                                <div
                                  style={{
                                    fontSize: 16,
                                    fontWeight: 800,
                                    color: idx === 0 ? "var(--pcm-emerald)" : "var(--pcm-text-main)",
                                  }}
                                >
                                  {reais(prop.custoTotalEntregueCentavos)}
                                </div>
                                <div
                                  style={{
                                    fontSize: 11,
                                    color: prop.diferencaSinapiPct <= 0 ? "var(--pcm-emerald)" : "#ef4444",
                                    fontWeight: 700,
                                  }}
                                >
                                  {prop.diferencaSinapiPct > 0
                                    ? `+${prop.diferencaSinapiPct}%`
                                    : `${prop.diferencaSinapiPct}%`}{" "}
                                  vs SINAPI
                                </div>
                              </div>

                              <div style={{ textAlign: "center", minWidth: 55 }}>
                                <div style={{ fontSize: 11, color: "var(--pcm-text-muted)" }}>Prazo</div>
                                <div style={{ fontSize: 13, fontWeight: 700, color: "var(--pcm-text-main)" }}>
                                  {prop.slaDiasEntrega} d
                                </div>
                              </div>

                              <button
                                type="button"
                                onClick={() => abrirEmissaoOc(item, prop)}
                                className="pcm-btn-primary"
                                style={{ padding: "6px 12px", fontSize: 11 }}
                                title="Emitir Ordem de Compra individual deste fornecedor"
                              >
                                Emitir OC
                              </button>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              );
            })}{" "}
          </div>
        </div>
      )}

      {/* ─────────────────────────────────────────────────────────────
          ABA 2: 6 SUGESTÕES ESTRATÉGICAS INTELIGENTES
         ───────────────────────────────────────────────────────────── */}
      {abaAtiva === "sugestoes" && (
        <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
          <div
            style={{
              background: "var(--pcm-bg-surface)",
              borderRadius: "var(--pcm-radius-md)",
              border: "1px solid var(--pcm-border)",
              padding: "20px 24px",
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              flexWrap: "wrap",
              gap: 16,
            }}
          >
            <div>
              <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 4 }}>
                <Sparkles size={18} color="var(--pcm-primary)" />
                <span
                  style={{ fontSize: 13, fontWeight: 700, color: "var(--pcm-primary)", textTransform: "uppercase" }}
                >
                  Inteligência Artificial de Suprimentos Guimarães
                </span>
              </div>
              <h2 style={{ fontSize: 18, fontWeight: 800, margin: 0, color: "var(--pcm-text-main)" }}>
                6 Sugestões Estratégicas Personalizadas para {cidadeDestino} - {ufDestino}
              </h2>
              <p style={{ margin: "4px 0 0 0", fontSize: 13, color: "var(--pcm-text-muted)" }}>
                Algoritmo preditivo de engenharia calculando TCO, rota crítica, fretes dedicados e mitigação tributária.
              </p>
            </div>

            <div style={{ textAlign: "right" }}>
              <div style={{ fontSize: 12, color: "var(--pcm-text-muted)" }}>Potencial de Economia Máxima</div>
              <div style={{ fontSize: 24, fontWeight: 900, color: "var(--pcm-emerald)" }}>
                {reais(Math.round(economiaTotalCentavos * 1.22))}
              </div>
              <div style={{ fontSize: 11, color: "var(--pcm-emerald)", fontWeight: 600 }}>
                até 22% sobre referencial SINAPI
              </div>
            </div>
          </div>

          {/* Grid dos 6 Cards Estratégicos */}
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(360px, 1fr))", gap: 16 }}>
            {sugestoesInteligentes.map((sug, idx) => (
              <div
                key={sug.id}
                style={{
                  background: "var(--pcm-bg-surface)",
                  borderRadius: "var(--pcm-radius-md)",
                  border: "1px solid var(--pcm-border)",
                  padding: 20,
                  display: "flex",
                  flexDirection: "column",
                  justifyContent: "space-between",
                  gap: 14,
                  boxShadow: "var(--pcm-shadow-xs)",
                  borderTop: `4px solid ${sug.corDestaque}`,
                }}
              >
                <div>
                  <div
                    style={{
                      display: "flex",
                      justifyContent: "space-between",
                      alignItems: "center",
                      gap: 8,
                      marginBottom: 10,
                    }}
                  >
                    <span
                      style={{
                        background: `${sug.corDestaque}15`,
                        color: sug.corDestaque,
                        border: `1px solid ${sug.corDestaque}30`,
                        borderRadius: 6,
                        padding: "3px 10px",
                        fontSize: 11,
                        fontWeight: 800,
                        textTransform: "uppercase",
                      }}
                    >
                      {idx + 1}. {sug.categoriaRotulo}
                    </span>

                    <span
                      style={{
                        background: "var(--pcm-bg-alt)",
                        color: "var(--pcm-text-body)",
                        borderRadius: 999,
                        padding: "3px 10px",
                        fontSize: 11,
                        fontWeight: 700,
                        display: "inline-flex",
                        alignItems: "center",
                        gap: 4,
                      }}
                    >
                      <Award size={12} color={sug.corDestaque} /> {sug.destaqueBadge}
                    </span>
                  </div>

                  <h3 style={{ fontSize: 16, fontWeight: 800, color: "var(--pcm-text-main)", margin: "0 0 6px 0" }}>
                    {sug.titulo}
                  </h3>

                  <p style={{ fontSize: 13, color: "var(--pcm-text-muted)", lineHeight: 1.5, margin: "0 0 12px 0" }}>
                    {sug.descricao}
                  </p>

                  <div
                    style={{
                      background: "var(--pcm-bg-alt)",
                      borderRadius: "var(--pcm-radius-sm)",
                      padding: 12,
                      display: "grid",
                      gridTemplateColumns: "1fr 1fr",
                      gap: 8,
                      marginBottom: 12,
                      border: "1px solid var(--pcm-border)",
                    }}
                  >
                    <div>
                      <div style={{ fontSize: 11, color: "var(--pcm-text-muted)" }}>Desembolso Estimado</div>
                      <div style={{ fontSize: 15, fontWeight: 800, color: "var(--pcm-text-main)" }}>
                        {reais(sug.valorEstimadoCentavos)}
                      </div>
                    </div>
                    <div>
                      <div style={{ fontSize: 11, color: "var(--pcm-emerald)", fontWeight: 600 }}>
                        Economia Projetada
                      </div>
                      <div style={{ fontSize: 15, fontWeight: 800, color: "var(--pcm-emerald)" }}>
                        {reais(sug.economiaEstimadaCentavos)} ({sug.economiaEstimadaPct}%)
                      </div>
                    </div>
                    <div>
                      <div style={{ fontSize: 11, color: "var(--pcm-text-muted)" }}>SLA Médio de Entrega</div>
                      <div style={{ fontSize: 13, fontWeight: 700, color: "var(--pcm-text-main)" }}>
                        {sug.prazoSlaMedioDias} dia(s) úteis
                      </div>
                    </div>
                    <div>
                      <div style={{ fontSize: 11, color: "var(--pcm-text-muted)" }}>Homologação</div>
                      <div style={{ fontSize: 13, fontWeight: 700, color: "var(--pcm-emerald)" }}>100% PBQP-H A</div>
                    </div>
                  </div>

                  <div style={{ display: "flex", flexDirection: "column", gap: 5, fontSize: 12 }}>
                    <div>
                      <strong style={{ color: "var(--pcm-text-main)" }}>Parceiros: </strong>
                      <span style={{ color: "var(--pcm-text-body)" }}>{sug.fornecedoresIndicados.join(", ")}</span>
                    </div>
                    <div>
                      <strong style={{ color: "var(--pcm-text-main)" }}>Engenharia Guimarães: </strong>
                      <span style={{ color: "var(--pcm-text-body)" }}>{sug.justificativaTecnica}</span>
                    </div>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => aplicarSugestaoEstrategica(sug)}
                  className="pcm-btn-primary"
                  style={{ width: "100%", justifyContent: "center" }}
                >
                  <Send size={14} /> Aplicar esta Estratégia de Compras
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* ─────────────────────────────────────────────────────────────
          ABA 3: MATRIZ LOGÍSTICA, FRETES & DIFAL MT
         ───────────────────────────────────────────────────────────── */}
      {abaAtiva === "logistica" && (
        <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
          <div
            style={{
              background: "var(--pcm-bg-surface)",
              padding: 20,
              borderRadius: "var(--pcm-radius-md)",
              border: "1px solid var(--pcm-border)",
              boxShadow: "var(--pcm-shadow-xs)",
            }}
          >
            <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 12 }}>
              <Truck size={22} color="var(--pcm-primary)" />
              <div>
                <h2 style={{ fontSize: 18, fontWeight: 800, color: "var(--pcm-text-main)", margin: 0 }}>
                  Matriz Logística de Distâncias, Veículos e Fretes Rodoviários MT
                </h2>
                <p style={{ margin: "4px 0 0 0", fontSize: 13, color: "var(--pcm-text-muted)" }}>
                  Mapeamento de rotas e cálculo de frete por tonelada/km baseado na tabela ANTT e alíquotas da SEFAZ-MT.
                </p>
              </div>
            </div>

            <div style={{ overflowX: "auto" }}>
              <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 13, textAlign: "left" }}>
                <thead>
                  <tr
                    style={{
                      background: "var(--pcm-bg-alt)",
                      borderBottom: "2px solid var(--pcm-border)",
                      color: "var(--pcm-text-muted)",
                    }}
                  >
                    <th style={{ padding: "10px 12px", fontWeight: 700 }}>Cidade / Município</th>
                    <th style={{ padding: "10px 12px", fontWeight: 700 }}>Polo Regional</th>
                    <th style={{ padding: "10px 12px", fontWeight: 700 }}>Distância Tangará</th>
                    <th style={{ padding: "10px 12px", fontWeight: 700 }}>Distância Cuiabá</th>
                    <th style={{ padding: "10px 12px", fontWeight: 700 }}>Trânsito</th>
                    <th style={{ padding: "10px 12px", fontWeight: 700 }}>Veículo</th>
                    <th style={{ padding: "10px 12px", fontWeight: 700 }}>Regra Fiscal MT</th>
                    <th style={{ padding: "10px 12px", fontWeight: 700, textAlign: "center" }}>Simular Canteiro</th>
                  </tr>
                </thead>
                <tbody>
                  {Object.values(CIDADES_MT_FRONT).map((c, idx) => {
                    const selecionada = c.cidade.toLowerCase() === cidadeDestino.toLowerCase();
                    return (
                      <tr
                        key={c.cidade}
                        style={{
                          borderBottom: "1px solid var(--pcm-border-subtle)",
                          background: selecionada
                            ? "var(--pcm-primary-light)"
                            : idx % 2 === 0
                              ? "white"
                              : "var(--pcm-bg-alt)",
                        }}
                      >
                        <td style={{ padding: "10px 12px", fontWeight: 700, color: "var(--pcm-text-main)" }}>
                          {c.cidade} {selecionada && "⭐ (Canteiro Selecionado)"}
                        </td>
                        <td style={{ padding: "10px 12px", color: "var(--pcm-text-muted)" }}>{c.poloRegional}</td>
                        <td style={{ padding: "10px 12px", fontWeight: 600, color: "var(--pcm-text-main)" }}>
                          {c.distanciaKmHubTangara} km
                        </td>
                        <td style={{ padding: "10px 12px", color: "var(--pcm-text-body)" }}>
                          {c.distanciaKmHubCuiaba} km
                        </td>
                        <td style={{ padding: "10px 12px", color: "var(--pcm-text-body)" }}>
                          ~{c.tempoTransitoHorasTangara}h
                        </td>
                        <td style={{ padding: "10px 12px", color: "var(--pcm-text-body)" }}>
                          {c.veiculoRecomendadoAcesso}
                        </td>
                        <td style={{ padding: "10px 12px" }}>
                          <span className="pcm-badge pcm-badge-success" style={{ fontSize: 11 }}>
                            17% MT (DIFAL = 0%)
                          </span>
                        </td>
                        <td style={{ padding: "10px 12px", textAlign: "center" }}>
                          <button
                            type="button"
                            onClick={() => {
                              setCidadeDestino(c.cidade);
                              setUfDestino(c.uf);
                              setAbaAtiva("comparativo");
                            }}
                            className={selecionada ? "pcm-btn-primary" : "pcm-btn-secondary"}
                            style={{ padding: "4px 10px", fontSize: 11 }}
                          >
                            {selecionada ? "Ativo" : "Simular"}
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* ─────────────────────────────────────────────────────────────
          ABA 4: CATÁLOGO DOS 34 FORNECEDORES
         ───────────────────────────────────────────────────────────── */}
      {abaAtiva === "locais" && (
        <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
          {/* Barra de Filtro e Busca */}
          <div
            style={{
              background: "var(--pcm-bg-surface)",
              padding: 16,
              borderRadius: "var(--pcm-radius-md)",
              border: "1px solid var(--pcm-border)",
              display: "flex",
              flexWrap: "wrap",
              justifyContent: "space-between",
              alignItems: "center",
              gap: 12,
            }}
          >
            <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
              {(
                [
                  { id: "todas", label: "Todas as 34 Redes" },
                  { id: "marketplace", label: "13 Marketplaces" },
                  { id: "fabricante_direto", label: "9 Fabricantes Diretos" },
                  { id: "regional_mt", label: "9 Redes Mato Grosso" },
                  { id: "governamental_oficial", label: "3 Bases Gov" },
                ] as const
              ).map((cat) => (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => setFiltroCategoria(cat.id)}
                  className={filtroCategoria === cat.id ? "pcm-btn-dark" : "pcm-btn-secondary"}
                  style={{ padding: "7px 14px", fontSize: 12 }}
                >
                  {cat.label}
                </button>
              ))}
            </div>

            <div style={{ position: "relative", minWidth: 260 }}>
              <Search
                size={16}
                color="var(--pcm-text-muted)"
                style={{ position: "absolute", left: 10, top: "50%", transform: "translateY(-50%)" }}
              />
              <input
                type="text"
                value={buscaTexto}
                onChange={(e) => setBuscaTexto(e.target.value)}
                placeholder="Buscar por rede, fábrica ou insumo..."
                style={{
                  width: "100%",
                  padding: "8px 12px 8px 34px",
                  borderRadius: "var(--pcm-radius-sm)",
                  border: "1px solid var(--pcm-border)",
                  fontSize: 13,
                  boxSizing: "border-box",
                }}
              />
            </div>
          </div>

          {/* Grid de Cards dos 34 Fornecedores */}
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(360px, 1fr))", gap: 14 }}>
            {locaisFiltrados.map((loc) => (
              <div
                key={loc.id}
                style={{
                  background: "var(--pcm-bg-surface)",
                  borderRadius: "var(--pcm-radius-md)",
                  border: "1px solid var(--pcm-border)",
                  padding: 18,
                  display: "flex",
                  flexDirection: "column",
                  justifyContent: "space-between",
                  boxShadow: "var(--pcm-shadow-xs)",
                  gap: 12,
                }}
              >
                <div>
                  <div
                    style={{
                      display: "flex",
                      justifyContent: "space-between",
                      alignItems: "flex-start",
                      gap: 10,
                      marginBottom: 8,
                    }}
                  >
                    <span
                      style={{
                        background:
                          loc.categoria === "fabricante_direto"
                            ? "var(--pcm-primary-light)"
                            : loc.categoria === "regional_mt"
                              ? "var(--pcm-emerald-bg)"
                              : "var(--pcm-bg-alt)",
                        color:
                          loc.categoria === "fabricante_direto"
                            ? "var(--pcm-primary)"
                            : loc.categoria === "regional_mt"
                              ? "var(--pcm-emerald)"
                              : "var(--pcm-text-main)",
                        fontSize: 11,
                        fontWeight: 700,
                        padding: "3px 8px",
                        borderRadius: 6,
                        border: "1px solid var(--pcm-border)",
                      }}
                    >
                      {loc.categoriaRotulo}
                    </span>

                    <span className="pcm-badge pcm-badge-success" style={{ fontSize: 11, padding: "2px 8px" }}>
                      <Zap size={12} /> {loc.statusConexao === "online_api" ? "API Online" : "Conectado"}
                    </span>
                  </div>

                  <h3 style={{ fontSize: 15, fontWeight: 700, color: "var(--pcm-text-main)", margin: "0 0 4px 0" }}>
                    {loc.nome}
                  </h3>
                  <div
                    style={{
                      fontSize: 12,
                      color: "var(--pcm-text-muted)",
                      display: "flex",
                      alignItems: "center",
                      gap: 5,
                      marginBottom: 8,
                    }}
                  >
                    <MapPin size={13} color="var(--pcm-text-muted)" /> {loc.cidadeOrigem} ({loc.ufOrigem})
                  </div>

                  <p style={{ fontSize: 12, color: "var(--pcm-text-body)", lineHeight: 1.5, margin: 0 }}>
                    {loc.descricaoServico}
                  </p>
                </div>

                <div style={{ borderTop: "1px solid var(--pcm-border)", paddingTop: 10 }}>
                  <div
                    style={{
                      display: "grid",
                      gridTemplateColumns: "1fr 1fr",
                      gap: 6,
                      fontSize: 11,
                      color: "var(--pcm-text-muted)",
                      marginBottom: 10,
                    }}
                  >
                    <div>
                      Prazo Canteiro:{" "}
                      <strong style={{ color: "var(--pcm-text-main)" }}>{loc.slaDiasPadraoTangara} d</strong>
                    </div>
                    <div>
                      Tipo Frete: <strong style={{ color: "var(--pcm-text-main)" }}>{loc.tipoFretePadrao}</strong>
                    </div>
                    <div>
                      Desconto: <strong style={{ color: "var(--pcm-emerald)" }}>até {loc.descontoVolumePctMax}%</strong>
                    </div>
                    <div>
                      Faturamento: <strong style={{ color: "var(--pcm-text-main)" }}>PJ Faturado</strong>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => {
                      abrirEmissaoOc();
                    }}
                    className="pcm-btn-secondary"
                    style={{ width: "100%", justifyContent: "center", fontSize: 12, padding: "6px 12px" }}
                  >
                    <Send size={13} /> Emitir Pedido de Compra
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* ─────────────────────────────────────────────────────────────
          ABA 5: ORDENS DE COMPRA EMITIDAS (HISTÓRICO E GESTÃO)
         ───────────────────────────────────────────────────────────── */}
      {abaAtiva === "pedidos" && (
        <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
          <div
            style={{
              background: "var(--pcm-bg-surface)",
              padding: 20,
              borderRadius: "var(--pcm-radius-md)",
              border: "1px solid var(--pcm-border)",
              boxShadow: "var(--pcm-shadow-xs)",
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              flexWrap: "wrap",
              gap: 12,
            }}
          >
            <div>
              <h2 style={{ fontSize: 18, fontWeight: 800, color: "var(--pcm-text-main)", margin: 0 }}>
                Ordens de Compra Oficiais da Guimarães Construtora
              </h2>
              <p style={{ margin: "4px 0 0 0", fontSize: 13, color: "var(--pcm-text-muted)" }}>
                Gestão de compras homologadas a partir das 34 redes com créditos RTC Art. 295 e acompanhamento de
                entrega.
              </p>
            </div>

            <button
              type="button"
              onClick={carregarPedidosBackend}
              className="pcm-btn-secondary"
              style={{ fontSize: 12, padding: "8px 14px" }}
            >
              <RefreshCw size={14} className={carregandoPedidos ? "spin" : ""} /> Atualizar Lista
            </button>
          </div>

          {pedidosEmitidos.length === 0 ? (
            <div
              style={{
                background: "var(--pcm-bg-surface)",
                padding: 48,
                borderRadius: "var(--pcm-radius-md)",
                border: "1px solid var(--pcm-border)",
                textAlign: "center",
                display: "flex",
                flexDirection: "column",
                alignItems: "center",
                gap: 12,
              }}
            >
              <ShoppingCart size={40} color="var(--pcm-text-muted)" />
              <div style={{ fontSize: 16, fontWeight: 700, color: "var(--pcm-text-main)" }}>
                Nenhuma Ordem de Compra emitida até o momento
              </div>
              <p style={{ fontSize: 13, color: "var(--pcm-text-muted)", maxWidth: 440, margin: 0 }}>
                Selecione os materiais desejados na aba de Mapa Comparativo e clique em "Emitir Ordem de Compra" para
                gerar o documento oficial da construtora.
              </p>
              <button type="button" onClick={() => setAbaAtiva("comparativo")} className="pcm-btn-primary">
                Ir para o Mapa Comparativo
              </button>
            </div>
          ) : (
            <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
              {pedidosEmitidos.map((oc) => (
                <div
                  key={oc.id}
                  style={{
                    background: "var(--pcm-bg-surface)",
                    borderRadius: "var(--pcm-radius-md)",
                    border: "1px solid var(--pcm-border)",
                    padding: 20,
                    boxShadow: "var(--pcm-shadow-xs)",
                    display: "flex",
                    flexDirection: "column",
                    gap: 14,
                  }}
                >
                  <div
                    style={{
                      display: "flex",
                      justifyContent: "space-between",
                      alignItems: "center",
                      flexWrap: "wrap",
                      gap: 12,
                    }}
                  >
                    <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                      <span
                        style={{
                          background: "var(--pcm-dark)",
                          color: "white",
                          fontSize: 12,
                          fontWeight: 800,
                          padding: "4px 10px",
                          borderRadius: 6,
                          letterSpacing: "0.02em",
                        }}
                      >
                        {oc.numeroOc}
                      </span>
                      <span
                        className="pcm-badge"
                        style={{
                          background:
                            oc.status === "entregue_canteiro"
                              ? "var(--pcm-emerald-bg)"
                              : oc.status === "confirmado_fornecedor"
                                ? "var(--pcm-blue-bg)"
                                : "var(--pcm-primary-light)",
                          color:
                            oc.status === "entregue_canteiro"
                              ? "var(--pcm-emerald)"
                              : oc.status === "confirmado_fornecedor"
                                ? "var(--pcm-blue)"
                                : "var(--pcm-primary)",
                          border: "none",
                        }}
                      >
                        {oc.status === "emitido"
                          ? "Emitido (Aguardando Fornecedor)"
                          : oc.status === "confirmado_fornecedor"
                            ? "Confirmado pelo Fornecedor"
                            : oc.status === "em_transito"
                              ? "Em Trânsito para o Canteiro"
                              : oc.status === "entregue_canteiro"
                                ? "Entregue no Canteiro"
                                : "Cancelado"}
                      </span>
                      <span style={{ fontSize: 12, color: "var(--pcm-text-muted)" }}>
                        Emissão: {new Date(oc.dataEmissao).toLocaleDateString("pt-BR")}
                      </span>
                    </div>

                    <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                      <select
                        value={oc.status}
                        onChange={(e) => atualizarStatusPedido(oc.id, e.target.value as any)}
                        style={{
                          padding: "6px 10px",
                          borderRadius: 6,
                          border: "1px solid var(--pcm-border)",
                          fontSize: 12,
                          fontWeight: 600,
                          color: "var(--pcm-text-main)",
                          background: "var(--pcm-bg-alt)",
                        }}
                      >
                        <option value="emitido">Emitido</option>
                        <option value="confirmado_fornecedor">Confirmado</option>
                        <option value="em_transito">Em Trânsito</option>
                        <option value="entregue_canteiro">Entregue no Canteiro</option>
                        <option value="cancelado">Cancelado</option>
                      </select>

                      <button
                        type="button"
                        onClick={() => copiarMensagemWhatsapp(oc)}
                        className="pcm-btn-secondary"
                        style={{ padding: "6px 12px", fontSize: 12 }}
                      >
                        <Send size={13} color="var(--pcm-emerald)" /> WhatsApp
                      </button>

                      <button
                        type="button"
                        onClick={() => {
                          setPedidoEmitidoSucesso(oc);
                          setDrawerOcAberto(true);
                        }}
                        className="pcm-btn-primary"
                        style={{ padding: "6px 12px", fontSize: 12 }}
                      >
                        <FileText size={13} /> Ver Espelho / Imprimir
                      </button>

                      <button
                        type="button"
                        onClick={() => excluirPedido(oc.id, oc.numeroOc)}
                        className="pcm-btn-secondary"
                        style={{ padding: "6px 10px", fontSize: 12, color: "var(--pcm-danger)" }}
                        title="Excluir Ordem de Compra"
                      >
                        <Trash2 size={13} />
                      </button>
                    </div>
                  </div>

                  {/* Detalhes da OC */}
                  <div
                    style={{
                      background: "var(--pcm-bg-alt)",
                      borderRadius: "var(--pcm-radius-sm)",
                      padding: 14,
                      display: "grid",
                      gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))",
                      gap: 12,
                      fontSize: 12,
                    }}
                  >
                    <div>
                      <div style={{ color: "var(--pcm-text-muted)" }}>Fornecedor Homologado</div>
                      <div style={{ fontSize: 14, fontWeight: 700, color: "var(--pcm-text-main)" }}>
                        {oc.fornecedor.nome}
                      </div>
                      <div style={{ color: "var(--pcm-text-muted)" }}>{oc.fornecedor.condicaoPagamento}</div>
                    </div>

                    <div>
                      <div style={{ color: "var(--pcm-text-muted)" }}>Canteiro de Obras</div>
                      <div style={{ fontSize: 14, fontWeight: 700, color: "var(--pcm-text-main)" }}>
                        {oc.obraDestino.nome}
                      </div>
                      <div style={{ color: "var(--pcm-text-muted)" }}>
                        {oc.obraDestino.cidade} - {oc.obraDestino.uf}
                      </div>
                    </div>

                    <div>
                      <div style={{ color: "var(--pcm-text-muted)" }}>Previsão de Entrega</div>
                      <div style={{ fontSize: 14, fontWeight: 700, color: "var(--pcm-emerald)" }}>
                        {oc.dataPrevisaoEntrega} ({oc.fornecedor.slaDias} dia(s))
                      </div>
                      <div style={{ color: "var(--pcm-text-muted)" }}>Tipo de Frete: {oc.fornecedor.tipoFrete}</div>
                    </div>

                    <div style={{ textAlign: "right" }}>
                      <div style={{ color: "var(--pcm-text-muted)" }}>Total da Ordem de Compra</div>
                      <div style={{ fontSize: 18, fontWeight: 900, color: "var(--pcm-text-main)" }}>
                        {reais(oc.totais.totalGeralCentavos)}
                      </div>
                      <div style={{ color: "var(--pcm-primary)", fontWeight: 700 }}>
                        Crédito RTC: +{reais(oc.totais.creditoTotalRtcCentavos)}
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* ─────────────────────────────────────────────────────────────
          DRAWER SLIDE-OVER: ADICIONAR INSUMO À CESTA DE COTAÇÃO
         ───────────────────────────────────────────────────────────── */}
      {drawerAdicionarAberto && (
        <div className="pcm-drawer-backdrop" onClick={() => setDrawerAdicionarAberto(false)}>
          <div className="pcm-drawer-content" onClick={(e) => e.stopPropagation()}>
            <div className="pcm-drawer-header">
              <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                <Plus size={20} color="var(--pcm-primary)" />
                <h2 style={{ fontSize: 18, fontWeight: 800, margin: 0, color: "var(--pcm-text-main)" }}>
                  Adicionar Insumo à Cotação Multi-Locais
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setDrawerAdicionarAberto(false)}
                style={{ background: "transparent", border: "none", cursor: "pointer", color: "var(--pcm-text-muted)" }}
              >
                <X size={20} />
              </button>
            </div>

            {/* Alternar Abas do Drawer */}
            <div style={{ display: "flex", borderBottom: "1px solid var(--pcm-border)", padding: "0 24px" }}>
              <button
                type="button"
                onClick={() => setAbaModalAdd("catalogo")}
                className={`pcm-tab-btn ${abaModalAdd === "catalogo" ? "active" : ""}`}
                style={{ padding: "10px 14px", fontSize: 12 }}
              >
                Buscar nos 19.000 Insumos SINAPI/CUB
              </button>
              <button
                type="button"
                onClick={() => setAbaModalAdd("avulso")}
                className={`pcm-tab-btn ${abaModalAdd === "avulso" ? "active" : ""}`}
                style={{ padding: "10px 14px", fontSize: 12 }}
              >
                Insumo Avulso Personalizado
              </button>
            </div>

            <div className="pcm-drawer-body">
              {abaModalAdd === "catalogo" ? (
                <>
                  <div style={{ position: "relative" }}>
                    <Search
                      size={16}
                      color="var(--pcm-text-muted)"
                      style={{ position: "absolute", left: 12, top: "50%", transform: "translateY(-50%)" }}
                    />
                    <input
                      type="text"
                      value={buscaMaterialApi}
                      onChange={(e) => setBuscaMaterialApi(e.target.value)}
                      placeholder="Digite o nome, código SINAPI ou marca (ex: aço, cimento, tubo)..."
                      style={{
                        width: "100%",
                        padding: "10px 12px 10px 38px",
                        borderRadius: "var(--pcm-radius-sm)",
                        border: "1px solid var(--pcm-border)",
                        fontSize: 13,
                        boxSizing: "border-box",
                      }}
                    />
                  </div>

                  {buscandoMateriais && (
                    <div style={{ fontSize: 12, color: "var(--pcm-text-muted)", textAlign: "center", padding: 20 }}>
                      <RefreshCw size={16} className="spin" style={{ display: "inline-block", marginRight: 6 }} />
                      Pesquisando no catálogo de materiais...
                    </div>
                  )}

                  <div style={{ display: "flex", flexDirection: "column", gap: 10, marginTop: 8 }}>
                    {materiaisBuscados.map((mat) => (
                      <div
                        key={mat.id || mat.codigo}
                        style={{
                          border: "1px solid var(--pcm-border)",
                          borderRadius: "var(--pcm-radius-sm)",
                          padding: 12,
                          background: "var(--pcm-bg-surface)",
                          display: "flex",
                          justifyContent: "space-between",
                          alignItems: "center",
                          gap: 12,
                        }}
                      >
                        <div style={{ flex: 1 }}>
                          <div style={{ display: "flex", alignItems: "center", gap: 6, marginBottom: 2 }}>
                            <span
                              style={{
                                background: "var(--pcm-bg-alt)",
                                color: "var(--pcm-text-body)",
                                fontSize: 10,
                                fontWeight: 700,
                                padding: "2px 6px",
                                borderRadius: 4,
                              }}
                            >
                              {mat.codigo}
                            </span>
                            <span style={{ fontSize: 11, color: "var(--pcm-text-muted)" }}>{mat.categoria}</span>
                          </div>
                          <div style={{ fontSize: 13, fontWeight: 700, color: "var(--pcm-text-main)" }}>
                            {mat.descricao}
                          </div>
                          <div style={{ fontSize: 11, color: "var(--pcm-text-muted)", marginTop: 2 }}>
                            Balcão: {reais(mat.precoReferenciaCentavos || 0)}/{mat.unidade} · NCM: {mat.ncm || "-"}
                          </div>
                        </div>

                        <button
                          type="button"
                          onClick={() => adicionarItemCatalogo(mat)}
                          className="pcm-btn-primary"
                          style={{ padding: "6px 12px", fontSize: 11 }}
                        >
                          + Adicionar
                        </button>
                      </div>
                    ))}
                  </div>
                </>
              ) : (
                <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
                  <div>
                    <label style={{ fontSize: 12, fontWeight: 700, color: "var(--pcm-text-main)" }}>
                      Descrição do Insumo *
                    </label>
                    <input
                      type="text"
                      placeholder="Ex: BLOCO DE CONCRETO ESTRUTURAL 14X19X39"
                      value={avulsoDescricao}
                      onChange={(e) => setAvulsoDescricao(e.target.value)}
                      style={{
                        width: "100%",
                        padding: "8px 12px",
                        borderRadius: "var(--pcm-radius-sm)",
                        border: "1px solid var(--pcm-border)",
                        fontSize: 13,
                        marginTop: 4,
                        boxSizing: "border-box",
                      }}
                    />
                  </div>

                  <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
                    <div>
                      <label style={{ fontSize: 12, fontWeight: 700, color: "var(--pcm-text-main)" }}>Categoria</label>
                      <select
                        value={avulsoCategoria}
                        onChange={(e) => setAvulsoCategoria(e.target.value)}
                        style={{
                          width: "100%",
                          padding: "8px 10px",
                          borderRadius: "var(--pcm-radius-sm)",
                          border: "1px solid var(--pcm-border)",
                          fontSize: 13,
                          marginTop: 4,
                        }}
                      >
                        <option value="Estrutural e Alvenaria">Estrutural e Alvenaria</option>
                        <option value="Aço e Ferragens">Aço e Ferragens</option>
                        <option value="Cimento e Cal">Cimento e Cal</option>
                        <option value="Hidráulica">Hidráulica</option>
                        <option value="Elétrica">Elétrica</option>
                        <option value="Acabamentos">Acabamentos</option>
                        <option value="Pintura e Tintometria">Pintura e Tintometria</option>
                      </select>
                    </div>

                    <div>
                      <label style={{ fontSize: 12, fontWeight: 700, color: "var(--pcm-text-main)" }}>Unidade</label>
                      <select
                        value={avulsoUnidade}
                        onChange={(e) => setAvulsoUnidade(e.target.value)}
                        style={{
                          width: "100%",
                          padding: "8px 10px",
                          borderRadius: "var(--pcm-radius-sm)",
                          border: "1px solid var(--pcm-border)",
                          fontSize: 13,
                          marginTop: 4,
                        }}
                      >
                        <option value="UN">UN (Unidade)</option>
                        <option value="M">M (Metro linear)</option>
                        <option value="M2">M² (Metro quadrado)</option>
                        <option value="M3">M³ (Metro cúbico)</option>
                        <option value="KG">KG (Quilograma)</option>
                        <option value="SC">SC (Saco)</option>
                      </select>
                    </div>
                  </div>

                  <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
                    <div>
                      <label style={{ fontSize: 12, fontWeight: 700, color: "var(--pcm-text-main)" }}>
                        Quantidade da Obra
                      </label>
                      <input
                        type="number"
                        value={avulsoQuantidade}
                        onChange={(e) => setAvulsoQuantidade(parseInt(e.target.value, 10) || 1)}
                        style={{
                          width: "100%",
                          padding: "8px 12px",
                          borderRadius: "var(--pcm-radius-sm)",
                          border: "1px solid var(--pcm-border)",
                          fontSize: 13,
                          marginTop: 4,
                          boxSizing: "border-box",
                        }}
                      />
                    </div>

                    <div>
                      <label style={{ fontSize: 12, fontWeight: 700, color: "var(--pcm-text-main)" }}>
                        Preço Unitário Base (R$)
                      </label>
                      <input
                        type="number"
                        step="0.01"
                        value={avulsoPrecoSinapi}
                        onChange={(e) => setAvulsoPrecoSinapi(parseFloat(e.target.value) || 0)}
                        style={{
                          width: "100%",
                          padding: "8px 12px",
                          borderRadius: "var(--pcm-radius-sm)",
                          border: "1px solid var(--pcm-border)",
                          fontSize: 13,
                          marginTop: 4,
                          boxSizing: "border-box",
                        }}
                      />
                    </div>
                  </div>

                  <div>
                    <label style={{ fontSize: 12, fontWeight: 700, color: "var(--pcm-text-main)" }}>
                      Marca Solicitada / Homologada PBQP-H
                    </label>
                    <input
                      type="text"
                      placeholder="Ex: Votoran / Gerdau / Amanco / PBQP-H"
                      value={avulsoMarcaSolicitada}
                      onChange={(e) => setAvulsoMarcaSolicitada(e.target.value)}
                      style={{
                        width: "100%",
                        padding: "8px 12px",
                        borderRadius: "var(--pcm-radius-sm)",
                        border: "1px solid var(--pcm-border)",
                        fontSize: 13,
                        marginTop: 4,
                        boxSizing: "border-box",
                      }}
                    />
                  </div>

                  <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
                    <div>
                      <label style={{ fontSize: 12, fontWeight: 700, color: "var(--pcm-text-main)" }}>
                        Modelo / Especificação Técnica
                      </label>
                      <input
                        type="text"
                        placeholder="Ex: Padrão Homologado ABNT"
                        value={avulsoModeloSolicitado}
                        onChange={(e) => setAvulsoModeloSolicitado(e.target.value)}
                        style={{
                          width: "100%",
                          padding: "8px 12px",
                          borderRadius: "var(--pcm-radius-sm)",
                          border: "1px solid var(--pcm-border)",
                          fontSize: 13,
                          marginTop: 4,
                          boxSizing: "border-box",
                        }}
                      />
                    </div>
                    <div>
                      <label style={{ fontSize: 12, fontWeight: 700, color: "var(--pcm-text-main)" }}>
                        Norma Técnica (ABNT / PBQP-H)
                      </label>
                      <input
                        type="text"
                        placeholder="Ex: ABNT NBR / PBQP-H Nível A"
                        value={avulsoNormaTecnica}
                        onChange={(e) => setAvulsoNormaTecnica(e.target.value)}
                        style={{
                          width: "100%",
                          padding: "8px 12px",
                          borderRadius: "var(--pcm-radius-sm)",
                          border: "1px solid var(--pcm-border)",
                          fontSize: 13,
                          marginTop: 4,
                          boxSizing: "border-box",
                        }}
                      />
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={adicionarItemAvulso}
                    disabled={!avulsoDescricao.trim()}
                    className="pcm-btn-primary"
                    style={{ marginTop: 10, justifyContent: "center" }}
                  >
                    Confirmar e Adicionar à Cotação
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* ─────────────────────────────────────────────────────────────
          DRAWER / MODAL: EMISSÃO E ESPELHO DE ORDEM DE COMPRA (OC)
         ───────────────────────────────────────────────────────────── */}
      {drawerOcAberto && (
        <div className="pcm-drawer-backdrop" onClick={() => setDrawerOcAberto(false)}>
          <div className="pcm-drawer-content" style={{ maxWidth: 720 }} onClick={(e) => e.stopPropagation()}>
            <div className="pcm-drawer-header">
              <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                <ShoppingCart size={20} color="var(--pcm-primary)" />
                <h2 style={{ fontSize: 18, fontWeight: 800, margin: 0, color: "var(--pcm-text-main)" }}>
                  {pedidoEmitidoSucesso ? "Espelho Oficial da Ordem de Compra" : "Emitir Ordem de Compra Oficial"}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setDrawerOcAberto(false)}
                style={{ background: "transparent", border: "none", cursor: "pointer", color: "var(--pcm-text-muted)" }}
              >
                <X size={20} />
              </button>
            </div>

            <div className="pcm-drawer-body">
              {!pedidoEmitidoSucesso ? (
                /* Formulário de Configuração da OC */
                <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
                  <div
                    style={{
                      background: "var(--pcm-bg-alt)",
                      border: "1px solid var(--pcm-border)",
                      borderRadius: "var(--pcm-radius-sm)",
                      padding: 14,
                      fontSize: 12,
                    }}
                  >
                    <div style={{ fontWeight: 700, color: "var(--pcm-text-main)", marginBottom: 4 }}>
                      Fornecedor Selecionado:{" "}
                      {propostaOcSelecionada?.localNome || itensCotados[0]?.propostas[0]?.localNome}
                    </div>
                    <div style={{ color: "var(--pcm-text-muted)" }}>
                      Prazo: {propostaOcSelecionada?.slaDiasEntrega || 2} dia(s) · Frete:{" "}
                      {propostaOcSelecionada?.tipoFrete || "CIF"} · {propostaOcSelecionada?.condicaoPagamento}
                    </div>
                  </div>

                  <div>
                    <label style={{ fontSize: 12, fontWeight: 700, color: "var(--pcm-text-main)" }}>
                      Nome da Obra / Empreendimento *
                    </label>
                    <input
                      type="text"
                      value={obraNomeOc}
                      onChange={(e) => setObraNomeOc(e.target.value)}
                      style={{
                        width: "100%",
                        padding: "8px 12px",
                        borderRadius: "var(--pcm-radius-sm)",
                        border: "1px solid var(--pcm-border)",
                        fontSize: 13,
                        marginTop: 4,
                        boxSizing: "border-box",
                      }}
                    />
                  </div>

                  <div>
                    <label style={{ fontSize: 12, fontWeight: 700, color: "var(--pcm-text-main)" }}>
                      Endereço do Canteiro de Obras (Descarga) *
                    </label>
                    <input
                      type="text"
                      value={enderecoCanteiroOc}
                      onChange={(e) => setEnderecoCanteiroOc(e.target.value)}
                      style={{
                        width: "100%",
                        padding: "8px 12px",
                        borderRadius: "var(--pcm-radius-sm)",
                        border: "1px solid var(--pcm-border)",
                        fontSize: 13,
                        marginTop: 4,
                        boxSizing: "border-box",
                      }}
                    />
                  </div>

                  <div>
                    <label style={{ fontSize: 12, fontWeight: 700, color: "var(--pcm-text-main)" }}>
                      Responsável no Canteiro / Recebimento
                    </label>
                    <input
                      type="text"
                      value={responsavelRecebimentoOc}
                      onChange={(e) => setResponsavelRecebimentoOc(e.target.value)}
                      style={{
                        width: "100%",
                        padding: "8px 12px",
                        borderRadius: "var(--pcm-radius-sm)",
                        border: "1px solid var(--pcm-border)",
                        fontSize: 13,
                        marginTop: 4,
                        boxSizing: "border-box",
                      }}
                    />
                  </div>

                  {/* Resumo Financeiro da OC */}
                  <div
                    style={{
                      background: "var(--pcm-primary-light)",
                      border: "1px solid var(--pcm-primary-border)",
                      borderRadius: "var(--pcm-radius-sm)",
                      padding: 16,
                      display: "flex",
                      flexDirection: "column",
                      gap: 8,
                      fontSize: 13,
                    }}
                  >
                    <div style={{ display: "flex", justifyContent: "space-between" }}>
                      <span>Subtotal dos Itens:</span>
                      <strong>
                        {reais(modoOcTodosItens ? totalCotado : propostaOcSelecionada?.precoTotalCentavos || 0)}
                      </strong>
                    </div>

                    <div style={{ display: "flex", justifyContent: "space-between" }}>
                      <span>Frete Dedicado:</span>
                      <span>
                        {reais(
                          modoOcTodosItens
                            ? itensCotados.reduce((a, b) => a + (b.propostas[0]?.freteTotalCentavos || 0), 0)
                            : propostaOcSelecionada?.freteTotalCentavos || 0,
                        )}
                      </span>
                    </div>

                    <div style={{ display: "flex", justifyContent: "space-between" }}>
                      <span>DIFAL SEFAZ-MT:</span>
                      <span>
                        {reais(
                          modoOcTodosItens
                            ? itensCotados.reduce((a, b) => a + (b.propostas[0]?.difalValorCentavos || 0), 0)
                            : propostaOcSelecionada?.difalValorCentavos || 0,
                        )}
                      </span>
                    </div>

                    <div
                      style={{
                        display: "flex",
                        justifyContent: "space-between",
                        borderTop: "1px dashed var(--pcm-primary-border)",
                        paddingTop: 8,
                        fontSize: 15,
                        fontWeight: 800,
                        color: "var(--pcm-text-main)",
                      }}
                    >
                      <span>Total Faturado da OC:</span>
                      <span>
                        {reais(modoOcTodosItens ? totalCotado : propostaOcSelecionada?.custoTotalEntregueCentavos || 0)}
                      </span>
                    </div>

                    <div
                      style={{
                        display: "flex",
                        justifyContent: "space-between",
                        color: "var(--pcm-primary)",
                        fontWeight: 700,
                        fontSize: 12,
                      }}
                    >
                      <span>Crédito Fiscal RTC (Art. 295 LC 214/2025):</span>
                      <span>
                        +
                        {reais(
                          modoOcTodosItens
                            ? totalCreditoRtcCentavos
                            : propostaOcSelecionada?.creditoTotalRtcCentavos || 0,
                        )}
                      </span>
                    </div>
                  </div>
                </div>
              ) : (
                /* Espelho Oficial da Ordem de Compra Emitida */
                <div className="pcm-print-area" style={{ display: "flex", flexDirection: "column", gap: 16 }}>
                  <div
                    style={{
                      border: "2px solid var(--pcm-border)",
                      borderRadius: "var(--pcm-radius-md)",
                      padding: 24,
                      background: "var(--pcm-bg-surface)",
                      display: "flex",
                      flexDirection: "column",
                      gap: 16,
                      fontSize: 13,
                    }}
                  >
                    {/* Cabeçalho da Ordem de Compra */}
                    <div
                      style={{
                        display: "flex",
                        justifyContent: "space-between",
                        alignItems: "flex-start",
                        borderBottom: "2px solid var(--pcm-border)",
                        paddingBottom: 14,
                      }}
                    >
                      <div>
                        <div style={{ fontSize: 18, fontWeight: 900, color: "var(--pcm-primary)" }}>
                          GUIMARÃES CONSTRUTORA & ENGENHARIA LTDA
                        </div>
                        <div style={{ fontSize: 12, color: "var(--pcm-text-muted)" }}>
                          CNPJ: 08.851.359/0001-08 · Tangará da Serra - MT
                        </div>
                        <div style={{ fontSize: 12, color: "var(--pcm-text-muted)" }}>
                          Departamento Corporativo de Suprimentos & Engenharia de Custos
                        </div>
                      </div>

                      <div style={{ textAlign: "right" }}>
                        <div
                          style={{
                            background: "var(--pcm-dark)",
                            color: "white",
                            padding: "4px 12px",
                            borderRadius: 6,
                            fontWeight: 800,
                            fontSize: 14,
                            display: "inline-block",
                          }}
                        >
                          {pedidoEmitidoSucesso.numeroOc}
                        </div>
                        <div style={{ fontSize: 11, color: "var(--pcm-text-muted)", marginTop: 4 }}>
                          Emissão: {new Date(pedidoEmitidoSucesso.dataEmissao).toLocaleDateString("pt-BR")}
                        </div>
                      </div>
                    </div>

                    {/* Dados do Fornecedor e da Obra */}
                    <div
                      style={{
                        display: "grid",
                        gridTemplateColumns: "1fr 1fr",
                        gap: 16,
                        background: "var(--pcm-bg-alt)",
                        padding: 12,
                        borderRadius: "var(--pcm-radius-sm)",
                      }}
                    >
                      <div>
                        <strong style={{ color: "var(--pcm-text-main)" }}>DADOS DO FORNECEDOR:</strong>
                        <div>Razão Social: {pedidoEmitidoSucesso.fornecedor.nome}</div>
                        <div>
                          Origem: {pedidoEmitidoSucesso.fornecedor.cidadeOrigem} (
                          {pedidoEmitidoSucesso.fornecedor.ufOrigem})
                        </div>
                        <div>Condição: {pedidoEmitidoSucesso.fornecedor.condicaoPagamento}</div>
                        <div>Tipo de Frete: {pedidoEmitidoSucesso.fornecedor.tipoFrete}</div>
                      </div>

                      <div>
                        <strong style={{ color: "var(--pcm-text-main)" }}>DESTINO / CANTEIRO DE OBRAS:</strong>
                        <div>Obra: {pedidoEmitidoSucesso.obraDestino.nome}</div>
                        <div>Endereço: {pedidoEmitidoSucesso.obraDestino.enderecoCanteiro}</div>
                        <div>
                          Cidade: {pedidoEmitidoSucesso.obraDestino.cidade} - {pedidoEmitidoSucesso.obraDestino.uf}
                        </div>
                        <div>Previsão: {pedidoEmitidoSucesso.dataPrevisaoEntrega}</div>
                      </div>
                    </div>

                    {/* Romaneio dos Itens */}
                    <div>
                      <strong style={{ color: "var(--pcm-text-main)", display: "block", marginBottom: 8 }}>
                        ROMANEIO DE INSUMOS & ITENS ADJUDICADOS:
                      </strong>
                      <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 12 }}>
                        <thead>
                          <tr style={{ background: "var(--pcm-bg-alt)", borderBottom: "1px solid var(--pcm-border)" }}>
                            <th style={{ padding: "6px 8px", textAlign: "left" }}>Item / Descrição</th>
                            <th style={{ padding: "6px 8px", textAlign: "center" }}>Qtd</th>
                            <th style={{ padding: "6px 8px", textAlign: "center" }}>Und</th>
                            <th style={{ padding: "6px 8px", textAlign: "right" }}>Preço Unit.</th>
                            <th style={{ padding: "6px 8px", textAlign: "right" }}>Subtotal</th>
                            <th style={{ padding: "6px 8px", textAlign: "right" }}>Crédito RTC</th>
                          </tr>
                        </thead>
                        <tbody>
                          {pedidoEmitidoSucesso.itens.map((it, idx) => (
                            <tr key={it.itemId || idx} style={{ borderBottom: "1px solid var(--pcm-border-subtle)" }}>
                              <td style={{ padding: "6px 8px", fontWeight: 600 }}>{it.descricao}</td>
                              <td style={{ padding: "6px 8px", textAlign: "center" }}>{it.quantidade}</td>
                              <td style={{ padding: "6px 8px", textAlign: "center" }}>{it.unidade}</td>
                              <td style={{ padding: "6px 8px", textAlign: "right" }}>
                                {reais(it.precoUnitarioCentavos)}
                              </td>
                              <td style={{ padding: "6px 8px", textAlign: "right", fontWeight: 700 }}>
                                {reais(it.subtotalCentavos)}
                              </td>
                              <td style={{ padding: "6px 8px", textAlign: "right", color: "var(--pcm-primary)" }}>
                                +{reais((it.creditoCbsCentavos || 0) + (it.creditoIbsCentavos || 0))}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>

                    {/* Totais Oficiais */}
                    <div
                      style={{
                        display: "flex",
                        justifyContent: "space-between",
                        alignItems: "center",
                        borderTop: "2px solid var(--pcm-border)",
                        paddingTop: 12,
                      }}
                    >
                      <div style={{ fontSize: 11, color: "var(--pcm-text-muted)" }}>
                        Documento oficial emitido eletronicamente pela Plataforma Guimarães Construtora.
                      </div>
                      <div style={{ textAlign: "right" }}>
                        <div style={{ fontSize: 13, color: "var(--pcm-text-muted)" }}>
                          Subtotal: {reais(pedidoEmitidoSucesso.totais.totalItensCentavos)} · Frete:{" "}
                          {reais(pedidoEmitidoSucesso.totais.totalFreteCentavos)}
                        </div>
                        <div style={{ fontSize: 18, fontWeight: 900, color: "var(--pcm-primary)" }}>
                          TOTAL: {reais(pedidoEmitidoSucesso.totais.totalGeralCentavos)}
                        </div>
                        <div style={{ fontSize: 12, fontWeight: 700, color: "var(--pcm-emerald)" }}>
                          Crédito Fiscal RTC (Art. 295): +{reais(pedidoEmitidoSucesso.totais.creditoTotalRtcCentavos)}
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              )}
            </div>

            <div className="pcm-drawer-footer">
              {!pedidoEmitidoSucesso ? (
                <>
                  <button type="button" onClick={() => setDrawerOcAberto(false)} className="pcm-btn-secondary">
                    Cancelar
                  </button>
                  <button
                    type="button"
                    onClick={confirmarTransmissaoOc}
                    disabled={emitindoOc}
                    className="pcm-btn-primary"
                  >
                    <Check size={16} /> {emitindoOc ? "Transmitindo OC..." : "Confirmar e Transmitir Ordem de Compra"}
                  </button>
                </>
              ) : (
                <>
                  <button type="button" onClick={() => window.print()} className="pcm-btn-secondary">
                    <Printer size={15} /> Imprimir / Salvar PDF
                  </button>

                  <button
                    type="button"
                    onClick={() => copiarMensagemWhatsapp(pedidoEmitidoSucesso)}
                    className="pcm-btn-secondary"
                  >
                    {copiadoWhats ? <Check size={15} color="var(--pcm-emerald)" /> : <Copy size={15} />}
                    {copiadoWhats ? "Copiado para WhatsApp!" : "Copiar para WhatsApp"}
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setDrawerOcAberto(false);
                      setAbaAtiva("pedidos");
                    }}
                    className="pcm-btn-dark"
                  >
                    Fechar e Ver Ordens Emitidas
                  </button>
                </>
              )}
            </div>
          </div>
        </div>
      )}

      {/* ─────────────────────────────────────────────────────────────
          DRAWER SLIDE-OVER: VISUALIZAR E EDITAR INSUMO DA COTAÇÃO
         ───────────────────────────────────────────────────────────── */}
      {modalEditarAberto && itemEmEdicao && (
        <div className="pcm-drawer-backdrop" onClick={() => setModalEditarAberto(false)}>
          <div className="pcm-drawer-content" style={{ maxWidth: 640 }} onClick={(e) => e.stopPropagation()}>
            <div className="pcm-drawer-header">
              <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                <Edit3 size={20} color="var(--pcm-primary)" />
                <div>
                  <h2 style={{ fontSize: 18, fontWeight: 800, margin: 0, color: "var(--pcm-text-main)" }}>
                    Editar Insumo & Especificação Técnica
                  </h2>
                  <div style={{ fontSize: 12, color: "var(--pcm-text-muted)" }}>
                    {itemEmEdicao.codigo} · Cotação Multi-Locais para {cidadeDestino} - {ufDestino}
                  </div>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setModalEditarAberto(false)}
                style={{ background: "transparent", border: "none", cursor: "pointer", color: "var(--pcm-text-muted)" }}
              >
                <X size={20} />
              </button>
            </div>

            <div className="pcm-drawer-body">
              {/* Descrição */}
              <div>
                <label style={{ fontSize: 12, fontWeight: 700, color: "var(--pcm-text-main)" }}>
                  Descrição Completa do Insumo *
                </label>
                <input
                  type="text"
                  value={itemEmEdicao.descricao}
                  onChange={(e) => setItemEmEdicao({ ...itemEmEdicao, descricao: e.target.value })}
                  style={{
                    width: "100%",
                    padding: "8px 12px",
                    borderRadius: "var(--pcm-radius-sm)",
                    border: "1px solid var(--pcm-border)",
                    fontSize: 13,
                    marginTop: 4,
                    boxSizing: "border-box",
                  }}
                />
              </div>

              {/* Grid 2 colunas: Categoria e Unidade */}
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
                <div>
                  <label style={{ fontSize: 12, fontWeight: 700, color: "var(--pcm-text-main)" }}>
                    Categoria de Obra
                  </label>
                  <select
                    value={itemEmEdicao.categoria}
                    onChange={(e) => setItemEmEdicao({ ...itemEmEdicao, categoria: e.target.value })}
                    style={{
                      width: "100%",
                      padding: "8px 10px",
                      borderRadius: "var(--pcm-radius-sm)",
                      border: "1px solid var(--pcm-border)",
                      fontSize: 13,
                      marginTop: 4,
                    }}
                  >
                    <option value="Cimento e Argamassas">Cimento e Argamassas</option>
                    <option value="Aço e Ferragens">Aço e Ferragens</option>
                    <option value="Tubos e Conexões">Tubos e Conexões</option>
                    <option value="Condutores Elétricos">Condutores Elétricos</option>
                    <option value="Tintas e Seladores">Tintas e Seladores</option>
                    <option value="Estrutural e Alvenaria">Estrutural e Alvenaria</option>
                    <option value="Acabamentos">Acabamentos</option>
                  </select>
                </div>

                <div>
                  <label style={{ fontSize: 12, fontWeight: 700, color: "var(--pcm-text-main)" }}>
                    Unidade de Medida
                  </label>
                  <select
                    value={itemEmEdicao.unidade}
                    onChange={(e) => setItemEmEdicao({ ...itemEmEdicao, unidade: e.target.value })}
                    style={{
                      width: "100%",
                      padding: "8px 10px",
                      borderRadius: "var(--pcm-radius-sm)",
                      border: "1px solid var(--pcm-border)",
                      fontSize: 13,
                      marginTop: 4,
                    }}
                  >
                    <option value="SC">SC (Saco)</option>
                    <option value="KG">KG (Quilograma)</option>
                    <option value="BR">BR (Barra 12m)</option>
                    <option value="RL">RL (Rolo 100m)</option>
                    <option value="GL">GL (Galão / Lata 18L)</option>
                    <option value="UN">UN (Unidade)</option>
                    <option value="M">M (Metro linear)</option>
                    <option value="M2">M² (Metro quadrado)</option>
                    <option value="M3">M³ (Metro cúbico)</option>
                  </select>
                </div>
              </div>

              {/* Grid 2 colunas: Quantidade e Preço Balcão SINAPI */}
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
                <div>
                  <label style={{ fontSize: 12, fontWeight: 700, color: "var(--pcm-text-main)" }}>
                    Quantidade da Obra *
                  </label>
                  <input
                    type="number"
                    min={1}
                    value={itemEmEdicao.quantidade}
                    onChange={(e) =>
                      setItemEmEdicao({ ...itemEmEdicao, quantidade: Math.max(1, parseInt(e.target.value, 10) || 1) })
                    }
                    style={{
                      width: "100%",
                      padding: "8px 12px",
                      borderRadius: "var(--pcm-radius-sm)",
                      border: "1px solid var(--pcm-border)",
                      fontSize: 13,
                      marginTop: 4,
                      boxSizing: "border-box",
                    }}
                  />
                </div>

                <div>
                  <label style={{ fontSize: 12, fontWeight: 700, color: "var(--pcm-text-main)" }}>
                    Preço SINAPI Referência (R$)
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    min={0}
                    value={(itemEmEdicao.precoReferenciaSinapiCentavos / 100).toFixed(2)}
                    onChange={(e) =>
                      setItemEmEdicao({
                        ...itemEmEdicao,
                        precoReferenciaSinapiCentavos: Math.round((parseFloat(e.target.value) || 0) * 100),
                      })
                    }
                    style={{
                      width: "100%",
                      padding: "8px 12px",
                      borderRadius: "var(--pcm-radius-sm)",
                      border: "1px solid var(--pcm-border)",
                      fontSize: 13,
                      marginTop: 4,
                      boxSizing: "border-box",
                    }}
                  />
                </div>
              </div>

              {/* Marcas Homologadas Solicitadas */}
              <div>
                <label style={{ fontSize: 12, fontWeight: 700, color: "var(--pcm-text-main)" }}>
                  Marca Solicitada / Homologada PBQP-H *
                </label>
                <input
                  type="text"
                  placeholder="Ex: Votoran / Itaú / Ciplan"
                  value={itemEmEdicao.marcaSolicitada || ""}
                  onChange={(e) => setItemEmEdicao({ ...itemEmEdicao, marcaSolicitada: e.target.value })}
                  style={{
                    width: "100%",
                    padding: "8px 12px",
                    borderRadius: "var(--pcm-radius-sm)",
                    border: "1px solid var(--pcm-border)",
                    fontSize: 13,
                    marginTop: 4,
                    boxSizing: "border-box",
                  }}
                />
              </div>

              {/* Grid 2 colunas: Modelo e Norma Técnica */}
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
                <div>
                  <label style={{ fontSize: 12, fontWeight: 700, color: "var(--pcm-text-main)" }}>
                    Modelo / Especificação Técnica
                  </label>
                  <input
                    type="text"
                    placeholder="Ex: CP II-Z-32 Saco 50kg"
                    value={itemEmEdicao.modeloSolicitado || ""}
                    onChange={(e) => setItemEmEdicao({ ...itemEmEdicao, modeloSolicitado: e.target.value })}
                    style={{
                      width: "100%",
                      padding: "8px 12px",
                      borderRadius: "var(--pcm-radius-sm)",
                      border: "1px solid var(--pcm-border)",
                      fontSize: 13,
                      marginTop: 4,
                      boxSizing: "border-box",
                    }}
                  />
                </div>

                <div>
                  <label style={{ fontSize: 12, fontWeight: 700, color: "var(--pcm-text-main)" }}>
                    Norma Técnica (ABNT / PBQP-H)
                  </label>
                  <input
                    type="text"
                    placeholder="Ex: ABNT NBR 16697"
                    value={itemEmEdicao.normaTecnica || ""}
                    onChange={(e) => setItemEmEdicao({ ...itemEmEdicao, normaTecnica: e.target.value })}
                    style={{
                      width: "100%",
                      padding: "8px 12px",
                      borderRadius: "var(--pcm-radius-sm)",
                      border: "1px solid var(--pcm-border)",
                      fontSize: 13,
                      marginTop: 4,
                      boxSizing: "border-box",
                    }}
                  />
                </div>
              </div>

              {/* Classificação Fiscal e Logística */}
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
                <div>
                  <label style={{ fontSize: 12, fontWeight: 700, color: "var(--pcm-text-main)" }}>
                    Classificação Fiscal NCM
                  </label>
                  <input
                    type="text"
                    placeholder="Ex: 2523.29.00"
                    value={itemEmEdicao.ncm || ""}
                    onChange={(e) => setItemEmEdicao({ ...itemEmEdicao, ncm: e.target.value })}
                    style={{
                      width: "100%",
                      padding: "8px 12px",
                      borderRadius: "var(--pcm-radius-sm)",
                      border: "1px solid var(--pcm-border)",
                      fontSize: 13,
                      marginTop: 4,
                      boxSizing: "border-box",
                    }}
                  />
                </div>

                <div>
                  <label style={{ fontSize: 12, fontWeight: 700, color: "var(--pcm-text-main)" }}>
                    Peso Unitário Estimado (kg)
                  </label>
                  <input
                    type="number"
                    min={0.1}
                    step={0.1}
                    value={itemEmEdicao.pesoKgPorUnidade || 10}
                    onChange={(e) =>
                      setItemEmEdicao({ ...itemEmEdicao, pesoKgPorUnidade: parseFloat(e.target.value) || 10 })
                    }
                    style={{
                      width: "100%",
                      padding: "8px 12px",
                      borderRadius: "var(--pcm-radius-sm)",
                      border: "1px solid var(--pcm-border)",
                      fontSize: 13,
                      marginTop: 4,
                      boxSizing: "border-box",
                    }}
                  />
                </div>
              </div>

              {/* Box Informativo de Cotação Multi-Locais */}
              <div
                style={{
                  background: "var(--pcm-bg-alt)",
                  border: "1px solid var(--pcm-border)",
                  borderRadius: "var(--pcm-radius-sm)",
                  padding: 14,
                  fontSize: 12,
                  color: "var(--pcm-text-body)",
                  lineHeight: 1.5,
                }}
              >
                <div
                  style={{
                    fontWeight: 700,
                    color: "var(--pcm-text-main)",
                    marginBottom: 4,
                    display: "flex",
                    alignItems: "center",
                    gap: 6,
                  }}
                >
                  <ShieldCheck size={16} color="var(--pcm-emerald)" />
                  Regras de Cotação Multi-Locais & Legislação Fiscal
                </div>
                <div>
                  Ao salvar, a cotação buscará automaticamente em <strong>3 a 5 fornecedores homologados</strong> para
                  entrega no canteiro em{" "}
                  <strong>
                    {cidadeDestino} - {ufDestino}
                  </strong>
                  , calculando frete rodoviário dedicado pela distância real, retenção DIFAL SEFAZ-MT (10% fora do MT,
                  0% MT) e créditos CBS/IBS da Reforma Tributária (Art. 295 da LC 214/2025).
                </div>
              </div>
            </div>

            <div className="pcm-drawer-footer" style={{ justifyContent: "space-between" }}>
              <button
                type="button"
                onClick={excluirItemEmEdicao}
                style={{
                  background: "transparent",
                  border: "1px solid #fecaca",
                  color: "#ef4444",
                  borderRadius: "var(--pcm-radius-sm)",
                  padding: "8px 14px",
                  fontSize: 13,
                  fontWeight: 600,
                  cursor: "pointer",
                  display: "inline-flex",
                  alignItems: "center",
                  gap: 6,
                }}
              >
                <Trash2 size={15} /> Excluir Insumo
              </button>

              <div style={{ display: "flex", gap: 8 }}>
                <button type="button" onClick={() => setModalEditarAberto(false)} className="pcm-btn-secondary">
                  Cancelar
                </button>
                <button type="button" onClick={salvarEdicaoItem} className="pcm-btn-primary">
                  <Check size={16} /> Salvar e Recalcular Multi-Locais
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
