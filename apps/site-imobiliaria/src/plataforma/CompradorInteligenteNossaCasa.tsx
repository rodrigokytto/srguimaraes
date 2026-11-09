import { Bot, CheckCircle2, Package, ShoppingCart, Sparkles, Store, TrendingDown } from "lucide-react";
import { type FormEvent, useEffect, useState } from "react";
import { temPermissao, useAmbiente } from "../lib/ambiente";
import { api, mensagemErro } from "../lib/api";
import "./comprador-inteligente.css";

type Pedido = Awaited<ReturnType<typeof api.construtora.compras.pedidos.query>>[number];
type ResultadoCotacao = Awaited<ReturnType<typeof api.construtora.compras.cotacaoAutonoma.mutate>>;

const centavosParaReais = (c: number) => (c / 100).toLocaleString("pt-BR", { style: "currency", currency: "BRL" });

export default function CompradorInteligenteNossaCasa() {
  const ambiente = useAmbiente();
  const podeComprar = temPermissao(ambiente, "construtora.orcar");

  const [abaAtiva, setAbaAtiva] = useState<"mesa" | "cotacao" | "pedidos" | "lojas">("mesa");
  const [pedidos, setPedidos] = useState<Pedido[]>([]);
  const [carregandoPedidos, setCarregandoPedidos] = useState(true);

  // Estado da Cotação Autônoma
  const [obraNome, setObraNome] = useState("Residencial Tarumã - Casa 12");
  const [cepDestino, setCepDestino] = useState("78300000"); // Tangará da Serra - MT
  const [itemTermo, setItemTermo] = useState("Cimento CP II 50kg Votoran");
  const [quantidade, setQuantidade] = useState(50);
  const [unidade, setUnidade] = useState<"saco" | "barra" | "un" | "kg" | "m" | "m2" | "m3" | "l" | "rolo" | "lata">(
    "saco",
  );
  const [limiteAlcada, setLimiteAlcada] = useState(5000); // R$ 5.000,00

  const [cotando, setCotando] = useState(false);
  const [resultadoCotacao, setResultadoCotacao] = useState<ResultadoCotacao | null>(null);
  const [mensagemSucesso, setMensagemSucesso] = useState("");
  const [erro, setErro] = useState("");
  const [demonstracaoDisponivel, setDemonstracaoDisponivel] = useState(false);

  const carregarPedidos = async () => {
    try {
      setCarregandoPedidos(true);
      const res = await api.construtora.compras.pedidos.query();
      setDemonstracaoDisponivel(true);
      setPedidos(res);
    } catch (e) {
      setErro(mensagemErro(e));
    } finally {
      setCarregandoPedidos(false);
    }
  };

  // biome-ignore lint/correctness/useExhaustiveDependencies: carga inicial única
  useEffect(() => {
    void carregarPedidos();
  }, []);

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
        priorizar: "tco",
      });

      setResultadoCotacao(res);
      setMensagemSucesso(`Simulação concluída. Pedido de exemplo ${res.pedidoCriado.numero} gerado automaticamente.`);
      await carregarPedidos();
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
      await carregarPedidos();
    } catch (e) {
      setErro(mensagemErro(e));
    }
  }

  const totalGastoCentavos = pedidos.reduce((acc, p) => acc + p.valorTotalCentavos, 0);
  const pedidosEntregues = pedidos.filter((p) => p.status === "entregue_obra").length;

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
      <p role="status">Demonstração com dados fictícios, sem emissão de pedidos reais ou aprovação jurídica.</p>
      {/* Topo Executivo */}
      <div className="ci-header">
        <div className="ci-titulo-bloco">
          <h1>
            <Bot size={28} color="#0080a9" />
            Comprador Inteligente Nossa Casa
          </h1>
          <p>
            Motor de compras autônomas em marketplaces (Mercado Livre, Hiperliga, Telhanorte) com estimativas simuladas
            de custo e frete para Tangará da Serra - MT.
          </p>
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
          <span className="ci-metrica-label">Economia Gerada (TCO)</span>
          <span className="ci-metrica-valor">R$ 18.420,00</span>
          <span className="ci-metrica-sub">
            <TrendingDown size={14} style={{ display: "inline", marginRight: 4 }} />
            14.2% abaixo da tabela local
          </span>
        </div>
        <div className="ci-metrica-card">
          <span className="ci-metrica-label">Total de Pedidos Emitidos</span>
          <span className="ci-metrica-valor">{pedidos.length}</span>
          <span className="ci-metrica-sub">{centavosParaReais(totalGastoCentavos)} faturados</span>
        </div>
        <div className="ci-metrica-card">
          <span className="ci-metrica-label">Entregas no Canteiro (TGA)</span>
          <span className="ci-metrica-valor">
            {pedidosEntregues} / {pedidos.length}
          </span>
          <span className="ci-metrica-sub">SLA médio de 2.8 dias úteis</span>
        </div>
        <div className="ci-metrica-card">
          <span className="ci-metrica-label">Alçada de Auto-Aprovação</span>
          <span className="ci-metrica-valor">{centavosParaReais(limiteAlcada * 100)}</span>
          <span className="ci-metrica-sub">Alçada usada na simulação</span>
        </div>
      </div>

      {/* Abas */}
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
          className={`ci-aba-btn ${abaAtiva === "cotacao" ? "ativa" : ""}`}
          onClick={() => setAbaAtiva("cotacao")}
        >
          <Sparkles size={16} />
          Disparar Cotação Autônoma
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
          className={`ci-aba-btn ${abaAtiva === "lojas" ? "ativa" : ""}`}
          onClick={() => setAbaAtiva("lojas")}
        >
          <Store size={16} />
          Marketplaces & Canais Conectados
        </button>
      </div>

      {/* Aba 1: Mesa de Operações */}
      {abaAtiva === "mesa" && (
        <div className="ci-painel-bloco">
          <h2 style={{ fontSize: 18, margin: "0 0 12px 0", color: "#0f172a" }}>
            Demandas Pendentes de Obras em Tangará da Serra
          </h2>
          <p style={{ fontSize: 13, color: "#64748b", margin: "0 0 20px 0" }}>
            A IA monitora os cronogramas de etapas das obras e cruza com os estoques locais para sugerir compras
            antecipadas com menor preço de frete.
          </p>

          <div className="ci-tabela-rolagem">
            <table className="ci-resultado-tabela">
              <thead>
                <tr>
                  <th>Obra / Canteiro</th>
                  <th>Insumo Necessário</th>
                  <th>Qtd Planejada</th>
                  <th>Preço Alvo Unit.</th>
                  <th>Status da Demanda</th>
                  <th>Ação Rápida</th>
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
                      Cotar Autonomamente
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
                      Cotar Agora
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

      {/* Aba 2: Disparar Cotação Autônoma */}
      {abaAtiva === "cotacao" && (
        <div className="ci-painel-bloco">
          <h2 style={{ fontSize: 18, margin: "0 0 8px 0", color: "#0f172a" }}>
            Nova Cotação Multi-Marketplace com Frete Tangará da Serra
          </h2>
          <p style={{ fontSize: 13, color: "#64748b", margin: "0 0 20px 0" }}>
            Informe o material desejado. A IA buscará simultaneamente no Mercado Livre (calculando frete pelo CEP de
            Tangará), Hiperliga, Telhanorte e distribuidores locais, elegendo a melhor proposta por TCO.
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
                {cotando ? "Cotando em 5 Marketplaces..." : "Executar Cotação & Emitir Pedido com IA"}
              </button>
            </div>
          </form>

          {/* Resultado da Cotação */}
          {resultadoCotacao && (
            <div style={{ marginTop: 28, paddingTop: 24, borderTop: "1px solid #e2e8f0" }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                <h3 style={{ fontSize: 16, color: "#0f172a", margin: 0 }}>
                  Resultado da Equalização Multi-Canal (TCO Tangará da Serra)
                </h3>
                <span style={{ fontSize: 13, color: "#16a34a", fontWeight: 600 }}>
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
                          <th>Reputação / Selo</th>
                          <th>Preço Unit.</th>
                          <th>Frete Unit. (TGA)</th>
                          <th>TCO Unit.</th>
                          <th>Total do Lote</th>
                          <th>Prazo</th>
                          <th>Status Escolha</th>
                        </tr>
                      </thead>
                      <tbody>
                        {it.todasOpcoes.map((op) => {
                          const isMelhor = op.canal === it.melhorOpcao.canal;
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
                              </td>
                              <td>{op.reputacao}</td>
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

              {/* Parecer IA */}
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

      {/* Aba 3: Pedidos de Compra (PO) */}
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
              onClick={carregarPedidos}
            >
              Atualizar Pedidos
            </button>
          </div>

          {carregandoPedidos ? (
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

                  <div
                    style={{
                      display: "grid",
                      gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))",
                      gap: 12,
                      fontSize: 13,
                      color: "#475569",
                    }}
                  >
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

                  <div
                    style={{
                      background: "#f8fafc",
                      padding: "10px 14px",
                      borderRadius: 6,
                      fontSize: 12,
                      color: "#334155",
                    }}
                  >
                    <strong>Itens do Pedido:</strong>{" "}
                    {p.itens.map((it) => `${it.quantidade}x ${it.descricao}`).join(" | ")}
                  </div>

                  {/* Ações de Status */}
                  <div style={{ display: "flex", justifyContent: "flex-end", gap: 8, marginTop: 4 }}>
                    {p.status === "emitido" && (
                      <button
                        type="button"
                        onClick={() => atualizarStatus(p.id, "em_transito")}
                        style={{
                          background: "#eff6ff",
                          color: "#1d4ed8",
                          border: "1px solid #bfdbfe",
                          padding: "6px 12px",
                          borderRadius: 6,
                          fontSize: 12,
                          fontWeight: 600,
                          cursor: "pointer",
                        }}
                      >
                        Marcar como Em Trânsito
                      </button>
                    )}
                    {p.status === "em_transito" && (
                      <button
                        type="button"
                        onClick={() => atualizarStatus(p.id, "entregue_obra")}
                        style={{
                          background: "#ecfdf5",
                          color: "#047857",
                          border: "1px solid #a7f3d0",
                          padding: "6px 12px",
                          borderRadius: 6,
                          fontSize: 12,
                          fontWeight: 600,
                          cursor: "pointer",
                        }}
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

      {/* Aba 4: Marketplaces e Canais */}
      {abaAtiva === "lojas" && (
        <div className="ci-painel-bloco">
          <h2 style={{ fontSize: 18, margin: "0 0 12px 0", color: "#0f172a" }}>
            Canais Conectados para Compras Autônomas
          </h2>
          <p style={{ fontSize: 13, color: "#64748b", margin: "0 0 20px 0" }}>
            Status de integração com os marketplaces homologados para faturamento direto na construtora.
          </p>

          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(280px, 1fr))", gap: 16 }}>
            <div style={{ border: "1px solid #e2e8f0", borderRadius: 10, padding: 18, background: "white" }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 10 }}>
                <strong style={{ fontSize: 15, color: "#0f172a" }}>Mercado Livre</strong>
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
                  ATIVO
                </span>
              </div>
              <p style={{ fontSize: 12, color: "#64748b", margin: "0 0 12px 0", lineHeight: 1.5 }}>
                Conexão OAuth2 com cálculo dinâmico de frete por CEP em Tangará da Serra. Filtro prioritário para
                vendedores Platinum e produtos Full.
              </p>
              <span style={{ fontSize: 11, color: "#0080a9", fontWeight: 600 }}>• Modo Autônomo Habilitado</span>
            </div>

            <div style={{ border: "1px solid #e2e8f0", borderRadius: 10, padding: 18, background: "white" }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 10 }}>
                <strong style={{ fontSize: 15, color: "#0f172a" }}>Telhanorte B2B</strong>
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
                  ATIVO
                </span>
              </div>
              <p style={{ fontSize: 12, color: "#64748b", margin: "0 0 12px 0", lineHeight: 1.5 }}>
                Catálogo corporativo com faturamento em boleto 28 dias para PJ e frete dedicado de materiais pesados e
                acabamento.
              </p>
              <span style={{ fontSize: 11, color: "#0080a9", fontWeight: 600 }}>• Tabela de Volume B2B Ativa</span>
            </div>

            <div style={{ border: "1px solid #e2e8f0", borderRadius: 10, padding: 18, background: "white" }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 10 }}>
                <strong style={{ fontSize: 15, color: "#0f172a" }}>Hiperliga Atacado</strong>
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
                  ATIVO
                </span>
              </div>
              <p style={{ fontSize: 12, color: "#64748b", margin: "0 0 12px 0", lineHeight: 1.5 }}>
                Catálogo aberto de materiais estruturais básicos (cimento, cal, argamassa e tijolos) com frete
                rodoviário de carga fechada.
              </p>
              <span style={{ fontSize: 11, color: "#0080a9", fontWeight: 600 }}>• Atualização Diária de Preços</span>
            </div>

            <div style={{ border: "1px solid #e2e8f0", borderRadius: 10, padding: 18, background: "white" }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 10 }}>
                <strong style={{ fontSize: 15, color: "#0f172a" }}>Distribuidores Tangará da Serra - MT</strong>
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
                  LOCAL
                </span>
              </div>
              <p style={{ fontSize: 12, color: "#64748b", margin: "0 0 12px 0", lineHeight: 1.5 }}>
                Fornecedores da região com pronta-entrega para emergências e materiais de curva A (areia, brita, ferro e
                cimento local).
              </p>
              <span style={{ fontSize: 11, color: "#0080a9", fontWeight: 600 }}>• Entrega em até 24h na Obra</span>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
