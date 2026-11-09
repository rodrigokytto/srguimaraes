import {
  Bot,
  Building2,
  CheckCircle2,
  ClipboardList,
  Clock,
  Package,
  PlusCircle,
  ShieldCheck,
  ShoppingCart,
  Sparkles,
  TrendingDown,
} from "lucide-react";
import { type FormEvent, useEffect, useState } from "react";
import { temPermissao, useAmbiente } from "../lib/ambiente";
import { api, mensagemErro } from "../lib/api";
import "./comprador-inteligente.css";

type Pedido = Awaited<ReturnType<typeof api.construtora.compras.pedidos.query>>[number];
type Requisicao = Awaited<ReturnType<typeof api.construtora.compras.requisicoes.query>>[number];
type Fornecedor = Awaited<ReturnType<typeof api.construtora.compras.fornecedoresHomologados.query>>[number];
type ResultadoCotacao = Awaited<ReturnType<typeof api.construtora.compras.cotacaoAutonoma.mutate>>;

const centavosParaReais = (c: number) => (c / 100).toLocaleString("pt-BR", { style: "currency", currency: "BRL" });

export default function CompradorInteligenteNossaCasa() {
  const ambiente = useAmbiente();
  const podeComprar = temPermissao(ambiente, "construtora.orcar");

  const [abaAtiva, setAbaAtiva] = useState<"mesa" | "requisicoes" | "cotacao" | "pedidos" | "fornecedores">("mesa");
  const [pedidos, setPedidos] = useState<Pedido[]>([]);
  const [requisicoes, setRequisicoes] = useState<Requisicao[]>([]);
  const [fornecedores, setFornecedores] = useState<Fornecedor[]>([]);
  const [carregandoDados, setCarregandoDados] = useState(true);

  // Estado para Nova Requisição de Compra
  const [mostrarFormRequisicao, setMostrarFormRequisicao] = useState(false);
  const [reqObraNome, setReqObraNome] = useState("Residencial Tarumã - Casa 12");
  const [reqSolicitante, setReqSolicitante] = useState("Mestre Sebastião Morais");
  const [reqCargo, setReqCargo] = useState("Mestre de Obras");
  const [reqPrioridade, setReqPrioridade] = useState<"baixa" | "normal" | "urgente" | "parada_obra">("urgente");
  const [reqDataNecessidade, setReqDataNecessidade] = useState(() => {
    const d = new Date(Date.now() + 4 * 86400000);
    return d.toISOString().slice(0, 10);
  });
  const [reqItemDescricao, setReqItemDescricao] = useState("Cimento CP II 50kg Votoran");
  const [reqItemQtd, setReqItemQtd] = useState(60);
  const [reqItemUnidade, setReqItemUnidade] = useState<
    "saco" | "barra" | "un" | "kg" | "m" | "m2" | "m3" | "l" | "rolo" | "lata"
  >("saco");
  const [reqPrecoAlvo, setReqPrecoAlvo] = useState(41);
  const [reqJustificativa, setReqJustificativa] = useState("Concretagem da laje programada para o fim de semana.");
  const [criandoRequisicao, setCriandoRequisicao] = useState(false);

  // Estado da Cotação Autônoma Direta
  const [obraNome, setObraNome] = useState("Residencial Tarumã - Casa 12");
  const [cepDestino, setCepDestino] = useState("78300000"); // Tangará da Serra - MT
  const [itemTermo, setItemTermo] = useState("Cimento CP II 50kg Votoran");
  const [quantidade, setQuantidade] = useState(50);
  const [unidade, setUnidade] = useState<"saco" | "barra" | "un" | "kg" | "m" | "m2" | "m3" | "l" | "rolo" | "lata">(
    "saco",
  );
  const [limiteAlcada, setLimiteAlcada] = useState(5000); // R$ 5.000,00
  const [criterioPrioridade, setCriterioPrioridade] = useState<"tco" | "prazo" | "reputacao" | "score_global">("tco");

  const [cotando, setCotando] = useState(false);
  const [comprandoReqId, setComprandoReqId] = useState<string | null>(null);
  const [resultadoCotacao, setResultadoCotacao] = useState<ResultadoCotacao | null>(null);
  const [mensagemSucesso, setMensagemSucesso] = useState("");
  const [erro, setErro] = useState("");
  const [demonstracaoDisponivel, setDemonstracaoDisponivel] = useState(false);

  const carregarTudo = async () => {
    try {
      setCarregandoDados(true);
      const [ped, req, forn] = await Promise.all([
        api.construtora.compras.pedidos.query(),
        api.construtora.compras.requisicoes.query(),
        api.construtora.compras.fornecedoresHomologados.query(),
      ]);
      setDemonstracaoDisponivel(true);
      setPedidos(ped);
      setRequisicoes(req);
      setFornecedores(forn);
    } catch (e) {
      setErro(mensagemErro(e));
    } finally {
      setCarregandoDados(false);
    }
  };

  // biome-ignore lint/correctness/useExhaustiveDependencies: carga inicial única
  useEffect(() => {
    void carregarTudo();
  }, []);

  // Criar Requisição de Compra no Canteiro
  async function handleCriarRequisicao(e: FormEvent) {
    e.preventDefault();
    setCriandoRequisicao(true);
    setErro("");
    setMensagemSucesso("");

    try {
      const nova = await api.construtora.compras.criarRequisicao.mutate({
        obraId: reqObraNome.toLowerCase().replace(/\s+/g, "-"),
        obraNome: reqObraNome,
        cepDestino: "78300000",
        solicitanteNome: reqSolicitante,
        solicitanteCargo: reqCargo,
        prioridade: reqPrioridade,
        dataNecessidadeCanteiro: reqDataNecessidade,
        itens: [
          {
            descricao: reqItemDescricao,
            quantidade: reqItemQtd,
            unidade: reqItemUnidade,
            precoAlvoUnitarioCentavos: Math.round(reqPrecoAlvo * 100),
            categoria: "Estrutural",
          },
        ],
        justificativa: reqJustificativa,
      });

      setMensagemSucesso(`Requisição ${nova.numero} aberta com sucesso pelo canteiro!`);
      setMostrarFormRequisicao(false);
      await carregarTudo();
    } catch (err) {
      setErro(mensagemErro(err));
    } finally {
      setCriandoRequisicao(false);
    }
  }

  // Comprar Autonomamente a partir de uma Requisição de Compra
  async function handleComprarRequisicao(reqId: string) {
    setComprandoReqId(reqId);
    setErro("");
    setMensagemSucesso("");

    try {
      const res = await api.construtora.compras.comprarAutonomoRequisicao.mutate({
        requisicaoId: reqId,
        limiteAlcadaCentavos: Math.round(limiteAlcada * 100),
      });

      setResultadoCotacao(res);
      setMensagemSucesso(
        `Simulação concluída. Pedido de exemplo ${res.pedidoCriado.numero} gerado para ${res.pedidoCriado.fornecedorNome}.`,
      );
      setAbaAtiva("cotacao");
      await carregarTudo();
    } catch (err) {
      setErro(mensagemErro(err));
    } finally {
      setComprandoReqId(null);
    }
  }

  // Executar Cotação Direta no formulário
  async function executarCotacao(e: FormEvent) {
    e.preventDefault();
    setCotando(true);
    setErro("");
    setMensagemSucesso("");

    try {
      const res = await api.construtora.compras.cotacaoAutonoma.mutate({
        obraId: obraNome.toLowerCase().replace(/\s+/g, "-"),
        obraNome,
        cepDestino,
        limiteAlcadaAutoAprovacaoCentavos: Math.round(limiteAlcada * 100),
        itens: [
          {
            termo: itemTermo,
            quantidade,
            unidade,
            categoria: "Estrutural",
          },
        ],
        priorizar: criterioPrioridade,
      });

      setResultadoCotacao(res);
      setMensagemSucesso(`Simulação concluída. Pedido de exemplo ${res.pedidoCriado.numero} gerado automaticamente.`);
      await carregarTudo();
    } catch (err) {
      setErro(mensagemErro(err));
    } finally {
      setCotando(false);
    }
  }

  async function atualizarStatus(id: string, novoStatus: Pedido["status"]) {
    try {
      await api.construtora.compras.atualizarStatusPedido.mutate({
        id,
        status: novoStatus,
      });
      await carregarTudo();
    } catch (e) {
      setErro(mensagemErro(e));
    }
  }

  const [trocandoOpcaoId, setTrocandoOpcaoId] = useState<string | null>(null);

  async function trocarOpcaoFornecedor(pedidoId: string, nomeFornecedor: string) {
    try {
      setTrocandoOpcaoId(pedidoId);
      const res = await api.construtora.compras.trocarOpcaoPedido.mutate({
        id: pedidoId,
        nomeFornecedor,
      });
      if (res) {
        setMensagemSucesso(
          `Opção simulada alterada para ${nomeFornecedor}! Novo prazo de entrega: ${res.prazoEntregaDias} dia(s).`,
        );
        await carregarTudo();
      }
    } catch (e) {
      setErro(mensagemErro(e));
    } finally {
      setTrocandoOpcaoId(null);
    }
  }

  const totalGastoCentavos = pedidos.reduce((acc, p) => acc + p.valorTotalCentavos, 0);
  const pedidosEntregues = pedidos.filter((p) => p.status === "entregue_obra").length;
  const requisicoesAbertas = requisicoes.filter((r) => r.status === "aberta" || r.status === "em_cotacao").length;

  if (!demonstracaoDisponivel) {
    return (
      <section>
        <h1>Comprador Inteligente Nossa Casa</h1>
        {erro ? <p role="alert">{erro}</p> : <p role="status">Conferindo disponibilidade…</p>}
      </section>
    );
  }

  return (
    <div className="ci-container">
      <p role="status">Demonstração de compras e requisições com dados fictícios. Os registros ficam em memória.</p>
      {/* Topo Executivo */}
      <div className="ci-header">
        <div className="ci-titulo-bloco">
          <h1>
            <Bot size={28} color="#0080a9" />
            Comprador Inteligente Nossa Casa
          </h1>
          <p>Simule requisições de canteiro, custo com frete para Tangará da Serra e avaliação de fornecedores.</p>
        </div>
        <div className="ci-status-badge">
          <Sparkles size={16} />
          <span>Simulador de compras</span>
        </div>
      </div>

      {erro && (
        <div
          style={{
            padding: "12px 16px",
            background: "#fef2f2",
            color: "#991b1b",
            borderRadius: 8,
            fontSize: 13,
            border: "1px solid #fecaca",
          }}
        >
          {erro}
        </div>
      )}

      {mensagemSucesso && (
        <div
          style={{
            padding: "12px 16px",
            background: "#f0fdf4",
            color: "#166534",
            borderRadius: 8,
            fontSize: 13,
            border: "1px solid #bbf7d0",
            display: "flex",
            alignItems: "center",
            gap: 8,
          }}
        >
          <CheckCircle2 size={16} />
          {mensagemSucesso}
        </div>
      )}

      {/* Métricas Principais */}
      <div className="ci-metricas-grid">
        <div className="ci-metrica-card">
          <span className="ci-metrica-label">Exemplo de economia (TCO)</span>
          <span className="ci-metrica-valor">R$ 18.420,00</span>
          <span className="ci-metrica-sub">
            <TrendingDown size={14} style={{ display: "inline", marginRight: 4 }} />
            14.2% abaixo da tabela local
          </span>
        </div>
        <div className="ci-metrica-card">
          <span className="ci-metrica-label">Requisições de Canteiro</span>
          <span className="ci-metrica-valor">{requisicoesAbertas} abertas</span>
          <span className="ci-metrica-sub">{requisicoes.length} cadastradas</span>
        </div>
        <div className="ci-metrica-card">
          <span className="ci-metrica-label">Pedidos de exemplo</span>
          <span className="ci-metrica-valor">{pedidos.length}</span>
          <span className="ci-metrica-sub">{centavosParaReais(totalGastoCentavos)} simulados</span>
        </div>
        <div className="ci-metrica-card">
          <span className="ci-metrica-label">Entregas no Canteiro (TGA)</span>
          <span className="ci-metrica-valor">
            {pedidosEntregues} / {pedidos.length}
          </span>
          <span className="ci-metrica-sub">Prazo de exemplo: 2,8 dias úteis</span>
        </div>
      </div>

      {/* Abas de Navegação */}
      <div className="ci-abas">
        <button
          type="button"
          className={`ci-aba-btn ${abaAtiva === "mesa" ? "ativa" : ""}`}
          onClick={() => setAbaAtiva("mesa")}
        >
          <ShoppingCart size={16} />
          Mesa de Operações
        </button>
        <button
          type="button"
          className={`ci-aba-btn ${abaAtiva === "requisicoes" ? "ativa" : ""}`}
          onClick={() => setAbaAtiva("requisicoes")}
        >
          <ClipboardList size={16} />
          Requisições de Compra ({requisicoes.length})
        </button>
        <button
          type="button"
          className={`ci-aba-btn ${abaAtiva === "cotacao" ? "ativa" : ""}`}
          onClick={() => setAbaAtiva("cotacao")}
        >
          <Sparkles size={16} />
          Cotação Autônoma Multi-Canal
        </button>
        <button
          type="button"
          className={`ci-aba-btn ${abaAtiva === "pedidos" ? "ativa" : ""}`}
          onClick={() => setAbaAtiva("pedidos")}
        >
          <Package size={16} />
          Pedidos de Compra ({pedidos.length})
        </button>
        <button
          type="button"
          className={`ci-aba-btn ${abaAtiva === "fornecedores" ? "ativa" : ""}`}
          onClick={() => setAbaAtiva("fornecedores")}
        >
          <ShieldCheck size={16} />
          Score & Homologação de Fornecedores ({fornecedores.length})
        </button>
      </div>

      {/* Aba 1: Mesa de Operações */}
      {abaAtiva === "mesa" && (
        <div className="ci-painel-bloco">
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 16 }}>
            <div>
              <h2 style={{ fontSize: 18, margin: "0 0 6px 0", color: "#0f172a" }}>
                Demandas Pendentes de Obras em Tangará da Serra
              </h2>
              <p style={{ fontSize: 13, color: "#64748b", margin: 0 }}>
                A IA cruza os cronogramas das obras com os estoques locais para disparar compras antecipadas.
              </p>
            </div>
            <button
              type="button"
              className="ci-btn-secundario"
              onClick={() => {
                setAbaAtiva("requisicoes");
                setMostrarFormRequisicao(true);
              }}
            >
              <PlusCircle size={16} />+ Abrir Nova Requisição
            </button>
          </div>

          <div className="ci-tabela-rolagem">
            <table className="ci-resultado-tabela">
              <thead>
                <tr>
                  <th>Obra / Canteiro</th>
                  <th>Insumo Necessário</th>
                  <th>Qtd Planejada</th>
                  <th>Preço Alvo Unit.</th>
                  <th>Status da Demanda</th>
                  <th>Ação Rápida com IA</th>
                </tr>
              </thead>
              <tbody>
                <tr>
                  <td>
                    <strong>Residencial Tarumã - Casa 12</strong>
                  </td>
                  <td>Cimento CP II 50kg Votoran</td>
                  <td>60 sacos</td>
                  <td>R$ 41,00</td>
                  <td>
                    <span style={{ color: "#d97706", fontWeight: 600 }}>Cotação Recomendada</span>
                  </td>
                  <td>
                    <button
                      type="button"
                      className="ci-btn-principal"
                      style={{ padding: "6px 12px", fontSize: 12 }}
                      onClick={() => {
                        setItemTermo("Cimento CP II 50kg Votoran");
                        setQuantidade(60);
                        setUnidade("saco");
                        setObraNome("Residencial Tarumã - Casa 12");
                        setAbaAtiva("cotacao");
                      }}
                    >
                      Cotar com IA
                    </button>
                  </td>
                </tr>
                <tr>
                  <td>
                    <strong>Jardim São Paulo - Lote 08</strong>
                  </td>
                  <td>Aço CA-50 10mm Barra 12m</td>
                  <td>45 barras</td>
                  <td>R$ 58,00</td>
                  <td>
                    <span style={{ color: "#0284c7", fontWeight: 600 }}>Aguardando Próxima Etapa</span>
                  </td>
                  <td>
                    <button
                      type="button"
                      className="ci-btn-principal"
                      style={{ padding: "6px 12px", fontSize: 12, background: "#475569" }}
                      onClick={() => {
                        setItemTermo("Aço CA-50 10mm Barra 12m");
                        setQuantidade(45);
                        setUnidade("barra");
                        setObraNome("Jardim São Paulo - Lote 08");
                        setAbaAtiva("cotacao");
                      }}
                    >
                      Cotar com IA
                    </button>
                  </td>
                </tr>
                <tr>
                  <td>
                    <strong>Residencial Manacá - Casa 03</strong>
                  </td>
                  <td>Porcelanato 84x84 Esmaltado Retificado</td>
                  <td>120 m²</td>
                  <td>R$ 72,00</td>
                  <td>
                    <span style={{ color: "#16a34a", fontWeight: 600 }}>Lote em Cotação</span>
                  </td>
                  <td>
                    <button
                      type="button"
                      className="ci-btn-principal"
                      style={{ padding: "6px 12px", fontSize: 12, background: "#0080a9" }}
                      onClick={() => {
                        setItemTermo("Porcelanato 84x84 Retificado");
                        setQuantidade(120);
                        setUnidade("m2");
                        setObraNome("Residencial Manacá - Casa 03");
                        setAbaAtiva("cotacao");
                      }}
                    >
                      Comparar Preços
                    </button>
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Aba 2: Requisições de Compra */}
      {abaAtiva === "requisicoes" && (
        <div className="ci-painel-bloco">
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 20 }}>
            <div>
              <h2 style={{ fontSize: 18, margin: 0, color: "#0f172a" }}>Requisições de Compra do Canteiro</h2>
              <p style={{ fontSize: 13, color: "#64748b", margin: "4px 0 0 0" }}>
                Demandas abertas pelos mestres de obras e engenheiros residentes com disparo autônomo imediato.
              </p>
            </div>
            <button
              type="button"
              className="ci-btn-principal"
              style={{ padding: "8px 16px", fontSize: 13 }}
              onClick={() => setMostrarFormRequisicao(!mostrarFormRequisicao)}
            >
              <PlusCircle size={16} />
              {mostrarFormRequisicao ? "Fechar Formulário" : "+ Nova Requisição"}
            </button>
          </div>

          {/* Formulário de Abertura de Requisição */}
          {mostrarFormRequisicao && (
            <form
              onSubmit={handleCriarRequisicao}
              className="ci-form-cotacao"
              style={{
                background: "#f8fafc",
                border: "1px solid #cbd5e1",
                borderRadius: 10,
                padding: 20,
                marginBottom: 24,
              }}
            >
              <h3
                style={{
                  fontSize: 15,
                  margin: "0 0 14px 0",
                  color: "#0f172a",
                  display: "flex",
                  alignItems: "center",
                  gap: 8,
                }}
              >
                <Building2 size={18} color="#0080a9" />
                Dados da Nova Requisição de Canteiro
              </h3>

              <div className="ci-grid-campos">
                <label className="ci-campo">
                  <span>Obra / Canteiro</span>
                  <input
                    type="text"
                    value={reqObraNome}
                    onChange={(e) => setReqObraNome(e.target.value)}
                    placeholder="Ex: Residencial Tarumã - Casa 12"
                    required
                  />
                </label>
                <label className="ci-campo">
                  <span>Nome do Solicitante</span>
                  <input
                    type="text"
                    value={reqSolicitante}
                    onChange={(e) => setReqSolicitante(e.target.value)}
                    placeholder="Ex: Sebastião Morais"
                    required
                  />
                </label>
                <label className="ci-campo">
                  <span>Cargo / Função</span>
                  <input
                    type="text"
                    value={reqCargo}
                    onChange={(e) => setReqCargo(e.target.value)}
                    placeholder="Ex: Mestre de Obras / Engenheiro"
                    required
                  />
                </label>
                <label className="ci-campo">
                  <span>Grau de Prioridade</span>
                  <select
                    value={reqPrioridade}
                    onChange={(e) => setReqPrioridade(e.target.value as typeof reqPrioridade)}
                  >
                    <option value="normal">Normal (Planejamento regular)</option>
                    <option value="urgente">Urgente (Próxima etapa)</option>
                    <option value="parada_obra">Parada de Obra (Imediato)</option>
                    <option value="baixa">Baixa (Estoque de segurança)</option>
                  </select>
                </label>
                <label className="ci-campo">
                  <span>Data Necessária no Canteiro</span>
                  <input
                    type="date"
                    value={reqDataNecessidade}
                    onChange={(e) => setReqDataNecessidade(e.target.value)}
                    required
                  />
                </label>
                <label className="ci-campo">
                  <span>Descrição do Insumo</span>
                  <input
                    type="text"
                    value={reqItemDescricao}
                    onChange={(e) => setReqItemDescricao(e.target.value)}
                    placeholder="Ex: Cimento CP II 50kg Votoran"
                    required
                  />
                </label>
                <label className="ci-campo">
                  <span>Quantidade Necessária</span>
                  <input
                    type="number"
                    min="1"
                    value={reqItemQtd}
                    onChange={(e) => setReqItemQtd(Number(e.target.value))}
                    required
                  />
                </label>
                <label className="ci-campo">
                  <span>Unidade de Medida</span>
                  <select
                    value={reqItemUnidade}
                    onChange={(e) => setReqItemUnidade(e.target.value as typeof reqItemUnidade)}
                  >
                    <option value="saco">Saco</option>
                    <option value="barra">Barra</option>
                    <option value="un">Unidade</option>
                    <option value="kg">Quilo (kg)</option>
                    <option value="m">Metro (m)</option>
                    <option value="m2">Metro Quadrado (m²)</option>
                    <option value="m3">Metro Cúbico (m³)</option>
                    <option value="l">Litro (L)</option>
                    <option value="rolo">Rolo</option>
                    <option value="lata">Lata / Galão</option>
                  </select>
                </label>
                <label className="ci-campo">
                  <span>Preço Alvo Unitário Estimado (R$)</span>
                  <input type="number" value={reqPrecoAlvo} onChange={(e) => setReqPrecoAlvo(Number(e.target.value))} />
                </label>
              </div>

              <label className="ci-campo" style={{ marginTop: 8 }}>
                <span>Justificativa Técnica de Uso na Obra</span>
                <textarea
                  rows={2}
                  value={reqJustificativa}
                  onChange={(e) => setReqJustificativa(e.target.value)}
                  placeholder="Explique o destino deste material no canteiro"
                />
              </label>

              <div style={{ display: "flex", justifyContent: "flex-end", gap: 10, marginTop: 8 }}>
                <button type="button" className="ci-btn-secundario" onClick={() => setMostrarFormRequisicao(false)}>
                  Cancelar
                </button>
                <button type="submit" disabled={criandoRequisicao || !podeComprar} className="ci-btn-principal">
                  <CheckCircle2 size={16} />
                  {criandoRequisicao ? "Registrando..." : "Confirmar e Registrar Requisição"}
                </button>
              </div>
            </form>
          )}

          {/* Listagem das Requisições */}
          <div className="ci-tabela-rolagem">
            <table className="ci-resultado-tabela">
              <thead>
                <tr>
                  <th>Nº Requisição</th>
                  <th>Obra / Canteiro</th>
                  <th>Solicitante</th>
                  <th>Prioridade</th>
                  <th>Itens Requisitados</th>
                  <th>Data Limite</th>
                  <th>Status</th>
                  <th>Ação Autônoma</th>
                </tr>
              </thead>
              <tbody>
                {requisicoes.map((r) => (
                  <tr key={r.id}>
                    <td>
                      <strong style={{ color: "#0080a9", fontFamily: "monospace" }}>{r.numero}</strong>
                    </td>
                    <td>{r.obraNome}</td>
                    <td>
                      <span style={{ fontSize: 13, color: "#334155" }}>{r.solicitanteNome}</span>
                      <span style={{ display: "block", fontSize: 11, color: "#94a3b8" }}>{r.solicitanteCargo}</span>
                    </td>
                    <td>
                      <span className={`ci-prioridade-tag ci-prioridade-${r.prioridade}`}>
                        {r.prioridade.replace("_", " ")}
                      </span>
                    </td>
                    <td>
                      {r.itens.map((it) => (
                        <div key={it.id}>
                          <strong>
                            {it.quantidade} {it.unidade}
                          </strong>{" "}
                          de {it.descricao}
                        </div>
                      ))}
                    </td>
                    <td>
                      <span style={{ display: "flex", alignItems: "center", gap: 4, fontSize: 12 }}>
                        <Clock size={12} color="#64748b" />
                        {r.dataNecessidadeCanteiro}
                      </span>
                    </td>
                    <td>
                      <span className={`ci-pedido-status ci-status-${r.status}`}>{r.status.replace("_", " ")}</span>
                      {r.pedidoCompraNumero && (
                        <span
                          style={{
                            display: "block",
                            fontSize: 11,
                            color: "#0080a9",
                            fontFamily: "monospace",
                            marginTop: 2,
                          }}
                        >
                          {r.pedidoCompraNumero}
                        </span>
                      )}
                    </td>
                    <td>
                      {r.status === "aberta" && (
                        <button
                          type="button"
                          disabled={comprandoReqId === r.id || !podeComprar}
                          className="ci-btn-principal"
                          style={{ padding: "6px 12px", fontSize: 12 }}
                          onClick={() => handleComprarRequisicao(r.id)}
                        >
                          <Sparkles size={14} />
                          {comprandoReqId === r.id ? "Simulando…" : "Simular cotação e pedido"}
                        </button>
                      )}
                      {r.status === "convertida_pedido" && (
                        <span style={{ fontSize: 12, color: "#047857", fontWeight: 600 }}>✓ Atendido em Pedido</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Aba 3: Disparar Cotação Autônoma Multi-Canal */}
      {abaAtiva === "cotacao" && (
        <div className="ci-painel-bloco">
          <h2 style={{ fontSize: 18, margin: "0 0 8px 0", color: "#0f172a" }}>
            Cotação Autônoma Multi-Marketplace com Validação de Score de Fornecedores
          </h2>
          <p style={{ fontSize: 13, color: "#64748b", margin: "0 0 20px 0" }}>
            A IA busca simultaneamente no Mercado Livre, Hiperliga, Telhanorte, Magalu e distribuidores locais do MT,
            estimando o custo com frete simulado para Tangará da Serra e a pontuação de risco do fornecedor.
          </p>

          <form onSubmit={executarCotacao} className="ci-form-cotacao">
            <div className="ci-grid-campos">
              <label className="ci-campo">
                <span>Obra de Destino</span>
                <input
                  type="text"
                  value={obraNome}
                  onChange={(e) => setObraNome(e.target.value)}
                  placeholder="Nome da Obra / Lote"
                  required
                />
              </label>
              <label className="ci-campo">
                <span>CEP da Obra (Tangará da Serra e Região)</span>
                <input
                  type="text"
                  value={cepDestino}
                  onChange={(e) => setCepDestino(e.target.value.replace(/\D/g, "").slice(0, 8))}
                  placeholder="78300000"
                  required
                />
              </label>
              <label className="ci-campo">
                <span>Descrição do Insumo / Material</span>
                <input
                  type="text"
                  value={itemTermo}
                  onChange={(e) => setItemTermo(e.target.value)}
                  placeholder="Ex: Cimento CP-II 50kg, Barra de Ferro CA-50"
                  required
                />
              </label>
              <label className="ci-campo">
                <span>Quantidade</span>
                <input
                  type="number"
                  min="1"
                  value={quantidade}
                  onChange={(e) => setQuantidade(Number(e.target.value))}
                  required
                />
              </label>
              <label className="ci-campo">
                <span>Unidade de Medida</span>
                <select value={unidade} onChange={(e) => setUnidade(e.target.value as typeof unidade)}>
                  <option value="saco">Saco</option>
                  <option value="barra">Barra</option>
                  <option value="un">Unidade</option>
                  <option value="kg">Quilo (kg)</option>
                  <option value="m">Metro (m)</option>
                  <option value="m2">Metro Quadrado (m²)</option>
                  <option value="m3">Metro Cúbico (m³)</option>
                  <option value="l">Litro (L)</option>
                  <option value="rolo">Rolo</option>
                  <option value="lata">Lata / Galão</option>
                </select>
              </label>
              <label className="ci-campo">
                <span>Critério de Decisão da IA</span>
                <select
                  value={criterioPrioridade}
                  onChange={(e) => setCriterioPrioridade(e.target.value as typeof criterioPrioridade)}
                >
                  <option value="tco">Menor TCO (Preço + Frete Real TGA)</option>
                  <option value="score_global">Melhor Score Global de Fornecedor</option>
                  <option value="prazo">Menor Prazo de Entrega (Urgência)</option>
                </select>
              </label>
              <label className="ci-campo">
                <span>Limite Alçada Auto-Aprovação (R$)</span>
                <input
                  type="number"
                  value={limiteAlcada}
                  onChange={(e) => setLimiteAlcada(Number(e.target.value))}
                  placeholder="5000"
                />
              </label>
            </div>

            <div>
              <button type="submit" disabled={cotando || !podeComprar} className="ci-btn-principal">
                <Sparkles size={18} />
                {cotando ? "Cotando em 5 Marketplaces com IA..." : "Executar Cotação & Emitir Pedido com IA"}
              </button>
            </div>
          </form>

          {/* Resultado da Cotação com Score de Fornecedores */}
          {resultadoCotacao && (
            <div style={{ marginTop: 28, paddingTop: 24, borderTop: "1px solid #e2e8f0" }}>
              <div
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                  flexWrap: "wrap",
                  gap: 10,
                }}
              >
                <div>
                  <h3 style={{ fontSize: 16, color: "#0f172a", margin: 0 }}>
                    Resultado da Equalização Multi-Canal (TCO Tangará da Serra)
                  </h3>
                  <span style={{ fontSize: 12, color: "#64748b" }}>
                    Fornecedor eleito avaliado com Score Global {resultadoCotacao.scoreFornecedorPrincipal?.scoreGlobal}
                    /100 [{resultadoCotacao.scoreFornecedorPrincipal?.classificacaoRisco.toUpperCase()}]
                  </span>
                </div>
                <span style={{ fontSize: 14, color: "#16a34a", fontWeight: 700 }}>
                  Economia de {centavosParaReais(resultadoCotacao.economiaTotalCentavos)} identificada!
                </span>
              </div>

              {resultadoCotacao.itens.map((it) => (
                <div key={`${it.termo}-${it.categoria}`} style={{ marginTop: 16 }}>
                  <p style={{ fontSize: 14, fontWeight: 600, color: "#334155" }}>
                    Insumo: {it.termo} — {it.quantidade} {it.unidade}(s)
                  </p>

                  <div className="ci-tabela-rolagem">
                    <table className="ci-resultado-tabela">
                      <thead>
                        <tr>
                          <th>Canal / Fornecedor</th>
                          <th>Score Risco (IA)</th>
                          <th>Preço Unit.</th>
                          <th>Frete Unit. (TGA)</th>
                          <th>TCO Unit.</th>
                          <th>Total do Lote</th>
                          <th>Prazo SLA</th>
                          <th>Status Escolha</th>
                        </tr>
                      </thead>
                      <tbody>
                        {it.todasOpcoes.map((op) => {
                          const isMelhor = op.canal === it.melhorOpcao.canal;
                          const s = op.scoreFornecedor;
                          return (
                            <tr
                              key={`${op.canal}-${op.nomeFornecedor}`}
                              style={{ background: isMelhor ? "#f0fdfa" : "transparent" }}
                            >
                              <td>
                                <span
                                  className={`ci-badge-canal ci-badge-${op.canal === "mercadolivre" ? "ml" : op.canal === "telhanorte" ? "telha" : op.canal === "hiperliga" ? "hiper" : "local"}`}
                                >
                                  {op.canal.toUpperCase()}
                                </span>{" "}
                                <strong>{op.nomeFornecedor}</strong>
                                <span style={{ display: "block", fontSize: 11, color: "#64748b" }}>{op.reputacao}</span>
                              </td>
                              <td>
                                <span className={`ci-score-tag ci-score-${s?.classificacaoRisco || "bom"}`}>
                                  {s?.scoreGlobal ?? 85}/100{" "}
                                  {s?.classificacaoRisco ? `(${s.classificacaoRisco.toUpperCase()})` : ""}
                                </span>
                              </td>
                              <td>{centavosParaReais(op.precoUnitarioCentavos)}</td>
                              <td>{op.freteItemCentavos === 0 ? "Grátis" : centavosParaReais(op.freteItemCentavos)}</td>
                              <td>
                                <strong>{centavosParaReais(op.tcoUnitarioCentavos)}</strong>
                              </td>
                              <td>
                                <strong>{centavosParaReais(op.totalLoteCentavos)}</strong>
                              </td>
                              <td>{op.prazoDias} dia(s) úteis</td>
                              <td>
                                {isMelhor ? (
                                  <span
                                    style={{
                                      background: "#ccfbf1",
                                      color: "#0f766e",
                                      padding: "3px 8px",
                                      borderRadius: 6,
                                      fontWeight: 700,
                                      fontSize: 11,
                                    }}
                                  >
                                    ✓ MELHOR TCO (IA)
                                  </span>
                                ) : (
                                  <span style={{ color: "#94a3b8", fontSize: 12 }}>Alternativa</span>
                                )}
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                </div>
              ))}

              {/* Parecer Técnico da IA com Recomendações */}
              <div className="ci-parecer-ia">
                <div className="ci-parecer-ia-topo">
                  <Sparkles size={18} />
                  <span>Parecer Técnico do Comprador Inteligente</span>
                </div>
                <p>{resultadoCotacao.parecerIa}</p>
                <ul style={{ margin: "6px 0 0 16px", padding: 0, fontSize: 13, color: "#134e4a" }}>
                  {resultadoCotacao.recomendacoes.map((rec) => (
                    <li key={rec}>{rec}</li>
                  ))}
                </ul>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Aba 4: Pedidos de Compra */}
      {abaAtiva === "pedidos" && (
        <div className="ci-painel-bloco">
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 16 }}>
            <div>
              <h2 style={{ fontSize: 18, margin: 0, color: "#0f172a" }}>Pedidos de Compra Emitidos</h2>
              <p style={{ fontSize: 13, color: "#64748b", margin: "4px 0 0 0" }}>
                Histórico auditável de ordens de fornecimento geradas para as obras da Casa Nova.
              </p>
            </div>
            <button
              type="button"
              className="ci-btn-principal"
              style={{ padding: "8px 16px", fontSize: 13 }}
              onClick={carregarTudo}
            >
              Atualizar Pedidos
            </button>
          </div>

          {carregandoDados ? (
            <p style={{ color: "#64748b" }}>Carregando pedidos...</p>
          ) : pedidos.length === 0 ? (
            <p style={{ color: "#64748b" }}>Nenhum pedido de compra registrado até o momento.</p>
          ) : (
            <div className="ci-pedidos-grid">
              {pedidos.map((p) => (
                <div key={p.id} className="ci-pedido-card">
                  <div className="ci-pedido-header">
                    <div>
                      <span className="ci-pedido-numero">{p.numero}</span>
                      <span style={{ margin: "0 8px", color: "#94a3b8" }}>•</span>
                      <strong style={{ fontSize: 14, color: "#1e293b" }}>{p.obraNome}</strong>
                    </div>
                    <span className={`ci-pedido-status ci-status-${p.status}`}>{p.status.replace("_", " ")}</span>
                  </div>

                  <div className="ci-pedido-detalhes">
                    <div>
                      <span style={{ color: "#94a3b8", display: "block" }}>Fornecedor:</span>
                      <strong>{p.fornecedorNome}</strong> ({p.fornecedorTipo})
                    </div>
                    <div>
                      <span style={{ color: "#94a3b8", display: "block" }}>Valor Total:</span>
                      <strong style={{ color: "#0f172a", fontSize: 15 }}>
                        {centavosParaReais(p.valorTotalCentavos)}
                      </strong>
                      <span style={{ fontSize: 11, color: "#64748b" }}>
                        {" "}
                        (Frete: {centavosParaReais(p.valorFreteCentavos)})
                      </span>
                    </div>
                    <div>
                      <span style={{ color: "#94a3b8", display: "block" }}>Previsão de Entrega:</span>
                      <strong>{p.dataPrevisaoEntrega}</strong> ({p.prazoEntregaDias} dias)
                    </div>
                    <div>
                      <span style={{ color: "#94a3b8", display: "block" }}>Alçada de Aprovação:</span>
                      <span style={{ color: "#047857", fontWeight: 600 }}>
                        {p.alcada.aprovadoAutomaticamente ? "✓ Aprovação simulada" : "Pendente Diretoria"}
                      </span>
                    </div>
                  </div>

                  <div className="ci-pedido-itens">
                    <strong>Itens do Pedido:</strong>{" "}
                    {p.itens.map((it) => `${it.quantidade}x ${it.descricao}`).join(" | ")}
                  </div>

                  {/* Opções de compras avaliadas pela IA */}
                  {p.opcoesCotadas && p.opcoesCotadas.length > 0 && (
                    <div className="ci-pedido-opcoes-bloco">
                      <div className="ci-pedido-opcoes-header">
                        <span className="ci-pedido-opcoes-titulo">
                          <Clock size={14} color="#0080a9" />
                          Opções de Compras & Prazos de Entrega Avaliados pela IA ({p.opcoesCotadas.length} canais)
                        </span>
                        <span style={{ fontSize: 11, color: "#64748b" }}>
                          Simulação de frete para Tangará da Serra (CEP {p.cepDestino})
                        </span>
                      </div>
                      <div className="ci-opcoes-grid">
                        {p.opcoesCotadas.map((op) => {
                          const badgeTipo =
                            op.canal === "mercadolivre"
                              ? "ml"
                              : op.canal === "telhanorte"
                                ? "telha"
                                : op.canal === "hiperliga"
                                  ? "hiper"
                                  : "local";
                          return (
                            <div
                              key={`${op.canal}-${op.nomeFornecedor}`}
                              className={`ci-opcao-card ${op.eleito ? "ci-opcao-eleita" : ""}`}
                            >
                              <div className="ci-opcao-topo">
                                <span className={`ci-badge-canal ci-badge-${badgeTipo}`}>{op.canal.toUpperCase()}</span>
                                {op.eleito ? (
                                  <span className="ci-tag-eleito">✓ Eleito (TCO)</span>
                                ) : op.prazoDias < p.prazoEntregaDias ? (
                                  <span className="ci-tag-rapido">
                                    ⚡ {p.prazoEntregaDias - op.prazoDias}d mais rápido
                                  </span>
                                ) : (
                                  <span className="ci-tag-alternativa">Alternativa</span>
                                )}
                              </div>
                              <div className="ci-opcao-fornecedor">{op.nomeFornecedor}</div>
                              <div className="ci-opcao-metricas">
                                <div>
                                  <span className="ci-sublabel">Prazo de Entrega:</span>
                                  <strong className={op.prazoDias <= 2 ? "ci-prazo-urgente" : "ci-prazo-normal"}>
                                    {op.prazoDias} dia(s) úteis ({op.dataEstimadaEntrega})
                                  </strong>
                                </div>
                                <div>
                                  <span className="ci-sublabel">Preço + Frete:</span>
                                  <span>
                                    {centavosParaReais(op.precoUnitarioCentavos)} +{" "}
                                    {op.freteItemCentavos === 0 ? "Grátis" : centavosParaReais(op.freteItemCentavos)}
                                  </span>
                                </div>
                                <div>
                                  <span className="ci-sublabel">Total do Lote:</span>
                                  <strong style={{ color: "#0f172a" }}>
                                    {centavosParaReais(op.totalLoteCentavos)}
                                  </strong>
                                </div>
                                <div>
                                  <span className="ci-sublabel">Score Fornecedor:</span>
                                  <span className={`ci-score-tag ci-score-${op.nivelRisco.toLowerCase()}`}>
                                    {op.scoreGlobal}/100 [{op.nivelRisco}]
                                  </span>
                                </div>
                              </div>
                              <div className="ci-opcao-destaque">{op.destaque}</div>
                              {!op.eleito &&
                                (p.status === "emitido" || p.status === "rascunho" || p.status === "cotado") &&
                                podeComprar && (
                                  <button
                                    type="button"
                                    className="ci-btn-trocar-opcao"
                                    onClick={() => trocarOpcaoFornecedor(p.id, op.nomeFornecedor)}
                                    disabled={!podeComprar || trocandoOpcaoId === p.id}
                                  >
                                    {trocandoOpcaoId === p.id
                                      ? "Alterando..."
                                      : `Trocar para esta opção (${op.prazoDias}d)`}
                                  </button>
                                )}
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  )}

                  {/* Ações de Status */}
                  <div style={{ display: "flex", justifyContent: "flex-end", gap: 8, marginTop: 4 }}>
                    {p.status === "emitido" && (
                      <button
                        type="button"
                        onClick={() => atualizarStatus(p.id, "em_transito")}
                        className="ci-btn-acao"
                        style={{ color: "#1d4ed8", borderColor: "#bfdbfe", background: "#eff6ff" }}
                      >
                        Marcar como Em Trânsito
                      </button>
                    )}
                    {p.status === "em_transito" && (
                      <button
                        type="button"
                        onClick={() => atualizarStatus(p.id, "entregue_obra")}
                        className="ci-btn-acao ci-btn-acao-destaque"
                      >
                        Confirmar Entrega no Canteiro
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Aba 5: Score & Homologação de Fornecedores */}
      {abaAtiva === "fornecedores" && (
        <div className="ci-painel-bloco">
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 16 }}>
            <div>
              <h2 style={{ fontSize: 18, margin: 0, color: "#0f172a" }}>Fornecedores Homologados & Matriz de Risco</h2>
              <p style={{ fontSize: 13, color: "#64748b", margin: "4px 0 0 0" }}>
                Monitoramento contínuo de pontualidade em Tangará da Serra, regularidade fiscal de CNPJ e conformidade
                técnica ABNT.
              </p>
            </div>
            <span className="ci-badge-agente">
              <ShieldCheck size={16} />
              Auditoria de Fornecedores Ativa
            </span>
          </div>

          <div className="ci-tabela-rolagem">
            <table className="ci-resultado-tabela">
              <thead>
                <tr>
                  <th>Fornecedor / Razão Social</th>
                  <th>CNPJ / Documento</th>
                  <th>Localidade</th>
                  <th>Score Global</th>
                  <th>SLA Pontualidade (TGA)</th>
                  <th>Taxa Entrega no Prazo</th>
                  <th>Marcas Oficiais</th>
                  <th>Status Homologação</th>
                </tr>
              </thead>
              <tbody>
                {fornecedores.map((f) => (
                  <tr key={f.id}>
                    <td>
                      <strong>{f.nome}</strong>
                      <span style={{ display: "block", fontSize: 11, color: "#64748b" }}>
                        Categoria: {f.categoriaPrincipal}
                      </span>
                    </td>
                    <td>
                      <span style={{ fontFamily: "monospace", fontSize: 12 }}>{f.documento}</span>
                    </td>
                    <td>
                      {f.cidade} - {f.uf}
                    </td>
                    <td>
                      <span className={`ci-score-tag ci-score-${f.score.classificacaoRisco}`}>
                        {f.score.scoreGlobal}/100 [{f.score.classificacaoRisco.toUpperCase()}]
                      </span>
                    </td>
                    <td>
                      <strong>{f.score.scorePontualidadeSla}/100</strong>
                    </td>
                    <td>
                      <span style={{ color: "#047857", fontWeight: 700 }}>{f.taxaEntregaNoPrazoPercentual}%</span>
                    </td>
                    <td>
                      <span style={{ fontSize: 12, color: "#334155" }}>
                        {f.marcasDistribuidas.slice(0, 3).join(", ")}
                      </span>
                    </td>
                    <td>
                      {f.score.homologado ? (
                        <span
                          style={{
                            background: "#ecfdf5",
                            color: "#047857",
                            padding: "3px 8px",
                            borderRadius: 6,
                            fontSize: 11,
                            fontWeight: 700,
                          }}
                        >
                          ✓ HOMOLOGADO
                        </span>
                      ) : (
                        <span
                          style={{
                            background: "#fef2f2",
                            color: "#b91c1c",
                            padding: "3px 8px",
                            borderRadius: 6,
                            fontSize: 11,
                            fontWeight: 700,
                          }}
                        >
                          EM REVISÃO
                        </span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
